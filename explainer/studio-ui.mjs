import {search,styleSpec} from './catalog.mjs'
import {readcheck} from './compose.mjs'

const el=id=>document.getElementById(id)
const status=message=>el('status').textContent=message
const token=document.querySelector('meta[name="session"]').content
const config=new URLSearchParams(location.search)
const all=search()
let current=styleSpec(config.get('style')||'infographics-flat-motion')
let settings={replace:{},captions:[]}
const initialPayload=config.get('payload')
if(initialPayload){
  try{
    const raw=atob(initialPayload.replaceAll('-','+').replaceAll('_','/'))
    settings.payload=JSON.parse(new TextDecoder().decode(Uint8Array.from(raw,c=>c.charCodeAt(0))))
  }catch{status('Invalid launch payload')}
}
let player
let animation
let busy=false
const tick=()=>new Promise(resolve=>requestAnimationFrame(resolve))

async function send(path,data){
  const image=data instanceof Blob
  const res=await fetch(path,{method:'POST',headers:{'x-hook-session':token,'Content-Type':image?(data.type||'application/octet-stream'):'application/json'},body:image?data:JSON.stringify(data)})
  if(!res.ok)throw Error((await res.text()).slice(0,180))
  if(res.headers.get('content-type')?.includes('application/json'))return res.json()
}

function gallery(){
  const rows=search(el('q').value).filter(s=>!el('station').value||s.station===el('station').value)
  el('count').textContent=rows.length+' styles'
  el('list').replaceChildren(...rows.map(style=>{
    const button=document.createElement('button')
    const swatch=document.createElement('i')
    swatch.style.background='linear-gradient(135deg,'+style.palette.slice(0,4).join(',')+')'
    button.append(swatch,style.titleEn)
    button.setAttribute('aria-pressed',String(style.id===current.id))
    button.disabled=busy
    button.onclick=()=>{current=style;refresh()}
    return button
  }))
}

function fit(){
  if(!player?.STAGE)return
  const {W,H}=player.STAGE
  const rect=el('screen').getBoundingClientRect()
  const ratio=Math.min(rect.width/W,rect.height/H)
  Object.assign(player.STAGE.wrapper.style,{transformOrigin:'center',transform:'scale('+ratio+')'})
  Object.assign(player.document.body.style,{width:'100vw',height:'100vh'})
}
new ResizeObserver(fit).observe(el('screen'))

