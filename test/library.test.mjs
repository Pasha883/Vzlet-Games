import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {mkdtempSync,rmSync,readFileSync,writeFileSync,readdirSync} from 'node:fs'
import {join} from 'node:path'
import {Readable} from 'node:stream'
import {schema} from '../auth.mjs'
import {library} from '../library.mjs'
import {archiveStream} from '../archive.mjs'
import {formats,maxFiles} from '../public/file-types.js'
import {buffer} from 'node:stream/consumers'
import {crc32} from 'node:zlib'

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

async function send(lib,name,data,field='attachment',user=admin){
  const req=Readable.from([data.subarray(0,1),data.subarray(1)])
  req.headers={'content-type':'application/octet-stream','x-file-name':encodeURIComponent(name),
    'x-file-field':field,'content-length':String(data.length)}
  return (await lib.upload(req,user)).id
}

test('Содержание из нескольких файлов сохраняет порядок. Старый клиент сохраняет дополнительные вложения',async t=>{
  const {lib,db,dir}=setup(t)
  const jpg=Buffer.from('ffd8ffe00000','hex')
  const a=await send(lib,'План.JPEG',jpg)
  const b=await send(lib,'Список.csv',Buffer.from('имя,группа'))
  const c=await send(lib,'Адрес.txt',Buffer.from('Москва'))
  const cover=await send(lib,'Фото.jpg',jpg,'cover')
  const item={kind:'memo',title:'Питание',cover,attachments:[a,b,c]}
  assert.throws(()=>lib.save(admin,{...item,attachments:[a,a]}))
  assert.throws(()=>lib.save(admin,{...item,attachments:[cover,a]}))
  assert.throws(()=>lib.save(admin,{...item,attachments:Array(maxFiles+1).fill(a)}))
  assert.throws(()=>lib.save(admin,{...item,cover:b,attachments:[a]}))
  const {id}=lib.save(admin,item)
  const files=()=>lib.list().find(row=>row.id===id).files
  assert.deepEqual(files().map(f=>f.id),[a,b,c])
  assert.equal(files()[0].mime,'image/jpeg')
  assert.equal(files()[0].name,'План.JPEG')
  assert.equal(files()[2].bytes,Buffer.byteLength('Москва'))
  assert.throws(()=>lib.save(admin,{kind:'memo',title:'Другая запись',attachments:[b]}))
  lib.save(admin,{kind:'memo',title:'Новое название',id,version:1,attachment:a,cover})
  assert.deepEqual(files().map(f=>f.id),[a,b,c])
  assert.throws(()=>lib.save(admin,{...item,id,version:1,attachments:[]}))
  assert.throws(()=>lib.save(curator,{...item,id,version:2,attachments:[]}),{status:403})
  lib.save(admin,{...item,id,version:2,attachments:[c,b],cover:null})
  assert.deepEqual(files().map(f=>f.id),[c,b])
  assert.equal(lib.list()[0].attachment,c)
  assert.deepEqual(readdirSync(join(dir,'uploads')).sort(),[b,c].sort())
  lib.save(admin,{id,version:3,action:'delete'})
  for(const table of ['assets','asset_names','extra_files'])assert.equal(db.prepare('SELECT count(*) n FROM '+table).get().n,0)
  assert.deepEqual(readdirSync(join(dir,'uploads')),[])
})

test('Последний файл можно убрать из существующей памятки, не удаляя её',async t=>{
  const {lib,dir}=setup(t)
  const id=await send(lib,'Занятие.mp3',Buffer.from('ID3abc'))
  const old=lib.save(admin,{title:'Клуб',kind:'memo',attachment:id})
  lib.save(admin,{...old,kind:'memo',version:1,title:'Клуб',attachments:[]})
  assert.equal(lib.list()[0].id,old.id)
  assert.deepEqual(lib.list()[0].files,[])
  assert.throws(()=>lib.archive({},null,old.id),{status:404})
  assert.deepEqual(readdirSync(join(dir,'uploads')),[])
})

test('Файлы проверяются по содержимому. Временные файлы не видны куратору',async t=>{
  const {lib,dir}=setup(t)
  const pdf=Buffer.from('%PDF-1.6 test')
  await assert.rejects(send(lib,'Любой.pdf',pdf,'attachment',curator),{status:403})
  await assert.rejects(send(lib,'Фото.png',pdf))
  await assert.rejects(send(lib,'Тест.PPTX',pdf))
  await assert.rejects(send(lib,'Книга.pdf',pdf,'cover'))
  await assert.rejects(send(lib,'Запись.txt',Buffer.from([255,0,255])))
  await assert.rejects(send(lib,'Файл.html',pdf))
  await assert.rejects(send(lib,'Два/пути.pdf',pdf))
  assert.deepEqual(readdirSync(join(dir,'uploads')),[])
  const id=await send(lib,'Памятка.pdf',pdf)
  assert.throws(()=>lib.stream({},null,id),{status:404})
})

test('ZIP читается по частям, имена с кириллицей различимы, контрольные суммы верны',async t=>{
  const {dir}=setup(t)
  const data=[Buffer.from('Текст'),Buffer.alloc(135000,3)]
  const assets=data.map((buf,i)=>{
    writeFileSync(join(dir,String(i)),buf)
    return {name:'План.txt',created:Date.now(),id:String(i),bytes:buf.length}
  })
  const zip=archiveStream(dir,assets)
  const bytes=await buffer(zip.stream())
  assert.equal(bytes.length,zip.length)
  assert.equal(bytes.readUInt32LE(bytes.length-22),0x06054b50)
  assert.equal(bytes.readUInt16LE(bytes.length-12),2)
  let at=bytes.readUInt32LE(bytes.length-6)
  for(const [i,name] of ['План.txt','План (2).txt'].entries()){
    assert.equal(bytes.readUInt32LE(at),0x02014b50)
    const len=bytes.readUInt16LE(at+28),offset=bytes.readUInt32LE(at+42)
    assert.equal(bytes.toString('utf8',at+46,at+46+len),name)
    assert.equal(bytes.readUInt32LE(at+16),crc32(data[i]))
    assert.equal(bytes.readUInt32LE(offset),0x04034b50)
    assert.deepEqual(bytes.subarray(offset+30+len,offset+30+len+data[i].length),data[i])
    at+=46+len
  }
})

test('PPTX, DOCX и XLSX различаются по структуре контейнера',async t=>{
  const {lib,dir}=setup(t)
  for(const [ext,main] of [['pptx','ppt/presentation.xml'],['docx','word/document.xml'],['xlsx','xl/workbook.xml']]){
    const parts=['[Content_Types].xml','_rels/.rels',main].map((name,i)=>{
      writeFileSync(join(dir,String(i)),'<test/>')
      // Downloads are always flat. Restore directory separators for this Office fixture below.
      return {id:String(i),created:Date.now(),name:name.replaceAll('/','~'),bytes:7}
    })
    const data=await buffer(archiveStream(dir,parts).stream())
    for(const {name} of parts){
      for(let pos=data.indexOf(name);pos>=0;pos=data.indexOf(name,pos+name.length))
        data.write(name.replaceAll('~','/'),pos)
    }
    const id=await send(lib,'Материал.'+ext,data)
    lib.save(admin,{title:'Материал',kind:'memo',attachments:[id]})
    assert.equal(lib.list().find(q=>q.attachment===id).mime,formats[ext])
    await assert.rejects(send(lib,ext==='pptx'?'Тест.docx':'Тест.pptx',data))
  }
})

