// Геометрия и алгоритмы отрисовки адаптированы из комплекта «Взлёт для кураторов» v20.
// Этот модуль и планы доступны только после входа в кабинет.
export async function mount(node,mode,request,E){
const {plans,walls19}=['atlas','hall'].includes(mode)?await request('shift/plans.json'):{plans:{}}
if(!node.isConnected)return
const $=id=>node.querySelector('#'+id)
let observer,stopPlayback=()=>{},key='Территория',full=false,spin=false,hall19='А',floor19='1'
// Pinch is delivered as Ctrl+wheel in Chromium and a gesture in Safari.
function trackpad(canvas,scale){
  let previous=0
  canvas.addEventListener('wheel',e=>{
    if(!e.deltaY||e.shiftKey)return
    e.preventDefault()
    if(previous)return
    const unit=e.deltaMode===1?16:e.deltaMode===2?canvas.clientHeight:1
    scale(Math.exp(-e.deltaY*unit*(e.ctrlKey ? .009 : .0015)))
  },{passive:false})
  canvas.addEventListener('gesturestart',e=>{e.preventDefault();previous=e.scale||1},{passive:false})
  canvas.addEventListener('gesturechange',e=>{
    e.preventDefault()
    if(e.scale>0){scale(e.scale/(previous||1));previous=e.scale}
  },{passive:false})
  canvas.addEventListener('gestureend',e=>{e.preventDefault();previous=0},{passive:false})
}
function campus(){
node.innerHTML=`<section class="sh-campus"><div class="sh-controls" id="levels"><button id="m1">1 этаж</button><button id="m2">2 этаж</button><button id="m3">3 этаж</button><button id="m4">По слоям</button><button id="m0">Обзор</button></div><div class="sh-controls"><select id="building" aria-label="Корпус"><option>Зелёный корпус</option><option>Синий корпус</option></select><button id="top">Вид сверху</button><button id="iso">3D вид</button><button id="minus">−</button><button id="plus">+</button><button id="reset">Сброс</button></div><select id="target" aria-label="Помещение" style="width:100%;margin-bottom:10px"><option value="">Показать весь этаж</option></select><div class="sh-controls" id="quick"></div><canvas id="view" aria-label="Вращаемая объёмная схема кампуса"></canvas><div id="info"></div><small>Красные отметки включают служебные двери.</small></section>`
const c=$('view'),g=c.getContext('2d');let angle=-.55,tilt=.85,zoom=1,blue=false,selected='',faces=[],labels=[],hits=[],W,H,S;const rooms=[["108", 3.227272727272727, 0.0, 6.159090909090909, 6.840909090909091], ["Гардероб", 9.386363636363637, 1.3863636363636365, 3.1136363636363638, 3.6818181818181817], ["Туалет", 9.386363636363637, 5.068181818181818, 3.1136363636363638, 1.7727272727272727], ["Ресепшен", 12.659090909090908, 3.75, 1.7727272727272727, 2.5], ["Лифт", 15.25, -1.9772727272727273, 2.4318181818181817, 2.0454545454545454], ["Вход", 12.636363636363637, 0.0, 2.772727272727273, 2.4318181818181817], ["Чемоданная", 17.0, 0.0, 6.795454545454546, 6.295454545454546], ["107", 0.0, 8.227272727272727, 6.840909090909091, 3.090909090909091], ["Учебный класс", 0.0, 11.318181818181818, 6.840909090909091, 6.159090909090909], ["Чайная", 0.0, 17.477272727272727, 8.227272727272727, 6.25], ["101", 16.954545454545453, 9.386363636363637, 6.840909090909091, 3.090909090909091], ["102", 16.954545454545453, 12.477272727272727, 6.840909090909091, 3.1136363636363638], ["106", 8.227272727272727, 16.954545454545453, 3.090909090909091, 6.7727272727272725], ["105", 11.318181818181818, 16.954545454545453, 3.090909090909091, 6.7727272727272725], ["104", 14.409090909090908, 16.954545454545453, 3.0681818181818183, 6.7727272727272725], ["103", 17.477272727272727, 16.954545454545453, 3.090909090909091, 6.7727272727272725], ["Лестница 1", 0.0, 0.0, 3.227272727272727, 6.840909090909091], ["Лестница 2", 20.568181818181817, 16.954545454545453, 3.227272727272727, 6.7727272727272725], ["Атриум", 6.840909090909091, 6.840909090909091, 10.113636363636363, 10.113636363636363]],walls=[[0.0, 0.0, 14.0, 0.12], [15.090909090909092, 0.0, 2.9318181818181817, 0.12], [19.136363636363637, 0.0, 4.659090909090909, 0.12], [0.0, 23.727272727272727, 22.136363636363637, 0.12], [23.204545454545453, 23.727272727272727, 0.5909090909090909, 0.12], [0.0, 0.0, 0.12, 5.0], [0.0, 6.090909090909091, 0.12, 0.8409090909090909], [0.0, 8.090909090909092, 0.12, 15.636363636363637], [23.795454545454547, 0.0, 0.12, 15.704545454545455], [23.795454545454547, 16.795454545454547, 0.12, 0.9318181818181818], [23.795454545454547, 18.772727272727273, 0.12, 4.954545454545454], [3.227272727272727, 0.0, 0.12, 6.840909090909091], [9.386363636363637, 0.0, 0.12, 6.840909090909091], [12.5, 0.0, 0.12, 3.1136363636363638], [12.5, 3.8636363636363638, 0.12, 2.977272727272727], [9.386363636363637, 1.3863636363636365, 1.9545454545454546, 0.12], [12.0, 1.3863636363636365, 0.5, 0.12], [9.386363636363637, 5.068181818181818, 3.1136363636363638, 0.12], [0.0, 6.840909090909091, 2.0454545454545454, 0.12], [3.1363636363636362, 6.840909090909091, 3.9318181818181817, 0.12], [7.840909090909091, 6.840909090909091, 2.5454545454545454, 0.12], [11.136363636363637, 6.840909090909091, 1.3636363636363635, 0.12], [12.5, 6.840909090909091, 3.159090909090909, 0.12], [16.84090909090909, 6.840909090909091, 0.11363636363636363, 0.12], [12.636363636363637, 0.0, 0.12, 2.4318181818181817], [15.409090909090908, 0.0, 0.12, 2.4318181818181817], [12.636363636363637, 2.4318181818181817, 1.25, 0.12], [15.068181818181818, 2.4318181818181817, 0.3409090909090909, 0.12], [16.954545454545453, 0.0, 0.12, 4.113636363636363], [16.954545454545453, 5.2272727272727275, 0.12, 5.613636363636363], [16.954545454545453, 11.613636363636363, 0.12, 2.4318181818181817], [16.954545454545453, 14.795454545454545, 0.12, 0.7954545454545454], [16.954545454545453, 6.295454545454546, 1.8636363636363635, 0.12], [19.545454545454547, 6.295454545454546, 1.4772727272727273, 0.12], [21.772727272727273, 6.295454545454546, 2.022727272727273, 0.12], [16.954545454545453, 9.386363636363637, 6.840909090909091, 0.12], [16.954545454545453, 12.477272727272727, 6.840909090909091, 0.12], [16.954545454545453, 15.590909090909092, 6.840909090909091, 0.12], [0.0, 8.227272727272727, 6.840909090909091, 0.12], [0.0, 11.318181818181818, 6.840909090909091, 0.12], [0.0, 17.477272727272727, 6.909090909090909, 0.12], [8.136363636363637, 17.477272727272727, 0.09090909090909091, 0.12], [6.840909090909091, 8.227272727272727, 0.12, 0.9090909090909091], [6.840909090909091, 9.886363636363637, 0.12, 3.159090909090909], [6.840909090909091, 14.136363636363637, 0.12, 0.45454545454545453], [6.840909090909091, 15.681818181818182, 0.12, 1.7954545454545454], [8.227272727272727, 16.954545454545453, 0.9090909090909091, 0.12], [9.977272727272727, 16.954545454545453, 2.8181818181818183, 0.12], [13.636363636363637, 16.954545454545453, 1.5454545454545454, 0.12], [16.0, 16.954545454545453, 2.8863636363636362, 0.12], [19.727272727272727, 16.954545454545453, 0.9772727272727273, 0.12], [21.568181818181817, 16.954545454545453, 2.227272727272727, 0.12], [8.227272727272727, 16.954545454545453, 0.12, 6.7727272727272725], [11.318181818181818, 16.954545454545453, 0.12, 6.7727272727272725], [14.409090909090908, 16.954545454545453, 0.12, 6.7727272727272725], [17.477272727272727, 16.954545454545453, 0.12, 6.7727272727272725], [20.568181818181817, 16.954545454545453, 0.12, 6.7727272727272725], [6.295454545454546, 0.0, 0.12, 3.1363636363636362], [6.295454545454546, 4.363636363636363, 0.12, 2.477272727272727], [4.863636363636363, 4.4772727272727275, 0.12, 2.3636363636363638], [3.227272727272727, 4.4772727272727275, 0.6363636363636364, 0.12], [4.5227272727272725, 4.4772727272727275, 0.45454545454545453, 0.12], [5.636363636363637, 4.4772727272727275, 1.3181818181818181, 0.12], [8.795454545454545, 4.4772727272727275, 0.5909090909090909, 0.12]],doors=[[14.0, 0.0, 1.0909090909090908, 0.12], [18.022727272727273, 0.0, 1.1136363636363635, 0.12], [22.136363636363637, 23.727272727272727, 1.0681818181818181, 0.12], [0.0, 5.0, 0.12, 1.0909090909090908], [0.0, 6.931818181818182, 0.12, 1.1590909090909092], [23.795454545454547, 15.704545454545455, 0.12, 1.0909090909090908], [23.795454545454547, 17.727272727272727, 0.12, 1.0454545454545454], [12.5, 3.1136363636363638, 0.12, 0.75], [11.340909090909092, 1.3863636363636365, 0.6590909090909091, 0.12], [2.0454545454545454, 6.840909090909091, 1.0909090909090908, 0.12], [7.068181818181818, 6.840909090909091, 0.7727272727272727, 0.12], [10.386363636363637, 6.840909090909091, 0.75, 0.12], [15.659090909090908, 6.840909090909091, 1.1818181818181819, 0.12], [13.886363636363637, 2.4318181818181817, 1.1818181818181819, 0.12], [16.954545454545453, 4.113636363636363, 0.12, 1.1136363636363635], [16.954545454545453, 10.840909090909092, 0.12, 0.7727272727272727], [16.954545454545453, 14.045454545454545, 0.12, 0.75], [18.818181818181817, 6.295454545454546, 0.7272727272727273, 0.12], [21.022727272727273, 6.295454545454546, 0.75, 0.12], [6.909090909090909, 17.477272727272727, 1.2272727272727273, 0.12], [6.840909090909091, 9.136363636363637, 0.12, 0.75], [6.840909090909091, 13.045454545454545, 0.12, 1.0909090909090908], [6.840909090909091, 14.590909090909092, 0.12, 1.0909090909090908], [9.136363636363637, 16.954545454545453, 0.8409090909090909, 0.12], [12.795454545454545, 16.954545454545453, 0.8409090909090909, 0.12], [15.181818181818182, 16.954545454545453, 0.8181818181818182, 0.12], [18.886363636363637, 16.954545454545453, 0.8409090909090909, 0.12], [20.704545454545453, 16.954545454545453, 0.8636363636363636, 0.12], [6.295454545454546, 3.1363636363636362, 0.12, 1.2272727272727273], [3.8636363636363638, 4.4772727272727275, 0.6590909090909091, 0.12], [4.9772727272727275, 4.4772727272727275, 0.6590909090909091, 0.12], [6.954545454545454, 4.4772727272727275, 1.8409090909090908, 0.12]];let mode=1
const modes=['Весь корпус','1 этаж','2 этаж','3 этаж','По слоям']
function switchTo(i){
 mode=i;selected='';$('target').value='';angle=-.52;tilt=i===4?.31:i===0?.56:.85;zoom=1
 $('quick').style.display=i===1?'flex':'none'
 $('target').style.display=i===1?'block':'none'
 for(let j=0;j<5;j++)$('m'+j).setAttribute('aria-pressed',String(j===i))
 $('info').textContent=''
 draw()
}
for(let j=0;j<5;j++)$('m'+j).onclick=()=>switchTo(j)
function gallery(z,f,accent){
 const slab='e3ded2',trim='ffffff',steel='627880'
 function strip(x,y,dx,dy,count){
 for(let j=0;j<count;j++){
 let a=x+j*dx,b=y+j*dy,w=dx||.09,h=dy||.09
 box(a,b,z,w,h,.14,trim)
 box(a,b,z+1.06,w,h,.065,steel)
 box(a,b,z,.065,.065,1.1,steel)
 let p=[[a,b,z+.14],[a+dx,b+dy,z+.14],[a+dx,b+dy,z+1.06],[a,b,z+1.06]]
 face(p,'rgba(107,183,201,.33)')
 }}
 for(let j=0;j<16;j++){
 for(let y of [4,17])box(4+j,y,z-.32,1,3,.32,slab)
 if(j<10)for(let x of [4,17])box(x,7+j,z-.32,3,1,.32,slab)
 for(let t of [4,19.86]){
 box(4+j,t,z,1,.14,1.34,j%3===0?accent:trim)
 box(t,4+j,z,.14,1,1.34,j%3===0?accent:trim)
 }}
 for(let v of [7,17]){strip(7,v,1,0,10);strip(v,7,0,1,10)}
 for(let [x,y] of [[.7,.8],[20,19.5]]){
 box(x,y,z-.28,3.4,4,.28,'f5f4ed');box(x<10?1.5:19.5,y<10?4.8:17,z-.28,2.8,2.6,.28,slab)
 for(let j=0;j<9;j++)box(x+.2,y+.2+j*.37,z,1.5,.37,.11*(j+1),'cbd3d5')
 box(x+1.85,y,z,.12,3.8,1.6,accent)
 box(x+2.35,y+2,z,.6,.6,.65,trim)
 box(x+2.25,y+1.9,z+.65,.8,.8,.9,'56865f')
 }
 box(15.25,-2,z,2.44,2,2.55,'a7c7d0')
 box(15.25,0,z,2.44,.15,2.6,accent)
 for(let x of [15.65,16.53])box(x,.15,z,.84,.08,2.22,'9faeb3')
 box(15.25,.1,z-.32,2.44,3.9,.32,slab)
 if(mode===2||mode===3){
 for(let [n,x,y] of [['Лифт',16.5,1.3],['Лестница 1',2,3],['Лестница 2',21,21],['Галерея',12,5.5],['Атриум ↓',12,12]])labels.push({n,p:proj([x,y,z+1])})
 }
}

function proj(p){let [x,y,z]=p;z-=mode===4?13:mode===0?4:0;let loc=rooms.find(t=>t[0]===selected);x-=loc?loc[1]+loc[3]/2:12;y-=loc?loc[2]+loc[4]/2:12;let u=x*Math.cos(angle)-y*Math.sin(angle),v=x*Math.sin(angle)+y*Math.cos(angle);return [W/2+u*S,H/2+(v*Math.sin(tilt)-z*Math.cos(tilt))*S,v*Math.cos(tilt)+z*Math.sin(tilt)]}function face(p,col){let q=p.map(proj);faces.push({q,col,d:(Math.max(...p.map(v=>v[2]))<=0?-200:Math.max(...p.map(v=>v[2]))<=.07?-100:0)+q.reduce((a,b)=>a+b[2],0)/q.length})}function box(x,y,z,w,h,d,col){let p=[[x,y,z],[x+w,y,z],[x+w,y+h,z],[x,y+h,z],[x,y,z+d],[x+w,y,z+d],[x+w,y+h,z+d],[x,y+h,z+d]];for(let [ids,k] of [[[0,1,5,4],.82],[[1,2,6,5],.72],[[2,3,7,6],.82],[[3,0,4,7],.72],[[4,5,6,7],1]]){let rgb=col.match(/\w\w/g).map(v=>Math.round(parseInt(v,16)*k));face(ids.map(i=>p[i]),`rgb(${rgb})`)}}function table(x,y,w=1.3,h=.8){box(x,y,0,w,h,.12,'b8b8b8');box(x,y,.58,w,h,.12,'ffffff');box(x+.1,y+.1,.12,.12,.12,.46,'dddddd');box(x+w-.22,y+h-.22,.12,.12,.12,.46,'dddddd')}function chair(x,y,col='ffffff'){box(x,y,0,.42,.42,.38,col);box(x,y+.34,.38,.42,.08,.36,col)}function sofa(x,y,w,h,col){box(x,y,0,w,h,.45,col);box(x,y,.45,w,.15,.38,col)}function classroom(x,y,w,h){for(let i=0;i<Math.floor(w/1.5);i++)for(let j=0;j<Math.floor((h-1)/1.4);j++){table(x+.3+i*1.5,y+.9+j*1.4,.8,.55);chair(x+.5+i*1.5,y+1.5+j*1.4,'a57b50')}box(x+.4,y+.2,0,w*.5,.12,1.3,'263238')}
function draw(){let r=c.getBoundingClientRect(),d=Math.min(devicePixelRatio,2);W=r.width;H=r.height;c.width=W*d;c.height=H*d;g.scale(d,d);S=Math.min(W/36,H/(mode===4?44:36))*zoom;faces=[];labels=[];hits=[];let accent=blue?'5083a5':'648d70';if(mode!==2&&mode!==3){box(0,0,-.35,23.8,23.8,.35,'d7d1c5');box(13,-2,-.35,6,2,.35,'d7d1c5');for(let [n,x,y,w,h] of rooms){let study=['101','102','Учебный класс'].includes(n)||n==='103'&&!blue,live=['103','104','105','106','107'].includes(n)&&!study&&(n!=='106'||blue);let col=n===selected?'f6c1a8':n==='Атриум'?'b3a79a':study?'cbdfe8':live?'e6d5b6':'d9e3da';box(x,y,0,w,h,.07,col);if(n==='Лифт'){
 box(x,y,.08,w,h,2.3,'b3d6dc')
 for(let j of [0,.9,1.8,2.72])box(x+j,y,0,.08,h,2.55,accent)
 box(x,y,2.48,w,h,.12,accent)
 for(let j of [.55,1.42])box(x+j,y+h,.1,.82,.08,2.1,'8d999e')
}
if(n==='Гардероб'){
 for(let j=0;j<7;j++)box(x+.25+j*.38,y+.3,.1,.32,.55,1.65,j%2?'dec09c':'c6ab88')
 box(x+.25,y+1.12,.08,2.3,.42,.45,'bf976b')
}
if(n==='Чемоданная'){
 for(let j=0;j<4;j++)box(x+.5+j*1.1,y+.5,.1,.88,.6,1,'94a9ae')
 box(x+.22,y+4.4,1,.12,1.2,.9,'21353b')
}
if(n==='Ресепшен'){for(let [u,v,W,H] of [[0,0,1.1,.38],[.91,.16,.48,.44],[1.18,.43,.4,1.95]]){box(x+u,y+v,.07,W,H,.88,accent);box(x+u,y+v,.95,W,H,.1,'eed6ac')}}if(study)classroom(x+.55,y+.45,w-.75,h-.5);if(live){for(let j=0;j<2;j++){box(x+.3+j*(w-.9),y+.4,0,.6,1.65,.42,'f5f4ed');box(x+.3+j*(w-.9),y+.4,.42,.6,.35,.12,'ffffff')}}if(n==='108'){sofa(x+.2,y+.5,.65,2.7,'ab6749');table(x+1.15,y+1.25,1.35,1);box(x+5.25,y+.45,.08,.72,2.8,.85,'fafafa');box(x+.1,y+4.62,.08,2.9,2.1,.04,'e3c9b8')}if(n==='Чайная'){for(let i=0;i<2;i++)for(let j=0;j<3;j++){let a=x+.6+i*2.7,b=y+.6+j*1.45;table(a,b,1.7,.65);chair(a+.2,b+.72);chair(a+1,b+.72)}box(x+w-.65,y+.3,0,.5,h-.6,.85,'ffffff')}if(n==='Атриум'){
for(let i=0;i<6;i++)for(let j of [0,1,2,4,5,6]){
 let u=x+2+i*.93,v=y+2.42+j*.79
 box(u,v,.08,.51,.5,.38,'fafafa');box(u,v,.46,.085,.5,.43,'fffdf8')
}
for(let j of [3.7,6.25])box(x+8.44,y+j,.09,.13,.14,.95,'425760')
box(x+8.4,y+3.1,.95,.16,3.8,2.1,'172633')
box(x+8.37,y+3.2,1.05,.03,3.6,1.9,'7399ae')
for(let a of [1.52,8.48])for(let b of [2.65,7.53])box(x+a-.18,y+b-.18,.08,.36,.36,2.7,'f3f4f1')
for(let a of [2.66,7.37])for(let b of [1.52,8.63])box(x+a-.18,y+b-.18,.08,.36,.36,2.7,'f3f4f1')
for(let j of [.8,9.1]){box(x+3,y+j,.08,4,.45,.75,'ffffff');for(let i=0;i<4;i++)box(x+3.25+i,y+j+.05,.83,.3,.3,.46,'608659')}
sofa(x+.35,y+3.3,.8,3.4,blue?'294c77':'53745e')
}
if(n==='106'&&!blue){sofa(x+.3,y+.4,1.5,.7,'9ba99c');table(x+1,y+1.7,.8,.7)}labels.push({n,p:proj([x+w*(n==='108'?.70:.5),y+h*(n==='108'?.32:.5),n==='Атриум'?1.1:1.55])})}for(let [x,y] of [[.3,.5],[21,18.3]]){let left=x<5,wall=left?x:x+2.18
box(wall,y,.1,.1,5.3,2.45,blue?'294865':'48795e')
for(let j=0;j<11;j++){
 let t=left?10-j:j,Y=y+j*.36,Z=.17*t+.1
 box(x+.12,Y,Z,1.32,.36,.17,'dae0df')
 box(x+1.4,Y,Z+.17,.045,.36,.8,'b8d7dc')
 box(x+1.4,Y,Z+.97,.06,.36,.06,'566670')
}
for(let j=0;j<2;j++)box(x+.32+j*.89,y+4.25,.1,.76,.76,.58,blue?'274667':'74977a')
box(x+1.68,y+1,.1,.43,.43,.67,'ffffff')
box(x+1.63,y+.95,.77,.53,.53,.68,'497d5a')
}for(let [x,y,w,h] of walls)box(x,y,.08,w,h,.76,'fffaf0')
for(let [x,y,w,h] of doors)box(x,y,.09,w>.2?w:.32,h>.2?h:.32,.05,'e42313')
if(mode!==1)labels=[]}
if(mode===2||mode===3)gallery(0,mode,accent)
if(mode===0||mode===4){
 let d=mode===4?13:3.85
 for(let f=1;f<=2;f++)gallery(f*d,f+1,accent)
 if(!mode)for(let x of [7,17])for(let y of [7,17])for(let j=0;j<8;j++)box(x,y,j,.26,.26,1,'fffefb')
}
faces.sort((a,b)=>a.d-b.d);for(let f of faces){g.beginPath();f.q.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fillStyle=f.col;g.fill();g.strokeStyle='#00000012';g.lineWidth=.5;g.stroke()}if(mode===1)for(let [x,y] of [[1.8,3],[22,20.8]]){
 let [u,v]=proj([x,y,3.35]);g.beginPath();g.arc(u,v,S*.32,0,Math.PI*2);g.fillStyle='#fffef1';g.fill()}
if(mode===0)labels.push({n:"1 этаж · Помещения",p:[W/2,H-22]});if(mode===4)for(let i=0;i<3;i++)labels.push({n:(i+1)+' этаж',p:[40,proj([12,12,13*i])[1]]})
g.font='600 '+Math.max(10,Math.min(14,S*.7))+'px Arial';g.textAlign='center';for(let {n,p:[x,y]} of labels.sort((a,b)=>Number(b.n===selected)-Number(a.n===selected))){if(n!==selected&&hits.some(h=>Math.abs(h.y-y)<21&&Math.abs(h.x-x)<(h.w+g.measureText(n).width+12)/2))continue;let w=g.measureText(n).width+12;g.fillStyle=n===selected?'#e42313':'#ffffffee';g.beginPath();g.roundRect(x-w/2,y-10,w,20,6);g.fill();g.fillStyle=n===selected?'white':'#263830';g.fillText(n,x,y+4);hits.push({n,x,y,w})}}
for(let [n] of rooms)$('target').add(new Option(n,n))
function choose(n){
 selected=n;$('target').value=n;if(n==='Атриум'){angle=.6;tilt=.92}zoom=n==='108'?3:n?2:1
 let desc=n==='Атриум'?'Стулья обращены к экрану между колоннами':n==='108'?'Аудитория кураторов':n==='106'&&!blue?'Кабинет психолога':['101','102'].includes(n)?'Учёба и мероприятия':n==='103'&&!blue?'Учебная аудитория':/^10/.test(n)?'Жилая комната':''
 $('info').textContent=$('building').value+' · '+(n||'1 этаж')+(desc?' · '+desc:'');draw()
}
$('target').onchange=e=>choose(e.target.value)
for(let n of ['Атриум','Вход','Гардероб','Лифт','Ресепшен','108','Чайная']){
 let b=document.createElement('button');b.textContent=n;b.onclick=()=>choose(n);$('quick').append(b)}
let pointers=new Map(),start=null;function dist(){let a=[...pointers.values()];return a.length===2?Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1]):0}c.onpointerdown=e=>{c.setPointerCapture(e.pointerId);pointers.set(e.pointerId,[e.clientX,e.clientY]);start=pointers.size===1?[e.clientX,e.clientY]:null};c.onpointermove=e=>{if(!pointers.has(e.pointerId))return;let old=pointers.get(e.pointerId),d=dist();pointers.set(e.pointerId,[e.clientX,e.clientY]);if(pointers.size===2){zoom=Math.max(.6,Math.min(3,zoom*dist()/Math.max(d,1)))}else{angle-=(e.clientX-old[0])*.009;tilt=Math.max(.25,Math.min(Math.PI/2,tilt+(e.clientY-old[1])*.007))}if(start&&Math.hypot(e.clientX-start[0],e.clientY-start[1])>5)start=null;draw()};c.onpointerup=e=>{pointers.delete(e.pointerId);if(start){let r=c.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;let hit=hits.slice().reverse().find(p=>Math.abs(p.x-x)<p.w/2&&Math.abs(p.y-y)<12);if(hit){if(mode===0)switchTo(1);else if(mode===4)switchTo(Number(hit.n[0]));else if(mode===1)choose(hit.n);else $('info').textContent=mode+' этаж · '+hit.n+' · Условное расположение'}}start=null};c.onpointercancel=e=>{pointers.delete(e.pointerId);start=null};trackpad(c,v=>{zoom=Math.max(.6,Math.min(3,zoom*v));draw()});$('building').onchange=e=>{blue=e.target.selectedIndex===1;switchTo(mode)};$('top').onclick=()=>{if(mode===4)switchTo(0);angle=0;tilt=Math.PI/2;draw()};$('iso').onclick=()=>{angle=-.55;tilt=.85;draw()};$('plus').onclick=()=>{zoom=Math.min(3,zoom*1.2);draw()};$('minus').onclick=()=>{zoom=Math.max(.6,zoom/1.2);draw()};$('reset').onclick=()=>{switchTo(mode)};observer=new ResizeObserver(draw);observer.observe(c);switchTo(1);}

