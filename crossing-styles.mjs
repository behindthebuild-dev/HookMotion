export const crossingStyles={
  ember:{
    title:'EMBER WESTERN',sky:['#edddbd','#ffc484','#c65a36'],
    ridges:['#efac73','#c57352','#8d4841','#4d3336'],ink:'#191b20',
    accent:'#c23820',ground:'#191b20',particles:'#ffe6bd99'
  },
  blueprint:{
    title:'BLUEPRINT',sky:['#07182c','#123b58','#0a253d'],
    ridges:['#123955','#11324e','#102d46','#0c2032'],ink:'#d7f5ff',
    accent:'#80e4ec',ground:'#17344b',particles:'#a4e7ff70',
    outline:'#99e8ff99',grid:'#78c8ef32'
  },
  newsprint:{
    title:'INK & NEWSPRINT',sky:['#faf6ea','#f1ebdd','#c5c2b8'],
    ridges:['#e0dacc','#b7b2ab','#929090','#60605e'],ink:'#212020',
    accent:'#303031',ground:'#252426',particles:'#57555655',
    dots:'#29272850',outline:'#3b393866'
  },
  afterimage:{
    title:'AFTERIMAGE',sky:['#111027','#352043','#130923'],
    ridges:['#4c285b','#3b2054','#261342','#170d30'],ink:'#ffe6fb',
    accent:'#ff73c1',ground:'#150c26',particles:'#5ee7df90',
    outline:'#e484dd99',scanlines:'#a879e931'
  }
}

export function styleFor(id){
  if(!Object.hasOwn(crossingStyles,id)){
    throw Error('Unknown Crossing style. Choose '+Object.keys(crossingStyles).join(', '))
  }
  return crossingStyles[id]
}

export function skyTexture(c,look,t){
  c.save()
  if(look.grid){
    c.strokeStyle=look.grid
    c.lineWidth=2
    c.beginPath()
    for(let x=40;x<1080;x+=80){c.moveTo(x,438);c.lineTo(x,1470)}
    for(let y=438;y<1470;y+=80){c.moveTo(40,y);c.lineTo(1040,y)}
    c.stroke()
  }
  if(look.dots){
    c.fillStyle=look.dots
    c.beginPath()
    for(let y=465;y<1100;y+=24){
      for(let x=32;x<1080;x+=24){
        const r=1.5+2*(1+Math.sin(x*.013+y*.017+t*.35))
        c.moveTo(x+r,y)
        c.arc(x,y,r,0,Math.PI*2)
      }
    }
    c.fill()
  }
  c.restore()
}
