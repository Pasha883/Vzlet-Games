import {check} from './validate.mjs'

export const maxTeams=30
export const defaults = {places:[5,4,3],participation:1,stack:true}
export function rewards(input=defaults){
  check(Array.isArray(input?.places)&&input.places.length<=maxTeams,'Выберите от 0 до 30 призовых мест.')
  for(const n of [...input.places,input.participation]){
    check(Number.isInteger(n)&&n>=0&&n<=10000,'Награда должна быть целым числом от 0 до 10 000.')
  }
  check(typeof input.stack==='boolean','Выберите правило для призёров.')
  return {places:[...input.places],participation:input.participation,stack:input.stack}
}
export const alias=name=>name.normalize('NFC').trim().replace(/\s+/gu,' ').toLowerCase()
export function members(input=[],others=[]){
  check(Array.isArray(input)&&input.length<=30,'В одной команде можно указать до 30 имён.')
  const names=new Set(others.flatMap(t=>(t.members||[]).map(alias)))
  return input.map(value=>{
    check(typeof value==='string','Укажите имя участника.')
    const name=value.normalize('NFC').trim().replace(/\s+/gu,' ')
    check(name.length>0&&name.length<=56,'Длина имени от 1 до 56 знаков.')
    const key=alias(name)
    check(!names.has(key),'В списке уже есть такое имя. Для тёзок добавьте инициал или номер группы.')
    names.add(key)
    return name
  })
}

// Assign equal ranks for a tie, skipping the occupied positions after it.
export function awards(teams,settings,played){
  const {places,participation,stack}=settings
  return teams.map(t=>{
    if(t.left)return {...t,place:null,bonus:0,base:0,coins:0}
    const place=1+teams.filter(other=>!other.left&&other.score>t.score).length
    const bonus=played?(places[place-1]??0):0
    const base=played&&(stack||place>places.length)?participation:0
    return {...t,place,bonus,base,coins:base+bonus}
  })
}
export function attendees(report){
  return report.teams.flatMap(t=>(t.members||[]).map(name=>({
    name,team:t.name,place:t.place,score:t.score,participation:t.base,prize:t.bonus,coins:t.coins
  })))
}
