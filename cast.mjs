import {dirname,resolve} from 'node:path'
import {readFile} from 'node:fs/promises'
import {loadImage} from '@napi-rs/canvas'

const cast={
  ash:{color:'#17191b',trim:'#e24624',style:'scarf',outfit:{top:'coat',bottom:'cargo',shoes:'boots'}},
  iris:{color:'#162237',trim:'#39dac9',style:'visor',outfit:{top:'armor',bottom:'fitted',shoes:'boots',accessory:'pack'}},
  sol:{color:'#41241d',trim:'#ffc155',style:'hood',outfit:{top:'jacket',bottom:'wide',shoes:'sneakers',accessory:'belt'}}
}

const slots={
  top:['classic','jacket','coat','armor'],
  bottom:['fitted','cargo','wide'],
  shoes:['classic','boots','sneakers'],
  head:['none','hood','visor','cap','helmet'],
  accessory:['none','scarf','belt','pack']
}
const defaults={top:'classic',bottom:'fitted',shoes:'classic',head:'none',accessory:'none'}
const hex=/^#[a-f0-9]{6}$/i

export async function character(id){
  const preset=Object.hasOwn(cast,id)
  const data=preset?cast[id]:JSON.parse(await readFile(id,'utf8'))
  if(!data||typeof data!=='object'||Array.isArray(data))throw Error('Character file must contain a JSON object')
  const {color,trim,style,outfit:options={}}=data
  if(!hex.test(color)||!hex.test(trim))throw Error('Use six digit hex colors for color and trim')
  if(style!==undefined&&!['scarf','visor','hood'].includes(style))throw Error('Choose scarf, visor or hood for style')
  if(!options||typeof options!=='object'||Array.isArray(options))throw Error('outfit must be a JSON object')
  const outfit={...defaults}
  if(style==='scarf')outfit.accessory='scarf'
  if(style==='hood'||style==='visor')outfit.head=style
  for(const [key,value] of Object.entries(options)){
    if(Object.hasOwn(slots,key)){
      if(!slots[key].includes(value))throw Error(`outfit.${key} must be one of ${slots[key].join(', ')}`)
    }else if(['topColor','bottomColor','shoeColor','headColor','accessoryColor'].includes(key)){
      if(!hex.test(value))throw Error(`outfit.${key} must be a six digit hex color`)
    }else{
      throw Error(`Unknown outfit option: ${key}`)
    }
    outfit[key]=value
  }
  async function load(key,file){
    if(typeof file!=='string'||!file.trim())throw Error(`${key} must be a local image path`)
    return loadImage(await readFile(resolve(dirname(id),file)))
  }
  const image=data.portrait===undefined?undefined:await load('portrait',data.portrait)
  const garment=data.garment===undefined?undefined:await load('garment',data.garment)
  return {color,trim,outfit,image,garment}
}

export function handPosition(t,stride,reach,side){
  const swing=Math.sin(t*13)*stride*side
  return [18*stride+side*89-65*swing,4-112*reach]
}

