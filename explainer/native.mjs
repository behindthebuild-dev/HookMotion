import {readFileSync} from 'node:fs'
import {createCanvas, DOMMatrix, DOMPoint, Path2D, ImageData, GlobalFonts} from '@napi-rs/canvas'
import {ExplainerStage} from './vendor/core/runtime/stage.js'
import {styleSpec} from './catalog.mjs'
import {resolve} from 'node:path'

export function demo(id){
  styleSpec(id)
  const html=readFileSync(new URL('./vendor/styles/'+id+'/demo/index.html',import.meta.url),'utf8')
  const script=html.match(/<script type="module">([\s\S]*?)<\/script>/)?.[1]
  if(!script)throw Error('No scene module for '+id)
  return script
}

// Adapt the upstream canvas stage for the existing HookMotion CPU renderer.
// Only load the bundled modules selected by the catalog, never a user's script.
export async function loadStage(id,aspect,{font,payload}={}){
  const script=id?demo(id):''
  if(/physical-world|domLayer|WebGLRenderer|cinema\.js|three-helpers|\.glContainer|new Image\(|await |from ['"]\/node_modules/.test(script)){
    throw Error(id+' needs the web studio')
  }
  if(!['16:9','9:16'].includes(aspect))throw Error('Choose 16:9 or 9:16')
  let stage
  class NativeStage extends ExplainerStage {
    constructor(options){
      super({...options,aspect,capture:true,container:{},Point:DOMPoint})
      stage=this
    }
    _setupDOM(){
      this.canvas=createCanvas(1,1)
      this.ctx=this.canvas.getContext('2d')
      this.domLayer={style:{},children:[]}
    }
    _fitViewport(){}
    _bindGlobals(){}
  }
  const query=new URLSearchParams({capture:'1',aspect})
  if(payload)query.set('payload',Buffer.from(JSON.stringify(payload)).toString('base64url'))
  const window={location:{search:'?'+query},addEventListener(){}}
  const document={createElement(tag){
    if(tag!=='canvas')throw Error('Requires DOM')
    return createCanvas(1,1)
  }}
  const modules={three:import.meta.resolve('three')}
  for(const file of ['motion','primitives','sketch-fx','repo-payload']){
    modules['/core/runtime/'+file+'.js']=new URL('./vendor/core/runtime/'+file+'.js',import.meta.url).href
  }
  if(!id)return new NativeStage({})
  const imports=[]
  const body=script.replace(/^\s*import\s+([^;]+?)\s+from\s+["']([^"']+)["'];?/gm,(_,names,name)=>{
    if(name==='/core/runtime/stage.js')return ''
    if(!Object.hasOwn(modules,name))throw Error('Unsupported scene dependency '+name)
    imports.push('import '+names+' from '+JSON.stringify(modules[name]))
    return ''
  })
  if(font&&!GlobalFonts.registerFromPath(resolve(font),'HookCaption'))throw Error('Cannot register font')
  const code=imports.join('\n')+'\nexport default function mount(ExplainerStage,window,document,DOMMatrix,DOMPoint,Path2D,ImageData,location){\n'+body+'\n}'
  const scene=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'))
  scene.default(NativeStage,window,document,DOMMatrix,DOMPoint,Path2D,ImageData,window.location)
  if(!stage?.renderCallback)throw Error('Scene did not start')
  return stage
}
