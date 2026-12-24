import {check,text} from './validate.mjs'
import {CLASSIC_CAMP_THEMES,CAMP_ART_KEYS,PROGRAM_IDS,PROGRAMS_BY_ID} from './public/programs.js'

const deny=(status,message)=>{throw Object.assign(Error(message),{status})}
const normalize=name=>name.trim().toLowerCase().replace(/ё/g,'е').replace(/\s+/g,' ')
const ALLOWED_THEMES=new Set([...CLASSIC_CAMP_THEMES,...CAMP_ART_KEYS])
const select=`SELECT id,name,start,end,theme,rev FROM camps`
export function initCamps(db,validDay){
  db.exec(`CREATE TABLE IF NOT EXISTS camps(
    id INTEGER PRIMARY KEY, name TEXT NOT NULL, start TEXT NOT NULL, end TEXT NOT NULL,
    theme TEXT NOT NULL, rev INTEGER NOT NULL DEFAULT 1, CHECK(start<=end));
    CREATE TABLE IF NOT EXISTS camp_members(
    camp INTEGER NOT NULL REFERENCES camps(id), curator INTEGER NOT NULL REFERENCES curators(id),
    label TEXT NOT NULL, PRIMARY KEY(camp,curator));
    CREATE INDEX IF NOT EXISTS by_curator ON camp_members(curator,camp);
    CREATE TABLE IF NOT EXISTS camp_programs(
    camp INTEGER NOT NULL REFERENCES camps(id) ON DELETE CASCADE,
    program TEXT NOT NULL,
    pos INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY(camp,program));
    CREATE INDEX IF NOT EXISTS by_program ON camp_programs(program,camp);`)
  const members=db.prepare('SELECT curator AS id,label FROM camp_members WHERE camp=? ORDER BY label,curator')
  const insertMember=db.prepare('INSERT INTO camp_members(camp,curator,label) VALUES(?,?,?)')
  const programsStmt=db.prepare('SELECT program FROM camp_programs WHERE camp=? ORDER BY pos,program')
  const insertProgram=db.prepare('INSERT INTO camp_programs(camp,program,pos) VALUES(?,?,?)')
  const campPrograms=campId=>programsStmt.all(campId).map(r=>r.program)
  const access=db.prepare('SELECT 1 FROM camp_members WHERE camp=? AND curator=?')
  const find=db.prepare(select+' WHERE id=?')
  const list=db.prepare(select+' WHERE ?=1 OR id IN (SELECT camp FROM camp_members WHERE curator=?) ORDER BY start,id')
  function roster(){
    return db.prepare('SELECT id,name,login,admin FROM curators ORDER BY name,id').all()
  }
  function get(user,id){
    check(Number.isSafeInteger(id)&&id>0,'Выберите смену.')
    const camp=find.get(id)
    if(!camp||!user.admin&&!access.get(id,user.id))deny(403,'Смена недоступна. Откройте список своих смен.')
    return {...camp,members:members.all(id),programs:campPrograms(id)}
  }
  function index(user){
    const today=new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Moscow'})
    const camps=list.all(user.admin?1:0,user.id).map(c=>{
      const team=members.all(c.id)
      const status=c.end<today?'past':c.start>today?'future':'active'
      return {...c,status,size:team.length,members:user.admin?team.map(m=>m.id):undefined,programs:campPrograms(c.id)}
    })
    // Within a status show active first, then the closest upcoming or most recent past shift.
    const rank={active:0,future:1,past:2}
    camps.sort((a,b)=>rank[a.status]-rank[b.status]||(a.status==='past'?b.end.localeCompare(a.end):a.start.localeCompare(b.start)))
    return {camps,today,directory:user.admin?roster():undefined}
  }
  // Read the current plan directly so copying a day, edits and undo all agree.
  const personal=db.prepare(`SELECT c.id AS camp, c.name AS campName, substr(d.id,-10) AS date,
      json_extract(r.value,'$[0]') AS title, json_extract(r.value,'$[1]') AS location,
      json_extract(r.value,'$[2]') AS hour
    FROM camp_members m JOIN camps c ON c.id=m.camp
    JOIN shift_docs d ON d.id BETWEEN 'c'||c.id||':plan'||c.start AND 'c'||c.id||':plan'||c.end
    CROSS JOIN json_each(d.data) r
    WHERE m.curator=? AND json_extract(r.value,'$[3]')=m.curator`)
  function assignedPlans(user){
    return personal.all(user.id)
  }
  function clearRemoved(id,ids,author){
    const prefix='c'+id+':plan'
    const days=db.prepare('SELECT id,data FROM shift_docs WHERE id GLOB ?').all(prefix+'????-??-??')
    const update=db.prepare('UPDATE shift_docs SET data=?,rev=rev+1,author=?,updated=? WHERE id=?')
    for(const day of days){
      const rows=JSON.parse(day.data)
      const orphan=row=>row.length>3&&!ids.includes(row[3])
      if(rows.some(orphan)){
        const cleaned=rows.map(row=>orphan(row)?row.slice(0,3):row)
        update.run(JSON.stringify(cleaned),author,Date.now(),day.id)
      }
    }
    // Undo must not be able to put a removed curator back on the schedule.
    db.prepare('DELETE FROM shift_undo WHERE kind=?').run(prefix)
  }
  function resolvePrograms(b){
    if(b.programs!==undefined){
      check(Array.isArray(b.programs)&&b.programs.length<=200,'Проверьте выбранные направления.')
      check(b.programs.every(id=>typeof id==='string'&&PROGRAM_IDS.has(id)),'Одно из выбранных направлений не найдено в каталоге.')
      check(new Set(b.programs).size===b.programs.length,'Проверьте выбранные направления: есть повторы.')
      return b.programs
    }
    if(b.subjects!==undefined||b.projects!==undefined){
      let subjects=[],projects=[]
      if(b.subjects!==undefined){
        check(Array.isArray(b.subjects)&&b.subjects.length<=200,'Проверьте выбранные предметы.')
        check(b.subjects.every(id=>typeof id==='string'&&PROGRAMS_BY_ID.get(id)?.kind==='subject'),'Одно из выбранных направлений не найдено в каталоге.')
        subjects=b.subjects
      }
      if(b.projects!==undefined){
        check(Array.isArray(b.projects)&&b.projects.length<=200,'Проверьте выбранные проектные программы.')
        check(b.projects.every(id=>typeof id==='string'&&PROGRAMS_BY_ID.get(id)?.kind==='project'),'Одно из выбранных направлений не найдено в каталоге.')
        projects=b.projects
      }
      const combined=[...subjects,...projects]
      check(combined.length<=200,'Проверьте выбранные направления.')
      check(new Set(combined).size===combined.length,'Проверьте выбранные направления: есть повторы.')
      return combined
    }
    return b.id==null?[]:null
  }
  function save(user,b){
    if(!user.admin)deny(403,'Управление сменами доступно администратору.')
    const name=text(b.name,100,'названия смены')
    const start=validDay(b.start),end=validDay(b.end)
    check(start<=end,'Конец смены не может быть раньше начала.')
    const theme=b.theme??'lake'
    check(typeof theme==='string'&&ALLOWED_THEMES.has(theme),'Выберите обложку.')
    const ids=b.members
    check(Array.isArray(ids)&&ids.every(id=>Number.isSafeInteger(id)&&id>0)&&new Set(ids).size===ids.length,'Проверьте состав смены.')
    const accounts=roster(),byId=new Map(accounts.map(u=>[u.id,u]))
    check(ids.every(id=>byId.has(id)),'Один из кураторов не найден. Обновите список.')
    const nextPrograms=resolvePrograms(b)
    let id=b.id,prior=[]
    if(id==null){
      id=db.prepare('INSERT INTO camps(name,start,end,theme) VALUES(?,?,?,?)').run(name,start,end,theme).lastInsertRowid
    }else{
      const old=get(user,id)
      if(old.rev!==b.rev)deny(409,'Смена уже изменена. Обновите страницу перед повторной правкой.')
      prior=old.members
      if(start>old.start||end<old.end){
        const busy=db.prepare(`SELECT substr(id,-10) AS day FROM shift_docs
          WHERE (id LIKE ? OR id LIKE ?) AND data!='[]'
          AND (substr(id,-10)<? OR substr(id,-10)>?) LIMIT 1`)
          .get('c'+id+':duties____-__-__','c'+id+':plan____-__-__',start,end)
        check(!busy,'За этими границами есть записи на '+busy?.day+'. Перенесите их или расширьте даты.')
        // An older undo must never restore entries outside the edited range.
        db.prepare('DELETE FROM shift_undo WHERE kind IN (?,?)').run('c'+id+':duties','c'+id+':plan')
      }
      db.prepare('UPDATE camps SET name=?,start=?,end=?,theme=?,rev=rev+1 WHERE id=?').run(name,start,end,theme,id)
      db.prepare('DELETE FROM camp_members WHERE camp=?').run(id)
    }
    const labels=new Set()
    for(const member of ids){
      const person=byId.get(member),base=person.name.replaceAll('+','＋').replace(/\s+/g,' ').trim()
      const duplicate=accounts.some(u=>u.id!==member&&normalize(u.name)===normalize(base))
      let label=prior.find(r=>r.id===member)?.label||(duplicate?base+' · №'+member:base)
      while(labels.has(normalize(label)))label+=' · №'+member
      labels.add(normalize(label))
      insertMember.run(id,member,label)
    }
    if(nextPrograms!==null){
      db.prepare('DELETE FROM camp_programs WHERE camp=?').run(id)
      for(let pos=0;pos<nextPrograms.length;pos++)insertProgram.run(id,nextPrograms[pos],pos)
    }
    // Discard the saved subset of names on a roster change. Keep post settings.
    const removed=prior.some(m=>!ids.includes(m.id))
    if(removed)clearRemoved(id,ids,user.id)
    if(prior.length!==ids.length||removed){
      db.prepare(`UPDATE shift_docs SET data=json_remove(data,'$.names'),rev=rev+1 WHERE id=? AND json_type(data)='object'`).run('c'+id+':pool')
      db.prepare('DELETE FROM shift_undo WHERE kind=?').run('c'+id+':duties')
    }
    return {id}
  }
  return {index,get,save,assignedPlans}
}
