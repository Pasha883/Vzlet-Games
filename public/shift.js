import {pixel} from './workspace.js'
import {artTag,paintOutings} from './outing-art.js'
import {schedule} from './shift-schedule.js'
import {linkIcon} from './link-icon.js'
import {topics,memoTopic} from './reference.js'
import {catalogPage} from './catalog.js'
import {campDay,campHref,selectedCamp,campBar,bindCampBar,renderCampPrograms,bindProgramDetails} from './camps.js'

const tools={
  duties:['Дежурства','duty','График по постам','столовая кампус расписание распределение'],
  plan:['План-сетка','activities','События по дням','расписание мероприятия'],
  checks:['Чек-листы','checks','Мои задачи','подготовка заезд выезд'],
  map:['Маршруты','map','Территория и видео','карта столовая медицинский пункт'],
  atlas:['Поэтажные планы','compass','Найти кабинет','карта аудитории комнаты'],
  campus:['Кампус 3D','desk','Синий и зелёный корпуса','карта атриум'],
  hall:['Гимназия 3D','materials','Корпуса А и В','карта этажи'],
  guide:['Алгоритмы','checks','Что делать в разных ситуациях','помощь действия'],
  brief:['Инструктажи','people','Материалы для группы','презентация'],
  forms:['Заявления','memos','Шаблоны документов','выход отчисление'],
  rules:['Система замечаний','eye','Участникам и кураторам','правила нарушения'],
  awards:['Знаки отличия','history','Памятки о наградах','коины'],
  psy:['Психологическая служба','people','Контакты и запись','психолог помощь'],
  wifi:['Wi-Fi','game','Сеть гимназии','вайфай интернет wifi']
}
const groups=[['Организация дня',['duties','plan','checks']],['Карты и маршруты',['map','atlas','campus','hall']],['Справочник',['guide','brief','forms','rules','awards','psy','wifi']]]
const normalize=s=>s.toLowerCase().replace(/ё/g,'е').trim()
const today=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Moscow'})
const longDate=date=>new Date(date).toLocaleDateString('ru-RU',{timeZone:'UTC',weekday:'long',day:'numeric',month:'long'})
const arrow='<span aria-hidden="true">→</span>'

