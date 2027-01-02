import {createCanvas,GlobalFonts} from '@napi-rs/canvas'
import {execFileSync,spawn} from 'node:child_process'
import {once} from 'node:events'
import {writeFile,copyFile,rename,unlink} from 'node:fs/promises'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {character} from '../cast.mjs'
import {videoEncoder} from '../encoder.mjs'
import {audioArgs,loadAudioCues} from '../film-audio.mjs'
import {subtitles} from '../explainer/render.mjs'
import {paint} from './picture.mjs'

const choice={
  action:['discover','run','reach','signal','wait','return'],
  setting:['harbor','city','forest','interior'],
  look:['night','dusk','dawn'],
  prop:['lamp','parcel','key','signal','none'],
  effect:['impact','whoosh','paper_flip','chime','radar_ping','click'],
  framing:['wide','close']
}
const burmese=/\p{Script=Myanmar}/u
const font='HookMotionProduction'
const asset=name=>fileURLToPath(new URL('../films/'+name,import.meta.url))

export function validatePlan(data,idea){
  const short=(value,max)=>typeof value==='string'&&value.trim().length>0&&value.length<=max
  if(!short(data?.title,52)||!Array.isArray(data.cast)||data.cast.length!==2||
    data.cast.some(name=>!short(name,24)||!burmese.test(name))||data.cast[0]===data.cast[1]||
    !Array.isArray(data.shots)||data.shots.length!==8)throw Error('Planner did not return a title, two Burmese characters and eight shots')
  const shots=data.shots.map((shot,i)=>{
    if(!short(shot?.place,50)||!short(shot?.line,105)||!burmese.test(shot.line)||
      /[A-Za-z]/.test(shot.line)||![0,1].includes(shot.speaker)||
      Object.entries(choice).some(([key,values])=>!values.includes(shot[key])))throw Error('Invalid storyboard cut '+(i+1))
    return {...shot,startFrame:i*180,endFrame:(i+1)*180}
  })
  if(new Set(shots.map(s=>s.speaker)).size!==2)throw Error('Both characters need dialogue')
  return {idea,title:data.title,cast:data.cast,frames:1440,fps:30,shots}
}

function foley(shots){
  const rate=24000,seconds=48
  const pcm=Buffer.alloc(44+seconds*rate*2)
  pcm.write('RIFF',0)
  pcm.writeUInt32LE(pcm.length-8,4)
  pcm.write('WAVEfmt ',8)
  pcm.writeUInt32LE(16,16)
  pcm.writeUInt16LE(1,20)
  pcm.writeUInt16LE(1,22)
  pcm.writeUInt32LE(rate,24)
  pcm.writeUInt32LE(rate*2,28)
  pcm.writeUInt16LE(2,32)
  pcm.writeUInt16LE(16,34)
  pcm.write('data',36)
  pcm.writeUInt32LE(pcm.length-44,40)
  const frequencies={impact:83,whoosh:190,paper_flip:460,chime:720,radar_ping:490,click:1380}
  for(const [i,shot] of shots.entries()){
    const start=Math.round(rate*(i*6+.18))
    const noisy=['whoosh','paper_flip','impact'].includes(shot.effect)
    let state=27+i
    for(let n=0;n<rate*.45;n++){
      state=(Math.imul(state,1664525)+1013904223)>>>0
      const t=n/rate, hz=frequencies[shot.effect]
      const tone=Math.sin(2*Math.PI*(hz*t+hz*t*t*.5))
      const sample=(noisy?.58*tone+.42*(state/2147483648-1):tone)
        *Math.min(1,t*260)*Math.exp(-t*(shot.effect==='click'?36:10))*.37
      pcm.writeInt16LE(Math.round(32767*sample),44+(start+n)*2)
    }
  }
  return pcm
}
const ff=(...args)=>execFileSync('ffmpeg',['-v','error','-nostdin','-y',...args],{stdio:'inherit'})

