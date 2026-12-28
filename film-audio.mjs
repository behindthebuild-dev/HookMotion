import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {access} from 'node:fs/promises'
import {resolve} from 'node:path'

const probe=promisify(execFile)

export async function footageAudioCue(footage,firstFrame,frameCount,label){
  const {file,start:offset,audioGain:gain}=footage
  if(!gain)return null
  const {stdout}=await probe('ffprobe',['-v','error','-select_streams','a:0','-show_entries','stream=index','-of','csv=p=0',file])
  if(!stdout.trim())throw Error(label+' footage has no audio track')
  return {file,offset,gain,start:firstFrame/30,duration:frameCount/30,preserveTimeline:true}
}

export async function loadAudioCues(cues,base,seconds,{useSpeed=false}={}){
  if(!Array.isArray(cues))throw Error('audio must be an array of cue objects')
  return Promise.all(cues.map(async (cue,index)=>{
    const label='Audio cue '+(index+1)
    if(!cue||typeof cue.file!=='string'||!cue.file.trim())throw Error(label+' needs a local file')
    const {start=0,offset=0,gain=1,duration,fadeIn=0,fadeOut=0}=cue
    const speed=useSpeed?cue.speed??1:1
    if(!Number.isFinite(speed)||speed<.5||speed>2)throw Error(label+' speed must be between 0.5 and 2')
    if(!Number.isFinite(start)||start<0||start>=seconds)throw Error(label+' start must be inside the film')
    if(!Number.isFinite(offset)||offset<0)throw Error(label+' offset must be nonnegative')
    if(!Number.isFinite(gain)||gain<0||gain>4)throw Error(label+' gain must be between 0 and 4')
    if(duration!==undefined&&(!Number.isFinite(duration)||duration<=0))throw Error(label+' duration must be positive')
    const file=resolve(base,cue.file)
    await access(file)
    if(![fadeIn,fadeOut].every(value=>Number.isFinite(value)&&value>=0)){
      throw Error(label+' fade durations must be nonnegative')
    }
    let length=Math.min(duration??seconds,seconds-start)
    if(fadeOut>0){
      const {stdout}=await probe('ffprobe',['-v','error','-select_streams','a:0',
        '-show_entries','stream=duration:format=duration','-of','json',file])
      const metadata=JSON.parse(stdout)
      const streamDuration=Number(metadata.streams[0]?.duration)
      const sourceDuration=Number.isFinite(streamDuration)?streamDuration:Number(metadata.format?.duration)
      if(!metadata.streams.length||!Number.isFinite(sourceDuration)||sourceDuration<=offset){
        throw Error(label+' needs audio after its offset for a fade-out')
      }
      length=Math.min(length,(sourceDuration-offset)/speed)
    }
    return {file,start,offset,gain,duration:length,fadeIn:Math.min(fadeIn,length),fadeOut:Math.min(fadeOut,length)}
  }))
}

export function audioArgs(cues,seconds){
  if(cues.length===0)return {inputs:[], mapping:[]}
  const inputs=cues.flatMap(cue=>['-i',cue.file])
  const tracks=cues.map((cue,i)=>{
    const delay=Math.round(cue.start*1000)
    const align=cue.preserveTimeline?`aresample=48000:async=1:first_pts=0,`:''
    const attack=cue.fadeIn?`afade=t=in:d=${cue.fadeIn},`:''
    const release=cue.fadeOut?`afade=t=out:st=${cue.duration-cue.fadeOut}:d=${cue.fadeOut},`:''
    return `[${i+1}:a:0]${align}atrim=start=${cue.offset}:duration=${cue.duration},asetpts=PTS-STARTPTS,aresample=48000,aformat=channel_layouts=stereo,${attack}${release}volume=${cue.gain},adelay=${delay}:all=1[a${i}]`
  })
  const pads=cues.map((_,i)=>`[a${i}]`).join('')
  tracks.push(pads+`amix=inputs=${cues.length}:duration=longest:normalize=0,alimiter=limit=0.95:level=0:latency=1,apad,atrim=duration=${seconds}[mix]`)
  const mapping=['-filter_complex',tracks.join(';'),'-map','0:v:0','-map','[mix]','-c:a','aac','-b:a','192k']
  return {inputs,mapping}
}
