import {createCanvas} from '@napi-rs/canvas'
import {writeFile} from 'node:fs/promises'
import {character,drawActor} from './cast.mjs'
import {crossing} from './crossing.mjs'
const page=createCanvas(1560,720)
const c=page.getContext('2d')
for(const [i,name] of ['ash','iris','sol'].entries()){
  const actor=await character(name)
  c.save()
  c.translate(i*520,0)
  c.fillStyle=['#f3d5a5','#bacfdb','#d78a61'][i]
  c.fillRect(0,0,520,720)
  c.fillStyle=actor.color
  c.font='bold 58px Arial'
  c.fillText(name.toUpperCase(),48,96)
  c.translate(274,482)
  c.scale(1.6,1.6)
  drawActor(c,actor,1+i*.25,.8,.22)
  c.restore()
}
await writeFile('cast.png',page.toBuffer('image/png'))
const actor=await character('ash')
const stage=createCanvas(1080,1920)
const ctx=stage.getContext('2d')
const banner=createCanvas(1620,720)
const b=banner.getContext('2d')
for(let i=0;i<3;i++){
  crossing(ctx,[1.6,2.8,4.8][i],actor,[])
  b.drawImage(stage,0,435,1080,1440,i*540,0,540,720)
}
await writeFile('cover.png',banner.toBuffer('image/png'))
