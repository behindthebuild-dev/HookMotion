import {videoEncoder} from './encoder.mjs'
import {filmBackgrounds} from './film-footage.mjs'
import {audioArgs} from './film-audio.mjs'
import {loadFilm,drawFilm} from './film.mjs'
import {whiteboard} from './whiteboard.mjs'
import {styleFor} from './crossing-styles.mjs'
import {readFile} from 'node:fs/promises'
import {dirname,resolve} from 'node:path'
import {character,drawActor} from './cast.mjs'
import {crossing} from './crossing.mjs'
import {gravity} from './gravity.mjs'
import {rescue} from './rescue.mjs'
import {createCanvas} from '@napi-rs/canvas'
import Matter from 'matter-js'
import {Vector3} from 'three'
import {gsap} from 'gsap'
import {eases} from 'animejs'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
const beats=process.argv.slice(2)
let film
if(beats[0]==='--film'){
 if(beats.length!==2)throw Error('Usage: node render.mjs --film path.json')
 film=await loadFilm(beats[1])
}
let style='ember'
if(beats[0]==='--story'){
 if(beats.length!==2)throw Error('Usage: node render.mjs --story path.json')
 const file=beats[1]
 const story=JSON.parse(await readFile(file,'utf8'))
 if(!['crossing','orbit','gravity','bounce','whiteboard'].includes(story.scene))throw Error('Unknown story scene')
 if(!Array.isArray(story.captions)||story.captions.length!==4||story.captions.some(text=>typeof text!=='string'||text.length>80))throw Error('Supply four captions of up to 80 characters')
 style=story.style??style
 const lead=story.character??'ash'
 const choice=['ash','iris','sol'].includes(lead)?lead:resolve(dirname(file),lead)
 beats.splice(0,2,...(story.scene==='bounce'?[]:['--'+story.scene]),'--character',choice,...story.captions)
}
const styleIndex=beats.indexOf('--style')
if(styleIndex>=0)style=beats.splice(styleIndex,2)[1]
const index=beats.indexOf('--character')
let name='ash'
if(index>=0){
 if(!beats[index+1])throw Error('Supply a character name or JSON path')
 name=beats.splice(index,2)[1]
}
const actor=await character(name)
const board=beats[0]==='--whiteboard'
if(board)beats.shift()
const canyon=beats[0]==='--crossing'
if(canyon){
 styleFor(style)
 beats.shift()
}else if(styleIndex>=0||style!=='ember'){
 throw Error('Choose --crossing to use a Crossing style')
}
const canvas=createCanvas(1080,1920), c=canvas.getContext('2d')
const world=Matter.Engine.create()
const ball=Matter.Bodies.circle(0,0,80,{frictionAir:0})
Matter.Composite.add(world.world,ball)
const output=process.env.HOOK_OUTPUT || (film?'film.mp4':'demo.mp4')
const {inputs,mapping}=audioArgs(film?.audio??[],(film?.frames??240)/30)
const compact=process.env.HOOKMOTION_PREVIEW_ONLY==='1'
let framesSinceGC=0
const encoder=videoEncoder(compact?20:16)
const encodingArgs=compact ? ['-vf','scale=540:960',...encoder] : encoder
if(encoder[1]==='libx264'){
  encodingArgs.push(...(compact
    ? ['-threads','1','-preset','fast']
    : ['-g','60','-sc_threshold','0','-x264-params','rc-lookahead=0:mbtree=0:ipratio=1:pbratio=1']))
}
const video=spawn('ffmpeg',['-v','error','-y','-f','rawvideo','-pix_fmt','rgba','-s','1080x1920','-r','30','-i','-',...inputs,...mapping,...encodingArgs,output],{stdio:['pipe','inherit','inherit']})
const mint='#78ffe3', ink='#10152d', red='#ff624e'
function dot(x,y,r,color){
 c.fillStyle=color
 c.beginPath()
 c.arc(x,y,r,0,Math.PI*2)
 c.fill()
}
function line(x,y,u,v,color,w){
 c.strokeStyle=color
 c.lineWidth=w
 c.beginPath()
 c.moveTo(x,y)
 c.lineTo(u,v)
 c.stroke()
}
function title(s,y,size,color){
 c.fillStyle=color
 c.font='bold '+size+'px Arial'
 c.textAlign='center'
 c.fillText(s,540,y,950)
}
const orbit=beats[0]==='--orbit'
const loop=beats[0]==='--gravity'
if(orbit||loop)beats.shift()
const captions=loop ? ['CAN YOU FLIP GRAVITY?','HOLD ON!','THE SKY FELL.','AGAIN?'] : orbit
  ? ['OXYGEN: ' + '{seconds}' + ' SEC','SIGNAL LOST','A LINE!','PULL ME UP!']
  : ['WILL HE MAKE IT?','TOO LATE.','HE BROUGHT','A TRAMPOLINE.']
