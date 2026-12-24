import {classic,effects,party} from './games.js'

export const catArt='<canvas width="76" height="66" data-art="cat" aria-hidden="true"></canvas>'
const wing=`<svg class="pick-wing" viewBox="0 0 28 20" fill="currentColor" shape-rendering="crispEdges" aria-hidden="true">
  <path d="M0 0h19v3h4v3h3v3H11V6H6V4H3V2H0zM6 11h20v4H13v-2H9v-1H6zM15 17h11v3h-7v-1h-4z"/>
  <path fill="#fff9cb" d="M0 0h19v2H0zm6 11h20v1H6z"/></svg>`
function sparks(){
  return Array.from({length:32},(_,i)=>{
    const angle=i*Math.PI/16,dist=39+(i*17%11)
    const x=Math.cos(angle)*dist,y=Math.sin(angle)*dist
    return `<i style="--dx:${x.toFixed(2)}vw;--dy:${y.toFixed(2)}vh;--angle:${angle}rad;--size:${.65+(i%5)*.15}"></i>`
  }).join('')
}
export function showSelection(app,s,{screen,teamName,esc,offset}){
  const {id,topic,points,until,duration}=s.selection
  const overlay=document.createElement('div')
  overlay.className='pick-overlay'
  overlay.setAttribute('role','status')
  overlay.innerHTML=`${screen?'<div class="pick-sparks" aria-hidden="true">'+sparks()+'</div>':''}
    <div class="pick-ticket">
      <div class="pick-team">${teamName(s.teams[s.picker])}</div>
      <div class="pick-title">${esc(topic)}</div>
      <div class="pick-price">${wing}<strong>${points}</strong>${wing}</div>
    </div>`
  app.append(overlay)
  if(!screen||matchMedia('(prefers-reduced-motion: reduce)').matches)return
  const cell=app.querySelector('.cell[data-id="'+id+'"]')
  if(!cell)return
  const from=cell.getBoundingClientRect(),to=overlay.querySelector('.pick-ticket').getBoundingClientRect()
  const dx=from.x+from.width/2-to.x-to.width/2,dy=from.y+from.height/2-to.y-to.height/2
  overlay.style.setProperty('--origin',`translate(${dx}px,${dy}px) scale(${from.width/to.width},${from.height/to.height})`)
  overlay.style.setProperty('--duration',duration+'ms')
  // Join an already running transition at its current frame, including after reconnects.
  overlay.style.setProperty('--elapsed',Math.max(-duration,Math.min(0,until-Date.now()-offset-duration))+'ms')
  overlay.classList.add('rolling')
}
export const signed=n=>n>0?'+'+n:n<0?'−'+Math.abs(n):'0'
export function ruleSummary(rules){
  const parts=[]
  if(rules.cats)parts.push('Кот в мешке × '+rules.cats)
  if(rules.modifiers)parts.push('Модификаторы × '+rules.modifiers)
  if(rules.finale)parts.push('Суперфинал')
  return parts.join(' · ')||'Классические правила'
}
export function ruleFields(rules=classic,esc){
  const {cats,modifiers,finale,card}=rules
  const count=(name,title,value,max)=>`<label>${title}<select name="${name}">${Array.from({length:max+1},(_,n)=>`<option value="${n}" ${n===value?'selected':''}>${n||'Нет'}</option>`).join('')}</select></label>`
  return `<div class="board-settings stack">
    <div class="row"><button class="btn small yellow" type="button" data-preset="party">Включить всё</button>
    <button class="btn small" type="button" data-preset="classic">Классика</button></div>
    <div class="draw-grid">${count('cats','Котов на тур',cats,3)}${count('modifiers','Модификаторов',modifiers,8)}</div>
    <p class="hint">Кота передают другой команде до открытия вопроса. Отвечает только она. Для кота нужны две команды. На маленьком поле сначала размещаются коты, затем остальные сюрпризы.</p>
    <details><summary>Какие бывают модификаторы</summary>
      ${Object.entries(effects).filter(([id])=>id!=='cat').map(([,e])=>`<p class="hint"><b>${e.name}.</b> ${e.hint}</p>`).join('')}</details>
    <label class="row draw-mode"><input type="checkbox" name="finale" ${finale?'checked':''}>Суперфинал со ставками</label>
    <p class="hint">После последнего тура все команды делают тайную ставку от 0 до всего положительного счёта. На общий вопрос даётся 60 секунд. Верный ответ добавляет ставку, ошибка или пропуск её отнимает. Взлёт-коины в ставках не участвуют.</p>
    <fieldset class="final-fields stack" ${finale?'':'hidden disabled'}>
      <label>Вопрос суперфинала<select name="finalSource"><option value="auto">Случайный сложный из банка</option><option value="own" ${card?'selected':''}>Свой вопрос</option></select></label>
      <fieldset class="custom-final stack" ${card?'':'hidden disabled'}>
        <label>Тема для ставок<input name="finalTopic" maxlength="64" required value="${esc(card?.topic)}"></label>
        <label>Вопрос<textarea name="finalQuestion" maxlength="600" required rows="3">${esc(card?.q)}</textarea></label>
        <label>Ответ для ведущего<textarea name="finalAnswer" maxlength="500" required rows="2">${esc(card?.a)}</textarea></label>
      </fieldset>
    </fieldset>
  </div>`
}
function syncRules(form){
  for(const [selector,enabled] of [['.final-fields',form.elements.finale.checked],['.custom-final',form.elements.finalSource.value==='own']]){
    const field=form.querySelector(selector)
    field.hidden=field.disabled=!enabled
  }
}
document.addEventListener('change',e=>{
  if(e.target.closest('.board-settings'))syncRules(e.target.form)
})
document.addEventListener('click',e=>{
  const button=e.target.closest('[data-preset]')
  if(!button)return
  const fields=button.form.elements,preset=button.dataset.preset==='party'?party:classic
  fields.cats.value=preset.cats
  fields.modifiers.value=preset.modifiers
  fields.finale.checked=preset.finale
  syncRules(button.form)
})
export function readRules(form){
  const f=form.elements
  const rules={cats:Number(f.cats.value),modifiers:Number(f.modifiers.value),finale:f.finale.checked}
  if(rules.finale&&f.finalSource.value==='own')rules.card={topic:f.finalTopic.value,q:f.finalQuestion.value,a:f.finalAnswer.value}
  return rules
}

