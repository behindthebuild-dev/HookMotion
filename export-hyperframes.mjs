import {copyFile,mkdir,readFile,writeFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {dirname,join,extname,resolve} from 'node:path'
import {spawnSync} from 'node:child_process'
import {parseArgs} from 'node:util'

const {values,positionals}=parseArgs({
  allowPositionals:true,
  options:{lottie:{type:'boolean'},'lottie-json':{type:'string'},'overlay-at':{type:'string'}}
})
const [clip='crossing.mp4',destination='hyperframes',...extra]=positionals
const lottieMode=values.lottie||values['lottie-json']!==undefined
const overlayAt=Number(values['overlay-at']??0)
if(extra.length||extname(clip).toLowerCase()!=='.mp4'||!Number.isFinite(overlayAt)||overlayAt<0||
   (values['overlay-at']!==undefined&&!lottieMode)){
  throw Error('Usage: node export-hyperframes.mjs [clip.mp4] [directory] [--lottie | --lottie-json file] [--overlay-at seconds]')
}
let artwork
if(values['lottie-json']!==undefined){
  artwork=JSON.parse(await readFile(resolve(values['lottie-json']),'utf8'))
  if(!artwork||![artwork.fr,artwork.ip,artwork.op,artwork.w,artwork.h].every(Number.isFinite)||
     artwork.fr<=0||artwork.op-artwork.ip<1||artwork.w<=0||artwork.h<=0||
     !Array.isArray(artwork.layers)||artwork.layers.length===0||
     (artwork.assets!==undefined&&(!Array.isArray(artwork.assets)||artwork.assets.some(asset=>asset?.p)))||artwork.fonts){
    throw Error('Use a self-contained shape animation with valid frame bounds and dimensions')
  }
}
const artworkLiteral=artwork?JSON.stringify(artwork).replace(/</g,'\\u003c'):null
const require=createRequire(import.meta.url)
function run(command,argv){
  const result=spawnSync(command,argv,{encoding:'utf8'})
  if(result.error)throw result.error
  if(result.status!==0)throw Error(command+' failed: '+result.stderr.trim())
  return result.stdout
}

const info=JSON.parse(run('ffprobe',['-v','error','-show_streams','-show_format','-of','json',clip]))
const video=info.streams.find(stream=>stream.codec_type==='video')
const duration=Number(video?.duration??info.format.duration)
if(!video||!Number.isFinite(duration)||duration<=0)throw Error('Expected an MP4 with a finite video duration')
if(overlayAt>=duration)throw Error('Overlay start must be before the end of the clip')
const sound=info.streams.some(stream=>stream.codec_type==='audio')
await mkdir(destination,{recursive:true})
const source=join(destination,'shot.mp4')
if(resolve(clip)!==resolve(source))await copyFile(clip,source)
if(sound){
  run('ffmpeg',['-y','-v','error','-i',source,'-map','0:a:0','-t',String(duration),'-c:a','aac',join(destination,'shot-audio.m4a')])
}
if(lottieMode){
  const lottie=join(dirname(require.resolve('lottie-web')),'lottie_light.js')
  // Keep the player local so only the composition timeline seeks the overlay.
  const player=await readFile(lottie,'utf8')
  const scopedPlayer='const hookmotionLottie=(()=>{const module={exports:{}};const exports=module.exports;\n'+player+'\nreturn module.exports;})();\n'
  await writeFile(join(destination,'lottie.js'),scopedPlayer)
  await copyFile(join(dirname(lottie),'../../LICENSE.md'),join(destination,'lottie-LICENSE.md'))
}

await writeFile(join(destination,'index.html'),`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>HookMotion | Composition</title>
${lottieMode?'<script src="lottie.js"></script>':''}
<style>
body {margin:0;background:#191b20}
#stage {position:relative;width:${video.width}px;height:${video.height}px;overflow:hidden}
video {width:100%;height:100%;object-fit:contain}
#stamp {position:absolute;inset:auto 12% 14% auto;width:11.5%;aspect-ratio:1}
#stamp::before {content:"";position:absolute;inset:19%;border:6px solid #f7bd87;border-radius:16%;display:var(--outline,block)}
</style>
</head>
<body>
<div id="stage" data-composition-id="hookmotion" data-width="${video.width}" data-height="${video.height}" data-start="0" data-duration="${duration}">
  <video id="shot" src="shot.mp4" muted playsinline data-start="0" data-duration="${duration}" data-track-index="0"></video>
  ${sound?'<audio id="soundtrack" src="shot-audio.m4a" data-start="0" data-duration="'+duration+'" data-track-index="1"></audio>':''}
  <div id="stamp" class="clip" data-start="0" data-duration="${duration}" data-track-index="2" aria-hidden="true"${lottieMode?' style="--outline:none"':''}></div>
</div>
<script>
${lottieMode?`const linear = value => ({a:0,k:value});
const transform = {ty:'tr',p:linear([0,0]),a:linear([0,0]),s:linear([100,100]),r:linear(0),o:linear(100)};
const rotation = {a:1,k:[
  {t:0,s:[0],e:[360],i:{x:[.5],y:[.5]},o:{x:[.5],y:[.5]}},
  {t:120,s:[360]}
]};
const stamp=document.querySelector('#stamp');
const builtIn={v:'5.13.0',fr:30,ip:0,op:120,w:124,h:124,layers:[{
    ty:4,ind:1,ip:0,op:120,st:0,sr:1,ks:{...transform,p:linear([62,62,0]),r:rotation},
    shapes:[{ty:'gr',it:[
      {ty:'rc',p:linear([0,0]),s:linear([68,68]),r:linear(12)},
      {ty:'st',c:linear([.97,.74,.53,1]),o:linear(100),w:linear(8),lc:2,lj:2},
      transform
    ]}]
  }]};
const animation=${artworkLiteral??'builtIn'};
const surface=document.createElement('div');
surface.style.width='100%';
surface.style.height='100%';
stamp.append(surface);
const logo=hookmotionLottie.loadAnimation({container:surface,renderer:'svg',autoplay:false,loop:false,animationData:animation});
`:''}
window.__timelines = window.__timelines || {};
${lottieMode?`let elapsed=0;
const length=Math.floor(animation.op-animation.ip);
function drawOverlay(){
  surface.style.visibility=elapsed<0?'hidden':'visible';
  logo.goToAndStop(Math.floor(Math.max(0,elapsed)*animation.fr)%length,true);
}
logo.addEventListener('DOMLoaded',drawOverlay);
window.__timelines.hookmotion={
  duration:()=>${duration},
  totalDuration:()=>${duration},
  pause(){return this;},
  seek(seconds){elapsed=seconds-${overlayAt};drawOverlay();return this;}
};
window.__timelines.hookmotion.seek(0);
`:`const stamp=document.querySelector('#stamp');
window.__timelines.hookmotion={
  duration:()=>${duration},
  totalDuration:()=>${duration},
  pause(){return this;},
  seek(seconds){stamp.style.transform='rotate('+(seconds*90)+'deg)';return this;}
};`}
</script>
</body>
</html>`)
