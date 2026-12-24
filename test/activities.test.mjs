import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {schema} from '../auth.mjs'
import {create,report} from '../engine.mjs'
import {activities} from '../activities.mjs'
import {initOutings,getOuting,changeOuting,attend} from '../outings.mjs'

const admin={id:1,admin:1},owner={id:2},viewer={id:3}
function setup(t){
  const db=new DatabaseSync(':memory:')
  t.after(()=>db.close())
  schema(db)
  db.exec(`CREATE TABLE rooms(code TEXT PRIMARY KEY,data TEXT);
    INSERT INTO curators VALUES (1,'one','Первый','','',1),(2,'two','Второй','','',0),(3,'three','Третий','','',0)`)
  initOutings(db)
  // A grant left over from the previous release cannot override the owner filter.
  db.exec('CREATE TABLE roster_viewers(curator INTEGER PRIMARY KEY);INSERT INTO roster_viewers VALUES(3)')
  return db
}
test('Журнал сохраняет партии, ручные баллы и выбывшие команды, разделяет доступ к составам',t=>{
  const db=setup(t)
  const r=create('123456','board',owner.id)
  r.teams=[{id:0,name:'А',members:['Иван Майский'],left:true,played:1},{id:1,name:'Б',members:['Вера Летняя']}]
  r.log=[{i:0,good:[1],bad:[],answers:{1:'скрытый ответ'}}]
  r.adjustments=[{id:0,delta:2000},{id:1,delta:100}]
  r.archives=[report(r)]
  r.phase='finished'
  db.prepare('INSERT INTO rooms VALUES(?,?)').run(r.code,JSON.stringify(r))
  const {events}=activities(db,admin)
  assert.equal(events.length,2)
  assert.equal(new Set(events.map(e=>e.id)).size,2)
  assert.equal(activities(db,viewer,null,true).events.length,0)
  assert.deepEqual(activities(db,viewer).events,[])
  assert.deepEqual(activities(db,owner,null,true).events.map(e=>e.gameNo),[0,1])
  assert.doesNotMatch(JSON.stringify(events),/Майский|Летняя|скрытый ответ|"code"|"host"|"members"|"answers"/)
  const [e]=events
  assert.equal(e.people,2)
  assert.equal(e.teams[0].place,1)
  assert.equal(e.teams[0].score,100+r.questions[0].points)
  assert.equal(e.teams[1].place,null)
  assert.equal(e.teams[1].coins,0)
  const roster=u=>activities(db,u,e.id)
  assert.throws(()=>roster(viewer),{status:404})
  assert.equal(roster(owner)[1].perPerson,0)
  assert.deepEqual(roster(admin)[0].members,['Вера Летняя'])
  assert.equal(activities(db,owner).events.length,2)
  assert.equal(activities(db,admin,null,true).events.length,0)
})
test('Администратор видит список любого клуба без доступа к управлению регистрацией',t=>{
  const db=setup(t)
  const event=changeOuting(db,owner.id,{action:'create',title:'Лепка из глины',theme:'clay',location:'Чайная',
    description:'Делаем чашки',starts:Date.now(),duration:105,coins:3})
  attend(db,{token:event.token,action:'join',first:'Анна',last:'Иванова'})
  const [e]=activities(db,admin).events
  assert.equal(e.names,true)
  assert.equal(e.people,1)
  assert.equal(e.coins,3)
  assert.doesNotMatch(JSON.stringify(e),/Иванова|"token"|"outing":/)
  assert.equal(activities(db,admin,null,true).events.length,0)
  assert.equal(activities(db,owner).events[0].outing,event.id)
  const rows=activities(db,admin,e.id)
  assert.deepEqual(rows,activities(db,owner,e.id))
  assert.equal(rows[0].name,'Анна Иванова')
  assert.equal(rows[0].coins,3)
  const current=getOuting(db,owner.id,event.id)
  const close={action:'close',id:event.id,version:current.version}
  assert.throws(()=>getOuting(db,admin.id,event.id))
  assert.throws(()=>changeOuting(db,admin.id,close))
  changeOuting(db,owner.id,close)
  assert.deepEqual(activities(db,admin,e.id),rows)
  assert.equal(activities(db,admin).events[0].names,true)
  assert.deepEqual(activities(db,viewer).events,[])
  assert.throws(()=>activities(db,viewer,e.id),{status:404})
})

test('Режим «Весь центр» принудительно ограничивается своими событиями для не-администратора',t=>{
  const db=setup(t)
  const adminRoom=create('654321','board',admin.id)
  adminRoom.teams=[{id:0,name:'Команда Админа',members:['Участник А'],played:1}]
  adminRoom.phase='finished'
  db.prepare('INSERT INTO rooms VALUES(?,?)').run(adminRoom.code,JSON.stringify(adminRoom))

  const ownerRoom=create('222333','board',owner.id)
  ownerRoom.teams=[{id:0,name:'Команда Куратора',members:['Участник Б'],played:1}]
  ownerRoom.phase='finished'
  db.prepare('INSERT INTO rooms VALUES(?,?)').run(ownerRoom.code,JSON.stringify(ownerRoom))

  const adminOuting=changeOuting(db,admin.id,{action:'create',curatorId:owner.id,title:'Клуб Админа',theme:'clay',
    location:'Зал',description:'Описание',starts:Date.now(),duration:60,coins:5})
  attend(db,{token:adminOuting.token,action:'join',first:'Борис',last:'Петров'})

  const allAdmin=activities(db,admin,null,false).events
  assert.equal(allAdmin.length,3)
  const adminGameEvent=allAdmin.find(e=>e.title===adminRoom.title&&e.organizer==='Первый')
  const adminOutingEvent=allAdmin.find(e=>e.kind==='outing')
  assert.ok(adminGameEvent&&adminOutingEvent)
  assert.equal(activities(db,admin,adminOutingEvent.id)[0].name,'Борис Петров')

  // Even with mine=false ("Весь центр") and even when assigned to adminOuting, owner sees only their own events
  const nonAdminAll=activities(db,{id:owner.id,admin:0},null,false).events
  assert.equal(nonAdminAll.length,1)
  assert.equal(nonAdminAll[0].code,ownerRoom.code)
  assert.throws(()=>activities(db,{id:owner.id,admin:0},adminGameEvent.id),{status:404})
  assert.throws(()=>activities(db,{id:owner.id,admin:0},adminOutingEvent.id),{status:404})
})

