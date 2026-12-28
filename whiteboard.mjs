import {eases} from 'animejs'
import {drawActor} from './cast.mjs'

const ink='#122738'
const accent='#17745e'
const load='#d35c3d'
const copy=['LIFT MORE WITH LESS','MOVE THE PIVOT','TWO TO ONE','HALF THE FORCE']

function stroke(c,points,color,width){
  c.beginPath()
  c.moveTo(...points[0])
  for(const point of points.slice(1))c.lineTo(...point)
  c.strokeStyle=color
  c.lineWidth=width
  c.stroke()
}

function label(c,text,x,y,size,color=ink,maxWidth=920){
  c.font='bold '+size+'px Arial'
  c.fillStyle=color
  c.fillText(text,x,y,maxWidth)
}

export function whiteboard(c,t,actor,captions){
  const shift=eases.inOutQuad(Math.min(1,Math.max(0,t-2)))
  const lift=eases.inOutQuad(Math.min(1,Math.max(0,t-4.5)))
  const pivot=480+120*shift
  const slope=-.27*lift
  const beamY=x=>1115+(x-pivot)*slope
  const beat=t<2?0:t<3.5?1:t<5.5?2:3

  c.fillStyle='#eff3eb'
  c.fillRect(0,0,1080,1920)
  c.lineCap='round'
  c.lineJoin='round'
  c.textAlign='left'
  label(c,'ILLUSTRATED MECHANICS     /     LEVERS',80,168,33,accent)
  label(c,captions[beat]??copy[beat],76,313,105)
  stroke(c,[[80,355],[80+920*t/8,355]],accent,9)
  c.fillStyle='#fcfcf6'
  c.beginPath()
  c.roundRect(72,472,936,1040,34)
  c.fill()
  c.save()
  c.beginPath()
  c.roundRect(72,472,936,1040,34)
  c.clip()
  for(let x=102;x<1008;x+=48)stroke(c,[[x,472],[x,1512]],'#dfebe4',2)
  for(let y=496;y<1512;y+=48)stroke(c,[[72,y],[1008,y]],'#dfebe4',2)
  c.restore()

  const left=120
  const right=840
  c.fillStyle=accent
  c.beginPath()
  c.moveTo(pivot,1115)
  c.lineTo(pivot-76,1252)
  c.lineTo(pivot+76,1252)
  c.closePath()
  c.fill()
  stroke(c,[[left,beamY(left)],[930,beamY(930)]],ink,23)
  c.fillStyle=load
  c.beginPath()
  c.roundRect(right-66,beamY(right)-124,132,118,18)
  c.fill()
  c.textAlign='center'
  label(c,'LOAD',right,beamY(right)-53,30,'#fff')

  c.save()
  c.translate(244,beamY(244)-92)
  c.scale(.76,.76)
  c.scale(-1,1)
  drawActor(c,actor,t,0,.25+.48*lift)
  c.restore()

  stroke(c,[[left,1352],[pivot-15,1352]],accent,6)
  stroke(c,[[pivot+15,1352],[right,1352]],load,6)
  for(const x of [left,pivot,right])stroke(c,[[x,1327],[x,1375]],ink,4)
  label(c,((pivot-left)/120).toFixed(1)+' units', (left+pivot)/2,1428,41,accent)
  label(c,((right-pivot)/120).toFixed(1)+' units',(pivot+right)/2,1428,41,load)
  if(t>=4.5){
    const arrowY=beamY(left)-31
    stroke(c,[[left,arrowY-95],[left,arrowY]],accent,9)
    stroke(c,[[left-18,arrowY-22],[left,arrowY],[left+18,arrowY-22]],accent,9)
  }
  if(t>=5.5){
    c.textAlign='left'
    label(c,'EFFORT × DISTANCE',80,1640,46,accent)
    label(c,'Longer arm. Less push.',80,1721,53)
  }
}
