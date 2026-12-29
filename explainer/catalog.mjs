import catalog from './catalog.json' with {type:'json'}
export function search(query=''){
 const terms=query.toLowerCase().trim().split(/\s+/)
 return catalog.filter(style=>{
  const fields=[style.id,style.station,style.titleEn,style.taglineEn,...style.bestForEn,...style.tech].join(' ').toLowerCase()
  return terms.every(term=>fields.includes(term))
 })
}

export function styleSpec(id){
 const match=catalog.find(style=>style.id===id)
 if(!match)throw Error('Unknown explainer style: '+id)
 return match
}