export function wagerForm(team,amount){
  const limit=Math.max(team.score,0)
  return `<form id="wager-form" class="stack">
    <input type="hidden" name="team" value="${team.id}">
    <label>Ставка от 0 до ${limit}<input id="wager" type="number" inputmode="numeric" name="amount" min="0" max="${limit}" value="${amount??''}" placeholder="Сколько баллов?" required></label>
    <div class="row">
      <button type="button" class="btn small" data-stake="0">0 баллов</button>
      ${limit>1?`<button type="button" class="btn small" data-stake="${Math.floor(limit/2)}">Половина</button>`:''}
      ${limit?`<button type="button" class="btn small yellow" data-stake="${limit}">Ва-банк · ${limit}</button>`:''}
    </div>
    <button type="submit" class="btn primary">${amount!=null?'Изменить ставку':'Сделать ставку'}</button>
  </form>`
}
document.addEventListener('click',e=>{
  const button=e.target.closest('[data-stake]')
  if(button)button.form.elements.amount.value=button.dataset.stake
})

export function luckScene(s,esc){
  const c=s.current,coin=c.chance==='coin',color=c.chance==='color'
  const index=c.options.indexOf(c.a)
  const graphic=coin?`<div class="flip-token"><b>${index===0?'О':index===1?'Р':'?'}</b></div>`:
    color?`<div class="dial"><i style="--angle:${index<0?0:-index*120}deg"></i></div>`:
    `<div class="mystery-cube">${index<0?'?':index+1}</div>`
  return `<div class="luck-scene ${s.spin?'rolling':''}" data-luck="${c.chance}" style="--elapsed:${s.spin?Math.min(0,s.spin.until-s.spin.duration-s.now):0}ms">
    <div class="luck-figure" aria-hidden="true">${graphic}</div>
    <div class="luck-labels">${c.options.map((x,i)=>`<b class="${i===index?'hit':''}" style="--i:${i}">${coin||color?'':i+1+' · '}${esc(x)}</b>`).join('')}</div>
  </div>`
}
export function answerNotice(c,draft){
  if(c.myAnswer===undefined)return ''
  const changed=draft!==undefined&&draft.trim()!==c.myAnswer
  const title=changed?'Изменения не сохранены':'Ответ сохранён'
  const hint=changed?'Нажмите «Обновить ответ».':
    c.chance?'Можно изменить до розыгрыша.':'Можно изменить, пока идёт приём ответов.'
  return `<div class="answer-notice ${changed?'pending':'saved'}" role="status">
    <span aria-hidden="true">${changed?'!':'✓'}</span>
    <div><b>${title}</b><small>${hint}</small></div>
  </div>`
}
function chancePanel(s,{esc,btn,teamName}){
  const c=s.current
  const choices=id=>`<div class="luck-buttons">${c.options.map((name,i)=>`<button type="button" class="btn ${s.host?'small':c.myAnswer===i?'green':'primary'}" data-action="guess" data-team="${id}" data-id="${i}" aria-pressed="${c.myAnswer===i}">${esc(name)}</button>`).join('')}</div>`
  const start=c.chance==='coin'?'Подбросить монету':c.chance==='color'?'Крутить диск':'Разыграть'
  return `<h3>${esc(c.topic)} · ${c.points}</h3>
    <p>${esc(c.q)}</p>
    ${luckScene(s,esc)}
    ${s.spin?'<h3 role="status">Выбор сделан. Смотрим!</h3>':`
      <p>За верный прогноз <b>+${c.points}</b>, за промах <b>−${c.penalty}</b>. Пропуск без штрафа.</p>
      ${s.me!=null?`${choices(s.me)}${c.myAnswer!=null?answerNotice(c):'<p>Выберите один вариант.</p>'}
        ${c.myAnswer!=null?btn('withdraw','Снять прогноз','small'):''}`:''}
      <b role="status">Выбрали · ${c.received} из ${s.teams.length}</b>
      ${s.host?`<div>${s.teams.map(t=>{
        const placed=c.placed.includes(t.id)
        const controls=!placed||c.manual.includes(t.id)
        return `<div class="team-row chance-team">${teamName(t)}<span>${placed?'✓ Готово':'Ждём'}</span>
          ${controls?choices(t.id):''}${placed&&controls?btn('withdraw','Снять прогноз','small',t.id):''}</div>`
      }).join('')}</div>
      <div class="row">${c.received?btn('draw-luck',start,'primary'):''}${btn('cancel','Вернуть на поле','small')}</div>`:''}`}`
}
export function specialPanel(s,{esc,btn,teamName}){
  const c=s.current
  if(c.chance)return chancePanel(s,{esc,btn,teamName})
  if(s.phase==='modifier'){
    return `${banner(s,teamName)}<h3>${esc(c.topic)} · ${c.points}</h3>
      <p role="status">Вопрос откроется через несколько секунд.</p>
      ${s.host?btn('cancel','Вернуть на поле','small'):''}`
  }
  if(s.phase==='handoff'){
    const {from,to}=s.handoff
    return `<div class="surprise cat" role="status"><div>${catArt}</div><div>
      <h2>${s.me===to?'Кот летит к вам!':'Кот в пути!'}</h2>
      <p>${teamName(s.teams[from])} → ${teamName(s.teams[to])}</p></div></div>
      <h3>${esc(c.topic)} · ${c.points}</h3>
      <p>После приземления откроется вопрос. На ответ будет ${c.seconds} сек.</p>
      ${s.host?btn('cancel','Вернуть на поле','small'):''}`
  }
  if(s.phase==='pass'){
    const canChoose=s.host||s.me===s.picker
    return `<div class="surprise cat"><div>${catArt}</div><div><h2>Кот в мешке!</h2><p>Передаёт ${teamName(s.teams[s.picker])}</p></div></div>
      <h3>${esc(c.topic)} · ${c.points}</h3>
      <p>${canChoose?'Кому передать вопрос?':'Ждём выбора соперника.'} Когда кот приземлится, у получателя будет ${c.seconds??s.seconds} сек. на ответ.</p>
      ${canChoose?`<div class="row">${s.teams.filter(t=>t.id!==s.picker).map(t=>btn('pass',teamName(t),'primary',t.id)).join('')}</div>`:''}
      ${s.host?btn('cancel','Вернуть на поле','small'):''}`
  }
  const done=c.placed.length,all=s.teams.length
  return `<div class="surprise jackpot"><canvas width="136" height="90" data-art="trophy" aria-hidden="true"></canvas><div><h2>Суперфинал</h2><b>Сбор ставок · ${done} из ${all}</b></div></div>
    <div><p>Тема финального вопроса</p><h3>${esc(c.topic)}</h3></div>
    <p>Поставьте от нуля до всех своих баллов. Верный ответ прибавит ставку. Ошибка или пропуск её отнимет. Ставки откроются вместе с результатом.</p>
    ${s.me!=null?`${c.myBet!=null?`<div class="answer-box" role="status">Ставка принята · ${c.myBet}. Её можно изменить до открытия вопроса.</div>`:''}
      ${wagerForm(s.teams[s.me],c.myBet)}`:''}
    ${s.host||s.me==null?`<div>${s.teams.map(t=>{
      const placed=c.placed.includes(t.id)
      return `<div class="team-row">${teamName(t)}<span>${placed?'✓ Готово':'Ждём'}</span>
        ${s.host&&(!placed||c.manual.includes(t.id))?btn('manual-bet',placed?'Изменить':'Внести','small',t.id):''}</div>`
    }).join('')}</div>`:''}
    ${s.host?btn('lock-bets','Открыть вопрос','primary'):''}`
}
function effectDescription(c){
  switch(c.effect){
    case 'double':return `Цена удвоена. Верно +${c.points}, ошибка −${c.penalty}.`
    case 'risk':return `За верный ответ +${c.points}, за ошибку −${c.penalty}.`
    case 'half':return `Полцены. Верно +${c.points}, ошибка −${c.penalty}.`
    case 'extra':return `Ещё 10 секунд! На ответ даётся ${c.seconds} сек.`
    case 'rush':return `Время сокращено вдвое. На ответ всего ${c.seconds} сек.`
    default:return effects[c.effect].hint
  }
}
export function banner(s,teamName){
  const c=s.current
  if(c.final)return `<div class="surprise jackpot"><h3>Суперфинал</h3>${s.me!=null?'Ваша ставка · '+c.myBet:'Общий вопрос · 60 сек.'}</div>`
  if(!c.effect)return ''
  const effect=effects[c.effect]
  if(c.effect==='cat')return `<div class="surprise cat">${catArt}
    <div><h3>${effect.name}</h3>${c.recipient!=null?'Отвечает только '+teamName(s.teams[c.recipient]):effect.hint}</div></div>`
  return `<div class="surprise power ${effect.bonus?'bonus':'hazard'}" data-effect="${c.effect}">
    <canvas width="64" height="64" data-art="power" data-effect="${c.effect}" aria-hidden="true"></canvas>
    <div><h3>${effect.name}</h3><span class="power-desc">${effectDescription(c)}</span></div></div>`
}
export function resultChanges(s,teamName){
  const c=s.current
  if(!c.changes||!c.final&&!c.effect&&!c.chance)return ''
  return `<div class="gain-list">${s.teams.filter(t=>c.final||c.bad.includes(t.id)||c.good.includes(t.id)).map(t=>`<div class="team-row">
      ${teamName(t)}${c.final?`<span>Ставка · ${c.bets[t.id]}</span>`:''}
      ${c.chance&&c.answers?`<span>${c.options[c.answers[t.id]]}</span>`:''}
      <b class="${c.changes[t.id]<0?'loss':'gain'}">${signed(c.changes[t.id])}</b></div>`).join('')}</div>`
}
