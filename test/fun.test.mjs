import test from 'node:test'
import assert from 'node:assert/strict'
import {bank} from '../questions.mjs'
import {builtin,normalizeTemplate,drawnGame,pool} from '../cabinet.mjs'
import {drawPlan} from '../public/generator.js'
import {refreshLuckNames} from '../content/fun.mjs'
import {create,move,view,expire,report,hallCue} from '../engine.mjs'
import {chances} from '../public/games.js'

test('На удачу — шесть отдельных строк с одинаковым заголовком в генераторе и на поле',()=>{
  const cards=pool('board').map((card,id)=>({...card,id})).filter(q=>q.topic==='На удачу')
  assert.equal(cards.length,18)
  for(let n=25;n<=30;n++){
    assert.equal(builtin('board',false,String(n)).title,'Битва умов · Тур '+n+' · На удачу')
    assert.equal(cards.filter(q=>q.round===n).length,3)
  }
  const {plan,available}=drawPlan(cards,{kind:'board',rounds:1,size:6,levels:[1,2,3]})
  assert.equal(available,6)
  const game=drawnGame('board',[plan[0].map(i=>cards[i].id)])
  const r=create('123456','board',null,game)
  const key=move(r,'',{action:'join',name:'А'})
  move(r,r.host,{action:'start',turn:r.turn,seconds:10})
  for(const viewer of ['',key,r.host]){
    const {field}=view(r,viewer)
    assert.ok(field.every(q=>q.topic==='На удачу'&&!('chance' in q)&&!('a' in q)))
    const rows=Object.values(Object.groupBy(field,q=>q.row))
    assert.equal(rows.length,6)
    for(const row of rows){
      assert.deepEqual(row.map(q=>q.points),[100,200,300])
      assert.equal(new Set(row.map(q=>game.questions[q.id].chance)).size,1)
    }
  }
})

test('Старые названия обновляются только для стандартных тем и незавершённых игр',()=>{
  const topic='Красное, белое или зеро'
  const game={kind:'board',title:'Битва умов · Тур 26 · '+topic,
    questions:[{topic,chance:'color'},{topic:'Своя тема',chance:'color'},{topic}]}
  assert.equal(refreshLuckNames({...structuredClone(game),phase:'finished'}).title,game.title)
  assert.equal(refreshLuckNames({...structuredClone(game),title:'Мой тур'}).title,'Мой тур')
  refreshLuckNames(game)
  assert.equal(game.title,'Битва умов · Тур 26 · На удачу')
  assert.deepEqual(game.questions.map(q=>q.topic),['На удачу','Своя тема',topic])
})