function stop(){
  cancelAnimationFrame(animation)
  animation=null
  el('play').textContent='Play'
}
function seek(t){
  const stage=player.STAGE
  stage.seekTo(t)
  if(settings.captions.length)stage.drawCaptions(t,settings.captions)
  el('clock').textContent=t.toFixed(2)+' s'
  el('seek').value=t
}
function play(){
  if(animation)return stop()
  const start=performance.now()-Number(el('seek').value)*1000
  el('play').textContent='Pause'
  function loop(now){
    const t=(now-start)/1000%player.DUR
    seek(t)
    animation=requestAnimationFrame(loop)
  }
  animation=requestAnimationFrame(loop)
}
async function load(aspect){
  stop()
  const query=new URLSearchParams({aspect,capture:1})
  if(settings.payload){
    const bytes=new TextEncoder().encode(JSON.stringify(settings.payload))
    query.set('payload',btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,''))
  }
  const frame=document.createElement('iframe')
  frame.title=current.titleEn
  frame.src='/styles/'+current.id+'/demo/?'+query
  player?.STAGE?.glContainer.querySelectorAll('canvas').forEach(canvas=>canvas.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext())
  await new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>reject(Error('Scene load timed out')),45000)
    frame.onload=()=>{
      const ready=()=>{clearTimeout(timer);resolve()}
      if(frame.contentWindow.READY)ready()
      else frame.contentWindow.addEventListener("hook-ready",ready,{once:true})
    }
    el('screen').replaceChildren(frame)
  })
  player=frame.contentWindow
  if(!player.READY||!player.STAGE)throw Error('Scene failed to load. Check WebGL support.')
  const stage=player.STAGE
  const draw=stage.drawText.bind(stage)
  stage.drawText=(text,...args)=>draw(Object.hasOwn(settings.replace,text)?settings.replace[text]:text,...args)
  el('seek').max=stage.meta.duration
  const chapters=stage.meta.chapters??[]
  const menu=el('chapter')
  menu.replaceChildren(new Option('Chapters',''))
  for(const ch of chapters){
    const time=ch.start??0
    menu.add(new Option(ch.title??ch.label??String(time)+' s',String(time)))
  }
  menu.hidden=!chapters.length
  fit()
  seek(0)
}
async function task(fn){
  if(busy)return
  busy=true
  for(const id of ['apply','aspect','start','end','fps','audio','effects','narration','chapter','play','seek','export','qa','poster'])el(id).disabled=true
  gallery()
  try{await fn()}catch(error){status(error.message)}
  finally{
    busy=false
    for(const id of ['apply','aspect','start','end','fps','audio','effects','narration','chapter','play','seek','export','qa','poster'])el(id).disabled=false
    gallery()
  }
}
function refresh(){
  return task(async()=>{
    el('title').textContent=current.titleEn
    el('tag').textContent=current.taglineEn
    el('report').textContent=''
    status('Loading scene…')
    const url=new URL(location.href)
    url.searchParams.set('style',current.id)
    url.searchParams.set('aspect',el('aspect').value)
    history.replaceState(null,'',url)
    const spec=await fetch('/styles/'+current.id+'/STYLE.md')
    el('spec').textContent=await spec.text()
    await load(el('aspect').value)
    el('start').value=0
    el('end').value=player.DUR
    status(player.DUR+' seconds • '+current.id)
    play()
  })
}
function capture(t){
  return player.hookFrame(t,{...settings,replace:{}})
}
function png(canvas){
  return new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('Capture failed')),'image/png'))
}
async function audit(){
  const result=[]
  for(const aspect of ['16:9','9:16']){
    status('Checking '+aspect+'…')
    await load(aspect)
    const issues=new Set()
    const scratch=document.createElement('canvas')
    scratch.width=64
    scratch.height=36
    const ctx=scratch.getContext('2d')
    let first,changed=false
    for(let i=0;i<8;i++){
      const t=player.DUR*(i+.3)/8
      const {canvas,boxes}=capture(t)
      for(const message of readcheck(boxes))issues.add(message+' at '+t.toFixed(2)+'s')
      ctx.drawImage(canvas,0,0,64,36)
      const pixels=ctx.getImageData(0,0,64,36).data
      if(!first)first=pixels
      if(pixels.some((v,j)=>Math.abs(v-first[j])>12))changed=true
      if(Math.max(...pixels)-Math.min(...pixels)<14)issues.add('Blank frame at '+t.toFixed(2))
      await tick()
    }
    if(!changed)issues.add('Static output')
    result.push({aspect,issues:[...issues]})
  }
  el('report').textContent=JSON.stringify(result,null,2)
  el('report').parentElement.open=true
  await load(el('aspect').value)
  status(result.every(x=>!x.issues.length)?'Both formats passed':'Review the flagged frames below')
}

let cancel=false
async function exportScene(){
  stop()
  const fps=Number(el('fps').value)
  const start=Number(el('start').value)
  const end=Number(el('end').value)
  if(!(start>=0&&end>start&&end<=player.DUR))throw Error('Choose a clip inside the timeline')
  const frames=Math.round((end-start)*fps)
  const audio=el('audio').files[0]
  if(audio?.size>64*1024*1024)throw Error('Choose an audio track up to 64 MB')
  let captions=(settings.captions.length?settings.captions:player.STAGE.meta.captions??[])
    .filter(c=>c.end>start&&c.start<end)
    .map(c=>({...c,start:Math.max(0,c.start-start),end:Math.min(c.end,end)-start}))
  const aspect=el('aspect').value
  const {id,encoder}=await send('/export',{style:current.id,aspect,frames,fps})
  const report=new Set()
  cancel=false
  el('stop').disabled=false
  try{
    if(audio)await send('/track/'+id,audio)
    const meta=player.STAGE.meta
    const useNarration=el('narration').checked
    if(useNarration&&(audio||start!==0||end!==player.DUR))throw Error('Template narration needs the full scene and no recorded track')
    const events=el('effects').checked?(meta.events??[]).map(event=>Array.isArray(event)
      ? {t:event[0],sfx:event[1]} : event).filter(event=>event.t>=start&&event.t<end)
      .map(event=>({...event,t:event.t-start})):[]
    if(useNarration&&!meta.narration?.length)throw Error('This template has no narration script')
    if(useNarration||events.length){
      const speech=useNarration?{
        ...(typeof meta.narration==='string'?{text:meta.narration}:{lines:meta.narration}),
        lang:meta.lang,requireNeural:true
      }:undefined
      status('Preparing soundtrack…')
      const prepared=await send('/sound/'+id,{speech,events})
      if(prepared.captions&&!settings.captions.length)captions=prepared.captions
    }
    for(let i=0;i<frames;i++){
      if(cancel)throw Error('Export stopped')
      const {canvas,boxes}=capture(start+i/fps)
      if(i%Math.max(1,Math.floor(frames/10))===0)for(const issue of readcheck(boxes))report.add(issue)
      const rgba=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data
      await send('/export/'+id+'/'+i,new Blob([rgba],{type:'application/octet-stream'}))
      el('seek').value=start+i/fps
      status(encoder+' • Rendering '+(i+1)+' / '+frames)
    }
    const {url}=await send('/finish/'+id,{report:[...report],meta:{...player.STAGE.meta,start,end,frames,fps,aspect},captions})
    const link=document.createElement('a')
    link.href=url
    link.textContent='Open MP4'
    status(encoder+' • Saved in output/studio • ')
    el('status').append(link)
  }catch(error){
    await send('/cancel/'+id,{})
    throw error
  }finally{
    el('stop').disabled=true
  }
}

