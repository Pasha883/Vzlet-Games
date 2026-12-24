import {effects,games} from './games.js'
import {banner,catArt,ruleSummary,showSelection,signed,luckScene} from './board.js'
import {flyCat,paint} from './art.js'
import {pictureFrame,solution} from './media.js'

import {sprite} from './avatars.js'

const shapes={
  star:'M7 1h4v4h2v1h4v3h-2v2h-2v3h1v3h-3v-2H7v2H4v-3h1v-3H3V9H1V6h4V5h2z',
  bolt:'M8 1h7L10 7h5L5 18l2-8H3z',
  check:'M1 8h3v2h2v2h1v-2h2V8h2V6h2V4h2V2h3v4h-2v2h-2v2h-2v2h-2v2H8v2H5v-2H3v-2H1z',
  cross:'M2 2h3v2h2v2h4V4h2V2h3v4h-2v2h-2v2h2v2h2v4h-3v-2h-2v-2H7v2H5v2H2v-4h2v-2h2V8H4V6H2z',
  crown:'M1 4h2v2h2v2h1V6h2V3h2v3h2v2h1V6h2V4h2v7h-2v4H3v-4H1z',
  full:'M1 1h6v2H3v4H1zm10 0h6v6h-2V3h-4zM1 11h2v4h4v2H1zm14 0h2v6h-6v-2h4z',
  exit:'M5 1h2v6H1V5h4zm6 0h2v4h4v2h-6zM1 11h6v6H5v-4H1zm10 0h6v2h-4v4h-2z'
}
const badge=name=>`<svg class="emblem ${name}" viewBox="0 0 18 18" aria-hidden="true" fill="currentColor"><path d="${shapes[name]}"/></svg>`
const trophy='<canvas width="136" height="90" data-art="trophy" aria-hidden="true"></canvas>'
const sky='<canvas class="city" width="480" height="270" data-art="city" aria-hidden="true"></canvas>'
const chevrons='<i class="chevrons" aria-hidden="true"><i></i><i></i><i></i></i>'
export {badge,sky,chevrons,trophy}
const still=matchMedia('(prefers-reduced-motion: reduce)')

