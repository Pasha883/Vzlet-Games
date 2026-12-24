import {catArt,readRules,ruleFields,ruleSummary,specialPanel,wagerForm,banner,resultChanges,signed,showSelection,answerNotice} from './board.js'
import {games,tourOptions,effects,party,roundDelta} from './games.js'
import {generator} from './generator.js'
import {paint} from './art.js'
import {pictureFrame,paintPictures,solution} from './media.js'
import {hallAudio} from './sfx.js'
import {projector} from './hall.js'
import {playerView} from './player.js'
import {sprite} from './avatars.js'
import {showResults} from './results.js'
import {brandFor} from './workspace.js'
import {cabinetUI,coin,rewardFields,updateRewards,rosterLines,readRewards,downloadCSV} from './cabinet.js'
import qrcode from './vendor/qrcode.mjs'

const $=s=>document.querySelector(s)
const app=$('#app'),modal=$('#modal')
const icons={
  pin:'M7 1h10v2h3v3h2v8h-3v3h-3v3h-2v3h-4v-3H8v-3H5v-3H2V6h2V3h3zM9 6v6h6V6z',
  calendar:'M6 1h3v3h6V1h3v3h4v18H2V4h4zM5 10v9h14v-9zM7 12h3v3H7zm6 0h3v3h-3z',
  download:'M10 1h4v9h4v3h-3v3H9v-3H6v-3h4zM2 15h3v4h14v-4h3v7H2z',
  edit:'M2 16h3v-3h3v-3h3V7h3V4h3V1h3v3h3v3h-3v3h-3v3h-3v3h-3v3H8v3H2zM5 17v2h2v-2zM14 6v2h2v2h2V8h-2V6z',
  search:'M6 2h9v2h3v3h2v7h-2v2h1v2h3v4h-4v-3h-2v-2h-2v2H6v-2H3v-3H1V7h2V4h3zM7 5v2H5v7h2v2h7v-2h2V7h-2V5z',
  check:'M2 10h4v3h3v3h2v-3h2v-3h2V7h2V4h5v4h-2v3h-2v3h-2v3h-2v3H7v-3H4v-3H2z',
  refresh:'M5 4h3V2h9v2h2V1h3v9h-9V7h3V5H8v2H6v3H2V7h3zM2 14h9v3H8v2h8v-2h2v-3h4v3h-3v3h-3v2H7v-2H5v3H2z',
  play:'M5 3h3v2h3v2h3v2h3v4h-3v2h-3v2H8v2H5z',
  arrow:'M2 9h12V6h-3V3h3v3h3v3h3v4h-3v3h-3v3h-3v-3h3v-3H2z',
  dice:'M4 1h16v2h2v18h-2v2H4v-2H2V3h2zM5 4v16h14V4zM6 6h3v3H6zm9 0h3v3h-3zm-5 4h4v4h-4zm-4 5h3v3H6zm9 0h3v3h-3z',
  grid:'M2 2h8v8H2zM13 2h8v8h-8zM2 13h8v8H2zM13 13h8v8h-8z',
  trophy:'M5 2h14v2h4v7h-3v2h-4v2h-3v4h5v3H6v-3h5v-4H8v-2H4v-2H1V4h4zm0 4H3v3h2v2h2V9H5zm14 0v3h-2v2h2V9h2V6z',
  clock:'M6 2h12v2H6zM4 4h2v2H4zM2 6h2v12H2zM4 18h2v2H4zM6 20h12v2H6zM18 18h2v2h-2zM20 6h2v12h-2zM18 4h2v2h-2zM11 6h2v6h4v2h-6z',
  people:'M4 3h6v7H4zM2 12h10v2h2v6H0v-6h2zM15 5h5v6h-5zM15 13h6v2h2v5h-7v-5h-1z',
  star:'M10 1h4v6h2v2h6v4h-6v2h-2v6h-4v-6H8v-2H2V9h6V7h2z',
  help:'M5 4h3V2h9v2h3v7h-3v2h-3v3h-4v-5h3V9h3V6H9v2H5zM10 18h4v4h-4z',
  close:'M3 3h4v3h3v3h4V6h3V3h4v4h-3v3h-3v4h3v3h3v4h-4v-3h-3v-3h-4v3H7v3H3v-4h3v-3h3v-4H6V7H3z',
  screen:'M1 3h22v15H13v2h5v2H6v-2h5v-2H1zm3 3v9h16V6z',
  plus:'M10 2h4v8h8v4h-8v8h-4v-8H2v-4h8z'
}
const icon=(name,size=18)=>`<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="currentColor" fill-rule="evenodd" aria-hidden="true"><path d="${icons[name]}"/></svg>`
const esc=value=>String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const btn=(a,caption,cls='',value='')=>`<button type="button" class="btn ${cls}" data-action="${a}" data-id="${esc(value)}">${caption}</button>`
const tile=k=>`<canvas data-art="${k}" width="112" height="60" aria-hidden="true"></canvas>`
const date=t=>new Date(t).toLocaleString('ru-RU',{dateStyle:'short',timeStyle:'short'})
const known=()=>JSON.parse(localStorage.getItem('vz-list')||'{}')
const codeFmt=v=>v.slice(0,3)+' '+v.slice(3)
const names=['Комета','Спектр','Вектор','Пульс','Орбита','Метеор','Искра','Зенит','Радар','Планета','Сатурн','Космос']
const query=new URLSearchParams(location.search)
const screen=query.has('screen')
const role=screen?'screen':query.has('host')?'host':'player'
const code=/^\d{6}$/.test(query.get(role))?query.get(role):null
const hall=screen&&code?hallAudio():null
const projection=hall?projector({app,esc,icon,board,joinBlock,rewardInfo,message}):null
const phone=role==='player'&&code?playerView({app,esc,icon,btn,board,teamName,rosterButton,rewardInfo,playerControls,coin,pop,message}):null
const storeKey='vz-'+role+'-'+code
const draftKey=()=>storeKey+':draft:'+s.gameNo+':'+s.current.i
let key=screen?'':localStorage.getItem(storeKey)||''
let s,offset=0,source,busy=false,toastTimer,alarm=0,ctx,sound
let reportIndex=/^\d+$/.test(query.get('report'))?Number(query.get('report')):-1
const cabinet=cabinetUI({app,modal,pop,request,esc,icon,tile,date,message,listen,stopSound,known,home,gameCards,header})
function message(t){
  if(modal.open){
    let problem=modal.querySelector('.problem')
    if(!problem){
      problem=document.createElement('p');problem.className='problem';problem.setAttribute('role','alert')
      modal.querySelector('.inside').append(problem)
    }
    problem.textContent=t
    problem.scrollIntoView({block:'nearest'})
    return
  }
  const el=$('#toast')
  el.textContent=t;el.hidden=false
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.hidden=true,3200)
}
async function request(path,data,auth=key){
  const res=await fetch('/api/'+path,{method:data?'POST':'GET',headers:{'Content-Type':'application/json','x-key':auth,'x-host-view':role==='host'?'1':'0'},body:data?JSON.stringify(data):undefined})
  const result=await res.json()
  if(!res.ok)throw Object.assign(Error(result.error||'Ошибка соединения'),{status:res.status})
  return result
}
function header(page=location.hash.slice(1).split('/')[0]){
  const brand=brandFor(code?'play':page)
  document.title=brand.title==='Взлёт Игры'?'Взлёт Игры — игры и мероприятия':brand.title
  const results=/^#results(?:\/|$)/.test(location.hash)
  if(!code&&!location.hash.startsWith('#attend/')){
    if(['','#play','#games'].includes(location.hash)){
      $('#head').replaceChildren()
      return
    }
    $('#head').innerHTML=`<div class="wrap public-head">
      <a class="brand" href="/">${brand.logo}</a>
      <nav aria-label="Разделы"><a href="/#play">${icon('play',16)} Играть</a>
      <a class="${results?'chosen':''}" href="/#results">${icon('trophy',17)} Результаты</a>
      <a href="/#cabinet" class="public-enter">${icon('people',18)} Кабинет</a></nav>
      <button class="how" data-action="help" aria-label="Как играть">${icon('help',16)}</button></div>`
    return
  }
  $('#head').innerHTML=`<div class="wrap top">
    <a class="brand" href="/">${brand.logo}</a>
    ${phone?`<span class="hall-code">№ ${codeFmt(code)}</span><button class="how" data-action="help" aria-label="Как играть">${icon('help',16)}</button>`:!screen?`<nav><a class="${!location.hash&&!code?'chosen':''}" href="/"><img src="/icon.svg" width="24" height="20" alt="">Игры</a>
    <a class="${results?'chosen':''}" href="/#results${code?'/'+code:''}">${icon('trophy')}Результаты</a>
    <a class="${location.hash&&!results?'chosen':''}" href="/#cabinet">${icon('people')}Кабинет</a></nav>
    <button class="how" data-action="help" aria-label="Как играть">${icon('help',16)}<span>Как играть</span></button>`:''}
  </div>`
  if(projection)projection.header($('#head .top'),hall)
}
function pop(title,body,wide=false){
  modal.className=wide?'wide':''
  modal.innerHTML=`<div class="bar"><h2>${title}</h2><button aria-label="Закрыть" data-action="close">${icon('close')}</button></div><div class="inside">${body}</div>`
  if(!modal.open)modal.showModal()
  paint(modal)
}
const help=()=>pop('Как играть',`<h3>Если вы ведущий</h3><ol>
  <li>Войдите в кабинет куратора. Для регистрации нужен код приглашения. Выберите готовую игру или создайте свою.</li>
  <li>Покажите QR-код на общем экране. Нужен один телефон на команду. Если все играют устно, добавьте команды вручную.</li>
  <li>Запускайте раунды с пульта. Показать вопрос без подсказок можно через «Экран зала».</li>
  <li>Кнопка «± Баллы» рядом с командой меняет счёт. «Убрать» во время игры оставляет команду в отчёте без места и коинов.</li>
  <li>Проверьте составы команд и Взлёт-коины. После игры отчёт появится в кабинете.</li></ol>
  <h3>Если проводите мероприятие</h3><p>В кабинете откройте «Клубы», выберите обложку и укажите награду. Показывайте QR-код по очереди. Когда участник отправит имя и фамилию, код сменится. В конце закройте регистрацию.</p>
  <h3>Если вы игрок</h3><p>Сканируйте QR-код или введите шесть цифр на главной. Укажите название команды и имена всех участников. После игры введите тот же код в разделе «Результаты». Вход в кабинет не нужен.</p>
  <a class="text-link" href="/music.html" target="_blank" rel="noopener">Музыка и авторы</a>`)
