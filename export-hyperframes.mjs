import {copyFile,mkdir,readFile,writeFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {dirname,join} from 'node:path'

const clip=process.argv[2]||'crossing.mp4'
const destination=process.argv[3]||'hyperframes'
const require=createRequire(import.meta.url)
const lottie=join(dirname(require.resolve('lottie-web')),'lottie_light.js')
await readFile(clip)
await mkdir(destination,{recursive:true})
await copyFile(clip,join(destination,'shot.mp4'))
await copyFile(lottie,join(destination,'lottie.js'))
await copyFile(require.resolve('gsap/dist/gsap.js'),join(destination,'gsap.js'))
await copyFile(join(dirname(lottie),'../../LICENSE.md'),join(destination,'lottie-LICENSE.md'))
await writeFile(join(destination,'index.html'),`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>HookMotion | The Crossing</title>
<script src="lottie.js"></script><script src="gsap.js"></script>
<style>
body {margin:0;background:#191b20}
#stage {position:relative;width:1080px;height:1920px;overflow:hidden}
video {width:100%;height:100%;object-fit:contain}
#stamp {position:absolute;top:1520px;left:810px;width:124px;height:124px}
</style>
</head>
<body>
<div id="stage" data-composition-id="crossing" data-width="1080" data-height="1920" data-start="0" data-duration="8">
  <video id="shot" src="shot.mp4" muted playsinline data-start="0" data-duration="8" data-track-index="0"></video>
  <div id="stamp" aria-hidden="true"></div>
</div>
<script>
const linear = value => ({a:0,k:value});
const transform = {ty:'tr',p:linear([0,0]),a:linear([0,0]),s:linear([100,100]),r:linear(0),o:linear(100)};
const rotation = {a:1,k:[
  {t:0,s:[0],e:[360],i:{x:[.5],y:[.5]},o:{x:[.5],y:[.5]}},
  {t:120,s:[360]}
]};
const logo = lottie.loadAnimation({
  container:document.querySelector('#stamp'),renderer:'svg',autoplay:false,loop:false,
  animationData:{v:'5.13.0',fr:30,ip:0,op:120,w:124,h:124,layers:[{
    ty:4,ind:1,ip:0,op:120,st:0,sr:1,ks:{...transform,p:linear([62,62,0]),r:rotation},
    shapes:[{ty:'gr',it:[
      {ty:'rc',p:linear([0,0]),s:linear([68,68]),r:linear(12)},
      {ty:'st',c:linear([.97,.74,.53,1]),o:linear(100),w:linear(8),lc:2,lj:2},
      transform
    ]}]
  }]}
});
window.__timelines = window.__timelines || {};
const clock={frame:0};
const timeline=gsap.timeline({paused:true});
timeline.to(clock,{frame:240,duration:8,ease:'none',onUpdate:()=>{
  logo.goToAndStop(Math.floor(clock.frame)%120,true);
}});
window.__timelines.crossing=timeline;
logo.addEventListener('DOMLoaded',()=>logo.goToAndStop(0,true));
</script>
</body>
</html>`)
