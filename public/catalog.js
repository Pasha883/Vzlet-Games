import {paint} from './art.js'
import {linkIcon} from './link-icon.js'
import {pixel} from './workspace.js'
import {file,fileEditor,fileFields,fileSize,formatLabel,fileCount} from './attachments.js'

import {memoTopic,topics} from './reference.js'
const types={book:'Книга',film:'Фильм',memo:'Памятка'}
const names={book:'книгу',film:'фильм',memo:'памятку'}
const normalize=s=>s.toLowerCase().replaceAll('ё','е').trim()

export async function catalogPage({pane,modal,pop,request,esc,icon,message,me,arg,topic,initial,onRefresh}){
  let entries=[],category
  const $=s=>pane.querySelector(s)
  const get=id=>entries.find(q=>q.id===Number(id))
  const button=(cmd,label,id='',cls='')=>`<button type="button" class="btn ${cls}" data-portal="${cmd}" data-value="${id}">${label}</button>`
  const add=kind=>button('add',icon('plus',15)+'Добавить '+names[kind],kind,kind==='memo'?'small':'yellow')
  function catalog(){
    if(topic){
      const files=entries.filter(q=>q.kind==='memo'&&memoTopic(entries,q)===topic)
      pane.innerHTML=`${files.length?`<div class="cp-files">${files.map(q=>`<div>
        <button data-portal="read" data-value="${q.id}">
          ${q.cover?`<img src="${file(q.cover)}" alt="">`:q.url&&!q.files.length?linkIcon(q.url):pixel('materials',24)}
          <span><strong>${esc(q.title)}</strong>${q.files.length?`<small>${fileCount(q.files.length)}</small>`:''}</span>
        </button>${me.admin?button('edit','Изменить',q.id,'small'):''}</div>`).join('')}</div>`:''}
        ${me.admin?add('memo'):''}`
      return
    }
    const tab=(label,kind)=>`<a href="/#materials/${kind}" class="${category===kind?'active':''}">${label}</a>`
    pane.innerHTML=`<div class="p-title"><h1>Книги и фильмы</h1>
      ${me.admin?`<div class="row">${add('book')+add('film')}</div>`:''}</div>
      <div class="p-tools"><div class="cab-tabs">${tab('Все','all')+tab('Книги','book')+tab('Фильмы','film')}</div>
        <input type="search" id="search-items" aria-label="Поиск" placeholder="Поиск по материалам"></div>
      <div id="catalog"></div>`
    $('#search-items').oninput=items
    items()
  }
  function items(){
    const term=normalize($('#search-items').value)
    const cards=entries.filter(q=>['book','film'].includes(q.kind)&&(category==='all'||category===q.kind)&&normalize(q.title+' '+q.description).includes(term))
    const editButton=q=>me.admin?button('edit','Изменить',q.id,'small'):''
    $('#catalog').innerHTML=`<div class="p-shelf">${cards.map(q=>`<article class="window p-card">
      <button data-portal="read" data-value="${q.id}" class="p-open">
      ${q.cover?`<div class="p-cover"><img loading="lazy" src="${file(q.cover)}" alt=""></div>`:`<div class="p-cover"><canvas width="112" height="60" data-art="${q.kind==='book'?'word':'music'}"></canvas></div>`}
      <div><small>${types[q.kind]}${q.files.length>1?' · '+fileCount(q.files.length):q.mime?' · '+formatLabel(q.mime):''}</small>
      <h3>${esc(q.title)}</h3><p>${esc(q.description)}</p></div></button>
      <div class="row">${button('read','Открыть '+icon('arrow',14),q.id,'small primary')}${editButton(q)}</div></article>`).join('')}</div>
      ${cards.length?'':`<div class="p-empty window">${pixel('materials',40)}<h3>${term?'Ничего не найдено':'Здесь пока нет материалов'}</h3></div>`}`
    paint($('#catalog'))
  }
  function read(q){
    const multiple=q.files.length>1
    const download=f=>{
      const type=f.mime.split('/')[0],src=file(f.id)
      const media=type==='video'?`<video controls playsinline preload="none" ${q.cover&&!multiple?'poster="'+file(q.cover)+'"':''} src="${src}"></video>`:
        type==='image'?`<a href="${src}" target="_blank" rel="noopener" title="Открыть в полном размере"><img loading="lazy" src="${src}" alt="${esc(f.name)}"></a>`:
        type==='audio'?`<audio controls preload="none" src="${src}"></audio>`:''
      return `<section class="p-attachment">${media}
        <div class="p-download"><div><b>${esc(f.name)}</b><small>${fileSize(f.bytes)}</small></div>
        <a href="${src}" class="btn ${multiple?'small':'yellow'}" download="${esc(f.name)}">${icon('download')} Скачать ${formatLabel(f.mime)}</a></div></section>`
    }
    const showCover=q.cover&&!/^(image|video)\//.test(q.mime)
    pop(types[q.kind],`<article class="p-reading"><h2>${esc(q.title)}</h2>
      ${multiple?`<a class="btn yellow p-zip" download href="/api/library/${q.id}/archive">${icon('download')} Скачать всё в ZIP · ${fileCount(q.files.length)}</a>`:''}
      ${showCover?`<img src="${file(q.cover)}" alt="">`:''}
      ${q.description?`<p>${esc(q.description)}</p>`:''}
      ${q.url?`<div class="row"><a class="btn primary" href="${esc(q.url)}" rel="noopener noreferrer" target="_blank">${linkIcon(q.url)} Открыть ссылку ↗</a></div>`:''}
      ${q.files.map(download).join('')}
      </article>`,true)
    const players=modal.querySelectorAll('video,audio')
    if(players.length)modal.addEventListener('close',()=>players.forEach(el=>el.pause()),{once:true})
  }
  function editor(kind,q){
    const canMove=kind==='memo'
    pop((q?'Изменить ':'Добавить ')+names[kind],`<form class="stack p-editor" data-portal-form="save">
      <div class="${kind==='memo'?'p-editor-pair':'stack'}"><label>Название<input name="title" value="${esc(q?.title)}" required maxlength="140" autofocus></label>
      ${canMove?`<label>Раздел<select name="topic">${Object.entries(topics).map(([k,n])=>`<option value="${k}" ${k===topic?'selected':''}>${n}</option>`).join('')}</select></label>`:''}
      </div>
      <label>${canMove?'Текст памятки':'Описание'}<textarea rows="3" name="description" maxlength="30000">${esc(q?.description)}</textarea></label>
      <label>Ссылка на ${canMove?'видео или документ':kind==='book'?'книгу':'фильм'}<input name="url" type="url" value="${esc(q?.url)}" maxlength="2048" placeholder="https://"></label>
      ${fileFields(kind)}
      <div class="problem" role="alert"></div><div class="row"><button type="submit" class="btn primary">Сохранить</button>
      ${q?`<button type="button" class="p-delete">Удалить ${names[kind]}</button>`:''}</div></form>`,true)
    const form=modal.querySelector('form')
    const controller=new AbortController()
    modal.addEventListener('close',()=>controller.abort(),{once:true})
    const saveFiles=fileEditor(form,q,esc,icon,controller.signal)
    const operation=async task=>{
      const submit=form.querySelector('button[type=submit]')
      if(submit.disabled)return
      form.querySelector('.problem').textContent=''
      form.inert=submit.disabled=true
      try{
        await task(submit)
        if(!pane.isConnected)return
        if(form.isConnected&&modal.open)modal.close()
        if(kind==='book'||kind==='film'){
          if(category!=='all'&&category!==kind){location.hash='materials/'+kind;return}
        }
        await open()
      }catch(e){
        if(!modal.open||!form.isConnected)return
        submit.textContent='Сохранить'
        form.inert=submit.disabled=false
        form.querySelector('.problem').textContent=e.message
      }
    }
    const ids=q?{id:q.id,version:q.version}:{}
    if(q)form.querySelector('.p-delete').onclick=()=>{
      if(confirm('Удалить «'+q.title+'»?'))operation(()=>request('library',{...ids,action:'delete'}))
    }
    form.onsubmit=e=>{
      e.preventDefault()
      const fields=new FormData(form)
      operation(async submit=>{
        const item={...ids,kind,topic:fields.get('topic'),parent:q?.parent||null,title:fields.get('title'),description:fields.get('description')||'',url:fields.get('url')||''}
        await saveFiles(item,submit)
        submit.textContent='Сохранение…'
        await request('library',item)
      })
    }
  }

  async function open(){
    entries=initial||await request('library')
    if(!initial)onRefresh?.(entries)
    initial=null
    if(!pane.isConnected)return
    category=['book','film'].includes(arg)?arg:'all'
    catalog()
  }
  pane.onclick=e=>{
    const el=e.target.closest('[data-portal]')
    if(!el)return
    const id=el.dataset.value
    try{
      switch(el.dataset.portal){
        case 'read':read(get(id));break
        case 'add':editor(id);break
        case 'edit':editor(get(id).kind,get(id));break
      }
    }catch(error){message(error.message)}
  }
  await open()
}

