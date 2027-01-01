import {drawActor} from '../cast-paint.mjs'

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

export function drawFrame({stage,scene,actor,artwork},story,frame,font){
  const t=(frame-scene.start)/30
  stage.seekTo(t*(scene.mode==='demo'?stage.meta.duration/scene.seconds:1))
  const c=stage.ctx
  if(artwork){
    const width=stage.safe.w-120
    const height=stage.isPortrait?780:460
    const scale=Math.min(width/artwork.width,height/artwork.height)
    const w=artwork.width*scale,h=artwork.height*scale
    const mid=stage.isPortrait?1050:580
    c.save()
    c.fillStyle='#0c151e'
    c.fillRect(stage.safe.left+24,mid-height/2-16,stage.safe.w-48,height+32)
    c.drawImage(artwork,(stage.W-w)/2,mid-h/2,w,h)
    c.restore()
  }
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
