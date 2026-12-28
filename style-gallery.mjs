import {spawnSync} from 'node:child_process'
import {mkdirSync,mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {crossingStyles} from './crossing-styles.mjs'

function run(executable,args,env=process.env){
  const result=spawnSync(executable,args,{stdio:'inherit',env})
  if(result.error)throw result.error
  if(result.status!==0)throw Error(executable+' failed')
}

const styles=Object.keys(crossingStyles).map(style=>[style,'--crossing','--style',style])
const entries=[...styles,['whiteboard','--whiteboard'],['orbit','--orbit','--character','iris'],['gravity','--gravity','--character','sol']]
const selection=process.argv.slice(2)
for(const name of selection){
  if(!entries.some(([id])=>id===name))throw Error('Unknown preview: '+name)
}
const scratch=mkdtempSync(join(tmpdir(),'hookmotion-styles-'))
mkdirSync('previews',{recursive:true})
try{
  for(const [name,...args] of entries){
    if(selection.length&&!selection.includes(name))continue
    const clip=join(scratch,name+'.mp4')
    run(process.execPath,['render.mjs',...args],{...process.env,HOOK_OUTPUT:clip})
    const filters='fps=7,scale=192:342,split[a][b];[a]palettegen=max_colors=64[p];[b][p]paletteuse=dither=bayer'
    run('ffmpeg',['-v','error','-y','-ss','1.9','-i',clip,'-t','3','-vf',filters,'-loop','0','previews/'+name+'.gif'])
  }
}finally{
  rmSync(scratch,{recursive:true,force:true})
}
