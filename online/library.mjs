import {randomUUID} from 'node:crypto'
import {createReadStream,mkdirSync,unlinkSync} from 'node:fs'
import {open} from 'node:fs/promises'
import {join} from 'node:path'
import {check,text} from './validate.mjs'

const MB=1024**2
const formats={
  'image/png':b=>b.subarray(0,8).toString('hex')==='89504e470d0a1a0a',
  'image/jpeg':b=>b.subarray(0,3).toString('hex')==='ffd8ff',
  'image/webp':b=>b.toString('ascii',0,4)==='RIFF'&&b.toString('ascii',8,12)==='WEBP',
  'application/pdf':b=>b.toString('ascii',0,5)==='%PDF-',
  'video/mp4':b=>b.toString('ascii',4,8)==='ftyp',
  'video/webm':b=>b.subarray(0,4).toString('hex')==='1a45dfa3'
}
function admin(user){
  if(!user?.admin)throw Object.assign(Error('Изменять материалы может только администратор.'),{status:403})
}
function optional(s,max){
  check(typeof s==='string'&&s.length<=max,'Допустимо до '+max+' символов.')
  return s.trim()
}
export function library(db,dir){
  const files=join(dir,'uploads')
  mkdirSync(files,{recursive:true})
  db.exec(`CREATE TABLE IF NOT EXISTS assets(
    id TEXT PRIMARY KEY, uploader INTEGER NOT NULL REFERENCES curators(id), mime TEXT NOT NULL, bytes INTEGER NOT NULL, created INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS entries(
      id INTEGER PRIMARY KEY AUTOINCREMENT, kind TEXT NOT NULL, title TEXT NOT NULL, description TEXT NOT NULL,
      parent INTEGER REFERENCES entries(id), url TEXT NOT NULL, cover TEXT REFERENCES assets(id), attachment TEXT REFERENCES assets(id),
      updated INTEGER NOT NULL, version INTEGER NOT NULL);
    CREATE INDEX IF NOT EXISTS folder ON entries(parent);`)
  const find=db.prepare('SELECT * FROM entries WHERE id=?')
  const asset=db.prepare('SELECT * FROM assets WHERE id=?')
  const linked=db.prepare('SELECT 1 FROM entries WHERE cover=? OR attachment=? LIMIT 1')
  function release(id){
    if(!id||linked.get(id,id))return
    try{unlinkSync(join(files,id))}catch(e){if(e.code!=='ENOENT')return}
    db.prepare('DELETE FROM assets WHERE id=?').run(id)
  }
  function clean(){
    for(const {id} of db.prepare('SELECT id FROM assets WHERE created<? AND NOT EXISTS (SELECT 1 FROM entries WHERE cover=assets.id OR attachment=assets.id)').all(Date.now()-86400000))release(id)
  }
  clean()
  setInterval(clean,6*3600000).unref()
  function list(){
    return db.prepare(`SELECT e.*,a.mime FROM entries e LEFT JOIN assets a ON e.attachment=a.id
      ORDER BY e.updated DESC,e.id DESC`).all()
  }
  function save(user,input){
    admin(user)
    const {id,version,kind,parent=null,cover=null,attachment=null}=input
    const old=id==null?null:Number.isSafeInteger(id)&&find.get(id)
    check(id==null||old&&old.version===version,'Запись изменилась. Обновите страницу.')
    if(input.action==='delete'){
      check(old,'Запись не найдена.')
      check(!db.prepare('SELECT 1 FROM entries WHERE parent=?').get(id),'Сначала перенесите или удалите содержимое папки.')
      db.prepare('DELETE FROM entries WHERE id=?').run(id)
      release(old.cover);release(old.attachment)
      return {id}
    }
    check(['book','film','memo','folder'].includes(kind)&&(!old||kind===old.kind),'Проверьте тип материала.')
    const title=text(input.title,140,'названия')
    const description=optional(input.description??'',30000)
    const url=optional(input.url??'',2048)
    if(url){
      const target=URL.canParse(url)&&new URL(url)
      check(target&&target.protocol==='https:'&&!target.username&&!target.password,'Укажите полную ссылку, начинающуюся с https://')
    }
    if(kind==='folder')check(!cover&&!attachment&&!url&&!description,'Папке нужно только название.')
    if(kind==='memo')check(description||url||attachment||cover,'Добавьте текст памятки, ссылку или файл.')
    if(parent!==null){
      check((kind==='folder'||kind==='memo')&&Number.isSafeInteger(parent),'Выберите папку для памятки.')
      let p=parent
      while(p!==null){
        const folder=find.get(p)
        check(folder?.kind==='folder'&&p!==id,'Нельзя поместить папку в саму себя или её подпапку.')
        p=folder.parent
      }
    }
    for(const [field,key] of [['cover',cover],['attachment',attachment]]){
      if(key===null)continue
      const info=typeof key==='string'&&asset.get(key)
      check(info&&(old?.[field]===key||info.uploader===user.id&&!linked.get(key,key)),'Загрузите файл заново.')
      check(info.mime.startsWith('image/')===(field==='cover'),'Проверьте тип файла.')
    }
    const args=[kind,title,description,parent,url,cover,attachment,Date.now()]
    if(old){
      db.prepare('UPDATE entries SET kind=?,title=?,description=?,parent=?,url=?,cover=?,attachment=?,updated=?,version=version+1 WHERE id=?').run(...args,id)
      release(old.cover);release(old.attachment)
      return {id}
    }
    return {id:db.prepare('INSERT INTO entries(kind,title,description,parent,url,cover,attachment,updated,version) VALUES(?,?,?,?,?,?,?,?,1)').run(...args).lastInsertRowid}
  }
  async function upload(req,user){
    admin(user)
    const mime=req.headers['content-type'],bytes=Number(req.headers['content-length'])
    check(Object.hasOwn(formats,mime),'Подойдут JPG, PNG, WebP, PDF, MP4 или WebM.')
    const max=mime.startsWith('image/')?8:250
    check(bytes>0&&bytes<=max*MB,'Размер файла должен быть до '+max+' МБ.')
    const id=randomUUID(),path=join(files,id)
    const file=await open(path,'wx',0o600)
    let size=0,head=Buffer.alloc(0)
    try{
      for await(const part of req){
        size+=part.length
        check(size<=bytes,'Слишком большой файл.')
        if(head.length<16)head=Buffer.concat([head,part.subarray(0,16-head.length)])
        await file.writeFile(part)
      }
      check(size===bytes&&formats[mime](head),'Не удалось распознать формат файла.')
      db.prepare('INSERT INTO assets VALUES(?,?,?,?,?)').run(id,user.id,mime,bytes,Date.now())
      return {id}
    }catch(e){await file.close();unlinkSync(path);throw e}
    finally{await file.close()}
  }
  function stream(req,res,id){
    const info=asset.get(id)
    if(!info||!linked.get(id,id))throw Object.assign(Error('Файл недоступен.'),{status:404})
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
    res.setHeader('Content-Disposition',mime==='application/pdf'?'attachment; filename="vzlet.pdf"':'inline')
    res.writeHead(range?206:200,{'Content-Type':mime,'Content-Length':end-start+1,'Accept-Ranges':'bytes'})
    if(req.method==='HEAD')return res.end()
    const reader=createReadStream(join(files,id),{start,end})
    res.on('close',()=>reader.destroy())
    reader.on('error',()=>res.destroy()).pipe(res)
  }
  return {list,save,upload,stream}
}
