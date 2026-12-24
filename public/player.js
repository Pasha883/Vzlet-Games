import {heroes,avatarOf,sprite} from './avatars.js'
import {games} from './games.js'
import {banner,ruleSummary,showSelection,signed,specialPanel} from './board.js'
import {badge,sky,chevrons,trophy} from './hall.js'
import {paint} from './art.js'
import {pictureFrame,solution} from './media.js'

const perPage=10
const pages=Math.ceil(heroes.length/perPage)
const rosterLimit=30
const waitSky='<canvas width="432" height="106" data-art="sky" aria-hidden="true"></canvas>'
const pad='<i class="pad" aria-hidden="true"></i>'
const lock='<svg aria-hidden="true" viewBox="0 0 12 14" width="12" height="14"><path fill="currentColor" d="M1 6V2h2V0h6v2h2v4h1v8H0V6zm2 0h6V2H3zm2 2v3h2V8z" fill-rule="evenodd"/></svg>'

export function playerView({app,esc,icon,btn,board,teamName,rosterButton,rewardInfo,playerControls,coin,pop,message}){
  let s,me,selected,page=0,explicit=false,editing=false
  const taken=id=>s.teams.some(t=>t.id!==s.me&&avatarOf(t)===id)
  const available=()=>heroes.findIndex((_,i)=>!taken(i))
  function select(id){
    selected=id
    page=Math.floor(Math.max(0,id)/perPage)
    explicit=false
  }
  function picker(){
    const slots=heroes.slice(page*perPage,(page+1)*perPage).map((name,index)=>{
      const id=page*perPage+index,used=taken(id)
      return `<label class="hero-slot" title="${name}${used?' · занят':''}">
        <input type="radio" name="hero" aria-label="${name}${used?' · занят':''}" value="${id}" ${selected===id&&!used?'checked':''} ${used?'disabled':''}>
        <span>${sprite({avatar:id})}${used?lock:badge('check')}</span></label>`
    }).join('')
    const issue=available()<0?'В комнате нет свободных мест.':taken(selected)?'Героя уже заняли. Выберите другого.':''
    return `<div class="hero-bar"><span>Персонаж команды</span>
      <div class="hero-pages">
        <button type="button" data-page="-1" aria-label="Предыдущие герои">${icon('arrow',16)}</button>
        <span aria-live="polite">${page+1} / ${pages}</span>
        <button type="button" data-page="1" aria-label="Следующие герои">${icon('arrow',16)}</button>
      </div></div>
      <div class="hero-grid" role="radiogroup" aria-label="Персонаж команды">${slots}</div>
      <p class="problem" role="alert">${issue}</p>`
  }
  function preview(){
    return selected<0?'':`${sprite({avatar:selected})}${pad}<span>${heroes[selected]}</span>`
  }
  function updatePicker(){
    const holder=app.querySelector('.hero-picker')
    const focused=holder.contains(document.activeElement)?document.activeElement:null
    holder.innerHTML=picker()
    app.querySelector('.preview').innerHTML=preview()
    app.querySelector('[data-confirm-hero]').disabled=selected<0||taken(selected)
    if(focused?.dataset.page)holder.querySelector('[data-page="'+focused.dataset.page+'"]').focus({preventScroll:true})
  }
  app.addEventListener('change',e=>{
    if(!e.target.matches('.hero-slot input'))return
    selected=Number(e.target.value)
    explicit=true
    app.querySelector('.preview').innerHTML=preview()
    app.querySelector('.hero-picker .problem').textContent=''
    app.querySelector('[data-confirm-hero]').disabled=editing&&selected===avatarOf(me)
  })
  app.addEventListener('click',e=>{
    const button=e.target.closest('button')
    if(button?.dataset.page){
      page=(page+Number(button.dataset.page)+pages)%pages
      updatePicker()
    }
    if(button?.hasAttribute('data-edit-hero')){
      editing=!editing
      select(avatarOf(me))
      draw()
      if(editing)app.querySelector('.hero-slot :checked')?.focus({preventScroll:true})
    }
  })
  function info(){
    if(!s)return
    pop('Как играть',`<h3>${esc(s.title)}</h3><ol>${games[s.kind].rules.map(rule=>`<li>${esc(rule)}</li>`).join('')}</ol>
      ${s.kind==='board'?`<p>${ruleSummary(s.rules)}</p>`:''}${rewardInfo()}
      <div class="row"><a class="btn yellow" href="/#results/${s.code}" target="_blank" rel="noopener">${icon('trophy')}Результаты</a>
      <a class="btn" href="/#cabinet" target="_blank" rel="noopener">${icon('people')}Кабинет</a></div>`)
  }
  function heroPanel(){
    const game=games[s.kind].title
    const subtitle=s.title.startsWith(game+' · ')?s.title.slice(game.length+3):s.title===game?'Один телефон на команду':s.title
    return `<div class="player-hero">${waitSky}
      <div><h1>${esc(game)}</h1><p>${esc(subtitle)}</p></div>
      <div class="preview" aria-live="polite">${preview()}</div></div>`
  }
  function memberRow(name=''){
    return `<div class="member-row">
      <input name="members" value="${esc(name)}" maxlength="56" autocomplete="off" placeholder="Имя и фамилия" enterkeyhint="next">
      <button type="button" data-remove-member><span aria-hidden="true">×</span></button>
    </div>`
  }
  function rosterInputs(names=[]){
    return `<fieldset class="member-list">
      <legend>Участники команды</legend>
      <p class="hint member-tip"><span aria-hidden="true">${coin}</span><span>Чтобы куратор мог начислить Взлёт-коины, укажите <b>имя и фамилию</b> каждого игрока, включая капитана.</span></p>
      <div class="member-rows">${(names.length?names:['']).map(memberRow).join('')}</div>
      <button type="button" class="btn add-member">${icon('plus',16)}Добавить игрока</button>
    </fieldset>`
  }
  function numberRows(list){
    const rows=list.querySelectorAll('.member-row')
    rows.forEach((row,i)=>{
      const input=row.querySelector('input'),remove=row.querySelector('button')
      input.id=(list.form.id==='join'?'memberNames':'rosterNames')+(i||'')
      input.setAttribute('aria-label','Игрок '+(i+1))
      input.required=i===0
      remove.hidden=rows.length===1
      remove.setAttribute('aria-label','Убрать игрока '+(i+1))
    })
    list.querySelector('.add-member').disabled=rows.length>=rosterLimit
  }
  function addMember(list){
    const rows=list.querySelector('.member-rows')
    if(rows.childElementCount>=rosterLimit)return
    rows.insertAdjacentHTML('beforeend',memberRow())
    numberRows(list)
    rows.lastElementChild.querySelector('input').focus()
  }
  document.addEventListener('click',e=>{
    const list=e.target.closest('.member-list')
    if(!list)return
    if(e.target.closest('.add-member'))addMember(list)
    if(e.target.closest('[data-remove-member]')){
      const row=e.target.closest('.member-row')
      const next=row.nextElementSibling||row.previousElementSibling
      if(!next)return
      row.remove()
      numberRows(list)
      next.querySelector('input').focus()
    }
  })
  document.addEventListener('keydown',e=>{
    if(e.key!=='Enter'||e.isComposing||!e.target.matches('.member-row input'))return
    e.preventDefault()
    const next=e.target.closest('.member-row').nextElementSibling
    if(next)next.querySelector('input').focus()
    else if(e.target.value.trim())addMember(e.target.closest('.member-list'))
  })
  // Keep the option to paste a roster copied from a class list.
  document.addEventListener('paste',e=>{
    if(!e.target.matches('.member-row input'))return
    const names=e.clipboardData?.getData('text/plain').split(/[\r\n;,]+/).map(x=>x.trim()).filter(Boolean)
    if(!names||names.length<2)return
    e.preventDefault()
    const list=e.target.closest('.member-list'),row=e.target.closest('.member-row')
    if(row.parentElement.childElementCount+names.length-1>rosterLimit)return message('В команде может быть до 30 игроков.')
    if(names.some(n=>n.length>56))return message('В каждом имени должно быть не больше 56 знаков.')
    e.target.value=names[0]
    row.insertAdjacentHTML('afterend',names.slice(1).map(memberRow).join(''))
    numberRows(list)
  })
  function join(){
    return `<section class="console">${heroPanel()}
      <div class="player-data"><div class="hero-picker">${picker()}</div>
      <form id="join" class="stack">
        <label>Название команды<input name="team" id="teamName" maxlength="24" autocomplete="off" placeholder="Например, Комета" required></label>
        ${s.managed?rosterInputs():''}
        <button class="btn primary" data-confirm-hero ${selected<0||taken(selected)?'disabled':''}>Присоединиться ${icon('arrow',20)}</button>
      </form></div></section>`
  }
  function ladder(){
    const lobby=s.phase==='lobby',c=s.current
    const teams=[...s.teams].sort((a,b)=>b.score-a.score)
    const active=['board','selecting','pass'].includes(s.phase)?s.picker:c?.first??c?.recipient
    return `<section class="console ranks"><h2>${icon(lobby?'people':'trophy',22)}${lobby?'Команды':'Счёт'}
      <small>${lobby?teams.length:s.done.length+' / '+s.count}</small></h2>
      <div class="ladder">${teams.map(t=>{
        const i=t.id,rank=teams.findIndex(x=>x.score===t.score)+1
        const winner=rank===1&&s.done.length&&teams.at(-1).score<t.score
        const delta=s.phase==='reveal'?c.changes?.[i]??(c.good.includes(i)?c.points:0):0
        return `<div class="team-row ${me.id===i?'my':''}">
          ${lobby?'':`<span class="rank">${winner?badge('crown'):rank}</span>`}
          <div class="who">${teamName(t)}${i===me.id?'<small>Вы</small>':''}
            ${s.phase==='reveal'&&c.final?`<span class="team-bet">Ставка · ${c.bets[i]}</span>`:''}</div>
          ${i===active&&s.phase!=='reveal'?badge('bolt'):''}
          ${lobby?badge('check'):`<div class="phone-points"><b>${t.score}</b>
            ${delta?`<span class="delta ${delta<0?'loss':''}">${signed(delta)}</span>`:''}</div>`}
        </div>`
      }).join('')}</div></section>`
  }
  function lobby(){
    if(!me)return join()
    const perks=s.kind==='board'&&(s.rules.cats||s.rules.modifiers||s.rules.finale)
    return `<section class="console">${heroPanel()}
      <div class="player-data">
        ${editing?`<div class="hero-picker">${picker()}</div>
            <div class="edit-actions"><button class="btn" data-edit-hero>Отмена</button>
              <button class="btn primary" data-action="myAvatar" data-confirm-hero ${taken(selected)||selected===avatarOf(me)?'disabled':''}>Сохранить</button></div>`:
          `<div class="my-lobby"><h2>${esc(me.name)}</h2><button class="as-link" data-edit-hero>Сменить героя</button></div>
            ${rosterButton(me,true)}
            <div class="wait-line" role="status">Ждём старта от ведущего${chevrons}</div>`}
      </div></section>
      ${ladder()}
      ${perks?`<div class="lobby-perks">${ruleSummary(s.rules)}</div>`:''}
      ${rewardInfo()}`
  }
  function hud(){
    return `<div class="player-hud">${teamName(me)}<span class="my-score">${badge('star')}${me.score}</span></div>`
  }
  function field(){
    const mine=s.me===s.picker
    return `<section class="console stage">
      <div class="turn ${mine?'mine':''}" role="status">
        ${mine?`<b>Ваш ход!</b><span>Выберите вопрос</span>${chevrons}`:`<span>Выбирает</span>${teamName(s.byId[s.picker])}`}
      </div>${board()}</section>`
  }
  function verdict(c){
    const yes=c.good.includes(s.me),delta=c.changes?.[s.me]??(yes?c.points:0)
    const attempted=c.bad.includes(s.me)||c.myAnswer!==undefined||delta<0
    const result=c.chance?(yes?'Угадали!':attempted?'Промах':'Пропуск · 0'):yes?'Верно!':attempted?'Неверно':c.good.length?'Ответ соперников':'Нет верного ответа'
    return `<div class="player-result ${yes?'win':attempted?'fail':''}" role="status">
      <div>${sprite(me)}<b>${result}</b>${delta?`<strong>${signed(delta)}</strong>`:''}</div>
      <div class="answer-box"><small>Правильный ответ</small><strong>${solution(c,esc)}</strong>${c.chance&&c.myAnswer!=null?`<div>Ваш выбор · ${esc(c.options[c.myAnswer])}</div>`:''}
        ${c.good.length?`<div class="credit">Зачёт ${c.good.map(i=>teamName(s.byId[i])).join(' ')}</div>`:''}
      </div></div>`
  }
  function challenge(){
    const {phase,current:c}=s,buzz=!c.final&&games[s.kind].type==='buzz'
    const timed=(phase==='active'||phase==='buzz'||phase==='pause')&&(!buzz||c.first!=null)
    const seconds=c.final?60:c.seconds??s.seconds
    const answering=c.first!=null&&['buzz','timeout','pause'].includes(phase)
    const winner=s.me===c.first
    let status=''
    if(phase==='pause')status='Пауза'
    else if(phase==='read')status='Ждём сигнала ведущего'
    else if(phase==='judge')status='Приём ответов закрыт'
    else if(phase==='timeout')status='Время вышло'
    else if(answering)status=winner?'Вы отвечаете!':'Отвечает'
    else if(phase==='active'&&!buzz)status='Сдали ответ '+c.received+' из '+s.teams.length
    else if(phase==='active'&&c.bad.length&&!c.bad.includes(s.me))status='Перехват!'
    const showOptions=c.options&&phase!=='active'&&phase!=='reveal'
    return `<section class="console stage phone-question">
      <div class="topic-bar">${esc(c.topic)}${s.kind==='board'&&!c.final?`<b>${badge('star')}${c.points}</b>`:''}</div>
      ${banner(s,teamName)}
      ${status?`<div class="phone-status ${answering?'buzz-state':''} ${winner?'you':''} ${phase==='timeout'?'expired':''}" role="status">
        <div>${status}${answering?' '+teamName(s.byId[c.first]):''}</div>
        ${timed?`<strong id="timer" class="timer" data-total="${Math.max(seconds,c.left||0,Math.ceil((c.until-s.now)/1000))}"></strong><i class="countdown"></i>`:''}</div>`:''}
      ${c.recording?'<div class="sound-caption">Слушайте запись в зале</div>':''}
      <div class="question ${s.kind==='word'?'big':''} ${c.q.length>190?'lengthy':''}">${esc(c.q)}</div>
      ${pictureFrame(c.picture)}
      ${showOptions?`<div class="options">${c.options.map((v,i)=>`<div class="option">${i+1}. ${esc(v)}</div>`).join('')}</div>`:''}
      ${phase==='reveal'?verdict(c):''}
      ${phase==='active'&&(c.recipient==null||s.me===c.recipient)?`<div class="controls ${buzz?'quick':''}">${playerControls(c)}
        ${buzz&&!c.bad.includes(s.me)?`<small>После нажатия у вас будет ${seconds} сек. на ответ</small>`:''}</div>`:''}
    </section>`
  }
  function finish(){
    const rank=1+s.teams.filter(t=>t.score>me.score).length
    return `<section class="console finish-phone">
      <div>${trophy}<h1>${s.done.length?rank+'-е место':'Игра завершена'}</h1></div>
      <section>${hud()}${s.award?`<div class="reward-info">${coin} Взлёт-коины каждому участнику <b>+${s.award.coins}</b></div>`:''}
      <a class="btn primary full" href="/#results/${s.code}/${s.gameNo}" target="_blank" rel="noopener">Таблица результатов ${icon('arrow')}</a></section>
    </section>${ladder()}<p class="next-game">Следующая игра начнётся в этой же комнате.</p>`
  }
  function draw(){
    const phase=s.phase
    let panel
    if(phase==='lobby')panel=lobby()
    else if(s.removed)panel='<section class="console player-data"><h2>Команда выбыла</h2><p>Ведущий убрал вашу команду из игры. Результат сохранён без места и коинов.</p></section>'
    else if(!me)panel='<section class="console player-data">Вход закрыт. Дождитесь следующей игры.</section>'
    else if(phase==='finished')panel=finish()
    else{
      const body=phase==='board'||phase==='selecting'?field():
        ['pass','handoff','bets','modifier','chance','spinning'].includes(phase)?`<section class="console stage player-data phone-special">${specialPanel(s,{esc,btn,teamName})}</section>`:challenge()
      panel=`${hud()}${s.stages>1&&!s.current?.final?`<div class="stage-tag">Тур ${s.stage} из ${s.stages}</div>`:''}${body}${ladder()}`
    }
    app.innerHTML=sky+`<div class="handheld" data-round="${phase}">${panel}</div>`
    const list=app.querySelector('.member-list')
    if(list)numberRows(list)
    if(s.selection&&me)showSelection(app,s,{screen:false,teamName,esc})
    paint(app)
  }
  function render(next){
    const first=!s||s.gameNo!==next.gameNo||s.phase!==next.phase||s.me!==next.me
    const old=me
    const saved=!first&&next.current?.myAnswer!==undefined&&next.current.myAnswer!==s.current?.myAnswer
    s=next
    me=s.byId[s.me]
    if(first||old?.avatar!==me?.avatar){
      editing=false
      select(me?avatarOf(me):available())
    }else if(!me&&!explicit&&(taken(selected)||selected<0))select(available())
    // Let neighbouring joins update occupied slots without dismantling a phone's keyboard.
    if(!first&&!me&&s.phase==='lobby'&&app.querySelector('#join')){updatePicker();return}
    if(first&&s.phase!=='selecting')window.scrollTo(0,0)
    draw()
    if(saved)app.querySelector('.answer-notice.saved')?.scrollIntoView({block:'nearest'})
  }
  return {render,info,avatar:()=>selected,rosterInputs,numberRows}
}
