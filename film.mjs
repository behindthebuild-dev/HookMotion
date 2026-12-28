import {loadAudioCues,footageAudioCue} from './film-audio.mjs'
import {readFile,stat} from 'node:fs/promises'
import {dirname,resolve} from 'node:path'
import {GlobalFonts,loadImage} from '@napi-rs/canvas'
import {eases} from 'animejs'
import {character,drawActor,handPosition} from './cast.mjs'
import {styleFor} from './crossing-styles.mjs'

const keyframeEasing={
  linear:time=>time,
  easeIn:eases.inQuad,
  easeOut:eases.outQuad,
  easeInOut:eases.inOutQuad
}

let fontCount=0
const motions={
  hold:{stride:0,reach:0},
  walk:{stride:.44,reach:0},
  run:{stride:.85,reach:0},
  reach:{stride:0,reach:1}
}

function requireValue(valid,message){
  if(!valid)throw Error(message)
}

function validateKeys(keys,duration,label,minScale=0){
  requireValue(Array.isArray(keys)&&keys.length>0,label+' needs keyframes')
  let last=-1
  for(const key of keys){
    requireValue(key&&[key.t,key.x,key.y].every(Number.isFinite)&&key.t>last&&key.t>=0&&key.t<=duration,label+' needs increasing keyframe times and numeric positions')
    requireValue(key.scale===undefined||Number.isFinite(key.scale)&&key.scale>0&&key.scale>=minScale,label+' has an invalid scale')
    requireValue(key.ease===undefined||typeof key.ease==='string'&&Object.hasOwn(keyframeEasing,key.ease),label+' has an invalid easing')
    requireValue(key.rotation===undefined||Number.isFinite(key.rotation),label+' rotation must be numeric')
    requireValue(key.opacity===undefined||Number.isFinite(key.opacity)&&key.opacity>=0&&key.opacity<=1,label+' opacity must be between 0 and 1')
    last=key.t
  }
}

async function imageAt(base,file){
  requireValue(typeof file==='string' && file.length>0,'Expected a local image path')
  return loadImage(await readFile(resolve(base,file)))
}

export async function loadFilm(file){
  const data=JSON.parse(await readFile(file,'utf8'))
  const base=dirname(resolve(file))
  const {locale='en'}=data
  requireValue(typeof locale==='string','locale must be a language tag such as en or my')
  const segmenter=new Intl.Segmenter(locale,{granularity:'word'})
  let font='Arial'
  if(data.font!==undefined){
    requireValue(typeof data.font==='string'&&data.font.trim(),'font must be a local font path')
    font='HookMotionCaption'+(++fontCount)
    const loaded=GlobalFonts.register(await readFile(resolve(base,data.font)),font)
    requireValue(loaded,'Could not register the caption font')
  }
  requireValue(Array.isArray(data.shots)&&data.shots.length>0,'Supply at least one shot')
  const cast=Object.create(null)
  for(const [name,profile] of Object.entries(data.cast??{lead:'ash'})){
    requireValue(typeof profile==='string','Character profiles must be names or paths')
    cast[name]=await character(['ash','iris','sol'].includes(profile)?profile:resolve(base,profile))
  }
  let frames=0
  const shots=[]
  const sourceAudio=[]
  for(const shot of data.shots){
    const label='Shot '+(shots.length+1)
    requireValue(Number.isFinite(shot.seconds)&&shot.seconds>=.5&&shot.seconds<=30,label+' must last .5 to 30 seconds')
    requireValue(typeof shot.caption==='string'&&shot.caption.length<=100,label+' needs a caption of up to 100 characters')
    requireValue(shot.captionPlacement===undefined||['top','bottom'].includes(shot.captionPlacement),
      label+' captionPlacement must be top or bottom')
    if(shot.camera!==undefined)validateKeys(shot.camera,shot.seconds,label+' camera',1)
    if(shot.fadeIn!==undefined){
      requireValue(Number.isFinite(shot.fadeIn)&&shot.fadeIn>=0&&shot.fadeIn<=shot.seconds,label+' fadeIn must fit within the shot')
    }
    if(shot.dissolve!==undefined){
      requireValue(Number.isFinite(shot.dissolve)&&shot.dissolve>0&&Math.round(shot.dissolve*30)>=2&&shot.dissolve<=shot.seconds,
        label+' dissolve must last at least two frames and fit within the shot')
      requireValue(shots.length>0&&!shot.fadeIn,label+' dissolve requires a preceding shot and cannot be combined with fadeIn')
    }
    const look=styleFor(shot.style??'ember')
    const background=shot.background===undefined?null:await imageAt(base,shot.background)
    let footage
    if(shot.footage!==undefined){
      const {file,start=0,audioGain=0}=shot.footage??{}
      requireValue(shot.background===undefined,label+' cannot use an image background and footage together')
      requireValue(typeof file==='string'&&file.trim(),label+' footage needs a local file')
      requireValue(Number.isFinite(start)&&start>=0,label+' footage start must be nonnegative')
      const source=resolve(base,file)
      requireValue((await stat(source)).isFile(),label+' footage needs a regular file')
      requireValue(Number.isFinite(audioGain)&&audioGain>=0&&audioGain<=4,label+' footage audioGain must be between 0 and 4')
      footage={file:source,start,audioGain}
    }
    const layers=[]
    for(const layer of shot.layers??[]){
      validateKeys(layer.keys,shot.seconds,label+' layer')
      let actor
      let image
      if(layer.actor){
        requireValue(Object.hasOwn(cast,layer.actor),label+' references an unknown actor')
        actor=cast[layer.actor]
        requireValue(layer.motion===undefined||Object.hasOwn(motions,layer.motion),label+' has an unknown pose')
        if(layer.motionKeys!==undefined){
          requireValue(Array.isArray(layer.motionKeys)&&layer.motionKeys.length>0,label+' motionKeys must be a nonempty array')
          let last=-1
          for(const key of layer.motionKeys){
            requireValue(key&&Number.isFinite(key.t)&&key.t>=0&&key.t>last&&key.t<=shot.seconds&&typeof key.pose==='string'&&Object.hasOwn(motions,key.pose),label+' motion keys need increasing times and a valid pose')
            last=key.t
          }
        }
      }else{
        image=await imageAt(base,layer.image)
      }
      let parent
      if(layer.attach!==undefined){
        const {actor:target,hand}=layer.attach??{}
        requireValue(image&&typeof target==='string'&&['left','right'].includes(hand),label+' attachment requires an image, actor and hand')
        const matches=layers.filter(item=>item.actor&&item.actorName===target)
        requireValue(matches.length===1,label+' attachment needs exactly one matching actor layer before the image')
        parent=matches[0]
      }
      layers.push({...layer,actorName:layer.actor,actor,image,parent})
    }
    const length=Math.round(shot.seconds*30)
    const captionKeys=shot.captionKeys??[]
    requireValue(Array.isArray(captionKeys),label+' captionKeys must be an array')
    const captions=[{frame:frames,text:shot.caption}]
    for(const key of captionKeys){
      requireValue(key&&Number.isFinite(key.t)&&key.t>0&&typeof key.text==='string'&&key.text.length<=100,label+' has an invalid caption key')
      const offset=Math.round(key.t*30)
      const frame=frames+offset
      requireValue(offset<length&&frame>captions.at(-1).frame,label+' caption keys must land on distinct increasing frames inside the shot')
      captions.push({frame,text:key.text})
    }
    if(footage?.audioGain){
      sourceAudio.push(await footageAudioCue(footage,frames,length,label))
    }
    shots.push({...shot,index:shots.length+1,start:frames,end:frames+length,look,background,footage,layers,captions})
    frames+=length
  }
  const audio=await loadAudioCues(data.audio??[],base,frames/30)
  return {title:data.title??'HookMotion',shots,frames,audio:[...audio,...sourceAudio],font,locale,segmenter}
}

