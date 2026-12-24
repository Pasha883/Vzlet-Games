import {campus} from './campus.js'
import {games} from './games.js'
import {paint} from './art.js'
import {artTag,paintOutings} from './outing-art.js'

const patterns={
  people:'M3 2h5v5H3zM2 8h7v2h2v4H0v-4h2zM10 3h4v4h-4zM11 8h4v2h1v4h-3v-4h-2Z',
  history:'M1 13h14v2H1zM2 8h3v4H2zM7 5h3v7H7zm5-4h3v11h-3Z',
  invites:'M1 3h10v2H3v2h8v2H7v2H3v2h5v2H1zM12 8h2v2h2v2h-2v2h-2v-2h-2v-2h2Z',
  exit:'M1 1h8v2H3v10h6v2H1zM6 7h6V5h2v2h2v2h-2v2h-2V9H6Z',
  activities:'M2 3h2V1h2v2h4V1h2v2h2v12H2Z M4 7v6h8V7Z M5 8h2v2H5ZM9 8h2v2H9Z',
  desk:'M1 7h2V5h2V3h2V1h2v2h2v2h2v2h2v2h-2v6H9v-5H7v5H3V9H1Z',
  game:'M3 4h10v2h2v7h-3v-2H4v2H1V6h2Z M3 7v1h1v1h1V8h1V7H5V6H4v1ZM10 8v1h1V8ZM12 6v1h1V6Z',
  eye:'M1 7h2V5h2V3h6v2h2v2h2v2h-2v2h-2v2H5v-2H3V9H1ZM4 7v2h2v2h4V9h2V7h-2V5H6v2ZM7 6h2v4H7Z',
}
export const pixel=(n,w=20)=>`<svg width="${w}" height="${w}" viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="${patterns[n]}"/></svg>`
const day=t=>new Date(t).toLocaleDateString('ru-RU',{day:'numeric',month:'short',year:'numeric',timeZone:'Europe/Moscow'})
const time=t=>new Date(t).toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit',timeZone:'Europe/Moscow'})
const sky='<canvas class="campus" width="160" height="160" aria-hidden="true"></canvas>'