function drawCaption(c,W,H,name,line,segmenter){
  const size=H>W?45:43,width=W*.86,x=W*.07
  c.font='700 '+size+'px '+font
  const lines=['']
  for(const {segment} of segmenter.segment(line)){
    const next=lines.at(-1)+segment
    if(lines.at(-1)&&c.measureText(next).width>width-54)lines.push(segment.trimStart())
    else lines[lines.length-1]=next
  }
  const step=size*1.4,y=H*.88-lines.length*step
  c.fillStyle='#081321ef'
  c.beginPath()
  c.roundRect(x,y,width,lines.length*step+52,16)
  c.fill()
  c.font='700 27px '+font
  c.fillStyle='#ffce82'
  c.fillText(name,x+26,y+32)
  c.font='700 '+size+'px '+font
  c.fillStyle='#fff5de'
  for(const [i,row] of lines.entries())c.fillText(row,x+26,y+36+(i+1)*step,width-52)
}

export async function renderProduction(out,story){
  if(!GlobalFonts.registerFromPath(asset('paper-lantern/Padauk-Bold.ttf'),font))throw Error('Could not load Burmese font')
  const encoder=videoEncoder(20)
  const actors=await Promise.all(['iris','sol'].map(character))
  const segmenter=new Intl.Segmenter('my',{granularity:'word'})
  const cues=story.shots.map(shot=>{
    const start=shot.startFrame/30+.48
    return {file:shot.audio,start,end:start+shot.duration,duration:shot.duration,text:shot.line,gain:1.6,fadeIn:.015,fadeOut:.04}
  })
  await writeFile(join(out,'effects.wav'),foley(story.shots))
  await copyFile(asset('fog-bell/score.m4a'),join(out,'score.m4a'))
  await writeFile(join(out,'burmese.srt'),subtitles(cues))
  const tracks=await loadAudioCues([...cues,{file:'score.m4a',gain:.26,fadeOut:.7},{file:'effects.wav',gain:.56}],out,48)
  const {inputs,mapping}=audioArgs(tracks,48)
  for(const [tag,W,H] of [['16x9',1920,1080],['9x16',1080,1920]]){
    const canvas=createCanvas(W,H),c=canvas.getContext('2d')
    const picture=join(out,'picture-'+tag+'.mp4')
    const partial=join(out,'partial-'+tag+'.mp4'),final=join(out,tag+'.mp4')
    const job=spawn('ffmpeg',['-v','error','-nostdin','-y','-f','rawvideo','-pix_fmt','rgba','-s',W+'x'+H,'-r','30','-i','-',
      '-an',...encoder,picture],{stdio:['pipe','inherit','inherit']})
    const done=once(job,'close')
    job.stdin.on('error',()=>{})
    try{
      for(const [i,shot] of story.shots.entries()){
        const cue=cues[i]
        for(let frame=shot.startFrame;frame<shot.endFrame;frame++){
          paint(c,W,H,story,shot,i,(frame-shot.startFrame)/30,actors)
          if(cue.start<=frame/30&&frame/30<cue.end)drawCaption(c,W,H,story.cast[shot.speaker],cue.text,segmenter)
          if(job.stdin.destroyed)throw Error('Video encoder stopped')
          if(!job.stdin.write(canvas.data())){
            const drained=await new Promise(resolve=>{
              const finish=ok=>{job.stdin.off('drain',drain);job.stdin.off('close',close);resolve(ok)}
              const drain=()=>finish(true),close=()=>finish(false)
              job.stdin.once('drain',drain)
              job.stdin.once('close',close)
            })
            if(!drained)throw Error('Video encoder stopped')
          }
        }
        console.log(tag+' · shot '+(i+1)+' / '+story.shots.length)
      }
      job.stdin.end()
      if((await done)[0]!==0)throw Error('Video encoding failed')
      ff('-i',picture,...inputs,...mapping,'-t','48','-c:v','copy','-movflags','+faststart',partial)
      ff('-xerror','-i',partial,'-f','null','-')
      await rename(partial,final)
      await unlink(picture)
    }finally{
      if(job.exitCode===null)job.kill()
    }
  }
  await writeFile(join(out,'ready.json'),JSON.stringify({seconds:48,frames:1440,files:['16x9.mp4','9x16.mp4','storyboard.json','burmese.srt']},null,2)+'\n')
  console.log('Finished both MP4s in '+out)
}
