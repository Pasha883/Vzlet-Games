const reel=`<svg width="22" height="22" viewBox="0 0 22 22" fill="currentColor" fill-rule="evenodd" aria-hidden="true">
  <path d="M1 2h20v18H1zM3 4v2h2V4zm4 0v2h2V4zm4 0v2h2V4zm4 0v2h2V4zM3 16v2h2v-2zm4 0v2h2v-2zm4 0v2h2v-2zm4 0v2h2v-2zM4 8v6h6V8zm8 0v6h6V8z"/></svg>`
const normalize=s=>s.toLowerCase().replaceAll('ё','е').replace(/[^а-яa-z0-9]/g,'')
const poster=key=>'/api/cinema-posters/'+encodeURIComponent(key)

export function cinemaUI({modal,pop,request,esc,icon,message}){
  const button=label=>`<button type="button" class="btn cin-open" data-cinema>${reel} ${label}</button>`
  const byline=f=>`<span class="cin-meta">${f.year} · ${esc(f.director)}</span>`
  const image=(f,key)=>`<img class="cin-art" src="${esc(f.poster||poster(key))}" alt="Афиша «${esc(f.title)}»">`
  const questions=f=>`<details class="cin-questions"><summary>Вопросы для обсуждения · ${f.questions.length}</summary>
    <ol>${f.questions.map(q=>`<li>${esc(q)}</li>`).join('')}</ol></details>`
  async function find(key){
    const movie=(await request('cinema')).find(f=>f.posters.includes(key))
    if(!movie)throw Error('Фильм не найден в кинотеке.')
    return movie
  }
  async function open(select){
    const route=location.href
    let films
    try{films=await request('cinema')}catch(e){message(e.message);return}
    if(location.href!==route||modal.open)return
    let query='',type=0,scroll=0
    function catalog(backTo){
      pop('Кинотека',`<div class="cin-tools">
        <label>${icon('search')}<input type="search" aria-label="Поиск по кинотеке" placeholder="Название, режиссёр или год" value="${esc(query)}"></label>
        <div>${['Все','Фильмы','Мультфильмы'].map((name,i)=>`<button type="button" data-type="${i}" aria-pressed="${i===type}">${name}</button>`).join('')}</div>
        </div><div class="cin-grid"></div>`,true)
      modal.classList.add('cin-modal')
      const grid=modal.querySelector('.cin-grid'),input=modal.querySelector('input')
      function list(){
        const q=normalize(query)
        const found=films.filter(f=>(!type||f.animated===(type===2))&&normalize(f.title+' '+f.director+' '+f.year).includes(q))
        grid.innerHTML=found.map(f=>`<button type="button" class="cin-tile" data-film="${f.posters[0]}">
           <img loading="lazy" src="${poster(f.posters[0])}" alt="">
           <span>${f.year}</span><b>${esc(f.title)}</b></button>`).join('')||'<p role="status">Таких фильмов нет. Попробуйте другое название.</p>'
        modal.scrollTop=0
      }
      input.oninput=()=>{query=input.value;list()}
      const filters=modal.querySelectorAll('[data-type]')
      for(const b of filters)b.onclick=()=>{
        type=+b.dataset.type
        for(const item of filters)item.setAttribute('aria-pressed',String(item===b))
        list()
      }
      grid.onclick=e=>{
        const tile=e.target.closest('[data-film]')
        if(!tile)return
        scroll=modal.scrollTop
        detail(films.find(f=>f.posters[0]===tile.dataset.film))
      }
      list()
      if(backTo){
        modal.scrollTop=scroll
        grid.querySelector('[data-film="'+backTo+'"]')?.focus({preventScroll:true})
      }
    }
    function detail(f){
      let key=f.posters[0]
      pop('Кинотека',`<div class="row between cin-actions">
          <button type="button" class="out-back">${icon('arrow',17)} К списку</button>
          <button type="button" class="btn yellow" data-choose>${select?'Выбрать фильм':'Создать показ'} ${icon('arrow')}</button>
        </div>
        <article class="cin-detail"><div>${image(f,key)}
          ${f.posters.length>1?`<button type="button" class="btn small" data-alternate>${icon('refresh',15)} Другая афиша</button>`:''}</div>
          <div class="cin-intro"><h3>${esc(f.title)}</h3>${byline(f)}</div>
          <div class="cin-synopsis"><p class="out-description">${esc(f.description)}</p>${questions(f)}</div></article>`,true)
      modal.classList.add('cin-modal')
      modal.scrollTop=0
      const alt=modal.querySelector('[data-alternate]')
      if(alt)alt.onclick=()=>{
        key=f.posters[(f.posters.indexOf(key)+1)%f.posters.length]
        modal.querySelector('.cin-art').src=poster(key)
      }
      modal.querySelector('.out-back').onclick=()=>catalog(f.posters[0])
      modal.querySelector('[data-choose]').onclick=()=>{
        modal.close()
        if(select)select(f,key)
        else location.hash='outings/new/'+key
      }
    }
    catalog()
  }

  async function discuss(key){
    const route=location.href
    let f
    try{f=await find(key)}catch(e){message(e.message);return}
    if(location.href!==route||modal.open)return
    let index=0
    pop('Обсуждение',`<div class="cin-talk">
      <div class="cin-id">${image(f,key)}<div><h3>${esc(f.title)}</h3>${byline(f)}</div></div>
      <div class="cin-prompt" aria-live="polite"></div>
      <div class="cin-move"><button class="btn" data-prev>${icon('arrow',16)} Назад</button>
        <button class="btn primary" data-next>Дальше ${icon('arrow',16)}</button></div>
      <details class="cin-questions"><summary>Все вопросы · ${f.questions.length}</summary>
        ${f.questions.map((q,i)=>`<button type="button" data-q="${i}"><b>${i+1}</b>${esc(q)}</button>`).join('')}</details></div>`,true)
    modal.classList.add('cin-discuss')
    const prev=modal.querySelector('[data-prev]'),next=modal.querySelector('[data-next]')
    const list=modal.querySelector('details')
    function show(i){
      index=i
      modal.querySelector('.cin-prompt').innerHTML=`<small>Вопрос ${i+1} из ${f.questions.length}</small><p>${esc(f.questions[i])}</p>`
      prev.disabled=i===0
      next.innerHTML=i===f.questions.length-1?'Завершить '+icon('check'):'Дальше '+icon('arrow',16)
      list.open=false
      modal.scrollTop=0
    }
    prev.onclick=()=>show(index-1)
    next.onclick=()=>index===f.questions.length-1?modal.close():show(index+1)
    for(const q of list.querySelectorAll('[data-q]'))q.onclick=()=>show(+q.dataset.q)
    show(0)
  }
  return {button,open,find,discuss,image,byline,questions}
}
