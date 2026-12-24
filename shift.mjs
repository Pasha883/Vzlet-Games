import {check,text} from './validate.mjs'
import {phases,initial} from './content/shift.mjs'
import {initCamps} from './camps.mjs'

const deny=(status,message)=>{throw Object.assign(Error(message),{status})}
const norm=v=>v.trim().toLowerCase().replace(/ё/g,'е').replace(/\s+/g,' ')
const dateAt=(d,i)=>new Date(Date.parse(d)+86400000*i).toISOString().slice(0,10)
function validDay(d){
  check(typeof d==='string'&&/^20\d\d-\d\d-\d\d$/.test(d)&&Number.isFinite(Date.parse(d))&&dateAt(d,0)===d,'Проверьте дату.')
  return d
}
function array(v,max=100){
  check(Array.isArray(v)&&v.length<=max,'Допускается до '+max+' записей.')
  return v
}
function unique(values){
  check(new Set(values.map(norm)).size===values.length,'Есть повторы. Для тёзок укажите фамилии.')
  return values
}
function time(t){
  check(typeof t==='string'&&(t===''||/^([01]\d|2[0-3]):[0-5]\d$/.test(t)),'Проверьте время.')
  return t
}
function names(values){
  return unique(array(values,200).map(x=>{
    const v=text(x,100,'имени')
    check(!/[+\r\n]/.test(v),'Напишите каждое имя отдельно, без знака «+».')
    return v
  }))
}
function link(v){
  const u=text(v,2048,'адреса')
  check(/^https:\/\//i.test(u)&&URL.canParse(u)&&!new URL(u).username&&!new URL(u).password,'Для материалов нужна ссылка https://')
  return u
}
function resource(key,data){
  if(/^list[0-3]$/.test(key)){
    check(array(data).length,'Добавьте хотя бы одну задачу.')
    return unique(data.map(s=>text(s,500,'задачи')))
  }
  check(Object.hasOwn(initial,key)&&key!=='pool'&&typeof data?.note==='string'&&data.note.length<=6000,'Проверьте раздел и длину объявления.')
  const result={note:data.note.trim(),links:array(data.links,40).map(row=>{
    const [label,url]=array(row,2)
    return [text(label,120,'названия'),link(url)]
  })}
  if(key==='guide')result.steps=array(data.steps,30).map(row=>{
    const [title,body,target]=array(row,3)
    check(['forms','brief','rules','psy','wifi','awards','map','checks','duties','plan','memos'].includes(target),'Проверьте переход.')
    return [text(title,120,'названия'),text(body,2000,'описания'),target]
  })
  if(key==='awards'||key==='rules'){
    check(typeof data.hidePosters==='boolean','Проверьте настройки иллюстраций.')
    result.hidePosters=data.hidePosters
  }
  return result
}
function normalizeRows(kind,rows,members){
  const assigned=new Map()
  return array(rows,120).map(row=>{
    let [title,who,hour,curator]=array(row,kind==='plan'?4:3)
    title=text(title,160,'названия')
    time(hour)
    if(kind==='duties'){
      const people=names(typeof who==='string'?who.split('+'):null)
      for(const person of people){
        const previous=assigned.get(norm(person))||[]
        check(!previous.some(t=>!t||!hour||t===hour),person+' уже дежурит в это время. Для нескольких постов задайте разное время.')
        assigned.set(norm(person),[...previous,hour])
      }
      who=people.join(' + ')
    }else{
      who=who===''?'':text(who,400,'места или группы')
      if(curator!=null){
        check(members.some(m=>m.id===curator),'Выберите куратора из состава смены.')
        return [title,who,hour,curator]
      }
    }
    return [title,who,hour]
  }).sort((a,b)=>a[2].localeCompare(b[2]))
}

function configuration(settings){
  const pool=names(settings?.names)
  const slots=array(settings?.slots,60).map(row=>{
    const [post,count,at]=array(row,3)
    check(Number.isInteger(count)&&count>=0&&count<=100,'Допускается от 0 до 100 мест на пост.')
    return [text(post,160,'поста'),count,time(at)]
  })
  unique(slots.map(([post,,at])=>post.trim()+'|'+at))
  check(pool.length&&slots.some(([,n])=>n),'Нужны имена и хотя бы одно место.')
  return {names:pool,slots}
}

// Fill only vacant places. Existing all-day assignments block all time slots.
export function distribute(week,settings,days,random=Math.random){
  check(Number.isInteger(days)&&days>=1&&days<=week.length,'Выберите от 1 до 7 дней.')
  const {names:pool,slots}=configuration(settings)
  const load=new Map(),same=new Map(),result=structuredClone(week.slice(0,days))
  let added=0
  function count(n,j){
    const who=norm(n),pair=who+'|'+norm(j)
    load.set(who,(load.get(who)||0)+1)
    same.set(pair,(same.get(pair)||0)+1)
  }
  for(const day of result)for(const [post,who] of day.rows)for(const n of who.split(' + '))count(n,post)
  for(const day of result){
    for(const [post,total,at] of slots.toSorted((a,b)=>a[2].localeCompare(b[2]))){
      const group=day.rows.filter(([title,,hour])=>norm(title)===norm(post)&&hour===at)
      const need=total-group.flatMap(r=>r[1].split(' + ')).length
      if(need<=0)continue
      const busy=new Set(day.rows.filter(([, ,t])=>!at||!t||t===at).flatMap(r=>r[1].split(' + ').map(norm)))
      const free=pool.filter(x=>!busy.has(norm(x)))
        .map(n=>[n,load.get(norm(n))||0,same.get(norm(n)+'|'+norm(post))||0,random()])
        .sort((a,b)=>a[1]-b[1]||a[2]-b[2]||a[3]-b[3])
      check(free.length>=need,day.date+' · '+post+' '+at+' — не хватает '+(need-free.length)+' чел. Добавьте кураторов или измените время.')
      const chosen=free.slice(0,need).map(x=>x[0])
      chosen.forEach(n=>count(n,post))
      added+=need
      if(group.length)group[0][1]+=' + '+chosen.join(' + ')
      else day.rows.push([post,chosen.join(' + '),at])
    }
    day.rows=normalizeRows('duties',day.rows)
  }
  return {days:result,settings:{names:pool,slots},added,loads:pool.map(n=>[n,load.get(norm(n))||0])}
}

export function initShift(db){
  db.exec(`CREATE TABLE IF NOT EXISTS shift_docs(
      id TEXT PRIMARY KEY, rev INTEGER NOT NULL, data TEXT NOT NULL, author INTEGER, updated INTEGER);
    CREATE TABLE IF NOT EXISTS shift_undo(
      id INTEGER PRIMARY KEY AUTOINCREMENT, kind TEXT UNIQUE, author TEXT NOT NULL,
      dates TEXT NOT NULL, previous TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS shift_marks(
      curator INTEGER, day TEXT, phase INTEGER, task TEXT, PRIMARY KEY(curator,day,phase,task));`)
  const camps=initCamps(db,validDay)
  const read=db.prepare('SELECT data,rev FROM shift_docs WHERE id=?')
  const write=db.prepare(`INSERT INTO shift_docs(id,rev,data,author,updated) VALUES(?,1,?,?,?)
    ON CONFLICT(id) DO UPDATE SET rev=rev+1,data=excluded.data,author=excluded.author,updated=excluded.updated`)
  function doc(key,fallback=initial[key]??[]){
    const row=read.get(key)
    return row?{rev:row.rev,data:JSON.parse(row.data)}:{rev:0,data:fallback}
  }
  const prefix=camp=>camp?'c'+camp.id+':':''
  function inRange(camp,date){
    validDay(date)
    check(camp&&date>=camp.start&&date<=camp.end,'Выберите дату в пределах смены.')
    return date
  }
  function week(camp,kind,start){
    if(!camp)return []
    inRange(camp,start)
    const length=Math.min(7,1+(Date.parse(camp.end)-Date.parse(start))/86400000)
    return Array.from({length},(_,i)=>{
      const date=dateAt(start,i),{data:rows,rev}=doc(prefix(camp)+kind+date)
      return {date,rows,rev}
    })
  }
  const scoped=key=>['plan','duties','pool'].includes(key)
  function view(user,start,campId){
    const camp=campId!=null?camps.get(user,campId):null
    validDay(start)
    if(camp)inRange(camp,start)
    const scope=prefix(camp)
    const docs=Object.fromEntries(Object.keys(initial).filter(k=>user.admin||k!=='pool').map(k=>{
      if(!scoped(k))return [k,doc(k)]
      const fallback=k==='pool'?[]:{note:'',links:[]}
      return [k,camp?doc(scope+k,fallback):{rev:0,data:fallback}]
    }))
    const marks=phases.map(()=>[])
    for(const {phase,task} of db.prepare('SELECT phase,task FROM shift_marks WHERE curator=? AND day=?').all(user.id,scope+start)){
      if(docs['list'+phase].data.includes(task))marks[phase].push(task)
    }
    const team=user.admin?(camp?.members||[]).map(r=>r.label):undefined
    const myLabel=camp?.members.find(m=>m.id===user.id)?.label
    const undo=user.admin&&camp?Object.fromEntries(db.prepare('SELECT id,kind,author,dates FROM shift_undo WHERE kind IN (?,?)').all(scope+'plan',scope+'duties')
      .map(({id,kind,author,dates})=>[kind.slice(scope.length),{id,author,dates:JSON.parse(dates)}])):undefined
    const plan=week(camp,'plan',start)
    const assigned=new Set(plan.flatMap(day=>day.rows.map(row=>row[3])))
    const planCurators=camp?.members.filter(m=>user.admin||assigned.has(m.id))||[]
    return {docs,team,myLabel,phases,marks,undo,campRev:camp?.rev,duties:week(camp,'duties',start),plan,planCurators}
  }
  function change(user,b){
    if(b.action==='camp')return camps.save(user,b)
    const camp=b.camp!=null?camps.get(user,b.camp):null
    if(camp&&b.campRev!==camp.rev)deny(409,'Даты или состав смены изменились. Обновите страницу.')
    const scope=prefix(camp)
    function checkNames(values,existing=[]){
      const roster=new Set([...camp.members.map(r=>r.label),...existing])
      for(const value of values)check(roster.has(value),'В составе смены нет куратора «'+value+'». Проверьте имя или добавьте его в состав.')
    }
    const previous=[]
    function version(key,rev){
      const current=doc(key)
      if(current.rev!==rev)deny(409,'Другой администратор уже внёс изменения. Обновите страницу и повторите.')
      return current.data
    }
    function save(key,rev,value){
      const before=version(key,rev)
      previous.push({key,rev:rev+1,before})
      write.run(key,JSON.stringify(value),user.id,Date.now())
    }
    function remember(kind,dates){
      db.prepare('INSERT OR REPLACE INTO shift_undo(kind,author,dates,previous) VALUES(?,?,?,?)')
        .run(scope+kind,user.name,JSON.stringify(dates),JSON.stringify(previous))
    }
    if(b.action==='mark'){
      const {date,phase,task,done}=b
      validDay(date)
      if(camp)inRange(camp,date)
      check(Number.isInteger(phase)&&phases[phase]&&typeof done==='boolean','Проверьте отметку.')
      const tasks=version('list'+phase,b.rev)
      check(tasks.includes(task),'Задача изменилась. Обновите страницу.')
      if(done)db.prepare('INSERT OR IGNORE INTO shift_marks VALUES(?,?,?,?)').run(user.id,scope+date,phase,task)
      else db.prepare('DELETE FROM shift_marks WHERE curator=? AND day=? AND phase=? AND task=?').run(user.id,scope+date,phase,task)
      return {done}
    }
    if(!user.admin)deny(403,'Только администратор может менять общие данные.')
    if(b.action!=='resource'||scoped(b.key))check(camp,'Сначала выберите смену.')
    if(b.action==='undo'){
      check(Number.isSafeInteger(b.id)&&['duties','plan'].includes(b.kind),'Выберите изменение.')
      const log=db.prepare('SELECT previous FROM shift_undo WHERE kind=? AND id=?').get(scope+b.kind,b.id)
      if(!log)deny(409,'График изменился. Обновите страницу.')
      for(const {key,rev,before} of JSON.parse(log.previous))save(key,rev,before)
      db.prepare('DELETE FROM shift_undo WHERE id=?').run(b.id)
    }else if(b.action==='resource'){
      check(typeof b.key==='string')
      save((scoped(b.key)?scope:'')+b.key,b.rev,resource(b.key,b.data))
    }else if(b.action==='day'){
      check(b.kind==='duties'||b.kind==='plan','Проверьте раздел.')
      const id=scope+b.kind+inRange(camp,b.date)
      const rows=normalizeRows(b.kind,b.rows,camp.members)
      if(b.kind==='duties'){
        const before=version(id,b.rev)
        const people=rows=>rows.flatMap(r=>r[1].split(' + '))
        checkNames(people(rows),people(before))
      }
      save(id,b.rev,rows)
      remember(b.kind,[b.date])
    }else if(b.action==='preview'||b.action==='publish'){
      const current=week(camp,'duties',b.date)
      version(scope+'pool',b.rev)
      const settings=configuration(b.settings)
      checkNames(settings.names)
      if(b.action==='preview'){
        check(b.days<=current.length,'Распределение выходит за даты смены.')
        return distribute(current,settings,b.days)
      }
      const days=array(b.days,7)
      check(days.length,'Пустой график.')
      // A published preview must keep the assignments on which it was based.
      check(days.length<=current.length,'График выходит за даты смены.')
      for(const [i,d] of days.entries()){
        check(d?.date===current[i].date,'Проверьте даты графика.')
        const key=scope+'duties'+d.date
        const before=version(key,d.rev),after=normalizeRows('duties',d.rows)
        checkNames(after.flatMap(r=>r[1].split(' + ')),before.flatMap(r=>r[1].split(' + ')))
        for(const [post,people,t] of before){
          const atPost=after.filter(r=>r[0]===post&&r[2]===t).flatMap(r=>r[1].split(' + '))
          check(people.split(' + ').every(n=>atPost.includes(n)),'Сохраните прежние назначения.')
        }
        save(key,d.rev,after)
      }
      save(scope+'pool',b.rev,settings)
      remember('duties',days.map(d=>d.date))
    }else check(false,'Неизвестное действие.')
    return {ok:true}
  }
  return {view,index:camps.index,assignedPlans:camps.assignedPlans,save(user,body){
    db.exec('BEGIN IMMEDIATE')
    try{
      const response=change(user,body)
      db.exec('COMMIT')
      return response
    }catch(error){db.exec('ROLLBACK');throw error}
  }}
}
