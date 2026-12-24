import test from 'node:test'
import assert from 'node:assert/strict'
import {create,move,publicResults,view} from '../engine.mjs'
import {heroes,sprite} from '../public/avatars.js'
import {maxTeams} from '../rewards.mjs'

const join=(r,name,avatar)=>move(r,'',{action:'join',name,avatar})
const change=(r,key,avatar)=>move(r,key,{action:'myAvatar',avatar})
const host=(r,action,params={})=>move(r,r.host,{turn:r.turn,action,...params})

test('Один герой доступен одной команде, выбор виден на всех устройствах',()=>{
  const r=create('123456','board')
  const a=join(r,'Первая',7)
  assert.throws(()=>join(r,'Соперник',7),/уже выбрали/)
  const b=join(r,'Вторая',0)
  assert.throws(()=>change(r,b,7),/уже выбрали/)
  assert.throws(()=>change(r,'',8))
  change(r,a,17)
  change(r,b,7)
  const saved=JSON.parse(JSON.stringify(r))
  for(const key of [r.host,a,b,'']){
    const teams=view(saved,key).teams
    assert.deepEqual(teams.map(t=>t.avatar),[17,7])
    assert.equal(sprite(teams[1]),sprite({avatar:7}))
    assert.equal(teams[0].key,undefined)
  }
  host(r,'start',{seconds:15})
  assert.throws(()=>change(r,b,5))
})
test('Нельзя передать произвольное значение или изменить героя чужой команды',()=>{
  const r=create('123456','minute')
  for(const id of [null,-1,heroes.length,1.1,'0','<svg>',[],{},false])assert.throws(()=>join(r,'Луна',id))
  assert.equal(r.teams.length,0)
  const a=join(r,'А',8)
  join(r,'Б',9)
  move(r,a,{action:'myAvatar',id:1,avatar:2})
  assert.deepEqual(view(r,'').teams.map(t=>t.avatar),[2,9])
  assert.throws(()=>change(r,a,undefined))
})
test('Всем командам хватает героев, в том числе при ручном добавлении и удалении',()=>{
  const r=create('123456','word')
  join(r,'Тигр',0)
  const b=join(r,'Кот',27)
  for(let i=2;i<maxTeams;i++)host(r,'add',{name:'Команда '+i})
  const all=r.teams.map(t=>t.avatar)
  assert.equal(new Set(all).size,maxTeams)
  assert.equal(new Set(heroes).size,heroes.length)
  assert.equal(new Set(r.teams.map(sprite)).size,maxTeams)
  host(r,'remove',{id:0})
  assert.equal(view(r,b).me,0)
  assert.deepEqual(r.teams.map(t=>t.avatar),all.slice(1))
  join(r,'Панда')
  assert.equal(r.teams.at(-1).avatar,0)
})
test('В старых комнатах сохраняются прежние образы, в истории остаётся выбор каждой игры',()=>{
  const r=create('123456','music')
  join(r,'А')
  const b=join(r,'Б')
  for(const t of r.teams)delete t.avatar
  assert.deepEqual(view(r,b).teams.map(t=>t.avatar),[0,1])
  host(r,'remove',{id:0})
  assert.equal(view(r,b).teams[0].avatar,1)
  change(r,b,22)
  host(r,'start',{seconds:15})
  move(r,b,{action:'buzz',turn:r.turn})
  host(r,'right')
  host(r,'finish')
  host(r,'new',{kind:'word'})
  assert.equal(view(r,b).teams[0].avatar,22)
  change(r,b,3)
  assert.equal(publicResults(r).games[0].teams[0].avatar,22)
  assert.equal(view(r,r.host).reports[0].teams[0].avatar,22)
  assert.equal(view(r,b).teams[0].avatar,3)
})
