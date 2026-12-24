import {formats,images,extensions,extension,fileType,limits,maxFiles} from './file-types.js'

export const file=id=>'/api/files/'+id
export const formatLabel=mime=>extension(mime)?.toUpperCase()||'Файл'
export function fileSize(bytes){
  if(!bytes)return ''
  if(bytes<1024)return bytes+' Б'
  const mb=bytes>=1024**2
  return (bytes/(mb?1024**2:1024)).toLocaleString('ru-RU',{maximumFractionDigits:1})+(mb?' МБ':' КБ')
}
export function fileCount(count){
  return count+' '+(count===1?'файл':count<5&&count>1?'файла':'файлов')
}

const art={
  cover:`<path fill="#fffefa" d="M2 4H22V20H2Z"/><path fill="#7646ea" d="M4 6H20V18H4Z"/>
    <path fill="#ffdf49" d="M6 8H10V12H6Z"/><path fill="#84ffdc" d="M4 16H6V14H8V12H10V14H12V12H14V10H16V12H18V14H20V18H4Z"/>
    <path fill="currentColor" d="M2 2H22V4H2ZM0 4H2V20H0ZM22 4H24V20H22ZM2 20H22V22H2Z"/>`,
  attachment:`<path fill="currentColor" d="M4 1H16V3H18V5H20V7H22V23H2V1Z"/>
    <path fill="#fffefa" d="M4 3H14V9H20V21H4Z"/><path fill="#ffbf41" d="M16 5H18V7H16Z"/>
    <path fill="#6040d5" d="M7 11H17V13H7ZM7 15H15V17H7Z"/>`,
  upload:'<path fill="currentColor" d="M10 1H14V4H17V7H20V10H16V8H14V17H10V8H8V10H4V7H7V4H10ZM2 15H5V20H19V15H22V23H2Z"/>'
}
const sprite=(name,w)=>`<svg width="${w}" height="${w}" viewBox="0 0 24 24" aria-hidden="true">${art[name]}</svg>`

export function fileFields(kind){
  const slot=(field,title)=>`<div class="p-file" data-slot="${field}" role="group" aria-label="${title}">
    <div class="p-file-title">${sprite(field,22)}${title}</div>
    <input type="file" name="${field}" ${field==='attachment'?'multiple':''} aria-label="${title}" hidden accept="${extensions(field).map(ext=>'.'+ext).join(',')}">
    <div class="p-file-body" aria-live="polite"></div></div>`
  return `<div class="p-files">${slot('cover','Обложка')+slot('attachment',kind==='memo'?'Содержание памятки':'Файл материала')}</div>
    <div class="p-file-list" aria-live="polite"></div>
    <details class="p-formats"><summary>Поддерживаемые форматы</summary>
      <p>Обложка и изображения — ${images.join(', ').toUpperCase()}.</p>
      <p>Презентации и документы — PPTX, PDF, DOCX, XLSX, ODP, ODT, ODS. Текст в UTF-8 — TXT, MD, CSV.</p>
      <p>Видео — MP4, WebM, MOV. Аудио — MP3, WAV, OGG, M4A.</p>
    </details>`
}

function upload(field,selected,signal,progress){
  return new Promise((resolve,reject)=>{
    const req=new XMLHttpRequest()
    req.open('POST','/api/upload')
    req.responseType='json'
    req.setRequestHeader('Content-Type',formats[fileType(selected.name)])
    req.setRequestHeader('X-File-Name',encodeURIComponent(selected.name))
    req.setRequestHeader('X-File-Field',field)
    req.upload.onprogress=e=>{if(e.lengthComputable)progress(Math.round(100*e.loaded/e.total))}
    req.onload=()=>{
      if(req.status===200&&req.response?.id)return resolve(req.response.id)
      reject(Error(req.status===413?'Файл слишком большой.':req.response?.error||'Не удалось загрузить файл.'))
    }
    req.onerror=()=>reject(Error('Не удалось загрузить файл. Проверьте соединение и повторите.'))
    req.onabort=()=>reject(Error('Загрузка отменена.'))
    const abort=()=>req.abort()
    signal.addEventListener('abort',abort,{once:true})
    req.onloadend=()=>signal.removeEventListener('abort',abort)
    req.send(selected)
  })
}

