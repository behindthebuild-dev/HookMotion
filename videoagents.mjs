import {createHash} from 'node:crypto'
import {createReadStream} from 'node:fs'
import {parseArgs} from 'node:util'
import {readFile,realpath,stat,mkdir,mkdtemp,rename,rm,writeFile} from 'node:fs/promises'
import {basename,dirname,extname,isAbsolute,join,relative,resolve,sep} from 'node:path'
import {loadAudioCues} from './film-audio.mjs'
import {fileURLToPath} from 'node:url'
import {renderStory} from './explainer/render.mjs'

const upstream='f5d480ed9b0c235eaf8786a201b8724b13c8c86e'
const limit=8*1024*1024
const text=value=>typeof value==='string'?value.replace(/\s+/gu,' ').trim():''
const firstText=(...values)=>values.map(text).find(Boolean)??''

export function importBoard(board,{font}={}){
  if(!Array.isArray(board?.scenes)||!board.scenes.length)throw Error('VideoAgents board has no scenes')
  const scenes=[]
  const captions=[]
  const shots=[]
  let frame=0
  for(const [sceneIndex,scene] of board.scenes.entries()){
    if(!Array.isArray(scene?.shots)||!scene.shots.length)throw Error('Missing storyboard shots in scene '+(sceneIndex+1))
    const sceneId=firstText(scene.scene_no)||'Scene '+(sceneIndex+1)
    for(const [shotIndex,shot] of scene.shots.entries()){
      if(!shot||typeof shot!=='object')throw Error('Invalid shot in '+sceneId)
      const id=firstText(shot.key,shot.shot_id)||sceneId+'-'+(shotIndex+1)
      const final=Array.isArray(shot.final)&&shot.final.length>0
      const cuts=final?shot.final:[{duration_s:shot.duration_hint_s}]
      const description=firstText(shot.panel_en,shot.content,shot.action,shot.sketch)
      if(!description)throw Error('Missing description for '+id)
      const dialogue=Array.isArray(shot.dialogue)?shot.dialogue
        .filter(line=>text(line?.text)).map(line=>({speaker:firstText(line.name,line.speaker),text:text(line.text)})):[]
      for(const cut of cuts){
        if(scenes.length>=240)throw Error('Import at most 240 cuts per episode')
        const seconds=cut?.duration_s
        if(typeof seconds!=='number'||!Number.isFinite(seconds)||seconds<.5||seconds>120){
          throw Error('Expected a duration from 0.5 to 120 seconds for '+id)
        }
        const start=frame
        frame+=Math.round(seconds*30)
        if(frame>30*1800)throw Error('Episode exceeds the 30-minute preview limit')
        const cutId=firstText(cut.shot_id)||id
        const size=firstText(cut.size,shot.size_hint)
        scenes.push({
          style:'3d-globe-network',mode:'type',seconds:(frame-start)/30,
          title:firstText(scene.location,scene.scene_name,sceneId),
          detail:description,focus:cutId
        })
        shots.push({scene:sceneId,draft:id,cut:cutId,timing:final?'final':'draft',startFrame:start,endFrame:frame,
          framing:size,action:text(shot.action),camera:text(shot.sketch),dialogue})
      }
    }
  }
  // Board dialogue has no per-cut cue times. Keep the full lines in the shot index for review.
  for(const shot of shots){
    if(!shot.framing)continue
    captions.push({start:shot.startFrame/30,end:shot.endFrame/30,text:shot.framing})
  }
  const title=firstText(board.title,board.project)||'VideoAgents storyboard'
  return {story:{title,scenes,captions,...(font?{font}:{})},index:{
    upstream,title,project:text(board.project),episode:text(board.ep),frames:frame,shots,
    review:board.gate?.stale===true?'stale':board.gate?.signed===true?'signed':'unverified'
  }}
}

export function boardUrl(port,project,episode){
  if(!/^\d+$/.test(port)||Number(port)<1||Number(port)>65535)throw Error('Invalid VideoAgents port')
  if(!/^[a-z0-9][a-z0-9_-]{0,127}$/i.test(project??'')||
    !/^[a-z0-9][a-z0-9_-]{0,127}$/i.test(episode??''))throw Error('Supply project and episode slugs')
  return 'http://127.0.0.1:'+port+'/api/v1/projects/'+project+'/previews/board?ep='+episode
}

