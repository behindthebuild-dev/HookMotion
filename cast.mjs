import {dirname,resolve} from 'node:path'
import {readFile} from 'node:fs/promises'
import {loadImage} from '@napi-rs/canvas'

import {cast,normalizeCharacter} from './cast-paint.mjs'
export {handPosition,drawActor} from './cast-paint.mjs'

export async function character(id){
  const preset=Object.hasOwn(cast,id)
  const data=preset?cast[id]:JSON.parse(await readFile(id,'utf8'))
  const {color,trim,outfit}=normalizeCharacter(data)
  async function load(key,file){
    if(typeof file!=='string'||!file.trim())throw Error(`${key} must be a local image path`)
    return loadImage(await readFile(resolve(dirname(id),file)))
  }
  const image=data.portrait===undefined?undefined:await load('portrait',data.portrait)
  const garment=data.garment===undefined?undefined:await load('garment',data.garment)
  return {color,trim,outfit,image,garment}
}
