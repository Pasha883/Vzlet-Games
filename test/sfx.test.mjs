import test from 'node:test'
import assert from 'node:assert/strict'
import {create,move,expire,hallCue} from '../engine.mjs'
import {effects} from '../public/games.js'
import {playCue} from '../public/sfx.js'

function game(kind='board',rules){
  const r=create('123456',kind)
  function act(action,params={},key=r.host){
    move(r,key,{action,turn:r.turn,...params})
    return hallCue(r,action)
  }
  for(const name of ['А','Б'])act('add',{name})
  if(rules)act('rules',{rules})
  act('start',{seconds:15})
  function open(id){
    assert.equal(act('pick',{id}),'pick')
    assert.ok(expire(r,r.current.until))
    return hallCue(r,'open')
  }
  return {r,act,open}
}

test('Сигнал только у принятого нажатия, пауза и продление не повторяют его',()=>{
  for(const kind of ['board','music']){
    const {r,act,open}=game(kind)
    if(kind==='board')assert.equal(open(0),undefined)
    assert.equal(act('buzz',{id:0}),'buzz')
    assert.throws(()=>act('buzz',{id:1}))
    assert.equal(act('pause'),undefined)
    assert.equal(act('resume'),undefined)
    assert.ok(expire(r,r.current.until))
    assert.equal(act('more'),undefined)
    assert.equal(act('wrong'),'wrong')
    assert.equal(r.phase,'active')
    assert.equal(act('buzz',{id:1}),'buzz')
    assert.equal(act('right'),'right')
    assert.equal(act('next'),undefined)
  }
})

test('Нет повторного сигнала при закрытии вопроса после ошибки без перехвата',()=>{
  const {act}=game('music')
  act('buzz',{id:0})
  assert.equal(act('wrong'),'wrong')
  assert.equal(act('stop'),undefined)
  assert.equal(act('judge'),undefined)
  act('next')
  act('buzz',{id:1})
  assert.equal(act('wrong'),'wrong')
  act('buzz',{id:0})
  assert.equal(act('wrong'),'wrong')
})

test('У кота и всех модификаторов свой сигнал, скрытый до конца выбора',()=>{
  const {r,act,open}=game('board',{cats:1,modifiers:6,finale:false})
  for(const name of Object.keys(effects)){
    const id=r.questions.findIndex(q=>q.effect===name)
    assert.equal(open(id),name)
    if(name==='cat')assert.equal(act('pass',{id:1}),undefined)
    else{
      assert.equal(r.phase,'modifier')
      assert.ok(expire(r,r.current.until))
      assert.equal(hallCue(r,'open'),undefined)
      act('buzz',{id:1});act('right')
      assert.equal(act('redo'),name)
    }
    assert.equal(act('cancel'),undefined)
  }
})

test('Письменные ответы получают один общий сигнал, пропущенный вопрос звучать не должен',()=>{
  const {act}=game('minute')
  for(const [ids,good,cue] of [[[],[],undefined],[[0],[],'wrong'],[[0,1],[1],'right']]){
    act('launch')
    for(const id of ids)assert.equal(act('answer',{id,answer:'Текст'}),undefined)
    act('stop')
    assert.equal(act('judge',{good}),cue)
    act('next')
  }
})

test('Все 11 игровых сигналов различны, коротки и имеют плавный спад до нуля',()=>{
  const scores=new Set()
  const ctx={
    createOscillator(){
      const note={frequency:{
        setValueAtTime(hz){note.hz=hz},
        exponentialRampToValueAtTime(hz){note.slide=hz}
      },connect(env){note.env=env;return env},start(t){note.start=t},stop(t){
        assert.ok(t>note.start&&t<=.85)
        assert.equal(note.env.last,0)
        assert.ok(note.env.end<=t)
        events.push([note.type,note.hz,note.slide,note.start,t])
      }}
      return note
    },
    createGain(){
      const env={connect(){},gain:{
        setValueAtTime(value){assert.equal(value,0)},
        linearRampToValueAtTime(value,t){env.last=value;env.end=t},
        exponentialRampToValueAtTime(value){assert.ok(value>0)}
      }}
      return env
    }
  }
  let events=[]
  for(const cue of ['pick','buzz','right','wrong',...Object.keys(effects)]){
    events=[]
    playCue(ctx,null,cue,0)
    assert.ok(events.length)
    scores.add(JSON.stringify(events))
  }
  assert.equal(scores.size,11)
})
