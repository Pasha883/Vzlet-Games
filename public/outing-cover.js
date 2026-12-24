export const coverTools=`<div class="out-custom">
  <div class="row"><label class="btn small green out-file">
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 16 16"><path fill="currentColor" d="M7 1h2v2h2v2h2v2h-3V6H9v5H7V6H6v1H3V5h2V3h2ZM1 10h2v3h10v-3h2v5H1Z"/></svg>
    <span>Своя обложка</span><input type="file" aria-label="Загрузить обложку" accept="image/jpeg,image/png,image/webp,.jpeg,.jpg,.png,.webp">
  </label><small>JPG, PNG, WebP · до 12 МБ</small>
  <button type="button" class="btn small out-adjust" hidden>
    <svg aria-hidden="true" width="17" height="17" viewBox="0 0 16 16"><path fill="currentColor" d="M3 0h2v11h11v2h-3v3h-2v-3H3V5H0V3h3ZM6 3h7v7h-2V5H6Z"/></svg>
    Кадрировать</button>
  <button type="button" class="out-revert" hidden>Убрать</button></div>
  <p role="alert" hidden></p>
</div>`

const width=1440,height=600
const clamp=(v,min,max)=>Math.max(min,Math.min(v,max))
const initial=()=>({turn:0,zoom:1,x:0,y:0})

// Offsets and pointer positions share the coordinate system of the final crop.
function cropDialog({modal,pop,source,saved,apply,release}){
  const pos={...saved}
  pop('Кадрирование',`<div class="oc-stage" tabindex="0" aria-label="Область кадра. Стрелки перемещают изображение, плюс и минус меняют масштаб.">
    <canvas aria-hidden="true"></canvas>
    <div class="oc-mask"><i></i><i></i><i></i><i></i></div>
  </div>
  <div class="oc-zoom">
    <button class="btn small" type="button" data-zoom-out aria-label="Уменьшить">−</button>
    <input type="range" min="1" max="5" step=".01" value="${pos.zoom}" aria-label="Масштаб">
    <button class="btn small" type="button" data-zoom-in aria-label="Увеличить">+</button>
    <output></output>
  </div>
  <div class="oc-tools"><button type="button" data-turn>
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 16 16"><path fill="currentColor" d="M4 1h7v2h2V1h2v6H9V5h2V3H4v2H2v6h2v2h6v-2h2V9h2v3h-2v2h-2v1H4v-2H2v-2H0V5h2V3h2Z"/></svg>Повернуть</button>
    <button type="button" data-fit>Сбросить</button>
    <small>1440 × 600</small>
  </div>
  <div class="oc-actions">
    <button class="btn" type="button" data-action="close">Отмена</button>
    <button class="btn primary" type="button" data-apply>Применить</button>
  </div>`,true)
  modal.classList.add('out-crop')
  const $=s=>modal.querySelector(s)
  const stage=$('.oc-stage'),frame=$('.oc-mask'),canvas=$('canvas'),range=$('input'),output=$('output')
  const pointers=new Map()
  let committed=false,gestureStart=1
  function render(target,preview){
    const sw=pos.turn%2?source.height:source.width,sh=pos.turn%2?source.width:source.height
    const scale=Math.max(width/sw,height/sh)*pos.zoom
    const mx=Math.max(0,(sw*scale-width)/2),my=Math.max(0,(sh*scale-height)/2)
    pos.x=clamp(pos.x,-mx,mx)
    pos.y=clamp(pos.y,-my,my)
    const g=target.getContext('2d')
    const ratio=preview?target.width/stage.clientWidth*frame.getBoundingClientRect().width/width:1
    g.setTransform(1,0,0,1,0,0)
    g.fillStyle=preview?'#201937':'#fffefa'
    g.fillRect(0,0,target.width,target.height)
    g.translate(target.width/2+pos.x*ratio,target.height/2+pos.y*ratio)
    g.rotate(pos.turn*Math.PI/2)
    g.scale(scale*ratio,scale*ratio)
    g.imageSmoothingQuality=preview?'medium':'high'
    g.fillStyle='#fffefa'
    g.fillRect(-source.width/2,-source.height/2,source.width,source.height)
    g.drawImage(source,-source.width/2,-source.height/2)
  }
  function draw(){
    if(!stage.clientWidth)return
    render(canvas,true)
    range.value=pos.zoom
    output.textContent=Math.round(100*pos.zoom)+'%'
  }
  function resize(){
    const dpr=Math.min(devicePixelRatio,2)
    canvas.width=Math.round(stage.clientWidth*dpr)
    canvas.height=Math.round(stage.clientHeight*dpr)
    frame.style.width=Math.floor(Math.min(stage.clientWidth*.91,stage.clientHeight*.86*width/height))+'px'
    draw()
  }
  function point(e){
    const r=frame.getBoundingClientRect()
    return [(e.clientX-r.left-r.width/2)*width/r.width,(e.clientY-r.top-r.height/2)*width/r.width]
  }
  function move([x,y],[u,v],zoom){
    const z=clamp(zoom,1,5),factor=z/pos.zoom
    pos.x=u+(pos.x-x)*factor
    pos.y=v+(pos.y-y)*factor
    pos.zoom=z
    draw()
  }
  const zoomTo=z=>move([0,0],[0,0],z)
  function gesture(){
    const [[a,b],[c,d]=[a,b]]=[...pointers.values()]
    return {center:[(a+c)/2,(b+d)/2],distance:Math.max(1,Math.hypot(a-c,b-d))}
  }
  stage.onpointerdown=e=>{
    if(e.button!==0||pointers.size>=2)return
    stage.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId,point(e))
    stage.classList.add('moving')
  }
  stage.onpointermove=e=>{
    if(!pointers.has(e.pointerId))return
    const a=gesture()
    pointers.set(e.pointerId,point(e))
    const b=gesture()
    move(a.center,b.center,pos.zoom*b.distance/a.distance)
  }
  stage.onpointerup=stage.onpointercancel=stage.onlostpointercapture=e=>{
    pointers.delete(e.pointerId)
    if(!pointers.size)stage.classList.remove('moving')
  }
  stage.addEventListener('wheel',e=>{
    e.preventDefault()
    const anchor=point(e)
    move(anchor,anchor,pos.zoom*Math.exp(-e.deltaY*(e.ctrlKey ? .009 : .0018)))
  },{passive:false})
  stage.addEventListener('gesturestart',e=>{e.preventDefault();gestureStart=pos.zoom},{passive:false})
  stage.addEventListener('gesturechange',e=>{e.preventDefault();if(!pointers.size)zoomTo(gestureStart*e.scale)},{passive:false})
  stage.onkeydown=e=>{
    const d=e.shiftKey?30:6
    const keys={ArrowLeft:[-d,0],ArrowRight:[d,0],ArrowUp:[0,-d],ArrowDown:[0,d]}
    if(Object.hasOwn(keys,e.key))move([0,0],keys[e.key],pos.zoom)
    else if(['+','=','-'].includes(e.key))zoomTo(pos.zoom*(e.key==='-' ? .8 : 1.25))
    else return
    e.preventDefault()
  }
  range.oninput=()=>zoomTo(Number(range.value))
  $('[data-zoom-in]').onclick=()=>zoomTo(pos.zoom*1.2)
  $('[data-zoom-out]').onclick=()=>zoomTo(pos.zoom/1.2)
  $('[data-fit]').onclick=()=>{Object.assign(pos,initial());draw()}
  $('[data-turn]').onclick=()=>{
    pos.turn=(pos.turn+1)%4
    pos.x=pos.y=0;pos.zoom=1
    draw()
  }
  $('[data-apply]').onclick=()=>{
    const result=document.createElement('canvas')
    result.width=width;result.height=height
    result.className='out-photo'
    result.setAttribute('aria-label','Предпросмотр обложки')
    render(result,false)
    committed=true
    apply(source,pos,result)
    modal.close()
  }
  const observer=new ResizeObserver(resize)
  observer.observe(stage)
  resize()
  modal.addEventListener('close',()=>{
    observer.disconnect()
    modal.classList.remove('out-crop')
    if(!committed)release()
    if(stage.isConnected)stage.remove()
  },{once:true})
}

