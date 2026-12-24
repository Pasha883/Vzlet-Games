import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import {initShift} from '../shift.mjs'
import {parseNames} from '../public/shift-schedule.js'

const date='2026-12-17',next='2026-12-18'
const boss={id:1,name:'Ведущий',admin:1},user={id:2,name:'Куратор',admin:0}
function setup(t){
  const db=new DatabaseSync(':memory:')
  db.exec("CREATE TABLE curators(id INTEGER PRIMARY KEY,name TEXT,login TEXT,admin INTEGER)")
  for(const name of ['Ведущий','Куратор','Анна','Мария','Иван','Саша']){
    db.prepare('INSERT INTO curators(name,login,admin) VALUES(?,?,?)').run(name,name,Number(name==='Ведущий'))
  }
  t.after(()=>db.close())
  const api=initShift(db)
  const {id}=api.save(boss,{action:'camp',name:'Тестовая смена',start:date,end:'2026-12-24',members:[2,3,4,5,6]})
  return {view:(u,d)=>api.view(u,d,id),save:(u,b)=>api.save(u,{camp:id,campRev:1,...b})}
}
const settings={names:['Анна','Мария','Иван','Саша'],slots:[['108',2,'08:00'],['Чайная',1,'08:00'],['Спорт',1,'10:00']]}
const preview={action:'preview',settings,days:7,date,rev:0}
const duty={action:'day',date,rev:0,kind:'duties',rows:[['108','Анна','08:00']]}
test('Shift resources, schedule write permissions and date validation',t=>{
  const api=setup(t)
  const data=api.view(user,date)
  assert.equal(data.team,undefined)
  assert.equal(data.undo,undefined)
  assert.equal(data.docs.pool,undefined)
  assert.equal(data.docs.map.data.links.length,6)
  assert.deepEqual(data.phases.map((_,i)=>data.docs['list'+i].data.length),[12,17,16,14])
  for(const action of ['preview','publish','day','resource','undo'])assert.throws(()=>api.save(user,{action}),{status:403})
  for(const d of ['','2026-02-29','2026-13-31','2026-02-2'])assert.throws(()=>api.view(user,d),{status:400})
  const bad={action:'resource',key:'wifi',rev:0,data:{note:'Пример',links:[['Материал','file:///none']]}}
  assert.throws(()=>api.save(boss,bad),{status:400})
  const good={...bad,data:{note:'Тест',links:[['Шаблон','https://example.org']]}}
  api.save(boss,good)
  assert.deepEqual(api.view(user,date).docs.wifi.data,good.data)
  assert.throws(()=>api.save(boss,good),{status:409})
  assert.throws(()=>api.save(boss,{...good,key:'pool'}),{status:400})
})
test('Personal tasks follow the curator, date, phase and task text',t=>{
  const api=setup(t)
  const {data:tasks}=api.view(user,date).docs.list2
  const mark={action:'mark',date,phase:2,task:tasks[0],done:true,rev:0}
  api.save(user,mark)
  assert.deepEqual(api.view(user,next).marks.flat(),[])
  assert.deepEqual(api.view(boss,date).marks.flat(),[])
  assert.deepEqual(api.view(user,date).marks[2],[tasks[0]])
  api.save(boss,{action:'resource',key:'list2',rev:0,data:tasks.toReversed()})
  assert.deepEqual(api.view(user,date).marks[2],[tasks[0]])
  assert.throws(()=>api.save(user,mark),{status:409})
  api.save(user,{...mark,rev:1,done:false})
  assert.deepEqual(api.view(user,date).marks.flat(),[])
})
test('Preview is read-only and allocation balances load without overlapping assignments',t=>{
  const api=setup(t)
  api.save(boss,duty)
  const result=api.save(boss,preview)
  assert.equal(result.added,27)
  assert.equal(api.view(boss,date).duties[1].rows.length,0)
  assert.ok(result.loads.every(([,total])=>total===7))
  for(const day of result.days){
    const sameTime=day.rows.filter(r=>r[2]==='08:00').flatMap(r=>r[1].split(' + '))
    assert.equal(new Set(sameTime).size,3)
  }
  api.save(boss,{...preview,action:'publish',days:result.days})
  const snapshot=api.view(boss,date)
  assert.match(snapshot.duties[0].rows[0][1],/^Анна \+ /)
  assert.deepEqual(snapshot.docs.pool.data,settings)
  const undo={action:'undo',kind:'duties',id:snapshot.undo.duties.id}
  api.save(boss,undo)
  assert.deepEqual(api.view(user,date).duties[0].rows,duty.rows)
  assert.equal(api.view(boss,date).duties[1].rows.length,0)
  assert.throws(()=>api.save(boss,undo),{status:409})
})
test('Late conflict rolls back the full week and protects existing manual entries',t=>{
  const api=setup(t)
  const {days}=api.save(boss,preview)
  api.save(boss,{...duty,date:next})
  assert.throws(()=>api.save(boss,{...preview,action:'publish',days}),{status:409})
  assert.deepEqual(api.view(user,date).duties[0].rows,[])
  const second=api.save(boss,preview)
  second.days[1].rows=[]
  assert.throws(()=>api.save(boss,{...preview,action:'publish',days:second.days}),{status:400})
  assert.deepEqual(api.view(user,next).duties[0].rows,duty.rows)
})
test('Pasted and imported names, time conflicts, unavailable curators and plan records',t=>{
  const api=setup(t)
  assert.deepEqual(parseNames('\ufeffФИО;номер\r\n"Имя 1";5\nИмя 2\t5\nИмя 3,7'),['Имя 1','Имя 2','Имя 3'])
  api.save(boss,{...duty,rows:[['Пост','Анна','']]})
  assert.throws(()=>api.save(boss,{...preview,settings:{...settings,names:['Анна','Мария','Саша']}}),/не хватает/)
  assert.throws(()=>api.save(boss,{...preview,settings:{...settings,names:['Артем','Артём']}}),/повторы/)
  assert.throws(()=>api.save(boss,{...duty,rev:1,rows:[['А','Иван',''],['Б','Иван','10:00']]}),/уже дежурит/)
  assert.throws(()=>api.save(boss,{...duty,rev:1,rows:[['А','Иван','24:01']]}),/время/)
  api.save(boss,{...duty,kind:'plan',rows:[['Вечер','Атриум','19:00'],['Сбор','','09:00']]})
  assert.equal(api.view(user,date).plan[0].rows[0][0],'Сбор')
})
test('All ten maps are present and seven gymnasium plans have walls and room coordinates',()=>{
  const {plans,walls19}=JSON.parse(readFileSync(new URL('../content/shift-plans.json',import.meta.url)))
  assert.equal(Object.keys(plans).length,10)
  assert.equal(Object.keys(walls19).length,7)
  for(const [key,walls] of Object.entries(walls19)){
    assert.ok(walls.length&&Object.keys(plans[key][1]).length)
    assert.match(plans[key][0],/^data:image\/svg\+xml;base64,/)
  }
})
