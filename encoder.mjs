import {spawnSync} from 'node:child_process'

// Identical input format for Native Canvas and Studio. Keep RGB until the NVENC upload.
let ready=false
export function videoEncoder(quality=17){
  const mode=process.env.HOOKMOTION_ENCODER??'nvenc'
  if(mode==='software')return ['-c:v','libx264','-pix_fmt','yuv420p','-preset','veryfast','-crf',String(quality)]
  if(mode!=='nvenc')throw Error('Expected HOOKMOTION_ENCODER=nvenc or software')
  const args=['-c:v','h264_nvenc','-gpu','0','-pix_fmt','rgba','-preset','p4','-rc','vbr','-cq',String(quality),'-b:v','0','-g','60']
  if(!ready){
    // An FFmpeg build can list NVENC even when the driver or device is unavailable.
    const probe=spawnSync('ffmpeg',['-v','error','-nostdin','-f','rawvideo','-pix_fmt','rgba','-s','192x128',
      '-i','-','-frames:v','1',...args,'-f','null','-'],{input:Buffer.alloc(192*128*4),timeout:12000})
    if(probe.status!==0)throw Error('NVIDIA NVENC unavailable on GPU 0. Export stopped. '+
      (probe.error?.message||probe.stderr.toString()).slice(0,280))
    ready=true
    console.error('Video • NVIDIA NVENC H.264 • GPU 0 • RGBA input')
  }
  return args
}
