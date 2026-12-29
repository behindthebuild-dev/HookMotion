import source from '../explainer/example.json' with {type:'json'}
import {cast,normalizeCharacter} from '../cast-paint.mjs'
import {paint,validateStory} from '../explainer/compose.mjs'
import {drawFrame} from '../explainer/story-frame.mjs'
import {ExplainerStage} from '../explainer/vendor/core/runtime/stage.js'

class PreviewStage extends ExplainerStage {
  _setupDOM(){
    this.canvas=this.container
    this.ctx=this.canvas.getContext('2d')
    this.domLayer={style:{}}
  }
  _fitViewport(){}
  _bindGlobals(){}
}

const id=name=>document.getElementById(name)
const canvas=id('frame')
const timeline=id('time')
const play=id('play')
const winner=id('winner')
const download=id('story-download')
const shortcuts=[...document.querySelectorAll('[data-scene]')]
const beats=shortcuts.map(button=>button.textContent)
const stage=new PreviewStage({container:canvas,capture:true,aspect:'16:9'})
const actors=Object.fromEntries(Object.entries(cast).map(([name,data])=>[name,normalizeCharacter(data)]))
let active
stage.renderCallback=t=>paint(stage,active,t)

const people=source.scenes[1].items.map(item=>({...item}))
const raw=structuredClone(source)
let story=validateStory(raw)
let frame=0
let playingFrom=null
let animation=0
let fileUrl
const requestInputs=[]
const sceneFields=[]

function addField(parent,name,value,attributes={}){
  const label=document.createElement('label')
  const input=document.createElement('input')
  Object.assign(input,{required:true,...attributes,defaultValue:String(value)})
  label.append(name,input)
  parent.append(label)
  return input
}

for(const person of people){
  const input=addField(id('request-inputs'),person.label,person.value,{type:'number',min:'1',max:'9999',step:'1',name:person.label})
  requestInputs.push(input)
  input.addEventListener('input',()=>edit(1))
}

for(const [index,scene] of source.scenes.entries()){
  const section=document.createElement('details')
  const summary=document.createElement('summary')
  summary.textContent=beats[index]
  const fields=document.createElement('div')
  fields.className='text-fields'
  const title=addField(fields,'Title',scene.title,{maxLength:60})
  const caption=addField(fields,'Caption',source.captions[index].text,{maxLength:90})
  const detail=index===2?null:addField(fields,'Description',scene.detail,{maxLength:90})
  section.append(summary,fields)
  id('scene-fields').append(section)
  section.open=index===0
  sceneFields.push({title,caption,detail})
  fields.addEventListener('input',()=>edit(index))
}

function validation(input){
  const valid=input.checkValidity()&&input.value.trim()!==''
  input.setAttribute('aria-invalid',String(!valid))
  return valid
}

function setStory(){
  const numbersValid=requestInputs.map(validation).every(Boolean)
  const textValid=sceneFields.flatMap(fields=>Object.values(fields).filter(Boolean)).map(validation).every(Boolean)
  const valid=numbersValid&&textValid
  winner.classList.toggle('error',!valid)
  download.setAttribute('aria-disabled',String(!valid))
  if(!valid){
    winner.textContent=numbersValid?'Fill in every title, description and caption.':'Use whole numbers from 1 to 9,999 ms.'
    return false
  }
  raw.scenes[1].items=people.map((item,i)=>({...item,value:requestInputs[i].valueAsNumber}))
  const fastest=Math.min(...raw.scenes[1].items.map(item=>item.value))
  const first=raw.scenes[1].items.filter(item=>item.value===fastest)
  const result=raw.scenes[2]
  result.focus=fastest+' ms'
  if(first.length===1){
    result.actor=first[0].label.toLowerCase()
    result.detail=first[0].label+' reached the server first.'
    winner.textContent=first[0].label+' leads at '+fastest+' ms.'
  }else{
    delete result.actor
    result.detail=first.map(item=>item.label).join(' and ')+' tied for first.'
    winner.textContent=result.detail+' '+fastest+' ms.'
  }
  for(const [index,{title,caption,detail}] of sceneFields.entries()){
    raw.scenes[index].title=title.value.trim()
    if(detail)raw.scenes[index].detail=detail.value.trim()
    raw.captions[index].text=caption.value.trim()
  }
  story=validateStory(raw)
  return true
}

function seek(next){
  frame=Math.max(0,Math.min(story.frames,next))
  const shown=Math.min(frame,story.frames-1)
  const index=story.scenes.findIndex(scene=>shown<scene.end)
  active=story.scenes[index]
  stage.meta.duration=active.seconds
  drawFrame({stage,scene:active,actor:actors[active.actor]},story,shown,'Arial')
  timeline.value=String(frame)
  timeline.setAttribute('aria-valuetext',(frame/30).toFixed(1)+' seconds, '+beats[index])
  id('time-display').textContent=(frame/30).toFixed(1)+' / '+story.seconds.toFixed(1)+' s'
  canvas.setAttribute('aria-label',active.title+'. '+active.detail)
  shortcuts.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===index)))
}

function stop(){
  playingFrom=null
  cancelAnimationFrame(animation)
  play.textContent=frame===story.frames?'Replay':'Play'
}

function tick(now){
  if(playingFrom===null)return
  const next=Math.min(story.frames,Math.floor((now-playingFrom)*.03))
  if(next!==frame)seek(next)
  if(next===story.frames)stop()
  else animation=requestAnimationFrame(tick)
}

function goTo(index){
  stop()
  const active=story.scenes[index]
  seek(active.start+Math.round((active.end-active.start)*.62))
}

function edit(index){
  if(setStory())goTo(index)
}

play.addEventListener('click',()=>{
  if(playingFrom!==null)return stop()
  if(frame===story.frames)seek(0)
  playingFrom=performance.now()-frame/30*1000
  play.textContent='Pause'
  animation=requestAnimationFrame(tick)
})
timeline.addEventListener('input',()=>{
  stop()
  seek(timeline.valueAsNumber)
  if(frame===story.frames)play.textContent='Replay'
})
for(const button of shortcuts)button.addEventListener('click',()=>goTo(Number(button.dataset.scene)))
for(const choice of document.querySelectorAll('[name=aspect]'))choice.addEventListener('change',()=>{
  stage.setAspect(choice.value)
  canvas.parentElement.classList.toggle('portrait',stage.isPortrait)
  id('resolution').textContent=stage.W+' × '+stage.H
  seek(frame)
})
id('reset').addEventListener('click',()=>{
  id('editor').reset()
  setStory()
  goTo(0)
})
id('editor').addEventListener('submit',event=>event.preventDefault())
download.addEventListener('click',event=>{
  if(download.getAttribute('aria-disabled')==='true'){
    event.preventDefault()
    return
  }
  if(fileUrl)URL.revokeObjectURL(fileUrl)
  fileUrl=URL.createObjectURL(new Blob([JSON.stringify(raw,null,2)+'\n'],{type:'application/json'}))
  download.href=fileUrl
})

setStory()
goTo(0)
