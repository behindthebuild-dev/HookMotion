import {drawActor} from '../../cast-paint.mjs'

const clamp=(x)=>Math.max(0,Math.min(1,x))
const smooth=x=>{const v=clamp(x);return v*v*(3-2*v)}

export function drawPicture(c,W,H,i,t,actors){
  const portrait=H>W, dawn=i===7
  const unit=(portrait?W:H)/1080
  const sky=c.createLinearGradient(0,0,0,H*.77)
  sky.addColorStop(0,dawn?'#283554':'#0b1222')
  sky.addColorStop(1,dawn?'#e69e7d':'#334e63')
  c.fillStyle=sky
  c.fillRect(0,0,W,H)
  const horizon=H*(portrait?.54:.57)
  const dx=W*(portrait?.34:.23), top=H*(portrait?.22:.23)
  const water=c.createLinearGradient(0,horizon,0,H)
  water.addColorStop(0,dawn?'#48666d':'#233b51')
  water.addColorStop(1,'#081521')
  c.fillStyle=water
  c.fillRect(0,horizon,W,H-horizon)
  function poly(points,color){
    c.beginPath()
    c.moveTo(...points[0])
    for(const point of points.slice(1))c.lineTo(...point)
    c.closePath()
    c.fillStyle=color
    c.fill()
  }
  function disc(x,y,r,color){
    c.fillStyle=color
    c.beginPath()
    c.arc(x,y,r,0,Math.PI*2)
    c.fill()
  }
  function line(x1,y1,x2,y2,width,color){
    c.beginPath()
    c.moveTo(x1,y1)
    c.lineTo(x2,y2)
    c.lineWidth=width
    c.strokeStyle=color
    c.stroke()
  }
  function glow(x,y,r,color){
    const g=c.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,color)
    g.addColorStop(1,color.slice(0,7)+'00')
    disc(x,y,r,g)
  }
  glow(W*.78,H*.21,H*.19,dawn?'#ffd2a266':'#89b9d522')
  disc(W*.78,H*.21,38*unit,dawn?'#ffdcb1':'#b9cddd')
  for(let j=0;j<70;j++){
    const y=horizon+((j*53)%1000)/1000*(H-horizon)
    const x=(j*193+t*28)%W
    line(x,y,x+(18+j%8*11)*unit,y,(1+j%3)*unit,dawn?'#e5b8ad32':'#8aadc42a')
  }
  const tw=54*unit
  poly([[dx-tw*1.5,horizon+72*unit],[dx-tw,top],[dx+tw,top],[dx+tw*1.5,horizon+72*unit]],'#172634')
  poly([[dx,top],[dx+tw,top],[dx+tw*1.5,horizon+72*unit],[dx,horizon+72*unit]],'#26394a')
  c.fillStyle='#172634'
  c.fillRect(dx-tw*1.25,top-72*unit,tw*2.5,78*unit)
  c.fillStyle=i===0&&t<.45?'#f7bd66':'#30485a'
  c.fillRect(dx-tw*.85,top-59*unit,tw*1.7,45*unit)
  poly([[dx-tw*1.6,top-72*unit],[dx,top-128*unit],[dx+tw*1.6,top-72*unit]],'#13202c')
  if(i===0&&t<.45){
    poly([[dx,top-35*unit],[W,horizon-70*unit],[W,horizon-10*unit]],'#ffce7755')
    glow(dx,top-35*unit,130*unit,'#f8bf69aa')
  }
  const reef=W*.82
  for(let j=0;j<4;j++){
    const x=reef+unit*(j-1.5)*43
    poly([[x-28*unit,horizon+91*unit],[x+6*unit,horizon+unit*(10+j%2*36)],
      [x+36*unit,horizon+91*unit]],'#101a27')
  }
  let bx=W*(.57+.031*t)
  if(i===5)bx=W*(.75-.10*smooth((t-2)/3))
  if(i>=6)bx=W*(.65-.16*smooth(t/5))
  const by=horizon+32*unit+Math.sin(t*1.6)*5*unit
  const boat=unit*(i===5||i===6?1.35:.85)
  c.save()
  c.translate(bx,by)
  c.scale(boat,boat)
  line(-98,16,-20,7,3,'#a9ced57a')
  poly([[-46,0],[50,0],[32,22],[-28,22]],'#131d28')
  poly([[-14,-22],[20,-22],[31,0],[-23,0]],'#375064')
  line(0,-47,0,-20,3,'#223546')
  glow(0,-32,55,i>=6?'#84ffd8aa':'#ffd49899')
  disc(0,-32,4,i>=6?'#aaffdf':'#ffda9e')
  c.restore()

  // Foreground camera cut. The keeping room, stairs and gallery use separate blocking.
  if(i!==5&&i!==6){
    const ground=H*(portrait?.795:.78)
    const edge=W*(portrait?.9:.72)
    poly([[0,ground-30*unit],[edge,ground-30*unit],[edge+95*unit,ground+25*unit],[0,ground+25*unit]],'#344753')
    c.fillStyle='#101a24'
    c.fillRect(0,ground+25*unit,W,H-ground)
    for(let j=0;j<6;j++){
      const y=ground+unit*(j*30+32)
      line(0,y,W,y,2*unit,'#60748035')
    }
    if(i===3){
      for(let j=0;j<5;j++){
        const x=W*.12+j*63*unit, y=ground-j*30*unit
        line(x,y,x+113*unit,y,11*unit,'#617580')
      }
    }
    const tinX=W*(portrait?.70:.54)
    const sway=i===4?Math.sin(t*2.1)*42*unit:Math.sin(t*1.55)*6*unit
    const tinY=ground-(i===2?128:192)*unit
    if(i>=2){
      c.save()
      c.translate(tinX+sway,tinY)
      c.scale(unit,unit)
      c.rotate(i===4?Math.sin(t*2.1)*.2:0)
      line(0,-54,0,-126,4,'#c7ab83')
      poly([[-42,-55],[41,-55],[30,26],[-32,26]],'#725d4f')
      poly([[-42,-55],[12,-55],[6,26],[-32,26]],'#bf9c6d')
      line(-42,-55,41,-55,7,'#e7c492')
      line(-32,26,30,26,5,'#9d7d5e')
      c.restore()
    }
    const lead=actors[i%2]
    const opposite=actors[1-i%2]
    function person(actor,x,y,s,flip,reach){
      c.save()
      c.translate(x,y)
      c.scale(s*unit*flip,s*unit)
      drawActor(c,actor,t,i===3?.6:.05,reach)
      c.restore()
    }
    const bodyY=ground-104*unit
    person(lead,W*(portrait?.29:.29)+smooth(t/4)*(i===3?90:25)*unit,bodyY,i===0?1.24:1.37,1,.3+.2*Math.sin(t*2))
    if(i>0)person(opposite,W*(portrait?.48:.43),bodyY-16*unit,.93,-1,.12)
    if(i===1){
      const drop=smooth((t-1.7)/.6)*83*unit
      line(tinX,ground-285*unit,tinX-35*unit,ground-161*unit,5*unit,'#d9b079')
      line(tinX-17*unit,ground-137*unit+drop,tinX+37*unit,ground-103*unit+drop,5*unit,'#d9b079')
    }
  }
  if(i===5){
    for(const onset of [.55,1.35,2.15]){
      const age=t-onset
      if(age<0||age>2.3)continue
      c.beginPath()
      c.ellipse(dx,horizon+50*unit,(40+age*280)*unit,(12+age*44)*unit,0,0,Math.PI*2)
      c.strokeStyle='rgba(250,199,126,'+(.78*(1-age/2.3))+')'
      c.lineWidth=3*unit
      c.stroke()
    }
  }
  if(!dawn){
    for(let j=0;j<64;j++){
      const x=((j*173-t*83)%W+W)%W, y=(j*89+t*330)%H
      line(x,y,x-17*unit,y+38*unit,unit,'#a4c6d82d')
    }
  }
  const fade=(i===7?1-smooth((t-5.3)/.7):1)
  if(fade<1){
    c.fillStyle='rgba(8,14,23,'+(1-fade)+')'
    c.fillRect(0,0,W,H)
  }
}