const backgrounds=film?filmBackgrounds(film.shots):null
const transition=film?.shots.some(shot=>shot.dissolve)?createCanvas(canvas.width,canvas.height).getContext('2d'):null
const encoding=once(video,'close')
try{
for(let frame=0;frame<(film?.frames??240);frame++){
 const t=frame/30
 Matter.Engine.update(world,1000/60)
 Matter.Engine.update(world,1000/60)
 const lift=gsap.parseEase('back.out(1.5)')(Math.min(1,Math.max(0,t-3)))
 if(film){
  const background=await backgrounds.next()
  if(background.done)throw Error('Missing storyboard frame')
  drawFilm(c,film,frame,background.value,transition)
 }else if(board){
  whiteboard(c,t,actor,beats)
 }else if(canyon){
  crossing(c,t,actor,beats,style)
 }else{
 const sky=c.createLinearGradient(0,0,0,1920)
 sky.addColorStop(0,ink)
 sky.addColorStop(1,'#404683')
 c.fillStyle=sky
 c.fillRect(0,0,1080,1920)
 for(let i=0;i<110;i++){
  const star=new Vector3(i*337%1300-650,i*719%2100-1050,1+i%4)
  dot(540+star.x,960+star.y+30*Math.sin(t*Math.PI/2+star.z)/star.z,5/star.z,'#ffffff88')
 }
 const stage=t<2||(loop&&t>=7.5)?0:t<3?1:t<5.5?2:3
 title((beats[stage]??captions[stage]).replace('{seconds}',String(Math.max(0,Math.ceil(3-t)))),320,98,stage===1?red:mint)
 const y=    t<3?948+ball.position.y*(330 / 4525):1278-300*lift+40*Math.sin((t-3)*5)
 const hero=loop?gravity(c,frame,line,dot,mint,red):orbit?rescue(c,t):{x:540,y:y-280}
 if(!orbit && !loop){
 const glow=c.createRadialGradient(540,y,0,540,y,400)
 glow.addColorStop(0,'#ff614888')
 glow.addColorStop(1,'#ff614800')
 dot(540,y,400,glow)
 dot(540,y,162,red)
 dot(490,y-55,47,'#ffb484')

 for(const side of [-1,1]){
  if(t<2.6)continue
  line(540+side*340,1440,540+side*390,1570,mint,28)
  line(540,1440+100*Math.sin(Math.max(0,t-3)*12)*Math.exp(-3*Math.max(0,t-3)),540+side*340,1440,mint,32)
 }
 }
 const spreadArms=loop?Math.sin(t*Math.PI/8)**2:eases.inOutQuad(Math.min(1,Math.max(0,(t-2.4)*2)))
 c.save()
 c.translate(hero.x,hero.y)
 c.rotate(loop?hero.angle:(orbit?0:Math.sin(t*4)*.16)+(orbit?0:lift*Math.PI*2))
 drawActor(c,actor,t,.08,spreadArms)
 c.restore()
 if(!loop)line(140,1720,140+800*t/8,1720,mint,8)
 }
 if(!video.stdin.write(canvas.data()))await once(video.stdin,'drain')
 if(compact&&global.gc&&++framesSinceGC===8){
  global.gc()
  framesSinceGC=0
 }
}
if(backgrounds)await backgrounds.next()
video.stdin.end()
if((await encoding)[0])throw Error('Encoding failed')
}finally{
 if(backgrounds)await backgrounds.return()
 if(video.exitCode===null&&video.signalCode===null)video.kill()
}
