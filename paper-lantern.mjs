import {videoEncoder} from './encoder.mjs'
import {execFileSync} from 'node:child_process'
import {mkdir, mkdtemp, rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join, resolve} from 'node:path'
import {fileURLToPath} from 'node:url'

if(process.argv.length>3)throw Error('Usage: node paper-lantern.mjs [output-directory]')
const root=fileURLToPath(new URL('.',import.meta.url))
const assets=join(root,'films','paper-lantern')
const output=resolve(process.argv[2]??'output/paper-lantern')
if(output===assets)throw Error('Choose an output folder outside the sample assets')
const scratch=await mkdtemp(join(tmpdir(),'hookmotion-lantern-'))
const picture=join(scratch,'picture.mp4')
const bed=join(scratch,'bed.mp4')
const full=join(output,'Paper-Lantern-Full.mp4')
const preview=join(output,'Paper-Lantern-Preview.mp4')
const run=(command,args,env=process.env)=>execFileSync(command,args,{cwd:root,env,stdio:'inherit'})
const ff=(...args)=>run('ffmpeg',['-nostdin','-v','error','-y',...args])

try{
  await mkdir(output,{recursive:true})
  const compact=process.env.HOOKMOTION_PREVIEW_ONLY==='1'
  const pictureMaster=compact&&process.env.HOOKMOTION_PICTURE_MASTER
  if(!pictureMaster){
    const flags=compact?['--expose-gc','--max-old-space-size=96']:[]
    run(process.execPath,[...flags,'render.mjs','--film',join(assets,'story.json')],{...process.env,HOOK_OUTPUT:picture})
  }
  ff('-i',pictureMaster||picture,'-i',join(assets,'soundtrack.m4a'),'-map','0:v:0','-map','1:a:0','-c','copy',bed)
  run(process.execPath,['speech/mix.mjs',bed,join(assets,'cues.json'),compact?preview:full])
  if(!compact){
    const encoder=videoEncoder(20)
    if(encoder[1]==='libx264')encoder.push('-preset','fast')
    ff('-i',full,'-vf','scale=540:960',...encoder,'-c:a','copy','-movflags','+faststart',preview)
  }
  const exports=compact?[[preview,540,960]]:[[full,1080,1920],[preview,540,960]]
  for(const [path,width,height] of exports){
    const {streams}=JSON.parse(execFileSync('ffprobe',['-v','error','-show_streams','-of','json',path]))
    const video=streams.find(stream=>stream.codec_type==='video')
    const audio=streams.find(stream=>stream.codec_type==='audio')
    if(video?.width!==width||video.height!==height||Number(video.nb_frames)!==1440||
      Number(video.duration)!==48||Number(audio?.duration)!==48)throw Error('Unexpected streams in '+path)
    run('ffmpeg',['-nostdin','-v','error','-xerror','-i',path,'-f','null','-'])
  }
  console.log(JSON.stringify({preview,full:compact?undefined:full,seconds:48,frames:1440}))
}finally{
  await rm(scratch,{recursive:true,force:true})
}
