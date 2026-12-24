import {randomInt} from 'node:crypto'
import {classic,effects} from './public/games.js'
import {bank} from './questions.mjs'
import {check,text} from './validate.mjs'

export function boardRules(settings=classic){
  const {cats,modifiers,finale,card}=settings||{}
  check(Number.isInteger(cats)&&cats>=0&&cats<=3,'Укажите от 0 до 3 котов на тур.')
  check(Number.isInteger(modifiers)&&modifiers>=0&&modifiers<=8,'Укажите от 0 до 8 модификаторов на тур.')
  check(typeof finale==='boolean','Проверьте настройки суперфинала.')
  const rules={cats,modifiers,finale}
  if(finale&&card!=null)rules.card={topic:text(card.topic,64,'темы финала'),q:text(card.q,600,'вопроса финала'),a:text(card.a,500,'ответа финала')}
  return rules
}

function shuffled(list){
  for(let i=list.length-1;i>0;i--){
    const j=randomInt(i+1)
    ;[list[i],list[j]]=[list[j],list[i]]
  }
  return list
}

// Draw once, at start. Keeping each effect on its card makes cancel, redo and reload stable.
export function prepareBoard(room){
  const {cats,modifiers,finale,card}=room.rules||classic
  const stages=new Map()
  for(const q of room.questions){
    if(q.chance)continue
    const n=q.stage||1
    if(!stages.has(n))stages.set(n,[])
    stages.get(n).push(q)
  }
  for(const cards of stages.values()){
    if(!cats&&!modifiers)break
    shuffled(cards)
    if(room.teams.length>1){
      for(let i=0;i<cats&&cards.length;i++)cards.pop().effect='cat'
    }
    const choose=bonus=>shuffled(Object.keys(effects).filter(k=>k!=='cat'&&!!effects[k].bonus===bonus))
    const pools=[choose(true),choose(false)]
    const start=randomInt(2)
    for(let i=0;i<modifiers&&cards.length;i++){
      const pool=pools[(start+i)%2]
      cards.pop().effect=pool[Math.floor(i/2)%pool.length]
    }
  }
  if(finale){
    const stage=room.questions.at(-1).stage||1
    let question=card
    if(!question){
      const used=new Set(room.questions.map(q=>q.q))
      const candidates=bank.minute.filter(q=>q.level===3&&!used.has(q.q))
      const pool=candidates.length?candidates:bank.minute.filter(q=>!used.has(q.q))
      question=pool[randomInt(pool.length)]
    }
    const {q,a,topic}=question
    room.questions.push({q,a,topic,stage,points:0,final:true})
  }
}

export function terms(card,seconds){
  const {effect,points}=card
  const price=effect==='double'?points*2:effect==='half'?Math.ceil(points/2):points
  return {
    points:price,
    penalty:effect==='shield'?0:price*(effect==='risk'?2:1),
    seconds:effect==='rush'?Math.ceil(seconds/2):effect==='extra'?seconds+10:seconds
  }
}
