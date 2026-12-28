import {spawnSync} from 'node:child_process'
import {readFile,writeFile} from 'node:fs/promises'
import {basename,dirname,join,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'

const [source,first,second,...rest]=process.argv.slice(2)
if(!source||rest.length||![first,second].every(text=>text?.trim()&&text.length<=100)||first.trim()===second.trim()){
  throw Error('Usage: node hook-variants.mjs story.json "First opening" "Second opening"')
}
const path=resolve(source)
const story=JSON.parse(await readFile(path,'utf8'))
if(!Array.isArray(story.shots)||story.shots.length<2){
  throw Error('Use a film storyboard with an opening shot and at least one later shot')
}
const runner=fileURLToPath(new URL('./story-preview.mjs',import.meta.url))
for(const [suffix,caption] of [['hook-a',first.trim()],['hook-b',second.trim()]]){
  const variant=join(dirname(path),basename(path,'.json')+'-'+suffix+'.json')
  const shots=[{...story.shots[0],caption},...story.shots.slice(1)]
  await writeFile(variant,JSON.stringify({...story,shots},null,2)+'\n',{flag:'wx'})
  const result=spawnSync(process.execPath,[runner,variant],{stdio:'inherit'})
  if(result.error)throw result.error
  if(result.status!==0)throw Error('Could not render '+variant)
}
