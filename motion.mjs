import {build} from 'esbuild'

// Motion Canvas publishes extensionless imports. Bundle only its timing module for Node.
const {outputFiles}=await build({
  entryPoints:['@motion-canvas/core/lib/tweening/timingFunctions.js'],
  bundle:true,write:false,format:'esm',platform:'node'
})
export const {easeInOutCubic}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'))
const {default:noise}=await import(new URL('noise.js',import.meta.resolve('p5/math')))
const sketch={}
noise({},sketch)
sketch.noiseSeed(42)
export const terrain=sketch.noise
