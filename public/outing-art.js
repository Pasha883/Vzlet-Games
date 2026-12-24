import {palette} from './art.js'
import {isScene} from './outing-types.js'

const ink='#20163f',paper='#fff6df',gold='#ffdc54',ruby='#eb3865',plum='#533b8b',aqua='#6bffe1'
const palettes={
  clay:['#873c76','#f47970','#ffce7f'],cinema:['#1e1854','#5b39ab','#fb6aa1'],
  games:['#142764','#5154cd','#72e9eb'],sport:['#2d43a1','#30a5df','#ffe79b'],
  debate:['#422493','#ab52d7','#ff96ac'],paint:['#1c516d','#2eb9ac','#c3f6ad'],
  yarn:['#913786','#f572a6','#ffc68a'],candle:['#2a194f','#99418a','#ff965c'],
  music:['#193b8c','#3569cc','#92ebff'],lake:['#362279','#ff7891','#ffcf69'],
  snow:['#11194e','#1c779b','#7ff7df'],peach:['#934fc1','#ff879e','#ffdd8a'],
  violet:['#150c47','#5722c8','#f56ec6']
}
export function artTag(key,cover,film){
  if(film)return `<span class="cin-stage"><canvas width="192" height="80" data-outing-art="cinema" data-stage aria-hidden="true"></canvas>
    <img alt="" loading="lazy" src="/api/cinema-posters/${encodeURIComponent(film)}"></span>`
  const src=typeof cover!=='string'?'':/^[a-f0-9-]{36}$/.test(cover)?'/api/outing-covers/'+cover:
    /^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(cover)?cover:''
  if(src)return `<img class="out-photo" alt="" width="1440" height="600" src="${src}">`
  return `<canvas width="192" height="80" data-outing-art="${key}" aria-hidden="true"></canvas>`
}
// Silhouettes and reflections share a horizon on the 192 × 80 grid.
function landscape(key,frame,{oval:o,rect:r,box:b,star,line:l,poly:p}){
  const winter=key==='snow',lake=key==='lake',night=key==='violet'
  const sunX=lake?110:132,sunY=lake?32:29
  if(winter){
    for(let x=0;x<192;x++){
      const y=22+10*Math.sin(x/22+frame*.12)+3*Math.cos(x/7)
      const glow=.6+Math.sin(x*.17+frame*.09)*.15
      for(let i=0;i<14;i++)r(x,y-i*2,1,2,'rgba(87,255,194,'+(glow*(14-i)/14)+')')
      r(x,y,1,1,'#93ffdaaa')
    }
    o(65,21,11,11,'#ccfffd44');o(65,21,7,7,paper)
  }else{
    for(const n of [24,20,17])o(sunX,sunY,n,n,'#ffec932b')
    o(sunX,sunY,15,15,lake?'#ffeb89':paper)
    if(night)o(sunX-6,sunY-5,14,14,'#6133c2')
    if(lake)for(let y=0;y<4;y++)r(sunX-17,sunY+y*4,36,1+Math.floor(y/2),'#ff9776')
    for(let i=0;i<6;i++){
      const x=(i*67+Math.floor(frame*.4))%238-38,y=12+i*11%31
      const fill=night?'#ddacfa':'#ffdfb4'
      r(x,y,34,1,fill);r(x+6,y-2,21,2,fill);r(x+12,y-4,9,2,fill)
      r(x+29,y-2,3,1,fill)
    }
  }
  if(!lake&&!winter){
    for(let j=0;j<3;j++){
      const shade=(night?['#c479ec','#8850e5','#4421a0']:['#ffe9b7','#ffc8ae','#ff95a0'])[j]
      for(let i=0;i<15;i++){
        const x=i*15-7+j*4,y=54+j*12+Math.round(8*Math.sin(i*.7+j))+i*3%7
        const n=7+(i*7+j)%9
        o(x,y,n,n,j===1?'#ffe5f7':'#ffffff77');o(x,y+2,n,n,shade);r(x-n,y+4,2*n,23,shade)
      }
    }
    for(let i=0;i<3;i++){
      const x=34+i*27-Math.floor((frame+i*7)%28/3),y=18+i*9+Math.floor((frame+i*7)%28/6)
      l(x,y,x+19,y-8,'#ffe8ff');star(x,y,2+i%2,gold)
    }
    return
  }
  const ridge=(points,col)=>{
    p([...points,[192,61],[0,61]],col)
    for(let j=1;j<points.length;j++){
      const [x,y]=points[j], [u,v]=points[j-1]
      if(y<v-9){
        p([[x,y],[x-3,y+8],[x-8,y+7],[u,v]],winter?'#c7fcfa':'#ffa581')
        p([[x,y],[x+5,y+5],[x+1,y+4],[x-3,y+8]],winter?'#8fcef6':'#dc7398')
      }
    }
  }
  ridge([[0,39],[25,32],[44,46],[67,26],[86,42],[100,39],[114,48],[134,34],[140,39],[158,21],[172,33],[192,31]],winter?'#5e96d7':'#ae5698')
  ridge([[0,25],[27,44],[51,34],[83,51],[100,55],[121,48],[132,50],[174,34],[192,42]],winter?'#315899':'#603e91')
  r(0,55,192,25,winter?'#6297c9':'#7349b9')
  r(0,55,192,2,winter?'#8ee1ea':'#e685aa')
  for(let i=0;i<92;i++){
    const x=(i*41+Math.floor(frame*.3))%192,y=56+i*11%24
    r(x,y,3+i%9,1,winter?'#b8e4ff66':'#f1b1ff77')
  }
  for(let i=0;i<18;i++){
    const x=(winter?65:110)+Math.sin(i*53+frame*.18)*(5+i*.35),y=56+i*7%22
    r(x-5,y,4+i%12,1,winter?'#c5ffff':'#ffd787')
  }
  function pine(x,y,h,col){
    r(x-1,y-h,3,h,col)
    for(let j=0;j<4;j++){
      const w=Math.round(h*(.08+j*.034)),v=y-h+Math.round(j*h*.19)
      p([[x,v],[x-w,v+Math.round(h*.31)],[x+w,v+Math.round(h*.31)]],col)
      if(winter)p([[x,v],[x-w,v+Math.round(h*.3)],[x,v+Math.round(h*.16)]],'#b4e5f4')
    }
  }
  for(const d of [1,-1]){
    for(let i=0;i<23;i++){
      const x=(d===1?0:192)+d*i*3
      pine(x,58,8+Math.round((23-i)*.37)+i*13%9,winter?'#28426f':'#43266d')
    }
    p([[d===1?0:192,49],[96-d*25,58],[96-d*44,62],[d===1?0:192,70]],ink)
  }
  if(lake){
    const y=61+Math.round(Math.sin(frame*.5))
    p([[77,y],[89,y],[86,y+3],[80,y+3]],ink)
    r(84,y-15,1,16,ink);p([[83,y-14],[83,y-1],[75,y-1]],'#ffedae')
    p([[86,y-10],[86,y-1],[91,y-1]],'#ffab8b')
    for(const [x,v] of [[85,18],[77,21],[90,24]]){l(x-3,v-1,x,v,ink);l(x,v,x+3,v-1,ink)}
  }else{
    b(127,48,21,13,'#6a4570',ink,2);r(143,38,3,10,ink)
    p([[121,50],[137,36],[153,50]],ink);l(122,48,136,35,paper,2);l(136,35,152,48,paper,2)
    for(let x=130;x<144;x+=10)b(x,51,5,6,gold)
    for(let i=0;i<4;i++){const dy=(frame+i*5)%20;o(145+Math.round(Math.sin(dy*.4)*2),37-dy,2,2,'#d7f4ff77')}
    r(122,60,37,2,paper)
  }
  for(const d of [1,-1]){
    const edge=d===1?0:191
    p([[edge,55],[edge+d*43,61],[edge+d*47,71],[edge+d*62,80],[edge,80]],ink)
    for(const [x,h] of [[4,52],[14,45],[22,31],[29,46],[39,24],[46,18]]){
      const y=66+Math.round(x/4)
      pine(edge+d*x,y,h+(d===1?0:3),ink)
      o(edge+d*x,y+3,10,5,ink)
    }
  }
}

