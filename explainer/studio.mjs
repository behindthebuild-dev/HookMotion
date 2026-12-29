import {videoEncoder} from '../encoder.mjs'
import express from 'express'
import {readFile,writeFile,mkdir,mkdtemp,rm,rename} from 'node:fs/promises'
import {createServer} from 'node:http'
import {fileURLToPath} from 'node:url'
import {join,resolve} from 'node:path'
import {randomUUID} from 'node:crypto'
import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import {search,styleSpec} from './catalog.mjs'
import {soundtrack} from './sound.mjs'
import {subtitles} from './render.mjs'

const root=fileURLToPath(new URL('.',import.meta.url))
const vendor=join(root,'vendor')
const three=fileURLToPath(new URL('../node_modules/three/',import.meta.url))
const port=Number(process.env.HOOK_STUDIO_PORT??4173)

export async function studio(){
  const app=express()
  const origin='http://127.0.0.1:'+port
  const key=randomUUID()
  const output=resolve('output/studio')
  await mkdir(output,{recursive:true})
  app.disable('x-powered-by')
  app.use((req,res,next)=>{
    if(req.headers.host!=='127.0.0.1:'+port)return res.sendStatus(403)
    if(req.method!=='GET'&&(req.get('origin')!==origin||req.get('x-hook-session')!==key))return res.sendStatus(403)
    res.set('Content-Security-Policy',"default-src 'self'; script-src 'self' 'unsafe-inline' blob:; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; media-src 'self' blob:; connect-src 'self' data: blob:; worker-src 'self' blob:; frame-ancestors 'self'")
    next()
  })
  app.get('/',async(req,res)=>{
    const html=await readFile(join(root,'studio.html'),'utf8')
    res.set('Cache-Control','no-store').type('html').send(html.replace('SESSION_TOKEN',key).replace('VIDEO_ENCODER',process.env.HOOKMOTION_ENCODER==='software'?'Software':'NVIDIA NVENC'))
  })
  for(const name of ['catalog.json','catalog.mjs','studio-ui.mjs','compose.mjs']){
    app.get('/'+name,(_,res)=>res.sendFile(join(root,name)))
  }
  app.use('/vendor/core/runtime',express.static(join(vendor,'core/runtime')))
  app.use('/core/runtime',express.static(join(vendor,'core/runtime')))
  app.use('/node_modules/three',express.static(three))
  app.get('/styles/:id/demo/',async(req,res)=>{
    const style=styleSpec(req.params.id)
    let html=await readFile(join(vendor,'styles',style.id,'demo/index.html'),'utf8')
    // The studio captures the canvas immediately after seeking, including separately composited GL layers.
    html=html.replace(/<meta charset=[^>]*>/i,'$&<script src="/capture.js"></script>')
    res.type('html').send(html)
  })
  app.get('/capture.js',(_,res)=>res.sendFile(join(root,'capture.js')))
  app.use('/styles',express.static(join(vendor,'styles'),{index:false,redirect:false}))
  app.use('/output',express.static(output,{index:false,redirect:false}))
  const jobs=new Map()
  const json=express.json({limit:'64kb'})
  app.post('/audit',json,async(req,res)=>{
    if(!Array.isArray(req.body)||req.body.length>search().length*2)return res.sendStatus(400)
    const start=Number(req.query.start??0)
    if(!Number.isInteger(start)||start<0||start>=search().length)return res.sendStatus(400)
    await writeFile(join(output,'audit-'+start+'.json'),JSON.stringify(req.body,null,2))
    res.sendStatus(200)
  })
  app.post('/export',json,async(req,res)=>{
    const {style,aspect,frames,fps}=req.body
    styleSpec(style)
    if(!['9:16','16:9'].includes(aspect)||![24,30,60].includes(fps)||!Number.isInteger(frames)||frames<1||frames>120*fps)return res.sendStatus(400)
    if(jobs.size)return res.status(409).send('An export is already running')
    const encoder=videoEncoder()
    const size=aspect==='16:9'?'1920x1080':'1080x1920'
    const id=randomUUID()
    const folder=await mkdtemp(join(output,'export-'))
    const name=style+'-'+aspect.replace(':','x')+'-'+id.slice(0,8)
    const file=join(folder,'video.mp4')
    const child=spawn('ffmpeg',['-v','error','-nostdin','-f','rawvideo','-pixel_format','rgba','-video_size',size,'-framerate',String(fps),'-i','-',...encoder,'-movflags','+faststart',file],{stdio:['pipe','inherit','inherit']})
    const job={id,folder,file,name,frames,fps,child,index:0}
    jobs.set(id,job)
    job.done=new Promise(accept=>{
      child.once('error',()=>accept(-1))
      child.once('close',accept)
    })
    child.stdin.on('error',()=>{})
    job.cleanup=async()=>{
      clearTimeout(job.timer)
      child.stdin.destroy()
      if(child.exitCode===null)child.kill()
      await job.done
      await rm(folder,{recursive:true,force:true})
      jobs.delete(id)
    }
    job.timer=setTimeout(()=>void job.cleanup(),120000)
    res.json({id,encoder:encoder[1]})
  })
  app.post('/track/:id',express.raw({type:()=>true,limit:'64mb'}),async(req,res)=>{
    const job=jobs.get(req.params.id)
    if(!job||job.index||job.busy||job.track)return res.sendStatus(409)
    if(!Buffer.isBuffer(req.body)||!req.body.length)return res.sendStatus(400)
    job.busy=true
    try{
      const path=join(job.folder,'track')
      await writeFile(path,req.body)
      job.track=path
      job.timer.refresh()
      res.sendStatus(200)
    }finally{job.busy=false}
  })
  app.post('/sound/:id',json,async(req,res)=>{
    const job=jobs.get(req.params.id)
    if(!job||job.index||job.busy||job.sound)return res.sendStatus(409)
    clearTimeout(job.timer)
    job.busy=true
    try{
      const {events,speech}=req.body
      const {wav,captions}=await soundtrack({seconds:job.frames/job.fps,events,speech,voice:job.track},job.folder)
      job.track=wav
      job.sound=true
      res.json({captions})
    }finally{
      job.busy=false
      job.timer=setTimeout(()=>void job.cleanup(),120000)
    }
  })
  app.post('/export/:id/:frame',express.raw({type:'application/octet-stream',limit:1920*1080*4}),async(req,res)=>{
    const job=jobs.get(req.params.id)
    if(!job||job.busy||job.index>=job.frames||String(job.index)!==req.params.frame)return res.sendStatus(409)
    if(!Buffer.isBuffer(req.body)||req.body.length!==1920*1080*4)return res.sendStatus(400)
    job.busy=true
    try{
      await new Promise((done,fail)=>job.child.stdin.write(req.body,err=>err?fail(err):done()))
      job.index++
      job.timer.refresh()
      res.sendStatus(200)
    }finally{
      job.busy=false
    }
  })
  app.post('/finish/:id',json,async(req,res)=>{
    const job=jobs.get(req.params.id)
    if(!job||job.busy||job.index!==job.frames)return res.sendStatus(409)
    job.busy=true
    clearTimeout(job.timer)
    try{
      job.child.stdin.end()
      if(await job.done!==0)throw Error('Video encoding failed')
      const base=join(output,job.name)
      let video=job.file
      if(job.track){
        const mixed=join(job.folder,'mixed.mp4')
        execFileSync('ffmpeg',['-v','error','-nostdin','-i',video,'-protocol_whitelist','file,pipe',
          '-i',job.track,'-map','0:v:0','-map','1:a:0','-c:v','copy','-c:a','aac','-b:a','192k',
          '-af','apad','-t',String(job.frames/job.fps),'-movflags','+faststart',mixed])
        video=mixed
      }
      const ff=(...args)=>execFileSync('ffmpeg',['-v','error','-xerror','-nostdin','-i',video,...args])
      ff('-f','null','-')
      ff('-ss',String(job.frames/job.fps*.4),'-vf','scale=720:-2','-frames:v','1',base+'.jpg')
      ff('-vf','fps=10,scale=420:-2','-t','5','-loop','0',base+'.webp')
      const {captions,report,meta}=req.body
      await writeFile(base+'.qa.json',JSON.stringify({meta,report},null,2))
      if(captions?.length)await writeFile(base+'.srt',subtitles(captions))
      await rename(video,base+'.mp4')
      res.json({url:'/output/'+job.name+'.mp4'})
    }finally{
      await job.cleanup()
    }
  })
  app.post('/cancel/:id',async(req,res)=>{
    const job=jobs.get(req.params.id)
    if(job&&!job.busy)await job.cleanup()
    res.sendStatus(200)
  })
  app.use((err,req,res,next)=>{
    console.error(err.message)
    res.status(400).send(err.message)
  })
  const server=createServer(app)
  server.listen(port,'127.0.0.1')
  await once(server,'listening')
  console.log('HookMotion Explainer Studio '+origin+'/')
  return undefined
}
