import {createCanvas} from '@napi-rs/canvas'
import {writeFile} from 'node:fs/promises'

const canvas=createCanvas(1080,1920)
const c=canvas.getContext('2d')
const save=(name,source=canvas)=>writeFile(new URL(name+'.png',import.meta.url),source.toBuffer('image/png'))
function box(x,y,w,h,color){
  c.fillStyle=color
  c.fillRect(x,y,w,h)
}
function polygon(points,color){
  c.fillStyle=color
  c.beginPath()
  c.moveTo(...points[0])
  for(const point of points.slice(1))c.lineTo(...point)
  c.closePath()
  c.fill()
}
function sky(top,bottom){
  const fill=c.createLinearGradient(0,420,0,1500)
  fill.addColorStop(0,top)
  fill.addColorStop(1,bottom)
  box(0,0,1080,1920,fill)
}
function city(base,colors){
  for(let i=0;i<17;i++){
    const x=i*67-28
    const h=90+i*137%500
    const y=base-h
    box(x,y,62,h,colors[i%colors.length])
    for(let j=0;j<h-20;j+=39){
      box(x+10,y+14+j,8,13,'#f8c78366')
      if((i+j)%4!==0)box(x+37,y+14+j,8,13,'#fde9ae66')
    }
  }
}
function roof(y,color){
  polygon([[0,y],[1080,y-80],[1080,1920],[0,1920]],color)
  for(let i=0;i<8;i++)polygon([[0,y+i*72],[1080,y+i*72-80],[1080,y+i*72-76],[0,y+i*72+4]],'#ffffff22')
}

sky('#231632','#5a354f')
city(1280,['#302b45','#493b55','#36283b'])
box(45,511,635,760,'#543340')
box(72,621,572,591,'#2d2434')
for(let x=86;x<629;x+=36)box(x,640,17,489,'#7e545d')
box(72,552,572,69,'#ec9f69')
c.fillStyle='#39283c'
c.font='bold 45px Arial'
c.fillText('NIGHT PARCELS',125,603)
box(710,860,370,390,'#725464')
box(741,893,339,300,'#332837')
box(748,897,18,293,'#d99c72')
roof(1380,'#231e32')
polygon([[98,1270],[576,1270],[653,1350],[65,1370]],'#b87e61')
await save('shop')

sky('#192942','#636176')
c.fillStyle='#fae3ad'
c.beginPath()
c.arc(790,580,158,0,Math.PI*2)
c.fill()
city(1450,['#2a3d5a','#364962','#3c4e69'])
polygon([[0,1140],[410,1140],[615,1350],[0,1430]],'#263247')
polygon([[0,1090],[410,1090],[550,1160],[0,1240]],'#657482')
polygon([[250,1230],[930,1460],[1000,1475],[340,1245]],'#c09170')
polygon([[250,1246],[990,1476],[990,1500],[250,1271]],'#513f52')
roof(1640,'#28384f')
await save('rooftop')

sky('#b97162','#efbd83')
city(1410,['#654656','#795059','#865864'])
roof(1380,'#5b3940')
box(635,667,358,626,'#44313e')
box(671,729,271,533,'#ad6553')
box(701,761,210,473,'#eb9d6a')
box(717,795,178,98,'#773e40')
box(717,906,178,215,'#69404b')
box(718,1040,177,22,'#f9d585')
box(680,1252,263,29,'#312837')
await save('delivery-door')

const prop=createCanvas(168,128)
const p=prop.getContext('2d')
p.fillStyle='#653b38'
p.beginPath()
p.roundRect(2,4,164,120,12)
p.fill()
p.fillStyle='#db9762'
p.fillRect(9,11,150,103)
p.fillStyle='#ffdaa0'
p.fillRect(62,11,32,103)
p.fillStyle='#fff1cd'
p.fillRect(104,64,43,26)
await save('parcel',prop)
