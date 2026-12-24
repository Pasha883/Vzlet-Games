import {games} from './games.js'
import {artTag,paintOutings} from './outing-art.js'
import {pixel} from './workspace.js'

const day=t=>new Date(t).toLocaleDateString('ru-RU',{day:'numeric',month:'short',year:'numeric',timeZone:'Europe/Moscow'})
const time=t=>new Date(t).toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit',timeZone:'Europe/Moscow'})
const iso=t=>new Date(t+10800000).toISOString().slice(0,10)
const plural=(n,forms)=>n+' '+forms[({one:0,few:1,many:2})[new Intl.PluralRules('ru').select(n)]]
const count=n=>plural(n,['участник','участника','участников'])
const normalize=s=>s.toLowerCase().replaceAll('ё','е').trim()

const kindLabel=k=>k==='outing'?'Клубы':games[k].title

export async function reportsPage({pane,request,esc,icon,coin,admin,shared,archive,legacy}){
  let data
  const $=sel=>pane.querySelector(sel)
  const endpoint=shared?'activities':'activities?scope=mine'
  const ownLink=e=>e.outing?`<a class="btn small primary" href="/#outings/${e.outing}">${e.open?'Открыть регистрацию':'Открыть список'} ${icon('arrow',15)}</a>`:
    e.code?`<a class="btn small primary" href="/?host=${e.code}&report=${e.gameNo}">Подробный отчёт ${icon('arrow',15)}</a>`:''
  function block(e){
    const outing=e.kind==='outing'
    const img=outing?artTag(e.theme,e.cover,e.film):icon(({board:'grid',minute:'clock',word:'help',music:'play'})[e.kind],22)
    const roster=e.people&&e.names?`<h3>${outing?'Список участников':'Участники по командам'}</h3><div class="p-roster" aria-live="polite"></div>`:''
    return `<details data-event="${e.id}" data-type="${e.kind}"><summary>
      <div class="p-event-name"><span class="p-kind ${e.kind}">${img}</span>
      <div><small>${!outing&&e.title===kindLabel(e.kind)?'Игра':kindLabel(e.kind)}${e.ended?' · Архив':e.open?' · Идёт запись':''}${e.code?' · № '+e.code:''}</small><h3>${esc(e.title)}</h3></div></div>
      <div><small>Куратор</small><b>${esc(e.organizer)}</b></div>
      <div><small>${day(e.date)}</small>${time(e.date)} мск</div>
      <div class="p-n">${icon('people',18)} ${e.people?count(e.people):'Нет списка'}</div>
      <span class="p-chevron">${icon('arrow',20)}</span></summary>
      <div class="p-report"><div class="row"><b>${coin} ${e.coins}</b>
      ${outing?`<b>${e.duration} мин</b><span>${esc(e.location)}</span>`:
      `<b>Команд — ${e.teams.length}</b><b>Решено — ${e.solved} из ${e.questions}</b>`}
      ${ownLink(e)}</div>
      ${!outing&&e.teams.some(t=>!t.people)?'<p>Учитываются только указанные имена. Не все составы заполнены.</p>':''}
      ${!outing&&e.teams.length?`<div class="p-scroll"><table><thead><tr><th>Место</th><th>Команда</th><th>Участники</th><th>Верно</th><th>Ошибки</th><th>Баллы</th></tr></thead>
        <tbody>${e.teams.map(t=>`<tr><td>${t.place??'Выбыла'}</td><td>${esc(t.name)}</td><td>${t.people||'—'}</td><td>${t.right}</td><td>${t.wrong}</td><td><strong>${t.score}</strong></td></tr>`).join('')}</tbody></table></div>`:''}
      ${roster}
      </div></details>`
  }
  pane.addEventListener('toggle',async e=>{
    const d=e.target
    if(!d.dataset.event)return
    const node=d.querySelector('.p-roster')
    if(!node)return
    if(!d.open){node.replaceChildren();return}
    node.textContent='Загружаем список…'
    try{
      const rows=await request('activities?roster='+encodeURIComponent(d.dataset.event))
      if(!d.isConnected||!d.open)return
      const item=(name,n)=>`<li>${esc(name)}<span>${n} ${coin}</span></li>`
      node.innerHTML=d.dataset.type==='outing'?`<section><ol>${rows.map(p=>item(p.name,p.coins)).join('')}</ol></section>`:
      rows.map(t=>`<section><b>${esc(t.name)}</b>${t.members.length?`<ol>${t.members.map(name=>item(name,t.perPerson)).join('')}</ol>`:'<p>Имена не указаны</p>'}</section>`).join('')
    }catch(error){node.textContent=error.message}
  },true)
  const options=list=>[...new Set(list)].sort((a,b)=>a.localeCompare(b,'ru')).map(s=>`<option>${esc(s)}</option>`).join('')
  function filter(){
    const since=$('#since').value,until=$('#until').value,term=normalize($('#query').value)
    const active=[$('#type').value,$('#host').value,since,until].filter(Boolean).length
    $('.filter-switch').textContent=active?'Фильтры · '+active:'Фильтры'
    const type=$('#type').value
    $('.p-title h1').textContent=type==='archive'?'Архив клубов':'Статистика'
    const list=data.events.filter(e=>(!$('#host').value||$('#host').value===e.organizer)&&(!type||type===e.kind||type==='archive'&&e.kind==='outing'&&e.ended)
      &&(!since||iso(e.date)>=since)&&(!until||iso(e.date)<=until)&&normalize(e.title+' '+e.organizer).includes(term))
    $('#amount').textContent=plural(list.length,['событие','события','событий'])+' · '+plural(list.reduce((n,e)=>n+e.people,0),['участие','участия','участий'])+' · Коины — '+list.reduce((n,e)=>n+e.coins,0)
    $('#event-list').innerHTML=list.map(block).join('')||`<div class="p-empty">${pixel('history',36)}<h3>${data.events.length?'Ничего не найдено':'Здесь появятся отчёты'}</h3>
      <p>${since>until&&until?'Дата начала должна быть раньше даты окончания.':data.events.length?'Измените фильтры или сбросьте их.':'Завершите игру или создайте мероприятие.'}</p></div>`
    paintOutings($('#event-list'))
  }
  data=await request(endpoint)
  if(!pane.isConnected)return
  pane.innerHTML=`<div class="p-title"><h1>Статистика</h1><a class="btn small" href="/#people">${icon('people')} ${admin?'Мои участники':'Участники и коины'}</a></div>
    ${admin?`<div class="report-tabs"><a class="${shared?'':'active'}" href="/#history">Мои отчёты</a><a class="${shared?'active':''}" href="/#activities">Весь центр</a></div>`:''}
    <form class="p-filters window" role="search">
      <label><span>Поиск</span><input id="query" type="search" placeholder="${shared?'Название или куратор':'Название'}"></label>
      <button type="button" class="filter-switch" aria-expanded="false">Фильтры</button>
      <label>Тип<select id="type"><option value="">Все события</option>${[...Object.keys(games),'outing'].map(k=>`<option value="${k}">${kindLabel(k)}</option>`).join('')}<option value="archive">Архив клубов</option></select></label>
      <label ${shared?'':'hidden'}>Организатор<select id="host"><option value="">Все кураторы</option>${options(data.events.map(e=>e.organizer))}</select></label>
      <label>С даты<input type="date" id="since"></label><label>По дату<input type="date" id="until"></label>
      <button type="reset" class="text-link">Сбросить</button>
    </form>
    <div id="amount" role="status"></div><div id="event-list" class="window p-events"></div>${legacy}`
  if(archive)$('#type').value='archive'
  $('.p-filters').oninput=filter
  $('.p-filters').onsubmit=e=>e.preventDefault()
  $('.filter-switch').onclick=({currentTarget:button})=>button.setAttribute('aria-expanded',String(button.getAttribute('aria-expanded')!=='true'))
  $('.p-filters').onreset=event=>{
    event.preventDefault()
    for(const field of event.currentTarget.querySelectorAll('input,select'))field.value=''
    filter()
  }
  filter()
  const timer=setInterval(async()=>{
    if(!pane.isConnected){clearInterval(timer);return}
    if(document.hidden)return
    try{
      const next=await request(endpoint)
      if(!pane.isConnected)return
      const isChanged=JSON.stringify(data.events)!==JSON.stringify(next.events)
      const open=new Set([...pane.querySelectorAll('details[open]')].map(d=>d.dataset.event))
      if(!isChanged&&!open.size)return
      data=next
      const host=$('#host'),prev=host.value
      host.innerHTML='<option value="">Все кураторы</option>'+options(next.events.map(e=>e.organizer))
      host.value=prev
      if(isChanged){
        filter()
        for(const d of pane.querySelectorAll('details'))d.open=open.has(d.dataset.event)
      }else for(const d of pane.querySelectorAll('details[open]'))d.dispatchEvent(new Event('toggle'))
    }catch(e){if(e.status===401&&pane.isConnected)location.reload()}
  },30000)
}