function territory(){
node.innerHTML=`<section id="city17">
<div class="sh-controls"><button id="all17">Вся территория</button><button class="secondary" id="orig17">Включить 3D</button></div>
<canvas aria-label="Маршруты по территории" id="cv17"></canvas><img id="ref17" alt="" hidden>
<div class="sh-controls" id="tools17"><button id="minus17">−</button><button id="plus17">+</button><button class="secondary" id="fit17">Сброс</button><button id="pause17">Пауза</button></div>
<div id="note17" aria-live="polite"></div><h2>Куда идём?</h2><div id="buttons17"></div></section>`
const host=$('city17'),c=$('cv17'),g=c.getContext('2d'),ref=$('ref17'),note=$('note17')
ref.src='/api/shift/site.webp'
const parse=s=>s.split(' ').map(t=>t.split(',').map(Number))
const end=' 291,924 399,969 564,1024 573,1009 685,889'
const routes=[
['Зелёный → В · раздевалка','444,704 386,780 332,849 281,917 398,969 527,1019 611,1044 694,1055 812,1064 925,1066 1001,1058 1081,1045 1134,1046 1178,1025 1200,1007 1248,1011 1300,997 1370,987 1414,976 1433,955 1460,900 1490,849 1512,832 1487,816 1451,770','Мимо красного корпуса вдоль ограды к боковому входу в корпус В. Вход отмечен приблизительно.',0],
['Зелёный → главный вход','444,704 284,916'+end],
['Синий → главный вход','333,676 379,687 399,700 406,722 392,762 263,909'+end],
['Красный → главный вход','340,794 267,909'+end],
['Жёлтый → главный вход','187,782 229,786 248,800 248,825 235,862 240,885 254,907'+end],
]
const blocks=[],path=(s,h,color,name)=>blocks.push([parse(s),h,color,name])
for(let [x,y,col,n] of [[121,861,'#edbb36','Жёлтый'],[310,770,'#da554a','Красный'],[335,645,'#4479cd','Синий'],[475,674,'#39966a','Зелёный']])path([ [x-84,y+27],[x-24,y-47],[x+73,y-38],[x+84,y+17],[x+12,y+54] ].map(p=>p.join(',')).join(' '),42,col,n)
path('350,887 547,730 597,754 437,875 523,933 786,702 837,727 548,1015',39,'#faf5e8','Гимназия')
path('702,690 779,630 1065,740 1057,874 814,758 859,722 754,713',36,'#eff4fa')
path('668,872 710,828 962,965 922,1036',44,'#fff9ee')
path('1065,822 1120,754 1210,792 1190,756 1271,738 1301,813 1377,710 1426,732 1381,820 1430,796 1492,832 1441,929 1370,902 1392,984 1260,1017 1237,935 1160,1050 1096,1012 1171,911 1080,931',40,'#bcdde9','Корпус В')
path('1430,764 1472,690 1800,834 1768,904',38,'#fff9ed')
blocks.push([Array.from({length:28},(_,i)=>[1916+96*Math.cos(i*.2244),875+63*Math.sin(i*.2244)]),36,'#fdf6e8','Проживание'])
let flat=true,W,H,k,a=0,t=.78,x=1010,y=797,z=1,idx=-1,f=0,run=false,prev=0,raf,pts=new Map()
function p(X,Y,h=0){let u=X-x,v=Y-y;return [W/2+k*(u*Math.cos(a)-v*Math.sin(a)),H/2+k*((u*Math.sin(a)+v*Math.cos(a))*t-h*Math.sqrt(1-t*t))]}
function line(arr,col,w=0){g.beginPath();arr.forEach(([u,v])=>g.lineTo(u,v));if(w){g.strokeStyle=col;g.lineWidth=w;g.stroke()}else{g.closePath();g.fillStyle=col;g.fill()}}
function road(s,col,w){line(parse(s).map(q=>p(...q)),col,k*w)}
function tag(u,v,str,bg='#21374b'){g.font='bold 12px Arial';let l=g.measureText(str).width+16;g.fillStyle=bg;g.beginPath();g.roundRect(u-l/2,v-11,l,22,7);g.fill();g.fillStyle='white';g.textAlign='center';g.fillText(str,u,v+4)}
function draw(){
k=Math.min(W/2150,H/900)*z;g.fillStyle='#e2eddf';g.fillRect(0,0,W,H);g.lineCap=g.lineJoin='round'
if(flat){
const [X,Y]=p(0,0);if(ref.naturalWidth)g.drawImage(ref,X,Y,2048*k,1287*k)
}else{
for(let i=0;i<180;i++){let q=p(i*137%2140,330+i*73%175+(i*137%2140)*.055);g.beginPath();g.arc(...q,k*(10+i%18),0,7);g.fillStyle=['#bddac2','#cde4c8','#a7cbb5'][i%3];g.fill()}
road('0,943 270,1000 605,1100 873,1126 1233,1085 1577,1006 1977,959 2100,961','#94a6aa',44)
for(let s of ['0,905 339,535 771,565 1081,714 1411,665 1860,796','274,915 513,705 750,583 844,588','338,682 450,726 559,668 688,723','572,1009 644,1040 830,971 935,1060 1034,1001 1161,1071 1438,992 1513,856 1700,889'])road(s,'#fffaf0',26)
routes.forEach(r=>road(r[1],'#fffaf0',16))
const labels=[]
for(let [b,h,col,n] of [...blocks].sort((r,s)=>p(...r[0][0])[1]-p(...s[0][0])[1])){
let roof=b.map(q=>p(...q,h)),floor=b.map(q=>p(...q));line(floor.map(([u,v])=>[u+4,v+5]),'#425b6526')
floor.forEach((q,i)=>{let j=(i+1)%b.length;line([q,floor[j],roof[j],roof[i]],i%2?'#8a9eae':'#b2c1ca')})
floor.forEach((v,i)=>{const j=(i+1)%b.length,u=floor[j],cnt=Math.floor(Math.hypot(u[0]-v[0],u[1]-v[1])/(k*18));if(cnt>1&&k>.23)for(let l=1;l<cnt;l++)for(let row=1;row<=3;row++){let X=v[0]+(u[0]-v[0])*l/cnt,Y=v[1]+(u[1]-v[1])*l/cnt+(roof[i][1]-v[1])*row/4;line([[X,Y],[X+k*5,Y]],'#537083',Math.max(1,k*4))}})
line(roof,col);line([...roof,roof[0]],'#ffffff',1)
if(n&&(k>.34||!['Красный','Зелёный','Жёлтый','Синий'].includes(n)))labels.push([...([0,1].map(d=>roof.reduce((m,q)=>m+q[d],0)/roof.length)),n])
}
if(idx<0)labels.push([...p(303,504),'Кампус'],[...p(845,554),'КПП'])
labels.forEach(q=>tag(...q))}
if(idx>=0){
const b=parse(routes[idx][1]).map(q=>p(...q)),ds=b.slice(1).map(([u,v],i)=>Math.hypot(u-b[i][0],v-b[i][1]))
let left=f*ds.reduce((m,n)=>m+n,0),trail=[b[0]]
for(let i=0;i<ds.length;i++){let m=Math.min(1,left/ds[i]);trail.push(b[i].map((v,j)=>v+m*(b[i+1][j]-v)));left-=ds[i];if(left<=0)break}
line(b,'white',8);line(b,'#213d68',5);line(trail,'#00a4c4',5)
if(idx===0){let [U,V]=b.at(-1);tag(Math.min(W-83,Math.max(83,U)),V-24,'Вход в раздевалку')}for(let q of [b.at(-1),trail.at(-1)]){g.beginPath();g.arc(...q,7,0,7);g.fillStyle='#e42920';g.fill();g.strokeStyle='white';g.lineWidth=3;g.stroke()}
}
}
function fit(){a=0;t=flat?1:.78;z=1;x=1024;y=793;if(idx>=0){let b=parse(routes[idx][1]);let [[l,r],[u,v]]=[0,1].map(d=>[Math.min(...b.map(q=>q[d])),Math.max(...b.map(q=>q[d]))]);x=(l+r)/2;y=(u+v)/2;z=Math.min(W/(r-l+200),H/(v-u+200))/Math.min(W/2150,H/900)}draw()}
function tick(now){if(!run)return;if(prev)f=Math.min(1,f+(now-prev)/7600);prev=now;draw();if(f<1)raf=requestAnimationFrame(tick);else{run=false;$('pause17').textContent='Повторить'}}
function play(){cancelAnimationFrame(raf);prev=0;run=true;$('pause17').textContent='Пауза';raf=requestAnimationFrame(tick)}
function choose(i){idx=i;run=false;f=0;c.hidden=false;ref.hidden=true;$('tools17').hidden=false;$('pause17').hidden=i<0;fit()
note.textContent=i<0?'':routes[i][2]||routes[i][0]
Array.from($('buttons17').children).forEach((el,j)=>el.className=j===i?'':'secondary');if(i>=0){if(matchMedia('(prefers-reduced-motion: reduce)').matches){f=1;draw();$('pause17').textContent='Повторить'}else play()}}
$('buttons17').innerHTML=routes.map(r=>'<button>'+r[0]+'</button>').join('')
Array.from($('buttons17').children).forEach((b,i)=>b.onclick=()=>choose(i))
$('pause17').onclick=()=>{if(run){run=false;cancelAnimationFrame(raf);$('pause17').textContent='Продолжить'}else{if(f===1)f=0;play()}}
$('all17').onclick=()=>choose(-1)
ref.onload=draw
$('orig17').onclick=()=>{flat=!flat;$('orig17').textContent=flat?'Включить 3D':'Подробный план';fit()}
trackpad(c,scale)
function scale(v){z=Math.max(.6,Math.min(16,z*v));draw()}
$('plus17').onclick=()=>scale(1.3);$('minus17').onclick=()=>scale(.77);$('fit17').onclick=fit
c.onpointerdown=e=>{c.setPointerCapture(e.pointerId);pts.set(e.pointerId,e)}
c.onpointerup=c.onpointercancel=e=>pts.delete(e.pointerId)
c.onpointermove=e=>{let o=pts.get(e.pointerId);if(!o)return;pts.set(e.pointerId,e);let b=[...pts.values()].find(m=>m!==e);if(b){let dist=q=>Math.hypot(q.clientX-b.clientX,q.clientY-b.clientY);scale(dist(e)/(dist(o)||1))}else if(flat){x-=(e.clientX-o.clientX)/k;y-=(e.clientY-o.clientY)/k;draw()}else{a-=(e.clientX-o.clientX)*.009;t=Math.max(.32,Math.min(.99,t+(e.clientY-o.clientY)*.004));draw()}}
let ro=new ResizeObserver(resize);function resize(){if(W===host.clientWidth)return;W=host.clientWidth;H=Math.min(450,Math.max(260,W*.51));c.width=W*2;c.height=H*2;g.setTransform(2,0,0,2,0,0);fit()}resize();ro.observe(host);choose(-1);stopPlayback=()=>{ro.disconnect();cancelAnimationFrame(raf);run=false}
}

