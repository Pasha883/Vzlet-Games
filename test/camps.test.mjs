import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {randomUUID} from 'node:crypto'
import {once} from 'node:events'
import {spawn} from 'node:child_process'
import {mkdtempSync,rmSync,existsSync,readdirSync,readFileSync} from 'node:fs'
import {createServer} from 'node:net'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {initShift} from '../shift.mjs'
import {initCamps} from '../camps.mjs'
import {schema,invite} from '../auth.mjs'
import {linkIcon} from '../public/link-icon.js'
import {memoTopic} from '../public/reference.js'
import {CLASSIC_CAMP_THEMES,CAMP_ART_KEYS} from '../public/programs.js'

const boss={id:1,name:'Администратор',admin:1},one={id:2,name:'Мария',admin:0},two={id:3,name:'Антон',admin:0}
const date='2026-12-17',end='2026-12-19'
const defaults={action:'camp',name:'Физика',start:date,end,members:[2]}
function setup(t){
  const db=new DatabaseSync(':memory:')
  t.after(()=>db.close())
  schema(db)
  for(const u of [boss,one,two])db.prepare("INSERT INTO curators(id,name,login,admin,salt,password) VALUES(?,?,?,?, '', '')").run(u.id,u.name,'user'+u.id,u.admin)
  const api=initShift(db)
  const a=api.save(boss,defaults).id,b=api.save(boss,{...defaults,name:'Музыка',members:[2,3]}).id
  return {api,a,b,db}
}
test('Only members and admins can see a camp, including by direct URL',t=>{
  const {api,a,b}=setup(t)
  assert.deepEqual(api.index(two).camps.map(c=>c.id),[b])
  assert.equal(api.index(two).directory,undefined)
  assert.equal(api.index(boss).camps.length,2)
  assert.throws(()=>api.view(two,date,a),{status:403})
  assert.throws(()=>api.save(two,defaults),{status:403})
  assert.throws(()=>api.save(boss,{...defaults,members:[30]}),{status:400})
  assert.throws(()=>api.save(boss,{...defaults,members:[2,2]}),{status:400})
  assert.throws(()=>api.save(boss,{...defaults,end:'2026-12-10'}),{status:400})
  api.save(boss,{...defaults,id:b,rev:1})
  assert.throws(()=>api.view(two,date,b),{status:403})
  assert.throws(()=>api.save(boss,{...defaults,id:b,rev:1}),{status:409})
})
test('Concurrent shifts on the same day have independent data, checklists, undo, links and assignments',t=>{
  const {api,a,b}=setup(t)
  const change={action:'day',camp:a,campRev:1,kind:'plan',rev:0,date,rows:[['Завтрак','Столовая','08:00']]}
  api.save(boss,change)
  api.save(boss,{...change,kind:'duties',rows:[['108','Мария','08:30']]})
  api.save(boss,{action:'resource',camp:a,campRev:1,rev:0,key:'plan',data:{note:'Только для физиков',links:[]}})
  const task=api.view(one,date,a).docs.list2.data[0]
  api.save(one,{action:'mark',camp:a,campRev:1,phase:2,task,date,rev:0,done:true})
  const view=api.view(one,date,a)
  assert.deepEqual(view.plan[0].rows,change.rows)
  assert.equal(view.duties[0].rows[0][1],view.myLabel)
  assert.deepEqual(view.marks[2],[task])
  const other=api.view(one,date,b)
  assert.deepEqual(other.plan[0].rows,[])
  assert.deepEqual(other.duties[0].rows,[])
  assert.deepEqual(other.marks[2],[])
  assert.equal(other.docs.plan.data.note,'')
  assert.deepEqual(api.view(one,date).plan,[])
  assert.throws(()=>api.save(boss,{...change,camp:undefined}),{status:400})
  assert.throws(()=>api.save(boss,{...change,camp:b,kind:'plan',action:'undo',id:api.view(boss,date,a).undo.plan.id}),{status:409})
  assert.throws(()=>api.save(boss,{...defaults,id:a,rev:1,start:'2026-12-18'}),/границами/)
})
test('Plan assignments follow the account, membership, edits and undo across shifts',t=>{
  const {api,a,b}=setup(t)
  const row=['Общее дело','Атриум','18:00']
  const change={action:'day',kind:'plan',camp:a,campRev:1,rev:0,date,rows:[[...row,one.id]]}
  for(const value of [two.id,one.name,String(one.id),0,false]){
    assert.throws(()=>api.save(boss,{...change,rows:[[...row,value]]}),/из состава/)
  }
  assert.throws(()=>api.save(one,change),{status:403})
  assert.throws(()=>api.save(boss,{...change,kind:'duties'}),{status:400})
  api.save(boss,change)
  api.save(boss,{...change,camp:b})
  assert.deepEqual(api.assignedPlans(one).map(r=>r.camp).sort(),[a,b])
  assert.equal(api.assignedPlans(boss).length,0)
  assert.equal(api.assignedPlans(two).length,0)
  assert.equal(api.view(one,date,a).planCurators[0].label,one.name)
  api.save(boss,{...change,camp:b,rev:1,rows:[[...row,two.id]]})
  assert.equal(api.assignedPlans(one).length,1)
  assert.deepEqual({...api.assignedPlans(two)[0]},{camp:b,campName:'Музыка',title:row[0],location:row[1],date,hour:row[2]})
  api.save(boss,{action:'undo',kind:'plan',camp:b,campRev:1,id:api.view(boss,date,b).undo.plan.id})
  assert.equal(api.assignedPlans(two).length,0)
  api.save(boss,{...change,camp:b,rev:3,rows:[row]})
  assert.equal(api.assignedPlans(one).length,1)
  api.save(boss,{...defaults,id:a,rev:1,members:[3]})
  assert.equal(api.assignedPlans(one).length,0)
  assert.deepEqual(api.view(two,date,a).plan[0].rows,[row])
  assert.equal(api.view(boss,date,a).undo.plan,undefined)
  api.save(boss,{...defaults,id:a,rev:2})
  assert.equal(api.assignedPlans(one).length,0)
})
test('Week limits, selection and assignment validation are enforced on both preview and publish',t=>{
  const {api,a,b}=setup(t)
  assert.equal(api.view(one,date,a).plan.length,3)
  assert.equal(api.view(one,end,b).duties.length,1)
  assert.throws(()=>api.view(one,'2026-12-22',a),{status:400})
  const post={action:'preview',camp:a,campRev:1,date,rev:0,days:2,settings:{names:['Антон'],slots:[['Пост',1,'']]}}
  assert.throws(()=>api.save(boss,post),/нет куратора/)
  post.settings.names=['Мария']
  assert.throws(()=>api.save(boss,{...post,date:end}),/даты смены/)
  const preview=api.save(boss,post)
  preview.days[1].rows[0][1]='Антон'
  assert.throws(()=>api.save(boss,{...post,action:'publish',days:preview.days}),/нет куратора/)
  assert.equal(api.view(one,date,a).duties[0].rows.length,0)
  api.save(boss,{...defaults,id:a,rev:1,members:[3]})
  assert.throws(()=>api.save(boss,post),{status:409})
})
test('Different accounts with identical names have distinct duty labels',t=>{
  const {api,db,b}=setup(t)
  db.prepare('UPDATE curators SET name=? WHERE id=?').run(one.name,two.id)
  const c=api.save(boss,{...defaults,members:[2,3]}).id
  assert.notEqual(api.view(one,date,c).myLabel,api.view(two,date,c).myLabel)
  assert.equal(api.view(one,date,b).myLabel,'Мария')
})
test('Links get service-specific pixels and legacy memos resolve into one directory',()=>{
  assert.match(linkIcon('https://t.me/abc'),/data-glyph="telegram"/)
  assert.match(linkIcon('https://web.max.ru/123'),/data-glyph="max"/)
  assert.match(linkIcon('https://example.com/'),/data-glyph="link"/)
  const folder={kind:'folder',id:1,parent:null,title:'Замечания'}
  assert.equal(memoTopic([folder],{parent:1}),'rules')
  assert.equal(memoTopic([folder],{parent:1,topic:'psy'}),'psy')
})

