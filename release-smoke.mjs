import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {copyFile,mkdtemp,readFile,rm,writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'

const root=fileURLToPath(new URL('.',import.meta.url))
const workspace=await mkdtemp(join(tmpdir(),'hookmotion-check-'))

function run(command,args,env=process.env){
  const result=spawnSync(command,args,{cwd:root,encoding:'utf8',env})
  if(result.error)throw result.error
  assert.equal(result.status,0,result.stderr||result.stdout)
  return result.stdout
}
const node=(file,...args)=>run(process.execPath,[file,...args])
const probe=file=>JSON.parse(run('ffprobe',['-v','error','-show_streams','-of','json',file])).streams

function checkVideo(file,frameCount){
  const video=probe(file).find(stream=>stream.codec_type==='video')
  assert.deepEqual([video.width,video.height,Number(video.nb_frames)],[1080,1920,frameCount])
}

try{
  const sample=join(root,'films','delivery')
  const storyboard=join(workspace,'delivery.json')
  for(const name of ['shop.png','rooftop.png','delivery-door.png','parcel.png','foley.mp3']){
    await copyFile(join(sample,name),join(workspace,name))
  }
  await copyFile(join(sample,'last-delivery.json'),storyboard)
  node('story-preview.mjs',storyboard)
  const video=join(workspace,'delivery.mp4')
  checkVideo(video,300)
  const sound=probe(video).find(stream=>stream.codec_type==='audio')
  assert.equal(Number(sound.duration),10)
  const gif=probe(join(workspace,'delivery.gif'))[0]
  assert.equal(Number(gif.nb_frames),60)
  const sheet=probe(join(workspace,'delivery-shots-01.png'))[0]
  assert.deepEqual([sheet.width,sheet.height],[744,556])
  const captions=await readFile(join(workspace,'delivery.vtt'),'utf8')
  assert.match(captions,/00:00:02\.500 --> 00:00:06\.200/)
  assert.match(captions,/00:00:06\.200 --> 00:00:06\.500\nGOT IT!/)
  assert.match(captions,/00:00:06\.500 --> 00:00:10\.000/)

  const exported=join(workspace,'hyperframes')
  node('export-hyperframes.mjs',video,exported)
  const html=await readFile(join(exported,'index.html'),'utf8')
  assert.match(html,/data-width="1080" data-height="1920" data-start="0" data-duration="10"/)
  assert.match(html,/<audio id="soundtrack"/)
  assert.equal(probe(join(exported,'shot-audio.m4a'))[0].codec_type,'audio')

  for(const [name,...args] of [
    ['blueprint','--crossing','--style','blueprint'],
    ['orbit','--orbit','--character','iris'],
    ['gravity','--gravity','--character','sol'],
    ['whiteboard','--whiteboard']
  ]){
    const path=join(workspace,name+'.mp4')
    run(process.execPath,['render.mjs',...args],{...process.env,HOOK_OUTPUT:path})
    checkVideo(path,240)
    assert.ok(!probe(path).some(stream=>stream.codec_type==='audio'))
  }

  const footage=join(workspace,'footage.mp4')
  run('ffmpeg',['-v','error','-f','lavfi','-i','color=red:s=320x180:r=24:d=0.5',
    '-f','lavfi','-i','color=blue:s=320x180:r=24:d=0.5',
    '-f','lavfi','-i','sine=frequency=460:sample_rate=48000:duration=0.4',
    '-filter_complex_threads','1','-filter_complex','[0:v][1:v]concat=n=2:v=1:a=0[v];[2:a]adelay=400:all=1,apad=whole_dur=1[a]',
    '-map','[v]','-map','[a]','-c:v','libx264','-c:a','aac',footage])
  const mixed=join(workspace,'footage-story.json')
  await writeFile(mixed,JSON.stringify({shots:[
    {seconds:1,caption:'Footage',footage:{file:'footage.mp4',start:.25,audioGain:.8}},
    {seconds:.5,caption:'Cut'}
  ]}))
  const mixedVideo=join(workspace,'footage-story.mp4')
  run(process.execPath,['render.mjs','--film',mixed],{...process.env,HOOK_OUTPUT:mixedVideo})
  checkVideo(mixedVideo,45)
  assert.equal(Number(probe(mixedVideo).find(stream=>stream.codec_type==='audio').duration),1.5)
  const intervals=spawnSync('ffmpeg',['-hide_banner','-i',mixedVideo,'-vn','-af',
    'silencedetect=n=-40dB:d=0.08','-f','null','-'],{encoding:'utf8'})
  assert.equal(intervals.status,0,intervals.stderr)
  const onset=Number(intervals.stderr.match(/silence_end: ([\d.]+)/)?.[1])
  assert.ok(Math.abs(onset-.15)<.02,intervals.stderr)
  const chroma=seconds=>{
    const result=spawnSync('ffmpeg',['-v','error','-ss',String(seconds),'-i',mixedVideo,
      '-frames:v','1','-vf','crop=2:2:100:1500,format=rgb24','-f','rawvideo','pipe:1'])
    assert.equal(result.status,0,result.stderr.toString())
    assert.equal(result.stdout.length,12)
    return result.stdout
  }
  const red=chroma(0)
  const blue=chroma(.5)
  assert.ok(red[0]>200&&red[2]<40)
  assert.ok(blue[0]<40&&blue[2]>200)
  assert.deepEqual(chroma(.9),blue)

  const invalid=join(workspace,'invalid.json')
  await writeFile(invalid,JSON.stringify({shots:[{seconds:1,caption:'invalid',camera:[{t:0,x:540,y:960,scale:.7}]}]}))
  const rejection=spawnSync(process.execPath,['render.mjs','--film',invalid],{cwd:root,encoding:'utf8'})
  assert.notEqual(rejection.status,0)
  assert.match(rejection.stderr,/camera has an invalid scale/)
  console.log('Passed: 4 scene exports, story MP4, footage, audio, GIF, VTT, HyperFrames package and invalid camera rejection.')
}finally{
  await rm(workspace,{recursive:true,force:true})
}
