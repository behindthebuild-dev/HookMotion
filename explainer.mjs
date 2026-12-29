import {withSound} from './explainer/sound.mjs'
import {parseArgs} from 'node:util'
import {readFile} from 'node:fs/promises'
import {dirname,resolve} from 'node:path'
import {search,styleSpec} from './explainer/catalog.mjs'
import {renderStory} from './explainer/render.mjs'
import {encodePayloadBase64Url,resolveRepoOrUrlPayload} from './explainer/vendor/core/repo-ingest.mjs'

const {positionals:[cmd,...args],values:opt}=parseArgs({
  allowPositionals:true,
  options:{
    aspect:{type:'string',default:'both'},out:{type:'string',default:'output/explainer'},
    strict:{type:'boolean'},preview:{type:'boolean'},
    seconds:{type:'string'},json:{type:'boolean'},style:{type:'string'}
  }
})
async function main(){
  if(cmd==='list'){
    const rows=search(args.join(' '))
    if(opt.json)return rows
    for(const s of rows)console.log(s.station,s.id.padEnd(32),s.titleEn)
    return
  }
  if(cmd==='spec')return styleSpec(args[0])
  if(cmd==='repo'||cmd==='launch'){
    const payload=await resolveRepoOrUrlPayload(args[0]??'.')
    if(!payload)throw Error('Provide a repository path, owner/name or a website')
    if(cmd==='repo')return payload
    const style=opt.style??'github-3d-skyline'
    if(!['github-3d-skyline','cli-terminal-launch','macbook-3d-showcase'].includes(style))throw Error('Choose a repository launch style')
    const origin='http://127.0.0.1:'+(process.env.HOOK_STUDIO_PORT??4173)
    const preview={}
    for(const aspect of ['16:9','9:16']){
      preview[aspect]=origin+'/?'+new URLSearchParams({style,aspect,payload:encodePayloadBase64Url(payload)})
    }
    return {style,preview,payload}
  }
  if(cmd==='studio'){
    const {studio}=await import('./explainer/studio.mjs')
    return studio()
  }
  if(!['render','check','demo'].includes(cmd)||args.length!==1){
    throw Error('Usage: node explainer.mjs list [terms] | spec ID | studio | repo TARGET | launch TARGET [--style ID] | demo ID | render STORY.json | check STORY.json [--aspect both|16:9|9:16] [--out PREFIX] [--strict] [--preview]')
  }
  const demo=cmd==='demo'
  const data=demo?{scenes:[{style:args[0],seconds:Number(opt.seconds??styleSpec(args[0]).duration),mode:'demo'}]}:
    JSON.parse(await readFile(args[0],'utf8'))
  const base=demo?process.cwd():dirname(resolve(args[0]))
  const aspects=opt.aspect==='both'?['16:9','9:16']:[opt.aspect]
  return withSound(data,base,async prepared=>{
    const results=[]
    for(const aspect of aspects){
      results.push(await renderStory(prepared,aspect,base,opt.out+'-'+aspect.replace(':','x'),{
        checkOnly:cmd==='check',strict:opt.strict,preview:opt.preview
      }))
    }
    if(cmd==='check'&&results.some(r=>!r.passed))process.exitCode=1
    return results
  })
}
main().then(result=>{
  if(result)console.log(JSON.stringify(result,null,2))
}).catch(error=>{
  console.error(error.message.slice(0,400))
  process.exitCode=1
})
