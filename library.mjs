import {randomUUID} from 'node:crypto'
import {createReadStream,mkdirSync,unlinkSync} from 'node:fs'
import {open} from 'node:fs/promises'
import {join} from 'node:path'
import {check,text} from './validate.mjs'
import {fileCheck} from './file-checks.mjs'
import {formats,extension,fileType,images,limits,maxFiles} from './public/file-types.js'
import {archiveStream,disposition} from './archive.mjs'
import {topics} from './public/reference.js'

const MB=1024**2
function uploadInfo(headers){
  const raw=headers['x-file-name']
  let name=''
  if(raw){
    try{name=decodeURIComponent(raw).normalize('NFC').trim()}catch{check(false,'Проверьте имя файла.')}
    check(name&&name.length<=255&&!/[\\/\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/u.test(name),'Проверьте имя файла.')
  }
  const type=headers['content-type']?.split(';')[0].toLowerCase()
  const ext=name?fileType(name):extension(type)
  check(ext,'Этот формат файла не поддерживается.')
  const field=headers['x-file-field']||'attachment'
  check(Object.hasOwn(limits,field)&&(field!=='cover'||images.includes(ext)),'Для обложки нужно изображение.')
  const bytes=Number(headers['content-length'])
  check(Number.isSafeInteger(bytes)&&bytes>0&&bytes<=limits[field]*MB,'Размер файла должен быть до '+limits[field]+' МБ.')
  return {name,ext,mime:formats[ext],bytes}
}
function admin(user){
  if(!user?.admin)throw Object.assign(Error('Изменять материалы может только администратор.'),{status:403})
}
function optional(s,max){
  check(typeof s==='string'&&s.length<=max,'Допустимо до '+max+' символов.')
  return s.trim()
}
export function initLibrary(db){
  db.exec(`CREATE TABLE IF NOT EXISTS assets(
    id TEXT PRIMARY KEY, uploader INTEGER NOT NULL REFERENCES curators(id), mime TEXT NOT NULL, bytes INTEGER NOT NULL, created INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS asset_names(
      id TEXT PRIMARY KEY REFERENCES assets(id) ON DELETE CASCADE, name TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS entries(
      id INTEGER PRIMARY KEY AUTOINCREMENT, kind TEXT NOT NULL, title TEXT NOT NULL, description TEXT NOT NULL,
      parent INTEGER REFERENCES entries(id), url TEXT NOT NULL, cover TEXT REFERENCES assets(id), attachment TEXT REFERENCES assets(id),
      updated INTEGER NOT NULL, version INTEGER NOT NULL);
    CREATE INDEX IF NOT EXISTS folder ON entries(parent);
    CREATE TABLE IF NOT EXISTS memo_topics(
      entry INTEGER PRIMARY KEY REFERENCES entries(id) ON DELETE CASCADE, topic TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS extra_files(
      entry INTEGER NOT NULL REFERENCES entries(id) ON DELETE CASCADE,
      position INTEGER NOT NULL, asset TEXT NOT NULL UNIQUE REFERENCES assets(id),
      PRIMARY KEY(entry,position));`)
}
export function library(db,dir){
  const files=join(dir,'uploads')
  mkdirSync(files,{recursive:true})
  initLibrary(db)
  const find=db.prepare('SELECT * FROM entries WHERE id=?')
  const asset=db.prepare('SELECT a.*,n.name FROM assets a LEFT JOIN asset_names n ON n.id=a.id WHERE a.id=?')
  const extra=db.prepare('SELECT asset FROM extra_files WHERE entry=? ORDER BY position')
  const insertExtra=db.prepare('INSERT INTO extra_files(entry,position,asset) VALUES(?,?,?)')
  // Keep the first attachment in the original column so existing entries need no conversion.
  const idsFor=row=>row?.attachment?[row.attachment,...extra.all(row.id).map(r=>r.asset)]:[]
  const links=db.prepare('SELECT 1 FROM entries WHERE cover=? OR attachment=? UNION ALL SELECT 1 FROM extra_files WHERE asset=? LIMIT 1')
  const linked=id=>links.get(id,id,id)
  function release(id){
    if(!id||linked(id))return
    try{unlinkSync(join(files,id))}catch(e){if(e.code!=='ENOENT')return}
    db.prepare('DELETE FROM assets WHERE id=?').run(id)
  }
  function clean(){
    for(const {id} of db.prepare(`SELECT id FROM assets WHERE created<?
      AND NOT EXISTS (SELECT 1 FROM entries WHERE cover=assets.id OR attachment=assets.id)
      AND NOT EXISTS (SELECT 1 FROM extra_files WHERE asset=assets.id)`).all(Date.now()-86400000))release(id)
  }
  clean()
  setInterval(clean,6*3600000).unref()
  function contents(row){
    return idsFor(row).map(id=>{
      const {name,mime,bytes,created}=asset.get(id)
      return {id,mime,bytes,created,name:name||row.title+'.'+extension(mime)}
    })
  }
  function list(){
    return db.prepare(`SELECT e.*,mt.topic,c.mime AS coverMime,c.bytes AS coverBytes,cn.name AS coverName
      FROM entries e LEFT JOIN assets c ON e.cover=c.id LEFT JOIN asset_names cn ON cn.id=c.id
      LEFT JOIN memo_topics mt ON mt.entry=e.id
      ORDER BY e.updated DESC,e.id DESC`).all().map(row=>{
        const files=contents(row)
        return {...row,mime:files[0]?.mime??null,files}
      })
  }
  function save(user,input){
    admin(user)
    const {id,version,kind,parent=null,cover=null}=input
    const old=id==null?null:Number.isSafeInteger(id)&&find.get(id)
    check(id==null||old&&old.version===version,'Запись изменилась. Обновите страницу.')
    const previous=idsFor(old)
    if(input.action==='delete'){
      check(old,'Запись не найдена.')
      check(!db.prepare('SELECT 1 FROM entries WHERE parent=?').get(id),'Сначала перенесите или удалите содержимое папки.')
      db.prepare('DELETE FROM entries WHERE id=?').run(id)
      release(old.cover);previous.forEach(release)
      return {id}
    }
    check(['book','film','memo','folder'].includes(kind)&&(!old||kind===old.kind),'Проверьте тип материала.')
    if(input.topic!=null)check(kind==='memo'&&typeof input.topic==='string'&&Object.hasOwn(topics,input.topic),'Выберите раздел справочника.')
    // Older clients edit the first file only. Keep the remaining attachments.
    const attachments=input.attachments===undefined?
      [...(input.attachment?[input.attachment]:[]),...previous.slice(1)]:input.attachments
    check(Array.isArray(attachments)&&attachments.length<=maxFiles,'Можно прикрепить до '+maxFiles+' файлов.')
    check(attachments.every(key=>typeof key==='string'&&key)&&new Set(attachments).size===attachments.length&&!attachments.includes(cover),'Проверьте список файлов.')
    const attachment=attachments[0]??null
    const title=text(input.title,140,'названия')
    const description=optional(input.description??'',30000)
    const url=optional(input.url??'',2048)
    if(url){
      const target=URL.canParse(url)&&new URL(url)
      check(target&&target.protocol==='https:'&&!target.username&&!target.password,'Укажите полную ссылку, начинающуюся с https://')
    }
    if(kind==='folder')check(!cover&&!attachment&&!url&&!description,'Папке нужно только название.')
    if(kind==='memo'&&!old)check(description||url||attachment||cover,'Добавьте текст памятки, ссылку или файл.')
    if(parent!==null){
      check((kind==='folder'||kind==='memo')&&Number.isSafeInteger(parent),'Выберите папку для памятки.')
      let p=parent
      while(p!==null){
        const folder=find.get(p)
        check(folder?.kind==='folder'&&p!==id,'Нельзя поместить папку в саму себя или её подпапку.')
        p=folder.parent
      }
    }
    for(const key of [cover,...attachments]){
      if(key===null)continue
      const info=typeof key==='string'&&asset.get(key)
      const retained=key===cover?old?.cover===key:previous.includes(key)
      check(info&&(retained||info.uploader===user.id&&!linked(key)),'Загрузите файл заново.')
      if(key===cover)check(images.includes(extension(info.mime))&&info.bytes<=limits.cover*MB,'Для обложки нужно изображение до 8 МБ.')
    }
    const args=[kind,title,description,parent,url,cover,attachment,Date.now()]
    let entry=id
    db.exec('BEGIN IMMEDIATE')
    try{
      if(old){
        db.prepare('UPDATE entries SET kind=?,title=?,description=?,parent=?,url=?,cover=?,attachment=?,updated=?,version=version+1 WHERE id=?').run(...args,id)
        db.prepare('DELETE FROM extra_files WHERE entry=?').run(id)
      }else entry=db.prepare('INSERT INTO entries(kind,title,description,parent,url,cover,attachment,updated,version) VALUES(?,?,?,?,?,?,?,?,1)').run(...args).lastInsertRowid
      attachments.slice(1).forEach((key,i)=>insertExtra.run(entry,i+1,key))
      if(input.topic)db.prepare('INSERT OR REPLACE INTO memo_topics(entry,topic) VALUES(?,?)').run(entry,input.topic)
      db.exec('COMMIT')
    }catch(error){db.exec('ROLLBACK');throw error}
    if(old){
      release(old.cover)
      previous.forEach(release)
    }
    return {id:entry}
  }
  async function upload(req,user){
    admin(user)
    const {name,ext,mime,bytes}=uploadInfo(req.headers)
    const id=randomUUID(),path=join(files,id)
    const file=await open(path,'wx+',0o600)
    const validator=fileCheck(ext)
    let size=0
    try{
      for await(const part of req){
        size+=part.length
        check(size<=bytes,'Слишком большой файл.')
        validator.add(part)
        await file.writeFile(part)
      }
      check(size===bytes,'Файл загрузился не полностью.')
      await validator.verify(file,size)
      db.exec('BEGIN IMMEDIATE')
      try{
        db.prepare('INSERT INTO assets VALUES(?,?,?,?,?)').run(id,user.id,mime,bytes,Date.now())
        if(name)db.prepare('INSERT INTO asset_names VALUES(?,?)').run(id,name)
        db.exec('COMMIT')
      }catch(error){db.exec('ROLLBACK');throw error}
      return {id}
    }catch(e){await file.close();unlinkSync(path);throw e}
    finally{await file.close()}
  }
  function archive(req,res,id){
    const row=Number.isSafeInteger(id)&&find.get(id)
    const items=row?contents(row):[]
    if(items.length<2)throw Object.assign(Error('Архив недоступен. Обновите страницу.'),{status:404})
    const zip=archiveStream(files,items)
    res.writeHead(200,{'Content-Type':'application/zip','Content-Length':zip.length,
      'Content-Disposition':disposition('attachment',row.title+'.zip','zip')})
    if(req.method==='HEAD')return res.end()
    const reader=zip.stream()
    res.on('close',()=>reader.destroy())
    reader.on('error',()=>res.destroy()).pipe(res)
  }
  function stream(req,res,id){
    const info=asset.get(id)
    if(!info||!linked(id))throw Object.assign(Error('Файл недоступен.'),{status:404})
    const {mime,bytes}=info
    const range=req.headers.range,match=range?.match(/^bytes=(\d*)-(\d*)$/)
    let start=0,end=bytes-1
    if(range){
      start=match?.[1]?Number(match[1]):Math.max(0,bytes-Number(match?.[2]))
      if(match?.[1]&&match[2])end=Math.min(end,Number(match[2]))
      if(!match||!(start<=end)){
        res.writeHead(416,{'Content-Range':'bytes */'+bytes});res.end();return
      }
      res.setHeader('Content-Range',`bytes ${start}-${end}/${bytes}`)
    }
    const mode=/^(image|video|audio)\//.test(mime)?'inline':'attachment'
    res.setHeader('Content-Disposition',disposition(mode,info.name,extension(mime)))
    res.writeHead(range?206:200,{'Content-Type':mime,'Content-Length':end-start+1,'Accept-Ranges':'bytes'})
    if(req.method==='HEAD')return res.end()
    const reader=createReadStream(join(files,id),{start,end})
    res.on('close',()=>reader.destroy())
    reader.on('error',()=>res.destroy()).pipe(res)
  }
  return {list,save,upload,stream,archive}
}
