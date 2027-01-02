import {createCanvas,GlobalFonts} from '@napi-rs/canvas'
import {readFile,mkdir,rename,writeFile} from 'node:fs/promises'
import {execFileSync,spawn} from 'node:child_process'
import {once} from 'node:events'
import {dirname,join,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {character} from '../../cast.mjs'
import {videoEncoder} from '../../encoder.mjs'
import {audioArgs,loadAudioCues} from '../../film-audio.mjs'
import {subtitles} from '../../explainer/render.mjs'
import {drawPicture} from './picture.mjs'

const root=dirname(fileURLToPath(import.meta.url))
const read=async name=>JSON.parse((await readFile(join(root,name),'utf8')).replace(/^\uFEFF/,''))
const [episode,index]=await Promise.all([read('episode.json'),read('shot-index.json')])
const out=resolve(process.argv[2]??'output/fog-bell')
const phase=process.argv[3]??'all'
const seconds=index.frames/30
const dims=[['16x9',1920,1080],['9x16',1080,1920]]
if(index.frames!==1440||index.shots.length!==episode.shots.length)throw Error('Expected the complete 48-second VideoAgents board')
await mkdir(out,{recursive:true})
const actors=await Promise.all(['iris','sol'].map(character))
if(!GlobalFonts.registerFromPath(join(root,'../paper-lantern/Padauk-Bold.ttf'),'FogCaption'))throw Error('Could not load Padauk')
const captions=index.shots.map((shot,i)=>{
  const line=episode.shots[i]
  if(shot.dialogue[0]?.text!==line.line)throw Error('VideoAgents dialogue differs for '+shot.cut)
  const file='take-'+String(i+1).padStart(2,'0')+'.mp3'
  const duration=Number(execFileSync('ffprobe',['-v','error','-show_entries','format=duration','-of','csv=p=0',join(root,file)],{encoding:'utf8'}))
  const start=shot.startFrame/30+line.at
  const end=start+duration
  if(!Number.isFinite(end)||end>shot.endFrame/30)throw Error('Dialogue runs beyond '+shot.cut)
  return {file,start,end,duration,text:line.line,speaker:line.speaker}
})
const ff=(...args)=>execFileSync('ffmpeg',['-v','error','-nostdin','-y',...args],{stdio:'inherit'})
const encoder=phase==='mix'?null:videoEncoder(19)

function label(c,text,x,y,size,color,font='Arial'){
  c.font='700 '+size+'px '+font
  c.fillStyle=color
  c.fillText(text,x,y)
}
function drawCaption(c,W,H,cue){
  const size=W===1080?45:43, left=W*.07, width=W*.86
  const tokens=[...new Intl.Segmenter('my',{granularity:'word'}).segment(cue.text)].map(t=>t.segment)
  c.font='700 '+size+'px FogCaption'
  const lines=['']
  for(const token of tokens){
    const next=lines.at(-1)+token
    if(c.measureText(next).width>width-58&&lines.at(-1))lines.push(token.trimStart())
    else lines[lines.length-1]=next
  }
  const row=size*1.35, y=H*.855-lines.length*row
  c.fillStyle='#081321ee'
  c.beginPath()
  c.roundRect(left,y,width,lines.length*row+52,17)
  c.fill()
  label(c,cue.speaker,left+25,y+36,29,'#ffcc80','FogCaption')
  for(const [i,line] of lines.entries())label(c,line,left+25,y+39+(i+1)*row,size,'#f8f2e6','FogCaption')
}
async function picture(tag,W,H){
  const file=join(out,'picture-'+tag+'.mp4')
  const cv=createCanvas(W,H),c=cv.getContext('2d')
  const job=spawn('ffmpeg',['-v','error','-y','-f','rawvideo','-pix_fmt','rgba','-s',W+'x'+H,'-r','30','-i','-','-an',...encoder,file],
    {stdio:['pipe','inherit','inherit']})
  const done=once(job,'close')
  for(const [i,shot] of index.shots.entries()){
    for(let frame=shot.startFrame;frame<shot.endFrame;frame++){
      const t=(frame-shot.startFrame)/30
      c.save()
      drawPicture(c,W,H,i,t,actors)
      label(c,episode.title.toUpperCase(),W*.07,H*.085,W===1080?39:46,'#fff2d4')
      label(c,episode.shots[i].place.toUpperCase(),W*.071,H*.119,26,'#aac9d5')
      if(captions[i].start<=frame/30&&frame/30<captions[i].end)drawCaption(c,W,H,captions[i])
      c.restore()
      if(!job.stdin.write(cv.data()))await once(job.stdin,'drain')
    }
    console.log(tag,shot.cut,shot.endFrame+'/'+index.frames)
  }
  job.stdin.end()
  if((await done)[0]!==0)throw Error('Picture render failed')
}

if(phase!=='mix')for(const [tag,W,H] of dims.filter(([tag])=>phase==='all'||phase===tag))await picture(tag,W,H)
if(phase==='mix'||phase==='all'){
  const cues=await loadAudioCues([
    {file:'score.m4a',start:0,gain:.25,fadeIn:.15,fadeOut:.55},
    {file:'foley.m4a',start:0,gain:.58,fadeOut:.45},
    ...captions.map(({file,start,duration})=>({file,start,duration,gain:1.27,fadeIn:.025,fadeOut:.07}))
  ],root,seconds)
  const {inputs,mapping}=audioArgs(cues,seconds)
  mapping[1]=mapping[1].replace('alimiter=limit=0.95','volume=5dB,alimiter=limit=0.95')
  for(const [tag] of dims){
    const partial=join(out,'mux-'+tag+'.mp4'), final=join(out,'the-fog-bell-'+tag+'.mp4')
    ff('-i',join(out,'picture-'+tag+'.mp4'),...inputs,...mapping,'-c:v','copy','-movflags','+faststart',partial)
    ff('-xerror','-i',partial,'-f','null','-')
    await rename(partial,final)
  }
  await writeFile(join(out,'the-fog-bell.my.srt'),subtitles(captions))
}