export function projector({app,esc,icon,board,joinBlock,rewardInfo,message}){
  let previous
  const team=t=>`<span class="team-name">${sprite(t)}<span>${esc(t.name)}</span></span>`
  const full=document.createElement('button')
  full.className='hall-full'
  const title=document.createElement('h1')
  const code=document.createElement('span')
  code.className='hall-code'
  function fullLabel(){
    full.title=document.fullscreenElement?'Выйти из полноэкранного режима':'На весь экран'
    full.setAttribute('aria-label',full.title)
    full.innerHTML=badge(document.fullscreenElement?'exit':'full')
  }
  fullLabel()
  document.addEventListener('fullscreenchange',fullLabel)
  full.onclick=async()=>{
    try{
      if(document.fullscreenElement)await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    }catch{message('Не удалось перейти в полноэкранный режим')}
  }
  function header(top,audio){
    top.append(title,code,audio.controls)
    if(document.fullscreenEnabled)top.append(full)
  }
  function standings(s,sorted){
    const lobby=s.phase==='lobby',end=s.phase==='finished',c=s.current
    const focus=['board','selecting','pass'].includes(s.phase)?s.picker:
      ['active','pause','buzz','timeout'].includes(s.phase)?c?.first??c?.recipient:null
    const rows=sorted.map((t,i)=>{
      const rank=1+sorted.findIndex(x=>x.score===t.score)
      const won=c?.good?.includes(t.id),lost=c?.bad?.includes(t.id)||c?.changes?.[t.id]<0
      const status=t.id===focus?'focus':won?'won':lost?'lost':''
      const crown=rank===1&&s.done.length&&sorted.some(other=>other.score<t.score)
      const marker=crown?badge('crown'):rank
      const delta=c?.changes?.[t.id]??(won?c.points:0)
      return `<div data-team="${t.id}" class="team-row ${status}">
        ${lobby?'':`<span class="position" aria-label="Место ${rank}">${marker}</span>`}
        ${team(t)}
        ${lobby?badge('check'):`<div class="points">
          ${s.phase==='reveal'&&delta?`<span class="change ${delta<0?'negative':''}">${signed(delta)}</span>`:''}
          <b>${t.score}</b></div>`}
      </div>`
    }).join('')
    return `<aside class="scorecard">
      <h2>${icon(lobby?'people':'trophy',28)}${lobby?'Команды':end?'Итоги игры':'Счёт'}${lobby?`<span>${sorted.length}</span>`:'<i class="flag"></i>'}</h2>
      <div class="ladder ${sorted.length>7?'many':''}">${rows||`<div class="waiting">${catArt}Ждём команды${chevrons}</div>`}</div>
      ${lobby||end?'':`<div class="completed"><div>Сыграно вопросов <b>${s.done.length} / ${s.count}</b></div>
        <div class="meter"><i style="width:${100*s.done.length/s.count}%"></i></div></div>`}
    </aside>`
  }
  function lobby(s){
    const perks=s.kind==='board'&&(s.rules.cats||s.rules.modifiers||s.rules.finale)
    return `<section class="stage hall-lobby">
      <div class="launch"><canvas width="432" height="106" data-art="sky" aria-hidden="true"></canvas>
        <h2>Вход в игру</h2><p>Один телефон на команду</p></div>
      ${joinBlock()}
      <div class="hall-info">${perks?`<div class="lobby-perks">${catArt}${ruleSummary(s.rules)}</div>`:''}${rewardInfo()}</div>
    </section>`
  }
  function field(s){
    const count=new Set(s.field.map(q=>q.row??q.topic)).size
    return `<section class="stage field" style="--rows:${Math.max(count,4)}">
      <div class="marquee pick-prompt"><span>Выбирает</span>${team(s.byId[s.picker])}${chevrons}
        ${s.stages>1?`<strong>Тур ${s.stage} / ${s.stages}</strong>`:''}</div>
      ${board()}</section>`
  }
  function special(s){
    const cat=s.phase==='pass',c=s.current
    return `<section class="stage special">
      <div class="surprise ${cat?'cat':'jackpot'}">
       ${cat?catArt:trophy}<h2>${cat?'Кот в мешке!':'Суперфинал'}</h2>
      </div>
      <div class="special-body">
       <h3>${esc(c.topic)}${cat?' · '+c.points:''}</h3>
       ${cat?`<div class="handoff">${team(s.byId[s.picker])} передаёт вопрос${chevrons}</div>
         <p>Когда кот приземлится, у выбранной команды будет ${c.seconds??s.seconds} сек. на ответ.</p>`:
         `<p>Можно поставить все свои баллы. Ставки откроются вместе с ответом.</p>
         <div class="bets">Ставки сделали <strong>${c.placed.length} из ${s.teams.length}</strong></div>
         <div class="bettors">${s.teams.map(t=>`<span class="${c.placed.includes(t.id)?'ready':''}">${team(t)}${c.placed.includes(t.id)?badge('check'):''}</span>`).join('')}</div>`}
      </div>
    </section>`
  }
  function flight(s){
    const {from,to}=s.handoff
    const platform=(t,receiving)=>`<div class="flight-team ${receiving?'receiver':'sender'}">
      ${sprite(t)}
      <div class="flight-pad" aria-hidden="true"></div>
      <div class="flight-tag"><small>${receiving?'Принимает':'Передаёт'}</small><strong>${esc(t.name)}</strong></div>
    </div>`
    return `<section class="cat-flight" role="status">
      <h2>${badge('star')}Кот в мешке!${badge('star')}</h2>
      <canvas class="flight-trail" aria-hidden="true"></canvas>
      ${platform(s.byId[from],false)}${platform(s.byId[to],true)}
      <canvas class="flying-cat" width="76" height="66" aria-hidden="true"></canvas>
    </section>`
  }
  function status(s){
    const c=s.current,phase=s.phase,buzz=!c.final&&games[s.kind].type==='buzz'
    const timed=['buzz','pause','active'].includes(phase)&&(!buzz||c.first!=null)
    let label='',tone='',mark=''
    if(phase==='reveal'){
      const yes=c.good.length>0
      const credit=c.good.length===1?team(s.byId[c.good[0]]):(c.chance?'Угадали ':'Верно ответили ')+c.good.length+' из '+s.teams.length
      return `<div class="verdict gain-list ${yes?'success':'miss'}">
        <div>${badge(yes?'check':'cross')}${yes?credit:c.chance?'Никто не угадал':'Нет верного ответа'}</div>
        <div class="solution"><small>${c.chance?'Выпало':'Правильный ответ'}</small><strong>${esc(c.a)}</strong></div></div>`
    }
    if(phase==='buzz'){
      tone='live';mark=badge('bolt');label='Отвечает '+team(s.byId[c.first])
    }else if(phase==='timeout'){
      tone='expired';label='Время вышло '+team(s.byId[c.first])
    }else if(phase==='pause')label='Пауза'+(c.first!=null?' · '+team(s.byId[c.first]):'')
    else if(phase==='judge')label='Приём ответов закрыт'
    else if(phase==='read')label='Ждём сигнала ведущего'
    else if(!buzz)label=`Сдали ответ <b>${c.received} из ${s.teams.length}</b>`
    else if(c.bad.length){
      tone='steal';mark=badge('cross');label=team(s.byId[c.bad.at(-1)])+' ошибается. Перехват! <span class="attempts">Попыток осталось · '+(s.teams.length-c.bad.length)+'</span>'
    }else{
      mark=`<canvas data-art="${s.kind}" width="112" height="60" aria-hidden="true"></canvas>`
      label=c.recipient!=null?'Вопрос для '+team(s.byId[c.recipient]):'Нажимайте «Есть ответ!»'
    }
    const seconds=c.final?60:c.seconds??s.seconds
    return `<div class="signal ${tone} ${c.first!=null?'buzz-state':''}" role="status">
      <div>${mark}${label}${!timed&&phase==='active'?chevrons:''}</div>
      ${timed?`<strong id="timer" class="timer" data-total="${Math.max(seconds,c.left||0,Math.ceil((c.until-s.now)/1000))}"></strong><i class="countdown"></i>`:''}
    </div>`
  }
  function question(s){
    const c=s.current,reveal=s.phase==='reveal'
    const points=s.kind==='board'&&!c.final
    const header=`<section class="stage quiz ${reveal?'revealed':''} ${c.picture?'illustrated':''}">
      <div class="marquee"><span>${c.final?'Суперфинал · ':''}${esc(c.topic)}</span>
        ${points?`<strong>${badge('star')}${c.points}</strong>`:''}</div>
      ${c.effect?banner(s,team):''}`
    if(s.modifier)return header+'<div class="prompt"></div></section>'
    if(c.chance){
      const progress=s.spin?'Выбор сделан. Смотрим!':`Выбрали · ${c.received} из ${s.teams.length}`
      return `${header}<div class="luck-show"><h3>${esc(c.q)}</h3>${luckScene(s,esc)}
        ${reveal?'':`<b>Угадали +${c.points} · Промах −${c.penalty} · Пропуск 0</b>`}</div>
        ${reveal?status(s):`<div class="signal" role="status"><div>${progress}</div></div>`}</section>`
    }
    if(c.picture){
      const credited=c.good?.length?'Верно! '+team(s.byId[c.good[0]]):'Нет верного ответа'
      return `${header}<div class="picture-stage">${pictureFrame(c.picture)}</div>
        <div class="picture-caption"><span>${reveal?'Ответ':c.picture.hybrid?'Два в одном':'Что скрыто?'}</span><b>${reveal?solution(c,esc):esc(c.q)}</b></div>
        ${reveal?`<div class="signal ${c.good.length?'correct-photo':'expired'}"><div>${badge(c.good.length?'check':'cross')}${credited}</div></div>`:status(s)}
      </section>`
    }
    const size=c.q.length
    return `${header}
      <div class="prompt">
        ${(s.kind==='music'||c.recording)&&!reveal?`<div class="equalizer" aria-hidden="true">${'<i></i>'.repeat(19)}</div>${c.recording?'<b class="sound-caption">Слушайте запись в зале</b>':''}`:''}
        <div class="question ${size>330?'long':size>165?'medium':size<75?'short':''}">${esc(c.q)}</div>
        ${c.options&&!reveal?`<div class="options">${c.options.map((v,i)=>`<div class="option"><b>${i+1}</b>${esc(v)}</div>`).join('')}</div>`:''}
      </div>
      ${status(s)}
    </section>`
  }
  // Measure the real banner, so its frame, sprite and text settle separately
  // into the same places they occupy when the question becomes visible.
  function showModifier(s,offset){
    const {duration,until}=s.modifier
    const {effect}=s.current,bonus=effects[effect].bonus
    const scene=document.createElement('div')
    scene.className='power-scene '+(bonus?'gift':'danger')
    scene.setAttribute('role','status')
    const sparks=Array.from({length:26},(_,i)=>{
      const a=i*Math.PI/13,r=38+(i*11%13)
      return `<i style="--x:${(Math.cos(a)*r).toFixed(2)}vw;--y:${(Math.sin(a)*r).toFixed(2)}vh;--size:${.5+i%5*.2}"></i>`
    }).join('')
    scene.innerHTML=`<div class="power-sky"><div class="power-rays"></div>${sparks}</div>
      <div class="power-hero">
        <div class="power-plate"></div>
        <div class="power-label">${badge(bonus?'star':'bolt')}${bonus?'Бонус':'Усложнение'}${badge(bonus?'star':'bolt')}</div>
        ${banner(s,team)}
      </div>`
    app.append(scene)
    const projection=app.querySelector('.projection'),dock=projection.querySelector('.power')
    const hero=scene.querySelector('.power-hero')
    function animateCard(){
      const elapsed=Math.max(0,Date.now()+offset+duration-until)
      const motion=(el,frames,start,end,easing='ease-out')=>el.animate(frames,{
        duration:(end-start)*duration,delay:start*duration-elapsed,easing,fill:'both'
      })
      if(still.matches){projection.style.opacity=0;return}
      // Capture all geometry before applying even a partially elapsed entrance.
      const parts=['.power-plate','canvas','h3','.power-desc'].map(selector=>{
        const el=hero.querySelector(selector)
        const a=el.getBoundingClientRect()
        const b=(selector==='.power-plate'?dock:dock.querySelector(selector)).getBoundingClientRect()
        const x=b.left+b.width/2-a.left-a.width/2,y=b.top+b.height/2-a.top-a.height/2
        const sx=b.width/a.width,sy=b.height/a.height
        // A wrapped explanation may become one line in the banner. Crossfade
        // these two layouts instead of stretching the letters during the move.
        const reflow=selector==='.power-desc'&&Math.abs(sx/sy-1)>.25
        return {el,x,y,sx:reflow?Math.min(sx,sy):sx,sy:reflow?Math.min(sx,sy):sy,reflow}
      })
      motion(projection,[{opacity:0},{opacity:1}],.75,.96)
      motion(dock,[{opacity:0},{opacity:1}],.92,.98)
      motion(scene.querySelector('.power-sky'),[{opacity:1},{opacity:0}],.7,.95)
      motion(hero,[
        {opacity:0,transform:'scale(.42) rotate(-5deg)'},{opacity:1,transform:'scale(1.055) rotate(1deg)',offset:.58},
        {opacity:1,transform:'none'}
      ],0,.15)
      motion(scene.querySelector('.power-label'),[{opacity:1,transform:'translate(-50%,-55%)'},
        {opacity:0,transform:'translate(-50%,-135%) scale(.78)'}],.69,.78)
      for(const {el,x,y,sx,sy,reflow} of parts){
        const end=`translate(${x}px,${y}px) scale(${sx},${sy})`
        motion(el,[{transform:'none'},{transform:end}],.735,.965,'cubic-bezier(.58,.01,.18,1)')
        motion(el,[{opacity:1},{opacity:0}],reflow ? .84 : .93,reflow ? .93 : .98)
      }
    }
    animateCard()
  }
  function finish(s,sorted){
    if(!s.done.length||!sorted.length)return `<section class="stage special"><div class="surprise jackpot">${trophy}<h2>Игра завершена</h2></div><div class="special-body">${!sorted.length?'Все команды выбыли':'Нет сыгранных вопросов'}</div></section>`
    const places=sorted.map(t=>1+sorted.findIndex(x=>x.score===t.score))
    const leaders=sorted.filter((t,i)=>places[i]===1)
    const headline=leaders.length===1?'Победа!':leaders.length===sorted.length?'Ничья!':'Общее первое место'
    const blocks=[2,1,3].map(rank=>{
      const teams=sorted.filter((t,i)=>places[i]===rank)
      if(!teams.length)return ''
      return `<div class="step place${rank}"><div>${teams.map(team).join('')}</div>
        <div class="plinth">${rank}<b>${teams[0].score}</b></div></div>`
    }).join('')
    return `<section class="stage champions"><h2>${trophy}${headline}</h2>
      <div class="podium">${blocks}</div></section>`
  }
  function celebrate(big){
    const confetti=document.createElement('div')
    confetti.className='confetti'
    confetti.setAttribute('aria-hidden','true')
    for(let i=0;i<(big?92:42);i++){
      const piece=document.createElement('i')
      piece.style.left=Math.random()*100+'%'
      piece.style.animationDelay=Math.random()*(big?1.25:.45)+'s'
      piece.style.setProperty('--drift',(Math.random()*26-13)+'vw')
      confetti.append(piece)
    }
    app.append(confetti)
    setTimeout(()=>confetti.remove(),4000)
  }
  // Fit each column independently, including after switching the projector to fullscreen.
  function fit(){
    const stage=app.querySelector('.stage'),score=app.querySelector('.scorecard')
    if(!stage||!score)return
    for(const panel of [stage,score]){
      panel.classList.remove('dense','tight')
      if(innerWidth<=760)continue
      const available=innerHeight-panel.getBoundingClientRect().top-window.scrollY-18
      if(panel.offsetHeight>available)panel.classList.add('dense')
      if(panel.offsetHeight>available)panel.classList.add('tight')
    }
    const picture=stage.querySelector('.picture-stage .mystery')
    if(picture){
      const box=picture.parentElement
      const ratio=Number(picture.style.getPropertyValue('--ratio'))
      picture.style.width=Math.min(box.clientWidth-24,(box.clientHeight-20)*ratio)+'px'
    }
  }
  let modifierOffset
  window.addEventListener('resize',()=>{
    if(previous?.modifier)render(previous,modifierOffset)
    else fit()
  })
  function render(s,offset){
    const sameGame=previous?.gameNo===s.gameNo
    const before=new Map()
    if(sameGame&&!still.matches)for(const el of app.querySelectorAll('[data-team]')){
      before.set(el.dataset.team,el.getBoundingClientRect().top)
    }
    const sorted=[...s.teams].sort((a,b)=>b.score-a.score)
    const phase=s.phase
    const stage=s.stages>1&&!['board','lobby','finished','selecting'].includes(phase)?' · Тур '+s.stage+' / '+s.stages:''
    title.textContent=(s.title||games[s.kind].title)+stage
    code.textContent='№ '+s.code.slice(0,3)+' '+s.code.slice(3)
    if(phase==='handoff'){
      app.innerHTML=sky+flight(s)
      paint(app)
      flyCat(app.querySelector('.cat-flight'),s.handoff,offset)
      previous=s
      return
    }
    const panel=phase==='lobby'?lobby(s):phase==='finished'?finish(s,sorted):
      ['board','selecting'].includes(phase)?field(s):['pass','bets'].includes(phase)?special(s):question(s)
    app.innerHTML=sky+`<div class="projection" data-phase="${phase}">${panel}${standings(s,sorted)}</div>`
    fit()
    if(s.selection)showSelection(app,s,{screen:true,teamName:team,esc,offset})
    if(s.modifier){
      modifierOffset=offset
      showModifier(s,offset)
    }
    paint(app)
    if(!still.matches){
      const changed=!sameGame||phase!==previous.phase
      if(changed)app.querySelector('.stage').classList.add('arrive')
      for(const row of app.querySelectorAll('[data-team]')){
        const key=row.dataset.team,old=before.get(key)
        if(old==null){
          if(sameGame&&phase==='lobby')row.classList.add('joined')
          continue
        }
        const dy=old-row.getBoundingClientRect().top
        if(dy&&phase==='reveal')row.animate([{transform:'translateY('+dy+'px)'},{transform:'none'}],{duration:480,easing:'cubic-bezier(.2,.8,.25,1)'})
        if(sameGame){
          const delta=s.byId[key].score-previous.byId[key].score
          if(delta)row.classList.add(delta>0?'plus':'minus')
        }
      }
      if(changed&&phase==='finished'&&s.done.length&&sorted.length)celebrate(true)
      if(changed&&sameGame&&phase==='reveal'&&s.current.good.length)celebrate(false)
    }
    previous=s
  }
  return {header,render}
}
