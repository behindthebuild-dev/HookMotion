import {spawnSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'

function run(command,args,env=process.env){
  const result=spawnSync(command,args,{env,maxBuffer:64*1024*1024})
  if(result.error)throw result.error
  assert.equal(result.status,0,result.stderr.toString())
  return result.stdout
}

function sample(file,second){
  const pixels=run('ffmpeg',['-v','error','-ss',String(second),'-i',file,'-frames:v','1','-f','rawvideo','-pix_fmt','rgb24','-'])
  assert.equal(pixels.length,1080*1920*3)
  return createHash('sha256').update(pixels).digest('hex')
}

for(const [file,hook] of [['question.mp4','WILL HE MAKE IT?'],['prediction.mp4','HE HAS 3 SECONDS.']]){
  run(process.execPath,['render.mjs',hook],{...process.env,HOOK_OUTPUT:file})
  const info=JSON.parse(run('ffprobe',['-v','error','-select_streams','v:0','-show_entries','stream=width,height,nb_frames','-of','json',file]))
  assert.deepEqual(info.streams[0],{width:1080,height:1920,nb_frames:'240'})
}
assert.notEqual(sample('question.mp4',0),sample('prediction.mp4',0))
assert.equal(sample('question.mp4',6),sample('prediction.mp4',6))
console.log('Different opening frames and identical payoff at 6 seconds.')
