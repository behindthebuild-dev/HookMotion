import catalog from './catalog.json' with {type:'json'}
export function search(query=''){
 const terms=query.toLowerCase().trim().split(/\s+/)
 return catalog.filter(style=>{
  const fields=[
   style.id,style.station,style.stationTitleEn,style.stationTitleZh,
   style.titleEn,style.titleZh,style.taglineEn,style.taglineZh,
   style.benchmarkChannel?.name,style.benchmarkChannel?.handle,
   ...style.bestForEn,...(style.bestForZh??[]),...style.tech
  ].filter(Boolean).join(' ').toLowerCase()
  return terms.every(term=>fields.includes(term))
 })
}

export function styleSpec(id){
 const match=catalog.find(style=>style.id===id)
 if(!match)throw Error('Unknown explainer style: '+id)
 return match
}
