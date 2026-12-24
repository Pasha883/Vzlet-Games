import {paintHybrid} from './hybrids.js'

const reduced=matchMedia('(prefers-reduced-motion: reduce)')
export function solution(c,esc){
  if(!c.picture?.hybrid)return esc(c.a)
  // Custom answers are allowed. Only decorate an intact, verified overlap.
  const parsed=/^([а-яё]+) \(([а-яё]+) \+ ([а-яё]+)\)$/iu.exec(c.a)
  if(!parsed)return esc(c.a)
  const [,word,a,b]=parsed,n=a.length+b.length-word.length
  if(n<1||!a.endsWith(b.slice(0,n))||word.toLowerCase()!==a+b.slice(n))return esc(c.a)
  const mark=`<mark>${a.slice(-n)}</mark>`
  return `<span class="blend-answer"><strong>${word.slice(0,a.length-n)}${mark}${b.slice(n)}</strong> <small>${a.slice(0,-n)}${mark} + ${mark}${b.slice(n)}</small></span>`
}
export function pictureFrame(pic,preview=false){
  if(!pic)return ''
  if(pic.hybrid)return `<figure class="mystery hybrid" style="--ratio:1.55556"><canvas width="112" height="72" data-hybrid="${Number(pic.hybrid)}" role="img" aria-label="Гибрид двух предметов"></canvas></figure>`
  const {id,w,h,zone,open,animate}=pic
  const [x,y,width,height]=zone
  const cover=preview||!open||animate&&!reduced.matches
  const src=preview?id:open||id
  const reveal=cover&&open&&!preview
  return `<figure class="mystery${reveal?' unmask':''}" style="--ratio:${w/h};${reveal?'background-image:url(/media/'+id+'.webp);background-size:cover':''}">
    <img src="/media/${src}.webp" width="${w}" height="${h}" alt="${open&&!preview?'Открытое изображение':'Угадайте скрытую деталь'}" ${preview?'loading="lazy"':''} draggable="false">
    ${cover?`<canvas class="veil" aria-hidden="true" style="left:${x}%;top:${y}%;width:${width}%;height:${height}%"></canvas>`:''}
  </figure>`
}

// The unopened file itself omits the answer. The canvas only styles the cover.
// Once the full image has loaded, break the cover up in a wave of square pixels.
export function paintPictures(root){
  for(const canvas of root.querySelectorAll('canvas[data-hybrid]:not([data-ready])')){
    paintHybrid(canvas)
    canvas.dataset.ready='1'
  }
  for(const canvas of root.querySelectorAll('.veil:not([data-ready])')){
    canvas.dataset.ready='1'
    const frame=canvas.parentElement,img=frame.querySelector('img')
    const aspect=Number(frame.style.getPropertyValue('--ratio'))*parseFloat(canvas.style.width)/parseFloat(canvas.style.height)
    const w=canvas.width=Math.max(16,Math.round(30*Math.sqrt(aspect)))
    const h=canvas.height=Math.max(16,Math.round(30/Math.sqrt(aspect)))
    const g=canvas.getContext('2d')
    const rect=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h)}
    rect(0,0,w,h,'#21133f');rect(1,1,w-2,h-2,'#ffec7a')
    rect(2,2,w-4,h-4,'#532dc5')
    for(let y=2;y<h-2;y+=3)for(let x=2;x<w-2;x+=3){
      if(((x+y)/3|0)%2)rect(x,y,Math.min(w-2-x,3),Math.min(h-2-y,3),'#6840de')
    }
    const glyph=['01110','11011','00011','00110','00100','00000','00100']
    const size=Math.max(1,Math.floor(Math.min(w/8,(h-3)/8)))
    for(const dy of [1,0])glyph.forEach((row,y)=>[...row].forEach((v,x)=>{
      if(v==='1')rect(Math.floor((w-5*size)/2)+x*size,Math.floor((h-7*size)/2)+y*size+dy,size,size,dy?'#251344':'#ffe956')
    }))
    canvas.style.background='transparent'
    if(!frame.classList.contains('unmask'))continue
    function dissolve(){
      if(!canvas.isConnected)return
      if(frame.closest('.picture-stage'))focusDetail(frame,canvas)
      const begin=performance.now(),cells=[]
      for(let x=0;x<w;x++)for(let y=0;y<h;y++){
        const d=Math.hypot((x-w/2)/w,(y-h/2)/h)
        cells.push({x,y,delay:125+870*d+Math.random()*350})
      }
      function draw(now){
        if(!canvas.isConnected)return
        const elapsed=now-begin
        for(const cell of cells){
          const t=elapsed-cell.delay
          if(t<0||cell.gone)continue
          if(t>120){g.clearRect(cell.x,cell.y,1,1);cell.gone=true}
          else rect(cell.x,cell.y,1,1,t<50?'#fffbd8':(cell.x+cell.y)%2?'#ffcd42':'#7bfff5')
        }
        if(elapsed<1250)requestAnimationFrame(draw)
        else canvas.remove()
      }
      requestAnimationFrame(draw)
    }
    if(img.complete&&img.naturalWidth)dissolve()
    else img.addEventListener('load',dissolve,{once:true})
  }
}

function focusDetail(frame,canvas){
  const [left,top,w,h]=['left','top','width','height'].map(prop=>parseFloat(canvas.style[prop]))
  const zoom=Math.min(2.45,88/Math.max(w,h))
  if(zoom<1.12)return
  // Keep the detail centred without panning beyond a corner of the original.
  const edge=50*(1-1/zoom)
  const pan=value=>Math.max(-edge,Math.min(edge,50-value))
  const close=`scale(${zoom}) translate(${pan(left+w/2)}%,${pan(top+h/2)}%)`
  frame.animate([
    {transform:'none',easing:'cubic-bezier(.27,.03,.19,1)'},
    {transform:close,offset:.29},
    {transform:close,offset:.66,easing:'ease-in-out'},
    {transform:'none'}
  ],{duration:2700})
}