function setting(key,frame,{oval:o,rect:r,box:b,star,line:l,poly:p}){
  const craft=['clay','paint','candle','yarn'].includes(key)
  if(craft){
    // Studio shelves, hanging plants, lights and a workbench.
    for(const edge of [0,192]){
      const dir=edge? -1:1
      const x=n=>edge+dir*n
      for(const row of [30,51]){
        const left=edge?147:0
        r(left,row,45,3,'#562555');r(left,row-1,45,1,'#ffb57e')
        r(x(12),row+3,3,4,'#592359');r(x(35),row+3,3,4,'#592359')
        for(let i=0;i<3;i++){
          const px=x(i*14+9),y=row-3
          const color=['#fbc783','#93ebc4','#ef80a1','#b394ff'][(i+(edge?1:0)+(row===51?2:0))%4]
          if(i===1&&row===51){
            for(let j=0;j<4;j++)b(px-6+j*3,y-9+j%3,4,11-j%3,j%2?'#ff9b67':color,'#763657')
          }else{
            o(px,y-3,6,6,'#673263');o(px,y-3,5,5,color)
            r(px-3,y-11,7,6,color);r(px-3,y-9,7,1,'#9b4866');r(px-2,y-5,2,2,paper)
          }
        }
      }
      for(const offset of [2,8,17,23,29,39]){
        const h=12+offset%9-(offset>20?7:0)
        r(x(offset),0,1,h,'#252459')
        for(let y=0;y<h;y+=4){
          const px=x(offset+((y/4)%2?2:-2))
          o(px,y,3,3,'#163859');r(px-1,y-2,3,3,y%8?'#499586':'#62c5a5')
        }
      }
    }
    for(let i=0;i<=150;i++){
      const y=Math.round(6*Math.abs(Math.sin(Math.PI*i/75)))
      r(i+21,y,1,1,'#472159')
      if(i%15===0){r(i+21,y,1,3,ink);o(i+21,y+4,4,4,'#fff6b833');o(i+21,y+4,1,2,(i/15+frame)%9===0?paper:'#ffdc80')}
    }
  }else if(key==='cinema'){
    p([[19,0],[32,0],[126,58],[67,58]],'#fedcff30')
    p([[164,0],[180,0],[127,58],[64,58]],'#fffac438')
    for(let i=0;i<4;i++)for(const d of [1,-1]){
      const edge=d===1?0:192,w=40-8*i
      const col=['#6c1748','#a72c5b','#f45270','#be224b'][i]
      p([[edge,0],[edge+w*d,0],[edge+(w-8)*d,22],[edge+(w-18)*d,44],[edge+(w-8)*d,58],[edge,58]],col)
      if(!i)l(edge+12*d,43,edge+22*d,42,'#efa53a',3)
    }
    for(let x=0;x<192;x+=12){r(x,0,9,3,'#f64058');o(x+4,4,6,4,'#ab1c55');o(x+4,1,5,4,'#ff5961')}
    for(const i of [35,49,149,162])star(i,23+Math.floor(Math.sin(i)*6),1+(frame+i)%3,gold)
  }else if(key==='sport'||key==='debate'){
    for(let i=0;i<56;i++){
      const h=5+Math.round(7*Math.cos(i/6))+i*3%12
      r(i*4,51-h,4,h+10,'#30206655')
      if(i%2)r(i*4,52-h,2,2,'#ffefaf')
    }
    if(key==='sport'){
      for(const x of [24,145]){
        r(x+11,26,3,32,ink);b(x,13,26,18,paper,ink,2)
        b(x+7,20,12,10,paper,'#b4476d');r(x+6,27,15,3,ruby)
        for(let j=0;j<4;j++){l(x+7+j*3,31,x+10+j*3,38,paper);l(x+10+j*3,31,x+7+j*3,38,paper)}
      }
    }else{
      for(const x of [22,144]){
        b(x,43,26,17,'#72409a');b(x-2,40,30,6,'#b79fff');star(x+13,52,3,gold)
        l(x+10,39,x+10,34,ink,2);l(x+10,34,x+17,30,ink,2);o(x+18,30,3,2,ink)
      }
    }
  }else if(key==='music'){
    for(let x=0;x<192;x+=5){
      const h=Math.round(15+9*Math.sin(x*2+frame*.6))
      for(let y=0;y<h;y+=3)r(x,54-y,4,2,'#46ffe2ac')
    }
    for(const x of [17,149]){
      b(x,21,26,43,'#513584',ink,2)
      for(const [y,n] of [[32,7],[51,9]]){
        o(x+13,y,n,n,ink);o(x+13,y,n-2,n-2,'#9578cc');o(x+13,y,3,3,ink)
      }
    }
  }else if(key==='games'){
    for(const x of [16,145]){
      b(x,20,22,32,paper,ink,2);b(x+8,26,22,32,paper,ink,2)
      star(x+6,27,2,ruby);p([[x+19,34],[x+25,41],[x+19,48],[x+13,41]],ruby)
    }
  }
  r(0,58,192,22,craft?'#aa5656':'#25164e88')
  r(0,58,192,2,craft?'#ffc383':'#fff2e39c')
  if(craft){
    for(let j=0;j<3;j++){
      r(0,63+j*7,192,1,'#713553')
      for(let i=0;i<7;i++)r((i*31+j*19)%192,61+j*7,5+i,1,'#ffd09299')
    }
    for(const [x,y,col] of [[28,63,ruby],[33,66,'#ffab60'],[155,66,aqua],[161,66,gold]]){
      o(x,y,5,4,ink);o(x,y,4,3,col);r(x-2,y-2,3,1,paper)
    }
    l(127,75,154,70,ink,3);l(128,75,154,70,'#ffcf6f',2);o(127,76,3,2,'#562552')
  }
  if(key==='games'){
    for(let x=-15;x<198;x+=16)for(let y=0;y<3;y++)r(x+y%2*8,60+y*7,8,7,'#ccbcff66')
    for(const [x,col] of [[36,ruby],[47,gold],[151,aqua],[162,paper]]){
      o(x,58,5,5,ink);p([[x,57],[x-8,70],[x+8,70]],ink)
      o(x,58,4,4,col);p([[x,58],[x-6,68],[x+6,68]],col);r(x-2,56,2,2,paper)
    }
  }
  if(key==='cinema'){
    for(let i=0;i<11;i++){const x=i*19;b(x,73+i%2,18,14,'#90204e',ink,2);r(x+3,76+i%2,12,1,'#ff6775')}
  }
  if(key==='sport'){
    l(0,77,51,60,paper);l(192,77,141,60,paper);r(0,71,192,1,'#fff6df99')
  }
}

