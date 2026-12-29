import {execFileSync} from 'node:child_process'
import {readFile,writeFile,mkdtemp,rm} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {resolve,join,dirname} from 'node:path'
import {tmpdir} from 'node:os'

const audio=fileURLToPath(new URL('./vendor/core/audio/',import.meta.url))
function run(script,args){
  return execFileSync(process.env.HOOK_PYTHON||'python',[join(audio,script),...args],{
    encoding:'utf8',timeout:120000,stdio:['ignore','pipe','inherit'],env:{...process.env,PYTHONUTF8:'1',PYTHONDONTWRITEBYTECODE:'1'}
  })
}

const effects=new Set(['whoosh','pop','click','ui_click','keystroke','typewriter','marker','highlighter','riser',
  'sub_drop','impact','stomp','chime','radar_ping','paper_flip','paper','data_tick','glitch','shutter'])
const effectAliases={sub_hit:'impact',type_tick:'keystroke',ping:'radar_ping',stamp:'impact'}
export async function soundtrack({seconds,events=[],speech,voice},dir){
  if(Array.isArray(events))events=events.map(e=>e&&({...e,sfx:Object.hasOwn(effectAliases,e.sfx)?effectAliases[e.sfx]:e.sfx}))
  if(!Number.isFinite(seconds)||seconds<=0||seconds>3600)throw Error('Supply duration in seconds (0–3600)')
  if(!Array.isArray(events)||events.some(e=>!e||!Number.isFinite(e.t)||e.t<0||e.t>=seconds||
    !effects.has(e.sfx)||!Number.isFinite(e.gain??1)||!Number.isFinite(e.pan??0)||Math.abs(e.pan??0)>1))throw Error('Invalid timed sound effect')
  if(!speech&&!voice&&!events.length)throw Error('Supply voice, speech or sound effects')
  if(speech&&voice)throw Error('Choose recorded voice or generated narration')
  let narration=voice?resolve(dirname(dir),voice):null
  let captions
  if(speech){
    if(!speech.text&&!speech.lines?.length)throw Error('Narration requires text or timed lines')
    const json=join(dir,'speech.json')
    narration=join(dir,'voice.wav')
    const opts=['--out-wav',narration,'--out-json',json]
    if(speech.lines){
      const lines=join(dir,'lines.json')
      await writeFile(lines,JSON.stringify(speech.lines))
      opts.push('--lines-file',lines,'--film-duration',String(seconds))
    }else opts.push('--text',speech.text)
    if(speech.offline)opts.push('--offline')
    if(speech.voice)opts.push('--voice',speech.voice)
    if(speech.lang)opts.push('--lang',speech.lang)
    if(speech.rate)opts.push('--rate',speech.rate)
    run('tts_align.py',opts)
    const meta=JSON.parse(await readFile(json,'utf8'))
    if(!meta.voice||speech.requireNeural&&meta.engine!=='edge-tts')throw Error('Voice unavailable. Provide a recording or install and enable edge-tts.')
    if(meta.duration>seconds+.01)throw Error('Narration exceeds the timeline')
    captions=meta.cues
  }
  const wav=join(dir,'master.wav')
  const list=join(dir,'events.json')
  await writeFile(list,JSON.stringify(events))
  const options=['--duration',String(seconds),'--events-json',list,'--out',wav]
  if(narration)options.push('--voice',narration,'--voice-offset','0')
  const result=JSON.parse(run('mix_master.py',options))
  if(narration&&!result.hasVoice||result.sfxCount!==events.length)throw Error('Incomplete soundtrack')
  return {wav,captions}
}

export async function withSound(data,base,fn){
  if(!data.sound)return fn(data)
  const scratch=await mkdtemp(join(tmpdir(),'hookmotion-audio-'))
  try{
    const seconds=data.scenes.reduce((sum,s)=>sum+Math.round(s.seconds*30),0)/30
    const sound={...data.sound,seconds}
    if(sound.voice)sound.voice=resolve(base,sound.voice)
    const {wav,captions}=await soundtrack(sound,scratch)
    return await fn({...data,captions:data.captions??captions,audio:[...(data.audio??[]),{file:wav}]})
  }finally{
    await rm(scratch,{recursive:true,force:true})
  }
}
