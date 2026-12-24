import {createServer} from 'node:http'
import {randomInt} from 'node:crypto'
import {networkInterfaces} from 'node:os'
import {DatabaseSync} from 'node:sqlite'
import {mkdirSync,readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {join,extname,resolve} from 'node:path'
import {check,create,expire,move,view,claim,publicResults,hallCue} from './engine.mjs'
import {schema,account,auth,manageInvites} from './auth.mjs'
import {refreshLuckNames} from './content/fun.mjs'
import {library} from './library.mjs'
import {activities} from './activities.mjs'
import {initCabinet,dashboard,getTemplate,saveTemplate,builtin,drawnGame,pool,recentResults} from './cabinet.mjs'

function selectedGame(db,owner,body){
  if(body.templateId)return getTemplate(db,owner,body.templateId)
  if(body.plan!=null)return drawnGame(body.kind,body.plan)
  if(body.round!=null)return builtin(body.kind,false,body.round)
  return null
}

const base=fileURLToPath(new URL('.',import.meta.url))
const port=Number(process.env.PORT||32148)
const publicOrigin=process.env.PUBLIC_URL ? new URL(process.env.PUBLIC_URL).origin : null
const dir=process.env.GAMES_DATA||join(base,'data')
mkdirSync(dir,{recursive:true})
const db=new DatabaseSync(join(dir,'games.sqlite'))
db.exec('CREATE TABLE IF NOT EXISTS rooms(code TEXT PRIMARY KEY, data TEXT NOT NULL)')
schema(db)
initCabinet(db)
const catalog=library(db,dir)
const read=db.prepare('SELECT data FROM rooms WHERE code=?')
const write=db.prepare('INSERT OR REPLACE INTO rooms(code,data) VALUES(?,?)')
const listeners=new Map()
const transitionTimers=new Map()
const creationCounts=new Map()
const authCounts=new Map()
setInterval(()=>{creationCounts.clear();authCounts.clear()},60000).unref()
const networks=publicOrigin?[]:Object.entries(networkInterfaces()).sort(([a],[b])=>Number(/VPN|virtual|docker/i.test(a))-Number(/VPN|virtual|docker/i.test(b)))
  .flatMap(([,list])=>list.filter(n=>!n.internal&&n.family==='IPv4').map(n=>'http://'+n.address+':'+port))
// Advance animated transitions even when no client is polling.
// Always re-read the room so a delayed callback cannot restore an obsolete state.
function scheduleTransition({code,phase,current}){
  if(phase!=='selecting'&&phase!=='handoff'&&phase!=='modifier'&&phase!=='spinning'){
    if(transitionTimers.has(code)){
      clearTimeout(transitionTimers.get(code))
      transitionTimers.delete(code)
    }
    return
  }
  if(transitionTimers.has(code))return
  const timer=setTimeout(()=>{
    transitionTimers.delete(code)
    get(code)
  },Math.max(1,current.until-Date.now()))
  transitionTimers.set(code,timer)
}
function save(r,cue){
  write.run(r.code,JSON.stringify(r))
  scheduleTransition(r)
  const sound=cue?'event: cue\ndata: '+JSON.stringify({name:cue,version:r.version})+'\n\n':''
  const update='data: '+r.version+'\n\n'+sound
  for(const res of listeners.get(r.code)||[])res.write(update)
}
function get(code) {
  check(/^\d{6}$/.test(code),'Введите шесть цифр кода')
  const row=read.get(code)
  check(row,'Комната не найдена. Проверьте код.')
  const r=refreshLuckNames(JSON.parse(row.data))
  const intro=r.phase==='selecting'||r.phase==='spinning'
  if(expire(r))save(r,intro&&hallCue(r,'open'))
  else scheduleTransition(r)
  return r
}
setInterval(()=>{
  for(const [code,set] of listeners) {
    get(code)
    for(const res of set)res.write(': check\n\n')
  }
},5000).unref()
const types={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.woff2':'font/woff2','.svg':'image/svg+xml','.txt':'text/plain','.webp':'image/webp','.mp3':'audio/mpeg'}
const server=createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store')
  res.setHeader('X-Content-Type-Options','nosniff')
  res.setHeader('Referrer-Policy','no-referrer')
  res.setHeader('Content-Security-Policy',"default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'")
  const json=(body,status=200)=>{
    res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'})
    res.end(JSON.stringify(body))
  }
  try{
    const url=new URL(req.url,'http://localhost')
    const path=url.pathname
    if(!path.startsWith('/api/')){
      const root=join(base,'public')
      const file=resolve(root,'.'+(path==='/'?'/index.html':path))
      const mime=types[extname(file)]
      if(!mime||!file.startsWith(root+'/')&&!file.startsWith(root+'\\'))return json({error:'Нет файла'},404)
      const content=readFileSync(file)
      res.writeHead(200,{'Content-Type':mime,'Cache-Control':mime==='font/woff2'?'public, max-age=2592000':path.startsWith('/media/')?'public, max-age=86400':'no-cache'})
      res.end(content)
      return
    }
    const key=req.headers['x-key']||''
    const post=req.method==='POST'
    const client=publicOrigin&&req.socket.remoteAddress==='127.0.0.1' ?
      req.headers['x-forwarded-for']?.split(',').at(-1).trim()||'localhost' : req.socket.remoteAddress
    let body={}
    if(post){
      check(req.headers['sec-fetch-site']!=='cross-site','Откройте игру на сайте.')
      if(publicOrigin&&req.headers.origin)check(req.headers.origin===publicOrigin,'Используйте основной адрес игры.')
      if(path==='/api/upload'){
        const user=account(db,req)
        if(!user)return json({error:'Войдите в кабинет.'},401)
        return json(await catalog.upload(req,user))
      }
      check(req.headers['content-type']==='application/json','Неверный формат')
      let raw=''
      req.setEncoding('utf8')
      const limit=path==='/api/template'||path==='/api/library'?200000:10000
      for await(const part of req){raw+=part;check(raw.length<limit,'Слишком большой объём данных.')}
      try{body=JSON.parse(raw)}catch{return json({error:'Некорректный запрос.'},400)}
      check(body&&typeof body==='object'&&!Array.isArray(body))
    }
    if(path.startsWith('/api/auth/')&&post){
      const action=path.split('/').at(-1)
      if(action!=='logout'){
        const n=authCounts.get(client)||0
        if(n>=20)return json({error:'Повторите вход через минуту.'},429)
        authCounts.set(client,n+1)
      }
      return json(await auth(db,req,res,action,body,Boolean(publicOrigin?.startsWith('https:'))))
    }
    const user=account(db,req)
    if(path==='/api/pool'&&req.method==='GET')return json(pool(url.searchParams.get('kind')))
    if(path==='/api/me')return json({user:user||null})
    if(path==='/api/results'&&req.method==='GET'){
      const room=url.searchParams.get('code')
      if(room!==null)return json(publicResults(get(room)))
      return json({recent:user?recentResults(db,user.id):[]})
    }
    if(!['/api/view','/api/events','/api/move'].includes(path)&&!user)
      return json({error:'Войдите в кабинет куратора.'},401)
    if(path==='/api/library')return json(post?catalog.save(user,body):catalog.list())
    if(path==='/api/activities')return json(activities(db,process.env.EVENTS_FEED,url.searchParams.get('roster')))
    if(path.startsWith('/api/files/')&&['GET','HEAD'].includes(req.method))return catalog.stream(req,res,path.slice(11))
    if(path==='/api/cabinet')return json(dashboard(db,user))
    if(path==='/api/pack'&&post)return json(drawnGame(body.kind,body.plan))
    if(path==='/api/pack')return json(builtin(url.searchParams.get('kind'),url.searchParams.get('bank')==='1',url.searchParams.get('round')))
    if(path==='/api/template')return json(post?saveTemplate(db,user.id,body):getTemplate(db,user.id,url.searchParams.get('id')))
    if(path==='/api/invites')return json(manageInvites(db,user,body.action,body.id))
    if(path==='/api/create'&&post){
      if(publicOrigin){
        const count=creationCounts.get(client)||0
        if(count>=30)return json({error:'Слишком много новых комнат. Повторите через минуту.'},429)
        creationCounts.set(client,count+1)
      }
      let code
      for(let attempt=0;attempt<32;attempt++){
        const candidate=String(randomInt(100000,1000000))
        if(!read.get(candidate)){code=candidate;break}
      }
      if(!code)return json({error:'Нет свободного кода. Повторите позже.'},503)
      const template=selectedGame(db,user.id,body)
      const r=create(code,template?.kind||body.kind,user.id,template)
      save(r)
      return json({code})
    }
    const code=url.searchParams.get('code')||''
    const r=get(code)
    if(path==='/api/claim'&&post){
      check(!r.owner&&key===r.host,'Подключить можно только свою старую комнату.')
      claim(r,user.id)
      r.version++
      save(r)
      return json({code})
    }
    const asHost=r.owner&&r.owner===user?.id&&req.headers['x-host-view']==='1'
    const actor=asHost?r.host:r.owner&&key===r.host?'':key
    if(path==='/api/events'){
      res.writeHead(200,{'Content-Type':'text/event-stream','X-Accel-Buffering':'no'})
      if(!listeners.has(code))listeners.set(code,new Set())
      const set=listeners.get(code)
      set.add(res)
      res.on('close',()=>{set.delete(res);if(!set.size)listeners.delete(code)})
      res.write('retry: 1500\ndata: '+r.version+'\n\n')
      return
    }
    if(path==='/api/move'&&post){
      const template=asHost&&body.action==='new'?selectedGame(db,user.id,body):null
      const newKey=move(r,actor,template?{...body,kind:template.kind}:body,template)
      r.version++
      save(r,hallCue(r,body.action))
      return json({key:newKey})
    }
    if(path==='/api/view'){
      const state=view(r,actor)
      if(publicOrigin)state.publicOrigin=publicOrigin
      else if(state.host)state.origins=networks
      return json(state)
    }
    json({error:'Не найдено'},404)
  }catch(e){
    if(e.code==='ENOENT')return json({error:'Не найдено'},404)
    if(!e.status)console.error(e)
    json({error:e.status?e.message:'Ошибка сервера'},e.status||500)
  }
})
server.listen(port,process.env.HOST||'0.0.0.0',()=>{
  console.log('Взлёт — http://localhost:'+port,networks)
})
