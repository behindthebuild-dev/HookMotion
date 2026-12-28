import {spawn} from 'node:child_process'
import {createCanvas,ImageData} from '@napi-rs/canvas'

const width=1080
const height=1920

// Normalize the clip to the film clock and hold its last frame when a shot outlasts it.
export async function* footageFrames({file,start},count){
  const filter='fps=30,scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,setsar=1,tpad=stop_mode=clone:stop=-1'
  const decoder=spawn('ffmpeg',[
    '-v','error','-nostdin','-ss',String(start),'-i',file,'-map','0:v:0',
    '-an','-vf',filter,'-frames:v',String(count),'-c:v','rawvideo','-threads','1',
    '-pix_fmt','rgba','-f','rawvideo','pipe:1'
  ],{stdio:['ignore','pipe','inherit']})
  const done=new Promise(resolve=>{
    decoder.once('error',error=>resolve(error))
    decoder.once('close',code=>resolve(code===0?null:Error('FFmpeg could not decode '+file)))
  })
  const canvas=createCanvas(width,height)
  const context=canvas.getContext('2d')
  const pixels=new ImageData(width,height)
  let used=0
  let frames=0
  try{
    for await(const chunk of decoder.stdout){
      for(let offset=0;offset<chunk.length;){
        const length=Math.min(chunk.length-offset,pixels.data.length-used)
        pixels.data.set(chunk.subarray(offset,offset+length),used)
        used+=length
        offset+=length
        if(used===pixels.data.length){
          context.putImageData(pixels,0,0)
          used=0
          frames++
          yield canvas
        }
      }
    }
    const error=await done
    if(error)throw error
    if(frames!==count)throw Error('Not enough video frames at the requested offset in '+file)
  }finally{
    if(decoder.exitCode===null&&decoder.signalCode===null)decoder.kill()
  }
}

export async function* filmBackgrounds(shots){
  for(const shot of shots){
    const count=shot.end-shot.start
    if(shot.footage){
      yield* footageFrames(shot.footage,count)
    }else{
      for(let i=0;i<count;i++)yield undefined
    }
  }
}