export function coverPicker(form,original,reset,modal,pop){
  const area=form.querySelector('.out-custom'),preview=form.querySelector('.out-sample')
  const file=area.querySelector('[type=file]'),clear=area.querySelector('.out-revert'),adjust=area.querySelector('.out-adjust')
  const error=area.querySelector('[role=alert]')
  let source,canvas,loading=false,custom=Boolean(original),ticket=0,saved=initial()
  function state(){
    form.querySelector('.out-select').hidden=custom
    area.querySelector('span').textContent=custom?'Заменить':'Своя обложка'
    clear.hidden=adjust.hidden=!custom
    form.classList.toggle('has-photo',custom)
    preview.inert=custom
  }
  function remove(){
    ticket++
    loading=false
    source?.close()
    source=canvas=null
    saved=initial()
    custom=false
    error.hidden=true
    state()
  }
  function apply(bitmap,pos,result){
    if(source!==bitmap)source?.close()
    source=bitmap
    saved=pos
    canvas=result
    preview.innerHTML='<div class="out-hero"></div>'
    preview.firstElementChild.append(canvas)
    custom=true
    state()
  }
  clear.onclick=()=>{remove();reset()}
  async function open(image){
    const current=++ticket
    loading=true
    error.hidden=true
    try{
      let bitmap=source
      if(image||!bitmap){
        if(!image){
          const response=await fetch('/api/outing-covers/'+original)
          if(!response.ok)throw Error('Не удалось получить обложку.')
          image=await response.blob()
        }
        if(!['image/jpeg','image/webp','image/png'].includes(image.type))throw Error('Нужен JPG, PNG или WebP.')
        if(image.size>12*1024*1024)throw Error('Размер изображения больше 12 МБ.')
        bitmap=await createImageBitmap(image,{imageOrientation:'from-image'})
        if(!form.isConnected||ticket!==current){bitmap.close();return}
        if(bitmap.width*bitmap.height>64000000){bitmap.close();throw Error('Разрешение больше 64 Мп. Уменьшите изображение.')}
      }
      cropDialog({modal,pop,source:bitmap,saved:bitmap===source?saved:initial(),apply,
        release:()=>{if(bitmap!==source)bitmap.close()}})
    }catch(err){
      if(ticket!==current)return
      error.hidden=false
      error.textContent=err.name==='Error'?err.message:'Не удалось открыть изображение. Выберите другой файл.'
    }finally{if(ticket===current)loading=false}
  }
  file.onchange=()=>{
    const image=file.files[0]
    file.value=''
    if(image)open(image)
  }
  adjust.onclick=()=>open()
  state()
  return {remove,active:()=>custom,value(){
    if(loading)throw Error('Дождитесь загрузки обложки.')
    if(!custom)return original?null:undefined
    if(!canvas)return undefined
    const data=canvas.toDataURL('image/jpeg',.9)
    if(!data.startsWith('data:image/jpeg;base64,'))throw Error('Не удалось подготовить обложку.')
    return data
  }}
}