async function startRoom(data){
  if(!(await request('me')).user){
    const redirect=data.plan?'/'+data.kind+'/'+encodeURIComponent(JSON.stringify(data.plan)):''
    pop('Кабинет куратора',`<p>Чтобы провести игру и сохранить результаты, войдите в кабинет.${redirect?' Подборка откроется в редакторе после входа.':''}</p>
      <a class="btn primary" href="/#login${redirect}">Войти</a><a class="text-link" href="/#register${redirect}">Регистрация по приглашению</a>`)
    return
  }
  const r=await request('create',data)
  location.assign('/?host='+r.code)
}
async function randomGame(kind){
  const origin=modal.querySelector('.inside')
  const pool=await request('pool?kind='+encodeURIComponent(kind))
  if(!modal.open||origin!==modal.querySelector('.inside'))return
  generator({kind,pool,modal,pop,esc,icon,again:!!code,
    onStart:plan=>handle(async()=>{
      if(!code)return startRoom({kind,plan})
      await nextRoom({kind,plan})
    }),
    onEdit:plan=>{location.hash='random/'+kind+'/'+encodeURIComponent(JSON.stringify(plan))}
  })
}
async function nextRoom(next){
  await move('new',next)
  reportIndex=-1
  history.replaceState(null,'','/?host='+code)
  modal.close()
  render()
}
function choose(k){
  const g=games[k]
  pop(g.title,`<div class="cover">${tile(k)}</div><ol>${g.rules.map(rule=>`<li>${rule}</li>`).join('')}</ol>
    ${btn('random',icon('dice',20)+'Случайная игра','yellow full',k)}
    <label>Набор вопросов<select id="tour">${tourOptions(k)}</select></label>
    ${k==='music'?'<p class="hint">Туры 1–2 с нотными мотивами, 3–7 с записями. Подключите колонки к пульту ведущего. <a class="text-link" href="/music.html" target="_blank" rel="noopener">Музыка и авторы</a></p>':''}
    ${k==='board'?'<p class="hint">В турах 23 и 24 есть картинки со скрытыми деталями и аудиозаписи. Подключите колонки к пульту ведущего. В турах 25–30 есть словосклейки по картинкам и вопросы на удачу для всех команд.</p>':''}
    ${btn('create','Создать комнату '+icon('arrow'),'primary full',k)}
    <a class="text-link" id="customize" href="/#copy/${k}">Настроить вопросы и награды</a>`)
  if($('#tour'))$('#tour').onchange=e=>$('#customize').href='/#copy/'+k+'/'+e.target.value
}
function gameCards(){
  return Object.entries(games).map(([k,g])=>`<button class="game-card" data-action="choose" data-id="${k}">
    <div class="cover">${tile(k)}</div>
    <div class="card-info"><h3>${g.title}</h3>
    <div class="meta">${icon('clock',16)}${g.time}</div><p>${g.short}</p>
    <span class="btn primary">${icon('play',16)}Выбрать</span></div></button>`).join('')
}
function home(){
  app.innerHTML=`<div class="guest-entry">
    <div class="brand">${brandFor('play').logo}</div>
    <section class="hero window"><canvas data-art="sky" width="432" height="106" aria-hidden="true"></canvas>
      <div class="hero-copy"><h1>Войти в игру</h1>
      <p id="pin-hint">Введи шестизначный код от ведущего</p>
      <form id="enter"><input aria-label="Код комнаты" aria-describedby="pin-hint" name="pin" inputmode="numeric" enterkeyhint="go" autocomplete="off" placeholder="Код комнаты" maxlength="7" required>
      <button class="btn yellow">Войти ${icon('arrow',21)}</button></form></div></section>
    <a class="btn public-enter" href="/#cabinet">${icon('people',22)} Войти как куратор</a>
  </div>`
  paint(app)
}
function archive(state){
  if(state.me!==undefined){
    const recent=JSON.parse(localStorage.getItem('vz-played')||'[]')
    if(recent[0]?.code!==code||recent[0]?.date!==state.created){
      const entry={code,title:state.title,kind:state.kind,date:state.created}
      localStorage.setItem('vz-played',JSON.stringify([entry,...recent.filter(t=>t.code!==code)].slice(0,6)))
    }
  }
  if(!state.host||state.managed)return
  const list=known()
  list[code]={code,created:state.created,kind:state.kind,finished:state.phase==='finished'}
  localStorage.setItem('vz-list',JSON.stringify(list))
}
function qr(address){
  const qr=qrcode(0,'M')
  qr.addData(address);qr.make()
  return qr.createSvgTag({cellSize:6,margin:24,scalable:true,alt:'QR-код комнаты'})
}
function origins(){
  if(s.publicOrigin)return [s.publicOrigin]
  const all=s.origins||[]
  const local=['localhost','127.0.0.1'].includes(location.hostname)
  return [...new Set(local?[...all,location.origin]:[location.origin,...all])]
}
function joinBlock(){
  const choices=origins()
  let origin=s.publicOrigin||localStorage.getItem('vz-origin-'+code)
  if(!origin||(!screen&&!choices.includes(origin)))origin=choices[0]
  if(s.host)localStorage.setItem('vz-origin-'+code,origin)
  const url=origin+'/?player='+code
  if(projection)return `<div class="joinblock"><div class="qr">${qr(url)}</div><div class="jointext">
    <h3>Сканируйте QR-код</h3><p>или введите код на <b>${esc(new URL(origin).host)}</b></p>
    <div class="pin">${codeFmt(code)}</div></div></div>`
  return `<div class="joinblock"><div class="qr">${qr(url)}</div><div class="jointext"><div class="hint">Код комнаты</div><div class="pin">${codeFmt(code)}</div>
    <div class="address">${esc(url)}</div>
    ${s.host?btn('copy','Копировать ссылку','small',url):''}
    ${s.host&&choices.length>1?`<label class="net">Адрес для QR<select id="net">${choices.map(v=>`<option ${v===origin?'selected':''}>${esc(v)}</option>`).join('')}</select></label>`:''}</div></div>`
}
function teamName(t){return `<span class="team-name">${sprite(t)}<span>${esc(t.name)}</span></span>`}
function rosterField(id,required=false,names=[]){
  return `<label>Участники команды<textarea id="${id}" name="members" rows="3" ${required?'required':''} placeholder="Аня К.&#10;Паша С.">${esc(names.join('\n'))}</textarea></label>
    <p class="hint">Включите капитана. Каждое имя или псевдоним с новой строки. Состав виден вашей команде и куратору.</p>`
}
function rosterButton(t,show=false){
  if(!s.managed||!t.members)return ''
  return `<div class="team-roster">${btn('people-edit',icon('people',16)+' '+(t.members.length?'Состав · '+t.members.length:'Добавить имена'),'as-link',t.id)}
    ${show?esc(t.members.join(', ')):''}</div>`
}
function rosterEditor(id){
  const report=s.host&&reportIndex>=0?s.reports?.[reportIndex]:null
  const t=report?report.teams[id]:s.byId[id]
  pop(esc(t.name),`<form id="roster" class="stack">
    <input type="hidden" name="id" value="${id}"><input type="hidden" name="team" value="${esc(t.name)}">
    <input type="hidden" name="gameNo" value="${report?reportIndex:s.gameNo}">
    ${phone?phone.rosterInputs(t.members):rosterField('rosterNames',!s.host,t.members)}
    ${report?'<p class="hint">После сохранения начисления за эту игру пересчитаются.</p>':''}
    <button class="btn primary">Сохранить состав</button></form>`)
  if(phone)phone.numberRows(modal.querySelector('.member-list'))
}
function rewardInfo(){
  if(!s.managed)return ''
  const {places,participation,stack}=s.rewards
  return `<div class="reward-info"><div class="row between"><b>${coin} Взлёт-коины</b>${s.host?btn('reward-edit','Настроить','small'):''}</div>
    ${places.length?`<p>${places.map((n,i)=>`${i+1}-е место — ${n}`).join(' · ')}</p>`:''}
    <p>За участие — ${participation}${places.length?(stack?' каждому, включая призёров':' только вне призовых мест'):' каждому'}.</p></div>`
}
function scoreTools(t){
  if(!s.host||t.left)return ''
  return `<div class="manage-team">${btn('team-tools','± Баллы','small',t.id)}${s.phase!=='finished'?btn('kick-ask','Убрать','small remove-team',t.id):''}</div>`
}
function changesLog(changes,teams){
  if(!changes?.length)return ''
  return `<details class="score-changes"><summary>Ручные баллы · ${changes.length}</summary>${[...changes].reverse().map(a=>`<p><b>${esc(teams[a.id].name)} · ${signed(a.delta)}</b> · ${date(a.at)}${a.note?' · '+esc(a.note):''}</p>`).join('')}</details>`
}
function manageTeam(id,remove){
  const t=s.byId[id]
  if(!s.host||!t||t.left)return
  const lobby=s.phase==='lobby'
  const params={id,gameNo:s.gameNo,team:t.name,revision:s.adjustments?.length||0}
  if(remove){
    pop('Убрать команду?',`<h3>${teamName(t)}</h3>
      <p>${lobby?'Команда и её состав исчезнут из лобби.':'Команда потеряет доступ к игре. Состав и баллы останутся в истории без места и коинов.'}</p>
      ${!lobby&&s.teams.length===1?'<b>Это последняя команда. Игра завершится.</b>':''}
      <div class="row"><button id="kick-team" class="btn pink">Убрать команду</button>${btn('close','Отмена')}</div>`)
    $('#kick-team').onclick=()=>handle(async()=>{
      if(lobby!==(s.phase==='lobby'))throw Error('Этап игры изменился. Откройте пульт заново.')
      await move(lobby?'remove':'kick',params)
      modal.close();message('Команда убрана')
    })
    return
  }
  const quick=s.kind==='board'?[50,100,200]:[1,2,5]
  pop('Изменить счёт',`<form id="points-form" class="stack"><div class="row between"><h3>${teamName(t)}</h3><span class="tag">Сейчас · ${t.score}</span></div>
    <div class="points-sign"><button class="btn green" type="button" aria-pressed="true" data-sign="1">+ Добавить</button><button type="button" class="btn pink" aria-pressed="false" data-sign="-1">− Снять</button></div>
    <label>Баллы<input type="number" name="points" inputmode="numeric" min="1" max="100000" required value="${quick[1]}"></label>
    <div class="row">${quick.map(n=>`<button type="button" class="btn small" data-number="${n}">${n}</button>`).join('')}</div>
    <label>Причина <input name="reason" placeholder="Например, за оригинальный ответ" maxlength="100"></label>
    <button class="btn primary" type="submit"></button></form>`)
  const form=$('#points-form')
  let sign=1
  const delta=()=>sign*form.elements.points.valueAsNumber
  const update=()=>{
    for(const b of form.querySelectorAll('[data-sign]'))b.setAttribute('aria-pressed',String(+b.dataset.sign===sign))
    const b=form.querySelector('[type=submit]')
    b.textContent=form.checkValidity()?`Применить · ${t.score} → ${t.score+delta()}`:'Укажите баллы'
  }
  form.onclick=e=>{
    if(e.target.dataset.number)form.elements.points.value=e.target.dataset.number
    if(e.target.dataset.sign)sign=+e.target.dataset.sign
    update()
  }
  form.oninput=update;update()
  form.onsubmit=e=>{
    e.preventDefault()
    handle(async()=>{
      if(s.byId[id]?.score!==t.score)throw Error('Счёт изменился. Откройте окно заново.')
      await move('adjust',{...params,delta:delta(),note:form.elements.reason.value.trim()})
      modal.close();message(t.name+' · '+signed(delta()))
    })
  }
}
function scoreboard(teams=s.teams){
  const list=[...teams].sort((a,b)=>b.score-a.score)
  return `<div class="ladder">${list.map((t,i)=>`<div class="team-row ${t.id===s.me?'my':''}"><span class="rank">${list.findIndex(x=>x.score===t.score)+1}.</span><div>${teamName(t)}${s.host?rosterButton(t):''}${scoreTools(t)}</div><b>${t.score}</b></div>`).join('')}</div>`
}
function lobby(){
  if(!s.host&&!screen&&s.me===undefined){
    return `<section class="window panel compact"><div class="cover">${tile(s.kind)}</div>
      <p>Один телефон на команду</p>
      <form id="join" class="stack"><label>Название команды<input name="team" id="teamName" maxlength="24" placeholder="Например, Комета" required></label>
      ${s.managed?rosterField('memberNames',true):''}
      <button class="btn primary">Присоединиться ${icon('arrow')}</button></form>${rewardInfo()}</section>`
  }
  return `<div class="columns"><section class="window panel">
    ${s.host||screen?`<h2>Подключение</h2>${joinBlock()}<p>Один телефон на команду. ${s.publicOrigin?'Отсканируйте QR-код или введите код комнаты на '+esc(new URL(s.publicOrigin).host)+'.':'Для локальной игры подключитесь к одной сети Wi-Fi.'}</p>`:
    `<h2>Вы в игре!</h2><h3>${teamName(s.byId[s.me])}</h3><p>Ждём старта от ведущего.</p>`}
    ${s.host?`<details><summary>Если QR-код не открывается</summary>
      <p>${s.publicOrigin?'Откройте '+esc(s.publicOrigin)+' в браузере телефона и введите шесть цифр с экрана ведущего.':'Проверьте, что телефон и ведущий в одной сети Wi-Fi. Выберите адрес Wi-Fi компьютера. Адрес localhost действует только на самом компьютере.'}</p>
      <p>Если устройства не видят друг друга, добавьте команды вручную по кнопке «+». Ведущий сможет отмечать ответы с одного экрана.</p>
      <a class="btn small" href="/?player=${code}" target="_blank" rel="noopener">Открыть экран команды здесь</a>
    </details>`:''}
  ${s.kind==='board'?`<div class="surprise cat lobby-perks">${catArt}<div><h3>Сюрпризы и суперфинал</h3>
      <p>${ruleSummary(s.rules)}</p>
      ${s.host?`<div class="row">${!s.rules.cats&&!s.rules.modifiers&&!s.rules.finale?btn('rules-party','Включить всё','small yellow'):''}${btn('rules-edit','Настроить','small')}</div>`:''}</div></div>`:''}
    ${!screen?`<details><summary>Правила игры</summary><ol>${games[s.kind].rules.map(r=>`<li>${r}</li>`).join('')}</ol></details>`:''}
    ${s.host?`<div class="row settings"><label>${games[s.kind].type==='buzz'?'Время на ответ':'Таймер'}, сек. <input id="seconds" type="number" min="5" max="180" value="${s.seconds}"></label>
      ${btn('editor','Вопросы ('+s.count+')','small')}</div>`:''}
  ${rewardInfo()}
  </section><section class="window panel"><h2>Команды · ${s.teams.length}</h2>
    ${s.teams.length?s.teams.map(t=>`<div class="team-row"><div>${teamName(t)}${rosterButton(t,true)}${scoreTools(t)}</div>${t.score?`<b>${t.score}</b>`:""}</div>`).join(''):'<p>Пока никто не подключился.</p>'}
    ${s.host?`<form id="add" class="stack"><div class="row"><input id="teamName" aria-label="Команда вручную" name="team" placeholder="Назвать команду" maxlength="24"><button class="btn" aria-label="Добавить команду">${icon('plus')}</button></div>${s.managed?rosterField('manualNames'):''}</form>
      <div class="hint">Можно добавить команды вручную для игры без телефонов.</div>${btn('start','Начать игру '+icon('play'),'primary full')}`:''}
  </section></div>`
}
function editor(i=0){
  const current=s.editor[i]
  pop('Вопросы',`<form id="edit" class="stack"><label>Карточка<select id="pickEdit" name="id">${s.editor.map((item,j)=>`<option value="${j}" ${i===j?'selected':''}>${s.stages>1?'Тур '+(item.stage||1)+' · ':''}${j+1}. ${esc(item.topic)} ${s.kind==='board'?item.points:''}</option>`).join('')}</select></label>
    <label>Вопрос<textarea name="q" rows="4" required maxlength="600">${esc(current.q)}</textarea></label>
    ${pictureFrame(current.picture,true)}
    ${current.audio?btn('listen','▶ Проверить звук','small',i):''}
    ${current.options?`<b>Отметьте верный вариант</b>${current.options.map((o,n)=>`<label class="row"><input type="radio" name="correct" value="${n}" ${current.correct===n?'checked':''}><input name="option" maxlength="100" required value="${esc(o)}"></label>`).join('')}`:`<label>${current.chance?'Варианты':'Ответ'}<textarea name="a" maxlength="500" required ${current.chance?'readonly':''}>${esc(current.a)}</textarea></label>`}
    <button class="btn primary">Сохранить вопрос</button></form>`)
  paintPictures(modal)
}
function board(){
  const topics=new Map(),mine=s.me===s.picker,choice=s.selection
  s.field.forEach(item=>{
    const i=item.id,row=item.row??item.topic
    if(!topics.has(row))topics.set(row,{topic:item.topic,cells:[]})
    const used=s.done.includes(i)
    const label=esc(item.topic)+' · '+item.points+(used?' · сыграно':'')
    topics.get(row).cells.push(`<button class="cell${item.points>=1000?' wide-price':''}" data-action="pick" data-id="${i}" aria-label="${label}" ${!s.canPick||used?'disabled':''} ${used?'data-used':''} ${choice?.id===i?'data-chosen':''}>${used?'✓':item.points}</button>`)
  })
  const grid=[...topics.values()].map(({topic,cells})=>`<div class="topic-row"><strong>${esc(topic)}</strong><div>${cells.join('')}</div></div>`).join('')
  if(projection)return `<div class="board">${grid}</div>`
  if(phone)return `<div class="board player-board">${grid}</div>`
  const player=teamName(s.byId[s.picker])
  const prompt=mine?'Ваш ход':'Выбирает'
  return `<div class="pick-prompt row ${mine?'my-pick':''}" role="status"><h3>${prompt} ${player}</h3>
    ${mine?`<span>${choice?'Вопрос выбран':'Нажмите на цену вопроса'}</span>`:''}</div>
    <div class="board ${s.me!=null?'player-board':''}">${grid}</div>
    ${s.host&&!choice?`<p class="hint">Команда может выбрать вопрос на телефоне. Если нужно, нажмите на ячейку за неё.</p>`:''}
    ${s.host&&!choice&&s.rules.finale&&s.done.length?btn('early-final','Перейти к суперфиналу досрочно','small'):''}`
}
const currentType=()=>s.current?.final?'text':games[s.kind].type
function hostControls(c){
  const phase=s.phase,type=currentType(),buzz=type==='buzz'
  const controls=[]
  if(c.audio&&(['active','reveal'].includes(phase)||phase==='buzz'&&c.recipient!=null)){
    if(c.recording&&s.kind==='music'){
      controls.push(`<div class="clip-panel full"><b>С начала фрагмента</b><div class="row">
        ${[2,5,10].map(n=>btn('clip',sound?.lengthSec===n?'■ Стоп':'▶ '+n+' сек.',n===10?'yellow':'',n)).join('')}
      </div></div>`)
    }else controls.push(btn('listen',sound?'■ Стоп':c.recording?'▶ Включить запись':'▶ Сыграть мотив','yellow'))
  }
  if(phase==='read')controls.push(btn('launch','Начать обсуждение','primary'))
  if(phase==='active'||(phase==='pause'&&c.first===null)){
    controls.push(phase==='active'?btn('pause','Пауза'):btn('resume','Продолжить','primary'))
    if(!buzz)controls.push(btn('more','+10 сек.'))
    controls.push(btn('stop','Закрыть приём','primary'))
    if(buzz&&phase==='active')controls.push(`<details class="full"><summary>Выбрать ответивших вручную</summary><div class="row">${s.teams.filter(t=>!c.bad.includes(t.id)&&(c.recipient==null||c.recipient===t.id)).map(t=>btn('buzz',esc(t.name),'small',t.id)).join('')}</div></details>`)
    if(type==='choice'&&phase==='active')controls.push(`<details class="full"><summary>Внести устный ответ</summary><form id="manual" class="stack">
      <label>Команда<select name="who">${s.teams.map(t=>`<option value="${t.id}">${esc(t.name)}</option>`).join('')}</select></label>
      <label>Вариант<select name="choice">${c.options.map((o,i)=>`<option value="${i}">${esc(o)}</option>`).join('')}</select></label>
      <button class="btn">Принять</button></form></details>`)
  }
  if(phase==='buzz'||phase==='timeout'){
    controls.push(btn('right','Верно +'+c.points,'green'),btn('wrong',s.kind==='board'?'Ошибка '+signed(-(c.penalty??c.points)):'Ошибка','pink'))
    if(c.recipient==null)controls.push(btn('unbuzz','Снять нажатие'))
    if(phase==='buzz')controls.push(btn('pause','Пауза'))
    controls.push(btn('more','+10 сек.'))
  }
  if(phase==='pause'&&c.first!==null)controls.push(btn('resume','Продолжить','primary'),btn('more','+10 сек.'))
  if(phase==='judge'){
    if(type==='text'){
      controls.push(`<div class="full"><h3>Отметьте верные версии</h3>${c.final?'<p>Отметьте и верные устные ответы. Остальные команды потеряют свои ставки.</p>':''}${s.teams.map(t=>`<label class="vote"><input type="checkbox" class="correct" value="${t.id}" ${c.previousGood?.includes(t.id)?'checked':''}><span>${teamName(t)}<br>${esc(c.answers[t.id]||'Нет ответа')}</span></label>`).join('')}</div>`)
    }
    controls.push(btn('judge','Показать ответ','primary'),buzz?btn('reopen','Вернуться к вопросу'):c.review?'':btn('more','Ещё 10 сек.'))
  }
  if(phase==='reveal')controls.push(btn('next',c.final||s.done.length===s.count?'Итоги игры':s.nextFinal?'К ставкам суперфинала':s.nextStage?'Начать тур '+s.nextStage:s.kind==='board'?'К игровому полю':'Следующий вопрос','primary'),c.chance?'':btn('redo',c.final?'Исправить зачёт':'Переиграть'))
  if(s.kind==='board'&&!c.final&&phase!=='reveal')controls.push(btn('cancel','Вернуть на поле','small'))
  return `${phase!=='reveal'?`<details ${['buzz','timeout','judge'].includes(phase)?'open':''}><summary>Ключ для ведущего</summary><p>${esc(c.a)}</p></details>`:''}<div class="row">${controls.join('')}</div>`
}
function playerControls(c){
  if(s.me===undefined||s.phase!=='active')return ''
  const type=currentType()
  if(c.recipient!=null&&c.recipient!==s.me)return ''
  if(type==='buzz')return c.bad.includes(s.me)?'<p>Вы уже отвечали. Перехват у соперников.</p>':btn('buzz','Есть ответ!','buzzer')
  if(type==='choice')return `<div class="options">${c.options.map((item,i)=>btn('choice',esc(item),c.myAnswer===i?'green':'',i)).join('')}</div>${answerNotice(c)}`
  const draft=sessionStorage.getItem(draftKey())??c.myAnswer??''
  return `<form id="answer" class="stack"><textarea id="draft" name="version" placeholder="Версия команды" required maxlength="300">${esc(draft)}</textarea><button class="btn primary">${c.myAnswer===undefined?'Сдать ответ':'Обновить ответ'}</button></form><div id="confirmation">${answerNotice(c,draft)}</div>`
}
function challenge(){
  const c=s.current,phase=s.phase
  const title=s.kind==='board'&&!c.final?c.topic+' · '+c.points:c.topic
  const buzz=currentType()==='buzz'
  const answering=buzz&&c.first!==null&&['buzz','timeout','pause'].includes(phase)
  const timed=(!buzz&&['active','pause'].includes(phase))||(answering&&phase!=='timeout')
  return `${banner(s,teamName)}<div class="row between"><span class="tag">${esc(title)}</span>${timed?'<strong class="timer" id="timer"></strong>':''}</div>
    ${c.picture?'<div class="host-picture">':''}<div class="question ${s.kind==='word'?'big':''}">${esc(c.q)}</div>
    ${c.picture?pictureFrame(c.picture)+'</div>':''}
    ${c.options&&(s.me===undefined||phase!=='active')?`<div class="options">${c.options.map((v,i)=>`<div class="option ${v===c.a&&phase==='reveal'?'correct-option':''}">${i+1}. ${esc(v)}</div>`).join('')}</div>`:''}
    ${phase==='read'&&!s.host?'<p>Дождитесь сигнала ведущего</p>':''}
    ${phase==='pause'?'<h3>Пауза</h3>':''}
    ${phase==='active'?`<div class="hint">${buzz?(c.bad.length?'Перехват! Осталось попыток — '+(s.teams.length-c.bad.length)+'. ':'')+'На ответ после нажатия — '+(c.seconds??s.seconds)+' сек.':'Сдали ответ '+c.received+' из '+s.teams.length}</div>`:''}
    ${answering?`<div class="answer-box buzz-state ${phase==='timeout'?'expired':''}" role="status">
      <div class="row">${phase==='timeout'?'Время вышло':s.me===c.first?'Ваш ход!':'Отвечает'} ${teamName(s.byId[c.first])}</div>
      ${phase==='timeout'?`<p>${s.host?'Оцените ответ или добавьте время.':'Ждём решения ведущего.'}</p>`:''}
      ${s.host&&sound?.paused?'<p>Звук на паузе</p>':''}</div>`:''}
    ${phase==='judge'?'<h3>Приём ответов закрыт</h3>':''}
    ${phase==='reveal'?`<div class="answer-box"><b>Правильный ответ</b><div>${solution(c,esc)}</div></div>
      <div class="row">${c.good.length?'Зачёт '+c.good.map(i=>teamName(s.byId[i])).join(' '):'Никто не дал верный ответ'}</div>${resultChanges(s,teamName)}`:''}
    ${s.host?hostControls(c):playerControls(c)}`
}
function participantTable(report){
  if(!s.managed)return ''
  const total=report.teams.reduce((n,t)=>n+(t.members?.length||0)*t.coins,0)
  return `<div class="row between"><h3>Участники · ${report.teams.reduce((n,t)=>n+t.members.length,0)}</h3><b>${coin} Всего — ${total}</b></div>
    ${report.rounds.length?'':'<p>Игра завершена без вопросов. Начислений нет.</p>'}
    <div class="scroll"><table><thead><tr><th>Команда</th><th>Место</th><th>Участник</th><th>За участие</th><th>За место</th><th>Итого</th></tr></thead><tbody>
    ${[...report.teams].sort((a,b)=>(a.place??Infinity)-(b.place??Infinity)).map(t=>(t.members.length?t.members:[null]).map((n,i)=>`<tr>
      ${!i?`<td rowspan="${t.members.length||1}">${teamName(t)}${rosterButton(t)}</td>`:''}
      <td>${t.left?'Выбыла':t.place}</td><td>${esc(n||'Состав не указан')}</td><td>${n?t.base:'—'}</td><td>${n?t.bonus:'—'}</td><td><b>${n?t.coins:'—'}</b></td></tr>`).join('')).join('')}</tbody></table></div>`
}
function roundResult(kind,item,id){
  const delta=roundDelta(kind,item,id)
  if(item.good.includes(id))return '✓ '+signed(delta)
  if(item.bad.includes(id))return kind==='board'?'✗ '+signed(delta):'✗'
  return '—'
}
function finished(){
  if(!s.host)return `<section class="window panel compact"><h2>Итоги игры</h2>${scoreboard()}
    ${s.award?`<div class="reward-info">${coin} Каждому участнику вашей команды — ${s.award.coins}<p>За участие — ${s.award.base}, за место — ${s.award.bonus}.</p></div>`:''}
    <p>Если ведущий запустит следующую игру, вы продолжите в этой же комнате.</p>
    ${!screen?`<a class="btn yellow" href="/#results/${code}/${s.gameNo}" target="_blank" rel="noopener">${icon('trophy')} Таблица результатов</a>`:''}</section>`
  if(reportIndex<0||reportIndex>=s.reports.length)reportIndex=s.reports.length-1
  const report=s.reports[reportIndex]
  const count=report.rounds.length
  return `<section class="window panel"><div class="row between"><h2>Итоги</h2><select id="report" aria-label="Партия">${s.reports.map((r,i)=>`<option value="${i}" ${i===reportIndex?'selected':''}>${i+1}. ${esc(r.title||games[r.kind].title)}</option>`).join('')}</select>
    ${btn('csv','Скачать CSV','small')}</div><div class="row"><span class="tag">Вопросов · ${count}</span><span class="tag">Без верного ответа · ${report.rounds.filter(x=>!x.good.length).length}</span></div>
    <div class="scroll"><table><thead><tr><th>Команда</th><th>Верно</th><th>Ошибки</th><th>${games[report.kind].type==='buzz'?'Без попытки':'Пропуск'}</th><th>Баллы</th></tr></thead><tbody>
    ${[...report.teams].sort((a,b)=>Number(!!a.left)-Number(!!b.left)||b.score-a.score).map(t=>`<tr><td>${teamName(t)}${t.left?' · Выбыла':reportIndex===s.gameNo?scoreTools(t):''}</td><td>${t.right}</td><td>${t.wrong}</td><td>${Math.max(0,(t.played??count)-t.right-t.wrong)}</td><td><b>${t.score}</b></td></tr>`).join('')}</tbody></table></div>
    ${changesLog(report.adjustments,report.teams)}
    ${participantTable(report)}
    <h3>Разбор по вопросам</h3>
    ${report.rounds.map((item,i)=>`<details><summary>${item.final?'Суперфинал · ':report.rounds.at(-1)?.stage>1?`Тур ${item.stage} · `:''}${i+1}. ${esc(item.topic)}${item.effect?' · '+effects[item.effect].name:''} · верно ${item.good.length} из ${report.teams.filter(t=>!t.left||i<t.played).length}</summary><p>${esc(item.q)}</p><p><b>${esc(item.a)}</b></p>
      ${report.teams.filter(t=>!t.left||i<t.played).map(t=>`<div class="team-row">${teamName(t)}<span>${item.recipient===t.id?'Получатель · ':''}${item.final?'Ставка '+item.bets[t.id]+' · ':''}${esc(item.answers[t.id])} ${roundResult(report.kind,item,t.id)}</span></div>`).join('')}</details>`).join('')||'<p>Завершённых вопросов нет.</p>'}
    <div class="row">${s.phase==='finished'?btn('again','Ещё игра с этими командами','primary'):`<a class="btn primary" href="/?host=${code}">На пульт</a>`}<a class="btn yellow" href="/#results/${code}/${reportIndex}" target="_blank" rel="noopener">${icon('trophy')} Таблица для игроков</a><a class="btn" href="/#history">Вся статистика</a></div></section>`
}
function download(){
  const r=s.reports[reportIndex]
  const rows=[['Команда','Баллы','Верно','Ошибки','Без попытки','Место'],...r.teams.map(t=>[t.name,t.score,t.right,t.wrong,Math.max(0,(t.played??r.rounds.length)-t.right-t.wrong),t.left?'Выбыла':t.place]),
    [],['Тур','Тема','Вопрос','Ключ','Команда','Версия','Результат','Сюрприз','Ставка','Изменение счёта']]
  for(const [i,item] of r.rounds.entries())for(const t of r.teams)if(!t.left||i<t.played)rows.push([item.stage||1,item.topic,item.q,item.a,t.name,item.answers[t.id]??'',item.good.includes(t.id)?'Верно':item.bad.includes(t.id)?'Ошибка':'Без попытки',item.final?'Суперфинал':item.effect?effects[item.effect].name:'',item.bets?.[t.id]??'',roundDelta(r.kind,item,t.id)])
  if(r.adjustments?.length)rows.push([],["Ручные баллы","Команда","Изменение","Причина"],...r.adjustments.map(a=>[date(a.at),r.teams[a.id].name,a.delta,a.note]))
  if(s.managed){
    rows.push([],['Имя','Команда','Место','За участие','За место','Всего'])
    for(const t of r.teams)for(const n of t.members)rows.push([n,t.name,t.left?'Выбыла':t.place,t.base,t.bonus,t.coins])
  }
  downloadCSV(rows,`vzlet-${code}-${reportIndex+1}`)
}
function tick(){
  const transition=s?.selection??s?.handoff??s?.modifier??s?.spin
  if(transition&&Date.now()+offset>=transition.until+200&&Date.now()>alarm){
    alarm=Date.now()+1000
    refresh()
  }
  const el=$('#timer')
  if(!el)return
  const secs=s.phase==='pause'?s.current.left:Math.max(0,Math.ceil((s.current.until-Date.now()-offset)/1000))
  el.textContent=Math.floor(secs/60)+':'+String(secs%60).padStart(2,'0')
  el.classList.toggle('urgent',s.phase!=='pause'&&(s.phase==='buzz'||Boolean(el.dataset.total))&&secs<=5)
  if(el.dataset.total){
    el.parentElement.style.setProperty('--remaining',Math.min(1,secs/Number(el.dataset.total)))
  }
  if(!secs&&Date.now()>alarm){alarm=Date.now()+1000;refresh()}
}
function render(){
  if(projection){projection.render(s,offset);tick();return}
  if(phone&&!s.host){
    if(s.phase==='reveal'&&s.me!==undefined)sessionStorage.removeItem(draftKey())
    if(s.phase!=='lobby'&&modal.open)modal.close()
    phone.render(s);tick();return
  }
  const locked=!s.host&&!screen&&s.me===undefined
  if(role==='host'&&!s.host){
    modal.close();modal.replaceChildren()
    app.innerHTML='<section class="window panel">Пульт доступен владельцу игры. Для старых комнат откройте ссылку в исходном браузере.<a class="btn primary" href="/#cabinet">Войти в кабинет</a></section>';return
  }
  if(s.host&&reportIndex>=0&&s.reports?.[reportIndex]){app.innerHTML=finished();return}
  if(s.phase!=='finished')reportIndex=-1
  const actions=s.host&&s.phase!=='finished'?`<a class="btn small" href="/?screen=${code}" target="_blank" rel="noopener">${icon('screen')} Экран зала</a>${s.spin?'':btn('end','Завершить','small')}`:''
  const head=`<div class="room-title"><h1>${esc(s.title)}</h1><div class="row">
    ${s.me!==undefined?teamName(s.byId[s.me]):''}${s.stages>1&&s.phase!=='finished'&&!s.current?.final?`<span class="tag stage-tag">${s.phase==='lobby'?'Туров · '+s.stages:'Тур '+s.stage+' из '+s.stages}</span>`:''}<span class="tag">№ ${codeFmt(code)}</span>${actions}</div></div>`
  const phase=s.phase
  if(phase==='reveal'&&s.me!==undefined)sessionStorage.removeItem(draftKey())
  const panel=phase==='lobby'?lobby():locked?'<section class="window panel">Вход закрыт. Дождитесь следующей игры.</section>':phase==='finished'?finished():
    `<div class="columns"><section class="window panel stage">${phase==='board'||phase==='selecting'?board():['bets','pass','handoff','modifier','chance','spinning'].includes(phase)?specialPanel(s,{esc,btn,teamName}):challenge()}</section>
    <aside class="window panel"><div class="row between"><h2>Счёт</h2><span class="tag">${s.done.length} / ${s.count}</span></div>
    ${scoreboard()}${s.host?changesLog(s.adjustments,s.byId):""}${s.host&&phase==='active'&&currentType()!=='buzz'?`<div class="hint">Ждём ответ от команд</div><div class="row">${s.teams.filter(t=>!s.current.submitted.includes(t.id)).map(teamName).join('')||'Все ответы получены'}</div>`:''}</aside></div>`
  app.innerHTML=head+panel
  if(s.selection&&!locked)showSelection(app,s,{screen,teamName,esc,offset})
  paint(app);tick()
}
async function refresh(force=false){
  try{
    const before=Date.now()
    const result=await request('view?code='+code)
    if(s&&(result.version<s.version||!force&&s.host===result.host&&result.version===s.version))return
    const same=s&&s.turn===result.turn&&s.phase===result.phase
    const fields=same?['#teamName','#memberNames','#manualNames','#seconds','#draft','#wager-form #wager','#manual [name=who]','#manual [name=choice]'].map(sel=>[sel,$(sel)?.value,$(sel)===document.activeElement,$(sel)?.selectionStart]):[]
    const opened=same?[...app.querySelectorAll('details')].map(e=>e.open):[]
    // A captain may have picked a cell below the fold. Show the next question from the top.
    if(result.kind==='board'&&s?.phase!==result.phase&&(result.phase==='board'||['board','selecting'].includes(s?.phase)&&result.phase!=='selecting'))window.scrollTo(0,0)
    syncSound(result,same)
    offset=result.now-(before+Date.now())/2
    if(result.current?.picture?.open&&s?.current?.opened===result.current.opened&&s.phase!=='reveal')result.current.picture.animate=true
    result.byId=result.teams
    result.teams=result.teams.filter(t=>!t.left)
    s=result
    archive(s);render();paintPictures(app)
    hall?.sync(s.version)
    for(const [sel,value,focus,start] of fields){
      const el=$(sel)
      if(!el||value===undefined)continue
      el.value=value
      if(focus){el.focus({preventScroll:true});if(start!=null)el.setSelectionRange(start,start)}
    }
    app.querySelectorAll('details').forEach((el,i)=>{if(opened[i])el.open=true})
  }catch(e){if(!s)app.innerHTML=`<section class="window panel"><h2>Не удалось открыть игру</h2><p>${esc(e.message)}</p><a class="btn" href="/">На главную</a></section>`;else message('Нет связи. Переподключаемся…')}
}
async function move(action,params={}){
  const r=await request('move?code='+code,{action,turn:s.turn,...params})
  if(r.key){key=r.key;localStorage.setItem(storeKey,key)}
  await refresh(Boolean(r.key))
}
function syncSound(next,same){
  if(!sound)return
  const currentQuestion=s?.host&&next.host&&next.current?.audio&&s.current?.i===next.current.i&&
    s.gameNo===next.gameNo&&s.current.opened===next.current.opened
  if(currentQuestion&&['active','buzz','timeout','pause','judge'].includes(next.phase)){
    const pause=next.phase!=='active'&&!(next.phase==='buzz'&&next.current.recipient!=null)
    if(pause!==sound.paused){
      sound.paused=pause
      const current=sound
      const change=pause?ctx.suspend():ctx.resume()
      change.catch(()=>{if(sound===current)stopSound()})
    }
  }else if(!same||s.host!==next.host)stopSound()
}
function stopSound(){
  if(sound){sound.disconnect();sound=null}
  document.querySelectorAll('[data-action="clip"]').forEach(b=>b.textContent='▶ '+b.dataset.id+' сек.')
  document.querySelectorAll('[data-cmd="sample"]').forEach(b=>b.textContent='▶ Прослушать')
  document.querySelectorAll('[data-action="listen"]').forEach(b=>b.textContent=b.closest('dialog')?'▶ Проверить звук':s?.current?.recording?'▶ Включить запись':'▶ Сыграть мотив')
}
async function listen(audio,button,lengthSec){
  if(sound){
    const same=!lengthSec||sound.lengthSec===lengthSec
    stopSound()
    if(same)return
  }
  ctx??=new AudioContext()
  if(!button.isConnected)return
  sound=ctx.createGain();sound.gain.value=.18;sound.connect(ctx.destination)
  sound.paused=false
  const group=sound
  group.lengthSec=lengthSec
  button.textContent='■ Стоп'
  try{await ctx.resume()}catch{
    if(group===sound){stopSound();message('Не удалось запустить звук.')}
    return
  }
  if(group!==sound)return
  if(audio.recording){
    try{
      const response=await fetch('/media/'+audio.recording+'.mp3')
      if(!response.ok)throw Error()
      const buffer=await ctx.decodeAudioData(await response.arrayBuffer())
      if(group!==sound)return
      let peak=0
      for(let channel=0;channel<buffer.numberOfChannels;channel++){
        for(const sample of buffer.getChannelData(channel))peak=Math.max(peak,Math.abs(sample))
      }
      group.gain.value=Math.min(8,.72/Math.max(peak,.01))
      const source=ctx.createBufferSource()
      source.buffer=buffer
      source.connect(group)
      source.onended=()=>{if(group===sound)stopSound()}
      if(lengthSec){
        const duration=Math.min(lengthSec,buffer.duration),now=ctx.currentTime
        group.gain.setValueAtTime(group.gain.value,now+duration-.07)
        group.gain.linearRampToValueAtTime(0,now+duration)
        source.start(now,0,duration)
      }else source.start()
    }catch{
      if(group===sound){stopSound();message('Запись не загрузилась. Попробуйте ещё раз.')}
    }
    return
  }
  let time=ctx.currentTime+.03
  audio.notes.forEach((v,i)=>{
    const [n,d]=Array.isArray(v)?v:[v,1]
    const len=audio.tempo*d
    const osc=ctx.createOscillator(),gain=ctx.createGain()
    osc.type='triangle';osc.frequency.value=440*2**((n-69)/12)
    gain.gain.setValueAtTime(0,time);gain.gain.linearRampToValueAtTime(.68,time+.012)
    gain.gain.exponentialRampToValueAtTime(.001,time+len+.15)
    osc.connect(gain);gain.connect(group);osc.start(time);osc.stop(time+len+.18);time+=len
    if(i===audio.notes.length-1)osc.onended=()=>{if(group===sound)stopSound()}
  })
}
async function handle(task){
  if(busy)return
  busy=true
  try{await task()}catch(e){message(e.message);if(code&&s)await refresh(true)}finally{busy=false}
}
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-action]')
  if(!b||b.disabled)return
  const {action:a,id:k}=b.dataset
  const id=Number(k)
  // Decoding an earlier clip must not lock the next length button or the game controls.
  if(a==='clip'){
    listen(s.current.audio,b,id).catch(()=>message('Не удалось включить запись.'))
    return
  }
  handle(async()=>{
    switch(a){
      case 'help':return phone?phone.info():help()
      case 'myAvatar':return move(a,{avatar:phone.avatar()})
      case 'close':return modal.close()
      case 'choose':return choose(k)
      case 'random':return randomGame(k)
      case 'create':return startRoom({kind:k,round:$('#tour')?.value})
      case 'team-tools':case 'kick-ask':return manageTeam(id,a==='kick-ask')
      case 'people-edit':return rosterEditor(id)
      case 'rules-party':return move('rules',{rules:party})
      case 'early-final':
        return pop('Перейти к суперфиналу?',`<p>Оставшиеся вопросы поля будут пропущены. Счёт команд сохранится, вернуться на поле будет нельзя.</p>
          ${btn('toFinal','Перейти к ставкам','primary')}${btn('close','Остаться на поле')}`)
      case 'toFinal':await move(a);modal.close();return
      case 'rules-edit':
        return pop('Сюрпризы и суперфинал',`<form id="rules-settings" class="stack">${ruleFields(s.rules,esc)}
          <button type="submit" class="btn primary">Применить к игре</button></form>`,true)
      case 'manual-bet':
        return pop('Ставка команды',`<h3>${teamName(s.byId[id])}</h3>${wagerForm(s.byId[id])}`)
      case 'lock-bets':{
        const missing=s.teams.filter(t=>!s.current.placed.includes(t.id))
        if(!missing.length)return move('lockBets')
        return pop('Открыть вопрос?',`<p>Для команд без ставки будет записан 0.</p><div class="row">${missing.map(teamName).join('')}</div>
          ${btn('confirm-bets','Закрыть ставки и открыть вопрос','primary')}${btn('close','Подождать')}`)
      }
      case 'confirm-bets':modal.close();return move('lockBets')
      case 'reward-edit':
        pop('Награды за игру',`<form id="reward-settings" class="stack">${rewardFields(s.rewards)}<button class="btn primary">Сохранить для комнаты</button></form>`)
        return updateRewards($('#reward-settings'))
      case 'editor':return editor()
      case 'listen':return listen(k?s.editor[id].audio:s.current.audio,b)
      case 'copy':{
        try{await navigator.clipboard.writeText(k);message('Ссылка скопирована')}
        catch{pop('Ссылка для команды',`<input readonly value="${esc(k)}" id="url">`);$('#url').select()}return
      }
      case 'end':return pop('Завершить игру?',`<p>Сохранятся результаты завершённых вопросов. Текущий незаконченный раунд не попадёт в отчёт.</p>${btn('finish','Завершить и открыть итоги','primary full')}`)
      case 'finish':modal.close();return move(a)
      case 'again':{
        const saved=s.managed?(await request('cabinet')).templates:[]
        const ready=Object.entries(games).map(([v,g])=>s.managed?
          `<div class="stack"><label>${g.title}<select id="next-${v}">${tourOptions(v)}</select></label><div class="row">${btn('new','Начать игру','small primary',v)}${btn('random',icon('dice',16)+'Случайная игра','small yellow',v)}</div></div>`:btn('new',g.title,'',v)).join('')
        return pop('Следующая игра',`<div class="stack">${saved.length?'<h3>Мои игры</h3>'+saved.map(t=>btn('new-pack',esc(t.title),'primary',t.id)).join('')+'<h3>Готовые наборы</h3>':''}${ready}</div>`)
      }
      case 'new':case 'new-pack':{
        const next=a==='new'?{kind:k,round:$('#next-'+k)?.value}:{templateId:k}
        return nextRoom(next)
      }
      case 'start':return move(a,{seconds:Number($('#seconds').value)})
      case 'guess':return move(a,{answer:id,id:Number(b.dataset.team)})
      case 'withdraw':return move('guess',{answer:null,id})
      case 'draw-luck':{
        const skipped=s.teams.length-s.current.received
        if(!skipped)return move('spin')
        return pop('Запустить розыгрыш?',`<p>Команд без ответа — ${skipped}. Они пропустят вопрос без штрафа.</p>
          ${btn('spin','Разыграть','primary')}${btn('close','Подождать')}`)
      }
      case 'spin':modal.close();return move(a)
      case 'choice':return move('answer',{answer:id})
      case 'judge':return move(a,{good:[...document.querySelectorAll('.correct:checked')].map(el=>Number(el.value))})
      case 'csv':return download()
      default:return move(a,k!==''?{id}:{})
    }
  })
})
document.addEventListener('submit',e=>{
  e.preventDefault()
  if(e.target.id==='points-form'||e.target.dataset.outing||e.target.dataset.panel||e.target.dataset.portalForm||e.target.matches('.p-filters')||e.target.id==='results-form')return
  const form=e.target, data=new FormData(form)
  const memberNames=()=>form.querySelector('.member-list')
    ?data.getAll('members').map(name=>name.trim()).filter(Boolean)
    :rosterLines(data.get('members'))
  handle(async()=>{
    switch(form.getAttribute('id')){
      case 'enter':{
        const pin=data.get('pin').replace(/\s/g,'')
        if(!/^\d{6}$/.test(pin))throw Error('Введите шестизначный код комнаты')
        await request('view?code='+pin)
        location.href='/?player='+pin;break
      }
      case 'join':await move('join',{name:data.get('team'),members:memberNames(),avatar:phone.avatar()});break
      case 'roster':
        await move(s.host?'roster':'myRoster',{id:Number(data.get('id')),gameNo:Number(data.get('gameNo')),team:data.get('team'),members:memberNames()})
        modal.close();break
      case 'rules-settings':
        await move('rules',{rules:readRules(form)})
        modal.close();message('Настройки игры сохранены');break
      case 'wager-form':
        await move('bet',{id:Number(data.get('team')),amount:Number(data.get('amount'))})
        if(s.host)modal.close()
        break
      case 'reward-settings':
        await move('rewards',{rewards:readRewards(form)})
        modal.close();break
      case 'add':{
        const name=data.get('team').trim()||names.find(n=>s.teams.every(t=>t.name!==n))
        await move('add',{name:name||'Команда '+(s.teams.length+1),members:rosterLines(data.get('members'))})
        if($('#manualNames'))$('#manualNames').value=''
        if($('#teamName'))$('#teamName').value=''
        break
      }
      case 'manual':await move('answer',{answer:Number(data.get('choice')),id:Number(data.get('who'))});message('Ответ сохранён');break
      case 'answer':
        sessionStorage.setItem(draftKey(),data.get('version').trim())
        await move('answer',{answer:data.get('version')});break
      case 'edit':
        await move('edit',{id:Number(data.get('id')),q:data.get('q'),a:data.get('a'),options:data.getAll('option'),correct:Number(data.get('correct'))})
        modal.close();message('Вопрос сохранён');break
    }
  })
})
document.addEventListener('input',e=>{
  if(e.target.id!=='draft')return
  sessionStorage.setItem(draftKey(),e.target.value)
  const confirmation=$('#confirmation')
  const current=s.current
  if(current.myAnswer===undefined)return
  const changed=e.target.value.trim()!==current.myAnswer
  if(changed!==Boolean(confirmation.querySelector('.pending')))confirmation.innerHTML=answerNotice(current,e.target.value)
})
document.addEventListener('change',e=>{
  if(e.target.id==='net'){localStorage.setItem('vz-origin-'+code,e.target.value);render()}
  if(e.target.id==='report'){reportIndex=Number(e.target.value);history.replaceState(null,'','/?host='+code+'&report='+reportIndex);render()}
  if(e.target.id==='pickEdit'){stopSound();editor(Number(e.target.value))}
})
modal.addEventListener('close',()=>{if(!s?.current)stopSound()})
function route(){
  document.body.classList.toggle('checking-in',!code&&location.hash.startsWith('#attend/'))
  if(code||location.hash==='#play'||/^#(?:results|attend)(?:\/|$)/.test(location.hash)){
    document.body.classList.remove('workspace','hub-focus')
    header()
  }
  if(!code){
    if(/^#results(?:\/|$)/.test(location.hash)){
      cabinet.reset()
      showResults({app,request,esc,icon,btn,codeFmt,date})
      window.scrollTo(0,0)
    }
    else if(location.hash==='#play'){cabinet.reset();home();window.scrollTo(0,0)}
    else {cabinet.route();window.scrollTo(0,0)}
  }
}
// Request both subsets before painting any text. Never block play on a missing font.
if(document.fonts){
  await Promise.race([
    Promise.allSettled(['400 20px Pixel','500 16px Golos'].map(font=>document.fonts.load(font,'Взлёт 123'))),
    new Promise(resolve=>setTimeout(resolve,1300))
  ])
}
window.addEventListener('hashchange',route)
window.addEventListener('storage',e=>{
  if(screen&&s?.phase==='lobby'&&e.key==='vz-origin-'+code)render()
})
route()
if(code){
  document.body.classList.toggle('screen',screen)
  document.body.classList.toggle('player',Boolean(phone))
  app.innerHTML='<div class="window panel">Подключение…</div>'
  await refresh()
  if(s){
    source=new EventSource('/api/events?code='+code)
    if(hall)source.addEventListener('cue',e=>hall.sync(s.version,JSON.parse(e.data)))
    source.onmessage=e=>{if(Number(e.data)>s.version)refresh()}
    source.onerror=()=>message('Восстанавливаем соединение…')
    setInterval(tick,200)
    setInterval(()=>{if(!document.hidden)refresh()},8000)
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()})
  }
}
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
