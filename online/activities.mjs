import {report} from './engine.mjs'
import {games} from './public/games.js'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'

// Only report fields leave the source. Never export room codes, answers or session data.
export function completed(db,source){
  const events=[]
  const rows=db.prepare(`SELECT r.data, c.name organizer FROM rooms r
    LEFT JOIN curators c ON c.id=json_extract(r.data,'$.owner')
    WHERE json_extract(r.data,'$.phase')='finished' OR json_array_length(r.data,'$.archives')>0`).all()
  for(const row of rows){
    const room=JSON.parse(row.data)
    const all=[...(room.archives||[])]
    if(room.phase==='finished')all.push(report(room))
    for(const [index,g] of all.entries()){
      const id=createHash('sha256').update([source,room.code,index,g.created].join(':')).digest('hex').slice(0,24)
      const sorted=[...g.teams].sort((a,b)=>b.score-a.score)
      const teams=sorted.map(({name,score,right,wrong,members,coins})=>({
        name,score,right,wrong,place:1+sorted.findIndex(t=>t.score===score),
        people:members?.length||0,coins:(members?.length||0)*(coins||0),
        members:members||[],perPerson:coins||0
      }))
      events.push({id,source,organizer:row.organizer||'Организатор не указан',title:g.title||games[g.kind].title,
        kind:g.kind,date:g.ended||g.created,teams,people:teams.reduce((n,t)=>n+t.people,0),
        questions:g.rounds.length,solved:g.rounds.filter(x=>x.good?.length).length,
        coins:teams.reduce((n,t)=>n+t.coins,0)})
    }
  }
  return events
}

export function activities(db,path,id=null){
  let feed={updated:null,events:[]}
  if(path){
    try{feed=JSON.parse(readFileSync(path,'utf8'))}
    catch(e){if(e.code!=='ENOENT')console.error('Не удалось открыть статистику .ru',e.code)}
  }
  const events=[...feed.events,...completed(db,'online')].sort((a,b)=>b.date-a.date)
  if(id!==null){
    const event=events.find(e=>e.id===id)
    if(!event)throw Object.assign(Error('Мероприятие не найдено.'),{status:404})
    return event.teams.map(({name,members,perPerson})=>({name,members,perPerson}))
  }
  return {events:events.map(e=>({...e,teams:e.teams.map(({members,perPerson,...stats})=>stats)})),updated:feed.updated}
}
