import {drawBarChart,drawLineChart,drawDonutChart,drawWorldMap,drawRouteArc,drawMapPin,lonLatToXY,drawFlowEdge,drawIsoPrism,drawPaperBackground,drawTechGrid} from './vendor/core/runtime/primitives.js'
import {clamp,Easing,spring} from './vendor/core/runtime/motion.js'
import {styleSpec} from './catalog.mjs'

function validateCue(cue,seconds){
  if(!cue||!Number.isFinite(cue.start)||!Number.isFinite(cue.end)||cue.start<0||cue.end>seconds||
    cue.end<=cue.start||typeof cue.text!=='string'||!cue.text.trim())throw Error('Invalid timed caption')
}

export function validateStory(data){
  if(!data||!Array.isArray(data.scenes)||!data.scenes.length)throw Error('Supply scenes')
  let frame=0
  const scenes=data.scenes.map(s=>{
    const style=styleSpec(s.style)
    if(!Number.isFinite(s.seconds)||s.seconds<.5||s.seconds>120)throw Error('Scene seconds must be between 0.5 and 120')
    if(!['demo','bars','line','donut','route','flow','blocks','type'].includes(s.mode))throw Error('Unknown scene mode')
    if(s.mode!=='demo'&&(!s.title?.trim()||!s.detail?.trim()))throw Error('Supply title and detail')
    if(['bars','line','donut','flow','blocks'].includes(s.mode)){
      if(!Array.isArray(s.items)||s.items.length<2||s.items.length>7||
        s.items.some(i=>!i.label?.trim()||!Number.isFinite(i.value)||i.value<0)||!s.items.some(i=>i.value>0)){
        throw Error('Provide two to seven labelled values, non-negative with at least one positive')
      }
    }
    if(s.mode==='route'&&(!Array.isArray(s.pins)||s.pins.length<2||s.pins.some(p=>
      !p.label?.trim()||!Number.isFinite(p.lon)||Math.abs(p.lon)>180||!Number.isFinite(p.lat)||Math.abs(p.lat)>90)))throw Error('Supply at least two labelled map pins')
    if(s.background!==undefined&&!/^#[0-9a-f]{6}$/i.test(s.background))throw Error("Invalid background")
    if(s.artwork!==undefined&&(typeof s.artwork!=='string'||!s.artwork.trim()||s.mode!=='type'))throw Error('Artwork requires a type scene and local image path')
    if(s.payload&&!['cli-terminal-launch','github-3d-skyline','macbook-3d-showcase'].includes(style.id))throw Error('Choose a launch scene for repository data')
    if(s.replace&&Object.entries(s.replace).some(([k,v])=>!k||typeof v!=='string'))throw Error('Expected a text replacement map')
    const start=frame
    frame+=Math.round(s.seconds*30)
    return {...s,start,end:frame,style}
  })
  const seconds=frame/30
  for(const cue of data.captions??[])validateCue(cue,seconds)
  return {...data,scenes,frames:frame,seconds}
}

export function customize(stage,scene){
  const original=stage.drawText.bind(stage)
  const seen=new Set()
  stage.drawText=(input,x,y,opts={})=>{
    const str=String(input)
    let text=str
    if(Object.hasOwn(scene.replace??{},str)){
      seen.add(str)
      text=scene.replace[str]
    }
    if(text!==str&&scene.font)opts={...opts,family:scene.font}
    return original(text,x,y,opts)
  }
  return seen
}

export function paint(stage,s,t){
  const {ctx:c,W,H,safe,isPortrait:p}=stage
  const [base,secondary,paper,primary,alt,highlight]=s.style.palette
  const bg=s.background??base
  const [r,g,b]=bg.match(/[a-f0-9]{2}/gi).map(v=>parseInt(v,16))
  const dark=r*.299+g*.587+b*.114<135
  const ink=dark?'#f9f8f4':'#121c30'
  const accent=s.accent??(dark?alt:primary)??ink
  const time=t/s.seconds
  c.fillStyle=bg
  c.fillRect(0,0,W,H)
  if(dark)drawTechGrid(c,W,H,{spacing:74,offsetX:time*26,offsetY:time*16})
  else drawPaperBackground(c,W,H,bg,ink,7)
  const font={family:s.font??'Arial',color:ink,baseline:'middle'}
  const titleY=p?380:220
  const x=safe.left,w=safe.w
  const progress=clamp(t/(s.seconds*.68))
  const box={x:x+56,y:p?685:370,w:w-112,h:p?565:350}
  stage.drawText(s.title,x,titleY+58*(1-Easing.easeOutCubic(clamp(time*4))),{...font,size:p?90:108,weight:900,maxWidth:w})
  stage.drawText(s.detail,x,titleY+(p?116:104),{...font,size:p?45:44,weight:500,maxWidth:w})
  const items=s.items?.map((it,i)=>({...it,displayValue:String(it.value),color:it.color??[accent,highlight,primary,paper,secondary,alt][i%6]}))
  const cx=W/2,cy=box.y+box.h/2
  switch(s.mode){
    case 'bars':
      drawBarChart(c,stage,box,items,progress,{horizontal:true,labelColor:ink,valueColor:ink})
      break
    case 'line':
      drawLineChart(c,stage,box,items.map(i=>i.value),progress,{labels:items.map(i=>i.label),color:accent,labelColor:ink})
      break
    case 'donut':{
      const radius=box.h*.44
      drawDonutChart(c,cx,cy,radius,radius*.32,items,progress)
      stage.drawText(String(items.reduce((a,b)=>a+b.value,0)),cx,cy,{...font,align:'center',size:64,maxWidth:radius})
      break
    }
    case 'route':{
      drawWorldMap(c,box,{fill:accent+'35',stroke:accent,graticule:ink+'26'})
      const points=s.pins.map(pin=>lonLatToXY(pin.lon,pin.lat,box))
      for(let i=1;i<points.length;i++){
        drawRouteArc(c,points[i-1],points[i],clamp(progress*(points.length-1)-i+1),{color:accent,lineWidth:6})
      }
      points.forEach(({x,y},i)=>drawMapPin(c,stage,x,y,s.pins[i].label,clamp(progress*points.length-i),{color:accent,labelOffsetY:s.pins[i].labelOffsetY??-28}))
      break
    }
    case 'flow':
    case 'blocks':{
      const limit=Math.max(...items.map(i=>i.value))
      const step=(p?box.h:box.w)/items.length
      const points=items.map((item,i)=>({x:p?cx:box.x+step*(i+.5),y:p?box.y+step*(i+.5):cy}))
      points.forEach((pt,i)=>{
        const reveal=clamp(progress*items.length-i)
        if(i&&s.mode==='flow')drawFlowEdge(c,points[i-1],pt,reveal,{color:accent,packetT:time,vertical:p})
        if(!reveal)return
        const h=Easing.easeOutCubic(reveal)*itemHeight(items[i].value/limit)
        drawIsoPrism(c,pt.x,pt.y,60,29,h,{topColor:items[i].color,leftColor:primary,rightColor:secondary})
        stage.drawText(items[i].label,pt.x+(p?112:0),pt.y+(p?0:78),{...font,size:32,align:p?'left':'center',maxWidth:p?box.w/3:step-8})
      })
      break
    }
    case 'type':
      if(s.artwork)break
      stage.drawText(s.focus??s.title,cx,cy,{...font,size:Math.max(12,200*spring(t)),weight:900,color:accent,maxWidth:w,align:'center',alpha:clamp(time*6)})
  }
  c.fillStyle=accent
  c.fillRect(x,safe.top+6,w*time,7)
}

function itemHeight(fraction){
  return 18+fraction*80
}

export function readcheck({texts,obstacles,width,height}){
  const problems=[]
  const visible=texts.filter(t=>t.alpha>=.45)
  for(const [i,a] of visible.entries()){
    if(a.x0<0||a.y0<0||a.x1>width||a.y1>height)problems.push('Clipped: '+a.text)
    if(a.alpha<.55)continue
    for(const b of [...visible.slice(i+1),...obstacles]){
      if(b.avoid===false||b.alpha<.25||a.role==='stamp'||b.role==='stamp')continue
      const area=rect=>Math.max(1,(rect.x1-rect.x0)*(rect.y1-rect.y0))
      const overlap=Math.max(0,Math.min(a.x1,b.x1)-Math.max(a.x0,b.x0))*Math.max(0,Math.min(a.y1,b.y1)-Math.max(a.y0,b.y0))
      if(overlap>(b.text ? .32*Math.min(area(a),area(b)):.25*area(a)))problems.push('Overlap: '+a.text+' / '+(b.text||b.label))
    }
  }
  return problems
}