export async function shiftPage(ctx){
  const {pane,me,request,current,pop,modal,esc,message}=ctx
  const tab=Object.hasOwn(tools,ctx.tab)?ctx.tab:'home'
  const group=groups.find(g=>g[1].includes(tab))
  const key=group===groups[1]?'map':tab
  const admin=Boolean(me.admin)
  const [index,entries]=await Promise.all([request('shifts'),tab==='home'||Object.hasOwn(topics,tab)?request('library'):[]])
  if(!current())return
  const camp=selectedCamp(me,index.camps,ctx.campId)
  let date=campDay(camp,/^20\d\d-\d\d-\d\d$/.test(ctx.date)?ctx.date:today())
  let state,phase=2,seq=0,dispose
  const prefs={weekly:false,who:''}
  const link=k=>campHref(camp,k,date)
  const title=k=>tools[k]?.[0]||'Памятки'
  const options=values=>values.map(v=>`<option value="${esc(v)}"></option>`).join('')
  const post=body=>request('shift',{...body,camp:camp?.id,campRev:state.campRev})
  const find=s=>pane.querySelector(s)
  const heading=(heading,action='')=>`<div class="row between"><h2>${heading}</h2>${action}</div>`
  const empty=(text)=>`<div class="sh-empty">${text}</div>`
  const short=(action,label,style='')=>`<button type="button" class="btn small ${style}" data-sh="${action}">${label}</button>`
  const datebar=()=>`<div class="sh-day">
    <strong>${longDate(date)}</strong><div><button data-sh="prev" aria-label="Предыдущий день" ${date===camp?.start?'disabled':''}>←</button>
    <input id="sh-date" aria-label="Дата" type="date" min="${camp?.start||'2000-01-01'}" max="${camp?.end||'2099-12-31'}" value="${date}">
    <button data-sh="next" aria-label="Следующий день" ${date===camp?.end?'disabled':''}>→</button></div>
    <button data-sh="today">${!camp||camp.status==='active'?'Сегодня':camp.status==='past'?'К концу':'К началу'}</button></div>`
  const navigation=()=>`<div class="sh-heading"><a href="${link('home')}">${pixel('compass')} ${admin?'Инструменты':'Моя смена'}</a>
    <span>/</span><h1>${title(tab)}</h1></div>
    ${group===groups[0]?`<div class="window">${campBar(ctx,index,camp)}</div>`:''}
    <div class="sh-tabs">${group[1].map(k=>`<a href="${link(k)}" ${k===tab?'aria-current="page"':''}>${title(k)}</a>`).join('')}</div>`
  function overview(){
    const own=state.duties[0]?.rows.filter(r=>r[1].split(' + ').includes(state.myLabel))||[]
    const rows=[...own,...(state.plan[0]?.rows||[])].sort((a,b)=>a[2].localeCompare(b[2]))
    const soon=rows.filter(r=>date!==today()||!r[2]||r[2]>=new Date().toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit',timeZone:'Europe/Moscow'}))
    pane.innerHTML=`<section class="window sh-hero">${artTag(camp?.theme||'lake')}<div>
        <small>${longDate(date)} · мск</small><h1>${admin?'Инструменты':'Моя смена'}</h1>
        <div class="row">${camp?`<a class="btn yellow" href="${link('duties')}">${pixel('duty')} Дежурства</a>`:`<a class="btn yellow" href="${link('checks')}">${pixel('checks')} Чек-листы</a>`}
        <a class="btn" href="${link('map')}">${pixel('map')} Карты</a></div>
      </div></section>
      <div class="window">${campBar(ctx,index,camp)}${camp?renderCampPrograms(camp,esc):''}</div>
      ${soon.length?`<section class="window sh-today">${soon.slice(0,3).map(r=>`<a href="${link(own.includes(r)?'duties':'plan')}"><b>${r[2]||'Весь день'}</b><span>${own.includes(r)?'Мой пост · ':''}${esc(r[0])}</span>${arrow}</a>`).join('')}</section>`:''}
      <input id="sh-search" type="search" aria-label="Найти инструмент" placeholder="Найти инструмент или материал…">
      <div id="sh-tools" class="stack"></div>`
    paintOutings(pane)
    bindCampBar(pane,ctx,index,tab)
    bindProgramDetails(pane,ctx,index.camps)
    function filter(q){
      const html=groups.map(([name,items])=>{
        const hits=items.filter(k=>normalize([...tools[k],name,...(state.docs[k]?.data?.links||[]).map(r=>r[0]),...(state.docs[k]?.data?.steps||[]).map(r=>r[0]),
          ...entries.filter(f=>f.kind==='memo'&&memoTopic(entries,f)===k).map(f=>f.title+' '+f.description)].join(' ')).includes(q))
        return hits.length?`<section class="sh-group"><h2>${name}</h2><div class="sh-grid">${hits.map(k=>{
          const [name,icon,hint]=tools[k]
          const label=k==='duties'&&own.length?'Мои посты · '+own.length:k==='plan'&&state.plan[0]?.rows.length?'Событий · '+state.plan[0].rows.length:k==='checks'&&state.marks.flat().length?'Выполнено за день · '+state.marks.flat().length:hint
          return `<a class="window sh-tile" href="${link(k)}"><i>${pixel(icon,25)}</i><div><strong>${name}</strong><small>${label}</small></div>${arrow}</a>`
        }).join('')}</div></section>`:''
      }).join('')
      find('#sh-tools').innerHTML=html||empty('Ничего не найдено. Попробуйте другое название.')
    }
    filter('')
    find('#sh-search').oninput=e=>filter(normalize(e.target.value))
  }

  // Every editor keeps the input intact if validation or the revision check fails.
  function editor(name,body,save,submit='Сохранить',wide=true){
    pop(name,`<form class="stack sh-form" data-portal-form="shift">${body}
      <div role="alert" class="sh-error" hidden></div>
      <div class="row sh-foot"><button type="submit" class="btn primary">${submit}</button>
      <button type="button" class="btn" data-action="close">Отмена</button></div></form>`,wide)
    const form=modal.querySelector('form')
    const error=form.querySelector('[role=alert]')
    form.onsubmit=async e=>{
      e.preventDefault()
      const button=form.querySelector('[type=submit]')
      if(button.disabled)return
      button.disabled=true
      error.hidden=true
      try{
        const result=await save(form)
        if(result===false||!current())return
        if(form.isConnected)modal.close()
        await load(date)
        message('Сохранено')
      }catch(err){
        error.hidden=false
        error.textContent=(err instanceof TypeError||/failed to fetch|networkerror|load failed|network request failed/i.test(err?.message||''))
          ?'Не удалось связаться с сервером. Проверьте подключение и повторите.'
          :err.message
        error.scrollIntoView({block:'nearest'})
      }finally{button.disabled=false}
    }
    form.onclick=e=>{
      if(e.target.matches('[data-delete]'))e.target.closest('[data-row]').remove()
      if(e.target.matches('[data-up]')){
        const row=e.target.closest('[data-row]')
        if(row.previousElementSibling)row.parentElement.insertBefore(row,row.previousElementSibling)
      }
    }
    return form
  }
  function materials(){
    const {data}=state.docs[key]
    return `<section class="window panel sh-materials">${heading(key==='map'?'Видеомаршруты':'Материалы и объявления',admin?short('edit-info','Изменить'):'')}
      ${data.note?`<div class="sh-note">${esc(data.note)}</div>`:''}
      ${data.links.length?`<div class="sh-links">${data.links.map(([n,u])=>`<a target="_blank" rel="noopener noreferrer" href="${esc(u)}">${linkIcon(u,key==='map')}<strong>${esc(n)}</strong><span>↗</span></a>`).join('')}</div>`:''}
      ${Object.hasOwn(topics,tab)?'<div class="cp-attachments"></div>':''}
    </section>`
  }
  function resourceEditor(){
    const {rev,data}=state.docs[key]
    const controls=`<div class="sh-arrange"><button type="button" aria-label="Выше" data-up>↑</button><button type="button" aria-label="Удалить" data-delete>×</button></div>`
    const row=([n='',u='']=[])=>`<div class="sh-entry" data-row>
      <input aria-label="Название материала" placeholder="Название материала" maxlength="120" required value="${esc(n)}">
      <input aria-label="Ссылка на материал" placeholder="https://" type="url" required maxlength="2048" value="${esc(u)}">${controls}</div>`
    const step=([t='',body='',target='forms']=[])=>`<div class="sh-entry sh-step" data-row>
      <input aria-label="Ситуация" placeholder="Ситуация" maxlength="120" required value="${esc(t)}">
      <textarea aria-label="Порядок действий" placeholder="Порядок действий" maxlength="2000" required>${esc(body)}</textarea>
      <select aria-label="Куда перейти">${['forms','brief','rules','psy','wifi','awards','map','checks','duties','plan'].map(k=>`<option value="${k}" ${k===target?'selected':''}>${title(k)}</option>`).join('')}</select>${controls}</div>`
    const posters=['awards','rules'].includes(key)
    const form=editor(title(key),`<label>Текст или объявление<textarea name="note" maxlength="6000">${esc(data.note)}</textarea></label>
      ${posters?`<label class="row"><input type="checkbox" name="posters" ${data.hidePosters?'':'checked'}>Показывать встроенные памятки</label>`:''}
      <div><h3>Ссылки</h3><div id="sh-links">${data.links.map(row).join('')}</div>${short('add-link','+ Ссылка')}</div>
      ${data.steps?`<div><h3>Ситуации</h3><div id="sh-steps">${data.steps.map(step).join('')}</div>${short('add-step','+ Ситуация')}</div>`:''}`,f=>{
      const read=id=>[...f.querySelectorAll('#'+id+' [data-row]')].map(r=>[...r.querySelectorAll('input,textarea,select')].map(i=>i.value))
      return post({action:'resource',key,rev,data:{note:f.elements.note.value,links:read('sh-links'),steps:read('sh-steps'),hidePosters:!f.elements.posters?.checked}})
    })
    for(const [name,template] of [['link',row],['step',step]]){
      const add=form.querySelector('[data-sh="add-'+name+'"]')
      if(add)add.onclick=()=>{
        const box=form.querySelector('#sh-'+name+'s')
        box.insertAdjacentHTML('beforeend',template())
        box.lastElementChild.querySelector('input').focus()
      }
    }
  }
  function reference(){
    const {data}=state.docs[key]
    if(tab==='guide')return `<section class="window panel sh-guide">${heading('Выберите ситуацию',admin?short('edit-info','Изменить'):'')}
      ${data.steps.map(([name,body,target])=>`<details><summary>${esc(name)}</summary><p>${esc(body)}</p><a class="btn small green" href="${link(target==='memos'?'home':target)}">${target==='memos'?'Справочник':title(target)} →</a></details>`).join('')||empty('Ситуаций пока нет.')}</section>`
    if(!['rules','awards'].includes(tab)||data.hidePosters)return ''
    return `<div class="sh-posters">${(tab==='rules'?[0,1]:[2,3]).map(i=>{
      const alt=['Участникам','Кураторам','Знаки отличия · 1','Знаки отличия · 2'][i]
      return `<button data-zoom class="window"><strong>${alt} <span>Увеличить ↗</span></strong>
        <img src="/api/shift/${i}.${i<2?'webp':'jpeg'}" alt="${alt}"></button>`
    }).join('')}</div>`
  }
  function checklist(){
    const tasks=state.docs['list'+phase].data
    return `<section class="panel window sh-checks">${datebar()}
      <div class="sh-phases">${state.phases.map((name,i)=>`<button data-phase="${i}" aria-pressed="${phase===i}">${name.replace('Подготовительный','Подгото&shy;вительный')}<small>${state.marks[i].length} / ${state.docs['list'+i].data.length}</small></button>`).join('')}</div>
      ${heading('Мои задачи',admin?short('edit-list','Изменить список'):'')}
      <div class="sh-progress"><progress max="${tasks.length}" value="${state.marks[phase].length}"></progress><b aria-live="polite">${state.marks[phase].length} из ${tasks.length}</b></div>
      <div class="sh-tasks">${tasks.map((task,i)=>`<label class="row"><input type="checkbox" data-mark="${i}" ${state.marks[phase].includes(task)?'checked':''}><span>${esc(task)}</span></label>`).join('')}</div>
      <small>Отметки видны только вам. Для каждой даты и типа дня сохранён свой список.</small></section>`
  }
  function tasksEditor(){
    const key='list'+phase,{data,rev}=state.docs[key]
    editor(state.phases[phase],`<label>Задачи, каждая с новой строки<textarea name="tasks" rows="14" required>${esc(data.join('\n'))}</textarea></label>
      <small>Список изменится у всех кураторов. Отметки сохранятся для задач с прежним текстом.</small>`,
      f=>post({action:'resource',rev,key,data:f.elements.tasks.value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean)}))
  }
  async function mark(box){
    const index=phase,snapshot=state,{rev,data}=snapshot.docs['list'+index]
    const task=data[box.dataset.mark],done=box.checked
    box.disabled=true
    try{
      await post({action:'mark',date,phase:index,task,done,rev})
      const marks=new Set(snapshot.marks[index])
      if(done)marks.add(task)
      else marks.delete(task)
      snapshot.marks[index]=[...marks]
      if(snapshot!==state||!current())return
      find('[data-phase="'+index+'"] small').textContent=marks.size+' / '+data.length
      if(phase===index){
        find('progress').value=marks.size
        find('.sh-progress b').textContent=marks.size+' из '+data.length
        find('[data-mark="'+box.dataset.mark+'"]').checked=done
      }
    }catch(err){box.checked=!done;message(err.message)}
    finally{box.disabled=false}
  }

  async function render(){
    dispose?.()
    if(tab==='home')return overview()
    if(!camp&&['duties','plan'].includes(tab)){
      pane.innerHTML=navigation()
      return
    }
    const agenda=['duties','plan'].includes(tab)?schedule({...ctx,camp,date,state,prefs,editor,load,post,admin,short,options,datebar,empty}):null
    const maps=group===groups[1]
    pane.innerHTML=navigation()+(agenda?agenda.html:tab==='checks'?checklist():maps?'<section class="window panel sh-maps">Загрузка карты…</section>':reference())+
      (admin||state.docs[key].data.links.length||state.docs[key].data.note||entries.some(q=>q.kind==='memo'&&memoTopic(entries,q)===tab)?materials():'')
    const files=find('.cp-attachments')
    if(files)await catalogPage({...ctx,pane:files,topic:tab,initial:entries,onRefresh:list=>entries.splice(0,entries.length,...list)})
    if(!current())return
    const picker=find('#sh-date')
    bindCampBar(pane,ctx,index,tab)
    if(picker)picker.onchange=()=>{if(picker.value&&picker.validity.valid)load(picker.value)}
    pane.onclick=e=>{
      const button=e.target.closest('button')
      if(!button)return
      const action=button.dataset.sh
      if(action==='today')return load(campDay(camp,today()))
      if(action==='next'||action==='prev')return load(new Date(Date.parse(date)+(action==='next'?1:-1)*86400000).toISOString().slice(0,10))
      if(admin&&action==='edit-info')return resourceEditor()
      if(admin&&action==='edit-list')return tasksEditor()
      if(button.hasAttribute('data-zoom')){
        const {src,alt}=button.querySelector('img')
        pop(esc(alt),`<div class="sh-zoom"><button aria-label="Изменить масштаб"><img alt="${esc(alt)}" src="${esc(src)}"></button></div>`,true)
        modal.querySelector('.sh-zoom button').onclick=e=>e.currentTarget.classList.toggle('zoomed')
      }
      if(button.dataset.phase){phase=Number(button.dataset.phase);render()}
    }
    if(tab==='checks')pane.onchange=e=>{if(e.target.matches('[data-mark]'))mark(e.target)}
    if(agenda)agenda.bind()
    if(maps){
      const node=find('.sh-maps')
      try{
        const {mount}=await import('/api/shift/maps.js')
        if(!current()||!node.isConnected)return
        dispose=await mount(node,tab,request,esc)
      }catch(err){
        node.textContent='Не удалось открыть карту. Обновите страницу.'
        console.error(err)
      }
    }
  }
  async function load(next){
    const job=++seq
    try{
      const data=await request('shift?date='+encodeURIComponent(next)+(camp?'&camp='+camp.id:''))
      if(!current()||job!==seq)return
      state=data
      date=next
      if(camp||group===groups[0])history.replaceState(null,'',link(tab))
      await render()
    }catch(err){
      if(!state)throw err
      message(err.message)
    }
  }
  window.addEventListener('hashchange',()=>dispose?.(),{once:true})
  await load(date)
}