export function fileEditor(form,entry,esc,icon,signal){
  if(!form.querySelector('.p-files'))return async()=>{}
  const savedCover=entry?.cover?{id:entry.cover,name:entry.coverName||'Обложка.'+extension(entry.coverMime),mime:entry.coverMime,bytes:entry.coverBytes}:null
  const cover={saved:savedCover}
  const items=(entry?.files||[]).map(saved=>({saved}))
  const problem=form.querySelector('.problem')
  const coverSlot=form.querySelector('[data-slot=cover]')
  const contentSlot=form.querySelector('[data-slot=attachment]')
  const list=form.querySelector('.p-file-list')
  const current=row=>row.selected||row.saved
  const active=()=>items.filter(row=>!row.removed)
  function reset(row){
    if(row.selected?.preview)URL.revokeObjectURL(row.selected.preview)
    row.selected=null
    row.removed=false
  }
  signal.addEventListener('abort',()=>{reset(cover);items.forEach(reset)},{once:true})
  const button=(key,title,style='')=>`<button type="button" class="${style}" data-file="${key}">${title}</button>`
  const pick=title=>button('choose',sprite('upload',16)+title,'btn small')
  function info(row){
    const {name,mime,bytes,preview,id}=current(row)
    if(row.removed)return `<div class="p-file-info"><div><b>${esc(name)}</b><small>Удалится при сохранении</small></div></div>`
    return `<div class="p-file-info">
      ${mime.startsWith('image/')?`<img src="${preview||file(id)}" alt="">`:`<span>${formatLabel(mime)}</span>`}
      <div><b title="${esc(name)}">${esc(name)}</b><small>${fileSize(bytes)}${row.selected?' · Выбран':' · Сохранён'}</small></div>
      </div>`
  }
  const clear=row=>button('clear',row.selected&&row.saved?'Отменить замену':icon('close',13)+'Убрать','p-clear')
  const restore=button('restore','Вернуть','p-restore')
  function render(){
    const visible=current(cover)&&!cover.removed
    coverSlot.querySelector('.p-file-body').innerHTML=`${visible?info(cover):`<small>${cover.removed?'Удалится при сохранении':'Изображение до 8 МБ'}</small>`}
      <div class="p-file-actions">${pick(visible?'Заменить':'Выбрать обложку')}${visible?clear(cover):cover.removed?restore:''}</div>`
    const n=active().length
    contentSlot.querySelector('.p-file-body').innerHTML=`<small>${n?fileCount(n)+(n>1?' · Скачаются в ZIP':' · Без архива'):'До '+maxFiles+' файлов по 250 МБ'}</small>
      <div class="p-file-actions">${n<maxFiles?pick(n?'Добавить ещё':'Выбрать файлы'):'Лимит файлов достигнут'}</div>`
    list.innerHTML=items.map((row,i)=>`<div class="p-file-row" data-index="${i}">
      ${info(row)}<div class="p-file-actions">${row.removed?restore:button('replace','Заменить','p-restore')+clear(row)}</div></div>`).join('')
  }
  function warn(message){
    problem.textContent=message
    if(message)problem.scrollIntoView({block:'nearest'})
  }
  function choose(files,target){
    if(!files.length||form.inert)return
    if(target&&files.length!==1)return warn('Для замены выберите один файл.')
    if(!target&&active().length+files.length>maxFiles)return warn('Можно прикрепить до '+maxFiles+' файлов.')
    const field=target===cover?'cover':'attachment'
    for(const f of files){
      const ext=fileType(f.name)
      if(!ext||target===cover&&!images.includes(ext))return warn(target===cover?'Выберите изображение для обложки.':'Формат файла «'+f.name+'» не поддерживается.')
      if(!f.size)return warn('Файл «'+f.name+'» пуст.')
      if(f.size>limits[field]*1024**2)return warn('Максимальный размер файла «'+f.name+'» — '+limits[field]+' МБ.')
    }
    warn('')
    for(const f of files){
      const row=target||{}
      reset(row)
      const ext=fileType(f.name)
      row.selected={name:f.name,mime:formats[ext],bytes:f.size,source:f,preview:images.includes(ext)?URL.createObjectURL(f):null}
      if(!target)items.push(row)
    }
    render()
  }
  for(const slot of [coverSlot,contentSlot]){
    const target=slot===coverSlot?cover:null
    const input=slot.querySelector('input')
    input.onchange=()=>{choose([...input.files],target);input.value=''}
    slot.ondragover=e=>{e.preventDefault();slot.classList.add('dragging')}
    slot.ondragleave=e=>{if(!slot.contains(e.relatedTarget))slot.classList.remove('dragging')}
    slot.ondrop=e=>{
      e.preventDefault()
      slot.classList.remove('dragging')
      choose([...e.dataTransfer.files],target)
    }
  }
  form.addEventListener('click',e=>{
    const button=e.target.closest('[data-file]')
    if(!button)return
    const slot=button.closest('[data-slot]')
    if(button.dataset.file==='choose')return slot.querySelector('input').click()
    const row=slot===coverSlot?cover:items[Number(button.closest('[data-index]').dataset.index)]
    warn('')
    if(button.dataset.file==='replace'){
      const input=document.createElement('input')
      input.type='file'
      input.accept=contentSlot.querySelector('input').accept
      input.onchange=()=>choose([...input.files],row)
      input.click()
      return
    }
    if(button.dataset.file==='restore'){
      if(row!==cover&&active().length>=maxFiles)return warn('Сначала освободите место для файла.')
      row.removed=false
    }else if(row.selected){
      reset(row)
      if(!row.saved&&row!==cover)items.splice(items.indexOf(row),1)
    }else row.removed=true
    render()
    const focus=row===cover?coverSlot:list.children[items.indexOf(row)]||contentSlot
    focus.querySelector('button')?.focus({preventScroll:true})
  })
  render()
  return async(item,submit)=>{
    async function save(row,index){
      signal.throwIfAborted()
      if(row.removed||!current(row))return null
      if(!row.selected)return row.saved.id
      const f=row.selected
      if(!f.id){
        const label=row===cover?'Обложка':'Файл '+index+' из '+active().length
        const progress=n=>{submit.textContent=label+' · '+n+'%'}
        progress(0)
        f.id=await upload(row===cover?'cover':'attachment',f.source,signal,progress)
      }
      return f.id
    }
    item.cover=await save(cover)
    item.attachments=[]
    for(const row of active())item.attachments.push(await save(row,item.attachments.length+1))
    signal.throwIfAborted()
  }
}

