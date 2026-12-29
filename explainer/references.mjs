// Reference frames contain upstream example artwork. Fetch only an explicitly selected case.
import {createHash} from 'node:crypto'
import {mkdir,writeFile,readFile} from 'node:fs/promises'
import pin from './references.json' with {type:'json'}

const [id,mode='code']=process.argv.slice(2)
if(!/^\d{3}$/.test(id)||!['code','art'].includes(mode))throw Error('Usage: node explainer/references.mjs 046 [code|art]')
const folder=mode==='code'?'frames':'art'
const name=folder+'/'+id+'.js'
if(!Object.hasOwn(pin.files,name))throw Error('No reference for this case and mode')
const url=new URL('./vendor/docs/thumbnails/'+name,import.meta.url)
const response=await fetch('https://raw.githubusercontent.com/doorlessai/explainer-video/'+pin.commit+'/docs/thumbnails/'+name,{signal:AbortSignal.timeout(30000)})
if(!response.ok)throw Error('Reference download failed: '+response.status)
const data=Buffer.from(await response.arrayBuffer())
const blob=createHash('sha1').update('blob '+data.length+'\0').update(data).digest('hex')
if(blob!==pin.files[name])throw Error('Reference differs from the pinned source')
await mkdir(new URL('.',url),{recursive:true})
try{
  await writeFile(url,data,{flag:'wx'})
}catch(err){
  if(err.code!=='EEXIST'||!(await readFile(url)).equals(data))throw err
}
console.log('Reference ready: '+name)