const keys=['Территория','Зелёный','Синий',...Object.keys(plans).slice(0,7)]
function atlas(){return `<section id="atlas" class="${full?'big':''}"><div class="sh-controls"><select id="level" aria-label="Выбор плана">${keys.map(k=>`<option value="${k}" ${key===k?'selected':''}>${k.length===1?k:k.includes('·')?'Корпус '+k:k==='Территория'?k:k+' · 1 этаж'}</option>`).join('')}</select><button id="expand">${full?'Закрыть':'Развернуть'}</button></div><input id="find" placeholder="Номер, чайная, ресепшен…" type="search" aria-label="Поиск по всем корпусам"><div id="matches"></div><div id="stage"><div id="paper"></div><div id="pin" hidden></div></div><div class="sh-controls controls"><button id="less">−</button><button id="more">+</button><button id="rotate">Поворот</button><button id="reset">Сброс</button></div><div id="info"></div><small id="hint"></small></section>`}
function bindMap(){
 const stage=$('stage'),paper=$('paper'),pin=$('pin'),pts=new Map()
 let w,h,x,y,z,a,base,focus,start
 function draw(){
  paper.style.transform=`translate(${x}px,${y}px) rotate(${a}rad) scale(${z}) translate(-50%,-50%)`
  pin.hidden=!focus
  if(focus){let [u,v]=focus;u-=w/2;v-=h/2
   pin.style.left=x+z*(u*Math.cos(a)-v*Math.sin(a))+'px'
   pin.style.top=y+z*(v*Math.cos(a)+u*Math.sin(a))+'px'}
 }
 function reset(){
 x=stage.clientWidth/2;y=stage.clientHeight/2;base=z=Math.min(2*x/w,2*y/h)*.97;a=0;focus=null
 $('info').textContent=''
 draw()}
 function load(k,n){
 key=k;$('level').value=k
 let [src,rooms]=plans[k],camp=src.startsWith('<')
 w=k==='Территория'?2048:camp?290:1191;h=k==='Территория'?1287:camp?290:842
 paper.style.width=w+'px';paper.style.height=h+'px'
 const image=new Image()
 image.draggable=false
 image.alt=k
 image.src=camp?'data:image/svg+xml;charset=UTF-8,'+encodeURIComponent(src):src
 paper.replaceChildren(image)
 $('hint').textContent=k==='Территория'?'Красные точки — входы.':camp?'Красные отметки включают служебные двери.':''
 reset();if(n)select(n,true)
 }
 function select(n,center){
 let [u,v,label]=plans[key][1][n];focus=[u-(label?88:0),v-(label?25:0)]
 $('info').textContent=key+' · '+(label==='Кампус'?'':'№ ')+n+(label&&label!=='Кампус'?' · '+label:'')
 if(center){a=0;z=base*(label&&n==='108'?3.6:label?1.8:4);x=stage.clientWidth/2-(focus[0]-w/2)*z;y=stage.clientHeight/2-(focus[1]-h/2)*z}
 draw()}
 function move(u,v,U,V,f,r){
 let Z=Math.max(base*.55,Math.min(base*14,z*f)),c=Math.cos(r)*Z/z,s=Math.sin(r)*Z/z
 ;[x,y]=[U+(x-u)*c-(y-v)*s,V+(x-u)*s+(y-v)*c];z=Z;a+=r;draw()}
 function point(e){let b=stage.getBoundingClientRect();return [e.clientX-b.left,e.clientY-b.top]}
 function state(){let [[u,v],[p,q]=[u,v]]=[...pts.values()];return [(u+p)/2,(v+q)/2,Math.max(1,Math.hypot(p-u,q-v)),Math.atan2(q-v,p-u)]}
 stage.onpointerdown=e=>{stage.setPointerCapture(e.pointerId);pts.set(e.pointerId,point(e));start=pts.size===1?point(e):null}
 stage.onpointermove=e=>{
 if(!pts.has(e.pointerId))return
 let [u,v,d,b]=state();pts.set(e.pointerId,point(e));let [U,V,D,B]=state()
 if(start&&Math.hypot(U-start[0],V-start[1])>5)start=null
 if(pts.size===1&&spin)move(x,y,x,y,1,(U-u)*.014)
 else move(u,v,U,V,D/d,B-b)}
 stage.onpointerup=e=>{
 pts.delete(e.pointerId);if(!start)return
 start=null;let [u,v]=point(e);u-=x;v-=y
 let X=(u*Math.cos(a)+v*Math.sin(a))/z+w/2,Y=(v*Math.cos(a)-u*Math.sin(a))/z+h/2
 let best=Infinity,n
 for(let [id,[p,q,label,W,H]] of Object.entries(plans[key][1])){
 let dx=X-p+(label?88:0),dy=Y-q+(label?25:0),dist=Math.hypot(dx,dy)
 if(dist<best&&(label?Math.abs(dx)<=W/2&&Math.abs(dy)<=H/2:dist<=Math.min(26,18/z))){best=dist;n=id}}
 if(n)select(n,false)}
 stage.onpointercancel=stage.onlostpointercapture=e=>pts.delete(e.pointerId)
 stage.onwheel=e=>{e.preventDefault();let [p,q]=point(e);move(p,q,p,q,Math.exp(-e.deltaY*.002),0)}
 $('more').onclick=()=>move(stage.clientWidth/2,stage.clientHeight/2,stage.clientWidth/2,stage.clientHeight/2,1.35,0)
 $('less').onclick=()=>move(stage.clientWidth/2,stage.clientHeight/2,stage.clientWidth/2,stage.clientHeight/2,1/1.35,0)
 $('reset').onclick=reset
 $('rotate').onclick=()=>{spin=!spin;$('rotate').classList.toggle('on',spin)}
 $('rotate').classList.toggle('on',spin)
 $('level').onchange=e=>load(e.target.value)
 $('expand').onclick=()=>{let u=stage.clientWidth/2,v=stage.clientHeight/2;full=!full;$('atlas').classList.toggle('big',full);$('expand').textContent=full?'Закрыть':'Развернуть';let U=stage.clientWidth/2,V=stage.clientHeight/2,m=base;base=Math.min(2*U/w,2*V/h)*.97;move(u,v,U,V,base/m,0)}
 $('find').oninput=e=>{
 let out=$('matches'),q=e.target.value.trim().toLowerCase().replace(',','.')
 out.replaceChildren();if(!q)return
 for(let k of keys)for(let [id,r] of Object.entries(plans[k][1]))if(id.toLowerCase().includes(q)||r[2]?.toLowerCase().includes(q)){
 let btn=document.createElement('button');btn.textContent=k+' · '+id;btn.onclick=()=>{out.replaceChildren();$('find').value='';load(k,id)};out.append(btn)}
 if(!out.children.length)out.textContent='Совпадений нет'}
 load(key)
 const resize=new ResizeObserver(()=>{if(!full&&stage.clientWidth!==oldWidth){oldWidth=stage.clientWidth;reset()}})
 let oldWidth=stage.clientWidth
 resize.observe(stage)
 observer=resize
}