test('Shift programs preserve order across save and reopen, allow project-only shifts, and update rev on edit',t=>{
  const dir=mkdtempSync(join(tmpdir(),'vzlet-camps-reopen-'))
  const dbPath=join(dir,'games.sqlite')

  const ordered=['subj-physics','proj-big-challenges','subj-math','proj-space-tech']
  let campId
  let projectOnlyId
  {
    const db=new DatabaseSync(dbPath)
    try{
      schema(db)
      for(const u of [boss,one,two])db.prepare("INSERT INTO curators(id,name,login,admin,salt,password) VALUES(?,?,?,?, '', '')").run(u.id,u.name,'user'+u.id,u.admin)
      const api=initShift(db)
      campId=api.save(boss,{...defaults,name:'Зимняя смена',theme:'astronomy',programs:ordered}).id
      projectOnlyId=api.save(boss,{...defaults,name:'Проектная школа',theme:'project-lab',members:[2,3],programs:['proj-big-challenges','proj-project-school']}).id
      assert.deepEqual(api.index(boss).camps.find(c=>c.id===campId).programs,ordered)
      assert.deepEqual(api.index(one).camps.find(c=>c.id===projectOnlyId).programs,['proj-big-challenges','proj-project-school'])
    }finally{db.close()}
  }

  // Reopen the SQLite file in a fresh connection and verify order and rev
  const db2=new DatabaseSync(dbPath)
  t.after(()=>{
    db2.close()
    rmSync(dir,{recursive:true,force:true})
  })
  const api2=initShift(db2)
  const campsApi2=initCamps(db2,d=>d)
  const reopened=api2.index(one).camps.find(c=>c.id===campId)
  assert.deepEqual(reopened.programs,ordered)
  assert.equal(reopened.theme,'astronomy')
  assert.equal(reopened.rev,1)
  assert.deepEqual(campsApi2.get(boss,campId).programs,ordered)

  // Edit one subject -> updates camp_programs and increments rev
  const updated=['subj-physics','proj-big-challenges','subj-astronomy','proj-space-tech']
  api2.save(boss,{...defaults,id:campId,rev:1,name:'Зимняя смена',theme:'astronomy',programs:updated})
  const afterEdit=campsApi2.get(boss,campId)
  assert.equal(afterEdit.rev,2)
  assert.deepEqual(afterEdit.programs,updated)

  // Concurrent edit conflict with stale rev -> 409 and camp_programs untouched
  assert.throws(()=>api2.save(boss,{...defaults,id:campId,rev:1,name:'Перезапись',theme:'lake',programs:['subj-math']}),{status:409})
  const afterConflict=campsApi2.get(boss,campId)
  assert.equal(afterConflict.rev,2)
  assert.equal(afterConflict.name,'Зимняя смена')
  assert.equal(afterConflict.theme,'astronomy')
  assert.deepEqual(afterConflict.programs,updated)
})

