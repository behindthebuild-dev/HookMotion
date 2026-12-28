import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {phonemize} from 'phonemizer'
import rabbit from 'rabbit-node'
import {loadOrt} from './runtime.mjs'

const [saga,input,output]=process.argv.slice(2)
if(!saga||!input||!output)throw Error('Usage: node speech/synthesize.mjs saga-directory dialogue.json output-directory')
const cast=new Set(['shoon','thazin','ko-banyar','htet-myat'])
const scene=JSON.parse(await readFile(input,'utf8'))
if(!Array.isArray(scene.lines)||!scene.lines.length)throw Error('Expected nonempty lines')
const names=new Set()
for(const cue of scene.lines){
  if(!cue||!cast.has(cue.voice)||typeof cue.id!=='string'||!/^[a-z0-9][a-z0-9_-]*$/.test(cue.id)||
     names.has(cue.id)||typeof cue.text!=='string'||!cue.text.trim()||
     ![undefined,'unicode','zawgyi'].includes(cue.encoding))throw Error('Invalid or duplicate dialogue cue')
  names.add(cue.id)
}
const directory=resolve(saga)
const {SagaSynthesizer,encodeWav,setEnglishG2P}=await import(pathToFileURL(join(directory,'dist','sagapyaw.mjs')).href)
const ort=await loadOrt(directory)
await mkdir(output,{recursive:true})
const latin=/[A-Za-z][A-Za-z'\-. ]*[A-Za-z]|[A-Za-z]/g

for(const voice of new Set(scene.lines.map(cue=>cue.voice))){
  const model=join(resolve(process.env.HOOKMOTION_NARA_MODELS??join(directory,'models')),voice)
  const [encoder,decoder,metadata]=await Promise.all([
    readFile(join(model,'encoder.onnx')),readFile(join(model,'decoder.onnx')),
    readFile(join(model,'voice.json'),'utf8').then(JSON.parse)
  ])
  const synthesizer=await SagaSynthesizer.create(ort,{encoder,decoder,metadata},
    {executionProviders:['wasm'],graphOptimizationLevel:'all'})
  try{
    for(const cue of scene.lines.filter(line=>line.voice===voice)){
      const text=(cue.encoding==='zawgyi'?rabbit.zg2uni(cue.text):cue.text).normalize('NFC')
      const spelling=new Map()
      for(const word of new Set(text.match(latin)??[])){
        spelling.set(word,(await phonemize(word,'en-us')).join(' '))
      }
      setEnglishG2P(word=>spelling.get(word)??word)
      const samples=await synthesizer.synthesize(text)
      if(!samples.every(Number.isFinite)||!samples.some(value=>Math.abs(value)>.001)){
        throw Error('Invalid or empty audio for '+cue.id)
      }
      const path=join(output,cue.id+'.wav')
      await writeFile(path,encodeWav(samples,synthesizer.sampleRate))
      console.log(cue.id+'  '+(samples.length/synthesizer.sampleRate).toFixed(2)+' s')
    }
  }finally{
    synthesizer.dispose()
  }
}