async function readBoard(source,options){
  if(source){
    const bytes=await readFile(source)
    if(bytes.length>limit)throw Error('Storyboard exceeds 8 MB')
    return JSON.parse(bytes.toString('utf8').replace(/^\uFEFF/,''))
  }
  const response=await fetch(boardUrl(options.port,options.project,options.episode),{
    redirect:'error',signal:AbortSignal.timeout(20000)
  })
  if(!response.ok)throw Error('VideoAgents board request returned HTTP '+response.status)
  let size=0
  const chunks=[]
  for await(const chunk of response.body){
    size+=chunk.length
    if(size>limit)throw Error('Storyboard exceeds 8 MB')
    chunks.push(chunk)
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'))
}

async function copySketches(board,story,index,root,folder){
  const base=await realpath(root)
  const copies=new Map()
  for(const [i,shot] of index.shots.entries()){
    const sketch=Object.hasOwn(board.sketches??{},shot.draft)?board.sketches[shot.draft]:null
    if(sketch?.status!=='done')continue
    const file=text(sketch.file)
    const ext=extname(file).toLowerCase()
    if(!/^assets[\/]storyboard[\/]/.test(file.replaceAll('\\','/'))||!['.png','.jpg','.jpeg','.webp'].includes(ext)){
      throw Error('Invalid storyboard sketch path for '+shot.draft)
    }
    const src=await realpath(resolve(base,file))
    const rel=relative(base,src)
    if(isAbsolute(rel)||!rel.startsWith(['assets','storyboard',''].join(sep)))throw Error('Storyboard sketch is outside assets/storyboard')
    if(!copies.has(src)){
      const info=await stat(src)
      if(!info.isFile()||info.size>limit)throw Error('Invalid storyboard image for '+shot.draft)
      const name='sketch-'+(copies.size+1)+ext
      await writeFile(join(folder,name),await readFile(src))
      copies.set(src,name)
    }
    const name=copies.get(src)
    story.scenes[i].artwork=name
    index.shots[i].artwork=name
  }
  return [...copies.values()]
}

export function planDialogue(manifest,index){
  if(!Array.isArray(manifest?.cues)||!manifest.cues.length||manifest.cues.length>240){
    throw Error('Dialogue manifest needs 1–240 cues')
  }
  const used=new Set()
  return manifest.cues.map((cue,i)=>{
    const label='Dialogue cue '+(i+1)
    const matches=index.shots.filter(shot=>shot.cut===cue?.cut)
    if(matches.length!==1)throw Error(label+' needs a unique cut ID')
    const shot=matches[0]
    const {line,at=0,duration,file,offset=0,gain=1}=cue
    const take=shot.dialogue[line-1]
    if(!Number.isInteger(line)||line<1||!take)throw Error(label+' needs a valid dialogue line number')
    if(typeof file!=='string'||!file.trim())throw Error(label+' needs a local audio file')
    if(!Number.isFinite(at)||at<0||!Number.isFinite(duration)||duration<=0||
       at+duration>(shot.endFrame-shot.startFrame)/30+1e-9){
      throw Error(label+' must fit inside '+shot.cut)
    }
    const key=shot.cut+'|'+line
    if(used.has(key))throw Error(label+' duplicates a spoken line')
    used.add(key)
    const start=shot.startFrame/30+at
    return {file,cut:shot.cut,line,start,duration,offset,gain,text:take.text}
  }).sort((a,b)=>a.start-b.start)
}

async function copyDialogue(manifestPath,story,index,destination){
  const data=JSON.parse((await readFile(manifestPath,'utf8')).replace(/^\uFEFF/,''))
  const planned=planDialogue(data,index)
  const base=dirname(resolve(manifestPath))
  const supported=new Set(['.wav','.flac','.mp3','.m4a','.ogg','.opus'])
  const prepared=[]
  const files=[]
  for(const cue of planned){
    const file=resolve(base,cue.file)
    const extension=extname(file).toLowerCase()
    if(!supported.has(extension))throw Error('Unsupported dialogue audio file type')
    const info=await stat(file)
    if(!info.isFile()||info.size>32*1024*1024)throw Error('Dialogue files must be at most 32 MB')
    const name='dialogue-'+(files.length+1)+extension
    await writeFile(join(destination,name),await readFile(file))
    files.push(name)
    prepared.push({file:name,start:cue.start,duration:cue.duration,offset:cue.offset,gain:cue.gain,fadeIn:.012,fadeOut:.035})
  }
  const available=await loadAudioCues(prepared,destination,index.frames/30)
  const captions=[]
  for(const [i,cue] of available.entries()){
    const end=Math.min(index.frames/30,cue.start+cue.duration)
    if(captions.at(-1)?.end>cue.start+1e-8)throw Error('Dialogue captions overlap. Adjust the cue times.')
    captions.push({start:cue.start,end,text:planned[i].text})
  }
  index.dialogue=available.map((cue,i)=>({cut:planned[i].cut,line:planned[i].line,start:cue.start,end:captions[i].end,take:prepared[i].file}))
  story.audio=prepared
  story.captions=captions
  return files
}

async function run(){
  const {positionals:[command,source,...extra],values:options}=parseArgs({allowPositionals:true,options:{
    out:{type:'string'},'project-root':{type:'string'},dialogue:{type:'string'},'require-signoff':{type:'boolean'},aspect:{type:'string',default:'both'},font:{type:'string'},
    project:{type:'string'},episode:{type:'string'},port:{type:'string',default:'8630'}
  }})
  if(!['import','preview'].includes(command)||extra.length||!options.out||
    (!source&&(!options.project||!options.episode))||(source&&(options.project||options.episode))){
    throw Error('Usage: node videoagents.mjs import|preview BOARD.json --out NEW_DIR [--aspect both|16:9|9:16] [--font PATH] [--project-root DIR] [--dialogue JSON] [--require-signoff]\nOr use --project SLUG --episode SLUG [--port 8630] in place of BOARD.json')
  }
  const aspects=options.aspect==='both'?['16:9','9:16']:[options.aspect]
  if(aspects.some(aspect=>!['16:9','9:16'].includes(aspect)))throw Error('Choose both, 16:9 or 9:16')
  const board=await readBoard(source,options)
  const {story,index}=importBoard(board,{font:options.font})
  if(options['require-signoff']&&index.review!=='signed')throw Error('Current VideoAgents board sign-off required')
  const out=resolve(options.out)
  const parent=dirname(out)
  await mkdir(parent,{recursive:true})
  // Reserve the destination before rendering. Existing directories are never reused.
  await mkdir(out)
  const scratch=await mkdtemp(join(parent,'.'+basename(out)+'-'))
  const files=['story.json','shot-index.json']
  try{
    if(options.font){
      await writeFile(join(scratch,'caption-font.ttf'),await readFile(options.font))
      story.font='caption-font.ttf'
      files.push(story.font)
    }
    if(options['project-root'])files.push(...await copySketches(board,story,index,options['project-root'],scratch))
    if(options.dialogue)files.push(...await copyDialogue(options.dialogue,story,index,scratch))
    await writeFile(join(scratch,files[0]),JSON.stringify(story,null,2)+'\n')
    await writeFile(join(scratch,files[1]),JSON.stringify(index,null,2)+'\n')
    if(command==='preview')for(const aspect of aspects){
      const name='animatic-'+aspect.replace(':','x')
      await renderStory(story,aspect,scratch,join(scratch,name),{strict:true,preview:true})
      files.push(name+'.mp4',name+'.qa.json',name+'.webp',name+'.jpg')
      if(story.captions.length)files.push(name+'.srt')
    }
    const artifacts=[]
    for(const file of files){
      const path=join(scratch,file)
      const hash=createHash('sha256')
      for await(const chunk of createReadStream(path))hash.update(chunk)
      artifacts.push({file,bytes:(await stat(path)).size,sha256:hash.digest('hex')})
    }
    const ready={status:'ready',project:index.project,episode:index.episode,review:index.review,frames:index.frames,files,artifacts}
    await writeFile(join(scratch,'ready.json'),JSON.stringify(ready,null,2)+'\n')
    for(const file of [...files,'ready.json'])await rename(join(scratch,file),join(out,file))
  }finally{
    await rm(scratch,{recursive:true,force:true})
  }
  console.log(JSON.stringify({project:index.project,episode:index.episode,frames:index.frames,output:out,files}))
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  run().catch(error=>{console.error(error.message);process.exitCode=1})
}