test('Old DB without camp_programs opens cleanly and legacy camps return empty programs array',t=>{
  const db=new DatabaseSync(':memory:')
  t.after(()=>db.close())
  schema(db)
  db.exec(`CREATE TABLE camps(
      id INTEGER PRIMARY KEY, name TEXT NOT NULL, start TEXT NOT NULL, end TEXT NOT NULL,
      theme TEXT NOT NULL, rev INTEGER NOT NULL DEFAULT 1, CHECK(start<=end));
    CREATE TABLE camp_members(
      camp INTEGER NOT NULL REFERENCES camps(id), curator INTEGER NOT NULL REFERENCES curators(id),
      label TEXT NOT NULL, PRIMARY KEY(camp,curator));
    INSERT INTO curators(id,name,login,admin,salt,password) VALUES(1,'Администратор','boss',1,'',''),(2,'Мария','maria',0,'','');
    INSERT INTO camps(id,name,start,end,theme,rev) VALUES(10,'Архивная смена','2026-12-17','2026-12-19','lake',3);
    INSERT INTO camp_members(camp,curator,label) VALUES(10,2,'Мария');`)

  const api=initShift(db)
  const campsApi=initCamps(db,d=>d)
  const legacy=api.index(one).camps.find(c=>c.id===10)
  assert.ok(legacy)
  assert.deepEqual(legacy.programs,[])
  assert.deepEqual(campsApi.get(boss,10).programs,[])

  // Legacy camp can be edited afterwards
  api.save(boss,{action:'camp',id:10,rev:3,name:'Архивная смена',start:'2026-12-17',end:'2026-12-19',theme:'snow',members:[2],programs:['subj-math']})
  assert.deepEqual(campsApi.get(boss,10).programs,['subj-math'])
  assert.equal(campsApi.get(boss,10).rev,4)
})