const sections={
  cabinet:['desk','Обзор'],
  games:['game','Игры'],
  outings:['activities','Клубы'],
  history:['history','Статистика'],
  people:['people','Участники'],
  invites:['invites','Приглашения']
}
export function brandFor(page){
  const clubs=['outings','attend'].includes(page)
  const label=clubs?'Клубы':'Игры'
  const accent=clubs?'brand-clubs':'brand-games'
  return {title:'Взлёт '+label,
    logo:`<img src="/vzlet-pixel.svg" alt="" width="50" height="50">Взлёт <span class="${accent}">${label}</span>`}
}
const activityDate=t=>new Date(t).toLocaleDateString('ru-RU',{timeZone:'Europe/Moscow'})+' · '+time(t)+' мск'
export function workspace({app,modal,pop,esc,icon,coin,tile}){
  let me,page
  const navLink=(key,label)=>{
    const [image,title]=sections[key]
    return `<a href="/#${key==='history'&&me.admin?'activities':key}" ${key===page?'aria-current="page"':''}>${pixel(image,21)}<span>${label||title}</span></a>`
  }
  const primary=mobile=>navLink('cabinet')+navLink('games')+navLink('outings')+
    navLink('history',mobile?'Отчёты':'Статистика')+navLink('people')
  const sidebar=()=>`<div class="hub-menu" aria-label="Кабинет" role="navigation">
    ${primary(false)}${me.admin?'<hr>'+navLink('invites'):''}</div>`
  const profile=()=>`<div class="hub-person"><span>${esc(me.name[0].toUpperCase())}</span><div><b>${esc(me.name)}</b><small>${me.admin?'Администратор':'Куратор'}</small></div></div>`
  function mount(user,key,focus=false){
    me=user
    page=key==='activities'?'history':Object.hasOwn(sections,key)?key:'cabinet'
    document.body.classList.add('workspace')
    document.body.classList.toggle('hub-focus',focus)
    const brand=brandFor(page)
    document.title=sections[page][1]+' · '+brand.title
    document.querySelector('#head').innerHTML=`<div class="hub-head">
      <a class="brand" href="/#cabinet">${brand.logo}</a>
      <div class="hub-actions">
        <a href="/#play">${pixel('game',20)} Войти в игру</a>
        <a href="/#results">${icon('trophy',19)} Результаты</a>
        <button data-action="help" aria-label="Как играть">${icon('help',17)}</button>
      </div>
      <button class="hub-profile" aria-label="Открыть меню профиля" data-menu>${profile()}<span>⌄</span></button>
    </div>`
    document.querySelector('[data-menu]').onclick=menu
    if(focus)return
    app.innerHTML=`<aside class="hub-side window">${sidebar()}</aside>
      <div id="pane" class="stack"></div>
      <div role="navigation" aria-label="Быстрый доступ" class="hub-dock">
        ${primary(true)}
      </div>`
    return app.querySelector('#pane')
  }
  function menu(){
    pop('Кабинет',`<div class="hub-pop">${profile()}${sidebar()}
      <hr><a href="/#play">${pixel('game')} Войти в игру</a><a href="/#results">${icon('trophy')} Результаты игроков</a>
      <button data-action="help">${icon('help')} Как играть</button><button data-cmd="logout">${pixel('exit')} Выйти из кабинета</button></div>`)
    modal.querySelector('.hub-pop').onclick=e=>{if(e.target.closest('a,button'))modal.close()}
  }
  function dashboard(pane,stats,people,discuss,clubs,appointments){
    const live=[...stats.live.map(g=>({...g,date:g.created})),...clubs.filter(e=>e.open)].sort((a,b)=>b.date-a.date)
    // The local timer removes expired clubs before the next server response updates their open flag.
    const activeClubs=new Set(live.filter(e=>e.outing).map(e=>e.outing))
    const recent=[...stats.history,...stats.outings.filter(e=>!activeClubs.has(e.outing))].sort((a,b)=>b.date-a.date).slice(0,4)
    function lines(rows,resume=false){
      return rows.map(e=>{
        const isOut=!!e.outing
        const url=isOut?'/#outings/'+e.outing:'/?host='+e.code+(resume?'':'&report='+e.gameNo)
        const summary=isOut?'Очное мероприятие':(e.title===games[e.kind].title?'Комната':games[e.kind].title)+' · № '+e.code
        return `<a class="hub-line" href="${url}"><div class="hub-thumb ${e.kind||''}">${isOut?artTag(e.theme,e.cover,e.film):tile(e.kind)}</div>
          <div class="hub-line-text"><small>${summary}</small><b>${esc(e.title)}</b>
          <p>${activityDate(e.date)}</p></div>
          <span class="hub-line-data">${resume?`<span class="hub-live">${isOut?'Показать QR':e.phase==='lobby'?'В лобби':'На пульт'}</span>`:
          `<span>${icon('people',17)} ${e.people.length}</span><span>${coin} ${e.coins}</span>`}</span>
          ${icon('arrow',18)}</a>`
      }).join('')
    }
    const metric=(hash,img,name,value)=>`<a href="/#${hash}">${img}<span>${name}</span><strong>${value}</strong></a>`
    const first=me.name.split(/\s/)[0]
    const assigned=appointments.filter(e=>!e.ownId).sort((a,b)=>a.starts-b.starts)
    const appointment=e=>`<article class="hub-appointment">
        <time datetime="${new Date(e.starts).toISOString()}">${activityDate(e.starts)}</time>
        <div><b>${esc(e.title)}</b>${e.location?`<span>${esc(e.location)}</span>`:''}
          <small>${e.duration} мин · Организатор — ${esc(e.organizer)}</small>
          ${e.description?`<details><summary>Описание</summary><p>${esc(e.description)}</p></details>`:''}
          ${e.film?`<button class="btn small yellow" data-discuss="${esc(e.film)}">Вопросы для обсуждения</button>`:''}
        </div></article>`
    const more=(rows,label)=>rows.length?`<details class="hub-archive"><summary>${label} · ${rows.length}</summary>${rows.map(appointment).join('')}</details>`:''
    const person=first.length>12?'Мой кабинет':'Привет, '+esc(first)+'!'
    pane.innerHTML=`<section class="window p-banner">${sky}<div>
        <div class="hub-today">${icon('calendar',18)} ${day(Date.now())}</div>
        <h1>${person}</h1>
        <div class="row"><a class="btn yellow" href="/#games">${pixel('game',22)} Провести игру</a>
        <a class="btn" href="/#outings/new">${icon('plus',17)} Создать мероприятие</a></div>
      </div></section>
      ${live.length?`<section class="hub-block window">
        <div class="hub-caption"><h2>Продолжить</h2><i>${live.length}</i></div>
        ${lines(live.slice(0,3),true)}
        ${live.length>3?`<details class="hub-archive"><summary>Ещё · ${live.length-3}</summary>${lines(live.slice(3),true)}</details>`:''}
      </section>`:''}
      ${assigned.length?`<section class="hub-block window">
        <div class="hub-caption"><h2>Мои назначения</h2></div>
        ${assigned.slice(0,3).map(appointment).join('')}${more(assigned.slice(3),'Ещё мероприятия')}
      </section>`:''}
      ${me.admin?`<div class="hub-caption hub-admin"><h2>Мои события</h2><a href="/#activities">Статистика центра ${icon('arrow',16)}</a></div>`:''}
      <div class="cab-counters">
        ${metric('history',icon('trophy',23),'Сыграно игр',stats.history.length)}
        ${metric('outings',pixel('activities',23),'Мероприятий',stats.outings.length)}
        ${metric('people',pixel('people',23),'Участников',people.length)}
      </div>
      ${recent.length?`<section class="window hub-block">
        <div class="hub-caption"><h2>Недавние</h2><a href="/#history">Мои отчёты ${icon('arrow',16)}</a></div>
        ${lines(recent)}
      </section>`:''}`
    for(const button of pane.querySelectorAll('[data-discuss]'))button.onclick=()=>discuss(button.dataset.discuss)
    campus(pane.querySelector('.campus'))
    paint(pane);paintOutings(pane)
  }
  return {mount,dashboard}
}

