import {createHash} from 'node:crypto'
import {report} from './engine.mjs'
import {games} from './public/games.js'
import {outingEnd} from './public/outing-types.js'

const ref=(source,code,index=0)=>createHash('sha256').update([source,code,index].join(':')).digest('hex').slice(0,24)
export function activities(db,user,roster=null,mine=false){
  const events=[]
  // Apply the owner filter before reading either summaries or individual rosters.
  const ownOnly=mine||!user.admin
  const rooms=db.prepare(`SELECT r.data, c.name organizer FROM rooms r
    LEFT JOIN curators c ON c.id=json_extract(r.data,'$.owner')
    WHERE (json_extract(r.data,'$.phase')='finished' OR json_array_length(r.data,'$.archives')>0)
    AND (?=0 OR c.id=?)`)
  for(const row of rooms.iterate(+ownOnly,user.id)){
    const r=JSON.parse(row.data),own=r.owner===user.id
    const reports=[...(r.archives||[])]
    if(r.phase==='finished')reports.push(report(r))
    for(const [index,g] of reports.entries()){
      const id=ref('game',r.code,index)
      if(roster!==null&&id!==roster)continue
      const sorted=g.teams.slice().sort((a,b)=>Number(!!a.left)-Number(!!b.left)||b.score-a.score)
      if(roster!==null){
        return sorted.map(t=>({name:t.name,members:t.members||[],perPerson:t.left?0:t.coins||0}))
      }
      const teams=sorted.map(t=>({
        name:t.name,score:t.score,right:t.right,wrong:t.wrong,
        place:t.left?null:t.place??1+sorted.findIndex(x=>x.score===t.score),
        people:t.members?.length||0,coins:t.left?0:(t.members?.length||0)*(t.coins||0)
      }))
      events.push({id,organizer:row.organizer||'Организатор не указан',title:g.title||games[g.kind].title,kind:g.kind,
        date:g.ended||g.created,teams,people:teams.reduce((n,t)=>n+t.people,0),coins:teams.reduce((n,t)=>n+t.coins,0),
        questions:g.rounds.length,solved:g.rounds.filter(x=>x.good?.length).length,names:true,
        ...(own?{code:r.code,gameNo:index}:{})})
    }
  }
  // Only owners get management links.
  const outings=db.prepare(`SELECT o.id,o.title,o.owner,o.theme,(SELECT id FROM outing_covers WHERE outing=o.id) cover,
    (SELECT poster FROM outing_films WHERE outing=o.id) film,o.starts date,o.duration,o.location,o.token IS NOT NULL open,
    c.name organizer,count(v.id) people,coalesce(sum(v.coins),0) coins FROM outings o
    JOIN curators c ON c.id=o.owner LEFT JOIN visits v ON v.outing=o.id
    WHERE (?=0 OR o.owner=?) GROUP BY o.id`)
  for(const row of outings.iterate(+ownOnly,user.id)){
    const {id:outing,owner,...event}=row,id=ref('outing',outing),own=owner===user.id
    if(roster!==null){
      if(roster!==id)continue
      return db.prepare("SELECT first||' '||last name,coins,arrived FROM visits WHERE outing=? ORDER BY arrived").all(outing)
    }
    const ended=outingEnd(event)<=Date.now()
    events.push({...event,id,kind:'outing',ended,open:ended?0:event.open,names:true,...(own?{outing}:{})})
  }
  if(roster!==null)throw Object.assign(Error('Мероприятие не найдено.'),{status:404})
  return {events:events.sort((a,b)=>b.date-a.date),updated:Date.now()}
}