test('Old client compatibility, subjects/projects fallback, validation errors and independent name/theme edits',t=>{
  const {api,a,db}=setup(t)
  const campsApi=initCamps(db,d=>d)

  // Save initial programs
  api.save(boss,{...defaults,id:a,rev:1,programs:['subj-math','proj-big-challenges']})
  assert.deepEqual(campsApi.get(boss,a).programs,['subj-math','proj-big-challenges'])

  // Omitting programs/subjects/projects preserves existing camp_programs
  api.save(boss,{...defaults,id:a,rev:2,name:'Физика и математика',theme:'violet'})
  let current=campsApi.get(boss,a)
  assert.equal(current.rev,3)
  assert.equal(current.name,'Физика и математика')
  assert.equal(current.theme,'violet')
  assert.deepEqual(current.programs,['subj-math','proj-big-challenges'])

  // Independent cover & name edits preserve programs
  api.save(boss,{...defaults,id:a,rev:3,name:'Новое имя',theme:'violet'})
  assert.equal(campsApi.get(boss,a).theme,'violet')
  assert.deepEqual(campsApi.get(boss,a).programs,['subj-math','proj-big-challenges'])

  api.save(boss,{...defaults,id:a,rev:4,name:'Новое имя',theme:'peach'})
  assert.equal(campsApi.get(boss,a).name,'Новое имя')
  assert.equal(campsApi.get(boss,a).theme,'peach')
  assert.deepEqual(campsApi.get(boss,a).programs,['subj-math','proj-big-challenges'])

  // Explicit empty programs: [] clears camp_programs
  api.save(boss,{...defaults,id:a,rev:5,name:'Новое имя',theme:'peach',programs:[]})
  assert.deepEqual(campsApi.get(boss,a).programs,[])

  // subjects / projects fallback works and rejects mismatched kind
  api.save(boss,{...defaults,id:a,rev:6,name:'Новое имя',theme:'peach',subjects:['subj-physics'],projects:['proj-space-tech']})
  assert.deepEqual(campsApi.get(boss,a).programs,['subj-physics','proj-space-tech'])
  assert.throws(()=>api.save(boss,{...defaults,id:a,rev:7,name:'Новое имя',subjects:['proj-space-tech']}),{status:400})
  assert.throws(()=>api.save(boss,{...defaults,id:a,rev:7,name:'Новое имя',projects:['subj-physics']}),{status:400})

  // null or non-array programs / subjects / projects throw 400 without mutating DB
  for(const bad of [
    {programs:null},
    {programs:'subj-math'},
    {programs:{}},
    {subjects:null},
    {projects:null},
    {subjects:'subj-math'},
    {projects:123},
    {programs:['unknown-program-id']},
    {programs:[123]},
    {programs:['subj-math','subj-math']},
    {programs:Array.from({length:201},(_,i)=>'id-'+i)},
    {theme:'unknown-theme',programs:['subj-math']},
    {theme:'',programs:['subj-math']}
  ]){
    assert.throws(()=>api.save(boss,{...defaults,id:a,rev:7,name:'Не должно сохраниться',...bad}),{status:400})
  }
  const unchanged=campsApi.get(boss,a)
  assert.equal(unchanged.rev,7)
  assert.equal(unchanged.name,'Новое имя')
  assert.deepEqual(unchanged.programs,['subj-physics','proj-space-tech'])

  // Classic themes and all CAMP_ART_KEYS are accepted
  for(const theme of [...CLASSIC_CAMP_THEMES,...CAMP_ART_KEYS]){
    const r=campsApi.get(boss,a).rev
    api.save(boss,{...defaults,id:a,rev:r,theme,programs:['subj-physics']})
    assert.equal(campsApi.get(boss,a).theme,theme)
  }

  // Permissions: curator cannot create or edit even their own camp
  assert.throws(()=>api.save(one,{...defaults,programs:['subj-math']}),{status:403})
  assert.throws(()=>api.save(one,{...defaults,id:a,rev:campsApi.get(boss,a).rev,programs:[]}),{status:403})
})

