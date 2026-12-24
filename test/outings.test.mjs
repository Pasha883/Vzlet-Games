import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {schema} from '../auth.mjs'
import {initOutings,getOuting,changeOuting,outingHistory,attend,assignedOutings,posterBytes,closeFinishedOutings} from '../outings.mjs'
import {films,filmFor} from '../content/cinema.mjs'
import {outingRevision} from '../public/outing-types.js'

const clay={title:'Лепка из глины',theme:'clay',location:'Чайная',description:'Делаем чашки',
  starts:Date.now(),duration:105,coins:3}
const student={first:'Анна',last:'Иванова'}
test('QR истекает через минуту без открытого пульта. Оба экрана видят один и тот же новый код',t=>{
  t.mock.timers.enable({apis:['Date'],now:clay.starts})
  const {db,event,get,join,update}=setup(t)
  const {id,token}=event
  assert.equal(event.qrExpires,clay.starts+60_000)
  t.mock.timers.tick(59_999)
  assert.equal(get().token,token)
  assert.equal(attend(db,{token,action:'info'}).title,clay.title)
  t.mock.timers.tick(1)
  assert.throws(()=>attend(db,{token,action:'info',claim:true}),/устарел/)
  assert.throws(()=>join(token),/устарел/)
  const next=getOuting(db,1,id,outingRevision(event))
  assert.ok(next.token)
  assert.notEqual(next.token,token)
  assert.equal(next.version,event.version)
  assert.deepEqual(get(),next)
  assert.deepEqual(getOuting(db,1,id,outingRevision(next)),{unchanged:true})
  t.mock.timers.tick(60_000)
  assert.equal(update('close',{version:event.version}).token,null)
  assert.equal(get().qrExpires,null)
})
test('Анкета переживает обновление по таймеру. Два сканирования одного QR дают только одну отметку',t=>{
  t.mock.timers.enable({apis:['Date'],now:clay.starts})
  const {db,event,get,join}=setup(t)
  const scan=token=>attend(db,{token,action:'info',claim:true}).ticket
  const {token}=event
  const first=scan(token),second=scan(token)
  assert.ok(first&&second)
  t.mock.timers.tick(60_000)
  const next=get()
  assert.throws(()=>scan(token),/устарел/)
  assert.throws(()=>join(token,{ticket:'invalid'}))
  const newForm=scan(next.token)
  t.mock.timers.tick(15_000)
  assert.deepEqual(join(token,{ticket:first}),{ok:true,coins:3})
  assert.notEqual(get().token,next.token)
  assert.equal(get().qrExpires,Date.now()+60_000)
  assert.throws(()=>join(token,{ticket:second,first:'Борис'}))
  assert.throws(()=>join(next.token,{ticket:first,first:'Борис'}))
  assert.throws(()=>join(next.token,{ticket:newForm}),/уже есть/)
  join(next.token,{ticket:newForm,first:'Борис'})
  assert.equal(get().visits.length,2)
  assert.equal(outingHistory(db,1)[0].coins,6)
})
test('Анкета перестаёт действовать через 90 секунд после истечения QR, независимо от очистки базы',t=>{
  t.mock.timers.enable({apis:['Date'],now:clay.starts})
  const {db,event,join,get}=setup(t)
  const {token}=event
  const {ticket}=attend(db,{token,action:'info',claim:true})
  t.mock.timers.tick(150_000)
  assert.throws(()=>join(token,{ticket}),/устарел/)
  assert.equal(get().visits.length,0)
  closeFinishedOutings(db)
  assert.equal(db.prepare('SELECT count(*) n FROM outing_scans').get().n,0)
})
test('Успешная отметка, ручная смена, правка и закрытие немедленно отзывают старую анкету',t=>{
  t.mock.timers.enable({apis:['Date'],now:clay.starts})
  const {db,get,join,update}=setup(t)
  for(const action of ['join','rotate','edit','close']){
    const {token}=get()
    const {ticket}=attend(db,{token,action:'info',claim:true})
    if(action==='join')join(token)
    else{
      t.mock.timers.tick(60_000)
      update(action,action==='edit'?clay:{})
      if(action==='close')update('open')
    }
    assert.throws(()=>join(token,{ticket,first:'Павел'}),/устарел/)
  }
  assert.equal(get().visits.length,1)
})
test('На границе времени QR прекращает действовать, список и начисления остаются в архиве',t=>{
  const end=clay.starts+clay.duration*60000
  t.mock.timers.enable({apis:['Date'],now:end-1})
  const {db,get,update,join,event}=setup(t)
  join(event.token)
  const last=get()
  assert.ok(last.token)
  assert.equal(closeFinishedOutings(db),0)
  t.mock.timers.tick(1)
  assert.throws(()=>attend(db,{token:last.token,action:'info'}))
  assert.throws(()=>join(last.token,{last:'Громова'}))
  assert.equal(outingHistory(db,1)[0].open,0)
  const finished=getOuting(db,1,event.id,String(last.version))
  assert.equal(finished.token,null)
  assert.equal(finished.ended,true)
  assert.equal(finished.version,last.version+1)
  assert.equal(closeFinishedOutings(db),0)
  assert.throws(()=>update('open'),/завершено/)
  assert.deepEqual(get().visits,last.visits)
  assert.equal(outingHistory(db,1)[0].coins,3)
  assert.equal(update('add',{...student,first:'Олег',coins:2}).visits.length,2)
  assert.equal(update('edit',{...clay,duration:120}).ended,false)
  assert.ok(update('open').token)
})
test('После перезапуска истекшие QR закрываются ровно один раз, будущие остаются активными',t=>{
  const {db,event,get}=setup(t)
  const future=changeOuting(db,1,{action:'create',...clay,starts:Date.now()+86400000})
  const earlier=Date.now()-2*86400000
  db.prepare('UPDATE outings SET starts=? WHERE id=?').run(earlier,event.id)
  initOutings(db)
  initOutings(db)
  assert.equal(get().version,event.version+1)
  assert.equal(get().token,null)
  assert.equal(getOuting(db,1,future.id).token,future.token)
  const backdated=changeOuting(db,1,{action:'create',...clay,starts:earlier})
  assert.equal(backdated.ended,true)
  assert.equal(backdated.token,null)
})
test('Закрытая вручную запись тоже переходит в архив по окончании встречи',t=>{
  t.mock.timers.enable({apis:['Date'],now:clay.starts})
  const {db,update}=setup(t)
  const closed=update('close')
  assert.equal(closed.ended,false)
  t.mock.timers.tick(clay.duration*60000)
  const archived=getOuting(db,1,closed.id,String(closed.version))
  assert.equal(archived.ended,true)
  assert.equal(archived.token,null)
})
test('У каждого фильма есть афиша, описание для клуба и вопросы для куратора',()=>{
  assert.ok(films.length>=20)
  for(const f of films){
    assert.ok(f.posters.length&&f.title&&f.description&&f.description.length<=1500&&f.questions.length)
    for(const key of f.posters){
      assert.equal(filmFor(key),f)
      assert.equal(posterBytes(key).toString('ascii',8,12),'WEBP')
    }
  }
  assert.equal(posterBytes('missing'),null)
})
test('Показ в клубах сохраняет выбранную афишу, гость получает только публичную карточку',t=>{
  const {db,join}=setup(t,{admin:true})
  const film='french-alt',{title,year,director,description}=filmFor(film)
  const data={...clay,title,description,theme:'cinema'}
  const show=changeOuting(db,1,{action:'create',...data,film,curatorId:2})
  const {id,token}=show
  assert.deepEqual(show.movie,{title,year,director})
  assert.deepEqual({...attend(db,{token,action:'info'})},{...data,movie:{title,year,director,poster:'data:image/webp;base64,'+posterBytes(film).toString('base64')}})
  assert.equal(assignedOutings(db,2)[0].film,film)
  assert.throws(()=>getOuting(db,2,id))
  assert.equal(join(token).coins,data.coins)
  assert.throws(()=>attend(db,{action:'info',token}))
  const closed=changeOuting(db,1,{action:'close',id,version:getOuting(db,1,id).version})
  assert.equal(closed.film,film)
  assert.equal(outingHistory(db,1).find(o=>o.id===id).film,film)
  const edit={...data,id,action:'edit',version:closed.version}
  const changed=changeOuting(db,1,{...edit,film:'french'})
  assert.equal(changed.film,'french')
  const removed=changeOuting(db,1,{...edit,...clay,version:changed.version,film:null})
  assert.equal(removed.film,null)
  assert.equal(removed.movie,undefined)
  assert.equal(removed.token,null)
  assert.deepEqual(removed.visits,closed.visits)
})
test('Ошибки выбора фильма не меняют обложку, QR и посещаемость',t=>{
  const {db,update,get,event}=setup(t)
  for(const params of [{film:'missing'},{film:{}},{film:'ivan',theme:'clay'},{film:'ivan',cover:'other'}]){
    const data={...clay,theme:'cinema',...params}
    assert.throws(()=>update('edit',data),/кинотеки/)
    assert.throws(()=>changeOuting(db,1,{...data,action:'create'}),/кинотеки/)
    assert.deepEqual(get(),event)
    assert.equal(outingHistory(db,1).length,1)
  }
})
test('Ошибочная обложка не создаёт мероприятие и не меняет QR или список участников при правке',t=>{
  const {db,event,get,join,update}=setup(t)
  join(event.token)
  const current=get()
  for(const cover of ['data:image/svg+xml;base64,abc','data:image/jpeg;base64,abcd','fake',{},42]){
    assert.throws(()=>changeOuting(db,1,{action:'create',...clay,cover}),/изображение/)
    assert.throws(()=>update('edit',{...clay,cover}),/изображение/)
  }
  assert.deepEqual(get(),current)
  assert.equal(outingHistory(db,1).length,1)
  assert.equal(db.prepare('SELECT count(*) n FROM outing_covers').get().n,0)
})
function setup(t,{admin=false}={}){
  const db=new DatabaseSync(':memory:')
  t.after(()=>db.close())
  schema(db)
  db.exec("INSERT INTO curators VALUES (1,'one','Первый','','',0),(2,'two','Второй','','',0)")
  if(admin)db.exec('UPDATE curators SET admin=1 WHERE id=1')
  initOutings(db)
  const event=changeOuting(db,1,{action:'create',...clay})
  const get=()=>getOuting(db,1,event.id)
  const update=(action,data={})=>changeOuting(db,1,{id:event.id,version:get().version,action,...data})
  const join=(token,data={})=>attend(db,{token,action:'join',...student,...data})
  return {event,db,update,get,join}
}
test('Куратор создаёт событие для себя и не может передать его другому при создании или правке',t=>{
  const {db,event,update,get,join}=setup(t)
  assert.equal(event.curatorId,1)
  assert.equal(event.curatorName,'Первый')
  join(event.token)
  const before=get()
  const other={...clay,title:'Вечер кино',curatorId:2,admin:1}
  assert.throws(()=>changeOuting(db,1,{action:'create',...other}),{status:403})
  assert.throws(()=>update('edit',other),{status:403})
  assert.deepEqual(get(),before)
  assert.equal(outingHistory(db,1).length,1)
  assert.deepEqual(assignedOutings(db,2),[])
  assert.equal(update('edit',{...clay,location:'Зал'}).curatorId,1)
  assert.equal(update('edit',{...clay,curatorId:null}).curatorId,1)
  assert.equal(changeOuting(db,1,{action:'create',...clay,curatorId:null}).curatorId,1)
})
test('Правка времени куратором сохраняет старое назначение другого ответственного',t=>{
  const {db,event,update}=setup(t)
  db.prepare('UPDATE outing_assignees SET curator=2 WHERE outing=?').run(event.id)
  const next=update('edit',{...clay,duration:90})
  assert.equal(next.curatorId,2)
  assert.equal(assignedOutings(db,2)[0].duration,90)
})
test('Ответственный видит событие без QR, статистики и управления. Администратор может сменить или снять назначение',t=>{
  const {db,event,update,get,join}=setup(t,{admin:true})
  assert.deepEqual(assignedOutings(db,2),[])
  join(event.token)
  const assigned=update('edit',{...clay,curatorId:2})
  assert.equal(assigned.curatorName,'Второй')
  assert.equal(outingHistory(db,1)[0].curatorName,'Второй')
  assert.deepEqual(outingHistory(db,2),[])
  assert.deepEqual({...attend(db,{action:'info',token:assigned.token})},clay)
  const {title,starts,duration,location,description}=clay
  assert.deepEqual({...assignedOutings(db,2)[0]},{title,starts,duration,location,description,organizer:'Первый',ownId:null})
  assert.throws(()=>getOuting(db,2,event.id))
  assert.throws(()=>changeOuting(db,2,{...clay,id:event.id,action:'edit',version:assigned.version,curatorId:null}))
  assert.throws(()=>update('edit',{...clay,curatorId:400}))
  assert.deepEqual(get(),assigned)
  assert.equal(update('edit',clay).curatorId,2)
  update('edit',{...clay,curatorId:1})
  assert.equal(assignedOutings(db,1)[0].ownId,event.id)
  assert.deepEqual(assignedOutings(db,2),[])
  update('edit',{...clay,curatorId:null})
  assert.deepEqual(assignedOutings(db,1),[])
  assert.equal(get().visits.length,1)
})
test('Одно сканирование даёт одну успешную отметку, награда задаётся куратором',t=>{
  const {db,event,get,join}=setup(t)
  const token=event.token
  const info=token=>({...attend(db,{token,action:'info'})})
  assert.deepEqual(info(token),clay)
  assert.deepEqual(info(token),clay)
  assert.throws(()=>join(token,{last:' '}))
  assert.equal(get().token,token)
  assert.deepEqual(join(token,{coins:100}),{ok:true,coins:3})
  assert.throws(()=>join(token,{first:'Аня'}),/использован/)
  assert.throws(()=>info(token))
  const next=get()
  assert.notEqual(next.token,token)
  assert.deepEqual(info(next.token),clay)
  assert.throws(()=>join(next.token,{first:'  АННА '}),/уже есть/)
  assert.equal(get().token,next.token)
  join(next.token,{first:'Анна А.'})
  assert.equal(get().visits.length,2)
  assert.deepEqual(getOuting(db,1,event.id,outingRevision(get())),{unchanged:true})
})
test('Пульт регистрации доступен только организатору, старый экран не перезаписывает список',t=>{
  const {db,event,update,get,join}=setup(t)
  join(event.token)
  assert.throws(()=>getOuting(db,2,event.id))
  assert.throws(()=>changeOuting(db,2,{action:'close',id:event.id,version:get().version}))
  assert.deepEqual(outingHistory(db,2),[])
  assert.throws(()=>update('close',{version:event.version}),/обновился/)
  const code=get().token
  const rotated=update('rotate')
  assert.throws(()=>join(code,{first:'Даша'}))
  assert.equal(update('close').token,null)
  assert.throws(()=>join(rotated.token,{first:'Даша'}))
  const opened=update('open')
  assert.notEqual(opened.token,rotated.token)
  assert.equal(opened.visits.length,1)
  assert.throws(()=>update('edit',{...clay,theme:'missing'}))
  assert.throws(()=>update('edit',{...clay,coins:-1}))
  assert.equal(get().token,opened.token)
})
test('История содержит персональные начисления, изменение общей награды касается будущих отметок',t=>{
  const {db,event,update,join,get}=setup(t)
  join(event.token)
  const edited=update('edit',{...clay,coins:2})
  assert.equal(edited.visits[0].coins,3)
  join(edited.token,{first:'Ира'})
  update('close')
  const manual=update('add',{...student,first:'Оля',coins:0}).visits[0]
  assert.throws(()=>update('correct',{...student,visit:manual.id,coins:4}))
  update('correct',{...student,first:'Ольга',visit:manual.id,coins:4})
  const [history]=outingHistory(db,1)
  assert.equal(history.coins,9)
  assert.equal(history.people.length,3)
  assert.equal(history.people.find(p=>p.name==='Ольга Иванова').participation,4)
  assert.equal(history.token,undefined)
  update('remove',{visit:manual.id})
  assert.equal(outingHistory(db,1)[0].coins,5)
  assert.equal(get().token,null)
})

test('Назначенный ответственный получает ownId: null и не может вызывать getOuting или любые changeOuting',t=>{
  const {db,event,update,get,join}=setup(t,{admin:true})
  join(event.token)
  const assigned=update('edit',{...clay,curatorId:2})
  const rows=assignedOutings(db,2)
  assert.equal(rows.length,1)
  assert.equal(rows[0].ownId,null)
  assert.throws(()=>getOuting(db,2,event.id))
  for(const action of ['close','open','rotate','add','remove','correct','edit']){
    assert.throws(()=>changeOuting(db,2,{...clay,id:event.id,action,version:assigned.version,first:'Гость',last:'Тест',coins:1,visit:assigned.visits[0].id}))
  }
  assert.deepEqual(get(),assigned)
})

