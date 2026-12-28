import {styleFor,skyTexture} from './crossing-styles.mjs'
import {terrain,easeInOutCubic} from './motion.mjs'
import {interpolate} from 'remotion'
import {drawActor} from './cast.mjs'

export function crossing(c,t,actor,beats,style='ember'){
  const look=styleFor(style)
  const sample=(times,values)=>interpolate(t,times,values,{extrapolateLeft:'clamp',extrapolateRight:'clamp'})
  const paper=c.createLinearGradient(0,0,0,1920)
  paper.addColorStop(0,look.sky[0])
  paper.addColorStop(.7,look.sky[1])
  paper.addColorStop(1,look.sky[2])
  c.fillStyle=paper
  c.fillRect(0,0,1080,1920)
  function polygon(points,color){
    c.fillStyle=color
    c.beginPath()
    for(const p of points)c.lineTo(...p)
    c.closePath()
    c.fill()
  }
  const dark=look.ground
  const ember=look.accent
  skyTexture(c,look,t)
  c.fillStyle=ember
  c.beginPath()
  c.arc(690,809-14*t,307,0,Math.PI*2)
  if(look.grid){
    c.lineWidth=5
    c.strokeStyle=ember
    c.setLineDash([20,16])
    c.stroke()
    c.setLineDash([])
  }else{
    c.fill()
  }
  for(let j=0;j<4;j++){
    const ridge=[[0,1920]]
    for(let i=0;i<=110;i++){
      const d=i*10+t*(4+j*7)
      ridge.push([i*10,886+j*136+100*Math.sin(d/152+j)+37*Math.sin(d/48)+64*(terrain(d/42,j)-.5)])
    }
    polygon([...ridge,[1080,1920]],look.ridges[j])
    if(look.outline){
      c.beginPath()
      for(const pt of ridge.slice(1))c.lineTo(...pt)
      c.lineWidth=4
      c.strokeStyle=look.outline
      c.stroke()
    }
  }
  const x=sample([0,2,3.8,5,8],[201,347,756,840,893])
  const arc=Math.sin(Math.PI*sample([2,3.8],[0,1]))
  const climb=sample([3.8,4,5,8],[0,40,0,0])
  const drop=900*easeInOutCubic(sample([1.84,3.3],[0,1]))
  polygon([[0,1270+drop],[375,1270+drop],[296,1440+drop],[318,1490+drop],[90,1920+drop],[0,1920+drop]],dark)
  polygon([[741,1270],[1080,1270],[1080,1920],[881,1920],[792,1470]],dark)
  for(let i=0;i<60;i++){
    const u=(i*13+t*77)%1140
    const v=560+i*37%920+Math.sin(t+i)*19
    polygon([[u,v],[u+21,v-7],[u+5,v+3]],look.particles)
  }
  c.save()
  c.translate(x,1152-389*arc+climb*.33+Math.sin(t*13)*5)
  c.rotate(.15*arc)
  if(look.grid){
    c.shadowColor='#8ce6ff'
    c.shadowBlur=12
  }
  drawActor(c,actor,t,t<4.1?.87:.08,arc)
  c.restore()
  const stage=t<2?0:t<3.8?1:t<5.5?2:3
  const copy=beats[stage]??['ONE STEP LEFT','THE EDGE GAVE WAY','STILL HERE','KEEP MOVING'][stage]
  if(look.scanlines){
    c.fillStyle=look.scanlines
    for(let y=440;y<1920;y+=14)c.fillRect(0,y,1080,3)
  }
  c.fillStyle=look.ink
  c.textAlign='left'
  c.font='bold 32px Arial'
  c.fillText('THE CROSSING     /     '+look.title,80,163)
  c.font='bold 114px Arial'
  c.fillText(copy,74,324,920)
  c.fillStyle=ember
  c.fillRect(80,374,920*t/8,9)
}
