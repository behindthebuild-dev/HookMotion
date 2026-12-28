import {spawnSync} from 'node:child_process'
import {parse,join,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'

const [source,...extra]=process.argv.slice(2)
if(!source || extra.length || parse(source).ext.toLowerCase()!=='.json'){
  throw Error('Usage: node story-preview.mjs path/to/story.json')
}
const {dir,name}=parse(resolve(source))
const mp4=join(dir,name+'.mp4')
const gif=join(dir,name+'.gif')

function run(command,args,env=process.env){
  const result=spawnSync(command,args,{stdio:'inherit',env})
  if(result.error)throw result.error
  if(result.status!==0)throw Error(command+' failed')
}

const renderer=fileURLToPath(new URL('./render.mjs',import.meta.url))
run(process.execPath,[renderer,'--film',resolve(source)],{...process.env,HOOK_OUTPUT:mp4})
const filters='fps=6,scale=216:-1,split[a][b];[a]palettegen=max_colors=72[p];[b][p]paletteuse=dither=bayer'
run('ffmpeg',['-v','error','-y','-i',mp4,'-t','10','-vf',filters,'-loop','0',gif])
console.log(mp4)
console.log(gif)
