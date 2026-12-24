import { randomBytes,randomInt } from 'node:crypto'
import {boardRules,prepareBoard,terms} from './specials.mjs'
import {chances,games,roundDelta} from './public/games.js'
import {avatarOf,heroes,validAvatar} from './public/avatars.js'
import { packs } from './questions.mjs'
import {check,text} from './validate.mjs'
import {awards,members,maxTeams,rewards} from './rewards.mjs'
export {check} from './validate.mjs'

const secret = () => randomBytes(24).toString('hex')
const pickDuration=1550
const handoffDuration=2400
const modifierDuration=3400
const spinDuration=2450
const playing=r=>r.teams.filter(t=>!t.left)
const nextPicker=r=>playing(r).find(t=>t.id>r.picker)?.id??playing(r)[0]?.id??0
const canPick=(r,host,team)=>r.phase==='board'&&(host||!!team&&team.id===r.picker)
export function create(code,kind,owner=null,template=null) {
  check(Object.hasOwn(games,kind),'Такой игры нет')
  return {code,kind,host:secret(),owner,created:Date.now(),ended:null,teams:[],
    title:template?.title??games[kind].title,templateId:template?.id??null,rewards:rewards(template?.rewards),
    rules:kind==='board'?boardRules(template?.rules):null,
    questions:structuredClone(template?.questions??packs[kind]),
    seconds:template?.seconds??games[kind].seconds,phase:'lobby',log:[],adjustments:[],archives:[],turn:0,version:0,picker:0,current:null}
}
export function claim(r,owner){
  check(!r.owner&&owner)
  r.owner=owner
  r.title??=games[r.kind].title
  for(const g of [r,...r.archives]){
    g.rewards??=rewards()
    for(const t of g.teams)t.members??=[]
    if(g!==r)g.teams=awards(g.teams,g.rewards,g.rounds.length>0)
  }
}
export function expire(r,now=Date.now()) {
  const c=r.current,buzz=games[r.kind].type==='buzz'&&!c?.final
  if(!c)return false
  if(r.phase==='selecting'&&now>=c.until)open(r,c.i,now)
  else if(r.phase==='spinning'&&now>=c.until)reveal(r,playing(r).filter(t=>c.answers[t.id]===c.result).map(t=>t.id))
  else if(r.phase==='modifier'&&now>=c.until)openButtons(r)
  else if(r.phase==='handoff'&&now>=c.until)startAnswer(r,c.recipient,now)
  // A room saved before automatic handoffs may still be waiting for the recipient to buzz.
  else if(buzz&&r.phase==='active'&&c.recipient!=null)startAnswer(r,c.recipient,now)
  // An older saved room can still have a reading phase or a deadline before a buzz.
  else if(buzz&&(r.phase==='read'||(r.phase==='active'&&c.until)))openButtons(r)
  else if(r.phase==='buzz'&&now>=c.until)r.phase='timeout'
  else if(!buzz&&r.phase==='active'&&now>=c.until)r.phase='judge'
  else return false
  r.version++
  return true
}
function scores(r) {
  return r.teams.map(team=>{
    const {id,name}=team
    const yes=r.log.filter(x=>x.good.includes(id)), no=r.log.filter(x=>x.bad.includes(id))
    const score=r.log.reduce((total,x)=>total+roundDelta(r.kind,x,id,r.questions[x.i].points),0)
    const manual=(r.adjustments||[]).reduce((n,a)=>a.id===id?n+a.delta:n,0)
    return {id,name,avatar:avatarOf(team),score:score+manual,right:yes.length,wrong:no.length,
      ...(team.left?{left:true,played:team.played}:{})}
  })
}
// A room code only grants access to the scoreboard, never the curator's report.
export function publicResults(r){
  const gamesPlayed=r.archives.slice()
  if(r.phase==='finished')gamesPlayed.push({
    kind:r.kind,title:r.title,created:r.created,ended:r.ended,teams:scores(r),rounds:r.log
  })
  return {
    code:r.code,active:r.phase!=='finished',
    games:gamesPlayed.map((game,gameNo)=>{
      const sorted=playing(game).sort((a,b)=>b.score-a.score)
      return {
        gameNo,title:game.title||games[game.kind].title,kind:game.kind,
        date:game.ended||game.created,questions:game.rounds.length,
        teams:sorted.map(({id,avatar,name,score,right,wrong})=>({
          name,avatar:avatarOf({id,avatar}),score,right,wrong,place:1+sorted.findIndex(t=>t.score===score)
        }))
      }
    })
  }
}
export function report(r) {
  const settings=r.rewards||rewards()
  const teams=scores(r).map(t=>({...t,members:r.teams[t.id].members||[]}))
  return {kind:r.kind,title:r.title||games[r.kind].title,templateId:r.templateId,created:r.created,
    ended:r.ended,rewards:settings,adjustments:r.adjustments||[],teams:awards(teams,settings,r.log.length>0),rounds:r.log.map(x=>{
    const {q,topic,a,points,options,chance}=r.questions[x.i]
    const labels=chance?chances[chance]:options
    return {...x,q,topic,a:chance?labels[x.result]:a,points,stage:stageOf(r,x.i),answers:Object.fromEntries(Object.entries(x.answers).map(([k,v])=>[k,labels?labels[v]:v]))}
  })}
}
// Each stage is contiguous. A board can be played in any order inside its current stage.
const stageOf=(r,i)=>r.questions[i]?.stage??1
function open(r,i,now=Date.now()) {
  check(Number.isInteger(i) && r.questions[i] && !r.log.some(l=>l.i===i))
  const card=r.questions[i]
  r.turn++
  r.current={i,opened:r.turn,bad:[],answers:{},first:null,until:0}
  if(card.final){
    r.phase='bets'
    Object.assign(r.current,{final:true,bets:{},limits:scores(r).map(t=>Math.max(0,t.score))})
  }else if(card.chance)r.phase='chance'
  else if(card.effect==='cat')r.phase='pass'
  else if(card.effect){
    r.phase='modifier'
    r.current.until=now+modifierDuration
  }else r.phase=games[r.kind].type==='buzz'?'active':'read'
}
function openButtons(r){
  r.current.first=null
  r.current.until=0
  delete r.current.left
  r.phase='active'
  r.turn++
}
function startAnswer(r,who,now=Date.now()){
  r.current.first=who
  startTimer(r,terms(r.questions[r.current.i],r.seconds).seconds,now)
}
function startTimer(r,seconds,now=Date.now()) {
  r.phase=r.current.first===null?'active':'buzz'
  r.current.until=now+seconds*1000
  delete r.current.left
  r.turn++
}
function reveal(r,good) {
  const {i,bad,answers,final,bets,recipient}=r.current
  const card=r.questions[i]
  const wrong=final?playing(r).map(t=>t.id).filter(id=>!good.includes(id)&&(bets[id]>0||Object.hasOwn(answers,id))):
    games[r.kind].type==='buzz'&&!card.chance?bad:Object.keys(answers).map(Number).filter(id=>!good.includes(id))
  const entry={i,good,bad:wrong,answers,picker:r.picker}
  if(card.chance){
    entry.result=r.current.result
    r.current.bad=wrong
    r.current.until=0
  }
  if(r.kind==='board'){
    const {points,penalty}=terms(card,r.seconds)
    entry.changes=r.teams.map(({id})=>final?(good.includes(id)?1:-1)*bets[id]||0:
      good.includes(id)?points:wrong.includes(id)?-penalty||0:0)
    if(final)Object.assign(entry,{final:true,bets})
    if(card.effect)entry.effect=card.effect
    if(recipient!=null)entry.recipient=recipient
  }
  r.log.push(entry)
  r.picker=!card.chance&&good.length?good[0]:nextPicker(r)
  r.phase='reveal'
}
function chooseAvatar(r,avatar,self){
  const taken=new Set(r.teams.filter(t=>t!==self).map(avatarOf))
  // Manual teams and clients that joined before the picker was added get a free hero.
  if(avatar===undefined&&!self)avatar=heroes.findIndex((_,i)=>!taken.has(i))
  check(validAvatar(avatar),'Выберите персонажа из списка.')
  check(!taken.has(avatar),'Этого персонажа уже выбрали. Выберите другого.')
  return avatar
}
function add(r,name,manual,roster,avatar) {
  check(r.phase==='lobby','Вход закрыт. Игра уже началась.')
  check(r.teams.length<maxTeams,'Комната заполнена')
  const people=r.owner?members(roster,r.teams):[]
  if(!manual&&r.owner)check(people.length,'Укажите хотя бы одно имя или игровой псевдоним.')
  name=text(name,24)
  check(!r.teams.some(t=>t.name.toLowerCase()===name.toLowerCase()),'Такое название уже занято')
  const team={name,id:r.teams.length,key:secret(),manual,members:people,avatar:chooseAvatar(r,avatar)}
  r.teams.push(team)
  return team.key
}
// Keep IDs stable for submitted answers, round deltas and the archive until the next game.
function kick(r,id){
  const t=r.teams[id],c=r.current
  t.left=true
  t.played=r.log.length
  const active=playing(r)
  if(!active.length){r.phase='finished';r.current=null;return}
  if(r.picker===id)r.picker=nextPicker(r)
  if(active.length===1){
    for(const [i,q] of r.questions.entries()){
      if(q.effect==='cat'&&!r.log.some(l=>l.i===i)&&!(c?.i===i&&c.recipient!=null))delete q.effect
    }
  }
  if(!c||r.phase==='reveal'||r.phase==='selecting')return
  delete c.answers[id]
  if(c.bets)delete c.bets[id]
  if(c.previousGood)c.previousGood=c.previousGood.filter(i=>i!==id)
  c.bad=c.bad.filter(i=>i!==id)
  if(c.recipient===id||r.phase==='pass'&&active.length===1){
    delete c.recipient
    delete r.questions[c.i].effect
    openButtons(r)
  }else if(c.first===id)openButtons(r)
  if(games[r.kind].type==='buzz'&&!c.final&&c.first==null&&active.every(t=>c.bad.includes(t.id)))reveal(r,[])
}

