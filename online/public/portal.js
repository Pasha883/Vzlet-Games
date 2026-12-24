import {games} from './games.js'
import {paint} from './art.js'
import {campus} from './campus.js'

const section={desk:'Главная',materials:'Материалы',memos:'Памятки',activities:'Мероприятия'}
const types={book:'Книга',film:'Фильм',memo:'Памятка',folder:'Папка'}
const names={book:'книгу',film:'фильм',memo:'памятку',folder:'папку'}
const colors={materials:'mint',memos:'lemon',activities:'pink'}
const patterns={
  materials:'M1 3h6v1h2V3h6v10H9v1H7v-1H1Z M3 5v6h4V6H6V5ZM9 6v5h4V5h-3v1Z',
  memos:'M1 2h6v1h2v1h6v10H1Z M3 5v2h10V6H8V5Z',
  activities:'M2 3h2V1h2v2h4V1h2v2h2v12H2Z M4 7v6h8V7Z M5 8h2v2H5ZM9 8h2v2H9Z',
  desk:'M1 7h2V5h2V3h2V1h2v2h2v2h2v2h2v2h-2v6H9v-5H7v5H3V9H1Z',
  game:'M3 4h10v2h2v7h-3v-2H4v2H1V6h2Z M3 7v1h1v1h1V8h1V7H5V6H4v1ZM10 8v1h1V8ZM12 6v1h1V6Z',
  eye:'M1 7h2V5h2V3h6v2h2v2h2v2h-2v2h-2v2H5v-2H3V9H1ZM4 7v2h2v2h4V9h2V7h-2V5H6v2ZM7 6h2v4H7Z',
  film:'M1 2h14v12H1ZM3 4v2h2V4ZM3 8v2h2V8ZM11 4v2h2V4ZM11 8v2h2V8ZM7 5v6h2V5Z'
}
const pixel=(n,w=20)=>`<svg width="${w}" height="${w}" viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="${patterns[n]}"/></svg>`
const day=t=>new Date(t).toLocaleDateString('ru-RU',{day:'numeric',month:'short',year:'numeric',timeZone:'Europe/Moscow'})
const time=t=>new Date(t).toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit',timeZone:'Europe/Moscow'})
const iso=t=>new Date(t+10800000).toISOString().slice(0,10)
const plural=(n,forms)=>n+' '+forms[({one:0,few:1,many:2})[new Intl.PluralRules('ru').select(n)]]
const count=n=>plural(n,['участник','участника','участников'])
const normalize=s=>s.toLowerCase().replaceAll('ё','е').trim()
const file=id=>'/api/files/'+id
const sky='<canvas class="campus" width="160" height="160" aria-hidden="true"></canvas>'