async function freePort(){
  return await new Promise((resolve,reject)=>{
    const s=createServer()
    s.listen(0,'127.0.0.1',()=>{
      const {port}=s.address()
      s.close(err=>err?reject(err):resolve(port))
    })
  })
}

test('HTTP keeps retired portal features offline and limits attendance and stats by role',async t=>{
  const dataDir=mkdtempSync(join(tmpdir(),'vzlet-http-'))
  const port=await freePort()
  const baseUrl=`http://127.0.0.1:${port}`
  const proc=spawn(process.execPath,['server.mjs'],{
    cwd:process.cwd(),
    env:{...process.env,HOST:'127.0.0.1',PORT:String(port),GAMES_DATA:dataDir},
    stdio:['ignore','pipe','pipe']
  })
  let db
  t.after(async ()=>{
    try{db?.close()}catch{}
    if(proc.exitCode===null&&proc.signalCode===null){
      proc.kill('SIGKILL')
      await Promise.race([once(proc,'exit'),new Promise(r=>setTimeout(r,2000))])
    }
    proc.stdout?.destroy()
    proc.stderr?.destroy()
    rmSync(dataDir,{recursive:true,force:true})
  })

  await new Promise((resolve,reject)=>{
    let logs=''
    const timer=setTimeout(()=>reject(new Error('Server startup timeout: '+logs)),8000)
    proc.stdout.on('data',chunk=>{
      logs+=chunk
      if(logs.includes('http://localhost:'+port)){clearTimeout(timer);resolve()}
    })
    proc.stderr.on('data',chunk=>{logs+=chunk})
    proc.on('exit',code=>{clearTimeout(timer);reject(new Error(`Server exited ${code}: ${logs}`))})
  })

  // Seed admin invite directly in GAMES_DATA/games.sqlite then close connection
  db=new DatabaseSync(join(dataDir,'games.sqlite'))
  const adminInv=invite(db,null)
  db.close()
  db=null
  assert.ok(adminInv.code)

  async function postJson(path,body,cookieHeader=''){
    const res=await fetch(baseUrl+path,{
      method:'POST',
      headers:{
        'Content-Type':'application/json',
        ...(cookieHeader?{Cookie:cookieHeader}:{})
      },
      body:JSON.stringify(body)
    })
    const setCookie=res.headers.get('set-cookie')
    const data=await res.json()
    return {status:res.status,data,cookie:setCookie?setCookie.split(';')[0]:''}
  }
  async function getJson(path,cookieHeader=''){
    const res=await fetch(baseUrl+path,{headers:cookieHeader?{Cookie:cookieHeader}:{}})
    const data=await res.json()
    return {status:res.status,data}
  }

  const regAdmin=await postJson('/api/auth/register',{
    login:'admin_http',name:'Администратор HTTP',password:randomUUID(),invite:adminInv.code
  })
  assert.equal(regAdmin.status,200)
  const adminCookie=regAdmin.cookie

  const invRes=await postJson('/api/invites',{action:'issue'},adminCookie)
  assert.equal(invRes.status,200)
  const regCurator=await postJson('/api/auth/register',{
    login:'curator_http',name:'Куратор HTTP',password:randomUUID(),invite:invRes.data.code
  })
  assert.equal(regCurator.status,200)
  const curatorCookie=regCurator.cookie
  const curatorId=regCurator.data.user.id
  assert.equal((await getJson('/api/outing-curators')).status,401)
  assert.equal((await getJson('/api/outing-curators',curatorCookie)).status,403)
  const roster=await getJson('/api/outing-curators',adminCookie)
  assert.equal(roster.status,200)
  assert.ok(roster.data.some(p=>p.id===curatorId))
  const unauthorized=await postJson('/api/outing',{action:'create',title:'Клуб',theme:'clay',starts:Date.now(),
    duration:45,coins:3,curatorId:regAdmin.data.user.id},curatorCookie)
  assert.equal(unauthorized.status,403)

  for(const cookie of [adminCookie,curatorCookie]){
    for(const url of ['/api/shift','/api/shifts?personal=1','/api/shift/maps.js','/api/library','/api/library/1/archive','/api/files/1']){
      assert.equal((await getJson(url,cookie)).status,404)
    }
    for(const url of ['/api/shift','/api/library','/api/upload']){
      assert.equal((await postJson(url,{},cookie)).status,404)
    }
  }
  const created=await postJson('/api/outing',{action:'create',title:'Киноклуб',theme:'cinema',location:'Зал',
    starts:Date.now(),duration:45,coins:3,curatorId},adminCookie)
  assert.equal(created.status,200)
  const {token,id}=created.data
  const visit={action:'join',token,first:'Анна',last:'Иванова'}
  assert.equal((await postJson('/api/attend',visit)).status,200)
  assert.equal((await postJson('/api/attend',visit)).status,400)
  const own=(await getJson('/api/cabinet',adminCookie)).data
  assert.equal(own.outings[0].people.length,1)
  assert.equal(own.outings[0].coins,3)
  assert.equal(own.counts,undefined)
  const other=(await getJson('/api/cabinet',curatorCookie)).data
  assert.equal(other.assigned[0].title,'Киноклуб')
  assert.equal(other.outings.length,0)
  assert.doesNotMatch(JSON.stringify(other.assigned),/Иванова|token|visits/)
  assert.notEqual((await getJson('/api/outing?id='+id,curatorCookie)).status,200)
  const shared=(await getJson('/api/activities',adminCookie)).data.events
  assert.equal(shared.length,1)
  assert.deepEqual((await getJson('/api/activities?scope=all',curatorCookie)).data.events,[])
  assert.equal((await getJson('/api/activities?roster='+shared[0].id,curatorCookie)).status,404)

  // Check image/gif MIME mapping in server.mjs and real HTTP response if M3 GIFs are present
  const serverSource=readFileSync(new URL('../server.mjs',import.meta.url),'utf8')
  assert.match(serverSource,/\.gif['"]?\s*:\s*['"]image\/gif['"]/)
  const mediaDir=join(process.cwd(),'public','media','programs')
  if(existsSync(mediaDir)){
    const gifs=readdirSync(mediaDir).filter(f=>f.endsWith('.gif'))
    if(gifs.length>0){
      const gifRes=await fetch(`${baseUrl}/media/programs/${gifs[0]}`)
      assert.equal(gifRes.status,200)
      assert.equal(gifRes.headers.get('content-type'),'image/gif')
      const bytes=Buffer.from(await gifRes.arrayBuffer())
      assert.match(bytes.subarray(0,6).toString('ascii'),/^GIF8[79]a$/)
    }
  }else{
    const missingGif=await fetch(`${baseUrl}/media/programs/nonexistent.gif`)
    assert.equal(missingGif.status,404)
  }
})