export function move(r,key,body,template=null) {
  const host=key===r.host
  const team=playing(r).find(t=>t.key===key)
  const {action,id}=body, {phase,current:c}=r
  const type=c?.final?'text':games[r.kind].type
  const buzz=type==='buzz'
  const ids=playing(r).map(t=>t.id)
  if (action==='join')return add(r,body.name,false,body.members,body.avatar)
  if(action==='myAvatar'){
    check(team&&phase==='lobby','Персонажа можно сменить только до старта игры.')
    team.avatar=chooseAvatar(r,body.avatar,team)
    return
  }
  if(action==='myRoster'){
    check(team&&r.owner&&phase==='lobby')
    const roster=members(body.members,r.teams.filter(t=>t!==team))
    check(roster.length,'Укажите хотя бы одно имя.')
    team.members=roster
    return
  }
  if(action==='pick'){
    check(body.turn===r.turn&&canPick(r,host,team),'Сейчас вопрос выбирает другая команда или выбор уже сделан.')
    check(Number.isInteger(id)&&r.questions[id]&&!r.questions[id].final&&stageOf(r,id)===stageOf(r,r.log.length),'Выберите вопрос текущего тура.')
    check(!r.log.some(l=>l.i===id),'Этот вопрос уже сыгран.')
    // Reserve the cell immediately. The next turn opens the question to everyone.
    r.phase='selecting'
    r.current={i:id,until:Date.now()+pickDuration}
    r.turn++
    return
  }
  if(action==='pass'){
    check(phase==='pass'&&body.turn===r.turn&&(host||team?.id===r.picker),'Передаёт команда, выбравшая вопрос.')
    check(ids.includes(id)&&id!==r.picker,'Передайте вопрос другой команде.')
    c.recipient=id
    c.sender=r.picker
    c.until=Date.now()+handoffDuration
    r.phase='handoff'
    r.turn++
    return
  }
  if(action==='guess'){
    const who=host?id:team?.id
    check(phase==='chance'&&body.turn===r.turn&&ids.includes(who),'Приём вариантов закрыт.')
    check(!host||r.teams[who].manual||!Object.hasOwn(c.answers,who),'Команда уже выбрала вариант.')
    if(body.answer===null){
      delete c.answers[who]
      return
    }
    check(Number.isInteger(body.answer)&&chances[r.questions[c.i].chance][body.answer]!=null,'Выберите один из вариантов.')
    c.answers[who]=body.answer
    return
  }
  if(action==='bet'){
    const who=host?id:team?.id
    check(phase==='bets'&&body.turn===r.turn&&ids.includes(who),'Ставки закрыты.')
    check(!host||r.teams[who].manual||!Object.hasOwn(c.bets,who),'Команда уже сделала ставку.')
    check(Number.isInteger(body.amount)&&body.amount>=0&&body.amount<=c.limits[who],'Ставка должна быть целой и не превышать доступные баллы.')
    c.bets[who]=body.amount
    return
  }
  if (action==='buzz'||action==='answer') {
    const who=host?id:team?.id
    check(ids.includes(who),'Команда не найдена')
    check(phase==='active'&&body.turn===r.turn,'Приём уже закрыт')
    if(action==='buzz'){
      check(buzz&&!c.bad.includes(who))
      check(c.recipient==null,'Вопрос уже передан.')
      startAnswer(r,who)
    }else{
      check(!buzz&&Date.now()<c.until,'Приём уже закрыт')
      if(type==='choice') check(Number.isInteger(body.answer)&&body.answer>=0&&body.answer<4)
      c.answers[who]=type==='text'?text(body.answer,300):body.answer
    }
    return
  }
  check(host,'Только для ведущего')
  check(body.turn===r.turn)
  switch(action) {
    case 'adjust':{
      check(ids.includes(id)&&body.team===r.teams[id].name&&body.gameNo===r.archives.length,'Состав изменился. Откройте пульт заново.')
      check(body.revision===(r.adjustments?.length||0),'Счёт уже изменился. Проверьте сумму.')
      const delta=body.delta
      check(Number.isSafeInteger(delta)&&delta!==0&&Math.abs(delta)<=100000,'Укажите от 1 до 100 000 баллов.')
      const note=body.note?text(body.note,100,'причины'):''
      if(phase==='bets'){
        const limit=Math.max(0,scores(r)[id].score+delta)
        check((c.bets[id]||0)<=limit,'Команда уже поставила больше. Снизьте ставку или измените счёт после финала.')
        c.limits[id]=limit
      }
      r.adjustments??=[]
      r.adjustments.push({id,delta,note,at:Date.now()})
      break
    }
    case 'kick':
      check(!['lobby','finished'].includes(phase)&&ids.includes(id)&&body.team===r.teams[id].name&&body.gameNo===r.archives.length,'Команда уже вышла или игра завершилась.')
      kick(r,id)
      break
    case 'spin':
      check(phase==='chance'&&Object.keys(c.answers).length,'Дождитесь хотя бы одного ответа.')
      // Draw once, before the animation. All clients share this persisted result.
      c.result=randomInt(chances[r.questions[c.i].chance].length)
      c.until=Date.now()+spinDuration
      r.phase='spinning'
      r.turn++
      break
    case 'add':add(r,body.name,true,body.members);break
    case 'roster':{
      check(r.owner&&Number.isInteger(body.gameNo)&&body.gameNo>=0&&body.gameNo<=r.archives.length)
      const target=body.gameNo===r.archives.length?r:r.archives[body.gameNo]
      check(Number.isInteger(id)&&target.teams[id]&&target.teams[id].name===body.team,'Обновите состав команд.')
      target.teams[id].members=members(body.members,target.teams.filter(t=>t.id!==id))
      break
    }
    case 'rules':
      check(r.kind==='board'&&phase==='lobby')
      r.rules=boardRules(body.rules)
      break
    case 'rewards':
      check(phase==='lobby')
      r.rewards=rewards(body.rewards)
      break
    case 'remove':
      check(phase==='lobby'&&ids.includes(id))
      if(body.team!=null)check(body.team===r.teams[id].name)
      r.adjustments=(r.adjustments||[]).filter(a=>a.id!==id).map(a=>({...a,id:a.id>id?a.id-1:a.id}))
      r.teams.splice(id,1)
      r.teams.forEach((t,index)=>{t.avatar=avatarOf(t);t.id=index})
      break
    case 'edit': {
      check(phase==='lobby'&&Number.isInteger(id)&&r.questions[id])
      const item=r.questions[id]
      item.q=text(body.q,600)
      if(type==='choice'){
        check(Array.isArray(body.options)&&body.options.length===4&&[0,1,2,3].includes(body.correct))
        item.options=body.options.map(o=>text(o,100))
        item.correct=body.correct
        item.a=item.options[item.correct]
      }else if(!item.chance)item.a=text(body.a,500)
      break
    }
    case 'start':
      check(phase==='lobby'&&ids.length,'Добавьте хотя бы одну команду')
      check(Number.isInteger(body.seconds)&&body.seconds>=5&&body.seconds<=180,'Таймер от 5 до 180 секунд')
      r.seconds=body.seconds
      if(r.kind==='board'){prepareBoard(r);r.phase='board'}
      else open(r,0)
      break
    case 'toFinal':
      check(phase==='board'&&r.log.length&&r.questions.at(-1)?.final,'Сначала сыграйте хотя бы один вопрос на поле.')
      open(r,r.questions.length-1)
      break
    case 'lockBets':
      check(phase==='bets')
      for(const i of ids)c.bets[i]??=0
      r.phase='read'
      r.turn++
      break
    case 'launch':check(!buzz&&phase==='read');startTimer(r,c.final?60:r.seconds);break
    case 'pause':
      check(phase==='active'||phase==='buzz')
      if(c.until)c.left=Math.max(1,Math.ceil((c.until-Date.now())/1000))
      r.phase='pause'
      break
    case 'resume':
      check(phase==='pause')
      if(buzz&&c.first===null)openButtons(r)
      else startTimer(r,c.left)
      break
    case 'more':
      check(!c?.review)
      if(buzz)check(c?.first!=null&&['buzz','timeout','pause'].includes(phase))
      else check(['active','judge','pause'].includes(phase))
      if(phase==='active'||phase==='buzz')c.until+=10000
      else if(phase==='pause')c.left+=10
      else startTimer(r,10)
      break
    case 'stop':
      check(['active','pause','read'].includes(phase)&&c.first===null)
      r.phase='judge'
      break
    case 'reopen':check(buzz&&phase==='judge');openButtons(r);break
    case 'right':check(phase==='buzz'||phase==='timeout');reveal(r,[c.first]);break
    case 'wrong':
      check(phase==='buzz'||phase==='timeout')
      c.bad.push(c.first)
      c.first=null
      if(c.recipient!=null||ids.every(id=>c.bad.includes(id)))reveal(r,[])
      else openButtons(r)
      break
    case 'unbuzz':check((phase==='buzz'||phase==='timeout')&&c.recipient==null);openButtons(r);break
    case 'judge': {
      check(phase==='judge')
      let good=[]
      if(type==='text'){
        check(Array.isArray(body.good)&&body.good.every(i=>ids.includes(i)))
        good=[...new Set(body.good)]
      }
      if(type==='choice')good=ids.filter(i=>c.answers[i]===r.questions[c.i].correct)
      reveal(r,good)
      break
    }
    case 'cancel':
      check(r.kind==='board'&&!c?.final&&['pass','handoff','modifier','chance','read','judge','pause','active','buzz','timeout'].includes(phase))
      r.phase='board';r.current=null
      break
    case 'redo':{
      check(phase==='reveal'&&!r.questions[c.i].chance)
      const previous=r.log.pop()
      r.picker=ids.includes(previous.picker)?previous.picker:ids[0]
      if(ids.length===1&&r.questions[c.i].effect==='cat')delete r.questions[c.i].effect
      if(c.final){r.phase='judge';r.turn++;c.review=true;c.previousGood=previous.good}
      else open(r,c.i)
      break
    }
    case 'next':
      check(phase==='reveal')
      r.current=null
      if(c.final||r.log.length===r.questions.length)r.phase='finished'
      else if(r.kind==='board'&&!r.questions[r.log.length].final)r.phase='board'
      else open(r,r.log.length)
      break
    case 'finish':
      check(phase!=='finished'&&phase!=='spinning')
      r.phase='finished';r.current=null
      break
    case 'new':
      check(phase==='finished')
      Object.assign(r,create(r.code,body.kind,r.owner,template),{teams:playing(r).map((t,id)=>({...t,id})),host:r.host,turn:r.turn+1,version:r.version,
        archives:[...r.archives,report(r)]})
      break
    default:check(false,'Неизвестная команда')
  }
  if(r.phase==='finished'&&phase!=='finished')r.ended=Date.now()
}
// Called only after a successful move or the selection timer. Never persist or replay cues.
export function hallCue(r,action) {
  if(action==='spin')return 'pick'
  if(action==='open'&&r.phase==='reveal'&&r.questions[r.current.i].chance)return r.log.at(-1).good.length?'right':'wrong'
  if(['pick','buzz','right','wrong'].includes(action))return action
  if(action==='judge'){
    const {good,answers}=r.log.at(-1)
    if(good.length)return 'right'
    // A previous rejected buzz was already announced, even if nobody stole the question.
    if(Object.keys(answers).length)return 'wrong'
  }
  if((action==='open'||action==='redo')&&['pass','modifier'].includes(r.phase))
    return r.questions[r.current.i].effect
}
export function view(r,key) {
  const host=key===r.host,member=r.teams.find(t=>t.key===key),team=member?.left?null:member
  const {code,created,phase,turn,kind,version,seconds,picker,current:c}=r
  const state={code,created,phase,turn,kind,version,seconds,picker,now:Date.now(),host,me:team?.id,
    title:r.title||games[kind].title,managed:Boolean(r.owner),rewards:r.rewards||rewards(),
    teams:scores(r),count:r.questions.length,done:r.log.map(t=>t.i),gameNo:r.archives.length}
  if(member?.left)state.removed=true
  if(host)state.adjustments=r.adjustments||[]
  if(r.owner)for(const t of state.teams)if(host||t.id===team?.id)t.members=r.teams[t.id].members||[]
  if(r.owner&&team&&phase==='finished'){
    const {base,bonus,coins}=awards(state.teams,state.rewards,r.log.length>0)[team.id]
    state.award={base,bonus,coins}
  }
  state.stages=stageOf(r,r.questions.length-1)
  state.stage=stageOf(r,c?.i??Math.min(r.log.length,r.questions.length-1))
  if(phase==='reveal'&&!c.final&&r.log.length<r.questions.length&&stageOf(r,r.log.length)!==state.stage)state.nextStage=state.stage+1
  if(kind==='board'){
    state.canPick=canPick(r,host,team)
    const {cats,modifiers,finale,card}=r.rules||boardRules()
    state.rules={cats,modifiers,finale}
    if(host&&phase==='lobby'&&card)state.rules.card=card
    // Keep identically named chance rows separate without revealing the game before selection.
    const rows=new Map()
    state.field=r.questions.flatMap(({topic,points,final,chance},id)=>{
      if(final||stageOf(r,id)!==state.stage)return []
      const key=(chance||'')+':'+topic
      if(!rows.has(key))rows.set(key,rows.size)
      return [{id,topic,points,row:rows.get(key)}]
    })
    if(c?.final)state.count=r.log.length+(phase==='reveal'?0:1)
    if(phase==='reveal'&&!c.final&&r.questions[r.log.length]?.final)state.nextFinal=true
  }
  if(host&&phase==='lobby')state.editor=r.questions
  if(host&&(phase==='finished'||r.archives.length))state.reports=phase==='finished'?[...r.archives,report(r)]:r.archives
  if(phase==='selecting'){
    const {topic,points}=r.questions[c.i]
    state.selection={id:c.i,topic,points,until:c.until,duration:pickDuration}
    return state
  }
  if(c){
    const {i,first,until,bad,answers,left}=c
    const card=r.questions[i]
    const {q,a,topic,points,audio,options,effect}=card
    state.current={i,opened:c.opened,topic,points,first,until,left,bad,received:Object.keys(answers).length}
    if(kind==='board'&&!c.final)Object.assign(state.current,terms(card,seconds))
    if(effect)Object.assign(state.current,{effect,recipient:c.recipient})
    if(phase==='pass')return state
    if(phase==='modifier'){
      state.modifier={until,duration:modifierDuration}
      state.current.until=0
      return state
    }
    if(phase==='handoff'){
      state.handoff={from:c.sender??picker,to:c.recipient,until,duration:handoffDuration}
      state.current.until=0
      return state
    }
    if(c.final){
      state.current.final=true
      state.current.review=c.review
      if(host&&phase==='judge'&&c.review)state.current.previousGood=c.previousGood
      if(team)state.current.myBet=c.bets[team.id]
      if(phase==='bets'){
        state.current.placed=Object.keys(c.bets).map(Number)
        if(host)state.current.manual=playing(r).filter(t=>t.manual).map(t=>t.id)
        return state
      }
    }
    Object.assign(state.current,{q,options,myAnswer:team?answers[team.id]:undefined})
    if(card.chance){
      state.current.chance=card.chance
      state.current.options=chances[card.chance]
      state.current.placed=Object.keys(answers).map(Number)
      if(host)state.current.manual=playing(r).filter(t=>t.manual).map(t=>t.id)
      if(phase==='spinning')state.spin={until,duration:spinDuration}
    }
    if(card.picture){
      const {open,...masked}=card.picture
      state.current.picture=phase==='reveal'?{...masked,open}:masked
    }
    if(audio?.recording)state.current.recording=true
    if(phase==='reveal')state.current.a=card.chance?chances[card.chance][c.result]:a
    else if(host&&!card.chance)state.current.a=a
    if(host){
      state.current.audio=audio
      state.current.submitted=Object.keys(answers).map(Number)
      if(phase==='judge'||phase==='reveal')state.current.answers=answers
    }
    if(phase==='reveal'){
      const {good,bets,changes}=r.log.at(-1)
      Object.assign(state.current,{good,bets,changes})
    }
  }
  return state
}