export function portalUI({app,modal,pop,request,esc,icon,message}){
  const $=s=>document.querySelector(s)
  let me,entries=[],data,seq=0,timer,page,folder,category
  const path=()=>location.hash.slice(1).split('/')
  const handles=()=>['','login','register',...Object.keys(section)].includes(path()[0])&&(!['login','register'].includes(path()[0])||!path()[1])
  const get=id=>entries.find(q=>q.id===Number(id))
  const button=(cmd,label,id='',cls='')=>`<button type="button" class="btn ${cls}" data-portal="${cmd}" data-value="${id}">${label}</button>`
  const add=kind=>button('add',icon('plus',15)+(kind==='folder'?'Новая папка':'Добавить '+names[kind]),kind,kind==='folder'?'':'yellow')
  const empty=(title,text,art='memos')=>`<div class="p-empty window">${pixel(art,40)}<h3>${title}</h3><p>${text}</p></div>`
  function header(){
    $('#head').innerHTML=`<div class="wrap p-top">
      <a class="brand" href="/"><img src="/vzlet-pixel.svg" alt="" width="50" height="50">Взлёт</a>
      ${me?`<nav aria-label="Разделы">${Object.entries(section).map(([k,label])=>`<a href="#${k}" class="${page===k?'chosen':''}">${pixel(k,17)}${label}</a>`).join('')}</nav>`:''}
      <a class="btn small p-games" href="/#games">${pixel('game',21)}Игры ${icon('arrow',14)}</a>
      ${me?`<details class="p-user"><summary aria-label="Профиль">${esc(me.name.slice(0,1).toUpperCase())}</summary>
        <div class="window"><b>${esc(me.name)}</b><small>${me.admin?'Администратор':'Куратор'}</small>
        <a href="#cabinet">Мои игры</a>${me.admin?'<a href="#invites">Приглашения</a>':''}<button data-portal="exit">Выйти</button></div></details>`:''}
    </div>`
  }
  function gate(register){
    app.innerHTML=`<section class="p-gate window">
      <div class="p-land">${sky}<div><h1>Кабинет<br><span>куратора</span></h1>
      <p>Материалы, памятки и статистика мероприятий «Взлёта»</p></div></div>
      <form class="stack" id="auth" data-panel="${register?'register':'login'}">
        <h2>${register?'Регистрация':'Вход'}</h2>
        ${register?'<label>Код приглашения<input name="invite" placeholder="Код от администратора" autocomplete="off" required maxlength="64"></label><label>Имя и фамилия<input name="name" autocomplete="name" required maxlength="48"></label>':''}
        <label>Логин<input name="login" placeholder="Введите логин" autocapitalize="off" minlength="3" maxlength="40" autocomplete="username" required></label>
        <label>Пароль<span class="p-pass"><input name="password" type="password" required autocomplete="${register?'new-password':'current-password'}" placeholder="${register?'Не менее 8 символов':'Введите пароль'}" minlength="8" maxlength="128">
        <button type="button" data-portal="eye" aria-label="Показать пароль">${pixel('eye',22)}</button></span></label>
        <div class="problem" role="alert"></div>
        <button class="btn primary">${register?'Создать кабинет':'Войти'} ${icon('arrow')}</button>
        <div class="p-alt">${register?'Уже есть кабинет?':'Есть приглашение?'} <a class="text-link" href="#${register?'login':'register'}">${register?'Войти':'Регистрация'}</a></div>
      </form></section>`
    campus($('.campus'))
  }
  function home(){
    const amt=kind=>entries.filter(q=>q.kind===kind).length
    const links={materials:plural(amt('book'),['книга','книги','книг'])+' · '+plural(amt('film'),['фильм','фильма','фильмов']),
      memos:plural(amt('folder'),['папка','папки','папок'])+' · '+plural(amt('memo'),['памятка','памятки','памяток']),
      activities:plural(data.events.length,['игра','игры','игр'])+' · '+count(data.events.reduce((s,e)=>s+e.people,0))}
    app.innerHTML=`<section class="window p-banner">${sky}<div>
      <b>${me.admin?'Администратор':'Куратор'}</b>
      <h1>Привет, ${esc(me.name.split(' ')[0])}!</h1>
      <div class="row"><a class="btn yellow" href="#games">${pixel('game',22)}Провести игру</a>
      <a class="btn" href="#cabinet">Мои игры</a></div></div></section>
      <div class="p-links">${Object.keys(links).map(key=>`<a class="window" href="#${key}"><div class="p-badge ${colors[key]}">${pixel(key,31)}</div><div><h3>${section[key]}</h3><p>${links[key]}</p></div>${icon('arrow')}</a>`).join('')}</div>
      <div class="section-title"><h2>Последние мероприятия</h2><a class="text-link" href="#activities">Смотреть все →</a></div>
      ${events(data.events.slice(0,3))}`
    campus($('.campus'))
  }
  function events(list){
    if(!list.length)return empty('Нет мероприятий',data.events.length?'Попробуйте другие фильтры.':'После завершения игры здесь появятся её результаты.','activities')
    return `<div class="window p-events">${list.map(e=>{
      const note=e.teams.some(t=>!t.people)
      return `<details data-event="${e.id}"><summary>
        <div class="p-event-name"><span class="p-kind ${e.kind}">${icon(({board:'grid',minute:'clock',word:'help',music:'play'})[e.kind],20)}</span>
        <div><small>${games[e.kind].title} · ${e.source==='ru'?'vzlet-games.ru':'vzlet-games.online'}</small><h3>${esc(e.title)}</h3></div></div>
        <div><small>Куратор</small><b>${esc(e.organizer)}</b></div>
        <div><small>${day(e.date)}</small>${time(e.date)} мск</div>
        <div class="p-n">${icon('people',18)} ${e.people?count(e.people):'Нет списка'}</div>
        <span class="p-chevron">${icon('arrow',20)}</span></summary>
        <div class="p-report">
        <div class="row"><b>Команд — ${e.teams.length}</b><b>Решено — ${e.solved} из ${e.questions}</b><b>Взлёт-коинов — ${e.coins}</b></div>
        ${note?'<p>Участники посчитаны по именам в составах. Для части команд список не заполнен.</p>':''}
        ${e.teams.length?`<div class="p-scroll"><table><thead><tr><th>Место</th><th>Команда</th><th>Участники</th><th>Верно</th><th>Ошибки</th><th>Баллы</th></tr></thead>
        <tbody>${e.teams.map(t=>`<tr><td>${t.place}</td><td>${esc(t.name)}</td><td>${t.people||'—'}</td><td>${t.right}</td><td>${t.wrong}</td><td><strong>${t.score}</strong></td></tr>`).join('')}</tbody></table></div>
        <h3>Участники по командам</h3><div class="p-roster" aria-live="polite"></div>`:'<p>Игра завершена без команд. Список участников отсутствует.</p>'}</div></details>`
    }).join('')}</div>`
  }
  app.addEventListener('toggle',async e=>{
    const block=e.target
    if(!block.dataset.event)return
    const roster=block.querySelector('.p-roster')
    if(!roster)return
    if(!block.open){roster.replaceChildren();return}
    roster.textContent='Загружаем составы…'
    try{
      const teams=await request('activities?roster='+encodeURIComponent(block.dataset.event))
      if(!block.isConnected||!block.open)return
      roster.innerHTML=teams.map(t=>`<section><b>${esc(t.name)}</b>
        ${t.members.length?`<ol>${t.members.map(name=>`<li>${esc(name)}<span>${t.perPerson} <img src="/coin.svg" width="17" height="17" alt="Взлёт-коинов"></span></li>`).join('')}</ol>`:'<p>Имена не указаны</p>'}</section>`).join('')
    }catch(error){roster.textContent=error.message}
  },true)
  function activities(){
    const options=(set)=>[...new Set(set)].sort((a,b)=>a.localeCompare(b,'ru')).map(s=>`<option>${esc(s)}</option>`).join('')
    app.innerHTML=`<div class="p-title"><h1>Мероприятия</h1><span id="sync"></span></div>
      <div class="p-filters"><label>Тип мероприятия<select id="type"><option value="">Все игры</option>${options(Object.values(games).map(x=>x.title))}</select></label>
      <label>Организатор<select id="host"><option value="">Все кураторы</option>${options(data.events.map(e=>e.organizer))}</select></label>
      <label>С даты<input type="date" id="since"></label><label>По дату<input type="date" id="until"></label>
      ${button('clear','Сбросить')}</div><div id="amount"></div><div id="event-list"></div>`
    $('.p-filters').oninput=filterEvents
    filterEvents()
  }
  function filterEvents(){
    const list=data.events.filter(e=>(!$('#host').value||$('#host').value===e.organizer)&&(!$('#type').value||$('#type').value===games[e.kind].title)
      &&(!$('#since').value||iso(e.date)>=$('#since').value)&&(!$('#until').value||iso(e.date)<=$('#until').value))
    $('#amount').textContent=plural(list.length,['мероприятие','мероприятия','мероприятий'])+' · '+plural(list.reduce((n,e)=>n+e.people,0),['участие','участия','участий'])
    $('#event-list').innerHTML=events(list)
    sync()
  }
  function sync(){
    $('#sync').textContent=data.updated&&Date.now()-data.updated<180000?'Обновлено с .ru в '+time(data.updated)+' мск':'Данные .ru ожидают обновления'
  }
  function trail(id){
    const chain=[]
    let q=get(id)
    while(q){chain.unshift(q);q=get(q.parent)}
    return chain
  }
  function catalog(){
    const memos=page==='memos'
    const tab=(label,kind)=>`<a href="#materials/${kind}" class="${category===kind?'active':''}">${label}</a>`
    const crumbs=`<div class="p-crumb"><a href="#memos">Все памятки</a>${trail(folder).map(q=>' / <a href="#memos/'+q.id+'">'+esc(q.title)+'</a>').join('')}</div>`
    app.innerHTML=`<div class="p-title"><h1>${section[page]}</h1>
      ${me.admin?`<div class="row">${memos?add('folder')+add('memo'):add('book')+add('film')}</div>`:''}</div>
      <div class="p-tools">${memos?crumbs:`<div class="cab-tabs">${tab('Все','all')+tab('Книги','book')+tab('Фильмы','film')}</div>`}
        <input type="search" id="search-items" aria-label="Поиск" placeholder="${memos?'Поиск по всем памяткам':'Поиск по материалам'}"></div>
      <div id="catalog"></div>`
    $('#search-items').oninput=items
    items()
  }
  function items(){
    const memos=page==='memos',term=normalize($('#search-items').value)
    const list=entries.filter(q=>(memos?['memo','folder'].includes(q.kind)&&(term||q.parent===folder):
      ['book','film'].includes(q.kind)&&(category==='all'||category===q.kind))&&normalize(q.title+' '+q.description).includes(term))
    const dirs=list.filter(q=>q.kind==='folder').sort((a,b)=>a.title.localeCompare(b.title,'ru'))
    const cards=list.filter(q=>q.kind!=='folder')
    const editButton=q=>me.admin?button('edit','Изменить',q.id,'small'):''
    $('#catalog').innerHTML=`${dirs.length?`<div class="p-folders">${dirs.map(q=>`<div class="p-dir window"><a href="#memos/${q.id}">
      <span class="p-badge lemon">${pixel('memos',25)}</span><div><h3>${esc(q.title)}</h3><p>Внутри — ${entries.filter(x=>x.parent===q.id).length}</p></div></a>${editButton(q)}</div>`).join('')}</div>`:''}
      <div class="p-shelf">${cards.map(q=>`<article class="window p-card">
      <button data-portal="read" data-value="${q.id}" class="p-open">
      ${q.cover?`<div class="p-cover"><img loading="lazy" src="${file(q.cover)}" alt=""></div>`:memos?'':`<div class="p-cover"><canvas width="112" height="60" data-art="${q.kind==='book'?'word':'music'}"></canvas></div>`}
      <div><small>${q.mime?.startsWith('video/')?'Видео':types[q.kind]}${q.mime==='application/pdf'?' · PDF':''}${term&&q.parent?' · '+esc(get(q.parent).title):''}</small>
      <h3>${esc(q.title)}</h3><p>${esc(q.description)}</p></div></button>
      <div class="row">${button('read','Открыть '+icon('arrow',14),q.id,'small primary')}${editButton(q)}</div></article>`).join('')}</div>
      ${list.length?'':term?empty('Ничего не найдено','Попробуйте другой запрос.',page):
        empty(memos?'Здесь пока нет памяток':'Здесь пока нет материалов',me.admin?(memos?'Создайте папку или добавьте памятку.':'Добавьте книгу или фильм с помощью кнопок выше.'):'Здесь появятся публикации администратора.',page)}`
    paint($('#catalog'))
  }
  function read(q){
    pop(types[q.kind],`<article class="p-reading"><h2>${esc(q.title)}</h2>
      ${q.attachment&&q.mime?.startsWith('video/')?`<video controls playsinline preload="metadata" ${q.cover?'poster="'+file(q.cover)+'"':''} src="${file(q.attachment)}"></video>`:
        q.cover?`<img src="${file(q.cover)}" alt="">`:''}
      <p>${esc(q.description)}</p>
      <div class="row">${q.url?`<a class="btn primary" href="${esc(q.url)}" rel="noopener noreferrer" target="_blank">Открыть ссылку ↗</a>`:''}
      ${q.mime==='application/pdf'?`<a href="${file(q.attachment)}" class="btn yellow" download>Скачать PDF</a>`:''}</div></article>`,true)
    modal.addEventListener('close',()=>modal.querySelector('video')?.pause(),{once:true})
  }
  function editor(kind,q){
    const dir=kind==='folder',canMove=dir||kind==='memo'
    const folders=entries.filter(f=>f.kind==='folder'&&(!q||!trail(f.id).includes(q)))
    const upload=(field,title,accept)=>`<div class="p-file"><label>${title}<input type="file" name="${field}" accept="${accept}"></label>
      ${q?.[field]?`<label class="row"><input type="checkbox" name="remove-${field}">Убрать текущий файл</label>`:''}</div>`
    pop((q?'Изменить ':'Добавить ')+names[kind],`<form class="stack p-editor" data-portal-form="save">
      <label>Название<input name="title" value="${esc(q?.title)}" required maxlength="140" autofocus></label>
      ${canMove?`<label>Папка<select name="parent"><option value="">Все памятки</option>${folders.map(f=>`<option value="${f.id}" ${f.id===(q?q.parent:folder)?'selected':''}>${esc(trail(f.id).map(t=>t.title).join(' / '))}</option>`).join('')}</select></label>`:''}
      ${dir?'':`<label>${canMove?'Текст памятки':'Описание'}<textarea rows="5" name="description" maxlength="30000">${esc(q?.description)}</textarea></label>
      <label>Ссылка на ${canMove?'видео или документ':kind==='book'?'книгу':'фильм'}<input name="url" type="url" value="${esc(q?.url)}" maxlength="2048" placeholder="https://"></label>
      <div class="p-files">${upload('cover','Картинка до 8 МБ','image/jpeg,image/png,image/webp')}
      ${upload('attachment','Видео или PDF до 250 МБ','video/mp4,video/webm,application/pdf')}</div>
      <p class="hint">Можно прикрепить JPG, PNG или WebP, видео MP4 или WebM, документ PDF. Ссылка и файлы необязательны.</p>`}
      <div class="problem" role="alert"></div><div class="row"><button class="btn primary">Сохранить</button>
      ${q?'<button type="button" class="p-delete">Удалить</button>':''}</div></form>`,!dir)
    const form=modal.querySelector('form')
    const operation=async task=>{
      const submit=form.querySelector('button:not([type])')
      form.querySelector('.problem').textContent=''
      submit.disabled=true
      try{
        await task(submit)
        modal.close()
        if(kind==='book'||kind==='film'){
          if(category!=='all'&&category!==kind){location.hash='materials/'+kind;return}
        }
        await open()
      }catch(e){submit.textContent='Сохранить';submit.disabled=false;form.querySelector('.problem').textContent=e.message}
    }
    const ids=q?{id:q.id,version:q.version}:{}
    if(q)form.querySelector('.p-delete').onclick=()=>{
      if(confirm('Удалить «'+q.title+'»?'))operation(()=>request('library',{...ids,action:'delete'}))
    }
    form.onsubmit=e=>{
      e.preventDefault()
      const fields=new FormData(form)
      operation(async submit=>{
        const item={...ids,kind,parent:Number(fields.get('parent'))||null,title:fields.get('title'),description:fields.get('description')||'',url:fields.get('url')||''}
        for(const field of ['cover','attachment']){
          const f=fields.get(field)
          item[field]=fields.has('remove-'+field)?null:q?.[field]||null
          if(!f?.size)continue
          if(f.size>(field==='cover'?8:250)*1024**2)throw Error('Файл превышает допустимый размер.')
          submit.textContent='Загрузка…'
          const r=await fetch('/api/upload',{method:'POST',body:f})
          if(r.status===413)throw Error('Файл слишком большой.')
          const response=await r.json()
          if(!r.ok)throw Error(response.error)
          item[field]=response.id
        }
        submit.textContent='Сохранение…'
        await request('library',item)
      })
    }
  }
  async function open(){
    const version=++seq
    clearInterval(timer)
    const [key,arg]=path()
    page=Object.hasOwn(section,key)?key:'desk'
    document.body.classList.add('portal')
    document.title=section[page]+' · Взлёт'
    try{
      const current=await request('me')
      if(seq!==version)return
      me=current.user
      header()
      document.body.classList.toggle('guest',!me)
      if(!me)return gate(key==='register')
      const [lib,stats]=await Promise.all([page!=='activities'?request('library'):[],['desk','activities'].includes(page)?request('activities'):null])
      if(seq!==version)return
      entries=lib;data=stats
      if(page==='desk')home()
      else if(page==='activities')activities()
      else{
        folder=page==='memos'&&get(arg)?.kind==='folder'?Number(arg):null
        category=['book','film'].includes(arg)?arg:'all'
        catalog()
      }
      if(stats)timer=setInterval(async()=>{
        if(document.hidden)return
        try{
          const next=await request('activities')
          if(seq!==version)return
          const changed=JSON.stringify(data.events)!==JSON.stringify(next.events)
          data=next
          if(page==='activities'){
            if(changed){
              const opened=[...app.querySelectorAll('.p-events details[open]')].map(d=>d.dataset.event)
              filterEvents()
              for(const d of app.querySelectorAll('.p-events details'))d.open=opened.includes(d.dataset.event)
            }else sync()
          }else if(changed)home()
        }catch(e){if(version===seq&&e.status===401)location.reload()}
      },30000)
    }catch(e){if(seq===version)app.innerHTML=empty('Не удалось загрузить раздел',esc(e.message))}
  }
  document.addEventListener('click',async e=>{
    if(!document.body.classList.contains('portal'))return
    if(!e.target.closest('.p-user'))$('.p-user')?.removeAttribute('open')
    const el=e.target.closest('[data-portal]')
    if(!el)return
    const id=el.dataset.value
    try{
      switch(el.dataset.portal){
        case 'exit':await request('auth/logout',{});history.replaceState(null,'','/');location.reload();break
        case 'eye':{
          const p=$('#auth [name=password]')
          p.type=p.type==='password'?'text':'password'
          el.setAttribute('aria-label',p.type==='password'?'Показать пароль':'Скрыть пароль')
          break
        }
        case 'read':read(get(id));break
        case 'add':editor(id);break
        case 'edit':editor(get(id).kind,get(id));break
        case 'clear':for(const field of app.querySelectorAll('.p-filters input,.p-filters select'))field.value=''
          filterEvents();break
      }
    }catch(err){message(err.message)}
  })
  return {handles,open,leave(){seq++;clearInterval(timer);document.body.classList.remove('portal','guest')}}
}