export function sampleKeyframes(keys,time){
  const i=keys.findIndex(key=>key.t>=time)
  if(i<=0)return i===0?keys[0]:keys.at(-1)
  const a=keys[i-1],b=keys[i]
  const fraction=keyframeEasing[a.ease??'easeInOut']((time-a.t)/(b.t-a.t))
  const mix=(name,fallback)=>(a[name]??fallback)+((b[name]??fallback)-(a[name]??fallback))*fraction
  return {x:mix('x',0),y:mix('y',0),scale:mix('scale',1),rotation:mix('rotation',0),opacity:mix('opacity',1)}
}

export function sampleMotion(layer,time){
  const fallback=motions[layer.motion??'hold']
  const keys=layer.motionKeys
  if(!keys)return fallback
  const next=keys.findIndex(key=>key.t>=time)
  if(next===-1)return motions[keys.at(-1).pose]
  const to=keys[next]
  const from=keys[next-1]
  if(!from&&to.t===0)return motions[to.pose]
  const start=from?motions[from.pose]:fallback
  const end=motions[to.pose]
  const startTime=from?.t??0
  const amount=eases.inOutQuad((time-startTime)/(to.t-startTime))
  return {
    stride:start.stride+(end.stride-start.stride)*amount,
    reach:start.reach+(end.reach-start.reach)*amount
  }
}

function cover(c,image){
  const scale=Math.max(1080/image.width,1920/image.height)
  const w=image.width*scale,h=image.height*scale
  c.drawImage(image,(1080-w)/2,(1920-h)/2,w,h)
}

function captionLines(c,copy,segmenter,maxWidth){
  const lines=[]
  for(const paragraph of copy.split(/\r?\n/)){
    let line=''
    for(const {segment} of segmenter.segment(paragraph)){
      const next=line+segment
      if(line.trim()&&c.measureText(next).width>maxWidth&&!/^\p{P}+$/u.test(segment)){
        lines.push(line.trim())
        line=segment.trimStart()
      }else{
        line=next
      }
    }
    lines.push(line.trim())
  }
  return lines
}

