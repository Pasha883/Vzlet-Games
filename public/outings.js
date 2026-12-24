import qrcode from './vendor/qrcode.mjs'
import {themes,isScene,outingEnd,outingRevision} from './outing-types.js'
import {artTag,paintOutings} from './outing-art.js'
import {coverTools,coverPicker} from './outing-cover.js'
import {cinemaUI} from './cinema.js'

const msk={timeZone:'Europe/Moscow'}
const day=n=>new Date(n).toLocaleDateString('ru-RU',{...msk,day:'numeric',month:'long',year:'numeric'})
const time=n=>new Date(n).toLocaleTimeString('ru-RU',{...msk,hour:'2-digit',minute:'2-digit'})
const inputDate=n=>new Date(n+10800000).toISOString().slice(0,16)
const total=list=>list.reduce((sum,p)=>sum+p.coins,0)
const coinName=n=>n%100>=11&&n%100<=14?'Взлёт-коинов':n%10===1?'Взлёт-коин':[2,3,4].includes(n%10)?'Взлёт-коина':'Взлёт-коинов'
const url=id=>'/#outings/'+id
const sameDetails=(a,b)=>['title','starts','duration','location','description','theme','cover','film','coins','curatorId'].every(k=>a[k]===b[k])
function qr(token){
  const code=qrcode(0,'M')
  code.addData(location.origin+'/#attend/'+token)
  code.make()
  return code.createSvgTag({cellSize:8,margin:32,scalable:true,alt:'Одноразовый QR-код для регистрации'})
}
const wait=ms=>new Promise(r=>setTimeout(r,ms))