test('Все словосклейки имеют реальное пересечение, шесть полей сохраняются в редакторе и генераторе',()=>{
  const keys=new Set()
  for(let n=25;n<=30;n++){
    const game=normalizeTemplate(builtin('board',false,String(n)))
    const ids=bank.board.flatMap((card,i)=>card.round===n?[i]:[])
    assert.deepEqual(drawnGame('board',[ids]).questions,game.questions)
    assert.equal(game.questions.filter(q=>q.chance).length,3)
    const pictures=game.questions.filter(q=>q.picture)
    assert.equal(pictures.length,3)
    for(const {a,q,picture} of pictures){
      keys.add(picture.hybrid)
      const [word,x,y]=a.toLowerCase().match(/[а-яё]+/gu)
      const size=x.length+y.length-word.length
      assert.ok(size>=2&&size<x.length&&size<y.length)
      assert.equal(x.slice(-size),y.slice(0,size))
      assert.equal(x+y.slice(size),word)
      for(const token of [word,x,y])assert.ok(!q.toLowerCase().includes(token))
    }
  }
  assert.equal(keys.size,18)
  const game=builtin('board',false,'25')
  for(const changes of [{picture:{hybrid:19}},{chance:'coin'},{chance:'toString',picture:null},{track:1},{media:'p01'}]){
    assert.throws(()=>normalizeTemplate({...game,questions:[{...game.questions[0],...changes}]}))
  }
})
test('Игроки и зал видят гибрид без ключа, даже при перехвате',()=>{
  const r=create('123456','board',null,builtin('board',false,'25'))
  const a=move(r,'',{action:'join',name:'А'})
  move(r,'',{action:'join',name:'Б'})
  const act=(action,id)=>move(r,r.host,{action,id,turn:r.turn,seconds:10})
  act('start');act('pick',0);expire(r,r.current.until)
  for(const key of [a,'']){
    assert.deepEqual(view(r,key).current.picture,{hybrid:1})
    assert.ok(!JSON.stringify(view(r,key)).toLowerCase().includes('банан'))
  }
  act('buzz',0);act('wrong')
  assert.equal(view(r,a).current.a,undefined)
  act('buzz',1);act('right')
  assert.equal(view(r,'').current.a,'Бананас (банан + ананас)')
  act('redo')
  assert.equal(view(r,a).current.a,undefined)
})
for(const [type,options] of Object.entries(chances)){
  test('Один розыгрыш с тайным выбором, ручной командой и пропусками · '+type,()=>{
    const card=bank.board.find(x=>x.chance===type)
    let r=create('123456','board',null,{questions:[card],rules:{cats:3,modifiers:8,finale:false}})
    const act=(action,body={},key=r.host)=>move(r,key,{action,turn:r.turn,...body})
    const players=options.map((_,i)=>move(r,'',{action:'join',name:'Команда '+i}))
    const manual=players.length
    act('add',{name:'Вручную'})
    act('add',{name:'Пропускаем'})
    act('start',{seconds:15})
    assert.equal(r.questions[0].effect,undefined)
    act('pick',{id:0})
    expire(r,r.current.until)
    assert.throws(()=>act('spin'))
    assert.throws(()=>act('guess',{answer:options.length},players[0]))
    assert.throws(()=>act('guess',{answer:1,turn:r.turn-1},players[0]))
    assert.throws(()=>act('buzz',{id:0}))
    act('guess',{answer:1},players[0])
    act('guess',{answer:null},players[0])
    assert.equal(view(r,players[0]).current.received,0)
    assert.throws(()=>act('spin'))
    players.forEach((key,i)=>act('guess',{answer:i,id:manual},key))
    assert.throws(()=>act('guess',{answer:null,id:0}))
    assert.throws(()=>act('guess',{answer:1,id:0}))
    assert.equal(view(r,players[0]).current.myAnswer,0)
    act('guess',{answer:1,id:manual})
    act('guess',{answer:0,id:manual})
    assert.throws(()=>act('spin',{},players[0]))
    act('spin')
    assert.equal(hallCue(r,'spin'),'pick')
    const {until,result}=r.current
    for(const key of ['',r.host,...players]){
      const {spin,current}=view(r,key)
      assert.equal(spin.until,until)
      assert.equal(current.received,manual+1)
      for(const attr of ['result','a','answers','good'])assert.equal(current[attr],undefined)
    }
    for(const action of ['cancel','spin','finish','guess','redo','right','next'])assert.throws(()=>act(action,{answer:1,id:manual}))
    r=JSON.parse(JSON.stringify(r))
    assert.equal(expire(r,until-1),false)
    assert.equal(expire(r,until),true)
    assert.equal(expire(r,until+10),false)
    assert.equal(r.phase,'reveal')
    assert.equal(r.picker,1)
    assert.equal(view(r,'').current.a,options[result])
    assert.equal(hallCue(r,'open'),'right')
    assert.throws(()=>act('redo'))
    assert.equal(r.log.length,1)
    const {rounds:[entry],teams}=report(r)
    assert.deepEqual(entry.good,result===0?[0,manual]:[result])
    assert.equal(entry.a,options[result])
    assert.equal(entry.answers[0],options[0])
    assert.equal(teams[manual+1].wrong,0)
    for(const {id,score} of teams)assert.equal(score,entry.good.includes(id)?card.points:id===manual+1?0:-card.points)
    act('next')
    assert.equal(r.phase,'finished')
  })
}
