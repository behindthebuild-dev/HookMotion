import {interpolate} from 'remotion'

export function gravity(c,frame,line,dot,mint,red){
  const track=(times,values)=>interpolate(frame,times,values,{
    extrapolateLeft:'clamp',extrapolateRight:'clamp'
  })
  const arrival=track([0,59,90,145,180,240],[0,.22,.5,.78,1,1])
  const angle=arrival*Math.PI*2
  const x=540+338*Math.sin(angle)
  const y=1100+338*Math.cos(angle)
  c.save()
  c.translate(540,1100)
  c.rotate(-angle)
  for(let i=0;i<40;i++){
    c.rotate(Math.PI/20)
    line(0,370,0,i%5===0?416:387,i%5===0?mint:'#ffffff77',9)
  }
  c.restore()
  const radius=track([0,60,90,150,180,240],[90,90,130,130,90,90])
  const halo=c.createRadialGradient(540,1100,0,540,1100,radius*1.6)
  halo.addColorStop(0,red)
  halo.addColorStop(1,'#ff553300')
  dot(540,1100,radius*1.6,halo)
  dot(540,1100,radius,red)
  dot(540-radius*.34,1100-radius*.39,radius*.23,'#ffb896')
  return {x,y,angle:-angle,radius}
}
