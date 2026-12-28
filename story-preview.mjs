import {writeShotSheets} from './shot-sheets.mjs'
import {writeFile} from 'node:fs/promises'
import {loadFilm} from './film.mjs'
import {spawnSync} from 'node:child_process'
import {parse,join,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'

const [source,...extra]=process.argv.slice(2)
if(!source || extra.length || parse(source).ext.toLowerCase()!=='.json'){
  throw Error('Usage: node story-preview.mjs path/to/story.json')
}
const film=await loadFilm(resolve(source))
const {dir,name}=parse(resolve(source))
const mp4=join(dir,name+'.mp4')
const gif=join(dir,name+'.gif')
const vtt=join(dir,name+'.vtt')

function run(command,args,env=process.env){
  const result=spawnSync(command,args,{stdio:'inherit',env})
  if(result.error)throw result.error
  if(result.status!==0)throw Error(command+' failed')
}

const renderer=fileURLToPath(new URL('./render.mjs',import.meta.url))
run(process.execPath,[renderer,'--film',resolve(source)],{...process.env,HOOK_OUTPUT:mp4})
const filters='fps=6,scale=216:-1,split[a][b];[a]palettegen=max_colors=72[p];[b][p]paletteuse=dither=bayer'
run('ffmpeg',['-v','error','-y','-i',mp4,'-t','10','-vf',filters,'-loop','0',gif])
function timestamp(frame){
  const milliseconds=Math.round(frame*1000/30)
  const clock=[Math.floor(milliseconds/3600000),Math.floor(milliseconds/60000)%60,Math.floor(milliseconds/1000)%60]
  return clock.map(value=>String(value).padStart(2,'0')).join(':')+'.'+String(milliseconds%1000).padStart(3,'0')
}

const lines=['WEBVTT','']
for(const shot of film.shots){
  shot.captions.forEach((cue,index)=>{
    const text=cue.text.replace(/\s+/g,' ').trim()
      .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
    const end=shot.captions[index+1]?.frame??shot.end
    if(text)lines.push(timestamp(cue.frame)+' --> '+timestamp(end),text,'')
  })
}
await writeFile(vtt,lines.join('\n')+'\n','utf8')
console.log(vtt)
console.log(mp4)
console.log(gif)
for(const path of await writeShotSheets(mp4,film,dir,name))console.log(path)
