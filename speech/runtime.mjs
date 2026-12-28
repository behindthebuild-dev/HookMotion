import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'

export async function loadOrt(sagaDirectory){
  const directory=resolve(sagaDirectory,'node_modules','onnxruntime-web','dist')
  const ort=await import(pathToFileURL(join(directory,'ort.wasm.bundle.min.mjs')).href)
  ort.env.wasm.wasmPaths=pathToFileURL(directory).href+'/'
  ort.env.wasm.numThreads=1
  return ort
}
