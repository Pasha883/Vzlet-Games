import {campus} from './campus.js'
import {workspace,pixel} from './workspace.js'
import {reportsPage} from './reports.js'
import {outingUI} from './outings.js'
import {outingEnd} from './outing-types.js'
import {readRules,ruleFields} from './board.js'
import {bankRowKey,games,tourOptions} from './games.js'
import {paint} from './art.js'
import {pictureFrame,paintPictures} from './media.js'

export const coin='<img class="coin" src="/coin.svg" width="22" height="22" alt="Взлёт-коины">'
export const rosterLines=v=>String(v||'').split(/[\n;,]+/).map(x=>x.trim()).filter(Boolean)
export function rewardFields(settings){
  const count=settings.places.length
  return `<div class="reward-box stack"><div class="row"><h3>${coin} Взлёт-коины</h3></div>
    <div class="fields"><label>Число призовых мест<input name="placeCount" type="number" min="0" max="30" value="${count}" required></label>
    <label>За участие<input type="number" name="participation" min="0" max="10000" required value="${settings.participation}"></label></div>
    <div class="places">${settings.places.map(placeField).join('')}</div>
    <label class="vote"><input name="stack" type="checkbox" ${settings.stack?'checked':''}>Добавлять награду за участие к призовой</label>
    <p class="hint">Каждый участник команды получает указанную сумму. При равном счёте команды делят место, следующее место пропускается.</p>
    <div class="reward-example"></div></div>`
}
const placeField=(v,i)=>`<label>${i+1}-е место<input name="place" type="number" min="0" max="10000" required value="${v}"></label>`
export function readRewards(form){
  const data=new FormData(form)
  return {places:data.getAll('place').map(Number),participation:Number(data.get('participation')),stack:data.has('stack')}
}
export function updateRewards(form){
  const count=form.elements.placeCount.valueAsNumber
  if(!Number.isInteger(count)||count<0||count>30)return
  const root=form.querySelector('.places')
  while(root.children.length>count)root.lastElementChild.remove()
  while(root.children.length<count){
    const i=root.children.length
    const n=i?Math.max(0,Number(root.lastElementChild.querySelector('input').value)-1):5
    root.insertAdjacentHTML('beforeend',placeField(n,i))
  }
  const {places,participation,stack}=readRewards(form)
  form.querySelector('.reward-example').textContent=places.length?
    'Итого за 1-е место — '+(places[0]+(stack?participation:0))+', за участие без призового места — '+participation+'.':
    'Все участники получат поровну — '+participation+'.'
}
export function downloadCSV(rows,name){
  const csv=rows.map(row=>row.map(v=>'"'+(typeof v==='string'&&/^[\s]*[=+@-]/.test(v)?"'":'')+String(v??'').replaceAll('"','""')+'"').join(';')).join('\r\n')
  const link=document.createElement('a')
  link.href=URL.createObjectURL(new Blob(['\ufeff',csv],{type:'text/csv;charset=utf-8'}))
  link.download=name+'.csv'
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),1000)
}
export function cabinetUI({app,modal,pop,request,esc,icon,tile,date,message,listen,stopSound,known,home,gameCards,header}){
  let me=null,stats=null,draft=null,tracks=[],sequence=0,visiblePeople=[],active=false,archiveTimer
  const $=s=>document.querySelector(s)
  const button=(cmd,label,cls='small',id='')=>`<button type="button" class="btn ${cls}" data-cmd="${cmd}" data-value="${esc(id)}">${label}</button>`
  const outings=outingUI({app,modal,pop,request,esc,icon,message,coin,downloadCSV})
  const allEvents=()=>[...stats.history,...(stats.outings||[])].sort((a,b)=>b.date-a.date)
  const hub=workspace({app,modal,pop,esc,icon,coin,tile})
  const link=(hash,title,cls='')=>`<a href="/#${hash}" class="btn ${cls}">${title}</a>`
  const guest=()=>Object.values(known()).filter(r=>/^\d{6}$/.test(r.code)&&localStorage.getItem('vz-host-'+r.code))
  const nameKey=n=>n.normalize('NFC').trim().replace(/\s+/gu,' ').toLowerCase()
  function authPage(register){
    app.innerHTML=`<section class="p-gate window">
      <div class="p-land"><canvas class="campus" width="160" height="160" aria-hidden="true"></canvas><div><h1>Кабинет<br><span>куратора</span></h1>
      <p>Игры, клубы и учёт посещаемости</p></div></div>
      <form class="stack" id="auth" data-panel="${register?'register':'login'}">
        <h2>${register?'Регистрация':'Вход'}</h2>
        ${register?'<label>Код приглашения<input name="invite" placeholder="Код от администратора" autocomplete="off" required maxlength="64"></label><label>Имя и фамилия<input name="name" autocomplete="name" required maxlength="48"></label>':''}
        <label>Логин<input name="login" placeholder="Введите логин" autocapitalize="off" minlength="3" maxlength="40" autocomplete="username" required></label>
        <label>Пароль<span class="p-pass"><input name="password" type="password" required autocomplete="${register?'new-password':'current-password'}" placeholder="${register?'Не менее 8 символов':'Введите пароль'}" minlength="8" maxlength="128">
        <button type="button" id="toggle-password" aria-label="Показать пароль">${pixel('eye',22)}</button></span></label>
        <div class="problem" role="alert"></div>
        <button class="btn primary" type="submit">${register?'Создать кабинет':'Войти'} ${icon('arrow')}</button>
        <div class="p-alt">${register?'Уже есть кабинет?':'Есть приглашение?'} <a class="text-link" href="/#${register?'login':'register'}${esc(location.hash.match(/^#(?:register|login|random)(\/.*)$/)?.[1])}">${register?'Войти':'Регистрация'}</a></div>
      </form></section>`
    campus($('.campus'))
    $('#toggle-password').onclick=e=>{
      const input=$('#auth [name=password]')
      input.type=input.type==='password'?'text':'password'
      e.currentTarget.setAttribute('aria-label',input.type==='password'?'Показать пароль':'Скрыть пароль')
    }
  }
  function allPeople(history){
    const people=new Map()
    for(const game of history){
      for(const row of game.people){
        const id=nameKey(row.name)
        if(!people.has(id))people.set(id,{name:row.name,coins:0,participation:0,prize:0,events:[]})
        const person=people.get(id)
        for(const field of ['coins','participation','prize'])person[field]+=row[field]||0
        person.events.push({...row,outing:game.outing,code:game.code,title:game.title,date:game.date,gameNo:game.gameNo})
      }
    }
    return [...people.values()].sort((a,b)=>a.name.localeCompare(b.name,'ru'))
  }
  const eventURL=r=>r.outing?"/#outings/"+r.outing:`/?host=${r.code}&report=${r.gameNo}`
  function historyRows(history){
    return history.map(r=>`<a class="history record" href="${eventURL(r)}"><div><b>${esc(r.title)}</b>
      <p>${date(r.date)} · № ${r.code} · Команд — ${r.teams}</p>
      <p>Вопросов — ${r.questions} · Верных ответов — ${r.right}</p></div>
      <div class="record-numbers"><span>${icon('people')} ${r.people.length}</span><span>${coin} ${r.coins}</span>${icon('arrow')}</div></a>`).join('')
  }
  function gameLibrary(pane){
    const live=stats.live.map(r=>`<a href="/?host=${r.code}" class="history"><div><b>${esc(r.title)}</b><p>№ ${r.code} · ${r.phase==='lobby'?'Сбор команд':'Идёт игра'} · Команд — ${r.teams}</p></div><span>Пульт ${icon('arrow')}</span></a>`).join('')
    pane.innerHTML=`<div class="row between p-title"><h1>Игры</h1>${button('create-game',icon('plus')+'Создать игру','yellow')}</div>${live?`<section class="window panel"><h3>Открытые комнаты</h3>${live}</section>`:''}
      <section class="cards hub-games">${gameCards()}</section>
      <div class="row between"><h2>Мои игры</h2><a href="/#history" class="text-link">Мои отчёты →</a></div>
      <div class="studio-list">${stats.templates.map(item=>`<article class="window custom">
        <div class="cover">${tile(item.kind)}</div><div class="stack">
        <small>${games[item.kind].title} · Вопросов — ${item.amount}</small>
        <h3>${esc(item.title)}</h3>
        <div class="row">${button('launch-pack',icon('play',14)+'Играть','primary small',item.id)}${link('edit/'+item.id,'Изменить','small')}</div></div></article>`).join('')}</div>
      ${!stats.templates.length?`<section class="window welcome">
        <div class="cover">${tile('word')}</div><div class="stack"><h3>Соберите первую игру</h3>
        <p>Начните с чистого листа или возьмите готовый набор. У каждой игры свои вопросы, таймер и награды. После запуска её можно провести ещё раз.</p>
        <div>${button('create-game','Выбрать формат '+icon('arrow'),'primary')}</div></div></section>`:''}
      ${stats.history.length?`<section class="window panel"><div class="row between"><h3>Последние игры</h3><a href="/#history" class="text-link">Вся статистика</a></div>${historyRows(stats.history.slice(0,3))}</section>`:''}`
    paint(pane)
  }
  function peoplePage(pane){
    pane.innerHTML=`<section class="window panel"><div class="row between"><h2>${me.admin?'Мои участники':'Участники'}</h2>${button('export','Скачать CSV','small yellow')}</div>
      <p>Одинаковые имена суммируются. Для тёзок укажите инициалы или группу в составе команды.</p>
      <div class="fields"><label>Найти участника<input id="searchPerson" type="search" placeholder="Имя или псевдоним"></label><label>Игра или мероприятие<select id="filterGame"><option value="">Все события</option>
      ${allEvents().map((g,i)=>`<option value="${i}">${esc(g.title)} · ${date(g.date)}${g.outing?' · Мероприятие':' · № '+g.code}</option>`).join('')}</select></label></div>
      <div id="peopleTable"></div></section>`
    $('#filterGame').onchange=peopleRows
    $('#searchPerson').oninput=peopleRows
    peopleRows()
  }
  function peopleRows(){
    const value=$('#filterGame').value
    const list=value===''?allEvents():[allEvents()[+value]]
    const term=nameKey($('#searchPerson').value)
    visiblePeople=allPeople(list).filter(p=>nameKey(p.name).includes(term))
    const total=visiblePeople.reduce((sum,p)=>sum+p.coins,0)
    $('[data-cmd="export"]').disabled=!visiblePeople.length
    $('#peopleTable').innerHTML=visiblePeople.length?`<div class="row between"><b>Найдено — ${visiblePeople.length}</b><span class="row">${coin} ${total}</span></div>
    <div class="scroll"><table><thead><tr><th>Имя</th><th>События</th><th>За участие</th><th>Призовые</th><th>Всего</th></tr></thead><tbody>
    ${visiblePeople.map((p,i)=>`<tr><td>${button('person',esc(p.name),'as-link',i)}</td><td data-caption="События">${p.events.length}</td><td data-caption="Участие">${p.participation}</td><td data-caption="Призы">${p.prize}</td><td data-caption="Всего"><b>${p.coins}</b></td></tr>`).join('')}</tbody></table></div>`:'<p>Нет участников. Проверьте фильтр или заполните составы в отчёте об игре.</p>'
  }
  function person(i){
    const p=visiblePeople[i]
    pop(esc(p.name),`<div class="row">${coin} Всего — ${p.coins}</div>${p.events.map(ev=>`<a class="history" href="${eventURL(ev)}"><div><b>${esc(ev.title)}</b><p>${date(ev.date)} · ${ev.outing?'Мероприятие':esc(ev.team)+' · '+(ev.place?ev.place+'-е место':'Команда выбыла')}</p><p>За участие — ${ev.participation}, призовые — ${ev.prize}</p></div><b>+${ev.coins}</b></a>`).join('')}`)
  }
  function exportPeople(){
    const rows=[['Имя','Событий','За участие','За места','Всего'],...visiblePeople.map(p=>[p.name,p.events.length,p.participation,p.prize,p.coins]),
      [],['Имя','Игра','Дата','Комната','Команда','Место','За участие','За место','Всего']]
    for(const p of visiblePeople)for(const e of p.events)rows.push([p.name,e.title,date(e.date),e.outing?'Мероприятие':e.code,e.team,e.place??(e.outing?'':'Выбыла'),e.participation,e.prize,e.coins])
    downloadCSV(rows,'vzlet-coins')
  }
  async function invitations(pane){
    const list=await request('invites')
    pane.innerHTML=`<section class="window panel"><div class="row between"><h2>Приглашения</h2>${button('issue',icon('plus')+'Новый код','primary')}</div>
      <p>Один код открывает регистрацию одного куратора и действует 7 дней. Код показывается только при выпуске. Кураторы видят статистику своих игр и мероприятий.</p>
      ${list.map(i=>`<div class="invite-line"><span>№ ${i.id} · ${date(i.created)}</span>${i.used?'Использован':i.revoked?'Отозван':i.expires<Date.now()?'Истёк':button('revoke','Отозвать','small',i.id)}</div>`).join('')}</section>`
  }
  function formatChooser(){
    pop('Новая игра',`<div class="formats">${Object.entries(games).map(([k,g])=>`<section><div class="cover">${tile(k)}</div><b>${g.title}</b>
      <select aria-label="Набор · ${g.title}" data-format="${k}">${tourOptions(k)}</select>
      <button type="button" class="btn small yellow full" data-action="random" data-id="${k}">${icon('dice',16)} Случайная игра</button>
      <div class="row">${link('copy/'+k+'/1','Из набора','small primary')}${link('new/'+k,'С нуля','small')}</div></section>`).join('')}</div>`,true)
    for(const select of modal.querySelectorAll('[data-format]')){
      select.onchange=()=>select.parentElement.querySelector('a').href='/#copy/'+select.dataset.format+'/'+select.value
    }
  }
  function blank(kind,i){
    return {q:'',a:'',topic:kind==='board'?'Тема 1':'Вопрос №'+(i+1),points:(i+1)*100,options:['','','',''],correct:0,track:kind==='music'?0:null}
  }
  async function editPage(page,id,round,seq){
    const template=page==='random'?await request('pack',{kind:id,plan:JSON.parse(decodeURIComponent(round))}):
      page==='edit'?await request('template?id='+encodeURIComponent(id)):await request('pack?kind='+encodeURIComponent(id)+(round?'&round='+encodeURIComponent(round):''))
    if(seq!==sequence)return
    draft=template
    if(page==='new'){
      draft.title=''
      draft.questions=[blank(draft.kind,0)]
    }
    const songs=['music','board'].includes(draft.kind)?(await request('pack?bank=1&kind=music')).questions:[]
    if(seq!==sequence)return
    tracks=songs
    app.innerHTML=`<div class="row between cab-top"><a class="text-link" href="/#games">← Мои игры</a><span class="tag">${games[draft.kind].title}</span></div>
    <form class="builder" id="builder" data-panel="builder">
      <div class="stack">
        <section class="window panel"><h2>${page==='edit'?'Редактор игры':'Новая игра'}</h2>
          <div class="fields title-fields"><label>Название игры<input name="title" value="${esc(draft.title)}" placeholder="Например, Космический вечер" maxlength="80" required></label>
          <label>${games[draft.kind].type==='buzz'?'На ответ':'Таймер'}, сек.<input name="seconds" type="number" value="${draft.seconds}" min="5" max="180" required></label></div>
          ${games[draft.kind].type==='buzz'?`<p class="hint">Таймер запускается, когда команда нажимает «Есть ответ!».${draft.kind==='board'?' Для кота в мешке отсчёт начинается после его приземления.':''}</p>`:''}
        </section>
        ${draft.kind==='board'?`<section class="window panel"><details><summary>Кот в мешке, модификаторы и суперфинал</summary>${ruleFields(draft.rules,esc)}</details></section>`:''}
        <div class="row between"><h3 id="count"></h3><div class="row">${button('bank',icon('grid',15)+'Банк вопросов','small primary') }${button('add-q',icon('plus',14)+'Вопрос')}</div></div>
        <div id="questions" class="stack"></div>
        <div class="row">${button('add-q',icon('plus',16)+'Добавить вопрос') }${button('bank',icon('grid',15)+'Банк вопросов','small primary')}</div>
      </div>
      <aside class="window panel stack">${rewardFields(draft.rewards)}<div class="problem" role="alert"></div>
        <button class="btn primary" type="submit">Сохранить игру</button>
        ${button('save-launch','Сохранить и играть','yellow')}
        ${draft.id?button('save-copy','Сохранить копию'):''}
      </aside>
    </form>`
    drawQuestions()
    updateRewards($('#builder'))
  }
  async function questionBank(){
    stopSound()
    capture()
    const game=draft
    const {questions}=await request('pack?bank=1&kind='+game.kind)
    if(game!==draft||!$('#builder'))return
    const board=game.kind==='board'
    const topics=[...new Set(questions.map(q=>q.topic))]
    const used=q=>game.questions.some(t=>q.q===t.q&&(q.track??null)===(t.track??null))
    const levels=['Все уровни','Лёгкий','Средний','Сложный']
    const cards=game.questions
    const empty=cards.length===1&&!cards[0].q&&!cards[0].a&&!cards[0].options?.some(Boolean)
    const start=empty?0:cards.length, limit=100-start
    if(!limit)return message('В игре уже есть 100 вопросов.')
    pop('Банк вопросов',`<div class="bank-tools stack">
      <button type="button" class="bank-toggle" aria-expanded="false" aria-controls="bank-filters">Фильтры и поиск</button>
      <div id="bank-filters" class="stack">
      <div class="fields bank-selects"><select id="bank-round" aria-label="Набор вопросов"><option value="">Все наборы</option>${tourOptions(game.kind)}</select>
      <select id="bank-level" aria-label="Сложность">${levels.map((text,i)=>`<option value="${i}">${text}</option>`).join('')}</select>
      ${board||game.kind==='music'?`<select id="bank-format" aria-label="Тип вопроса"><option value="">Все форматы</option>
        ${board?'<option value="hybrid">Словосклейки</option><option value="luck">На удачу</option><option value="photo">Что скрыто?</option><option value="text">Текст</option>':''}
        <option value="record">Аудиозаписи</option><option value="notes">Нотные мотивы</option></select>`:''}</div>
      <div class="fields"><label>Поиск<input id="bank-search" type="search" placeholder="Тема, вопрос или ответ"></label>
      ${board?`<label>Тема<select id="bank-topic"><option value="">Все темы · ${topics.length}</option>${topics.map(topic=>`<option>${esc(topic)}</option>`).join('')}</select></label>`:''}</div>
      </div>
      <div class="row between"><span id="matches" class="hint"></span><div class="row"><button id="random-set" class="btn small" type="button">Случайный набор</button><button class="btn small" id="mark" type="button">Выбрать все</button></div></div></div>
      <div class="bank-list">${questions.map((q,i)=>`<label class="bank-card">
        <span class="row"><input type="checkbox" value="${i}" ${used(q)?'disabled':''}>
        ${esc(q.topic)}${board?' · '+q.points:''}${q.round?' · Тур '+q.round:' · Разминка'} · ${levels[q.level]}${used(q)?' · Уже в игре':''}</span>
        <b>${esc(q.q)}</b>${pictureFrame(q.picture,true)}
        ${q.audio?.recording?`<audio controls preload="none" src="/media/${q.audio.recording}.mp3" aria-label="Прослушать запись"></audio>`:''}
        <span class="hint">${esc(q.a)}</span></label>`).join('')}</div>
      <div class="bank-foot row between"><div class="row"><span id="marked"></span><button type="button" class="text-link" id="clear-marked">Сбросить</button></div><button id="insert" class="btn yellow">Добавить в игру</button></div>`,true)
    paintPictures(modal)
    const recordings=[...modal.querySelectorAll('audio')]
    for(const sound of recordings)sound.onplay=()=>recordings.forEach(other=>{if(sound!==other)other.pause()})
    modal.addEventListener('close',()=>recordings.forEach(sound=>sound.pause()),{once:true})
    const items=[...modal.querySelectorAll('.bank-card')], boxes=items.map(e=>e.querySelector('input'))
    const available=()=>boxes.filter((b,i)=>!items[i].hidden&&!b.disabled)
    const selected=()=>boxes.filter(b=>b.checked).map(b=>questions[+b.value])
    const remaining=()=>limit-selected().length
    const update=()=>{
      const count=selected().length, free=limit-count
      const visible=available(), unchecked=visible.filter(b=>!b.checked)
      $('#marked').textContent='Выбрано '+count+' из '+limit
      $('#clear-marked').hidden=!count
      $('#insert').disabled=!count
      $('#random-set').disabled=!free||!unchecked.length
      $('#mark').disabled=!visible.length||!free&&visible.length===unchecked.length
      $('#mark').textContent=!unchecked.length||!free?'Снять выбор':unchecked.length>free?'Первые '+free:'Выбрать все'
    }
    const toggle=modal.querySelector('.bank-toggle')
    toggle.onclick=()=>toggle.setAttribute('aria-expanded',String(toggle.getAttribute('aria-expanded')!=='true'))
    const haystack=questions.map(q=>nameKey([q.topic,q.q,q.a].join(' ')))
    const filter=()=>{
      const term=nameKey($('#bank-search').value), topic=$('#bank-topic')?.value,round=$('#bank-round').value,level=Number($('#bank-level').value)
      const format=$('#bank-format')?.value
      items.forEach((card,i)=>{
        const q=questions[i]
        const type=q.chance?'luck':q.picture?.hybrid?'hybrid':q.picture?'photo':q.audio?.recording?'record':q.audio?'notes':'text'
        card.hidden=Boolean(format&&type!==format||round&&String(q.round)!==round||topic&&q.topic!==topic||level&&q.level!==level)||!haystack[i].includes(term)
      })
      for(const audio of recordings)if(audio.closest('.bank-card').hidden)audio.pause()
      const n=[format,round,topic,level,term].filter(Boolean).length
      toggle.textContent='Фильтры и поиск'+(n?' · '+n:'')
      $('#matches').textContent='Найдено — '+items.filter(e=>!e.hidden).length+' из '+questions.length
      modal.scrollTop=0;update()
    }
    $('#bank-search').oninput=filter
    $('#bank-level').onchange=filter
    $('#bank-round').onchange=()=>{
      if(board){
        const round=$('#bank-round').value
        $('#bank-topic').value=''
        for(const opt of $('#bank-topic').options)opt.hidden=Boolean(opt.value&&round&&!questions.some(q=>q.topic===opt.value&&String(q.round)===round))
        $('#bank-topic').options[0].textContent='Все темы · '+([...$('#bank-topic').options].filter(o=>!o.hidden).length-1)
      }
      filter()
    }
    if(board)$('#bank-topic').onchange=filter
    if($('#bank-format'))$('#bank-format').onchange=filter
    boxes.forEach(b=>b.onchange=()=>{
      if(remaining()<0){b.checked=false;message('В игре может быть до 100 вопросов.')}
      update()
    })
    $('#clear-marked').onclick=()=>{
      boxes.forEach(b=>b.checked=false)
      update()
    }
    $('#mark').onclick=()=>{
      const visible=available(), free=remaining()
      const unchecked=visible.filter(b=>!b.checked)
      if(!free||!unchecked.length)visible.forEach(b=>b.checked=false)
      else unchecked.slice(0,free).forEach(b=>b.checked=true)
      update()
    }
    $('#random-set').onclick=()=>{
      const pool=available().filter(b=>!b.checked)
      const grouped=new Map()
      for(const box of pool){
        const key=board?bankRowKey(questions[box.value]):box.value
        if(!grouped.has(key))grouped.set(key,[])
        grouped.get(key).push(box)
      }
      const groups=[...grouped.values()]
      let free=remaining(), goal=board?6:game.kind==='word'?10:8
      while(groups.length&&goal&&free){
        const [group]=groups.splice(Math.floor(Math.random()*groups.length),1)
        for(const box of group.slice(0,free)){box.checked=true;free--}
        goal--
      }
      update()
    }
    $('#insert').onclick=()=>{
      const stage=cards.at(-1)?.stage||1
      cards.splice(start,empty?1:0,...selected().map(q=>({...q,stage})))
      modal.close()
      drawQuestions()
      document.querySelectorAll('.q-card')[start].scrollIntoView({block:'start'})
    }
    filter()
  }
  function drawQuestions(){
    const stages=draft.questions.at(-1)?.stage||1
    $('#count').textContent='Вопросы · '+draft.questions.length+(stages>1?' · Туров '+stages:'')
    $('#questions').innerHTML=draft.questions.map((q,i)=>{
      const kind=draft.kind
      const track=q.picture?.hybrid?pictureFrame(q.picture):q.chance?'<p class="hint">На удачу · За промах снимается цена вопроса. Пропуск без штрафа.</p>':q.picture?`<div class="picture-preview stack">${pictureFrame(q.picture,true)}
          ${button('picture-toggle','Открыть картинку','small',i)}</div>`:
        q.media&&q.audio?.recording?`<div class="row"><b>Аудиозапись</b>${button('sample','▶ Прослушать','small',i)}</div>`:
        ['music','board'].includes(kind)?`<label>Мелодия<select class="track">${kind==='board'?'<option value="">Без звука</option>':''}
        ${tracks.map((t,j)=>`<option value="${j}" ${q.track===j?'selected':''}>${t.audio.recording?'♫ ':''}${esc(t.a)}</option>`).join('')}</select></label>
        <div>${button('sample','▶ Прослушать','small',i)}</div>`:''
      const answer=kind==='word'?`<label>Варианты ответа</label><p class="hint">Отметьте верный вариант.</p>${q.options.map((o,j)=>`<label class="row"><input type="radio" name="answer${i}" value="${j}" ${j===q.correct?'checked':''}><input class="variant" value="${esc(o)}" required maxlength="100" placeholder="Вариант ${j+1}"></label>`).join('')}`:
        `<label>${q.chance?'Варианты':'Верный ответ'}<textarea class="solution" rows="2" required maxlength="500" ${q.chance?'readonly':''}>${esc(q.a)}</textarea></label>`
      const stage=q.stage||1
      const heading=stages>1&&(!i||stage!==(draft.questions[i-1].stage||1))
      return `${heading?`<h3 class="stage-heading">Тур ${stage}</h3>`:''}<section class="window panel q-card">
        <div class="row between"><b>№ ${i+1}</b><div class="row">
        ${i?button('up','↑','small',i):''}${i<draft.questions.length-1?button('down','↓','small',i):''}
        ${draft.questions.length>1?button('remove-q','Убрать','small',i):''}</div></div>
        <div class="fields"><label>${kind==='board'?'Тема':'Подзаголовок'}<input class="topic" value="${esc(q.topic)}" required maxlength="64"></label>
        ${kind==='board'?`<label>Стоимость<input class="points" type="number" min="1" max="10000" value="${q.points}" required></label>`:''}</div>
        <label>Вопрос<textarea class="prompt" rows="2" maxlength="600" required>${esc(q.q)}</textarea></label>
        ${track}${answer}
      </section>`
    }).join('')
    paintPictures($('#questions'))
    document.querySelectorAll('.q-card').forEach(el=>{
      const sel=el.querySelector('.track')
      if(sel){
        let previous=tracks[Number(sel.value)]
        const toggle=()=>{el.querySelector('[data-cmd="sample"]').hidden=!sel.value}
        sel.onchange=()=>{
          stopSound()
          const item=tracks[Number(sel.value)]
          if(draft.kind==='music'&&item){
            for(const [name,field] of [['prompt','q'],['solution','a'],['topic','topic']]){
              const input=el.querySelector('.'+name)
              if(!input.value||input.value===previous?.[field]||field==='topic'&&/^Вопрос №\d+$/.test(input.value))
                input.value=item[field]
            }
            previous=item
          }
          toggle()
        }
        toggle()
      }
    })
  }
  function capture(){
    const form=$('#builder')
    draft.title=form.elements.title.value
    draft.seconds=Number(form.elements.seconds.value)
    draft.rewards=readRewards(form)
    if(draft.kind==='board')draft.rules=readRules(form)
    draft.questions=Array.from(form.querySelectorAll('.q-card'),(el,i)=>{
      const val=sel=>el.querySelector(sel)?.value
      const {media,picture,audio,chance}=draft.questions[i]
      return {...(media?{media,picture,audio}:picture?{picture}:chance?{chance}:{}),stage:draft.questions[i].stage||1,topic:val('.topic'),q:val('.prompt'),a:val('.solution'),points:Number(val('.points')||1),
        track:val('.track')?Number(val('.track')):null,options:Array.from(el.querySelectorAll('.variant'),x=>x.value),correct:Number(val('input[type="radio"]:checked'))}
    })
  }
  async function launch(templateId){
    const result=await request('create',{templateId})
    location.assign('/?host='+result.code)
  }
  async function save(mode){
    if(!$('#builder').reportValidity())return
    capture()
    const result=await request('template',{...draft,id:mode==='copy'?null:draft.id})
    if(mode==='play'){Object.assign(draft,result);return launch(result.id)}
    location.hash='games';message('Игра сохранена')
  }
  async function run(task){
    if(active)return
    active=true
    const problem=$('.problem')
    if(problem)problem.textContent=''
    try{await task()}catch(e){
      if(problem&&!modal.open){problem.textContent=e.message;problem.scrollIntoView({block:'nearest'})}
      else message(e.message)
    }finally{active=false}
  }
  async function route(){
    clearTimeout(archiveTimer)
    const seq=++sequence
    const [page,id,round]=location.hash.slice(1).split('/')
    if(['shift','materials','memos','camps','library'].includes(page)||page==='cabinet'&&id)
      return location.replace('/#cabinet')
    if(modal.open)modal.close()
    stopSound()
    const current=()=>seq===sequence
    const showPublic=()=>{
      document.body.classList.remove('workspace','hub-focus')
      header(page)
    }
    if(page==='attend')app.innerHTML=''
    else {
      const target=$('#pane')||app
      target.innerHTML='<div class="hub-loading" role="status">Загрузка…</div>'
    }
    try{
      if(page==='attend')return await outings.attend(id,current)
      me=(await request('me')).user
      if(!current())return
      if(!me){
        showPublic()
        if(!page||page==='games')return home()
        return authPage(page==='register')
      }
      if(page==='activities'&&!me.admin)return location.replace('/#history')
      const edit=['edit','copy','new','random'].includes(page)
      const focus=edit||page==='outings'&&id
      const pane=hub.mount(me,edit?'games':page,focus)
      if(page==='outings'&&id)return await outings.route(id,round,current,me.admin)
      if(edit)return await editPage(page,id,round,seq)
      if(page==='history'||page==='activities'){
        const rooms=guest()
        const legacy=page==='history'&&rooms.length?`<section class="window panel"><h3>Ранее на этом устройстве</h3>${rooms.map(r=>`<div class="row between"><a href="/?host=${r.code}">${esc(games[r.kind]?.title)} · ${r.code}</a>${button('claim','Добавить в кабинет','small',r.code)}</div>`).join('')}</section>`:''
        return await reportsPage({pane,request,esc,icon,coin,admin:me.admin,shared:page==='activities',archive:id==='archive',legacy})
      }
      if(page==='invites'&&me.admin)return await invitations(pane)
      const cabinet=await request('cabinet')
      if(!current())return
      stats=cabinet
      if(page==='people')return peoplePage(pane)
      if(page==='games')return gameLibrary(pane)
      const offset=stats.serverTime-Date.now()
      function showCurrent(){
        if(!current()||!pane.isConnected)return
        const now=Date.now()+offset
        let next=Infinity
        const upcoming=e=>{
          const end=outingEnd(e)
          if(end<=now)return false
          next=Math.min(next,end)
          return true
        }
        const clubs=stats.outings.filter(upcoming)
        if(page==='outings')outings.list(pane,clubs,stats.outings.length-clubs.length)
        else hub.dashboard(pane,stats,allPeople(allEvents()),outings.discuss,clubs,stats.assigned.filter(upcoming))
        if(next<Infinity)archiveTimer=setTimeout(showCurrent,Math.min(next-now+5,2147483647))
      }
      showCurrent()
    }catch(error){
      if(!current())return
      if(!me&&page!=='attend')showPublic()
      if(!page&&!me)return home()
      const target=$('#pane')||app
      target.innerHTML=`<section class="window panel">${esc(error.message)}${link('cabinet','Открыть кабинет')}</section>`
    }
  }
  document.addEventListener('submit',e=>{
    const action=e.target.dataset.panel
    if(!action)return
    e.preventDefault()
    const data=new FormData(e.target)
    run(async()=>{
      if(action==='builder')return save('save')
      me=(await request('auth/'+action,Object.fromEntries(data))).user
      const [page,kind,plan]=location.hash.slice(1).split('/')
      if(!['login','register'].includes(page))await route()
      else location.assign(plan&&Object.hasOwn(games,kind)?'/#random/'+kind+'/'+plan:'/#cabinet')
    })
  })
  document.addEventListener('input',e=>{
    if(e.target.closest('.reward-box'))updateRewards(e.target.form)
  })
  document.addEventListener('click',e=>{
    const el=e.target.closest('[data-cmd]')
    if(!el)return
    const cmd=el.dataset.cmd,value=el.dataset.value,i=Number(value)
    run(async()=>{
      switch(cmd){
        case 'logout':await request('auth/logout',{});location.assign('/');break
        case 'create-game':return formatChooser()
        case 'bank':return questionBank()
        case 'launch-pack':return launch(value)
        case 'save-launch':return save('play')
        case 'save-copy':return save('copy')
        case 'picture-toggle':{
          const wrapper=el.closest('.picture-preview')
          const hide=el.dataset.shown==='1'
          wrapper.querySelector('figure').outerHTML=pictureFrame({...draft.questions[i].picture,animate:true},hide)
          el.dataset.shown=hide?'0':'1'
          el.textContent=hide?'Открыть картинку':'Закрыть деталь'
          paintPictures(wrapper)
          break
        }
        case 'sample':{
          const card=draft.questions[i]
          if(card.media&&card.audio?.recording)return listen(card.audio,el)
          const n=el.closest('.q-card').querySelector('.track').value
          if(n!=='')await listen(tracks[+n].audio,el)
          break
        }
        case 'add-q':case 'up':case 'down':case 'remove-q':{
          stopSound();capture()
          const qs=draft.questions
          let target=i
          if(cmd==='add-q'){
            if(qs.length>=100)throw Error('Максимум 100 вопросов.')
            target=qs.length
            const item=blank(draft.kind,target)
            item.stage=qs.at(-1).stage||1
            if(draft.kind==='board')item.topic=qs.at(-1).topic
            qs.push(item)
          }else if(cmd==='remove-q'){
            qs.splice(i,1)
            const stages=[...new Set(qs.map(q=>q.stage))]
            qs.forEach(q=>q.stage=stages.indexOf(q.stage)+1)
          }else {
            target=i+(cmd==='up'?-1:1)
            const from=qs[i],to=qs[target]
            qs[i]={...to,stage:from.stage}
            qs[target]={...from,stage:to.stage}
          }
          drawQuestions()
          document.querySelectorAll('.q-card')[target]?.scrollIntoView({block:'nearest'})
          break
        }
        case 'person':return person(i)
        case 'export':return exportPeople()
        case 'issue':{
          const inv=await request('invites',{action:'issue'})
          pop('Код приглашения',`<p>Передайте этот код одному куратору. Действует до ${date(inv.expires)}. После закрытия окна код больше не показывается.</p><input id="issued" aria-label="Одноразовый код" value="${esc(inv.code)}" readonly>${button('copy-code','Скопировать код','yellow')}<p>Страница регистрации</p><a class="text-link" href="/#register">${location.origin}/#register</a>`)
          await invitations($('#pane'));break
        }
        case 'copy-code':{
          $('#issued').select()
          if(navigator.clipboard)await navigator.clipboard.writeText($('#issued').value)
          else document.execCommand('copy')
          el.textContent='Код скопирован';break
        }
        case 'revoke':await request('invites',{action:'revoke',id:i});return invitations($('#pane'))
        case 'claim':
          await request('claim?code='+value,{},localStorage.getItem('vz-host-'+value))
          localStorage.removeItem('vz-host-'+value);return route()
      }
    })
  })
  return {route,guest,reset(){sequence++;draft=null;stats=null;visiblePeople=[];modal.close();stopSound()}}
}
