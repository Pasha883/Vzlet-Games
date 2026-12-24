import {pixel} from './workspace.js'
import {artTag,paintOutings} from './outing-art.js'
import {
  DIRECTIONS,
  CLASSIC_CAMP_THEMES,
  CAMP_ART_KEYS,
  CAMP_COVER_LABELS,
  PROGRAMS,
  PROGRAMS_BY_ID,
  normalizeProgramText,
  matchProgram,
  suggestCampCover
} from './programs.js'

const states={active:'Идёт сейчас',future:'Предстоит',past:'Завершена'}
const dayText=d=>new Date(d).toLocaleDateString('ru-RU',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'})
const span=c=>c.start===c.end?dayText(c.start):dayText(c.start)+' — '+dayText(c.end)
const duration=c=>1+(Date.parse(c.end)-Date.parse(c.start))/86400000
const plural=(n,one,few,many)=>n+' '+(n%100>=11&&n%100<=14?many:n%10===1?one:n%10>=2&&n%10<=4?few:many)
const dayCount=n=>plural(n,'день','дня','дней')
const teamCount=n=>plural(n,'куратор','куратора','кураторов')
const selectedCount=n=>n?'Выбрано '+n:'Направления не выбраны'
const status=c=>`<span class="cp-status ${c.status}">${states[c.status]}</span>`
const normalize=s=>normalizeProgramText(s)
const storageKey=me=>'vzlet.selectedCamp.'+me.id
const COVER_KEYS=[...CLASSIC_CAMP_THEMES,...CAMP_ART_KEYS]
const PROG_FILTERS=[
  ['all','Все'],
  ['subject','Предметы'],
  ['project','Проектные программы'],
  ['inShift','В сменах центра']
]

function errorMessage(err){
  if(err instanceof TypeError||/failed to fetch|networkerror|load failed|network request failed/i.test(err?.message||'')){
    return 'Не удалось связаться с сервером. Проверьте подключение и повторите.'
  }
  return err?.message||'Не удалось сохранить изменения.'
}

function initials(name){
  const parts=String(name||'').trim().split(/\s+/).filter(Boolean)
  if(parts.length>=2)return (parts[0][0]+parts[1][0]).toUpperCase()
  if(parts.length===1)return parts[0].slice(0,2).toUpperCase()
  return '?'
}

function programFlagsHtml(entry){
  const flags=[]
  if(entry.flags?.online)flags.push('<span class="cp-flag is-online">Онлайн</span>')
  if(entry.flags?.olympiad)flags.push('<span class="cp-flag is-olympiad">Олимпиада</span>')
  if(entry.flags?.archive)flags.push('<span class="cp-flag is-archive">Архив</span>')
  if(entry.flags?.teacher)flags.push('<span class="cp-flag is-teacher">Педагогам</span>')
  return flags.join('')
}

export function renderCampPrograms(camp,esc){
  const items=(camp?.programs||[]).map(id=>PROGRAMS_BY_ID.get(id)).filter(Boolean)
  if(!items.length)return ''
  const visible=items.slice(0,3)
  const rest=items.length-visible.length
  return `<div class="cp-programs" aria-label="Направления смены">
    ${visible.map(p=>`<span class="cp-prog-pill${p.kind==='project'?' is-project':''}" title="${esc(p.title)}">${esc(p.shortTitle)}</span>`).join('')}
    ${rest>0?`<button type="button" class="cp-prog-more" data-show-programs="${camp.id}">Ещё ${rest}</button>`:''}
  </div>`
}

export function openCampPrograms(ctx,camp){
  const {pop,esc}=ctx
  const items=(camp?.programs||[]).map(id=>PROGRAMS_BY_ID.get(id)).filter(Boolean)
  if(!items.length)return
  const subjects=items.filter(p=>p.kind==='subject')
  const projects=items.filter(p=>p.kind==='project')
  const group=(title,rows)=>rows.length?`<section class="cp-prog-modal-group">
    <h3>${title} · ${rows.length}</h3>
    <ul>${rows.map(p=>`<li>
      <strong>${esc(p.title)}</strong>
      <div class="cp-prog-flags">
        <span class="cp-flag">${esc(DIRECTIONS[p.direction]||p.direction)}</span>
        ${programFlagsHtml(p)}
      </div>
    </li>`).join('')}</ul>
  </section>`:''
  pop('Направления смены',`<div class="stack cp-prog-modal">
    <p class="cp-prog-modal-camp">${esc(camp.name)}</p>
    ${group('Предметы',subjects)}
    ${group('Проектные программы',projects)}
  </div>`)
}

export function bindProgramDetails(root,ctx,camps){
  if(!root)return
  for(const button of root.querySelectorAll('[data-show-programs]')){
    button.onclick=e=>{
      e.stopPropagation()
      const camp=(camps||[]).find(c=>c.id===Number(button.dataset.showPrograms))
      if(camp)openCampPrograms(ctx,camp)
    }
  }
}
export function rememberCamp(me,id){
  try{sessionStorage.setItem(storageKey(me),String(id))}catch{}
}
export function selectedCamp(me,camps,id){
  if(id){
    const c=camps.find(item=>String(item.id)===id)
    if(!c)throw Error('Эта смена недоступна вашему аккаунту.')
    rememberCamp(me,c.id)
    return c
  }
  let saved
  try{saved=Number(sessionStorage.getItem(storageKey(me)))}catch{}
  return camps.find(c=>c.id===saved)||camps[0]
}
export const campDay=(camp,day)=>!camp?day:day<camp.start?camp.start:day>camp.end?camp.end:day
export const campHref=(camp,tab='home',date='')=>'/#shift/'+tab+(camp?'/'+(date||'-')+'/'+camp.id:date?'/'+date:'')
export function campBar({me,esc},index,camp){
  const home=me.admin?'Смены':'Мои смены'
  if(!camp)return `<div class="cp-none">${pixel('activities',24)}
    <div><strong>${me.admin?'Создайте первую смену':'Пока нет назначенных смен'}</strong>
    <p>${me.admin?'Добавьте даты и команду, чтобы заполнить расписание.':'Когда администратор добавит вас, здесь появятся план-сетка и дежурства.'}</p></div>
    ${me.admin?'<a class="btn small yellow" href="/#cabinet/new-camp">+ Создать</a>':''}</div>`
  return `<div class="cp-bar">
    <i>${pixel('activities',25)}</i><div class="cp-info">
      <small>${states[camp.status]} · ${span(camp)}</small>
      ${index.camps.length>1?`<select aria-label="${home}" data-camp-picker>
        ${index.camps.map(c=>`<option value="${c.id}" ${camp.id===c.id?'selected':''}>${esc(c.name)}${index.camps.some(o=>o.id!==c.id&&o.name===c.name)?' · '+dayText(c.start)+' №'+c.id:''}</option>`).join('')}
      </select>`:`<strong>${esc(camp.name)}</strong>`}
    </div>
    ${me.admin?`<a class="btn small" href="/#cabinet/camp-${camp.id}">${pixel('people',17)} Состав · ${camp.size}</a>`:
    `<span class="cp-days">${camp.status==='active'?'День '+duration({...camp,end:index.today})+' из '+duration(camp):dayCount(duration(camp))}</span>`}
  </div>`
}
export function bindCampBar(node,ctx,index,tab){
  const picker=node.querySelector('[data-camp-picker]')
  if(picker)picker.onchange=()=>{
    const camp=selectedCamp(ctx.me,index.camps,picker.value)
    if(tab)location.hash=campHref(camp,tab).slice(1)
    else showPersonal(ctx,index,camp).catch(e=>ctx.message(errorMessage(e)))
  }
}

function myEvents({esc},index){
  const {plans=[],outings=[],today}=index
  if(!plans.length&&!outings.length)return ''
  const zone={timeZone:'Europe/Moscow'}
  const clock=t=>new Date(t).toLocaleTimeString('ru-RU',{...zone,hour:'2-digit',minute:'2-digit'})
  const events=[...plans,...outings.map(o=>({...o,date:new Date(o.starts).toLocaleDateString('sv-SE',zone),hour:clock(o.starts)}))]
    .sort((a,b)=>a.date.localeCompare(b.date)||a.hour.localeCompare(b.hour))
  const past=events.filter(e=>e.date<today).reverse()
  const current=events.slice(past.length)
  function card(e){
    const link=e.camp?campHref({id:e.camp},'plan',e.date):e.ownId?'/#outings/'+e.ownId:''
    const source=e.camp?'План-сетка · '+e.campName:'Клубы · '+e.organizer
    const time=e.duration?e.hour+'–'+clock(e.starts+e.duration*60000):e.hour||'Весь день'
    return `<article class="cp-event">
      <div class="cp-when">
        <time datetime="${e.date}">${e.date===today?'Сегодня':dayText(e.date)}</time>
        <b>${time}</b>
      </div>
      <div class="cp-what">
        <small>${esc(source)}</small><strong>${esc(e.title)}</strong>
        ${e.location?`<span>${esc(e.location)}</span>`:''}
        ${e.description?`<details><summary>Описание</summary><p>${esc(e.description)}</p></details>`:''}
      </div>
      ${link?`<a href="${link}" aria-label="Открыть ${e.camp?'план-сетку':'мероприятие'} · ${esc(e.title)}">→</a>`:''}
    </article>`
  }
  const more=(rows,label)=>rows.length?`<details class="cp-more"><summary>${label} · ${rows.length}</summary>${rows.map(card).join('')}</details>`:''
  return `<section class="window cp-events">
    <div class="cp-event-head">${pixel('activities',23)}<h2>Мои события</h2><small>мск</small></div>
    ${current.slice(0,3).map(card).join('')}${more(current.slice(3),'Ещё события')}${more(past,'Прошедшие')}
  </section>`
}

async function showPersonal(ctx,index,camp){
  const {me,pane,request,esc,current}=ctx
  const root=pane.querySelector('#camp-dashboard')
  const date=campDay(camp,index.today)
  const link=k=>campHref(camp,k,date)
  root.innerHTML=myEvents(ctx,index)+`<section class="window cp-personal">
    ${campBar(ctx,index,camp)}
    ${camp?renderCampPrograms(camp,esc):''}
    ${camp?'<div class="cp-timeline" aria-live="polite">Загрузка расписания…</div>':''}
    <div class="cp-quick">
      ${camp?`<a href="${link('duties')}">${pixel('duty')} Дежурства</a>
      <a href="${link('plan')}">${pixel('activities')} План-сетка</a>`:''}
      <a href="${link('checks')}">${pixel('checks')} Чек-листы</a>
      <a href="${link('map')}">${pixel('map')} Карты</a>
      <a href="${link('home')}">${pixel('compass')} Все разделы</a>
    </div></section>`
  if(!camp)return
  bindCampBar(root,ctx,index)
  bindProgramDetails(root,ctx,index.camps)
  const box=root.querySelector('.cp-timeline')
  const data=await request('shift?date='+date+'&camp='+camp.id)
  if(!current()||!box.isConnected)return
  const today=date===index.today
  const own=data.duties[0].rows.filter(r=>r[1].split(' + ').includes(data.myLabel))
  const now=new Date().toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit',timeZone:'Europe/Moscow'})
  const rows=data.plan[0].rows
  const upcoming=rows.filter(r=>r[3]!==me.id&&(!today||!r[2]||r[2]>=now))
  const render=(k,title,items,none)=>`<div><a href="${link(k)}"><b>${title}</b><span>→</span></a>
    ${items.map(r=>`<p><time>${r[2]||'Весь день'}</time><span>${esc(r[0])}${k==='plan'&&r[1]?`<small>${esc(r[1])}</small>`:''}</span></p>`).join('')||`<small>${none}</small>`}</div>`
  box.innerHTML=render('duties',today?'Мои посты сегодня':'Мои посты · '+dayText(date),own,'На этот день дежурств нет')+
    render('plan',today?'Дальше по плану':'План · '+dayText(date),upcoming.slice(0,3),rows.length?'Других событий на этот день нет':'На этот день событий нет')
}

function editor(ctx,index,camp,onSaved){
  const {pop,modal,esc,request,current}=ctx
  const chosen=new Set(camp?.members||[])
  const selectedPrograms=new Set(camp?.programs||[])
  const isNew=!camp
  let manualTheme=false
  let progFilter='all'
  let progQuery=''
  const initialTheme=camp?.theme||'lake'
  const start=camp?.start||index.today
  const end=camp?.end||new Date(Date.parse(start)+6*86400000).toISOString().slice(0,10)
  const subjects=PROGRAMS.filter(p=>p.kind==='subject')
  const projects=PROGRAMS.filter(p=>p.kind==='project')
  const progRow=p=>`<label class="cp-prog-item" data-prog-id="${esc(p.id)}" title="${esc(p.title)}">
    <input type="checkbox" data-prog-box value="${esc(p.id)}" ${selectedPrograms.has(p.id)?'checked':''}>
    <span class="cp-prog-body">
      <b>${esc(p.shortTitle)}</b>
      ${p.title!==p.shortTitle?`<small class="cp-prog-full">${esc(p.title)}</small>`:''}
      <span class="cp-prog-flags">
        <span class="cp-flag">${esc(DIRECTIONS[p.direction]||p.direction)}</span>
        ${programFlagsHtml(p)}
      </span>
    </span>
  </label>`
  const progGroup=(kind,heading,list)=>`<div class="cp-prog-group" data-prog-group="${kind}">
    <h4>${heading}</h4>
    ${list.map(progRow).join('')}
  </div>`
  const row=person=>`<label class="cp-member">
    <input type="checkbox" value="${person.id}" name="members" ${chosen.has(person.id)?'checked':''}>
    <span><b>${esc(person.name)}</b><small>${esc(person.login)} · ${person.admin?'Администратор':'Куратор'}</small></span></label>`
  pop(camp?'Настройки смены':'Новая смена',`<form class="stack cp-form" data-portal-form="camp">
    <label>Название<input name="name" maxlength="100" required placeholder="Например, Зимняя школа" value="${esc(camp?.name||'')}"></label>
    <div class="cp-dates"><label>Начало<input type="date" name="start" min="2000-01-01" max="2099-12-31" required value="${start}"></label>
      <label>Окончание<input type="date" name="end" min="2000-01-01" max="2099-12-31" required value="${end}"></label></div>
    <div class="stack cp-programs-editor">
      <div class="row between">
        <h3>Направления и программы</h3>
        <div class="row cp-prog-head-actions">
          <span class="cp-prog-count" data-prog-summary></span>
          <button type="button" class="text-link cp-prog-clear" data-prog-clear hidden>Снять выбор</button>
        </div>
      </div>
      <div class="cp-chips" data-prog-chips hidden></div>
      <div class="cp-prog-tabs" role="group" aria-label="Фильтр направлений">
        ${PROG_FILTERS.map(([id,label])=>`<button type="button" data-prog-filter="${id}" aria-pressed="${id==='all'}">${label}</button>`).join('')}
      </div>
      <input type="search" data-prog-search aria-label="Поиск предмета или программы" placeholder="Поиск предмета или программы">
      <div class="cp-prog-list" data-prog-list>
        ${progGroup('subject','Предметы',subjects)}
        ${progGroup('project','Проектные программы',projects)}
        <small hidden data-prog-no-match>Ничего не нашли</small>
      </div>
    </div>
    <div class="stack cp-cover-section">
      <div class="cp-preview" data-cover-preview>${artTag(initialTheme)}</div>
      <div class="cp-suggest" data-cover-suggest hidden></div>
      <details class="cp-cover-picker">
        <summary>Обложка: <b data-cover-label>${esc(CAMP_COVER_LABELS[initialTheme]||initialTheme)}</b></summary>
        <div class="cp-covers">${COVER_KEYS.map(id=>{
          const title=CAMP_COVER_LABELS[id]||id
          return `<label title="${esc(title)}"><input type="radio" name="theme" value="${id}" ${initialTheme===id?'checked':''}>${artTag(id)}<span>${esc(title)}</span></label>`
        }).join('')}</div>
      </details>
    </div>
    <div class="stack cp-roster">
      <div class="row between"><h3>Состав смены</h3><span data-chosen></span></div>
      <input type="search" data-roster-search aria-label="Найти куратора" placeholder="Поиск по имени или логину">
      <div class="cp-members">${index.directory.map(row).join('')}<small hidden data-no-match>Никого не нашли</small></div>
      <small>Для дежурств администратора тоже включите в состав.</small>
      <p class="sh-note" hidden data-removal>Исключённые кураторы потеряют доступ к смене. Их назначения на события снимутся, а посты останутся в графике для переназначения.</p>
    </div>
    <div role="alert" class="sh-error" hidden></div>
    <div class="row cp-foot"><button class="btn primary" type="submit">${camp?'Сохранить':'Создать смену'}</button>
    <button class="btn" type="button" data-action="close">Отмена</button></div>
  </form>`,true)
  const form=modal.querySelector('.cp-form')
  paintOutings(form)
  const f=form.elements
  const rosterSearch=form.querySelector('[data-roster-search]')
  const progSearch=form.querySelector('[data-prog-search]')
  const chipsBox=form.querySelector('[data-prog-chips]')
  const progSummary=form.querySelector('[data-prog-summary]')
  const progClear=form.querySelector('[data-prog-clear]')
  const previewBox=form.querySelector('[data-cover-preview]')
  const coverLabel=form.querySelector('[data-cover-label]')
  const suggestBox=form.querySelector('[data-cover-suggest]')
  const error=form.querySelector('[role=alert]')

  const currentTheme=()=>f.theme?.value||initialTheme

  function renderPreview(theme){
    previewBox.innerHTML=artTag(theme)
    paintOutings(previewBox)
    coverLabel.textContent=CAMP_COVER_LABELS[theme]||theme
  }

  function applyTheme(theme){
    const radio=[...form.querySelectorAll('input[name="theme"]')].find(r=>r.value===theme)
    if(radio)radio.checked=true
    renderPreview(theme)
  }

  function syncCoverSuggestion(fromProgramChange){
    const activeTheme=currentTheme()
    const suggested=suggestCampCover([...selectedPrograms],activeTheme)
    if(fromProgramChange&&isNew&&!manualTheme){
      if(suggested!==activeTheme)applyTheme(suggested)
      suggestBox.hidden=true
      suggestBox.innerHTML=''
      return
    }
    if(selectedPrograms.size>0&&suggested!==activeTheme){
      const label=CAMP_COVER_LABELS[suggested]||suggested
      suggestBox.innerHTML=`<button type="button" class="btn small cp-suggest-btn" data-apply-cover="${esc(suggested)}">Подобрать обложку: ${esc(label)}</button>`
      suggestBox.hidden=false
    }else{
      suggestBox.hidden=true
      suggestBox.innerHTML=''
    }
  }

  function renderChips(focusIndex=-1){
    const ids=[...selectedPrograms]
    progSummary.textContent=selectedCount(ids.length)
    progClear.hidden=ids.length===0
    chipsBox.hidden=ids.length===0
    chipsBox.innerHTML=ids.map(id=>{
      const p=PROGRAMS_BY_ID.get(id)
      if(!p)return ''
      return `<span class="cp-chip" title="${esc(p.title)}"><span>${esc(p.shortTitle)}</span><button type="button" data-remove-prog="${esc(p.id)}" aria-label="Убрать ${esc(p.shortTitle)}">×</button></span>`
    }).join('')
    if(focusIndex>=0){
      const buttons=[...chipsBox.querySelectorAll('[data-remove-prog]')]
      const target=buttons[Math.min(focusIndex,buttons.length-1)]||(!progClear.hidden?progClear:progSearch)
      target?.focus()
    }
  }

  function syncCheckboxes(){
    for(const box of form.querySelectorAll('[data-prog-box]')){
      box.checked=selectedPrograms.has(box.value)
    }
  }

  function filterPrograms(){
    for(const btn of form.querySelectorAll('[data-prog-filter]')){
      btn.setAttribute('aria-pressed',String(btn.dataset.progFilter===progFilter))
    }
    let totalVisible=0
    for(const groupEl of form.querySelectorAll('[data-prog-group]')){
      let groupVisible=0
      for(const label of groupEl.querySelectorAll('.cp-prog-item')){
        const p=PROGRAMS_BY_ID.get(label.dataset.progId)
        const matchesKind=progFilter==='all'||(progFilter==='subject'&&p.kind==='subject')||(progFilter==='project'&&p.kind==='project')||(progFilter==='inShift'&&p.flags.inShift)
        const show=Boolean(p)&&matchesKind&&matchProgram(p,progQuery)
        label.hidden=!show
        if(show){groupVisible++;totalVisible++}
      }
      groupEl.hidden=groupVisible===0
    }
    form.querySelector('[data-prog-no-match]').hidden=totalVisible>0
  }

  function syncPrograms(fromProgramChange=false,focusIndex=-1){
    renderChips(focusIndex)
    syncCheckboxes()
    syncCoverSuggestion(fromProgramChange)
  }

  const updateMembers=()=>{
    const ids=new FormData(form).getAll('members').map(Number)
    form.querySelector('[data-chosen]').textContent=teamCount(ids.length)
    form.querySelector('[data-removal]').hidden=![...chosen].some(id=>!ids.includes(id))
  }

  updateMembers()
  syncPrograms(false)
  filterPrograms()

  form.onchange=e=>{
    const t=e.target
    if(t.name==='members')return updateMembers()
    if(t.name==='theme'){
      manualTheme=true
      renderPreview(t.value)
      syncCoverSuggestion(false)
      return
    }
    if(t.matches('[data-prog-box]')){
      if(t.checked)selectedPrograms.add(t.value)
      else selectedPrograms.delete(t.value)
      syncPrograms(true)
    }
  }
  form.onclick=e=>{
    const filterBtn=e.target.closest('[data-prog-filter]')
    if(filterBtn){
      progFilter=filterBtn.dataset.progFilter
      filterPrograms()
      return
    }
    const removeBtn=e.target.closest('[data-remove-prog]')
    if(removeBtn){
      const buttons=[...chipsBox.querySelectorAll('[data-remove-prog]')]
      const idx=e.detail===0?buttons.indexOf(removeBtn):-1
      selectedPrograms.delete(removeBtn.dataset.removeProg)
      syncPrograms(true,idx)
      return
    }
    if(e.target.closest('[data-prog-clear]')){
      const viaKeyboard=e.detail===0
      selectedPrograms.clear()
      syncPrograms(true)
      if(viaKeyboard)progSearch.focus()
      return
    }
    const applyBtn=e.target.closest('[data-apply-cover]')
    if(applyBtn){
      manualTheme=true
      applyTheme(applyBtn.dataset.applyCover)
      syncCoverSuggestion(false)
    }
  }
  f.start.onchange=()=>{
    if(!camp&&f.start.value&&f.start.value>f.end.value)f.end.value=new Date(Date.parse(f.start.value)+6*86400000).toISOString().slice(0,10)
  }
  progSearch.oninput=()=>{
    progQuery=progSearch.value
    filterPrograms()
  }
  rosterSearch.oninput=()=>{
    let n=0
    for(const label of form.querySelectorAll('.cp-member')){
      label.hidden=!normalize(label.textContent).includes(normalize(rosterSearch.value))
      if(!label.hidden)n++
    }
    form.querySelector('[data-no-match]').hidden=!!n
  }
  form.onsubmit=async e=>{
    e.preventDefault()
    const button=form.querySelector('[type=submit]')
    if(button.disabled)return
    button.disabled=true
    error.hidden=true
    try{
      const data=new FormData(form)
      const result=await request('shift',{
        action:'camp',
        id:camp?.id,
        rev:camp?.rev,
        name:data.get('name'),
        start:data.get('start'),
        end:data.get('end'),
        theme:data.get('theme'),
        members:data.getAll('members').map(Number),
        programs:[...selectedPrograms]
      })
      if(!current())return
      if(form.isConnected)modal.close()
      await onSaved(result.id)
    }catch(err){
      const text=errorMessage(err)
      if(!form.isConnected||!modal.open)return ctx.message(text)
      error.hidden=false
      error.textContent=text
      error.scrollIntoView({block:'nearest'})
    }finally{button.disabled=false}
  }
}

export async function campDashboard(ctx){
  const {pane,me,esc,request,current,message}=ctx
  let index=await request('shifts?personal=1')
  if(!current())return
  if(!me.admin)return showPersonal(ctx,index,selectedCamp(me,index.camps))
  const root=pane.querySelector('#camp-dashboard')
  let filter='all',search=''
  function card(c){
    const members=c.members.map(id=>index.directory.find(p=>p.id===id)).filter(Boolean)
    const link=k=>campHref(c,k)
    return `<article class="window cp-card" data-card="${c.id}">
      <a href="${link('home')}" class="cp-cover" aria-label="Открыть смену ${esc(c.name)}">${artTag(c.theme)}${status(c)}</a>
      <div class="cp-main">
        <div class="cp-title"><h3><a href="${link('home')}">${esc(c.name)}</a></h3>
        <button type="button" data-edit-camp="${c.id}">Изменить</button></div>
        <p>${span(c)} · ${dayCount(duration(c))}</p>
        ${renderCampPrograms(c,esc)}
        <button type="button" class="cp-team" data-edit-camp="${c.id}">
          ${members.length?`<span>${members.slice(0,4).map(p=>`<i title="${esc(p.name)}">${esc(initials(p.name))}</i>`).join('')}</span>${teamCount(c.size)}`:'+ Добавить кураторов'}
        </button>
        <div class="row"><a class="btn small" href="${link('plan')}">${pixel('activities',18)} План-сетка</a>
        <a class="btn small" href="${link('duties')}">${pixel('duty',18)} Дежурства</a></div>
      </div>
    </article>`
  }
  function show(){
    root.innerHTML=`<section class="window sh-hero cp-hero">${artTag('snow')}<div>
      <small>Кабинет администратора</small><h1>Смены</h1>
      <div class="row"><button type="button" class="btn yellow" data-new-camp>+ Создать смену</button>
      <a class="btn" href="/#invites">${pixel('invites')} Приглашения</a></div>
    </div></section>
    ${myEvents(ctx,index)}
    ${index.camps.length?`<div class="cp-filters">
      <div class="sh-tabs">${Object.entries({all:'Все',active:'Сейчас',future:'Скоро',past:'Архив'}).map(([id,name])=>`<button type="button" data-status="${id}">${name} <span>${index.camps.filter(c=>id==='all'||c.status===id).length}</span></button>`).join('')}</div>
      <input type="search" aria-label="Найти смену" placeholder="Название или куратор" value="${esc(search)}"></div>`:''}
    <div class="cp-cards"></div>`
    paintOutings(root)
    const field=root.querySelector('input')
    if(field)field.oninput=()=>{search=field.value;draw()}
    draw()
  }
  function draw(){
    for(const b of root.querySelectorAll('[data-status]'))b.setAttribute('aria-pressed',String(filter===b.dataset.status))
    const cards=root.querySelector('.cp-cards')
    const rows=index.camps.filter(c=>(filter==='all'||c.status===filter)&&normalize([c.name,...index.directory.filter(p=>c.members.includes(p.id)).map(p=>p.name)].join(' ')).includes(normalize(search)))
    cards.innerHTML=rows.map(card).join('')||`<section class="window panel cp-placeholder">
      ${pixel('activities',44)}
      ${index.camps.length?'<h2>Смены не найдены</h2><button type="button" class="btn small" data-reset>Сбросить фильтры</button>':
      '<h2>Смен пока нет</h2>'}
      </section>`
    paintOutings(cards)
  }
  function open(camp){
    editor(ctx,index,camp,async id=>{
      rememberCamp(me,id)
      index=await request('shifts?personal=1')
      if(!current())return
      filter='all';search=''
      show()
      root.querySelector('[data-card="'+id+'"]')?.scrollIntoView({block:'nearest'})
      message(camp?'Изменения сохранены':'Смена создана')
    })
  }
  root.onclick=e=>{
    const button=e.target.closest('button')
    if(!button)return
    const d=button.dataset
    if(d.showPrograms){
      const camp=index.camps.find(c=>c.id===Number(d.showPrograms))
      if(camp)openCampPrograms(ctx,camp)
      return
    }
    if(d.status){filter=d.status;draw()}
    if('reset'in d){filter='all';search='';show()}
    if('newCamp'in d)open()
    if(d.editCamp)open(index.camps.find(c=>c.id===Number(d.editCamp)))
  }
  show()
  if(ctx.action==='new-camp'||ctx.action?.startsWith('camp-')){
    history.replaceState(null,'','/#cabinet')
    const selected=index.camps.find(c=>'camp-'+c.id===ctx.action)
    if(selected||ctx.action==='new-camp')open(selected)
  }
}
