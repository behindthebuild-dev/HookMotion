import {execFileSync} from 'node:child_process'
import {mkdir, mkdtemp, rm, writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {fileURLToPath} from 'node:url'
import {createCanvas, loadImage} from '@napi-rs/canvas'
import {videoEncoder} from './encoder.mjs'

const root=fileURLToPath(new URL('.',import.meta.url))
const folder=join(root,'previews','showcase')
const scratch=await mkdtemp(join(tmpdir(),'hookmotion-showcase-'))
const films=[
  {id:'paper-lantern',file:'films/paper-lantern/preview.mp4',at:3.4,clip:1.2,title:'Paper Lantern',tag:'BURMESE SHORT FILM',color:'#ffc67b',line:'A light for the flooded market.',position:.52},
  {id:'last-delivery',file:'films/delivery/last-delivery.mp4',at:4.6,clip:2.8,title:'Last Delivery',tag:'ROOFTOP CHASE',color:'#f8ac86',line:'One parcel. One narrow ledge.',position:.53},
  {id:'crossing',file:'crossing.mp4',at:2.7,clip:2.1,title:'The Crossing',tag:'STYLIZED ACTION',color:'#ffd48e',line:'A jump across a crumbling ridge.',position:.51},
  {id:'gravity',file:'gravity.mp4',at:3.9,clip:2.45,title:'Gravity Loop',tag:'VISUAL PHYSICS',color:'#cab4ff',line:'An orbit that closes the loop.',position:.51},
  {id:'last-ticket',file:'previews/explainer/last-ticket-16x9.mp4',at:1.95,clip:.94,title:'The Last Ticket',tag:'DATA EXPLAINER',color:'#a9fbe0',line:'Three taps. One seat left.',position:.5},
  {id:'last-signal',file:'films/last-signal.mp4',at:4.25,title:'The Last Signal',tag:'ANIMATED SHORT',color:'#9df0eb',line:'A reply from across the storm.',position:.53},
  {id:'orbit',file:'orbit.mp4',at:3.4,title:'Orbital Rescue',tag:'SCI-FI SHORT',color:'#a4d9ff',line:'One rescue line in open space.',position:.51}
]
const ink='#f6f7f2', mint='#b9ffe6'

function ff(...args){
  return execFileSync('ffmpeg',['-v','error','-nostdin','-y',...args],{cwd:root,maxBuffer:10*1024*1024})
}

function label(ctx,value,x,y,size,weight,color){
  ctx.font=weight+' '+size+'px Arial'
  ctx.fillStyle=color
  ctx.fillText(value,x,y)
}

function crop(ctx,img,x,y,width,height,position=.5,horizontal=.5){
  const scale=Math.max(width/img.width,height/img.height)
  const sourceW=width/scale, sourceH=height/scale
  ctx.drawImage(img,(img.width-sourceW)*horizontal,(img.height-sourceH)*position,sourceW,sourceH,x,y,width,height)
}

function panel(ctx,img,x,y,w,h,pos,stroke,horizontal=.5){
  ctx.save()
  ctx.beginPath()
  ctx.roundRect(x,y,w,h,16)
  ctx.clip()
  crop(ctx,img,x,y,w,h,pos,horizontal)
  ctx.restore()
  ctx.beginPath()
  ctx.roundRect(x+.5,y+.5,w-1,h-1,16)
  ctx.strokeStyle=stroke
  ctx.stroke()
}

function base(width,height){
  const canvas=createCanvas(width,height)
  const ctx=canvas.getContext('2d')
  const bg=ctx.createLinearGradient(0,0,width,height)
  bg.addColorStop(0,'#121d23')
  bg.addColorStop(1,'#080b12')
  ctx.fillStyle=bg
  ctx.fillRect(0,0,width,height)
  return {canvas,ctx}
}

function wordmark(ctx,x,y,size){
  ctx.strokeStyle=mint
  ctx.lineWidth=Math.max(2,Math.round(size*.075))
  ctx.lineJoin='round'
  ctx.lineCap='round'
  ctx.beginPath()
  ctx.moveTo(x,y-size*.15)
  ctx.lineTo(x+size*.23,y-size*.63)
  ctx.lineTo(x+size*.54,y-size*.12)
  ctx.lineTo(x+size*.85,y-size*.63)
  ctx.stroke()
  label(ctx,'HookMotion',x+size*1.1,y,size,750,ink)
  ctx.lineWidth=1
}

async function encodeJpg(name,canvas){
  await writeFile(name,canvas.toBuffer('image/jpeg',90))
}

async function cover(frames){
  const {canvas,ctx}=base(1600,840)
  wordmark(ctx,86,152,39)
  label(ctx,'Stories',82,348,116,750,ink)
  label(ctx,'in motion.',82,470,116,750,mint)
  label(ctx,'Animated shorts and',88,577,38,400,'#bbcacb')
  label(ctx,'code-driven explainers.',88,631,38,400,'#bbcacb')
  const cards=[
    ['paper-lantern',744,106,246,447,'#ba8151'],
    ['last-delivery',1000,166,246,447,'#ae6c5c'],
    ['gravity',1256,226,246,447,'#713c91']
  ]
  for(const [id,x,y,w,h,color] of cards){
    panel(ctx,frames.get(id),x,y,w,h,.51,color)
    const film=films.find(f=>f.id===id)
    label(ctx,film.title,x+10,y+h+45,24,700,ink)
  }
  await encodeJpg(join(folder,'cover.jpg'),canvas)
}

async function poster(film,frame){
  const {canvas,ctx}=base(800,450)
  panel(ctx,frame,13,13,774,424,film.position,'#647074',film.id==='last-ticket'?.8:.5)
  ctx.save()
  ctx.beginPath()
  ctx.roundRect(13,13,774,424,16)
  ctx.clip()
  const shade=ctx.createLinearGradient(0,180,0,437)
  shade.addColorStop(0,'#080b1200')
  shade.addColorStop(1,'#080b12f5')
  ctx.fillStyle=shade
  ctx.fillRect(13,13,774,424)
  ctx.restore()
  label(ctx,film.tag,45,354,18,700,film.color)
  label(ctx,film.title,44,409,48,750,ink)
  await encodeJpg(join(folder,film.id+'.jpg'),canvas)
}

async function reel(frames){
  const shots=films.filter(f=>f.clip!==undefined)
  const out=[]
  for(const [index,film] of shots.entries()){
    const {canvas,ctx}=base(1280,720)
    const wide=film.id==='last-ticket'
    const layout=wide?{x:504,y:160,w:728,h:410}:{x:754,y:39,w:362,h:642}
    if(!wide){
      ctx.save()
      ctx.globalAlpha=.23
      crop(ctx,frames.get(film.id),676,0,604,720,film.position)
      ctx.restore()
    }
    wordmark(ctx,58,89,27)
    label(ctx,film.tag,58,286,20,700,film.color)
    const titleSize=wide?52:72
    ctx.font='750 '+titleSize+'px Arial'
    const maxWidth=layout.x-90
    const fitted=Math.min(titleSize,Math.floor(titleSize*maxWidth/ctx.measureText(film.title).width))
    label(ctx,film.title,56,364,fitted,750,ink)
    label(ctx,film.line,58,421,wide?21:26,400,'#bccbce')
    for(const [i,shot] of shots.entries()){
      ctx.fillStyle=i===index?shot.color:'#354449'
      ctx.fillRect(58+i*36,630,26,4)
    }
    const card=join(scratch,film.id+'.png')
    await writeFile(card,canvas.toBuffer('image/png'))
    const path=join(scratch,film.id+'.mp4')
    const videoFilter='[0:v]format=rgba[base];[1:v]fps=30,scale='+layout.w+':'+layout.h
      +':force_original_aspect_ratio=decrease,pad='+layout.w+':'+layout.h+':(ow-iw)/2:(oh-ih)/2:color=0x090E12,setsar=1[clip];'
      +'[base][clip]overlay='+layout.x+':'+layout.y+':shortest=1'
    ff('-loop','1','-framerate','30','-i',card,'-ss',String(film.clip),'-i',film.file,
      '-filter_complex',videoFilter,'-t','3','-an',...videoEncoder(19),'-movflags','+faststart',path)
    out.push('file '+film.id+'.mp4')
  }
  const list=join(scratch,'shots.txt')
  await writeFile(list,out.join('\n')+'\n')
  const mp4=join(folder,'hookmotion-reel.mp4')
  ff('-f','concat','-safe','1','-i',list,'-c','copy','-movflags','+faststart',mp4)
  ff('-i',mp4,'-vf','fps=10,scale=800:-2','-loop','0','-an',join(folder,'hookmotion-reel.webp'))
}

try{
  await mkdir(folder,{recursive:true})
  const frames=new Map()
  for(const film of films){
    const frame=await loadImage(ff('-ss',String(film.at),'-i',film.file,'-frames:v','1','-f','image2pipe','-vcodec','png','-'))
    frames.set(film.id,frame)
    await poster(film,frame)
  }
  await cover(frames)
  await reel(frames)
}finally{
  await rm(scratch,{recursive:true,force:true})
}
