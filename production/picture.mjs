import {drawActor} from '../cast-paint.mjs'

const palettes={
  night:['#10162c','#273b57','#152b3c','#0b1728','#a9d8f3'],
  dusk:['#222743','#bf7050','#4b4c56','#241d35','#ffe4a8'],
  dawn:['#3e476b','#d88c74','#566972','#283c53','#ffe5b1']
}

export function paint(c,W,H,story,shot,i,t,actors){
  const [zenith,horizon,ground,shadow,light]=palettes[shot.look]
  const portrait=H>W,u=(portrait?W:H)/1080
  const plane=H*.71
  const gradient=c.createLinearGradient(0,0,0,H)
  gradient.addColorStop(0,zenith)
  gradient.addColorStop(.73,horizon)
  gradient.addColorStop(1,shadow)
  c.fillStyle=gradient
  c.fillRect(0,0,W,H)
  const polygon=(points,fill)=>{
    c.fillStyle=fill
    c.beginPath()
    c.moveTo(...points[0])
    for(const pt of points.slice(1))c.lineTo(...pt)
    c.closePath()
    c.fill()
  }
  const circle=(x,y,r,fill)=>{
    c.fillStyle=fill
    c.beginPath()
    c.arc(x,y,r,0,Math.PI*2)
    c.fill()
  }
  const rect=(x,y,w,h,fill)=>{c.fillStyle=fill;c.fillRect(x,y,w,h)}
  circle(W*.76,H*.26,u*79,light)
  for(let j=0;j<15;j++){
    const x=j*W/14-(t*3+j%3*12)*u
    const dy=(110+(j*73)%270)*u
    if(shot.setting==='city'||shot.setting==='interior'){
      rect(x,plane-dy,W*.067,dy,ground)
      for(let row=0;row<4;row++)rect(x+W*.021,plane-dy+u*(22+row*28),u*9,u*7,light+'77')
    }else if(shot.setting==='forest'){
      polygon([[x-u*53,plane],[x,plane-dy-u*45],[x+u*48,plane]],ground)
    }else{
      polygon([[x,plane],[x+W*.075,plane-dy*.63],[x+W*.16,plane]],ground)
    }
  }
  rect(0,plane,W,H-plane,shadow)
  for(let j=0;j<42;j++){
    const x=(j*241+t*23)%W, y=plane+((j*61)%1250)/1250*(H-plane)
    rect(x,y,(23+j%5*10)*u,1.5*u,light+'42')
  }
  const close=shot.framing==='close'
  const scale=(close?1.95:1.44)*u
  const moving=shot.action==='run'||shot.action==='return'
  const progress=Math.min(1,t/5)
  const x=W*(moving?.24+.39*progress:.40+.025*Math.sin(t*.8))
  const y=H*(portrait?.68:.64)
  c.save()
  c.translate(x,y)
  c.scale(scale,scale)
  drawActor(c,actors[shot.speaker],t,moving?.84:.07,shot.action==='reach'||shot.action==='signal'?.9:.28)
  c.restore()
  if(!close){
    c.save()
    c.translate(W*.77,y-13*u)
    c.scale(-1.08*u,1.08*u)
    drawActor(c,actors[1-shot.speaker],t,.04,.12)
    c.restore()
  }
  const px=W*.57,py=y-56*u
  if(shot.prop==='lamp'||shot.prop==='signal'){
    const radius=(79+14*Math.sin(t*3))*u
    const glow=c.createRadialGradient(px,py,0,px,py,radius)
    glow.addColorStop(0,'#ffde91dd')
    glow.addColorStop(1,'#ffde9100')
    circle(px,py,radius,glow)
    rect(px-12*u,py-14*u,24*u,26*u,'#ffdc91')
  }else if(shot.prop==='key'){
    circle(px,py,15*u,'#f8d280')
    rect(px,py-4*u,47*u,8*u,'#f8d280')
    rect(px+36*u,py,8*u,15*u,'#f8d280')
  }else if(shot.prop==='parcel'){
    rect(px-31*u,py-25*u,62*u,50*u,'#c38b59')
    rect(px-4*u,py-25*u,8*u,50*u,'#ffda9f')
  }
  const edge=portrait?.09:.065
  c.font='700 '+Math.round(u*(portrait?39:44))+'px Arial'
  c.fillStyle='#fff2d4'
  c.fillText(story.title.toUpperCase(),W*edge,H*.085,W*(1-edge*2))
  c.font='600 '+Math.round(25*u)+'px Arial'
  c.fillStyle='#c4d9e9'
  c.fillText(shot.place,W*edge,H*.127,W*(1-edge*2))
  const fade=1-Math.min(1,t*7,(6-t)*(i===7?1.6:10))
  if(fade>0)rect(0,0,W,H,'rgba(5,10,20,'+fade+')')
}
