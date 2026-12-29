// Capture the composited WebGL and caption layers in the same animation tick.
const composite=document.createElement('canvas')
window.hookFrame = (time,settings)=>{
  const stage=window.STAGE
  if(!window.READY||!stage)throw Error('Waiting for the scene')
  const seen=new Set()
  const original=stage.drawText
  stage.drawText=function(text,x,y,opts){
    const key=String(text)
    if(Object.hasOwn(settings.replace,key)){
      seen.add(key)
      text=settings.replace[key]
    }
    return original.call(this,text,x,y,opts)
  }
  try{
    const boxes=window.__EXPLAINER_READCHECK__(time)
    if(settings.captions.length)stage.drawCaptions(time,settings.captions)
    const canvas=composite
    if(canvas.width!==stage.W||canvas.height!==stage.H){
      canvas.width=stage.W
      canvas.height=stage.H
    }
    const c=canvas.getContext('2d')
    c.clearRect(0,0,stage.W,stage.H)
    c.fillStyle=stage.meta.bg
    c.fillRect(0,0,stage.W,stage.H)
    for(const layer of stage.glContainer.querySelectorAll('canvas'))c.drawImage(layer,0,0,stage.W,stage.H)
    c.drawImage(stage.canvas,0,0)
    return {canvas,boxes:{...boxes,texts:boxes.texts.concat(stage.frameTexts.slice(boxes.texts.length))},seen:[...seen]}
  }finally{
    stage.drawText=original
  }
}