export function drawActor(c,actor,t,stride,reach){
  const {color,trim,image,garment,outfit}=actor
  const {top,bottom,shoes,head,accessory}=outfit
  const {topColor=color,bottomColor=color,shoeColor=color,headColor=trim,accessoryColor=trim}=outfit
  c.lineCap='round'
  c.lineJoin='round'
  function stroke(points,width,paint){
    c.strokeStyle=paint
    c.lineWidth=width
    c.beginPath()
    c.moveTo(...points[0])
    for(const pt of points.slice(1))c.lineTo(...pt)
    c.stroke()
  }
  function shape(points,paint){
    c.fillStyle=paint
    c.beginPath()
    c.moveTo(...points[0])
    for(const point of points.slice(1))c.lineTo(...point)
    c.closePath()
    c.fill()
  }
  const lean=18*stride
  if(accessory==='pack'){
    stroke([[lean-32,-74],[-33,-14]],40,accessoryColor)
    stroke([[lean-43,-51],[-42,-26]],5,trim)
  }
  if(accessory==='scarf'){
    for(let i=0;i<2;i++){
      c.beginPath()
      c.moveTo(lean,-92)
      c.bezierCurveTo(-70,-110,-92,-45+Math.sin(t*7+i)*50,-180-i*40,-82+Math.cos(t*6+i)*30)
      c.strokeStyle=accessoryColor
      c.lineWidth=16-i*5
      c.stroke()
    }
  }
  for(const side of [-1,1]){
    const swing=Math.sin(t*13)*stride*side
    const knee=[side*26+35*stride,48-20*swing]
    const toe=[side*49+66*swing,108-40*Math.max(0,swing)]
    stroke([[0,0],knee,toe],{fitted:25,cargo:31,wide:37}[bottom],bottomColor)
    if(bottom==='cargo')stroke([knee,[knee[0]+side*8,knee[1]-13]],13,trim)
    stroke([[toe[0],toe[1]-(shoes==='boots'?18:0)],toe,[toe[0]+(shoes==='sneakers'?31:24),toe[1]]],shoes==='classic'?20:24,shoeColor)
    if(shoes==='sneakers')stroke([[toe[0]+2,toe[1]+8],[toe[0]+30,toe[1]+8]],5,trim)
    const elbow=[lean+side*54-35*swing,-40-48*reach]
    const hand=handPosition(t,stride,reach,side)
    stroke([[lean,-76],elbow,hand],top==='armor'?29:21,topColor)
    if(top!=='classic')stroke([hand,[hand[0]+side*4,hand[1]+4]],12,color)
  }

  if(top==='classic')stroke([[0,0],[lean,-97]],45,topColor)
  else{
    const hem=top==='coat'?42:11
    const shoulder=top==='armor'?40:32
    shape([[lean-shoulder,-87],[lean+shoulder,-87],[30,hem],[-34,hem]],topColor)
    if(top==='armor'){
      shape([[lean-28,-74],[lean+29,-74],[19,-30],[lean,-17],[-16,-35]],trim)
    }else{
      stroke([[lean-12,-81],[lean+7,-55],[1,hem-5]],5,trim)
    }
  }
  if(garment){
    const scale=Math.min(66/garment.width,89/garment.height)
    const width=garment.width*scale
    const height=garment.height*scale
    c.drawImage(garment,lean/2-width/2,-85+(89-height)/2,width,height)
  }
  if(accessory==='belt')stroke([[-31,-6],[30,-6]],12,accessoryColor)
  if(accessory==='scarf')stroke([[lean-26,-95],[lean+24,-91]],20,accessoryColor)

  c.save()
  c.translate(lean,-144)
  c.fillStyle=color
  c.beginPath()
  c.arc(0,0,54,0,Math.PI*2)
  c.fill()
  if(image){
    c.save()
    c.beginPath()
    c.arc(0,0,50,0,Math.PI*2)
    c.clip()
    const size=Math.min(image.width,image.height)
    c.drawImage(image,(image.width-size)/2,(image.height-size)/2,size,size,-50,-50,100,100)
    c.restore()
  }else{
    stroke([[12,-4],[40,-4]],8,'#fff3dc')
  }
  if(head==='hood')stroke([[-46,8],[-45,-21],[0,-47],[44,-21]],17,headColor)
  if(head==='visor')stroke([[-16,-4],[45,-4]],21,headColor)
  if(head==='cap')shape([[-48,-19],[-37,-47],[17,-59],[47,-30],[71,-24],[69,-16]],headColor)
  if(head==='helmet'){
    stroke([[-49,19],[-53,-15],[-34,-42],[5,-53],[42,-32]],14,headColor)
    stroke([[-2,-6],[49,-6]],24,headColor)
  }
  c.restore()
}