export function outingUI({app,modal,pop,request,esc,icon,message,coin,downloadCSV}){
  const cinema=cinemaUI({modal,pop,request,esc,icon,message})
  const money=n=>`<span class="out-coins">${coin}${n}</span>`
  const fields=p=>`<label>Имя<input name="first" autocomplete="given-name" placeholder="Например, Саша" required maxlength="48" value="${esc(p?.first)}"></label>
    <label>Фамилия<input name="last" autocomplete="family-name" placeholder="Например, Смирнова" required maxlength="48" value="${esc(p?.last)}"></label>`
  const btn=(act,label,cls='small',id='')=>`<button type="button" class="btn ${cls}" data-out="${act}" data-id="${id}">${label}</button>`
  const hero=(theme,cover)=>`<div class="out-hero">${artTag(theme,cover)}</div>`
  const back=`<a href="/#outings" class="out-back">${icon('arrow',18)} Клубы</a>`
  const status=e=>`<span class="out-state ${e.open?'is-open':''}">${e.open?'Идёт запись':'Закрыто'}</span>`
  const duration=n=>[Math.floor(n/60)?Math.floor(n/60)+' ч':'',n%60?n%60+' мин':''].filter(Boolean).join(' ')
  function info(e){
    return `<div class="out-info">
      <div>${icon('calendar')}<span>${day(e.starts)}</span></div>
      <div>${icon('clock')}<span>${time(e.starts)}–${time(e.starts+e.duration*60000)} мск · ${duration(e.duration)}</span></div>
      ${e.location?`<div>${icon('pin')}<span>${esc(e.location)}</span></div>`:''}</div>`
  }
  function card(e,manage=false){
    if(e.movie)return `<div class="out-poster cin-pass"><div class="out-text">
      <div class="cin-id">${cinema.image(e.movie,e.film)}<div>
        <${manage?'h1':'h2'}>${esc(e.title)}</${manage?'h1':'h2'}>
        ${e.title.includes(e.movie.title)?'':`<b>${esc(e.movie.title)}</b>`}
        ${cinema.byline(e.movie)}</div></div>
      ${info(e)}
      ${manage&&e.curatorName?`<div class="out-meta">${icon('people',17)} Ответственный · ${esc(e.curatorName)}</div>`:''}
      <div class="row"><span class="out-prize">${money(e.coins)}<span>${coinName(e.coins)} за участие</span></span>
      ${manage?btn('discuss','Обсуждение '+icon('arrow',16),'small yellow'):''}</div>
      ${!manage&&e.description?`<details class="cin-questions"><summary>О фильме</summary><p class="out-description">${esc(e.description)}</p></details>`:''}
      </div></div>`
    return `<div class="out-poster">${hero(e.theme,e.cover)}
      <div class="out-text">
      <div class="out-heading"><${manage?'h1':'h2'}>${esc(e.title)}</${manage?'h1':'h2'}>
      <span class="out-prize">${money(e.coins)}<span>${coinName(e.coins)} за участие</span></span></div>
      ${info(e)}
      ${manage&&e.curatorName?`<div class="out-meta">${icon('people',17)} Ответственный · ${esc(e.curatorName)}</div>`:''}
      ${!manage&&e.description?`<p class="out-description">${esc(e.description)}</p>`:''}</div></div>`
  }
  function list(pane,events,archived){
    pane.innerHTML=`<div class="out-section row between"><div class="row out-list-title"><h2>Клубы</h2>
      ${archived?`<a href="/#history/archive" class="out-back">Архив · ${archived} ${icon('arrow',16)}</a>`:''}</div>
      <div class="row cin-links">${cinema.button('Кинотека')}<a href="/#outings/new" class="btn yellow">${icon('plus',17)} Создать мероприятие</a></div></div>
    ${events.length?`<div class="out-list">${events.map(e=>`<a class="window out-preview" href="${url(e.id)}">
      <div class="out-cover">${artTag(e.theme,e.cover,e.film)}${status(e)}</div>
      <div class="out-copy"><h3>${esc(e.title)}</h3>
      <div class="out-meta">${icon('calendar',17)} ${day(e.date)} · ${time(e.date)} мск</div>
      ${e.curatorName?`<div class="out-meta">${icon('people',17)} Ответственный · ${esc(e.curatorName)}</div>`:''}
      <div class="out-bottom"><span>${icon('people',19)} Участников · ${e.people.length}</span>${money(e.coins)}${icon('arrow',19)}</div></div></a>`).join('')}</div>`:
    `<p class="out-intro">Выберите заготовку и покажите участникам QR-код с телефона.</p>
    <div class="out-list">${['clay','cinema','debate','games'].map(k=>`<a class="window out-preview" href="/#outings/new/${k}">${artTag(k)}
      <div class="out-quick"><div><h3>${themes[k][0]}</h3><span>${themes[k][1]} · ${duration(themes[k][2])}</span></div>${icon('arrow',22)}</div></a>`).join('')}</div>`}`
    pane.querySelector('[data-cinema]').onclick=()=>cinema.open()
    paintOutings(pane)
  }
  function history(pane,events){
    pane.insertAdjacentHTML('beforeend',`<section class="window panel out-history"><h2>Очные мероприятия</h2>
      <div>${events.map(e=>`<a href="${url(e.id)}" class="out-record">
        ${artTag(e.theme,e.cover,e.film)}<div><b>${esc(e.title)}</b><p>${new Date(e.date).toLocaleDateString('ru-RU',msk)} · ${time(e.date)}&nbsp;мск</p></div>
        <div class="out-counts"><span>${icon('people',18)} ${e.people.length}</span>${money(e.coins)}</div>${icon('arrow',18)}
      </a>`).join('')}</div></section>`)
    paintOutings(pane.lastElementChild)
  }
  async function submit(form,task){
    const send=form.querySelector('button[type=submit]'),err=form.querySelector('.problem')
    if(send.disabled)return
    send.disabled=true;err.textContent=''
    try{await task(Object.fromEntries(new FormData(form)))}
    catch(e){err.textContent=e.message;err.scrollIntoView({block:'nearest'})}
    finally{send.disabled=false}
  }
  function editor(e,initial,people,movie){
    const normalize=name=>name.trim().toLowerCase().replaceAll('ё','е')
    const names=new Map()
    for(const p of people){
      const key=normalize(p.name)
      names.set(key,(names.get(key)||0)+1)
    }
    const options=people.map(p=>{
      const suffix=names.get(normalize(p.name))>1?' · №'+p.id:''
      return `<option value="${p.id}" ${e?.curatorId===p.id?'selected':''}>${esc(p.name)}${suffix}</option>`
    }).join('')
    const key=e?.theme||(movie?'cinema':Object.hasOwn(themes,initial)?initial:'clay')
    const start=e?.starts||Math.ceil(Date.now()/300000)*300000
    app.innerHTML=`<div class="row between out-title">${back}<h1>${e?'Изменить мероприятие':'Новое мероприятие'}</h1></div>
      <form class="out-editor" data-outing="edit">
      <section class="window cin-selected" hidden></section>
      <section class="window out-gallery">
        <div class="cin-pick">${cinema.button('Выбрать фильм из кинотеки')}</div>
        <div class="out-sample">${hero(key,e?.cover)}</div>
        ${coverTools}
        <div class="out-select">
          <button type="button" class="btn" aria-label="Предыдущая обложка" data-step="-1">${icon('arrow',20)}</button>
          <div aria-live="polite"><b id="out-caption"></b><small id="out-number"></small></div>
          <button type="button" class="btn" aria-label="Следующая обложка" data-step="1">${icon('arrow',20)}</button>
        </div>
        <details class="out-library" ${matchMedia('(min-width:881px)').matches?'open':''}>
          <summary>${icon('grid',17)} Пиксельные обложки</summary>
          <div class="out-options">${Object.entries(themes).map(([k,[caption]])=>`<label class="out-option" title="${caption}">
            <input type="radio" name="theme" value="${k}" aria-label="${caption}" ${k===key?'checked':''}>${artTag(k)}<span>${caption}</span>
            </label>`).join('')}</div>
        </details>
      </section>
      <aside class="window panel stack out-settings">
      <h3>О мероприятии</h3>
      <label>Название<input name="title" value="${esc(e?.title??(isScene(key)?'':themes[key][0]))}" placeholder="Например, вечер у костра" maxlength="100" required></label>
      <label>Дата и время начала · мск<input name="starts" type="datetime-local" value="${inputDate(start)}" required></label>
      <div class="fields"><label>Длительность, мин<input name="duration" type="number" inputmode="numeric" min="1" max="1440" value="${e?.duration??themes[key][2]}" required></label>
      <label>Коины за участие<input name="coins" type="number" inputmode="numeric" min="0" max="10000" value="${e?.coins??1}" required></label></div>
      <label>Место<input name="location" value="${esc(e?.location)}" placeholder="Чайная, зелёный корпус" maxlength="120"></label>
      ${people.length?`<label>Ответственный куратор<select name="curatorId"><option value="">Без назначения</option>${options}</select></label>`:''}
      <label>Описание<textarea name="description" rows="2" maxlength="1500" placeholder="Что будем делать, что взять с собой">${esc(e?.description)}</textarea></label>
      <p class="hint" data-schedule></p>
      <div class="problem" role="alert"></div><button class="btn primary" type="submit">${e?'Сохранить':'Создать и показать QR-код'} ${icon('arrow')}</button>
      </aside></form>`
    paintOutings(app)
    const form=app.querySelector('.out-editor'),f=form.elements
    function schedule(){
      const ended=Date.parse(f.starts.value+'+03:00')+f.duration.valueAsNumber*60000<=Date.now()
      form.querySelector('[data-schedule]').textContent=ended?'Мероприятие попадёт в архив. Участников можно отметить вручную.':
        e&&!e.token?'После сохранения запись можно открыть вручную.':
        e?'QR-код обновится. Награда изменится только для новых участников.':'Запись откроется сразу и закроется в конце мероприятия.'
      if(!e)form.querySelector('[type=submit]').innerHTML=(ended?'Сохранить в архиве':'Создать и показать QR-код')+' '+icon('arrow')
    }
    f.starts.oninput=f.duration.oninput=schedule
    schedule()
    const keys=Object.keys(themes)
    const preview=form.querySelector('.out-sample'),library=form.querySelector('.out-library')
    function caption(k){
      form.querySelector('#out-caption').textContent=themes[k][0]
      form.querySelector('#out-number').textContent='Обложка '+(keys.indexOf(k)+1)+' из '+keys.length
    }
    caption(key)
    const picker=coverPicker(form,e?.cover,()=>{
      caption(f.theme.value)
      preview.innerHTML=hero(f.theme.value)
      paintOutings(preview)
    },modal,pop)
    const step=n=>{
      const next=(keys.indexOf(f.theme.value)+n+keys.length)%keys.length
      f.theme[next].click()
    }
    for(const button of form.querySelectorAll('[data-step]'))button.onclick=()=>step(+button.dataset.step)
    let startPoint
    preview.onpointerdown=ev=>{
      if(!ev.isPrimary)return
      startPoint={x:ev.clientX,y:ev.clientY}
      preview.setPointerCapture(ev.pointerId)
    }
    preview.onpointerup=ev=>{
      if(!ev.isPrimary||!startPoint)return
      const x=ev.clientX-startPoint.x,y=ev.clientY-startPoint.y
      startPoint=null
      if(Math.abs(x)>45&&Math.abs(x)>Math.abs(y)*1.5)step(x<0?1:-1)
    }
    preview.onpointercancel=()=>{startPoint=null}
    library.onclick=ev=>{
      if(ev.target.matches('input')&&picker.active()){
        picker.remove()
        caption(ev.target.value)
        preview.innerHTML=hero(ev.target.value)
        paintOutings(preview)
      }
      if(!ev.target.matches('input')||!ev.isTrusted||!ev.detail)return
      if(matchMedia('(max-width:880px)').matches){
        library.open=false
        form.querySelector('.out-select button').focus({preventScroll:true})
      }
      if(preview.getBoundingClientRect().top<0)preview.scrollIntoView({block:'nearest'})
    }
    let previous=key
    let titleEdited=false
    let film=null,draft
    const selected=form.querySelector('.cin-selected'),gallery=form.querySelector('.out-gallery')
    const choose=()=>cinema.open((movie,poster)=>selectMovie(movie,poster))
    function selectMovie(movie,poster,existing=false){
      if(!film)draft={title:f.title.value,description:f.description.value,duration:f.duration.value,titleEdited}
      film=poster
      if(!existing){
        f.title.value='Киноклуб «'+movie.title+'»'
        f.description.value=movie.description
        if(!e&&f.duration.valueAsNumber===themes[previous][2])f.duration.value=themes.cinema[2]
      }
      selected.hidden=false;gallery.hidden=true
      schedule()
      selected.innerHTML=`<div class="cin-screen">${artTag('cinema',null,film)}</div>
        <div class="cin-body"><div><h3>${esc(movie.title)}</h3>${cinema.byline(movie)}</div>
        <div class="row">${cinema.button('Заменить фильм')}<button type="button" class="text-link" data-unlink>Убрать</button></div>
        ${cinema.questions(movie)}</div>`
      paintOutings(selected)
      selected.querySelector('[data-cinema]').onclick=choose
      selected.querySelector('[data-unlink]').onclick=()=>{
        if(f.title.value==='Киноклуб «'+movie.title+'»')f.title.value=e?.film?themes.cinema[0]:draft.title
        if(f.description.value===movie.description)f.description.value=e?.film?'':draft.description
        if(!e&&f.duration.valueAsNumber===themes.cinema[2])f.duration.value=draft.duration
        titleEdited=draft.titleEdited
        film=null
        selected.hidden=true;gallery.hidden=false
        schedule()
        gallery.querySelector('[data-cinema]').focus({preventScroll:true})
      }
    }
    gallery.querySelector('[data-cinema]').onclick=choose
    if(movie)selectMovie(movie,e?.film||initial,!!e)
    f.title.oninput=()=>{titleEdited=!!f.title.value.trim()}
    form.onchange=ev=>{
      if(ev.target.name!=='theme')return
      picker.remove()
      const next=f.theme.value
      caption(next)
      preview.innerHTML=hero(next);paintOutings(preview)
      if(!e){
        if(!titleEdited)f.title.value=isScene(next)?'':themes[next][0]
        if(f.duration.valueAsNumber===themes[previous][2])f.duration.value=themes[next][2]
      }
      previous=next
      schedule()
    }
    form.onsubmit=event=>{
      event.preventDefault()
      submit(form,async v=>{
        const cover=film?null:picker.value()
        let version=e?.version
        if(e){
          const latest=await request('outing?id='+e.id+'&since='+outingRevision(e))
          if(!latest.unchanged){
            if(!sameDetails(latest,e))throw Error('Данные мероприятия изменились. Обновите страницу и проверьте их перед сохранением.')
            version=latest.version
          }
        }
        if(people.length)v.curatorId=v.curatorId?Number(v.curatorId):null
        const item=await request('outing',{...v,cover,film,theme:film?'cinema':v.theme,id:e?.id,version,action:e?'edit':'create',
          starts:Date.parse(v.starts+'+03:00'),duration:Number(v.duration),coins:Number(v.coins)})
        if(form.isConnected)location.href=url(item.id)
      })
    }
  }
  async function attend(token,current){
    const receipt='vz-checked-'+token
    const invalid=msg=>{app.innerHTML=`<section class="out-guest window"><div class="out-hero">${artTag('lake')}</div><div class="out-text stack">
      <h2>Нужен новый код</h2><p>${esc(msg)}</p><p>Попросите куратора показать действующий QR-код.</p></div></section>`;paintOutings(app)}
    const success=(n,theme,title,cover)=>{
      app.innerHTML=`<section class="out-guest out-receipt window">${hero(Object.hasOwn(themes,theme)?theme:'violet',cover)}
        <div class="out-text"><div class="out-check">${icon('check',24)}</div><h2>Вы в списке!</h2>
        ${title?`<h3>${esc(title)}</h3>`:''}<div class="out-gain">${money(n)} ${coinName(n)} за участие</div>
        <p>Куратор видит вашу отметку. Можно закрыть страницу.</p></div></section>`
      paintOutings(app)
    }
    const saved=sessionStorage.getItem(receipt)
    if(saved!=null){
      const record=JSON.parse(saved)
      return typeof record==='number'?success(record):success(record.coins,record.theme,record.title)
    }
    let info
    try{info=await request('attend',{action:'info',token,claim:true})}
    catch(e){if(current())invalid(e.message);return}
    if(!current())return
    app.innerHTML=`<section class="out-guest out-pass window">${card(info)}<form class="stack" data-outing="attend"><h3>Регистрация</h3>
      ${fields()}<p class="hint">Укажите имя и фамилию для начисления коинов. Эти данные видят организатор и администраторы центра.</p>
      <div class="problem" role="alert"></div><button type="submit" class="btn yellow">Отметиться ${icon('arrow')}</button>
      </form></section>`
    paintOutings(app)
    const form=app.querySelector('form')
    form.onsubmit=event=>{
      event.preventDefault()
      submit(form,async v=>{
        const result=await request('attend',{...v,action:'join',token,ticket:info.ticket})
        if(current())success(result.coins,info.theme,info.title,info.cover)
        sessionStorage.setItem(receipt,JSON.stringify({coins:result.coins,theme:info.theme,title:info.title}))
      })
    }
  }
  function manage(initial,current){
    let event=initial,posting=false,wake
    let offset=(initial.serverTime??Date.now())-Date.now()
    const self=url(event.id)
    app.innerHTML=`<div class="out-title row between">${back}<div class="row"><a href="${self}/edit" class="btn small">${icon('edit',16)} Изменить</a>${btn('export',icon('download',16)+'<span>Скачать</span> CSV')}</div></div>
      <div class="out-dashboard"><section class="window out-desk">
      ${card(event,true)}
      <div id="out-code"></div>
      ${event.description?`<details class="out-extra"><summary>Описание мероприятия</summary><p class="out-description">${esc(event.description)}</p></details>`:''}</section>
      <section class="window panel out-attendance"><div class="row between"><h2>Участники</h2>${btn('add',icon('plus',15)+' Вручную','small yellow')}</div>
      <div class="out-totals"></div><div class="out-search">${icon('search',19)}<input type="search" aria-label="Найти участника" id="out-search" placeholder="Поиск по имени или фамилии"></div>
      <div id="out-people"></div></section></div>`
    paintOutings(app)
    const root=app.querySelector('.out-dashboard'),search=app.querySelector('#out-search')
    const list=()=>event.visits.filter(p=>(p.first+' '+p.last+' '+p.first).toLowerCase().includes(search.value.trim().toLowerCase()))
    const online=()=>root.isConnected&&current()
    const remaining=()=>Math.min(event.qrExpires,outingEnd(event))-Date.now()-offset
    function tick(){
      if(!event.token)return
      const secs=Math.max(0,Math.ceil(remaining()/1000))
      const closing=outingEnd(event)<=event.qrExpires
      const label=secs?(closing?'До закрытия · ':'Новый QR через ')+secs+' с':closing?'Запись завершена':'Обновляем QR…'
      for(const node of document.querySelectorAll('.out-countdown span')){
        if(node.textContent!==label)node.textContent=label
      }
      for(const node of document.querySelectorAll('.out-qr'))node.classList.toggle('out-expired',!secs)
    }
    const htmlQR=()=>`<div class="out-qr">${qr(event.token)}</div>`
    function roster(){
      app.querySelector('.out-totals').innerHTML=`<div>${icon('people',24)}<span>В списке</span><b>${event.visits.length}</b></div><div>${coin}<span>Взлёт-коины</span><b>${total(event.visits)}</b></div>`
      const filtered=list()
      app.querySelector('#out-people').innerHTML=filtered.length?filtered.map((p,i)=>`<button class="out-person" data-out="correct" data-id="${p.id}">
        <span class="out-rank">${filtered.length-i}</span><div><b>${esc(p.first+' '+p.last)}</b><small>${day(p.arrived)} · ${time(p.arrived)}</small></div>
        ${money(p.coins)}${icon('edit',17)}</button>`).join(''):
        `<div class="out-empty">${event.visits.length?icon('search',28):icon('people',32)}
        <h3>${event.visits.length?'Никого не нашли':'Пока никого нет'}</h3>
        <p>${event.visits.length?'Проверьте имя или фамилию.':event.token?'Покажите QR-код первому участнику. Его имя и награда появятся здесь.':'Можно добавить участника вручную.'}</p></div>`
    }
    function display(big=false){
      const pane=big?modal.querySelector('.out-big'):app.querySelector('#out-code')
      if(!pane||big&&!modal.open)return
      const n=event.visits.length
      const status=n?`<span class="out-ok">${icon('check',16)} В списке · ${n}</span>`:'Готов к сканированию'
      const live=`<div class="out-live" role="status">${status}</div>`
      const countdown=`<div class="out-countdown">${icon('clock',16)}<span></span></div>`
      const rotate=btn('rotate',icon('refresh',15)+' Сменить код')
      const html=event.ended?`<div class="out-off"><b>Мероприятие завершено</b><a href="/#history/archive" class="btn small">Архив клубов ${icon('arrow',16)}</a></div>`:
        !event.token?`<div class="out-off"><b>Регистрация закрыта</b><p>Все отметки и начисления сохранены.</p>${btn('open','Открыть снова','primary')}</div>`:
        big?`${live}${htmlQR()}${countdown}${rotate}`:
        `<div class="out-scan">
          ${btn('large',icon('screen',18)+' Показать QR на весь экран','primary out-show-qr')}
          <button class="out-enlarge" data-out="large" aria-label="Увеличить QR-код">${htmlQR()}</button>
          <div class="out-guide">${live}${countdown}<p>После отметки код сменится сразу.</p>
          <div class="out-qr-actions">${btn('large',icon('screen',18)+' На весь экран','primary')}${rotate}</div></div>
        </div><div class="out-stop"><span class="out-state is-open">Идёт запись</span>${btn('close','Закрыть регистрацию','small')}</div>`
      pane.innerHTML=html
      tick()
    }
    function refresh(next){
      if(!online()||next.unchanged||next.version<event.version||outingRevision(next)===outingRevision(event))return
      if(!sameDetails(next,event)){
        location.reload();return
      }
      const rotated=next.version===event.version&&!next.ended
      if(rotated&&next.qrExpires<event.qrExpires)return
      event=next
      if(event.serverTime)offset=event.serverTime-Date.now()
      display();display(true)
      if(!rotated)roster()
    }
    async function action(act,values={},version=event.version){
      if(posting)throw Error('Дождитесь сохранения.')
      posting=true
      try{
        const result=await request('outing',{...values,action:act,id:event.id,version})
        refresh(result)
      }finally{posting=false}
    }
    function person(p){
      function currentVersion(){
        const row=p&&event.visits.find(v=>v.id===p.id)
        if(p&&(!row||row.first!==p.first||row.last!==p.last||row.coins!==p.coins))throw Error('Отметка изменилась. Откройте её заново.')
        return event.version
      }
      pop(p?'Участник':'Отметить вручную',`<form class="stack" data-outing="participant">
        ${fields(p)}<label>Взлёт-коины<input type="number" name="coins" value="${p?.coins??event.coins}" inputmode="numeric" min="0" max="10000" required></label>
        <div class="problem" role="alert"></div><button class="btn primary" type="submit">Сохранить</button>
        ${p?'<button type="button" class="text-link out-remove">Убрать из списка</button>':''}</form>`)
      const form=modal.querySelector('form')
      form.onsubmit=e=>{
        e.preventDefault()
        submit(form,async v=>{
          await action(p?'correct':'add',{...v,coins:+v.coins,visit:p?.id},currentVersion())
          modal.close()
        })
      }
      if(p)form.querySelector('.out-remove').onclick=()=>{if(confirm('Убрать участника и отменить начисление коинов?'))submit(form,async()=>{
        await action('remove',{visit:p.id},currentVersion());modal.close()
      })}
    }
    const click=async e=>{
      const b=e.target.closest('[data-out]')
      if(!b||!online()||posting)return
      const act=b.dataset.out
      try{
        if(act==='discuss')return cinema.discuss(event.film)
        if(act==='export')return downloadCSV([
          ['Мероприятие','Дата','Время МСК','Место','Имя','Фамилия','Дата отметки','Время МСК','Взлёт-коины'],
          ...event.visits.map(v=>[event.title,day(event.starts),time(event.starts),event.location,v.first,v.last,day(v.arrived),time(v.arrived),v.coins]),
          ['Всего',event.visits.length,'','','','','','',total(event.visits)]],'vzlet-event-'+event.id.slice(0,8))
        if(act==='add')return person()
        if(act==='correct')return person(event.visits.find(p=>p.id===b.dataset.id))
        if(act==='large'){
          pop(esc(event.title),'<div class="out-big"></div>',true)
          modal.classList.add('out-dialog')
          display(true)
          modal.querySelector('.out-big').onclick=click
          modal.addEventListener('close',()=>{wake?.release().catch(()=>{});modal.classList.remove('out-dialog')},{once:true})
          try{wake=await navigator.wakeLock?.request('screen');if(!modal.open)await wake?.release()}catch{}
          return
        }
        if(act==='close'&&!confirm('Закрыть регистрацию? Текущий код перестанет работать.'))return
        if(act==='rotate'&&!confirm('Заменить QR-код? Открытые анкеты по старому коду перестанут действовать.'))return
        await action(act)
      }catch(err){message(err.message)}
    }
    app.querySelectorAll('[data-out],.out-dashboard').forEach(el=>{if(!root.contains(el)||el===root)el.onclick=click})
    search.oninput=roster
    display();roster()
    const countdown=setInterval(()=>{
      if(!online())return clearInterval(countdown)
      if(!document.hidden)tick()
    },250)
    async function watch(){
      let failed=false
      while(online()){
        const left=remaining()
        await wait(event.token?(left>0?Math.min(1100,left+30):1100):6000)
        if(!online())break
        if(document.hidden||posting)continue
        try{
          const next=await request('outing?id='+event.id+'&since='+outingRevision(event))
          refresh(next)
          if(failed&&online()){display();display(true)}
          failed=false
        }catch(e){
          if(!online())break
          if(e.status===401){location.reload();break}
          failed=true
          for(const node of document.querySelectorAll('.out-live'))node.textContent='Нет связи. Проверяем код…'
        }
      }
    }
    watch()
  }
  async function route(id,mode,current,admin){
    const editing=id==='new'||mode==='edit'
    const [event,people]=await Promise.all([
      id==='new'?null:request('outing?id='+encodeURIComponent(id)),
      editing&&admin?request('outing-curators'):[]
    ])
    const film=event?.film||(id==='new'&&mode&&!Object.hasOwn(themes,mode)?mode:null)
    const movie=editing&&film?await cinema.find(film):null
    if(!current())return
    if(editing)editor(event,mode,people,movie)
    else manage(event,current)
  }
  return {list,attend,route,history,discuss:cinema.discuss}
}
