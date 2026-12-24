import {drawPower} from './powers.js'
// The scenes are painted on small integer grids and scaled without smoothing.
const ink='#201741', milk='#fff8e4', gold='#ffdc43'
export function palette(c){
  const g=c.getContext('2d')
  function rect(x,y,w,h,color){g.fillStyle=color;g.fillRect(Math.round(x),Math.round(y),w,h)}
  function oval(x,y,rx,ry,color){
    for(let i=-ry;i<=ry;i++){
      const n=Math.round(rx*Math.sqrt(1-(i/(ry+.24))**2))
      rect(x-n,y+i,2*n+1,1,color)
    }
  }
  function line(x,y,u,v,col,w=1){
    const l=Math.max(Math.abs(x-u),Math.abs(y-v),1)
    for(let i=0;i<=l;i++)rect(x+(u-x)*i/l,y+(v-y)*i/l,w,w,col)
  }
  function poly(points,col){
    const yy=points.map(p=>p[1])
    for(let y=Math.min(...yy);y<Math.max(...yy);y++){
      const xx=[]
      points.forEach(([x1,y1],i)=>{
        const [x2,y2]=points[(i+1)%points.length]
        if((y1<=y&&y<y2)||(y2<=y&&y<y1))xx.push(Math.round(x1+(x2-x1)*(y-y1)/(y2-y1)))
      })
      xx.sort((a,b)=>a-b)
      for(let i=1;i<xx.length;i+=2)rect(xx[i-1],y,xx[i]-xx[i-1]+1,1,col)
    }
  }
  const box=(x,y,w,h,fill,outline=ink,b=1)=>{
    rect(x+b,y,w-2*b,h,outline);rect(x,y+b,w,h-2*b,outline)
    rect(x+b,y+b,w-2*b,h-2*b,fill)
  }
  const star=(x,y,r,s=milk)=>{
    rect(x-r,y,2*r+1,1,s);rect(x,y-r,1,2*r+1,s)
    if(r>2)rect(x-1,y-1,3,3,s)
    if(r>4)rect(x-2,y-2,5,5,s)
  }
  return {rect,oval,line,poly,box,star,g}
}
const sparkle=(r,f)=>Math.max(1,r+[0,0,-1,-1,0,1,0,0][f%8])
// Keep the landscape and the stars on one shared, native-resolution layer.
function skyLayer(){
  const c=document.createElement('canvas')
  c.width=432;c.height=106
  const {rect,oval,line,poly,star,g}=palette(c)
  let seed=32
  const rand=()=>((seed=seed*16807%2147483647)/2147483647)
  const sky=g.createLinearGradient(0,0,20,110)
  ;['#372393','#603edf','#9461f4','#ff83c8','#ffca94'].forEach((col,i)=>sky.addColorStop(i/4,col))
  rect(0,0,432,106,sky)
  for(let i=0;i<165;i++){
    const x=Math.floor(rand()*432),y=Math.floor(rand()*85)
    if(i%11===0)star(x,y,i%3+1,i%2?milk:'#ffc3ea')
    else rect(x,y,1,1,i%2?'#b8afff':'#fcceff')
  }
  for(const [x,y,w] of [[225,16,24],[303,33,17],[379,20,14],[279,7,9],[405,55,14],[42,23,14],[24,80,11]]){
    line(x,y,x-w,y+w*.5,'#8983ff');line(x,y,x-w*.4,y+w*.2,milk);star(x,y,1)
  }
  // Ringed planet
  oval(256,39,14,14,'#5b378d');oval(256,38,14,14,'#ffa0bb');oval(255,37,13,13,'#ffb093')
  oval(252,34,10,9,'#ffda82')
  for(const [x,y,w] of [[250,28,8],[245,33,7],[254,35,11],[249,40,9],[260,45,5]])rect(x,y,w,2,'#ff9b81')
  for(let i=0;i<120;i++){
    const a=2*Math.PI*i/120, x=Math.cos(a)*23,y=Math.sin(a)*4
    if(i<60||Math.abs(x)>13)rect(254+x,38+y-x*.37,3,2,i<60?milk:'#ffbcbc')
  }
  // Distant mountain silhouettes
  for(let layer=0;layer<3;layer++){
    const points=[[0,106]]
    for(let x=0;x<=444;x+=12)points.push([x,Math.floor(82+layer*7-rand()*18)])
    points.push([444,106])
    poly(points,['#a467ec','#774bd8','#44359f'][layer])
  }
  const cloud=(x,y,n,col,bright)=>{
    for(let k=0;k<n;k++){
      const dx=x+k*7,dy=y+Math.round(5*Math.sin(k*1.1)),s=Math.floor(rand()*7+6)
      oval(dx,dy,s+3,s,bright)
      oval(dx+1,dy+2,s+3,s,col)
      rect(dx-s,dy+1,2*s,25,col)
    }
  }
  cloud(385,70,10,'#f99ac7','#ffe1c1');cloud(190,92,8,'#d689eb','#ffb9cf')
  cloud(353,96,16,'#bd83f1','#ffb4d7');cloud(254,95,11,'#eb9dde','#ffd1ca')
  cloud(417,49,6,'#ed96d7','#ffd4d2')
  cloud(405,94,6,'#9166ee','#d7a6ff');cloud(0,83,10,'#9b69f3','#c293ff')
  const cover=g.createLinearGradient(0,0,270,0)
  cover.addColorStop(0,'#29167cc2');cover.addColorStop(.58,'#372192b3');cover.addColorStop(1,'#4822c000')
  rect(0,0,270,106,cover)
  const sparks=Array.from({length:28},()=>[Math.floor(rand()*16),rand()*13,rand()*16])
  return {c,sparks}
}
let sky
function scene(c,frame){
  sky??=skyLayer()
  const {rect,oval,line,poly,star,g}=palette(c)
  g.drawImage(sky.c,0,0)
  const streak=frame%32
  if(streak>0&&streak<11){
    const x=406-streak*7,y=3+streak*3
    line(x,y,x+14,y-6,'#ffb1df');line(x,y,x+6,y-3,milk);star(x,y,1)
  }
  // Ship local axes run from the engine towards the cone.
  g.save()
  g.translate(0,Math.round(1.7*Math.sin(frame*Math.PI/12)))
  const part=(points,col)=>poly(points.map(([x,y])=>[Math.round(336+x*.8+y*.6),Math.round(49-x*.6+y*.8)]),col)
  const [tail,jet,hot,core]=[[100,80,61,46],[89,64,55,42],[95,77,65,50],[81,72,48,38],[96,74,60,44],[87,65,54,46]][frame%6]
  part([[-21,-8],[-44,-8],[-40,-5],[-jet,-4],[-57,0],[-tail,2],[-50,4],[-hot,7],[-26,9]],'#f34576')
  part([[-25,-6],[-hot,-3],[-44,-1],[-jet,1],[-45,3],[-52,5],[-29,7]],'#ffa52b')
  part([[-24,-4],[-core,-3],[-39,-1],[-hot,1],[-43,2],[-47,3],[-26,5]],'#fff755')
  part([[-26,-3],[-core,1],[-25,3]],'#fffce1')
  for(const dir of [1,-1]){
    const fin=(pts,col)=>part(pts.map(([x,y])=>[x,y*dir]),col)
    fin([[-2,11],[-8,22],[-21,27],[-35,26],[-27,17],[-24,9]],ink)
    fin([[-5,12],[-10,21],[-21,25],[-31,25],[-23,13]],'#f73563')
    fin([[-7,12],[-12,19],[-21,22],[-29,24],[-20,12]],'#ff7354')
  }
  part([[-30,-10],[-18,-10],[-18,11],[-30,11]],ink)
  part([[-28,-8],[-20,-8],[-20,9],[-28,9]],'#7c7acf')
  part([[-25,-8],[-21,-8],[-21,7],[-25,7]],'#bebfff')
  part([[-23,-13],[1,-17],[19,-15],[43,-4],[47,0],[44,5],[19,16],[1,18],[-23,13]],ink)
  part([[-21,-11],[1,-15],[19,-13],[44,0],[19,14],[1,16],[-21,11]],'#a19ef3')
  part([[-21,-11],[1,-15],[19,-13],[43,0],[15,9],[-1,11],[-21,7]],'#e4e6ff')
  part([[-21,-11],[1,-15],[19,-13],[43,0],[15,2],[-2,1],[-21,-1]],'#fffdee')
  part([[17,-14],[24,-13],[43,-4],[46,0],[44,5],[20,15],[16,15],[19,3]],ink)
  part([[19,-12],[24,-11],[42,-3],[44,1],[42,4],[19,13],[21,1]],'#ea2263')
  part([[19,-12],[24,-11],[42,-3],[44,1],[21,4]],'#ff644e')
  part([[21,-10],[34,-5],[21,-7]],'#ffb674')
  part([[-21,-11],[-17,-12],[-17,12],[-21,11]],'#fc4369')
  oval(339,46,10,10,ink);oval(339,46,8,8,'#696ed4');oval(339,45,7,7,ink);oval(339,45,6,6,'#1da1ff');oval(338,44,5,5,'#43edf5')
  rect(336,41,4,2,milk);rect(335,43,2,2,milk)
  part([[-5,0],[-12,5],[-36,7],[-26,-2],[-10,-3]],ink)
  part([[-9,0],[-13,3],[-31,5],[-24,0]],'#ff504c')
  g.restore()
  for(const [x,y,r] of [[293,51,3],[373,61,4],[283,87,2],[389,36,2],[323,15,2],[238,70,3],[410,13,3],[360,85,1],[14,14,2]])star(x,y,sparkle(r,frame+x),gold)
  for(let i=0;i<28;i++){
    const [offset,dx,dy]=sky.sparks[i],age=(offset+frame)%16
    rect(307-age*3-dx,64+age*2+dy,age<9?2:1,1,i%2?gold:'#fff5cc')
  }
}
function tile(c,kind,frame){
  const {rect,oval,line,poly,box,star,g}=palette(c)
  const sets={board:['#ff7845','#ffbd55','#eb663d'],minute:['#40d4ce','#80f7cf','#23babf'],music:['#bc76ff','#fc96e7','#a753e8'],word:['#48aeff','#80e4ff','#4384ea']}
  const [col,light,tint]=sets[kind]
  const back=g.createLinearGradient(0,0,0,60)
  back.addColorStop(0,col);back.addColorStop(1,light);rect(0,0,112,60,back)
  for(let y=0;y<60;y+=3)for(let x=(y%2)*2;x<112;x+=4)if(x<13||x>99||y>52)rect(x,y,1,1,tint)
  for(const [x,y,r] of [[20,17,3],[87,9,2],[95,40,3],[12,44,1],[78,48,1],[26,36,1]])star(x,y,sparkle(r,x+frame))
  oval(57,52,25,3,tint)
  if(kind==='board'){
    // Large arcade buzzer
    const press=[0,2,6,6,3,1][frame%24]||0
    box(30,33,52,18,'#55508d',ink,2)
    rect(33,43,46,5,'#38376e');rect(36,43,4,4,'#aaa2f1');rect(42,43,4,4,'#8275cc')
    rect(69,43,7,3,press?'#fff67e':'#40ffd7')
    oval(56,34,25,8,ink);oval(56,34,23,6,'#989bf4')
    oval(56,33,19,6,ink);rect(37,23+press,39,11-press,ink)
    oval(56,24+press,19,10,ink)
    oval(56,32,17,5,'#c11447')
    rect(39,24+press,35,9-press,'#d6234d');rect(40,24+press,24,10-press,'#ff403f')
    g.save();g.translate(0,press)
    oval(56,24,17,8,'#ff8065');oval(56,23,16,7,'#ff4345')
    rect(43,21,3,4,'#ffdbc3');rect(46,19,7,2,milk);rect(59,19,4,2,'#ff9787')
    g.restore()
    for(const [x,y,u,v] of [[31,22,25,19],[38,14,33,8],[55,10,55,3],[73,14,78,8],[82,24,89,20]]){
      const d=press>2?2:0
      line(x,y+d,u,v,ink,2);line(x,y+d-1,u,v-1,press?milk:gold,2)
    }
  }else if(kind==='minute'){
    // Owl scholar
    for(const x of [38,62])box(x,45,13,8,'#ff9f3b',ink,2)
    oval(56,33,21,17,ink);oval(56,33,19,15,'#a75238')
    oval(56,36,12,12,'#ffc172')
    poly([[35,27],[31,8],[47,16],[65,16],[81,8],[77,27]],ink)
    poly([[37,26],[34,12],[48,18],[64,18],[78,12],[75,26]],'#b96632')
    oval(56,26,22,16,ink);oval(56,26,20,14,'#e48a42')
    for(const x of [46,66]){
      oval(x,28,11,11,ink);oval(x,28,9,9,'#fff1c5')
      const f=frame%32, eye=x+(f>11&&f<20?2:f>=25?-2:0)
      if(f===8||f===22){
        rect(x-6,29,13,2,ink);rect(x-4,31,9,1,ink)
      }else{
        const blink=f===7||f===9||f===21||f===23
        oval(eye,28,5,blink?3:6,ink);rect(eye-3,blink?26:24,3,blink?2:3,milk);rect(eye+2,29,1,2,milk)
      }
      rect(x-3,37,6,1,'#ff985c')
    }
    poly([[50,35],[62,35],[56,43]],ink);poly([[53,36],[59,36],[56,40]],gold)
    poly([[30,10],[55,1],[83,10],[56,20]],ink)
    poly([[35,10],[55,3],[77,10],[56,17]],'#554994')
    const swing=Math.round(2*Math.sin(frame*Math.PI/8))
    line(55,8,82,11,ink,2);line(82,11,82+swing,25,ink,2);box(80+swing,21,6,10,gold);line(55,8,82,11,gold);line(82,11,82+swing,24,gold)
  }else if(kind==='music'){
    // Portable cassette stereo
    box(38,7,36,13,'#7061bc',ink,2);rect(42,11,28,6,ink);rect(44,13,24,5,'#d387f8')
    for(let j=0;j<4;j++)box(35+6*j,15,6,5,j?'#8a6ede':'#ff396e')
    box(24,18,64,32,'#6756af',ink,2)
    rect(26,20,59,25,'#b8ccf4');rect(26,20,59,2,milk)
    box(45,24,22,9,'#49f5e1',ink,2)
    for(let i=0;i<5;i++){
      const h=[1,3,5,3,2,4,3,2][(frame+3*i)%8]
      rect(49+3*i,31-h,2,h,ink)
    }
    box(46,35,20,10,'#ff719e',ink,2)
    for(const x of [36,76]){
      const beat=frame%4===1?1:0
      oval(x,35,9,10,ink);oval(x,35,7,8,'#7564c4');oval(x,35,6,6,ink);oval(x,35,3+beat,3+beat,'#ffdf45')
      rect(x-1,33,2,2,milk)
    }
    for(const x of [52,60])oval(x,39,2,2,ink)
    for(const [x,base] of [[17,32],[92,22]]){
      const y=base+Math.round(3*Math.sin((frame+(x===17?4:0))*Math.PI/8))
      oval(x,y,3,3,ink);rect(x+1,y-10,2,10,ink);rect(x+1,y-10,6,3,ink);rect(x-1,y-1,3,3,gold)
    }
  }else{
    // Open dictionary
    poly([[26,25],[54,32],[84,24],[84,47],[56,55],[26,48]],ink)
    poly([[28,27],[54,34],[82,26],[82,46],[56,53],[28,46]],'#e43980')
    for(const sign of [-1,1]){
      const shape=(list,fill)=>poly(list.map(([x,y])=>[56+x*sign,y]),fill)
      shape([[0,28],[10,23],[25,23],[25,45],[10,46],[0,51]],ink)
      shape([[1,30],[10,25],[23,25],[23,44],[10,44],[1,49]],'#ffc682')
      shape([[1,30],[10,25],[23,25],[23,40],[10,40],[1,45]],milk)
      for(let j=0;j<3;j++)line(56+6*sign,33+4*j,56+19*sign,30+4*j,'#c48169')
    }
    const page=frame%24
    if(page>=10&&page<=16){
      const offset=[21,16,8,0,-8,-16,-21][page-10]
      const edge=11+Math.ceil(Math.abs(offset)*.6)
      poly([[56,28],[56+offset,edge],[56+offset,edge+20],[56,46]],ink)
      if(offset)poly([[56,30],[56+offset-Math.sign(offset),edge+2],[56+offset-Math.sign(offset),edge+19],[56,45]],offset>0?milk:'#ffdda2')
    }
    g.save();g.translate(0,Math.round(1.6*Math.sin(frame*Math.PI/8)))
    box(42,3,28,25,gold,ink,2);rect(46,5,20,2,'#fff898')
    poly([[50,25],[62,25],[50,34]],ink);poly([[52,25],[59,25],[52,30]],gold)
    ;['01110','11011','00011','00110','00100','00000','00100'].forEach((row,y)=>[...row].forEach((v,x)=>{if(v==='1')rect(49+x*3,8+y*2,3,2,ink)}))
    g.restore()
  }
}
function trophy(c,frame){
  const {rect,star,poly,box,oval,line}=palette(c)
  c.getContext('2d').clearRect(0,0,c.width,c.height)
  const amber='#f58a26',bright='#fff9ab',orange='#d65634'
  oval(68,79,41,4,'#35218d')
  // Sparkles and scattered paper confetti around the cup.
  for(const [x,y,r] of [[15,33,3],[38,10,2],[107,45,3],[118,24,4],[25,62,2],[89,8,2],[96,67,2],[48,53,2],[58,6,1],[9,52,1],[126,58,1]])star(x,y,r)
  for(let n=0;n<28;n++){
    const x=(n*31%49)+(n%2?87:1),y=8+(n*19+frame*2)%64
    line(x,y,x+(n%3-1)*2,y+2,['#ff87c3','#6effdc',gold,'#ab9eff'][n%4],2)
  }
  for(const flip of [false,true]){
    const segments=[[51,22],[36,22],[36,32],[40,39],[46,43],[56,45]]
    for(const [size,col] of [[8,ink],[5,amber],[3,gold]]){
      for(let j=1;j<segments.length;j++){
        const [x,y]=segments[j-1],[u,v]=segments[j],d=Math.floor(size/2)
        line((flip?136-x:x)-d,y-d,(flip?136-u:u)-d,v-d,col,size)
      }
    }
  }
  rect(61,50,14,16,ink);rect(63,50,10,15,amber);rect(64,54,5,11,gold)
  box(54,61,28,8,amber,ink,2);rect(58,63,18,2,bright)
  box(48,67,40,12,'#623568',ink,2);rect(51,69,34,2,'#ac6baf')
  box(59,69,18,8,gold);rect(62,72,12,2,amber)
  poly([[43,17],[93,17],[91,35],[87,44],[77,53],[60,53],[50,45],[45,35]],ink)
  poly([[45,17],[91,17],[89,35],[85,43],[76,51],[61,51],[52,44],[47,34]],orange)
  poly([[45,17],[88,17],[86,35],[82,42],[74,49],[60,49],[51,42],[47,34]],amber)
  poly([[45,17],[83,17],[80,35],[75,41],[63,46],[55,43],[49,36]],gold)
  box(40,13,57,9,amber,ink,2);rect(42,15,53,3,gold);rect(45,15,26,2,bright)
  rect(50,23,4,10,bright);rect(53,33,3,4,bright)
  const points=[[68,23],[71,30],[79,30],[73,35],[75,43],[68,39],[61,43],[63,35],[57,30],[65,30]]
  poly(points,orange)
  poly(points.map(([x,y])=>[68+(x-68)*.66,34+(y-34)*.66]),bright)
  star(90,16,sparkle(4,frame),'#fff');star(44,34,sparkle(2,frame+4))
}
function cat(c,frame,flying=false){
  const {g,rect,oval,line,poly,box,star}=palette(c)
  g.clearRect(0,0,c.width,c.height)
  const orange='#ff933a',stripe='#db4b33',linen='#ffd87c',shadow='#d97336'
  if(!flying)oval(38,61,24,3,'#9154b5')
  // Open sack and a restless striped tail behind it.
  const wag=Math.round(3*Math.sin(frame*Math.PI/12))
  for(const [w,col] of [[8,ink],[4,orange]]){
    const d=w/2
    line(54-d,51-d,66-d,45-d,col,w)
    line(66-d,45-d,68+wag-d,34-d,col,w)
    line(68+wag-d,34-d,64+wag-d,30-d,col,w)
  }
  rect(65+wag,35,5,2,stripe)
  oval(37,34,23,7,ink);oval(37,34,21,5,shadow)
  g.save()
  const step=flying?30:frame%48
  g.translate(0,[9,8,7,4,1,-1,0][step]??(step>=42?(step-41)*1.5:0))
  const head=(d,col)=>poly([[17+d,26],[18+d,6+d],[22+d,6+d],[30,12+d],[44,12+d],[52-d,6+d],[56-d,6+d],[57-d,26],[52-d,34],[42,38],[30,38],[22+d,33]],col)
  head(0,ink);head(2,orange)
  poly([[22,11],[27,15],[22,18]],'#ff6c88');poly([[52,11],[47,15],[52,18]],'#ff6c88')
  for(const x of [31,36,41])rect(x,14,2,x===36?6:4,stripe)
  for(const x of [28,46]){
    if(step===21||step===22)rect(x-4,24,8,2,ink)
    else{
      oval(x,24,5,5,milk)
      const gaze=x+(step>28?1:-1)
      oval(gaze,24,3,4,ink);rect(gaze-1,21,2,2,'white')
    }
    rect(x-3,30,6,2,'#ff6160')
  }
  for(const side of [-1,1]){
    line(37+side*14,26,37+side*23,24,ink)
    line(37+side*14,28,37+side*23,30,ink)
    oval(37+side*2,30,3,3,milk)
  }
  rect(35,27,5,2,ink);rect(36,29,3,1,ink)
  g.restore()
  poly([[18,34],[56,34],[54,41],[60,51],[57,60],[49,63],[22,63],[15,59],[14,51],[20,41]],ink)
  poly([[21,36],[53,36],[51,41],[57,52],[55,58],[49,61],[23,61],[17,58],[17,51],[23,41]],shadow)
  poly([[22,37],[50,37],[47,41],[53,52],[48,58],[21,58],[18,55],[20,49],[26,40]],linen)
  box(16,34,42,8,'#a06bf9',ink,2);rect(19,36,35,1,'#e1c4ff')
  for(const x of [24,49]){
    oval(x,36,5,4,ink);oval(x,36,3,2,milk);rect(x,36,1,3,'#ffae79')
  }
  ;['11110','10011','00011','00110','00100','00000','00100'].forEach((row,y)=>[...row].forEach((p,x)=>{if(p==='1')rect(32+x*2,44+y*2,2,2,ink)}))
  star(8,16,sparkle(3,frame),milk);star(65,9,sparkle(3,frame+4),gold);star(8,40,sparkle(2,frame+2),gold)
}
// The server owns both deadlines. A projector joining late draws the current frame.
export function flyCat(stage,{until,duration},offset){
  const trail=stage.querySelector('.flight-trail'),parcel=stage.querySelector('.flying-cat')
  const sender=stage.querySelector('.sender .pal'),receiver=stage.querySelector('.receiver .pal')
  const {g,rect,star}=palette(trail)
  const colors=['#ff6599','#ffad50',gold,'#69ffe7','#98adff']
  const clamp=x=>Math.max(0,Math.min(1,x))
  const pulse=x=>Math.sin(Math.PI*clamp(x))
  function drawFlight(){
    if(!stage.isConnected)return
    const time=still.matches?1:clamp(1-(until-Date.now()-offset)/duration)
    // Keep square pixels and a shared curve for the parcel, the route and the wake.
    const aspect=stage.clientWidth/stage.clientHeight
    const h=270,w=Math.round(h*aspect)
    if(trail.width!==w||trail.height!==h){trail.width=w;trail.height=h}
    g.clearRect(0,0,w,h)
    const unit=Math.min(w,h)
    const x=t=>w*(.2+.6*t)
    const y=t=>h*.69-unit*.24-(h*.42-unit*.24)*4*t*(1-t)
    const t=clamp((time-.12)/.65)
    const beat=Math.floor(24*time)
    for(let i=1;i<32;i++){
      const u=i/32
      if(i%4===0)star(x(u),y(u),sparkle(3,beat+i),gold)
      else rect(x(u)-1,y(u)-1,3,3,'#fff9e6bb')
    }
    // The ribbons taper to sparks as the cat reaches the other team.
    const end=(time-.12)/.65
    for(let px=Math.ceil(x(Math.max(0,end-.39)));px<x(t);px++){
      const u=(px/w-.2)/.6,weight=clamp(1-(end-u)/.39)
      const stripe=Math.ceil(weight*3)
      g.globalAlpha=Math.min(1,weight*2)
      colors.forEach((col,i)=>rect(px,y(u)+(i-2)*stripe,1,stripe,col))
    }
    g.globalAlpha=1
    for(let i=0;i<24;i++){
      const u=end-.07-i*.017
      if(u<=0||u>=1)continue
      const spread=(i%2?1:-1)*(8+(i*7%11))
      star(x(u),y(u)+spread,sparkle(2,beat+i),i%3?milk:gold)
    }
    // Two small showers of stars at takeoff and touchdown.
    for(const side of [0,1]){
      const p=clamp((time-(side ? .77 : .12))/.22)
      if(p===0||p===1)continue
      for(let i=0;i<18;i++){
        const angle=i*Math.PI/9,radius=unit*(.06+(1-(1-p)**2)*(.1+(i%3)*.035))
        star(x(side)+Math.cos(angle)*radius,y(side)+Math.sin(angle)*radius+10*p*p,
          Math.ceil((1-p)*5),i%2?milk:colors[i%5])
      }
    }
    const takeoff=pulse(time/.12),land=pulse((time-.77)/.09)
    const bounce=pulse((time-.86)/.12)
    sender.style.transform=`translateY(${8*takeoff-16*pulse((time-.12)/.18)}%)`
    receiver.style.transform=`translateY(${9*land-10*bounce}%)`
    parcel.style.left=x(t)/w*100+'%'
    parcel.style.top=(y(t)+unit*(.021*(takeoff+land)-.025*bounce))/h*100+'%'
    const tilt=18*Math.sin(t*2*Math.PI),squash=.13*(takeoff+land)
    const zoom=1+.22*Math.sin(t*Math.PI)
    parcel.style.transform=`translate(-50%,-50%) rotate(${tilt}deg) scale(${zoom+squash},${zoom-squash})`
    cat(parcel,beat,true)
    if(time<1)requestAnimationFrame(drawFlight)
  }
  drawFlight()
}
// A low-resolution sunset. Cache the skyline, repaint just the moving lights and stars.
function sunset(){
  const c=document.createElement('canvas')
  c.width=480;c.height=270
  const {g,rect,star,poly,oval,line}=palette(c)
  let seed=783
  const random=n=>Math.floor((seed=seed*16807%2147483647)/2147483647*n)
  const sky=g.createLinearGradient(0,0,0,270)
  for(const [at,color] of [[0,'#191250'],[.35,'#38229b'],[.62,'#7943db'],[.77,'#d668ea'],[.87,'#ff949a'],[1,'#ffce87']])sky.addColorStop(at,color)
  rect(0,0,480,270,sky)
  const stars=[],lights=[]
  for(let i=0;i<470;i++){
    const x=random(480),y=random(216)
    if(i%11===0)stars.push([x,y,random(24)])
    else rect(x,y,1,1,['#ffffff90','#ffc8ebbb','#b0c1ffac'][i%3])
  }
  for(const [x,y] of [[18,34],[349,21],[128,162],[28,189],[322,155],[457,113],[405,176],[155,80]])star(x,y,2,'#ffe898')
  // Striped sun, long wisps of cloud and a ridge catching the last light.
  for(let dy=-33;dy<=33;dy++){
    const r=Math.round(Math.sqrt(33*33-dy*dy))
    if(dy<-9||(dy+10)%6<4)rect(387-r,213+dy,2*r+1,1,dy<-9?'#fff9b4':dy<5?'#ffde87':'#ffb074')
  }
  for(let n=0;n<24;n++){
    const x=random(500)-12,y=154+random(73)
    for(let i=0;i<7;i++)rect(x+random(50)-25,y+random(5),7+random(28),1+random(2),n%3?'#ffc2e449':'#bc83fd55')
  }
  for(let layer=0;layer<2;layer++){
    let x=-30,y=232
    while(x<480){
      const u=x+18+random(42),v=206+layer*16+random(14)
      poly([[x,y],[u,v],[u+40,248],[x,250]],layer?'#8050c5':'#b05add')
      poly([[x,y],[u,v],[u-7,v+9],[u-8,v+6],[x,242]],layer?'#9755d2':'#df80e6')
      x=u+10;y=v+10
    }
  }
  for(let n=0;n<11;n++){
    const x=n*48-15,y=232+random(10)
    for(let i=0;i<11;i++){
      const r=random(8)+5,u=x+i*5,v=y+random(9)
      oval(u,v,r,r,'#ffa0be');oval(u,v+2,r,r,'#d983e5')
    }
  }
  for(let layer=0;layer<3;layer++){
    const [main,side,top]=[['#7247bf','#944bcd','#efa4ea'],['#472f96','#673eb6','#c27af3'],['#251e61','#3c287f','#8358df']][layer]
    for(let x=-3;x<480;){
      const w=6+random(13),h=10+random(34-layer*7)+(x<30||x>440?13:0)
      const y=263-h+layer*6
      rect(x,y,w,270-y,main);rect(x,y,w,1,top);rect(x,y+1,3,270-y,side)
      if(random(3)===0){
        rect(x+2,y-3,w-4,3,main);rect(x+2,y-3,w-4,1,top)
        line(x+4,y-3,x+4,y-10,main);lights.push([x+4,y-10,random(16)])
      }
      for(let j=y+3;j<270;j+=4)for(let i=x+2;i<x+w-2;i+=4){
        if(random(4)===0)continue
        rect(i,j,2,2,[side,side,'#ffc079','#ff95cb','#93b3fd'][random(5)])
      }
      x+=w+random(4)
    }
  }
  // Two illuminated radio masts.
  for(const [x,y] of [[11,192],[463,187]]){
    line(x,y,x,y+63,'#30226f',2)
    for(let i=0;i<5;i++){
      line(x-i,y+16+i*10,x+i+2,y+26+i*10,'#332671')
      line(x+i+1,y+16+i*10,x-i-1,y+26+i*10,'#332671')
      rect(x-i-1,y+16+i*10,2*i+4,2,'#332671')
    }
    rect(x-3,y+10,8,4,'#37236d');rect(x-2,y+11,6,1,'#ffb67e');lights.push([x,y,0])
  }
  return {c,stars,lights}
}
// A small airship crosses the skyline. Its propeller has four distinct frames.
function airship(c,frame){
  const {g,oval,poly,rect,line}=palette(c)
  g.save()
  g.translate(393+Math.round(Math.cos(frame*Math.PI/48)*32),207+Math.round(3*Math.sin(frame*Math.PI/16)))
  poly([[10,-4],[17,-10],[22,-10],[20,-1],[22,9],[17,9],[10,4]],ink)
  poly([[10,-3],[17,-9],[21,-9],[19,0],[21,8],[17,8],[10,3]],'#eb305e')
  rect(-7,6,14,6,ink);rect(-6,7,12,4,'#7f83d9')
  rect(-5,8,2,2,'#9bfff1');rect(-2,8,2,2,'#9bfff1');rect(1,8,2,2,'#ffec99')
  oval(0,0,18,8,ink);oval(0,0,17,7,'#938cda')
  oval(-1,-1,16,6,'#e1daff');oval(-3,-2,13,5,'#fff5cf')
  rect(-9,-5,9,1,'white');rect(-12,-4,3,1,'white')
  line(-7,-3,-4,2,'#ff3217',2);line(0,-3,-3,2,'#da2017',2)
  rect(9,-3,2,5,'#a39cdd');rect(18,-1,6,3,ink)
  const blade=[4,2,0,3][frame%4]
  rect(23,-blade,2,2*blade+1,ink);rect(23,0,2,1,'#ffb347')
  rect(-1,-9,2,1,frame%8<3?'#ffee99':'#eb305e')
  g.restore()
}
let skyline
function city(c,frame){
  skyline??=sunset()
  const {g,star,line,rect}=palette(c)
  g.drawImage(skyline.c,0,0)
  for(const [x,y,d] of skyline.stars){
    const t=(frame+d)%24
    star(x,y,t<3?2:t<10?1:0,t<10?milk:'#c8abff')
  }
  for(const [x,y,d] of skyline.lights){
    if((frame+d)%16<5)star(x,y,1,'#ff8490')
    else rect(x,y,1,1,'#b93887')
  }
  for(const [x,y,offset] of [[475,28,0],[114,126,37],[418,102,65]]){
    const t=(frame+offset)%96
    if(t>16)continue
    const u=x-t*5,v=y+2*t
    line(u,v,u+25,v-10,'#dba5ff88');line(u,v,u+10,v-4,'#fffdae');star(u,v,1)
  }
  airship(c,frame)
}
const still=matchMedia('(prefers-reduced-motion: reduce)')
let frame=0,clock
function draw(c){
  const kind=c.dataset.art
  if(kind==='sky')scene(c,frame)
  else if(kind==='city')city(c,frame)
  else if(kind==='cat')cat(c,frame)
  else if(kind==='power')drawPower(palette(c),c.dataset.effect,frame)
  else if(kind==='trophy')trophy(c,frame)
  else tile(c,kind,frame)
}
function animate(){
  const canvases=document.querySelectorAll('main canvas[data-art],dialog[open] canvas[data-art]')
  if(document.hidden||still.matches||!canvases.length){
    clearInterval(clock);clock=null
    if(still.matches){frame=0;canvases.forEach(draw)}
    return
  }
  frame=(frame+1)%96
  const dialog=document.querySelector('dialog[open]')
  for(const canvas of canvases){
    if(dialog&&!dialog.contains(canvas))continue
    const rect=canvas.getBoundingClientRect()
    if(rect.height&&rect.bottom>0&&rect.top<innerHeight)draw(canvas)
  }
}
export function paint(target){
  const canvases=target.querySelectorAll('canvas[data-art]')
  canvases.forEach(draw)
  if(!clock&&canvases.length&&!document.hidden&&!still.matches)clock=setInterval(animate,125)
}
document.addEventListener('visibilitychange',()=>document.hidden?animate():paint(document))
still.addEventListener('change',()=>still.matches?animate():paint(document))
