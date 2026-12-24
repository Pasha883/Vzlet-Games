import {bankRowKey,games,tourOptions,tours} from './games.js'

// Each unit is either one question or a complete row of the game board.
// Use positions in the bank so preview, editor and room all use the same draw.
export function drawPlan(pool,{kind,rounds,size,levels,source='',whole=false},random=Math.random){
  const board=kind==='board'
  const groups=new Map()
  pool.forEach((card,id)=>{
    const {round,level}=card
    if(whole?round===0:(source!==''&&String(round)!==source)||!levels.includes(level))return
    const key=whole?round:board?bankRowKey(card):id
    if(!groups.has(key))groups.set(key,[])
    groups.get(key).push(id)
  })
  // Whole tours use the standard pack length so the total never changes on reshuffle.
  if(whole)size=1
  const width=whole?sizes[kind]*(board?3:1):board?levels.length:1
  const units=[...groups.values()].filter(ids=>ids.length===width)
  const available=units.length
  const total=rounds*size*width
  if(![rounds,size].every(n=>Number.isInteger(n)&&n>=1&&n<=100))
    return {error:'Введите целые числа от 1 до 100.'}
  if(!width)return {error:'Выберите хотя бы одну цену.'}
  if(total>100)return {error:'Получается '+total+' вопросов. Максимум за игру — 100.'}
  if(rounds*size>available)return {error:(whole?'Нужно туров — ':board?'Нужно тем — ':'Нужно заданий — ')+rounds*size+', доступно — '+available+'. Измените количество или фильтры.'}
  const plan=[]
  for(let r=0;r<rounds;r++){
    const stage=[]
    for(let i=0;i<size;i++){
      const index=Math.floor(random()*units.length)
      stage.push(...units[index])
      units[index]=units.at(-1)
      units.pop()
    }
    plan.push(stage)
  }
  return {plan,total,available}
}

const sizes={board:6,minute:8,word:10,music:8}
const unitNames={board:'Тем в туре',minute:'Вопросов в туре',word:'Слов в туре',music:'Мелодий в туре'}
const quantity=(n,forms)=>n+' '+forms[({one:0,few:1,many:2})[new Intl.PluralRules('ru').select(n)]]
export function generator({kind,pool,modal,pop,esc,icon,again,onStart,onEdit}){
  const board=kind==='board'
  const number=(id,label,value)=>`<label>${label}<input type="number" inputmode="numeric" id="${id}" min="1" max="100" step="1" value="${value}" required></label>`
  pop('Случайная игра',`<div class="draw">
    <div class="row between"><h3>${games[kind].title}</h3><span class="tag">Без повторов</span></div>
    <label class="row draw-mode"><input id="draw-whole" type="checkbox">Брать готовые туры целиком</label>
    <div class="draw-grid">
      ${number('draw-rounds','Туров',1)}
      ${number('draw-size',unitNames[kind],sizes[kind])}
      <div id="draw-standard" class="hint" hidden>Только стандартные туры по ${sizes[kind]*(board?3:1)} заданий, без разминок.</div>
    </div>
    ${board?`<fieldset class="draw-prices"><legend>Цены вопросов в каждой теме</legend>
      ${[1,2,3].map(n=>`<label class="row"><input type="checkbox" value="${n}" checked>${n*100}</label>`).join('')}</fieldset>`:
      `<label class="draw-difficulty">Сложность<select id="draw-level"><option value="">Любая</option><option value="1">Лёгкая</option><option value="2">Средняя</option><option value="3">Сложная</option></select></label>`}
    <label class="draw-origin">Откуда брать задания<select id="draw-source"><option value="">Весь банк</option>${tourOptions(kind)}</select></label>
    <div class="draw-preview">
      <div class="row between"><strong id="draw-total" aria-live="polite"></strong>
        <button class="btn small yellow" type="button" id="shuffle">${icon('dice',18)} Перемешать</button></div>
      <div class="problem" role="alert"></div>
      <div id="draw-list" tabindex="0" aria-label="Состав игры"></div>
    </div>
    <div class="hint" id="draw-hint"></div>
    <div class="draw-cta">
      <button id="draw-start" type="button" class="btn primary">${icon('play',16)} ${again?'Играть с этими командами':'Создать комнату'}</button>
      ${again?'':'<button id="draw-edit" class="btn" type="button">Открыть в редакторе</button>'}
    </div>
  </div>`,true)
  modal.scrollTop=0
  const $=s=>modal.querySelector(s)
  let plan
  function redraw(){
    const whole=$('#draw-whole').checked
    $('#draw-size').parentElement.hidden=whole
    $('#draw-standard').hidden=!whole
    $('.draw-prices,.draw-difficulty').hidden=whole
    $('.draw-origin').hidden=whole
    const rounds=Number($('#draw-rounds').value),size=Number($('#draw-size').value)
    const levels=board?[...modal.querySelectorAll('.draw-prices input:checked')].map(e=>Number(e.value)):
      $('#draw-level').value?[Number($('#draw-level').value)]:[1,2,3]
    const {plan:next,total,error}=drawPlan(pool,{kind,rounds,size,levels,whole,source:$('#draw-source').value})
    plan=next
    $('.draw .problem').textContent=error||''
    for(const button of modal.querySelectorAll('.draw button'))button.disabled=!plan
    $('#draw-total').textContent=error?'Проверьте настройки':
      quantity(rounds,['тур','тура','туров'])+' · '+quantity(total,kind==='word'?['слово','слова','слов']:kind==='music'?['мелодия','мелодии','мелодий']:['вопрос','вопроса','вопросов'])
    $('#draw-hint').textContent=plan&&rounds>1?'Счёт общий для всех туров. Коины начисляются один раз по итогам игры.':''
    const list=$('#draw-list')
    list.innerHTML=(plan||[]).map((ids,index)=>{
      if(whole){
        const name=tours[kind][pool[ids[0]].round].split(' · ').at(-1)
        return `<div class="draw-stage"><b>Тур ${index+1}</b><span>${esc(name)}</span></div>`
      }
      const labels=new Map()
      for(const id of ids){
        const key=board?bankRowKey(pool[id]):pool[id].topic
        if(!labels.has(key))labels.set(key,{name:pool[id].topic,n:0})
        labels.get(key).n++
      }
      return `<div class="draw-stage"><b>Тур ${index+1}</b><div>${[...labels.values()].map(({name,n})=>`<span>${esc(name)}${kind==='word'&&n>1?' × '+n:''}</span>`).join('')}</div></div>`
    }).join('')
    list.scrollTop=0
  }
  $('.draw').oninput=redraw
  $('#shuffle').onclick=redraw
  $('#draw-start').onclick=()=>onStart(plan)
  if(!again)$('#draw-edit').onclick=()=>onEdit(plan)
  redraw()
}
