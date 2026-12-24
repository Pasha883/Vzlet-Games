import {randomBytes,randomUUID} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {filmFor} from './content/cinema.mjs'
import {check,text} from './validate.mjs'
import {alias} from './rewards.mjs'
import {themes,outingEnd,outingRevision} from './public/outing-types.js'

const nextCode=()=>randomBytes(24).toString('base64url')
const stamp=()=>Date.now()
const qrLifetime=60_000
const formGrace=90_000
const stale='QR-код устарел, уже использован или регистрация закрыта. Отсканируйте новый код у куратора.'
const freshQR=open=>open?[nextCode(),stamp()+qrLifetime]:[null,null]
function number(n,min,max,label){
  check(Number.isInteger(n)&&n>=min&&n<=max,label+' — целое число от '+min+' до '+max+'.')
  return n
}
function fields(body){
  const title=text(body.title,100,'названия')
  const theme=body.theme
  check(typeof theme==='string'&&Object.hasOwn(themes,theme),'Выберите иллюстрацию.')
  const location=body.location?text(body.location,120,'места'):''
  const description=body.description?text(body.description,1500,'описания'):''
  const starts=number(body.starts,946684800000,4102444800000,'Дата')
  const duration=number(body.duration,1,1440,'Продолжительность в минутах')
  return [title,theme,location,description,starts,duration,number(body.coins,0,10000,'Награда')]
}
function person(body){
  const part=(s,label)=>{
    const v=text(s,48,label).normalize('NFC').replace(/\s+/gu,' ')
    check(/^[\p{L}][\p{L}\p{M} .’'\-]*$/u.test(v),'Введите имя и фамилию буквами.')
    return v
  }
  const first=part(body.first,'имени'),last=part(body.last,'фамилии')
  return [first,last,alias(first+' '+last)]
}
function run(db,fn){
  db.exec('BEGIN IMMEDIATE')
  try{const result=fn();db.exec('COMMIT');return result}
  catch(e){db.exec('ROLLBACK');throw e}
}
const publicFields='title,theme,location,description,starts,duration,coins'
const coverId='(SELECT id FROM outing_covers WHERE outing=outings.id) AS cover'
const filmId='(SELECT poster FROM outing_films WHERE outing=outings.id) AS film'
export function posterBytes(key){
  if(!filmFor(key))return null
  return readFileSync(new URL('./content/cinema/'+key+'.webp',import.meta.url))
}
function movieInfo(key){
  const {title,year,director}=filmFor(key)
  return {title,year,director}
}
const curatorName='(SELECT name FROM outing_assignees a JOIN curators c ON c.id=a.curator WHERE a.outing=outings.id) AS curatorName'
function saveAssignment(db,owner,id,curator,current){
  if(current&&curator===undefined)return
  if(!db.prepare('SELECT admin FROM curators WHERE id=?').get(owner)?.admin){
    if(curator!=null&&curator!==owner)
      throw Object.assign(Error('Назначить другого куратора может только администратор.'),{status:403})
    // Keep earlier assignments intact when the organizer edits the event.
    if(current)return
    curator=owner
  }
  if(curator===undefined)return
  if(curator===null){
    db.prepare('DELETE FROM outing_assignees WHERE outing=?').run(id)
    return
  }
  check(Number.isSafeInteger(curator)&&db.prepare('SELECT 1 FROM curators WHERE id=?').get(curator),'Выберите куратора из списка.')
  db.prepare('INSERT OR REPLACE INTO outing_assignees(outing,curator) VALUES(?,?)').run(id,curator)
}
export function assignedOutings(db,curator){
  return db.prepare(`SELECT o.title,o.location,o.starts,o.duration,o.description,c.name AS organizer,
      CASE WHEN o.owner=a.curator THEN o.id END AS ownId, f.poster AS film
    FROM outing_assignees a JOIN outings o ON o.id=a.outing JOIN curators c ON c.id=o.owner
    LEFT JOIN outing_films f ON f.outing=o.id
    WHERE a.curator=?`).all(curator).map(({film,...event})=>film?{...event,film}:event)
}
function saveArtwork(db,id,body,current){
  const film=body.film===undefined&&body.theme==='cinema'&&!body.cover?current?.film:body.film
  if(film!=null){
    check(body.theme==='cinema'&&filmFor(film)&&body.cover==null,'Выберите фильм из кинотеки или свою обложку.')
    db.prepare('INSERT OR REPLACE INTO outing_films(outing,poster) VALUES(?,?)').run(id,film)
    saveCover(db,id,null)
  }else{
    if(current?.film)db.prepare('DELETE FROM outing_films WHERE outing=?').run(id)
    saveCover(db,id,body.cover)
  }
}
// The editor exports one fixed-size JPEG. Only a QR holder gets inline bytes.
function saveCover(db,id,cover){
  if(cover===undefined)return
  if(cover===null){
    db.prepare('DELETE FROM outing_covers WHERE outing=?').run(id)
    return
  }
  const invalid='Выберите другое изображение для обложки.'
  check(typeof cover==='string'&&cover.length<2000000&&cover.startsWith('data:image/jpeg;base64,'),invalid)
  const bytes=Buffer.from(cover.slice(23),'base64')
  check(bytes.length>=32&&bytes.readUInt16BE()===0xffd8&&bytes.readUInt16BE(bytes.length-2)===0xffd9,invalid)
  let frame=false,scan=false
  for(let offset=2;offset+4<=bytes.length;){
    check(bytes[offset]===255,invalid)
    const tag=bytes[offset+1],length=bytes.readUInt16BE(offset+2)
    check(length>=2&&offset+2+length<=bytes.length,invalid)
    if(tag===0xc0||tag===0xc2){
      check(!frame&&length>=11&&bytes.readUInt16BE(offset+5)===600&&bytes.readUInt16BE(offset+7)===1440,invalid)
      frame=true
    }
    if(tag===0xda){scan=frame&&length>=8&&offset+2+length<bytes.length-2;break}
    offset+=2+length
  }
  check(scan,invalid)
  db.prepare('INSERT OR REPLACE INTO outing_covers(outing,id,image) VALUES(?,?,?)').run(id,randomUUID(),bytes)
}
export function initOutings(db){
  db.exec(`CREATE TABLE IF NOT EXISTS outings(
     id TEXT PRIMARY KEY, owner INTEGER NOT NULL REFERENCES curators(id),
     title TEXT NOT NULL, theme TEXT NOT NULL, location TEXT NOT NULL, description TEXT NOT NULL,
     starts INTEGER NOT NULL, duration INTEGER NOT NULL, coins INTEGER NOT NULL,
     token TEXT UNIQUE, version INTEGER NOT NULL DEFAULT 1);
    CREATE INDEX IF NOT EXISTS outings_owner ON outings(owner,starts);
    CREATE INDEX IF NOT EXISTS outings_closing ON outings(starts+duration*60000) WHERE token IS NOT NULL;
    CREATE TABLE IF NOT EXISTS outing_assignees(
      outing TEXT PRIMARY KEY REFERENCES outings(id) ON DELETE CASCADE,
      curator INTEGER NOT NULL REFERENCES curators(id));
    CREATE INDEX IF NOT EXISTS by_assignee ON outing_assignees(curator);
    CREATE TABLE IF NOT EXISTS outing_covers(
      outing TEXT PRIMARY KEY REFERENCES outings(id) ON DELETE CASCADE,
      id TEXT UNIQUE NOT NULL, image BLOB NOT NULL);
    CREATE TABLE IF NOT EXISTS outing_films(
      outing TEXT PRIMARY KEY REFERENCES outings(id) ON DELETE CASCADE,
      poster TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS outing_scans(
      token TEXT PRIMARY KEY, outing TEXT NOT NULL REFERENCES outings(id) ON DELETE CASCADE,
      ticket TEXT NOT NULL, expires INTEGER NOT NULL);
    CREATE INDEX IF NOT EXISTS scans_expiry ON outing_scans(expires);
    CREATE TABLE IF NOT EXISTS visits(
     id TEXT PRIMARY KEY, outing TEXT NOT NULL REFERENCES outings(id),
     first TEXT NOT NULL,last TEXT NOT NULL,normalized TEXT NOT NULL,
     coins INTEGER NOT NULL,arrived INTEGER NOT NULL,
     UNIQUE(outing,normalized));`)
  if(!db.prepare("SELECT 1 FROM pragma_table_info('outings') WHERE name='qrExpires'").get())
    db.exec('ALTER TABLE outings ADD COLUMN qrExpires INTEGER')
  closeFinishedOutings(db)
  db.prepare('UPDATE outings SET qrExpires=? WHERE token IS NOT NULL AND qrExpires IS NULL').run(stamp()+qrLifetime)
}
export function closeFinishedOutings(db,now=stamp()){
  db.prepare('DELETE FROM outing_scans WHERE expires<=?').run(now)
  return db.prepare(`UPDATE outings SET token=NULL, qrExpires=NULL, version=version+1
    WHERE token IS NOT NULL AND starts+duration*60000<=?`).run(now).changes
}
function visit(db,id,body,coins){
  const [first,last,key]=person(body)
  check(!db.prepare('SELECT 1 FROM visits WHERE outing=? AND normalized=?').get(id,key),'Такое имя уже есть в списке. Для тёзки добавьте инициал отчества к имени.')
  db.prepare('INSERT INTO visits VALUES(?,?,?,?,?,?,?)').run(randomUUID(),id,first,last,key,coins,stamp())
}
export function attend(db,body){
  const {token,action}=body
  check(typeof token==='string'&&/^[a-zA-Z0-9_-]{32}$/.test(token),stale)
  if(action==='info'){
    const now=stamp()
    const event=db.prepare('SELECT '+publicFields+', '+filmId+', (SELECT image FROM outing_covers WHERE outing=outings.id) image FROM outings WHERE token=? AND qrExpires>?').get(token,now)
    check(event&&outingEnd(event)>now,stale)
    if(body.claim===true){
      // One shared ticket per QR. A screenshot cannot start a new form after expiry.
      db.prepare(`INSERT INTO outing_scans(token,outing,ticket,expires)
        SELECT token,id,?,min(qrExpires+?,starts+duration*60000) FROM outings
        WHERE token=? AND qrExpires>? ON CONFLICT(token) DO NOTHING`).run(nextCode(),formGrace,token,now)
      const scan=db.prepare('SELECT ticket FROM outing_scans WHERE token=? AND expires>?').get(token,now)
      check(scan,stale)
      event.ticket=scan.ticket
    }
    if(event.film)event.movie={...movieInfo(event.film),poster:'data:image/webp;base64,'+posterBytes(event.film).toString('base64')}
    delete event.film
    if(event.image)event.cover='data:image/jpeg;base64,'+Buffer.from(event.image).toString('base64')
    delete event.image
    return event
  }
  check(action==='join')
  return run(db,()=>{
    const now=stamp()
    let event=db.prepare('SELECT id,coins FROM outings WHERE token=? AND qrExpires>? AND starts+duration*60000>?').get(token,now,now)
    if(!event&&typeof body.ticket==='string'){
      event=db.prepare(`SELECT o.id,o.coins FROM outing_scans s JOIN outings o ON o.id=s.outing
        WHERE s.token=? AND s.ticket=? AND s.expires>? AND o.token IS NOT NULL
          AND o.starts+o.duration*60000>?`).get(token,body.ticket,now,now)
    }
    check(event,stale)
    // The visit and the new QR must commit together, even across processes.
    visit(db,event.id,body,event.coins)
    db.prepare('DELETE FROM outing_scans WHERE token=?').run(token)
    db.prepare('UPDATE outings SET token=?,qrExpires=?,version=version+1 WHERE id=?').run(...freshQR(true),event.id)
    return {ok:true,coins:event.coins}
  })
}
export function getOuting(db,owner,id,since){
  const e=db.prepare(`SELECT *, ${coverId}, ${filmId}, ${curatorName},
    (SELECT curator FROM outing_assignees WHERE outing=outings.id) AS curatorId
    FROM outings WHERE owner=? AND id=?`).get(owner,text(id,40))
  check(e,'Мероприятие не найдено в вашем кабинете.')
  const now=stamp()
  e.ended=outingEnd(e)<=now
  if(e.ended&&e.token){
    closeFinishedOutings(db)
    return getOuting(db,owner,id,since)
  }
  if(e.token&&e.qrExpires<=now){
    // Generate the replacement on demand. An idle dashboard never keeps a code valid.
    // Rotation alone does not invalidate the organizer's edits or roster operations.
    db.prepare('UPDATE outings SET token=?,qrExpires=? WHERE id=? AND token=?').run(...freshQR(true),e.id,e.token)
    return getOuting(db,owner,id,since)
  }
  if(outingRevision(e)===since)return {unchanged:true}
  if(e.film)e.movie=movieInfo(e.film)
  e.visits=db.prepare('SELECT id,first,last,coins,arrived FROM visits WHERE outing=? ORDER BY arrived DESC,rowid DESC').all(id)
  return e
}
export function changeOuting(db,owner,body){
  const {action,id}=body
  if(action==='create'){
    const uuid=randomUUID()
    return run(db,()=>{
      db.prepare('INSERT INTO outings (id,owner,'+publicFields+',token,qrExpires) VALUES(?,?,?,?,?,?,?,?,?,?,?)').run(uuid,owner,...fields(body),...freshQR(outingEnd(body)>stamp()))
      saveArtwork(db,uuid,body)
      saveAssignment(db,owner,uuid,body.curatorId)
      return getOuting(db,owner,uuid)
    })
  }
  return run(db,()=>{
    const current=getOuting(db,owner,id)
    check(body.version===current.version,'Список обновился. Проверьте последние изменения и повторите.')
    if(['edit','close','open','rotate'].includes(action))db.prepare('DELETE FROM outing_scans WHERE outing=?').run(id)
    if(action==='edit'){
      saveArtwork(db,id,body,current)
      saveAssignment(db,owner,id,body.curatorId,current)
      db.prepare('UPDATE outings SET title=?,theme=?,location=?,description=?,starts=?,duration=?,coins=?,token=?,qrExpires=? WHERE id=?').run(...fields(body),...freshQR(current.token&&outingEnd(body)>stamp()),id)
    }else if(['close','open','rotate'].includes(action)){
      check(!current.ended,'Мероприятие завершено. Чтобы открыть запись, измените время или длительность.')
      check(action==='open'?!current.token:current.token,'Статус регистрации изменился.')
      db.prepare('UPDATE outings SET token=?,qrExpires=? WHERE id=?').run(...freshQR(action!=='close'),id)
    }else if(action==='add'){
      visit(db,id,body,number(body.coins,0,10000,'Награда'))
    }else if(action==='remove'||action==='correct'){
      const v=current.visits.find(p=>p.id===body.visit)
      check(v,'Участник не найден.')
      if(action==='remove')db.prepare('DELETE FROM visits WHERE id=? AND outing=?').run(v.id,id)
      else{
        const [first,last,key]=person(body)
        check(!db.prepare('SELECT 1 FROM visits WHERE outing=? AND normalized=? AND id<>?').get(id,key,v.id),'Такое имя уже есть в списке.')
        db.prepare('UPDATE visits SET first=?,last=?,normalized=?,coins=? WHERE id=? AND outing=?').run(first,last,key,number(body.coins,0,10000,'Награда'),v.id,id)
      }
    }else check(false,'Неизвестное действие.')
    db.prepare('UPDATE outings SET version=version+1 WHERE id=?').run(id)
    return getOuting(db,owner,id)
  })
}
export function outingHistory(db,owner){
  const rows=db.prepare(`SELECT id,title,theme,${coverId},${filmId},${curatorName},starts AS date,location,duration,coins AS reward,token IS NOT NULL AS open
    FROM outings WHERE owner=? ORDER BY starts DESC`).all(owner)
  const people=db.prepare('SELECT first,last,coins,arrived FROM visits WHERE outing=? ORDER BY arrived')
  return rows.map(e=>{
    if(outingEnd(e)<=stamp())e.open=0
    const visits=people.all(e.id).map(p=>({name:p.first+' '+p.last,team:'',place:null,participation:p.coins,prize:0,coins:p.coins,arrived:p.arrived}))
    return {...e,outing:e.id,people:visits,coins:visits.reduce((n,p)=>n+p.coins,0)}
  })
}
