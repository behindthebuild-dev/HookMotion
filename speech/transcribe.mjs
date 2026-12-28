import {readFile} from 'node:fs/promises'
import {execFileSync} from 'node:child_process'
import {join} from 'node:path'
import {loadOrt} from './runtime.mjs'

const [saga,model,audio]=process.argv.slice(2)
if(!saga||!model||!audio)throw Error('Usage: node speech/transcribe.mjs saga-directory asr-model-directory clip.wav')
const ort=await loadOrt(saga)
const bytes=execFileSync('ffmpeg',['-v','error','-i',audio,'-map','0:a:0','-ac','1','-ar','16000','-f','f32le','pipe:1'],
  {maxBuffer:128*1024*1024})
if(bytes.length<32000)throw Error('ASR requires at least 0.5 seconds')
const samples=new Float32Array(bytes.length/4)
for(let index=0;index<samples.length;index++)samples[index]=bytes.readFloatLE(index*4)
const vocabulary=JSON.parse(await readFile(join(model,'vocab.json'),'utf8'))
const tokens=Array.isArray(vocabulary)?vocabulary:
  Object.fromEntries(Object.entries(vocabulary).map(([key,value])=>typeof value==='number'?[value,key]:[key,value]))
const graph=await readFile(join(model,'freococo.onnx'))
const session=await ort.InferenceSession.create(graph,{executionProviders:['wasm']})
let ids
try{
  const result=await session.run({[session.inputNames[0]]:new ort.Tensor('float32',samples,[1,samples.length])})
  ids=result[session.outputNames[0]].data
}finally{
  await session.release()
}
let last=0
const words=[]
for(const value of ids){
  const id=Number(value)
  if(id!==0&&id!==last){
    if(typeof tokens[id]!=='string')throw Error('Unknown ASR token '+id)
    words.push(tokens[id])
  }
  last=id
}
console.log(words.join(' '))