function hallControls(){let k=hall19+' · '+floor19+' этаж'
return `<div class="sh-controls">${['А','В'].map(h=>`<button class="${h===hall19?'':'secondary'}" data-hall="${h}">Корпус ${h}</button>`).join('')}</div><div class="sh-controls">${(hall19==='А'?['1','2','3']:['−1','1','2','3']).map(f=>`<button class="${floor19===f?'':'secondary'}" data-floor="${f}">${f} этаж</button>`).join('')}</div><select id="room19" aria-label="Аудитория"><option value="">Показать аудиторию</option>${Object.keys(plans[k][1]).map(n=>'<option>'+E(n)+'</option>').join('')}</select><canvas id="hall19" aria-label="Объёмный план гимназии" style="display:block;width:100%;height:clamp(320px,55vh,620px);touch-action:none;border-radius:16px;margin:12px 0;background:#e6edf1"></canvas><div class="sh-controls"><button id="up19">+</button><button id="down19">−</button><button id="top19">Сверху</button><button id="reset19">Сброс</button></div>`}
function drawFloor(){
let k=hall19+' · '+floor19+' этаж',c=$('hall19'),g=c.getContext('2d'),im=new Image(),a=-.18,b=.73,z=1,x=595,y=421,dx=0,dy=0,pts=new Map()
function paint(){if(!im.naturalWidth||!c.clientWidth)return;let w=c.clientWidth,h=c.clientHeight;c.width=w*2;c.height=h*2;let s=Math.min(w/1260,h/995)*z,C=Math.cos(a),S=Math.sin(a),H=Math.sqrt(1-b*b)*14*s
function p(u,v){return [w/2+dx+s*((u-x)*C-(v-y)*S),h/2+dy+s*b*((u-x)*S+(v-y)*C)]}
g.setTransform(2,0,0,2,0,0);g.save();g.translate(...p(0,0));g.scale(s,s*b);g.rotate(a);g.fillStyle='white';g.fillRect(0,0,1191,842);g.drawImage(im,0,0,1191,842);g.restore()
if(H>0)walls19[k].map(([u,v,r,t])=>[p(u,v),p(r,t)]).sort((l,r)=>l[0][1]+l[1][1]-r[0][1]-r[1][1]).forEach(([[u,v],[r,t]])=>{g.fillStyle=Math.abs(u-r)>Math.abs(t-v)?'#85a0badd':'#54718bdd';g.beginPath();g.moveTo(u,v);g.lineTo(r,t);g.lineTo(r,t-H);g.lineTo(u,v-H);g.fill();g.strokeStyle='#28445d';g.beginPath();g.moveTo(u,v-H);g.lineTo(r,t-H);g.stroke()})
let n=$('room19').value;if(n){let [u,v]=p(x,y);g.fillStyle='#df2314';g.beginPath();g.arc(u,v,19,0,7);g.fill();g.fillStyle='white';g.font='bold 14px Arial';g.textAlign='center';g.fillText(n,u,v+5)}}
trackpad(c,zoom)
function zoom(v){z=Math.max(.6,Math.min(10,z*v));paint()}
$('room19').onchange=e=>{let r=plans[k][1][e.target.value];[x,y]=r||[595,421];dx=dy=0;z=r?3:1;paint()}
$('up19').onclick=()=>zoom(1.4);$('down19').onclick=()=>zoom(.71);$('top19').onclick=()=>{a=0;b=1;paint()};$('reset19').onclick=()=>render()
c.onpointerdown=e=>{c.setPointerCapture(e.pointerId);pts.set(e.pointerId,e)}
c.onpointerup=c.onpointercancel=e=>pts.delete(e.pointerId)
c.onpointermove=e=>{let o=pts.get(e.pointerId);if(!o)return;pts.set(e.pointerId,e);let m=[...pts.values()].find(q=>q!==e),u=e.clientX-o.clientX,v=e.clientY-o.clientY;if(m||e.shiftKey){dx+=u/(m?2:1);dy+=v/(m?2:1);if(m){let d=q=>Math.hypot(m.clientX-q.clientX,m.clientY-q.clientY);zoom(d(e)/(d(o)||1))}}else{a-=u*.008;b=Math.min(1,Math.max(.25,b+v*.005))}paint()}
observer=new ResizeObserver(paint);observer.observe(c);im.onload=paint;im.src=plans[k][0]}
function render(){
 observer?.disconnect()
 node.innerHTML=hallControls()
 for(const b of node.querySelectorAll('[data-hall]'))b.onclick=()=>{hall19=b.dataset.hall;floor19='1';render()}
 for(const b of node.querySelectorAll('[data-floor]'))b.onclick=()=>{floor19=b.dataset.floor;render()}
 drawFloor()
}
if(mode==='map')territory()
if(mode==='campus')campus()
if(mode==='atlas'){node.innerHTML=atlas();bindMap()}
if(mode==='hall')render()

return ()=>{stopPlayback();observer?.disconnect()}
}
