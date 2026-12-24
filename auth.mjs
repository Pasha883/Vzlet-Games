import {createHash,randomBytes,scrypt,timingSafeEqual} from 'node:crypto'
import {promisify} from 'node:util'
import {check,text} from './validate.mjs'

const kdf=promisify(scrypt)
const digest=value=>createHash('sha256').update(value).digest('hex')
const day=86400000
const cookie='vz_curator'
function sessionId(req){
  const token=(req.headers.cookie||'').split(';').map(x=>x.trim()).find(s=>s.startsWith(cookie+'='))
  return digest(token?.slice(cookie.length+1)||'')
}
const inviteHash=value=>digest(value.trim().replace(/[\s-]/g,'').toUpperCase())
export function schema(db){
  db.exec(`
    CREATE TABLE IF NOT EXISTS curators(
      id INTEGER PRIMARY KEY, login TEXT NOT NULL UNIQUE, name TEXT NOT NULL,
      salt TEXT NOT NULL, password TEXT NOT NULL, admin INTEGER NOT NULL DEFAULT 0);
    CREATE TABLE IF NOT EXISTS sessions(
      hash TEXT PRIMARY KEY, curator INTEGER NOT NULL REFERENCES curators(id), expires INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS invitations(
      id INTEGER PRIMARY KEY, hash TEXT NOT NULL UNIQUE, admin INTEGER NOT NULL,
      issuer INTEGER, created INTEGER NOT NULL, expires INTEGER NOT NULL, used INTEGER, revoked INTEGER);
  `)
}
export function invite(db,issuer=null,hash=null){
  const code=randomBytes(12).toString('hex').toUpperCase().match(/.{4}/g).join('-')
  const now=Date.now(), expires=now+7*day
  check(!hash||/^[0-9a-f]{64}$/.test(hash),'Нужен SHA-256 кода')
  const record=db.prepare('INSERT INTO invitations(hash,admin,issuer,created,expires) VALUES(?,?,?,?,?)')
    .run(hash||inviteHash(code),issuer?0:1,issuer,now,expires)
  return {code:hash?null:code,id:record.lastInsertRowid,expires}
}
export function account(db,req){
  return db.prepare('SELECT c.id,c.name,c.login,c.admin FROM sessions s JOIN curators c ON c.id=s.curator WHERE s.hash=? AND s.expires>?').get(sessionId(req),Date.now())
}
let computing=0
async function derive(password,salt){
  check(computing<4,'Сервер занят, повторите вход через несколько секунд.')
  computing++
  try{return await kdf(password,salt,64,{N:32768,r:8,p:3,maxmem:64*1024*1024})}
  finally{computing--}
}
export async function auth(db,req,res,action,body,secure){
  const set=(token,maxAge)=>res.setHeader('Set-Cookie',cookie+'='+token+'; Path=/; HttpOnly; SameSite=Lax; Max-Age='+maxAge+(secure?'; Secure':''))
  const clear=()=>db.prepare('DELETE FROM sessions WHERE hash=? OR expires<=?').run(sessionId(req),Date.now())
  if(action==='logout'){clear();set('',0);return {user:null}}
  check(['login','register'].includes(action))
  const login=text(body.login,40,'логина').toLowerCase()
  check(/^[\p{L}\p{N}_.-]{3,40}$/u.test(login),'Логин от 3 до 40 знаков. Подойдут буквы, цифры, точка, дефис и подчёркивание.')
  check(typeof body.password==='string'&&body.password.length>=8&&body.password.length<=128,'Пароль от 8 до 128 символов.')
  let id
  if(action==='register'){
    const name=text(body.name,48,'имени')
    const hash=inviteHash(text(body.invite,64,'приглашения'))
    const valid=()=>db.prepare('SELECT id,admin FROM invitations WHERE hash=? AND used IS NULL AND revoked IS NULL AND expires>?').get(hash,Date.now())
    const error='Код не найден, уже использован или истёк.'
    check(valid(),error)
    const salt=randomBytes(16).toString('hex')
    const password=(await derive(body.password,salt)).toString('hex')
    db.exec('BEGIN IMMEDIATE')
    try{
      const inv=valid()
      check(inv,error)
      check(!db.prepare('SELECT id FROM curators WHERE login=?').get(login),'Логин занят. Выберите другой.')
      id=db.prepare('INSERT INTO curators(login,name,salt,password,admin) VALUES(?,?,?,?,?)').run(login,name,salt,password,inv.admin).lastInsertRowid
      db.prepare('UPDATE invitations SET used=? WHERE id=?').run(id,inv.id)
      db.exec('COMMIT')
    }catch(e){db.exec('ROLLBACK');throw e}
  }else{
    const found=db.prepare('SELECT id,password,salt FROM curators WHERE login=?').get(login)
    const result=await derive(body.password,found?.salt||randomBytes(16).toString('hex'))
    check(found&&timingSafeEqual(result,Buffer.from(found.password,'hex')),'Логин или пароль не подошёл.')
    id=found.id
  }
  clear()
  const token=randomBytes(32).toString('hex')
  db.prepare('INSERT INTO sessions(hash,curator,expires) VALUES(?,?,?)').run(digest(token),id,Date.now()+30*day)
  set(token,30*day/1000)
  return {user:db.prepare('SELECT id,name,login,admin FROM curators WHERE id=?').get(id)}
}
export function manageInvites(db,user,action,id){
  check(user.admin,'Только для администратора.')
  if(action==='issue')return invite(db,user.id)
  if(action==='revoke'){
    check(Number.isInteger(id)&&db.prepare('UPDATE invitations SET revoked=? WHERE id=? AND issuer=? AND used IS NULL AND revoked IS NULL').run(Date.now(),id,user.id).changes,'Код уже недоступен.')
  }
  return db.prepare('SELECT id,created,expires,used IS NOT NULL AS used,revoked FROM invitations WHERE issuer=? ORDER BY id DESC LIMIT 100').all(user.id)
}