function drawCaption(c,film,shot,frame){
  const bottom=shot.captionPlacement==='bottom'
  const captionOffset=bottom?1200:0
  const rail=bottom?c.createLinearGradient(0,1920,0,1270):c.createLinearGradient(0,0,0,585)
  rail.addColorStop(0,'#101722')
  rail.addColorStop(1,'#10172200')
  c.fillStyle=rail
  c.fillRect(0,bottom?1270:0,1080,bottom?650:585)
  c.textAlign='left'
  c.fillStyle='#fdf1dc'
  c.font='bold 31px '+film.font
  c.fillText(film.title.toLocaleUpperCase(film.locale)+'  /  '+String(shot.index).padStart(2,'0'),74,145+captionOffset,930)

  const copy=shot.captions.findLast(cue=>cue.frame<=frame).text
  let size=94
  let lines
  do{
    c.font='bold '+size+'px '+film.font
    lines=captionLines(c,copy,film.segmenter,936)
    if(lines.length<=2||size<=44)break
    size-=5
  }while(true)
  const metrics=lines.map(line=>c.measureText(line))
  const ascent=Math.max(0,...metrics.map(metric=>metric.actualBoundingBoxAscent))
  const descent=Math.max(0,...metrics.map(metric=>metric.actualBoundingBoxDescent))
  const baseline=lines.length===1?285:Math.max(244,169+ascent)
  const lineHeight=Math.min(Math.max(size*1.27,ascent+descent+12),210/Math.max(1,lines.length-1))
  lines.forEach((line,index)=>c.fillText(line,72,captionOffset+baseline+index*lineHeight,936))
  c.fillStyle='#ffac67'
  const rule=Math.max(323,baseline+(lines.length-1)*lineHeight+Math.max(size*.46,descent+19))
  c.fillRect(74,rule+captionOffset,932*(frame+1)/film.frames,8)
}

function applyPose(c,layer,framePose){
  const scale=framePose.scale??1
  c.translate(framePose.x,framePose.y)
  c.rotate((framePose.rotation??0)*Math.PI/180)
  c.scale(layer.flip?-scale:scale,scale)
}

export function drawFilm(c,film,frame,footageFrame,transition){
  const shot=film.shots.find(item=>frame<item.end)
  const t=(frame-shot.start)/30
  const {look}=shot
  c.save()
  if(shot.camera){
    const camera=sampleKeyframes(shot.camera,t)
    const zoom=camera.scale??1
    const halfWidth=540/zoom
    const halfHeight=960/zoom
    const x=Math.max(halfWidth,Math.min(1080-halfWidth,camera.x))
    const y=Math.max(halfHeight,Math.min(1920-halfHeight,camera.y))
    c.translate(540,960)
    c.scale(zoom,zoom)
    c.translate(-x,-y)
  }
  if(footageFrame)cover(c,footageFrame)
  else if(shot.background)cover(c,shot.background)
  else{
    const sky=c.createLinearGradient(0,0,0,1920)
    look.sky.forEach((color,i)=>sky.addColorStop(i/2,color))
    c.fillStyle=sky
    c.fillRect(0,0,1080,1920)
    c.fillStyle=look.accent
    c.beginPath()
    c.arc(780,765,235,0,Math.PI*2)
    c.fill()
    for(let row=0;row<4;row++){
      c.fillStyle=look.ridges[row]
      c.beginPath()
      c.moveTo(0,1920)
      for(let x=0;x<=1080;x+=12){
        c.lineTo(x,990+row*135+86*Math.sin(x/180+row+t*.24)+32*Math.cos(x/65+row))
      }
      c.lineTo(1080,1920)
      c.fill()
    }
  }
  for(const layer of shot.layers){
    c.save()
    if(layer.parent){
      const parent=layer.parent
      applyPose(c,parent,sampleKeyframes(parent.keys,t))
      const {stride,reach}=sampleMotion(parent,t)
      c.translate(...handPosition(t,stride,reach,layer.attach.hand==='right'?1:-1))
    }
    const framePose=sampleKeyframes(layer.keys,t)
    c.globalAlpha=framePose.opacity??1
    applyPose(c,layer,framePose)
    if(layer.actor){
      const {stride,reach}=sampleMotion(layer,t)
      drawActor(c,layer.actor,t,stride,reach)
    }else{
      c.drawImage(layer.image,-layer.image.width/2,-layer.image.height/2)
    }
    c.restore()
  }
  c.restore()
  if(shot.fadeIn && t<shot.fadeIn){
    c.fillStyle='rgba(16,23,34,'+(1-eases.inOutQuad(t/shot.fadeIn))+')'
    c.fillRect(0,0,1080,1920)
  }
  if(transition){
    const offset=frame-shot.start
    const length=Math.round((shot.dissolve??0)*30)
    if(offset<length){
      c.save()
      c.globalAlpha=1-eases.inOutQuad(offset/(length-1))
      c.drawImage(transition.canvas,0,0)
      c.restore()
    }
    if(frame===shot.end-1&&film.shots[shot.index]?.dissolve){
      transition.clearRect(0,0,c.canvas.width,c.canvas.height)
      transition.drawImage(c.canvas,0,0)
    }
  }
  drawCaption(c,film,shot,frame)
}
