import test from 'node:test'
import assert from 'node:assert/strict'
import {create,move,view,expire} from '../engine.mjs'

import {builtin,drawnGame,pool,normalizeTemplate} from '../cabinet.mjs'
import {drawPlan} from '../public/generator.js'
import {tourOrder} from '../public/games.js'

function game(kind, count=2, template=null) {
  const room=create('123456',kind,null,template)
  const players=Array.from({length:count},(_,i)=>move(room,'',{action:'join',name:'Команда '+i}))
  function act(action,params={},key=room.host) {
    const result=move(room,key,{action,turn:room.turn,...params})
    if(action==='pick')expire(room,room.current.until)
    return result
  }
  act('start',{seconds:60})
  return {room,players,act}
}

const settings={kind:'board',rounds:3,size:4,levels:[1,2,3],source:''}
test('Случайные готовые туры сохраняют порядок вопросов и не повторяются',()=>{
  for(const kind of ['board','minute','word','music']){
    const cards=pool(kind)
    const {plan}=drawPlan(cards,{kind,whole:true,rounds:2})
    assert.equal(plan.length,2)
    assert.notEqual(cards[plan[0][0]].round,cards[plan[1][0]].round)
    for(const ids of plan){
      const round=cards[ids[0]].round
      assert.notEqual(round,0)
      assert.deepEqual(ids.map(i=>builtin(kind,true).questions[i]),builtin(kind,false,String(round)).questions)
    }
    assert.equal(drawnGame(kind,plan).questions.length,2*builtin(kind).questions.length)
  }
  assert.ok(drawPlan(pool('music'),{kind:'music',whole:true,rounds:tourOrder('music').length+1}).error)
  assert.ok(drawPlan(pool('board'),{kind:'board',whole:true,rounds:6}).error)
})
test('Поле собирается без повторов и оставляет выбранные цены в каждой теме',()=>{
  const cards=pool('board')
  assert.ok(cards.every(q=>Object.keys(q).sort().join()==='level,round,topic'))
  const {plan,total}=drawPlan(cards,{...settings,levels:[1,3]})
  assert.equal(total,24)
  assert.equal(plan.length,3)
  assert.equal(new Set(plan.flat().map(id=>cards[id].round+':'+cards[id].topic)).size,12)
  const game=drawnGame('board',plan)
  assert.deepEqual(normalizeTemplate(game),game)
  assert.deepEqual(game.questions.map(q=>q.points),Array.from({length:12},()=>[100,300]).flat())
  for(const [stage,ids] of plan.entries()){
    assert.equal(ids.length,8)
    assert.deepEqual(game.questions.filter(q=>(q.stage||1)===stage+1).map(q=>q.topic),ids.map(id=>cards[id].topic))
  }
  const roll=random=>drawPlan(cards,settings,random).plan
  assert.notDeepEqual(roll(()=>0),roll(()=>.75))
})
test('Отбор по сложности и источнику, проверка границ и повторов',()=>{
  const mix=changes=>drawPlan(pool('word'),{...settings,kind:'word',...changes})
  const {plan}=mix({source:'2',rounds:1,size:3,levels:[3]})
  const words=drawnGame('word',plan).questions
  assert.ok(words.every(q=>q.options[q.correct]===q.a))
  assert.ok(plan[0].every(id=>pool('word')[id].level===3&&pool('word')[id].round===2))
  assert.equal(mix({size:10,rounds:10}).total,100)
  assert.equal(mix({source:'0',size:6,rounds:1}).total,6)
  for(const options of [{size:0},{size:1.5},{rounds:0},{rounds:101},{rounds:11,size:10},{source:'2'},{levels:[]}]){
    assert.ok(mix(options).error)
  }
  for(const plan of [null,{},[],[[]],[[0],[0]],[[1.5]],[['0']],[[-1]],[[pool('music').length]],[0],[[0],[]]]){
    assert.throws(()=>drawnGame('music',plan),{status:400})
  }
  assert.throws(()=>drawnGame('word',[Array.from({length:101},(_,i)=>i)]),{status:400})
  const game=drawnGame('music',[[1],[15]])
  game.questions[1].stage=3
  assert.throws(()=>normalizeTemplate(game),{status:400})
})
test('Поле открывается по турам, переход можно отложить и переиграть вопрос',()=>{
  const pack=drawnGame('board',[[0,1],[9,10]])
  const {room,act}=game('board',2,pack)
  assert.deepEqual(view(room,'').field.map(q=>q.id),[0,1])
  assert.throws(()=>act('pick',{id:2}))
  const answer=()=>{act('buzz',{id:0});act('right')}
  act('pick',{id:1});answer();act('next')
  act('pick',{id:0});answer()
  assert.equal(view(room,'').nextStage,2)
  act('redo')
  assert.equal(view(room,'').stage,1)
  answer();act('next')
  assert.deepEqual(view(room,'').field.map(q=>q.id),[2,3])
  assert.equal(view(room,'').teams[0].score,300)
  assert.throws(()=>act('pick',{id:0}))
  act('pick',{id:2});act('cancel')
  assert.equal(view(room,'').stage,2)
  for(const id of [3,2]){act('pick',{id});answer();act('next')}
  assert.equal(room.phase,'finished')
  assert.equal(view(room,room.host).reports.length,1)
  assert.equal(view(room,'').teams[0].score,600)
  assert.deepEqual(view(room,room.host).reports[0].rounds.map(q=>q.stage),[1,1,2,2])
})
for(const kind of ['word','music','minute'])test('Два случайных тура с общим счётом — '+kind,()=>{
  const {plan}=drawPlan(pool(kind),{...settings,kind,rounds:2,size:4})
  assert.equal(new Set(plan.flat()).size,8)
  const {room,act,players}=game(kind,2,drawnGame(kind,plan))
  for(let i=0;i<8;i++){
    const state=view(room,players[0])
    assert.equal(state.stage,i<4?1:2)
    assert.equal(state.current.a,undefined)
    if(kind==='music'){
      const card=room.questions[i]
      assert.equal(card.track,plan.flat()[i])
      assert.ok(card.audio.notes?.length||card.audio.recording)
      act('buzz',{id:0});act('right')
    }else{
      act('launch');act('answer',{id:0,answer:kind==='word'?room.questions[i].correct:'ответ'})
      act('stop');act('judge',{good:[0]})
    }
    assert.equal(view(room,'').nextStage,i===3?2:undefined)
    act('next')
  }
  assert.equal(view(room,'').teams[0].score,8)
  assert.equal(view(room,room.host).reports.length,1)
})
test('Выбранная ячейка резервируется до раскрытия и не даёт нажать раньше других',()=>{
  const {room,players:[a,b]}=game('board')
  const choose=(key,id,turn=room.turn)=>move(room,key,{action:'pick',turn,id})
  const turn=room.turn
  assert.ok(view(room,a).canPick)
  assert.ok(view(room,room.host).canPick)
  for(const key of [b,'','unknown']){
    assert.equal(view(room,key).canPick,false)
    assert.throws(()=>choose(key,0))
  }
  for(const id of [-1,1.3,'0',150])assert.throws(()=>choose(a,id))
  const start=Date.now()
  choose(a,1)
  const selection=room.current
  assert.equal(room.phase,'selecting')
  assert.ok(selection.until>start)
  assert.throws(()=>choose(room.host,0,turn))
  assert.throws(()=>choose(room.host,0))
  assert.throws(()=>choose(a,0))
  for(const key of [a,b,'',room.host]){
    const state=view(room,key)
    assert.equal(state.canPick,false)
    assert.equal(state.current,undefined)
    assert.equal(state.selection.id,1)
    assert.equal(state.selection.points,room.questions[1].points)
    assert.equal(state.selection.topic,room.questions[1].topic)
    assert.ok(!JSON.stringify(state).includes(room.questions[1].q))
    assert.throws(()=>move(room,key,{action:'buzz',turn:room.turn,id:0}))
  }
  const saved=JSON.parse(JSON.stringify(room))
  assert.equal(expire(saved,selection.until-1),false)
  const old=saved.turn
  assert.equal(expire(saved,selection.until),true)
  assert.equal(expire(saved,selection.until+1),false)
  assert.equal(saved.phase,'active')
  assert.equal(view(saved,b).current.until,0)
  assert.throws(()=>move(saved,b,{action:'buzz',turn:old}))
  move(saved,b,{action:'buzz',turn:saved.turn})
  assert.equal(saved.current.first,1)
})
test('Выбор переходит к ответившим, после пропуска — по кругу, пульт остаётся доступен',()=>{
  const {room,players:[a,b],act}=game('board',2,drawnGame('board',[[0,1],[2,3]]))
  const turn=room.turn
  assert.throws(()=>act('pick',{id:2},a))
  act('pick',{id:0},a);act('buzz',{},b);act('right');act('next')
  assert.ok(view(room,b).canPick)
  assert.throws(()=>act('pick',{id:0},b))
  assert.throws(()=>act('pick',{id:1},a))
  assert.throws(()=>act('pick',{id:1,turn},b))
  act('pick',{id:1},b);act('stop');act('judge');act('next')
  assert.ok(view(room,a).canPick)
  assert.equal(view(room,a).stage,2)
  act('pick',{id:3});act('cancel')
  assert.ok(view(room,a).canPick)
  act('pick',{id:2},a)
  assert.equal(room.current.i,2)
})
test('Ведущий и капитаны видят разные данные. Перехват, штраф и отмена',()=>{
  const {room,players:[a,b],act}=game('board')
  assert.throws(()=>act('pick',{id:1},b))
  act('pick',{id:1},a)
  assert.ok(view(room,room.host).current.a)
  assert.equal(view(room,a).current.a,undefined)
  assert.equal(view(room,'').editor,undefined)
  assert.equal(room.phase,'active')
  assert.equal(room.current.until,0)
  assert.throws(()=>act('launch'))
  const turn=room.turn
  act('buzz',{},a)
  assert.throws(()=>act('buzz',{},b))
  act('wrong')
  assert.throws(()=>act('buzz',{},a))
  assert.throws(()=>act('buzz',{turn},b))
  act('buzz',{},b)
  act('right')
  assert.deepEqual(view(room,'').teams.map(t=>t.score),[-200,200])
  assert.equal(room.picker,1)
  act('redo')
  assert.deepEqual(view(room,'').teams.map(t=>t.score),[0,0])
  assert.equal(room.picker,0)
})
for(const kind of ['board','music']){
  test(kind+' — все четыре команды могут ответить, в том числе после двух ошибок',()=>{
    const {room,players,act}=game(kind,4)
    if(kind==='board')act('pick',{id:2})
    const price=room.questions[room.current.i].points
    const miss=kind==='board'?-price:0
    for(const id of [1,3,0]){
      act('buzz',{},players[id])
      act('wrong')
      assert.equal(room.phase,'active')
      assert.equal(room.log.length,0)
      const {current}=view(room,players[2])
      assert.equal(current.until,0)
      assert.equal(current.first,null)
      assert.equal(current.a,undefined)
      for(const used of current.bad){
        assert.throws(()=>act('buzz',{},players[used]))
        assert.throws(()=>act('buzz',{id:used}))
      }
    }
    act('buzz',{id:2});act('unbuzz')
    assert.deepEqual(room.current.bad,[1,3,0])
    act('buzz',{},players[2])
    act('right')
    assert.equal(room.phase,'reveal')
    assert.deepEqual(room.log[0].good,[2])
    assert.deepEqual(view(room,'').teams.map(t=>t.score),[miss,miss,price,miss])
    act('redo')
    for(const id of [2,0,1,3]){
      act('buzz',{id})
      act('wrong')
      assert.equal(room.phase,id===3?'reveal':'active')
    }
    assert.equal(room.log.length,1)
    assert.deepEqual(room.log[0].bad,[2,0,1,3])
    assert.deepEqual(room.log[0].good,[])
    assert.deepEqual(view(room,'').teams.map(t=>t.score),Array(4).fill(miss))
  })
  test(kind+' — ожидание без таймера, отсчёт после нажатия, перехват и решение ведущего',()=>{
    const {room,players:[a,b],act}=game(kind)
    if(kind==='board')act('pick',{id:0})
    assert.equal(room.phase,'active')
    assert.equal(room.current.until,0)
    assert.equal(expire(room),false)
    assert.throws(()=>act('more'))
    act('pause')
    assert.throws(()=>act('buzz',{},a))
    act('resume')
    assert.equal(room.current.until,0)
    act('stop')
    act('reopen')
    const firstTurn=room.turn
    const before=Date.now()
    act('buzz',{},a)
    const deadline=room.current.until
    assert.ok(deadline>=before+60000&&deadline<=Date.now()+60000)
    assert.equal(view(room,'').current.first,0)
    assert.equal(view(room,b).current.until,deadline)
    assert.throws(()=>act('buzz',{},b))
    act('more')
    assert.equal(room.current.until,deadline+10000)
    act('pause')
    assert.ok(room.current.left>60)
    assert.throws(()=>act('stop'))
    act('resume')
    assert.equal(room.phase,'buzz')
    act('unbuzz')
    assert.equal(room.current.first,null)
    assert.equal(room.current.until,0)
    assert.deepEqual(room.current.bad,[])
    assert.throws(()=>act('buzz',{turn:firstTurn},b))
    act('buzz',{id:0})
    room.current.until=Date.now()-1
    assert.ok(expire(room))
    assert.equal(room.phase,'timeout')
    assert.equal(expire(room),false)
    assert.equal(room.log.length,0)
    assert.throws(()=>act('buzz',{},b))
    act('more')
    assert.equal(room.phase,'buzz')
    assert.equal(room.current.first,0)
    act('wrong')
    assert.equal(room.phase,'active')
    assert.equal(room.current.until,0)
    assert.throws(()=>act('buzz',{},a))
    act('buzz',{},b)
    assert.equal(room.current.first,1)
    room.current.until=Date.now()-1
    assert.ok(expire(room))
    act('right')
    assert.equal(room.phase,'reveal')
    assert.deepEqual(room.log[0].good,[1])
    assert.deepEqual(room.log[0].bad,[0])
    act('redo')
    assert.equal(room.phase,'active')
    assert.equal(room.current.until,0)
    act('buzz',{},a)
    act('wrong')
    act('buzz',{},b)
    act('wrong')
    assert.equal(room.phase,'reveal')
    assert.deepEqual(room.log[0].bad,[0,1])
  })
}
test('Старый вопрос с запущенным до нажатия таймером остаётся открытым без отсчёта',()=>{
  const {room,act}=game('music')
  room.phase='read'
  assert.ok(expire(room))
  assert.equal(room.phase,'active')
  room.current.until=Date.now()-1
  assert.ok(expire(room))
  assert.equal(room.current.until,0)
  assert.equal(expire(room),false)
  act('buzz',{id:0})
  assert.equal(room.phase,'buzz')
})
test('Шесть команд сдают разные версии. Ответы соперников скрыты, просроченные отклоняются',()=>{
  const {room,players,act}=game('minute',6)
  act('launch')
  players.forEach((key,i)=>act('answer',{answer:'Версия '+i},key))
  act('answer',{answer:'Уточнение'},players[2])
  assert.equal(view(room,players[2]).current.myAnswer,'Уточнение')
  assert.equal(view(room,players[0]).current.answers,undefined)
  act('pause')
  assert.throws(()=>act('answer',{answer:'запоздалый'},players[0]))
  act('resume')
  room.current.until=Date.now()-1
  assert.throws(()=>act('answer',{answer:'после таймера'},players[1]))
  assert.ok(expire(room))
  assert.equal(view(room,room.host).current.answers[2],'Уточнение')
  act('judge',{good:[0,1,3]})
  act('finish')
  const r=view(room,room.host).reports[0]
  assert.deepEqual(r.teams.map(t=>t.score),[1,1,0,1,0,0])
  assert.equal(view(room,'').reports,undefined)
  act('new',{kind:'word'})
  assert.equal(room.teams[0].key,players[0])
  assert.equal(room.archives.length,1)
  assert.equal(view(room,players[0]).teams[0].score,0)
})
test('Квиз считает варианты автоматически и различает ошибки и пропуски',()=>{
  const {room,players,act}=game('word',3)
  act('launch')
  act('answer',{answer:0},players[0])
  act('answer',{answer:1},players[0])
  act('answer',{id:1,answer:0})
  act('stop')
  act('judge')
  act('finish')
  const r=view(room,room.host).reports[0]
  assert.deepEqual(r.rounds[0].good,[0])
  assert.deepEqual(r.rounds[0].bad,[1])
  assert.equal(r.rounds[0].answers[0],room.questions[0].a)
})
for(const kind of ['board','minute','word','music']) {
  for(const round of tourOrder(kind))test('Полная партия — '+kind+' / '+round,()=>{
    const {room,act,players}=game(kind,2,builtin(kind,false,String(round)))
    let misses=0
    for(let i=0;i<room.questions.length;i++){
      if(kind==='board')act('pick',{id:i})
      if(room.questions[i].chance){
        assert.equal(room.phase,'chance')
        act('guess',{answer:0},players[0])
        act('spin')
        expire(room,room.current.until)
        if(room.current.result!==0)misses++
      }else if(kind==='board'||kind==='music'){
        assert.equal(room.phase,'active')
        assert.equal(room.current.until,0)
        act('buzz',{id:0})
        act('right')
      }else{
        act('launch')
        act('answer',{id:0,answer:kind==='word'?room.questions[i].correct:'ответ'})
        act('stop')
        act('judge',{good:[0]})
      }
      act('next')
    }
    assert.equal(room.phase,'finished')
    assert.equal(view(room,room.host).reports[0].teams[0].right,room.questions.length-misses)
  })
}