for(const [key,label] of new Map(all.map(s=>[s.station,s.stationTitleEn??s.station.slice(3).replaceAll('-',' ')]))){
  el('station').add(new Option(label,key))
}
el('q').oninput=gallery
el('station').onchange=gallery
el('aspect').value=config.get('aspect')==='9:16'?'9:16':'16:9'
el('aspect').onchange=refresh
el('apply').onclick=()=>{
  try{
    const edit=JSON.parse(el('edit').value)
    settings={replace:edit.replace??{},captions:edit.captions??[],payload:edit.payload}
    refresh()
  }catch(error){status(error.message)}
}
el('chapter').onchange=()=>{if(el('chapter').value!==''){stop();seek(Number(el('chapter').value))}}
if(settings.payload)el('edit').value=JSON.stringify(settings,null,2)
el('play').onclick=play
el('seek').oninput=()=>{stop();seek(Number(el('seek').value))}
el('qa').onclick=()=>task(audit)
el('poster').onclick=()=>task(async()=>{
  stop()
  const link=document.createElement('a')
  link.href=URL.createObjectURL(await png(capture(Number(el('seek').value)).canvas))
  link.download=current.id+'.png'
  link.click()
  URL.revokeObjectURL(link.href)
})
el('stop').onclick=()=>{cancel=true}
el('export').onclick=()=>task(exportScene)
async function checkLibrary(){
  const report=[]
  const start=Number(config.get('from')||0)
  const stopAt=Number(config.get('until')||all.length)
  for(const s of all.slice(start,stopAt)){
    current=s
    el('title').textContent=s.titleEn
    for(const aspect of ['16:9','9:16']){
      status('Sampling '+(report.length+1)+' / '+all.length*2+' • '+s.id+' '+aspect)
      const item={style:s.id,aspect,frames:0}
      try{
        await load(aspect)
        const scratch=document.createElement('canvas')
        scratch.width=64
        scratch.height=36
        const c=scratch.getContext('2d')
        let first
        for(const fraction of [.17,.69]){
          const {canvas,boxes}=capture(player.DUR*fraction)
          c.drawImage(canvas,0,0,64,36)
          const rgba=c.getImageData(0,0,64,36).data
          const gray=rgba.filter((v,i)=>i%4===1)
          if(Math.max(...gray)-Math.min(...gray)<5)throw Error('Uniform frame')
          if(first&&!gray.some((v,i)=>Math.abs(v-first[i])>6))throw Error('Unchanged samples')
          first=gray
          item.frames++
          item.layoutIssues=(item.layoutIssues||0)+readcheck(boxes).length
        }
      }catch(error){item.error=error.message}
      report.push(item)
      await send('/audit?start='+start,report)
      await tick()
    }
  }
  el('report').textContent=JSON.stringify(report.filter(r=>r.error),null,2)
  el('report').parentElement.open=true
  status(report.filter(r=>r.frames===2).length+' of '+report.length+' style formats drew two distinct samples')
}
if(config.get('audit')==='all')task(checkLibrary)
else refresh()
