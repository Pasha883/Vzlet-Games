export const topics={
  guide:'Алгоритмы',brief:'Инструктажи',forms:'Заявления',rules:'Система замечаний',
  awards:'Знаки отличия',psy:'Психологическая служба',wifi:'Wi-Fi',map:'Маршруты',checks:'Чек-листы'
}

// Keep the original file IDs and download URLs when opening pre-directory folders.
export function memoTopic(entries,entry){
  if(Object.hasOwn(topics,entry.topic))return entry.topic
  const hints={rules:/замечани|нарушени/i,brief:/инструктаж/i,forms:/заявлени/i,awards:/отличи|наград/i,
    psy:/психолог/i,wifi:/wi-?fi|вайфай/i,map:/маршрут|добираться|как пройти/i,checks:/чек.лист/i}
  for(let f=entry.kind==='folder'?entry:entries.find(q=>q.id===entry.parent);f;f=entries.find(q=>q.id===f.parent)){
    for(const [key,re] of Object.entries(hints))if(re.test(f.title))return key
  }
  return 'guide'
}
