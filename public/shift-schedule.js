const jobs=['108','Чайная','Обход','Телефоны'].flatMap(x=>[x+' · синий',x+' · зелёный']).concat(['Спорт','Настолки','Столовая · вход и замена','Столовая · раздача и замена','До последнего','Стекляшка'])
const normalize=s=>s.toLowerCase().replace(/ё/g,'е').trim().replace(/\s+/g,' ')
const dayLabel=d=>new Date(d).toLocaleDateString('ru-RU',{timeZone:'UTC',weekday:'short',day:'2-digit',month:'2-digit'})
const inCanteen=name=>/столовая|стекляшка|до последнего/i.test(name)

export function parseNames(s){
  const column=s.replace(/^\uFEFF/,'').split(/\r?\n/).map(x=>x.split(/[;,\t]/)[0].trim().replace(/^"|"$/g,'').trim()).filter(Boolean)
  if(/^(фио|ф\.и\.о\.|имя|куратор|name)$/i.test(column[0]))column.shift()
  return column
}

export function schedule(ctx){
  const {tab,date,state,camp,admin,esc,short,empty,editor,prefs,post,load,options,datebar,pane,message}=ctx
  const duties=tab==='duties',days=state[tab],today=days[0]
  const {rows}=today
  const undo=state.undo?.[tab]
  const affected=undo?[undo.dates[0],...(undo.dates.length>1?[undo.dates.at(-1)]:[])].map(dayLabel).join(' — '):''
  const people=[...new Set(days.flatMap(d=>d.rows.flatMap(r=>r[1].split(' + '))))].sort((a,b)=>a.localeCompare(b,'ru'))
  const curators=state.planCurators||[]
  const label=id=>curators.find(m=>m.id===id)?.label||''
  const matches=r=>duties?(prefs.mine?r[1].split(' + ').includes(state.myLabel):normalize(r[1]).includes(normalize(prefs.who))):!prefs.mine||r[3]===ctx.me.id
  const visible=()=>prefs.weekly?days:[today]
  const available=()=>visible().flatMap(d=>d.rows.map((r,i)=>({r,i,d}))).filter(({r})=>matches(r))
  const filters=`<div class="sh-tools"><div class="sh-toggle">
      <button data-period="day" aria-pressed="${!prefs.weekly}">День</button>
      <button data-period="week" aria-pressed="${prefs.weekly}">7 дней</button></div>
      ${duties?`<input type="search" aria-label="Поиск по имени" id="sh-who" list="sh-people" placeholder="Поиск по имени" value="${esc(prefs.who)}">
        <datalist id="sh-people">${options(people)}</datalist>`:''}
      ${state.myLabel?short('mine',duties?'Мои':'Мои события'):''}
      ${short('csv','Скачать CSV')}</div>`

  function weekTable(data,filter=false){
    const labels=[...new Set(data.flatMap(d=>d.rows.map(r=>r[0])))]
    if(!labels.length)return ''
    return [false,true].map(canteen=>{
      const posts=labels.filter(n=>inCanteen(n)===canteen)
      if(!posts.length)return ''
      return `<div class="sh-week"><strong>${canteen?'Столовая':'Кампус и другие посты'}</strong>
      <div tabindex="0" role="region" aria-label="График дежурств"><table><thead><tr><th>Пост</th>${data.map(d=>`<th>${filter?`<button data-day="${d.date}">${dayLabel(d.date)}</button>`:dayLabel(d.date)}</th>`).join('')}</tr></thead>
      <tbody>${posts.map(post=>`<tr><th>${esc(post)}</th>${data.map(d=>`<td>${d.rows.filter(r=>r[0]===post).map(r=>`<div class="${filter&&prefs.who&&matches(r)?'sh-hit':''}">${r[2]?`<b>${r[2]}</b> `:''}${esc(r[1])}</div>`).join('')||'·'}</td>`).join('')}</tr>`).join('')}</tbody></table></div></div>`
    }).join('')
  }
  function list(){
    const items=available()
    const week=prefs.weekly&&duties
    const hits=prefs.who||prefs.mine?`<div class="row between"><b>Найдено назначений · ${items.length}</b>${short('clear','Сбросить')}</div>`:''
    const entries=items.map(({r:[title,person,t,curator],d,i})=>`<div class="sh-item">
      <div class="sh-hour">${prefs.weekly?`<button data-day="${d.date}">${dayLabel(d.date)}</button>`:''}${t||'Весь день'}</div>
      <div><strong>${esc(title)}</strong>${person?`<p>${esc(person)}</p>`:''}
      ${curator?`<small class="sh-assigned ${curator===ctx.me.id?'mine':''}">Куратор · ${esc(label(curator))}</small>`:''}
      ${duties&&admin&&person.split(' + ').some(n=>!state.team.includes(n))?'<small class="sh-danger">Есть куратор вне состава</small>':''}</div>
      ${admin?`<button class="sh-pencil" aria-label="Изменить запись" data-item="${i}" data-date="${d.date}">Править</button>`:''}</div>`).join('')
    return hits+(!items.length?empty(prefs.mine?'У вас нет назначений на этот период.':prefs.who?'Назначений с таким именем нет.':(duties?'Дежурств':'Событий')+' на выбранный период пока нет.'):(week&&!prefs.who?'':`<div class="sh-list">${entries}</div>`))+
      (week?weekTable(days,true):'')
  }
  function edit(day=today,index=-1){
    const [title,who,hour,curator]=day.rows[index]||['','','']
    const form=editor((index<0?'Добавить':'Изменить')+' · '+dayLabel(day.date),`
      <label>${duties?'Пост':'Событие'}<input name="title" maxlength="160" value="${esc(title)}" required ${duties?'list="sh-posts"':''}></label>
      ${duties?`<datalist id="sh-posts">${options(jobs)}</datalist>
      <div><b>Кто дежурит</b><div class="cp-members">${[...new Set([...state.team,...who.split(' + ').filter(Boolean)])].map(n=>`<label class="cp-member">
        <input type="checkbox" name="who" value="${esc(n)}" ${who.split(' + ').includes(n)?'checked':''}>
        <span>${esc(n)}${state.team.includes(n)?'':' · вне состава'}</span></label>`).join('')}</div></div>
      <small>Без времени пост займёт весь день.</small>`:
      `<label>Место или группа<input name="who" value="${esc(who)}" maxlength="400" placeholder="Например, атриум"></label>
      <label>Ответственный куратор<select name="curatorId" ${curators.length?'':'disabled'}>
        <option value="">${curators.length?'Без назначения':'В смене пока нет кураторов'}</option>
        ${curators.map(m=>`<option value="${m.id}" ${m.id===curator?'selected':''}>${esc(m.label)}</option>`).join('')}
      </select></label>`}
      <label>Время по Москве<input type="time" name="hour" value="${hour}"></label>
      ${index>=0?'<label class="row sh-danger"><input type="checkbox" name="remove"> Удалить запись при сохранении</label>':''}`,f=>{
      const copy=day.rows.slice(),fields=f.elements
      if(fields.remove?.checked)copy.splice(index,1)
      else {
        const names=duties?new FormData(f).getAll('who').join(' + '):fields.who.value
        if(duties&&!names)throw Error('Выберите хотя бы одного куратора.')
        const row=[fields.title.value,names,fields.hour.value]
        if(fields.curatorId?.value)row.push(Number(fields.curatorId.value))
        copy[index<0?copy.length:index]=row
      }
      return post({action:'day',kind:tab,date:day.date,rev:day.rev,rows:copy})
    },'Сохранить',false)
    if(index>=0)form.elements.remove.onchange=e=>{
      for(const field of form.querySelectorAll('input:not([name=remove]),select'))field.disabled=e.target.checked||field.name==='curatorId'&&!curators.length
      form.querySelector('[type=submit]').textContent=e.target.checked?'Удалить':'Сохранить'
    }
  }
  function copyDay(){
    editor('Копировать день',`<p>Записи за ${dayLabel(date)} будут добавлены к расписанию выбранного дня.</p>
      <label>Куда скопировать<select name="target">${days.slice(1).map(d=>`<option value="${d.date}">${dayLabel(d.date)} · записей ${d.rows.length}</option>`).join('')}</select></label>`,f=>{
      const target=days.find(d=>d.date===f.elements.target.value)
      return post({action:'day',kind:tab,rev:target.rev,date:target.date,rows:[...target.rows,...rows]})
    },'Скопировать',false)
  }
  function download(){
    const fields=['Дата','Время',duties?'Пост':'Событие',duties?'Кураторы':'Место или группа']
    if(!duties)fields.push('Ответственный куратор')
    const csv=[fields,...available().map(({d,r})=>[d.date,r[2],r[0],r[1],...(duties?[]:[label(r[3])])])].map(row=>
      row.map(v=>'"'+(/^\s*[=+@-]/.test(v)?"'":'')+v.replaceAll('"','""')+'"').join(';')).join('\r\n')
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}))
    a.download=tab+'-'+camp.id+'-'+date+'.csv'
    a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),1000)
  }
  function generate(){
    let draft,sequence=0
    const pool=state.docs.pool
    const slot=([label,n,hour])=>`<div class="sh-slot"><input placeholder="Название поста" aria-label="Пост" value="${esc(label)}" maxlength="160">
      <input type="number" aria-label="Мест" min="0" max="100" required value="${n}">
      <input type="time" aria-label="Время" value="${hour}"></div>`
    const form=editor('Распределить дежурства',`<div class="row"><label>С даты<input name="start" type="date" min="${camp.start}" max="${camp.end}" required value="${date}"></label>
      <label>Дней подряд<input name="count" type="number" min="1" max="7" required value="1"></label></div>
      <label>Кураторы смены<textarea name="names" rows="4" required placeholder="По одному имени в строке">${esc((pool.data.names||state.team).join('\n'))}</textarea></label>
      <div class="row"><label class="btn small sh-file">Загрузить список<input type="file" accept=".csv,.tsv,.txt" name="file"></label>
      ${short('team','Весь состав')}</div>
      <small>Можно оставить часть команды. Из Excel, TXT, CSV или TSV берём первый столбец. Имена должны совпадать с составом смены.</small>
      <p class="sh-note">0 мест отключает пост. Без времени пост займёт весь день. Уже назначенные кураторы сохранят свои места.</p>
      <div><div class="sh-slot"><b>Пост</b><b>Мест</b><b>Время</b></div>
      <div id="sh-slots">${(pool.data.slots||jobs.map((j,i)=>[j,[10,11].includes(i)?2:0,''])).map(slot).join('')}</div>
      ${short('new-slot','+ Свой пост')}</div>
      <div id="sh-preview" aria-live="polite"></div>`,async f=>{
        const el=f.elements,start=el.start.value
        if(!draft){
          const job=++sequence
          const slots=[...f.querySelectorAll('#sh-slots .sh-slot')].map(r=>[r.children[0].value,+r.children[1].value,r.children[2].value])
          const settings={names:parseNames(el.names.value),slots}
          const preview=await post({action:'preview',settings,date:start,rev:pool.rev,days:+el.count.value})
          if(sequence!==job||!f.isConnected)return false
          draft=preview
          output.innerHTML=`<h3>Предпросмотр · новых мест ${draft.added}</h3>
            <p>Назначений на человека</p><div class="row sh-loads">${draft.loads.map(([name,total])=>`<span>${esc(name)} · ${total}</span>`).join('')}</div>
            ${weekTable(draft.days)}${short('again','Перемешать')}`
          output.querySelector('button').onclick=()=>{clear();f.requestSubmit()}
          submit.textContent='Опубликовать график'
          output.scrollIntoView({block:'start'})
          return false
        }
        await post({action:'publish',settings:draft.settings,days:draft.days,date:start,rev:pool.rev})
        prefs.weekly=draft.days.length>1
        prefs.who=''
        prefs.mine=false
        if(date!==start){
          ctx.modal.close()
          await load(start)
          message('График опубликован')
          return false
        }
      },'Распределить')
    const output=form.querySelector('#sh-preview'),submit=form.querySelector('[type=submit]')
    function clear(){
      draft=null
      sequence++
      output.replaceChildren()
      submit.textContent='Распределить'
    }
    form.oninput=clear
    const clampDays=()=>{
      const {start,count}=form.elements
      if(!start.value||!start.validity.valid)return
      count.max=Math.min(7,1+(Date.parse(camp.end)-Date.parse(start.value))/86400000)
      if(+count.value>+count.max)count.value=count.max
    }
    form.elements.start.onchange=clampDays
    clampDays()
    form.querySelector('[data-sh="team"]').onclick=()=>{
      clear()
      const names=form.elements.names
      names.value=state.team.join('\n')
    }
    form.querySelector('[data-sh="new-slot"]').onclick=()=>{
      clear()
      const slots=form.querySelector('#sh-slots')
      slots.insertAdjacentHTML('beforeend',slot(['',1,'']))
      slots.lastElementChild.firstElementChild.focus()
    }
    form.elements.file.onchange=async e=>{
      const file=e.target.files[0]
      if(!file)return
      try{
        if(file.size>500000)throw Error()
        form.elements.names.value=parseNames(new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer())).join('\n')
        clear()
      }catch{message('Нужен файл UTF-8 до 500 КБ.')}
      e.target.value=''
    }
  }

  return {html:`<section class="window panel sh-agenda">${datebar()}${filters}
    ${admin?`<div class="row sh-admin">${duties&&!state.team.length?
      `<a class="btn small primary" href="/#cabinet/camp-${camp.id}">+ Добавить кураторов</a>`:
      short('add',duties?'+ Назначить':'+ Событие','primary')+(duties?short('generate','Распределить','yellow'):'')+
      (rows.length&&days.length>1?short('copy','Копировать день'):'')}</div>`:''}
    <div id="sh-list" class="stack">${list()}</div>
    ${undo?`<div class="row sh-undo">Последняя правка · ${affected} · ${esc(undo.author)} <button data-sh="undo">Отменить правку</button></div>`:''}</section>`,
    bind(){
      const section=pane.querySelector('.sh-agenda'),input=section.querySelector('#sh-who')
      const update=()=>{
        if(input)input.value=prefs.who
        section.querySelector('#sh-list').innerHTML=list()
        for(const b of section.querySelectorAll('[data-period]'))b.setAttribute('aria-pressed',String((b.dataset.period==='week')===prefs.weekly))
      }
      if(input)input.oninput=()=>{prefs.mine=false;prefs.who=input.value;section.querySelector('#sh-list').innerHTML=list()}
      section.onclick=e=>{
        const b=e.target.closest('button')
        if(!b)return
        const {sh,period,item,day}=b.dataset
        if(period){prefs.weekly=period==='week';update()}
        if(day){prefs.weekly=false;load(day)}
        if(sh==='mine'||sh==='clear'){prefs.mine=sh==='mine'&&!prefs.mine;prefs.who=duties&&prefs.mine?state.myLabel:'';update()}
        if(sh==='csv')download()
        if(!admin)return
        if(sh==='undo'&&undo)editor('Отменить правку?',`<p>${esc(undo.author)} менял расписание за ${affected}. Будет восстановлена предыдущая версия за этот период.</p>`,
          ()=>post({action:'undo',kind:tab,id:undo.id}),'Восстановить',false)
        if(sh==='add')edit()
        if(sh==='copy')copyDay()
        if(item)edit(days.find(d=>d.date===b.dataset.date),+item)
        if(sh==='generate')generate()
      }
    }}
}
