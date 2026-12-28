import Zdog from 'zdog'
import Two from 'two.js'
import Konva from 'konva'
import {eases} from 'animejs'

const pod = new Zdog.Anchor()
new Zdog.Hemisphere({addTo:pod,diameter:204,color:'#87f7ff',backface:'#154d72',stroke:6})
new Zdog.Ellipse({addTo:pod,diameter:286,stroke:38,color:'#f5a846'})
for(let index=0;index<8;index++){
  const angle=index*Math.PI/4
  new Zdog.Shape({addTo:pod,translate:{x:144*Math.cos(angle),y:144*Math.sin(angle)},stroke:21,color:'#fff7db'})
}

const cable=new Konva.Line({tension:0,stroke:'#ffcf6a',strokeWidth:12})
const dock=new Two.Vector(540,1380)
const start=new Two.Vector(160,920)
const arrival=new Two.Vector(540,1160)

export function rescue(c,t){
  const reach=eases.outCubic(Math.max(0,Math.min(1,(t-2)/1.25)))
  const climb=eases.inOutQuad(Math.max(0,Math.min(1,(t-3.25)/3)))
  const hero=start.clone().lerp(arrival,reach)
  hero.y+=Math.sin(t*3)*24*(1-reach)-360*climb
  hero.x+=Math.sin(t*2)*70*(1-reach)
  const ship=dock.clone()
  ship.y+=630*(1-reach)-360*climb
  c.save()
  c.translate(ship.x,ship.y)
  pod.rotate.x=1.1
  pod.rotate.z=t*1.6
  pod.updateGraph()
  pod.renderGraphCanvas(c)
  c.restore()

  const hand=hero.clone().add(new Two.Vector(110,-100))
  const end=ship.clone().lerp(hand,reach)
  cable.points([ship.x+140,ship.y,end.x,end.y])
  const [x,y,u,v]=cable.points()
  c.beginPath()
  c.moveTo(x,y)
  c.lineTo(u,v)
  c.lineWidth=cable.strokeWidth()
  c.strokeStyle=cable.stroke()
  c.stroke()
  return hero
}
