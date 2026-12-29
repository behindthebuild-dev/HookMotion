import {videoEncoder} from '../encoder.mjs'
import {createCanvas,GlobalFonts} from '@napi-rs/canvas'
import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import {mkdir,writeFile,rename,mkdtemp,rm} from 'node:fs/promises'
import {dirname,resolve,join} from 'node:path'
import {character,drawActor} from '../cast.mjs'
import {audioArgs,loadAudioCues} from '../film-audio.mjs'
import {validateStory,customize,paint,readcheck} from './compose.mjs'
import {loadStage} from './native.mjs'


function stamp(seconds){
  return new Date(Math.round(seconds*1000)).toISOString().slice(11,23).replace('.',',')
}

export function subtitles(cues){
  return cues.map(({start,end,text},i)=>[i+1,stamp(start)+' --> '+stamp(end),text,''].join('\n')).join('\n')
}

function drawCue(st,cue,font){
  const ctx=st.ctx
  const align='center',baseline='middle'
  const maxWidth=st.safe.w-80
  const size=st.isPortrait?46:40
  const y=st.safe.bottom-46
  ctx.save()
  ctx.fillStyle='rgba(5,13,29,.94)'
  ctx.beginPath()
  ctx.roundRect(st.safe.left,y-45,st.safe.w,90,21)
  ctx.fill()
  st.drawText(cue.text,st.W/2,y,{align,baseline,size,maxWidth,family:font,role:'caption'})
  ctx.restore()
}

async function prepare(story,aspect,base){
  if(!['16:9','9:16'].includes(aspect))throw Error('Invalid aspect')
  if(story.font&&!GlobalFonts.registerFromPath(resolve(base,story.font),'HookCaption'))throw Error('Cannot load caption font')
  const font=story.font?'HookCaption':'Arial'
  const scenes=[]
  for(const scene of story.scenes){
    const stage=await loadStage(scene.mode==='demo'?scene.style.id:null,aspect,{payload:scene.payload})
    const seen=customize(stage,{...scene,font})
    const actor=scene.actor?await character(['ash','iris','sol'].includes(scene.actor)?scene.actor:resolve(base,scene.actor)):null
    if(scene.mode!=='demo'){
      stage.meta.duration=scene.seconds
      stage.start(t=>paint(stage,{...scene,font},t))
    }
    scenes.push({scene,stage,seen,actor})
  }
  return {scenes,font}
}

export function drawFrame({stage,scene,actor},story,frame,font){
  const t=(frame-scene.start)/30
  stage.seekTo(t*(scene.mode==='demo'?stage.meta.duration/scene.seconds:1))
  const c=stage.ctx
  if(actor){
    c.save()
    c.translate(stage.safe.right-88,stage.safe.bottom-128)
    c.scale(-.36,.36)
    drawActor(c,actor,t,0,.5+.42*Math.sin(t*3))
    c.restore()
  }
  const cue=story.captions?.find(cue=>cue.start<=frame/30&&cue.end>frame/30)
  if(cue)drawCue(stage,cue,font)
  return stage.canvas
}

export function checkScene(entry,story,font){
  const {scene,stage,seen}=entry
  const issues=new Set()
  let first,changed=false,uniform=true
  const small=createCanvas(64,36).getContext('2d')
  for(let i=0;i<8;i++){
    const n=scene.start+Math.floor((scene.end-scene.start-1)*(i+.3)/8)
    const frame=drawFrame(entry,story,n,font)
    const boxes={texts:stage.frameTexts,obstacles:stage.frameObstacles,width:stage.W,height:stage.H}
    for(const issue of readcheck(boxes))issues.add(issue)
    small.clearRect(0,0,64,36)
    small.drawImage(frame,0,0,64,36)
    const pixels=small.getImageData(0,0,64,36).data
    const gray=Buffer.from(Array.from({length:64*36},(_,j)=>(pixels[j*4]+pixels[j*4+1]+pixels[j*4+2])/3))
    if(Math.max(...gray)-Math.min(...gray)>12)uniform=false
    if(!first)first=gray
    if(gray.some((v,j)=>Math.abs(v-first[j])>12))changed=true
  }
  if(uniform)issues.add('Blank scene')
  if(!changed)issues.add('Static scene')
  return {style:scene.style.id,issues:[...issues],observedReplacements:[...seen]}
}

export async function renderStory(data,aspect,base,stem,{checkOnly=false,strict=false,preview=false}={}){
  const story=validateStory(data)
  const {scenes,font}=await prepare(story,aspect,base)
  const [w,h]=aspect==='9:16'?[1080,1920]:[1920,1080]
  const out=resolve(stem)
  await mkdir(dirname(out),{recursive:true})
  const report=scenes.map(entry=>checkScene(entry,story,font))
  const passed=report.every(r=>!r.issues.length)
  await writeFile(out+'.qa.json',JSON.stringify({aspect,passed,report},null,2))
  if(strict&&!passed)throw Error('Readcheck failed, see '+out+'.qa.json')
  if(checkOnly)return {aspect,passed,report}
  const cues=await loadAudioCues(story.audio??[],base,story.seconds,{useSpeed:true})
  const {inputs,mapping}=audioArgs(cues,story.seconds)
  const encoder=videoEncoder()
  const scratch=await mkdtemp(out+'-')
  const file=join(scratch,'film.mp4')
  const args=['-v','error','-nostdin','-f','rawvideo','-pixel_format','rgba','-s',w+'x'+h,'-r','30','-i','-',...inputs,...mapping,
    ...encoder,'-movflags','+faststart',file]
  const ff=spawn('ffmpeg',args,{stdio:['pipe','inherit','inherit']})
  const done=once(ff,'close')
  ff.stdin.on('error',()=>{})
  try{
    for(const entry of scenes){
      const {scene,seen}=entry
      for(let i=scene.start;i<scene.end;i++){
        const frame=drawFrame(entry,story,i,font)
        if(ff.stdin.destroyed)throw Error('Encoder closed early')
        if(!ff.stdin.write(frame.data()))await once(ff.stdin,'drain')
      }
      for(const source of Object.keys(scene.replace??{})){
        if(!seen.has(source))throw Error('Unmatched text in '+scene.style.id+': '+source)
      }
    }
    ff.stdin.end()
    if((await done)[0]!==0)throw Error('Encoding failed')
    const run=(...args)=>execFileSync('ffmpeg',['-v','error','-nostdin','-y','-xerror','-i',file,...args],{stdio:'inherit'})
    run('-f','null','-')
    run('-ss',String(Math.min(story.seconds*.46,2)),'-frames:v','1','-vf','scale=960:-2',out+'.jpg')
    if(preview)run('-vf','fps=10,scale=480:-2','-loop','0','-an',out+'.webp')
    if(story.captions?.length)await writeFile(out+'.srt',subtitles(story.captions))
    await rename(file,out+'.mp4')
    return {file:out+'.mp4',frames:story.frames,seconds:story.seconds,aspect,passed}
  }finally{
    if(ff.exitCode===null)ff.kill()
    await rm(scratch,{recursive:true,force:true})
  }
}
