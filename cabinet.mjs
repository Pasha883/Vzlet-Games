import {randomUUID} from 'node:crypto'
import {check,text} from './validate.mjs'
import {report} from './engine.mjs'
import {boardRules} from './specials.mjs'
import {rewards,attendees,alias} from './rewards.mjs'
import {chances,games,tours,tourOrder} from './public/games.js'
import {hybrids,refreshLuckNames} from './content/fun.mjs'
import {packs,bank} from './questions.mjs'
import {assets} from './content/assets.mjs'
import {attachment} from './content/media.mjs'

export function initCabinet(db){
  db.exec(`
    CREATE TABLE IF NOT EXISTS templates(
      id TEXT PRIMARY KEY, owner INTEGER NOT NULL REFERENCES curators(id),
      content TEXT NOT NULL, updated INTEGER NOT NULL);
    CREATE INDEX IF NOT EXISTS template_owner ON templates(owner);
    CREATE INDEX IF NOT EXISTS room_owner ON rooms(json_extract(data,'$.owner'));
  `)
}
export function normalizeTemplate(input){
  const {kind,title,seconds,questions}=input
  check(Object.hasOwn(games,kind),'Выберите формат игры.')
  check(Number.isInteger(seconds)&&seconds>=5&&seconds<=180,'Таймер от 5 до 180 секунд.')
  check(Array.isArray(questions)&&questions.length>=1&&questions.length<=100,'Добавьте от 1 до 100 вопросов.')
  let lastStage=0
  const cards=questions.map((raw,i)=>{
    const card={q:text(raw?.q,600,'вопроса №'+(i+1)),points:1,topic:text(raw.topic||'Вопрос №'+(i+1),64,'темы')}
    const stage=raw.stage??1
    check(Number.isInteger(stage)&&stage>=1&&stage>=lastStage&&stage<=lastStage+1,'Проверьте порядок туров.')
    lastStage=stage
    if(stage>1)card.stage=stage
    if(kind==='board'){
      check(Number.isInteger(raw.points)&&raw.points>=1&&raw.points<=10000,'Стоимость вопроса от 1 до 10 000.')
      card.points=raw.points
    }
    if(kind==='word'){
      check(Array.isArray(raw.options)&&raw.options.length===4&&[0,1,2,3].includes(raw.correct),'Выберите правильный ответ.')
      card.options=raw.options.map(x=>text(x,100,'варианта ответа'))
      check(new Set(card.options.map(alias)).size===4,'Варианты ответа не должны совпадать.')
      card.correct=raw.correct
      card.a=card.options[card.correct]
    }else card.a=text(raw.a,500,'ответа №'+(i+1))
    if(raw.chance!=null||raw.picture?.hybrid!=null){
      check(kind==='board'&&raw.media==null&&raw.track==null,'У этого вопроса уже есть формат.')
      if(raw.chance!=null){
        check(typeof raw.chance==='string'&&Object.hasOwn(chances,raw.chance)&&!raw.picture,'Нет такой игры на удачу.')
        card.chance=raw.chance
        card.a='Случайный результат · '+chances[card.chance].join(' / ')
      }else{
        const id=raw.picture.hybrid
        check(Number.isInteger(id)&&hybrids[id-1],'Нет такого рисунка в банке.')
        card.picture={hybrid:id}
      }
    }else if(raw.media!=null){
      check(kind==='board'&&typeof raw.media==='string'&&Object.hasOwn(assets,raw.media)&&raw.track==null,'Нет такого изображения или записи в банке.')
      Object.assign(card,attachment(raw.media))
    }else if(kind==='music'||(kind==='board'&&raw.track!=null)){
      check(Number.isInteger(raw.track)&&bank.music[raw.track],'Выберите мелодию.')
      card.track=raw.track
      card.audio=bank.music[raw.track].audio
    }
    return card
  })
  return {title:text(title,80,'названия игры'),kind,seconds,rewards:rewards(input.rewards),questions:cards,...(kind==='board'?{rules:boardRules(input.rules)}:{})}
}
export function builtin(kind,full=false,round=null){
  check(Object.hasOwn(games,kind),'Такой игры нет')
  let cards=(full?bank:packs)[kind],title=games[kind].title
  if(round!==null){
    check(tourOrder(kind).some(id=>String(id)===round),'Нет такого тура.')
    cards=bank[kind].filter(q=>q.round===Number(round))
    title+=' · '+tours[kind][Number(round)]
  }
  const questions=cards.map(item=>{
    if(kind==='music')return {...item,track:bank.music.indexOf(item)}
    if(item.audio?.notes)return {...item,track:bank.music.findIndex(q=>q.audio.notes===item.audio.notes)}
    return item
  })
  return {title,kind,seconds:games[kind].seconds,questions,rewards:rewards()}
}
// A public preview only needs labels and filter metadata, never question or answer text.
export function pool(kind){
  check(Object.hasOwn(games,kind),'Такой игры нет')
  return bank[kind].map(({topic,round,level})=>({
    topic:kind==='word'?tours.word[round].split(' · ').at(-1):topic,round,level
  }))
}
export function drawnGame(kind,plan){
  const game=builtin(kind,true)
  const valid=Array.isArray(plan)&&plan.length>0&&plan.length<=100
  check(valid,'Укажите туры игры.')
  const seen=new Set(),questions=[]
  for(const [index,ids] of plan.entries()){
    check(Array.isArray(ids)&&ids.length&&questions.length+ids.length<=100,'В игре может быть от 1 до 100 вопросов.')
    for(const id of ids){
      check(Number.isInteger(id)&&id>=0&&id<game.questions.length&&!seen.has(id),'Набор устарел или содержит повтор. Перемешайте ещё раз.')
      seen.add(id)
      questions.push({...game.questions[id],stage:index+1})
    }
  }
  return normalizeTemplate({...game,title:game.title+' · Случайная игра',questions})
}
export function getTemplate(db,owner,id){
  const row=db.prepare('SELECT content,updated FROM templates WHERE owner=? AND id=?').get(owner,text(id,40))
  check(row,'Игра не найдена в кабинете.')
  return {...refreshLuckNames(JSON.parse(row.content)),id,updated:row.updated}
}
export function saveTemplate(db,owner,input){
  const game=normalizeTemplate(input)
  const updated=Date.now(),content=JSON.stringify(game)
  if(input.id){
    const id=text(input.id,40)
    check(Number.isInteger(input.updated)&&db.prepare('UPDATE templates SET content=?,updated=? WHERE id=? AND owner=? AND updated=?').run(content,updated,id,owner,input.updated).changes,
      'Эта игра уже изменена в другой вкладке. Сохраните копию или загрузите её заново.')
    return {id,updated}
  }
  const id=randomUUID()
  db.prepare('INSERT INTO templates(id,owner,content,updated) VALUES(?,?,?,?)').run(id,owner,content,updated)
  return {id,updated}
}
// One shortcut per room, even if a curator played several games in it.
export function recentResults(db,owner){
  return db.prepare(`
    WITH completed AS (
      SELECT code, CASE WHEN json_extract(data,'$.phase')='finished' THEN data
                    ELSE json_extract(data,'$.archives[#-1]') END AS game
      FROM rooms WHERE json_extract(data,'$.owner')=?
    )
    SELECT code, json_extract(game,'$.title') title, json_extract(game,'$.kind') kind,
           coalesce(json_extract(game,'$.ended'),json_extract(game,'$.created')) date
    FROM completed WHERE game IS NOT NULL ORDER BY date DESC LIMIT 6`).all(owner)
}
export function dashboard(db,user){
  const templates=db.prepare(`SELECT id,updated,json_extract(content,'$.title') title,
    json_extract(content,'$.kind') kind,json_array_length(content,'$.questions') amount
    FROM templates WHERE owner=? ORDER BY updated DESC`).all(user.id).map(refreshLuckNames)
  const live=[],history=[]
  const rooms=db.prepare("SELECT data FROM rooms WHERE json_extract(data,'$.owner')=?")
  for(const row of rooms.iterate(user.id)){
    const r=JSON.parse(row.data)
    const reports=r.archives
    if(r.phase==='finished')reports.push(report(r))
    else live.push(refreshLuckNames({code:r.code,title:r.title,kind:r.kind,teams:r.teams.filter(t=>!t.left).length,created:r.created,phase:r.phase}))
    reports.forEach((g,gameNo)=>{
      const people=attendees(g)
      history.push({code:r.code,gameNo,kind:g.kind,title:g.title||games[g.kind].title,templateId:g.templateId,
        date:g.ended||g.created,teams:g.teams.length,questions:g.rounds.length,
        right:g.teams.reduce((total,t)=>total+t.right,0),coins:people.reduce((total,p)=>total+p.coins,0),people})
    })
  }
  return {user,templates,live:live.sort((a,b)=>b.created-a.created),history:history.sort((a,b)=>b.date-a.date)}
}