export function draw(c,key,frame=0){
  const tools=palette(c)
  const {oval:o,rect:r,box:b,star,line:l,poly:p,g}=tools
  const [a,m,z]=palettes[key]||palettes.violet
  const grad=g.createLinearGradient(0,0,0,76)
  grad.addColorStop(0,a);grad.addColorStop(.59,m);grad.addColorStop(1,z)
  r(0,0,192,80,grad)
  for(let i=0;i<42;i++){
    const x=i*113%192,y=(i*41+i*i)%57
    if(i%7)r(x,y,1,1,'#ffffff8a')
    else star(x,y,1+Number((frame+i)%9<2),paper)
  }
  const bob=Math.round(Math.sin(frame*.52))
  if(isScene(key))return landscape(key,frame,tools)
  setting(key,frame,tools)
  if(c.hasAttribute?.('data-stage'))return
  o(96,68,46,5,'#29104d77')
  const ball=(x,y,n,col,light)=>{
    o(x,y,n+2,n+2,ink);o(x,y,n,n,col);o(x-2,y-2,n-2,n-3,light);r(x-n+5,y-n+5,4,2,paper)
  }
  function cup(x,y,w,col,light){
    o(x,y+20,w-2,6,ink);o(x,y+8,w,17,ink);r(x-w+5,y-8,w*2-10,23,ink)
    o(x,y+18,w-4,6,col);o(x,y+8,w-2,15,col);o(x-3,y+6,w-6,13,light)
    r(x-w+6,y-9,w*2-12,9,light)
    o(x,y-8,w-3,5,ink);o(x,y-8,w-5,3,light);o(x,y-8,w-8,2,'#793e54')
    r(x-w+2,y+7,w*2-3,4,paper)
    for(let i=-w+5;i<w-3;i+=6)r(x+i,y+8,2,2,plum)
    r(x-w+6,y,3,5,paper)
  }
  if(key==='clay'){
    for(let i=-1;i<2;i++){l(80,34,72+11*i,9+Math.abs(i)*6,'#334553',2);o(72+11*i,11+Math.abs(i)*6,5,3,aqua)}
    cup(81,37,19,'#bd5352','#ff9958')
    o(117,46,12,10,ink);o(117,46,9,7,'#ffab74');o(117,46,7,5,m)
    cup(107,46,14,'#35999f','#69e5ce')
    o(70,65,21,3,ink);o(70,64,18,2,'#ffc177')
  }else if(key==='cinema'){
    b(59,30,61,35,plum,ink,2);b(63,40,52,21,ink,ink)
    p([[85,43],[85,57],[97,50]],gold)
    for(const slope of [0,-.26+bob*.025]){
      for(let j=0;j<61;j++){
        const y=23+Math.round(slope*j)
        r(59+j,y,1,12,ink)
        for(let i=2;i<10;i++)if((j+Math.floor(i*.65))%12<6&&j>1&&j<59)r(59+j,y+i,1,1,paper)
      }
    }
    for(let i=0;i<14;i++){const x=112+i*7%25,y=36-i*11%14;o(x,y,5,5,gold);o(x,y-1,4,4,paper)}
    p([[107,34],[140,34],[135,67],[112,67]],ink)
    p([[109,36],[138,36],[133,65],[114,65]],ruby)
    for(let i=-1;i<=1;i++)l(122+i*10,36,122+i*6,63,paper,3)
  }else if(key==='games'){
    for(const [x,y,col,eyes] of [[61,16,ruby,5],[94,31,paper,3]]){
      b(x,y,39,36,col,ink,2);r(x+2,y+31,35,3,'#2117474d')
      for(let i=0;i<eyes;i++){const d=[[0,0],[-10,-9],[10,9],[10,-9],[-10,9]][i];o(x+19+d[0],y+16+d[1],3,3,col===ruby?paper:ink)}
    }
  }else if(key==='sport'||key==='yarn'){
    const yarn=key==='yarn'
    if(yarn)for(const d of [-1,1]){l(96,55,96+d*27,9,ink,4);l(97,55,97+d*27,9,paper,2);o(97+d*27,9,4,4,gold)}
    ball(95,42,24,yarn?ruby:'#db492e',yarn?'#ff93b9':'#ff9640')
    if(yarn){
      for(let i=0;i<6;i++)l(74+i*5,35-i*3,89+i*5,62-i*3,'#b23370',2)
      l(102,66,133,66,ruby,3);l(133,66,141,61,ruby,3)
    }else{
      l(72,34,117,49,ink,2);l(86,64,104,20,ink,2)
      for(const d of [-1,1])for(let i=-16;i<=15;i++)r(94+d*(14-i*i*.04),42+i,2,2,ink)
    }
  }else if(key==='paint'){
    o(91,42,34,24,ink);o(91,42,32,22,'#ffc066');o(91,39,31,18,'#ffe69c')
    o(104,48,6,5,ink);o(104,48,4,3,m)
    for(const [j,col] of [ruby,gold,'#49d996','#4b85fd','#994afb'].entries())o(84+18*Math.cos(1.7+j*.98),40+12*Math.sin(1.7+j*.98),5,5,col)
    l(91,61,130,13,ink,5);l(92,62,132,14,'#f76849',3);l(123,25,129,17,paper,4);o(134,11,5,7,ink);o(134,10,4,5,aqua)
  }else if(key==='candle'){
    for(const [x,y,col] of [[75,41,'#ff8199'],[96,28,gold],[117,47,'#fffecc']]){
      b(x-10,y,21,66-y,col,ink,2);r(x-6,y+3,3,60-y,paper);o(x,y,9,3,paper);r(x,y-7,1,8,ink)
      o(x,y-11,7,9,'#ffad4555');o(x,y-10+bob,4,7,'#ff8e31');o(x,y-9,3,5,gold);r(x,y-12,2,7,paper)
    }
  }else if(key==='debate'){
    for(const [x,y,d,col] of [[49,14,1,aqua],[93,29,-1,gold]]){
      p([[x+22,y+26],[x+22,y+43],[x+38,y+26]],ink)
      b(x,y,49,32,col,ink,2)
      for(let i=0;i<3;i++)r(x+12+i*10,y+14+(i===1?bob*d:0),5,5,ink)
    }
  }else{
    o(96,40,28,28,ink);o(96,40,23,23,plum);o(96,40,21,21,ink)
    o(96,40,12,12,ruby);o(96,40,3,3,gold)
    for(const x of [51,130]){r(x+9,21+bob,3,22,paper);r(x+11,21+bob,7,4,paper);o(x+5,43+bob,6,4,paper)}
  }
  star(45,28,3+bob,paper);star(149,49,2-bob,gold)
}
const reducedMotion=typeof matchMedia==='function'?matchMedia('(prefers-reduced-motion: reduce)'):{matches:false,addEventListener(){},removeEventListener(){}}
const animControllers=new WeakMap()

