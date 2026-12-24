import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {schema} from '../auth.mjs'
import {initLibrary} from '../library.mjs'
import {mergePortal} from '../deploy/merge-portal.mjs'

function setup(t){
  const source=new DatabaseSync(':memory:'),target=new DatabaseSync(':memory:')
  for(const db of [source,target]){
    t.after(()=>db.close())
    schema(db)
    db.exec('CREATE TABLE rooms(code TEXT);CREATE TABLE templates(id TEXT)')
    db.prepare("INSERT INTO curators VALUES (1,'admin','Первый','',?,1)").run(db===source?'online':'ru')
  }
  initLibrary(source)
  source.exec(`INSERT INTO entries VALUES (12,'folder','Смена','',NULL,'',NULL,NULL,3,2),
    (2,'folder','Маршруты','',12,'',NULL,NULL,4,1)`)
  return {source,target}
}
test('Переезд сохраняет вложенность, старые ссылки и данные аккаунта .ru',t=>{
  const {source,target}=setup(t)
  assert.deepEqual(mergePortal(target,source),{checked:2,added:2})
  assert.deepEqual(mergePortal(target,source),{checked:2,added:0})
  assert.equal(mergePortal(target,source,{verifyOnly:true}).checked,2)
  assert.deepEqual(target.prepare('SELECT * FROM entries ORDER BY id').all(),source.prepare('SELECT * FROM entries ORDER BY id').all())
  assert.equal(target.prepare('SELECT password FROM curators').get().password,'ru')
})
test('При конфликте импорт откатывается, новые данные не пропускаются',t=>{
  const {source,target}=setup(t)
  initLibrary(target)
  target.exec("INSERT INTO entries VALUES (12,'folder','Моя папка','',NULL,'',NULL,NULL,3,2)")
  assert.throws(()=>mergePortal(target,source),/mismatch/)
  assert.deepEqual(target.prepare('SELECT * FROM entries').all().map(row=>row.title),['Моя папка'])
  source.exec("INSERT INTO rooms VALUES ('123456')")
  assert.throws(()=>mergePortal(target,source),/rooms/)
  source.exec("DELETE FROM rooms; UPDATE curators SET login='another'")
  assert.throws(()=>mergePortal(target,source),/accounts/)
})

