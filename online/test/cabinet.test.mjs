import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {randomUUID} from 'node:crypto'
import {schema,auth,invite,manageInvites,account} from '../auth.mjs'
import {tourOrder,tours} from '../public/games.js'
import {initCabinet,normalizeTemplate,builtin,getTemplate,saveTemplate,dashboard,recentResults} from '../cabinet.mjs'
import {create,move,claim,view,report,publicResults} from '../engine.mjs'
import {awards,rewards,attendees} from '../rewards.mjs'

function setup(t){
  const db=new DatabaseSync(':memory:')
  t.after(()=>db.close())
  schema(db)
  db.exec('CREATE TABLE rooms(code TEXT PRIMARY KEY, data TEXT NOT NULL)')
  initCabinet(db)
  return db
}
test('Доступ по одноразовому приглашению, выход и изоляция кабинетов',async t=>{
  const db=setup(t)
  const client=()=>{
    const req={headers:{}}
    const res={setHeader(name,value){
      assert.match(value,/HttpOnly; SameSite=Lax; Max-Age=\d+; Secure/)
      req.headers.cookie=value.split(';')[0]
    }}
    return {get:()=>account(db,req),run:(action,body)=>auth(db,req,res,action,body,true)}
  }
  const main=client(),other=client()
  const data={login:'host',name:'Куратор',password:randomUUID()}
  await assert.rejects(main.run('register',data))
  const admin=invite(db)
  await main.run('register',{...data,invite:admin.code})
  const owner=main.get()
  assert.equal(owner.admin,1)
  data.login='guest'
  await assert.rejects(other.run('register',{...data,invite:admin.code}))
  const revoked=manageInvites(db,owner,'issue')
  manageInvites(db,owner,'revoke',revoked.id)
  await assert.rejects(other.run('register',{...data,invite:revoked.code}))
  const expired=manageInvites(db,owner,'issue')
  db.prepare('UPDATE invitations SET expires=0 WHERE id=?').run(expired.id)
  await assert.rejects(other.run('register',{...data,invite:expired.code}))
  const code=manageInvites(db,owner,'issue').code
  await other.run('register',{...data,invite:code})
  assert.equal(other.get().admin,0)
  assert.throws(()=>manageInvites(db,other.get(),'issue'))
  assert.ok(manageInvites(db,owner)[0].used)
  const pack=builtin('board')
  const s=saveTemplate(db,owner.id,pack)
  const first=getTemplate(db,owner.id,s.id)
  const r=create('123456','board',owner.id,first)
  const updated=getTemplate(db,owner.id,s.id)
  updated.questions[0].q='Изменено'
  saveTemplate(db,owner.id,updated)
  assert.notEqual(r.questions[0].q,'Изменено')
  assert.throws(()=>getTemplate(db,other.get().id,s.id))
  assert.throws(()=>saveTemplate(db,other.get().id,updated))
  assert.throws(()=>saveTemplate(db,owner.id,{...first,updated:1}))
  db.prepare('INSERT INTO rooms VALUES(?,?)').run(r.code,JSON.stringify(r))
  assert.equal(dashboard(db,owner).live.length,1)
  assert.equal(dashboard(db,other.get()).live.length,0)
  assert.equal(dashboard(db,other.get()).templates.length,0)
  await other.run('logout',{})
  assert.equal(other.get(),undefined)
  await other.run('login',data)
  assert.equal(other.get().login,data.login)
})
test('Одинаковые места, участие без призов и незавершённая игра',()=>{
  const teams=[{score:3},{score:3},{score:2},{score:0}]
  const result=awards(teams,rewards(),true)
  assert.deepEqual(result.map(t=>t.place),[1,1,3,4])
  assert.deepEqual(result.map(t=>t.coins),[6,6,4,1])
  const prizes={places:[12,7],participation:2,stack:false}
  assert.deepEqual(awards(teams,prizes,true).map(t=>t.coins),[12,12,2,2])
  assert.deepEqual(awards(teams,{...prizes,places:[]},true).map(t=>t.coins),[2,2,2,2])
  assert.ok(awards(teams,prizes,false).every(t=>!t.coins))
  for(const places of [[-1],[.5],[10001],Array(31).fill(0)])assert.throws(()=>rewards({...prizes,places}))
})
test('Составы видны только своей команде и ведущему, изменение архива не меняет новую партию',t=>{
  const db=setup(t)
  const r=create('654321','minute',2)
  const act=(action,body={},key=r.host)=>move(r,key,{action,turn:r.turn,...body})
  assert.throws(()=>act('join',{name:'Без имён'},''))
  const cap=act('join',{name:'Кит',members:['Анна','Маша']},'')
  assert.throws(()=>act('add',{name:'Ёж',members:[' МАша ']}))
  act('add',{name:'Ёж',members:['Лена']})
  act('myRoster',{members:['Анна','Маша Б.']},cap)
  assert.equal(view(r,cap).teams[1].members,undefined)
  assert.equal(view(r,'').teams[0].members,undefined)
  assert.equal(view(r,r.host).teams[0].members.length,2)
  const settings={places:[7],participation:2,stack:true}
  act('rewards',{rewards:settings})
  act('start',{seconds:60})
  assert.throws(()=>act('rewards',{rewards:rewards()}))
  assert.throws(()=>act('myRoster',{members:['Маша']},cap))
  act('launch')
  act('answer',{answer:'Версия'},cap)
  act('stop');act('judge',{good:[0]});act('finish')
  assert.deepEqual(attendees(report(r)).map(p=>p.coins),[9,9,2])
  assert.equal(view(r,cap).award.coins,9)
  assert.equal(view(r,'').reports,undefined)
  act('new',{kind:'word'})
  assert.deepEqual(r.rewards,rewards())
  const change={id:0,team:'Кит',members:['Анна','Маша Б.','Дима'],gameNo:0}
  assert.throws(()=>act('roster',change,cap))
  act('roster',change)
  assert.equal(r.teams[0].members.length,2)
  act('finish')
  db.prepare('INSERT INTO rooms VALUES(?,?)').run(r.code,JSON.stringify(r))
  const history=dashboard(db,{id:2}).history
  assert.equal(history.length,2)
  assert.equal(history.find(g=>g.gameNo===0).coins,29)
  assert.equal(history.find(g=>g.gameNo===1).coins,0)
})
test('Старые результаты доступны после переноса комнаты',()=>{
  const r=create('100000','word')
  move(r,r.host,{action:'add',turn:0,name:'Ёж'})
  move(r,r.host,{action:'finish',turn:0})
  move(r,r.host,{action:'new',turn:0,kind:'minute'})
  r.archives[0].teams=[{id:0,name:'Ёж',right:0,wrong:0,score:0}]
  delete r.title
  delete r.archives[0].rewards
  claim(r,2)
  assert.deepEqual(view(r,r.host).reports[0].teams[0].members,[])
  assert.throws(()=>claim(r,3))
})
test('Открытая таблица содержит только итоги команд и сохраняет места при ничьей',t=>{
  const db=setup(t)
  const r=create('123456','minute',2)
  const act=(action,body={})=>move(r,r.host,{action,turn:r.turn,...body})
  const save=()=>db.prepare('INSERT OR REPLACE INTO rooms VALUES(?,?)').run(r.code,JSON.stringify(r))
  for(const name of ['Вега','Зенит','Марс'])act('add',{name,members:['Участник '+name]})
  act('start',{seconds:60})
  act('launch')
  act('answer',{id:1,answer:'Приватный ответ'})
  act('answer',{id:2,answer:'Ещё один ответ'})
  save()
  assert.deepEqual(publicResults(r),{code:r.code,active:true,games:[]})
  assert.deepEqual(recentResults(db,2),[])
  act('stop');act('judge',{good:[1,2]});act('finish')
  const table=publicResults(r)
  assert.equal(table.active,false)
  assert.deepEqual(table.games[0].teams,[
    {name:'Зенит',avatar:1,score:1,place:1,right:1,wrong:0},
    {name:'Марс',avatar:2,score:1,place:1,right:1,wrong:0},
    {name:'Вега',avatar:0,score:0,place:3,right:0,wrong:0}
  ])
  act('new',{kind:'word'})
  save()
  assert.deepEqual(publicResults(r).games,table.games)
  assert.equal(recentResults(db,2)[0].title,table.games[0].title)
  assert.deepEqual(recentResults(db,3),[])
  act('finish')
  save()
  assert.equal(recentResults(db,2).length,1)
  assert.equal(recentResults(db,2)[0].kind,'word')
  assert.equal(publicResults(r).games.length,2)
  const result=JSON.stringify(publicResults(r))
  for(const item of ['Приватный ответ','Участник','members','answers','coins','rounds',r.host,r.teams[0].key,r.archives[0].rounds[0].a]){
    assert.ok(!result.includes(item))
  }
})
test('Банк вопросов загружается во все четыре редактора',()=>{
  const counts={board:606,minute:146,music:56,word:196}
  for(const [kind,count] of Object.entries(counts)){
    const full=builtin(kind,true)
    assert.equal(full.questions.length,count)
    for(const round of ['-1','1.2','01','',String(tours[kind].length)])assert.throws(()=>builtin(kind,false,round))
    if(kind==='music')assert.throws(()=>builtin(kind,false,'0'))
    assert.deepEqual(builtin(kind).questions,builtin(kind,false,'1').questions)
    const cards=tourOrder(kind).flatMap(n=>{
      const pack=builtin(kind,false,String(n))
      assert.ok(pack.questions.length>0&&pack.questions.every(q=>q.round===n&&[1,2,3].includes(q.level)))
      if(kind==='board'){
        assert.equal(pack.questions.length,n===22?12:18)
        for(const row of Object.values(Object.groupBy(pack.questions,q=>q.topic)))assert.deepEqual(row.map(q=>q.points),[100,200,300])
      }
      return normalizeTemplate(pack).questions
    })
    assert.deepEqual(new Set(cards),new Set(full.questions.map(q=>normalizeTemplate({...full,questions:[q]}).questions[0])))
    assert.equal(cards.length,count)
    if(kind==='board')assert.equal(new Set(full.questions.map(t=>t.round+':'+t.topic)).size,202)
    assert.equal(new Set(cards.map(t=>kind==='music'?t.a:t.q.toLowerCase().replaceAll('ё','е'))).size,count)
    if(count>100)assert.throws(()=>normalizeTemplate(full))
    if(kind==='music')assert.ok(cards.every(t=>t.audio.notes?.length||t.audio.recording))
    if(kind==='word')assert.ok(cards.every(t=>t.a===t.options[t.correct]))
    assert.ok(cards.every(t=>t.topic&&t.a&&t.q))
  }
})
