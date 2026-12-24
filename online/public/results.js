import {games} from './games.js'
import {paint} from './art.js'
import {sprite} from './avatars.js'

const trophy='<canvas data-art="trophy" width="136" height="90" aria-hidden="true"></canvas>'
const validCode=code=>/^\d{6}$/.test(code)
const url=(code,n)=>'/#results/'+code+(n==null?'':'/'+n)
const points=n=>n+' '+({one:'балл',few:'балла',many:'баллов'})[new Intl.PluralRules('ru').select(n)]

export async function showResults({app,request,esc,icon,btn,codeFmt,date}){
  const [,code,number]=location.hash.split('/')
  app.innerHTML='<div class="results-page stack"><div class="window panel">Загрузка результатов…</div></div>'
  const page=app.firstElementChild
  function lookup(problem=''){
    page.innerHTML=`<section class="window prize-banner">
      <div class="prize-copy">
        <h1>Результаты</h1>
        <p>Введите код комнаты, чтобы узнать места и счёт команд.</p>
        <form id="results-form">
          <input name="pin" inputmode="numeric" autocomplete="off" maxlength="7" placeholder="Код комнаты" aria-label="Код комнаты" value="${validCode(code)?codeFmt(code):''}" required>
          <button class="btn yellow">Показать ${icon('arrow',20)}</button>
        </form>
        <div class="problem" role="alert">${esc(problem)}</div>
      </div>${trophy}</section>
      <div id="recent-results"></div>`
    paint(page)
    const form=page.querySelector('form')
    form.onsubmit=e=>{
      e.preventDefault()
      const pin=form.elements.pin.value.replace(/\s/g,'')
      if(!validCode(pin)){
        page.querySelector('.problem').textContent='Нужны шесть цифр кода комнаты.'
        form.elements.pin.focus()
      }else if(pin===code)load()
      else location.assign(url(pin))
    }
    const recent=page.querySelector('#recent-results')
    const played=JSON.parse(localStorage.getItem('vz-played')||'[]')
    const draw=hosted=>{
      const list=[...new Map([...played,...hosted].filter(g=>validCode(g.code)&&Object.hasOwn(games,g.kind)).map(g=>[g.code,g])).values()]
        .sort((a,b)=>b.date-a.date).slice(0,6)
      recent.innerHTML=list.length?`<h2>Недавние комнаты</h2><div class="recent-grid">${list.map(g=>`<a href="${url(g.code)}" class="window recent-game">
        <span class="cover"><canvas data-art="${g.kind}" width="112" height="60" aria-hidden="true"></canvas></span>
        <div><b>${esc(g.title||games[g.kind].title)}</b><p>№ ${codeFmt(g.code)} · ${date(g.date)}</p></div>${icon('arrow')}</a>`).join('')}</div>`:''
      if(list.length)paint(recent)
    }
    draw([])
    request('results').then(({recent})=>draw(recent)).catch(()=>{})
  }
  function board(room){
    if(!room.games.length){
      page.innerHTML=`<section class="window prize-banner"><div class="prize-copy">
        <span class="tag">Комната № ${codeFmt(code)}</span><h1>Игра ещё идёт</h1>
        <p>Итоговая таблица появится, когда ведущий завершит игру.</p>
        <div class="row"><button id="refresh-results" class="btn yellow">Обновить</button>
        <a class="btn" href="/#results">Другая комната</a></div>
        </div>${trophy}</section>`
      page.querySelector('#refresh-results').onclick=load
      paint(page)
      return
    }
    const game=room.games.find(g=>String(g.gameNo)===number)||room.games.at(-1)
    const played=game.teams.length>0&&game.questions>0
    const leaders=game.teams.filter(t=>t.place===1)
    const winner=leaders.length===1?leaders[0].name:'Ничья за первое место'
    const title=played?winner:'Без зачёта'
    const detail=played?`${leaders.length===1?'1-е место':'Команд на первом месте — '+leaders.length} · ${points(leaders[0].score)}`:'В этой игре нет завершённых вопросов.'
    const options=[...room.games].reverse().map(g=>`<option value="${g.gameNo}" ${g===game?'selected':''}>${g.gameNo+1}. ${esc(g.title)}</option>`)
    page.innerHTML=`<div class="row between result-top"><a href="/#results" class="text-link">← Другая комната</a>
      ${btn('copy','Скопировать ссылку','small',location.origin+url(code,game.gameNo))}</div>
      <section class="window prize-banner standings-head">
        <div class="prize-copy"><span class="tag">${icon('trophy',16)} № ${codeFmt(code)} · ${date(game.date)}</span>
        <h1>${esc(title)}</h1><p>${detail}</p></div>${trophy}
      </section>
      <section class="window panel standings">
        <div class="row between"><h2>${esc(game.title)}</h2>
          ${room.games.length>1?`<select aria-label="Игра в комнате" id="results-game">${options.join('')}</select>`:''}</div>
        <div class="row"><span class="tag">Команд · ${game.teams.length}</span><span class="tag">Вопросов · ${game.questions}</span>
        ${room.active?'<span class="hint">В комнате уже идёт следующая игра.</span>':''}</div>
        ${played?`<table aria-label="Места команд"><thead><tr><th>Место</th><th>Команда</th><th>Верно</th><th>Ошибки</th><th>Баллы</th></tr></thead>
          <tbody>${game.teams.map(t=>`<tr><td><span class="place place-${t.place}">${t.place}</span></td><th scope="row"><span class="team-name">${sprite(t)}<span>${esc(t.name)}</span></span></th><td>${t.right}</td><td>${t.wrong}</td><td><b>${t.score}</b></td></tr>`).join('')}</tbody></table>`:''}
      </section>`
    paint(page)
    const selector=page.querySelector('#results-game')
    if(selector)selector.onchange=()=>location.assign(url(code,selector.value))
  }
  async function load(){
    page.innerHTML='<div class="window panel">Загрузка результатов…</div>'
    try{
      const data=await request('results?code='+code)
      if(page.isConnected)board(data)
    }catch(e){if(page.isConnected)lookup(e.message)}
  }
  if(validCode(code))await load()
  else lookup(code?'Нужны шесть цифр кода комнаты.':'')
}
