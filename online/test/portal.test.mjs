import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {mkdtempSync,rmSync,readFileSync} from 'node:fs'
import {join} from 'node:path'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {Readable} from 'node:stream'
import {schema} from '../auth.mjs'
import {library} from '../library.mjs'
import {activities} from '../activities.mjs'
import {create,report} from '../engine.mjs'

const admin={id:1,admin:1},curator={id:2,admin:0}
function setup(t){
  const dir=mkdtempSync(join(process.cwd(),'.test-portal-'))
  const db=new DatabaseSync(join(dir,'games.sqlite'))
  schema(db)
  db.exec(`CREATE TABLE rooms(code TEXT PRIMARY KEY,data TEXT NOT NULL);
    INSERT INTO curators VALUES(1,'admin','Организатор','s','p',1),(2,'read','Куратор','s','p',0);`)
  t.after(()=>{db.close();rmSync(dir,{recursive:true,force:true})})
  return {dir,db,lib:library(db,dir)}
}

test('Администратор управляет папками. Куратору доступны только просмотры',t=>{
  const {lib}=setup(t)
  const folder=lib.save(admin,{kind:'folder',title:'Инструкции'})
  const nested=lib.save(admin,{kind:'folder',title:'Питание',parent:folder.id})
  const memo=lib.save(admin,{kind:'memo',parent:nested.id,title:'Столовая',description:'Налево'})
  assert.throws(()=>lib.save(curator,{kind:'film',title:'Фильм'}),{status:403})
  assert.throws(()=>lib.save(curator,{action:'delete',...memo,version:1}),{status:403})
  assert.throws(()=>lib.save(admin,{...folder,version:1,kind:'folder',title:'Одна',parent:nested.id}))
  assert.throws(()=>lib.save(admin,{...folder,version:1,action:'delete'}))
  assert.throws(()=>lib.save(admin,{kind:'book',title:'Книга',url:'javascript:abc'}))
  assert.throws(()=>lib.save(admin,{kind:'memo',title:'Пустая'}))
  const item=lib.list().find(q=>q.id===memo.id)
  assert.equal(item.parent,nested.id)
  lib.save(admin,{...item,parent:null,description:'Направо'})
  assert.throws(()=>lib.save(admin,item))
  lib.save(admin,{...nested,action:'delete',version:1})
  assert.equal(lib.list().length,2)
})
test('Обложки и видео загружаются только администратором. Файлы удаляются вместе с записью',async t=>{
  const {lib,dir}=setup(t)
  const upload=(user,mime,data)=>{
    const req=Readable.from([data])
    req.headers={'content-type':mime,'content-length':String(data.length)}
    return lib.upload(req,user)
  }
  const bytes=Buffer.from('00000020667479706d703432','hex')
  await assert.rejects(upload(curator,'video/mp4',bytes),{status:403})
  await assert.rejects(upload(admin,'image/png',bytes))
  const movie=await upload(admin,'video/mp4',bytes)
  const pic=await upload(admin,'image/jpeg',Buffer.from('ffd8ffe00000','hex'))
  const film=lib.save(admin,{title:'Кино',kind:'film',attachment:movie.id,cover:pic.id})
  assert.equal(lib.list()[0].mime,'video/mp4')
  assert.deepEqual(readFileSync(join(dir,'uploads',movie.id)),bytes)
  lib.save(admin,{...film,version:1,action:'delete'})
  assert.throws(()=>readFileSync(join(dir,'uploads',movie.id)),{code:'ENOENT'})
})
test('Импортируются завершённые и архивные игры один раз. Состав выдаётся только для открытого отчёта',t=>{
  const {dir,db}=setup(t)
  const r=create('543210','board',1)
  r.teams=[{id:0,name:'Луна',members:['Пример Тестовый']}]
  r.log=[{i:0,good:[0],bad:[],answers:{0:'Приватный ответ'}}]
  r.archives=[report(r)]
  r.phase='finished'
  const save=()=>db.prepare('INSERT OR REPLACE INTO rooms VALUES(?,?)').run(r.code,JSON.stringify(r))
  save()
  const file=join(dir,'events.json')
  const src=join(dir,'games.sqlite')
  const original=readFileSync(src)
  const run=()=>execFileSync(process.execPath,[fileURLToPath(new URL('../export-events.mjs',import.meta.url)),src,file],{stdio:'pipe'})
  run();run()
  assert.deepEqual(original,readFileSync(src))
  const raw=readFileSync(file,'utf8')
  for(const s of ['Приватный ответ',r.host,'"code"', '"answers"'])assert.ok(!raw.includes(s))
  db.exec('DELETE FROM rooms')
  const {events}=activities(db,file)
  assert.equal(events.length,2)
  assert.equal(new Set(events.map(e=>e.id)).size,2)
  assert.ok(!JSON.stringify(events).includes('Пример Тестовый'))
  assert.equal(events[0].organizer,'Организатор')
  assert.equal(events[0].people,1)
  assert.equal(events[0].teams[0].score,100)
  assert.deepEqual(activities(db,file,events[0].id),[{name:'Луна',members:['Пример Тестовый'],perPerson:6}])
  r.phase='lobby';save();run()
  assert.equal(activities(db,file).events.filter(q=>q.source==='ru').length,1)
})
