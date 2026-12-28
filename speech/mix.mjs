import {readFile} from 'node:fs/promises'
import {execFileSync} from 'node:child_process'
import {dirname,resolve} from 'node:path'
import {loadAudioCues} from '../film-audio.mjs'

const [video,manifest,output]=process.argv.slice(2)
if(!video||!manifest||!output||!output.toLowerCase().endsWith('.mp4')||resolve(video)===resolve(output)){
  throw Error('Usage: node speech/mix.mjs original.mp4 cues.json dubbed.mp4')
}
const metadata=JSON.parse(execFileSync('ffprobe',['-v','error','-show_streams','-of','json',video],{encoding:'utf8'}))
const picture=metadata.streams.find(stream=>stream.codec_type==='video')
const seconds=Number(picture?.duration)
if(!Number.isFinite(seconds)||seconds<=0)throw Error('Expected a video with a readable duration')
const config=JSON.parse(await readFile(manifest,'utf8'))
const cues=await loadAudioCues(config.audio,dirname(resolve(manifest)),seconds)
if(!cues.length)throw Error('Supply at least one dialogue cue')
if(cues.some(cue=>cue.file===resolve(output)))throw Error('Choose a separate output file')

const rate=48000
const dialogue=new Float32Array(Math.round(seconds*rate))
for(const [index,cue] of cues.entries()){
  const speed=config.audio[index].speed??1
  if(!Number.isFinite(speed)||speed<.5||speed>2)throw Error('Cue speed must be between 0.5 and 2')
  const filters=['asetpts=PTS-STARTPTS']
  if(speed!==1)filters.push('atempo='+speed)
  filters.push('highpass=f=85')
  const pcm=execFileSync('ffmpeg',['-nostdin','-v','error','-ss',String(cue.offset),'-i',cue.file,
    '-map','0:a:0','-af',filters.join(','),'-t',String(cue.duration),'-ac','1','-ar',String(rate),
    '-f','f32le','pipe:1'],{maxBuffer:Math.ceil(cue.duration*rate*4)+65536})
  const start=Math.round(cue.start*rate)
  const count=Math.min(pcm.length/4,dialogue.length-start)
  if(!count)throw Error('Empty audio for cue '+(index+1))
  for(let sample=0;sample<count;sample++){
    const attack=cue.fadeIn?sample/(cue.fadeIn*rate):1
    const release=cue.fadeOut?(count-1-sample)/(cue.fadeOut*rate):1
    dialogue[start+sample]+=pcm.readFloatLE(sample*4)*cue.gain*Math.min(1,attack,release)
  }
}

const limiter='alimiter=limit=0.8:level=0:latency=1'
const voices='[1:a:0]aformat=channel_layouts=stereo'
const mix=metadata.streams.some(stream=>stream.codec_type==='audio')
  ? voices+',asplit[dialogue][control];'+
    '[0:a:0]aresample=48000,aformat=channel_layouts=stereo,apad[original];'+
    '[original][control]sidechaincompress=threshold=0.015:ratio=5:attack=12:release=320[ducked];'+
    '[ducked][dialogue]amix=inputs=2:duration=shortest:normalize=0,'+limiter+'[mix]'
  : voices+','+limiter+'[mix]'
execFileSync('ffmpeg',['-v','error','-y','-i',video,'-f','f32le','-ar',String(rate),'-ac','1','-i','pipe:0',
  '-filter_complex',mix,'-map','0:v:0','-map','[mix]','-map','0:s?',
  '-c:v','copy','-c:s','copy','-c:a','aac','-b:a','224k','-t',String(seconds),
  '-movflags','+faststart',output],{input:Buffer.from(dialogue.buffer),stdio:['pipe','inherit','inherit']})
