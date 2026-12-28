import {spawnSync} from 'node:child_process'
import {writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {createCanvas,loadImage} from '@napi-rs/canvas'

const tileWidth=216
const tileHeight=384
const gap=24
const head=94
const labelHeight=54
const perPage=12

function frameAt(video,frame){
  const result=spawnSync('ffmpeg',['-v','error','-ss',String(frame/30),'-i',video,
    '-frames:v','1','-vf','scale=216:384','-c:v','png','-f','image2pipe','pipe:1'])
  if(result.error)throw result.error
  if(result.status!==0||!result.stdout.length){
    throw Error('Could not read preview frame '+frame+': '+result.stderr.toString().trim())
  }
  return loadImage(result.stdout)
}

export async function writeShotSheets(video,film,dir,name){
  const outputs=[]
  const pages=Math.ceil(film.shots.length/perPage)
  for(let page=0;page<pages;page++){
    const shots=film.shots.slice(page*perPage,(page+1)*perPage)
    const columns=Math.min(shots.length,4)
    const rows=Math.ceil(shots.length/columns)
    const sheet=createCanvas(gap+columns*(tileWidth+gap),head+rows*(tileHeight+labelHeight+gap))
    const c=sheet.getContext('2d')
    c.fillStyle='#111923'
    c.fillRect(0,0,sheet.width,sheet.height)
    c.fillStyle='#f6e8d4'
    c.font='bold 28px '+film.font
    c.fillText(film.title,gap,38,sheet.width-2*gap)
    c.fillStyle='#f2a96e'
    c.font='bold 14px Arial'
    c.fillText('SHOT REVIEW   /   '+(page+1)+' OF '+pages,gap,66)
    for(const [index,shot] of shots.entries()){
      const x=gap+(index%columns)*(tileWidth+gap)
      const y=head+Math.floor(index/columns)*(tileHeight+labelHeight+gap)
      const middle=shot.start+Math.floor((shot.end-shot.start-1)/2)
      c.drawImage(await frameAt(video,middle),x,y,tileWidth,tileHeight)
      c.fillStyle='#f6e8d4'
      c.font='bold 15px Arial'
      const range=(shot.start/30).toFixed(2)+'–'+(shot.end/30).toFixed(2)+' s'
      c.fillText('SHOT '+String(shot.index).padStart(2,'0')+'   /   '+range,x,y+tileHeight+29,tileWidth)
    }
    const path=join(dir,name+'-shots-'+String(page+1).padStart(2,'0')+'.png')
    await writeFile(path,sheet.toBuffer('image/png'))
    outputs.push(path)
  }
  return outputs
}