export function paintOutings(node){
  if(!node)return
  for(const canvas of node.querySelectorAll('canvas[data-outing-art]')){
    animControllers.get(canvas)?.()
    const key=canvas.dataset.outingArt
    let frame=0
    draw(canvas,key,0)
    if(!canvas.closest('.out-hero, .out-sample'))continue

    const dialog=canvas.closest('dialog')
    let timer=null
    let visible=true
    let disposed=false

    const stop=()=>{
      if(timer!==null){clearInterval(timer);timer=null}
    }
    const cleanup=()=>{
      if(disposed)return
      disposed=true
      stop()
      observer?.disconnect()
      document.removeEventListener('visibilitychange',sync)
      window.removeEventListener('hashchange',cleanup)
      dialog?.removeEventListener('close',cleanup)
      reducedMotion.removeEventListener('change',onMotion)
      animControllers.delete(canvas)
    }
    const sync=()=>{
      if(disposed)return
      if(!canvas.isConnected||(dialog&&!dialog.open))return cleanup()
      if(reducedMotion.matches||document.hidden||!visible){
        stop()
        return
      }
      if(timer===null){
        timer=setInterval(()=>{
          if(disposed||!canvas.isConnected||(dialog&&!dialog.open))return cleanup()
          if(reducedMotion.matches||document.hidden||!visible)return stop()
          frame++
          draw(canvas,key,frame)
        },220)
      }
    }
    const onMotion=()=>{
      if(reducedMotion.matches){
        stop()
        frame=0
        if(canvas.isConnected)draw(canvas,key,0)
      }else{
        sync()
      }
    }
    let observer=null
    if(typeof IntersectionObserver==='function'){
      observer=new IntersectionObserver(entries=>{
        for(const entry of entries){
          if(entry.target===canvas){
            visible=entry.isIntersecting
            sync()
          }
        }
      },{threshold:0.01})
      observer.observe(canvas)
    }
    document.addEventListener('visibilitychange',sync)
    window.addEventListener('hashchange',cleanup)
    dialog?.addEventListener('close',cleanup)
    reducedMotion.addEventListener('change',onMotion)
    animControllers.set(canvas,cleanup)
    sync()
  }
}
