import {palette} from './art.js'

// One native pixel grid for the portrait at login and the wide dashboard banner.
export function campus(c){
  if(!c)return
  const {rect,poly,oval,line,box,star,g}=palette(c)
  let frame=0
  const dark='#271953',shade='#453387',paper='#fff2ca'
  function draw(){
    if(!c.isConnected||!c.clientHeight||!c.clientWidth)return
    const wide=c.clientWidth>c.clientHeight*1.5||c.clientHeight<240
    const h=wide?93:161
    const w=Math.ceil(c.clientWidth*h/c.clientHeight)
    c.width=w;c.height=h
    const x=wide?w-Math.min(78,Math.round(w*.31)):Math.round(w*.51),y=h-16
    const bg=g.createLinearGradient(0,0,0,h-19)
    ;['#312074','#5134b9','#7952f3','#b375f4','#ff93ab','#ffca74'].forEach((col,i)=>bg.addColorStop(i/5,col))
    rect(0,0,w,h,bg)
    const dusk=g.createLinearGradient(0,0,w,0)
    dusk.addColorStop(0,'#2d197c');dusk.addColorStop(.38,'#4e2abbcc');dusk.addColorStop(1,'#7744d900')
    if(wide)rect(0,0,w,h,dusk)
    for(let i=1;i<76;i++){
      const a=i*i*137%w,b=i*73%Math.floor(h*.72)
      if(i%8===1)star(a,b,1+Number((frame+i)%12<3),i%3?'#fff5b4':'#fff')
      else rect(a,b,1,1,'#ebe0ff99')
    }
    const sun=x+40
    oval(sun,y-39,21,21,'#ffbfa666')
    oval(sun,y-39,18,18,'#ffdc69')
    oval(sun,y-41,15,14,'#fff2a1')
    for(let j=0;j<3;j++)rect(sun-18,y-38+j*4,37,j+1,'#ffae84')
    for(let i=0;i<10;i++){
      const a=(i*67+Math.floor(frame/9))%(w+56)-28,b=y-34-i*13%31
      if(wide&&a<w*.55)continue
      rect(a-7,b,27,1,'#ffbbcf');rect(a,b-2,14,2,'#ffbbcf');rect(a+3,b-3,6,1,'#ffe0bf')
      rect(a+6,b+1,19,1,'#f497cd')
    }
    for(let a=0;a<w;a++){
      const z=4*Math.sin(a*.12)+6*Math.sin(a*.038)+Math.sin(a*.51)
      rect(a,y-24+z,1,50,'#7450bd')
      rect(a,y-16+Math.sin(a*.072)*6,1,44,'#523499')
    }
    function tree(a,b,s,col,light){
      rect(a-1,b-s,3,s,dark)
      for(let j=0;j<3;j++){
        const r=Math.round(s*(.12+j*.035)),top=b-s+j*s/5
        poly([[a,top],[a+r,top+s*.52],[a-r,top+s*.52]],col)
        poly([[a,top],[a,top+s*.48],[a-r,top+s*.52]],light)
      }
    }
    for(let i=0;i<w;i+=7)tree(i,y+2,12+i*11%21,'#372179','#483289')
    rect(0,y-1,w,18,'#27194a')
    rect(0,y,w,4,'#7756b9')
    poly([[x-8,y],[x+8,y],[x+30,h],[x-28,h]],'#ae83e6')
    for(let i=1;i<5;i++)rect(x-9-i*4,y+i*3,18+i*8,1,'#7655ae')
    // Classroom wings, lit windows and the clock tower.
    box(x-47,y-27,95,28,'#eb867e',dark,2)
    rect(x-45,y-24,91,21,'#ffbb84')
    rect(x-49,y-29,99,5,dark);rect(x-47,y-28,95,2,'#ed5579')
    for(let j=0;j<2;j++){
      rect(x-46,y-14+j*11,93,2,'#903a6e')
      for(let i=0;i<12;i++){
        const a=x-43+i*7.4,b=y-22+j*11
        box(a,b,5,7,'#ffdb6c',shade);rect(a+1,b+1,3,2,paper);rect(a+2,b+3,1,3,'#f79147')
      }
    }
    box(x-13,y-44,27,46,'#ffb182',dark,2)
    rect(x-9,y-42,18,41,paper)
    rect(x-12,y-23,25,2,'#ab4e71')
    for(let i=-1;i<2;i++)box(x+i*6-2,y-19,5,7,'#ffc251',shade)
    box(x-7,y-11,15,12,shade,dark);rect(x,y-10,1,10,'#ffc76e')
    rect(x-10,y,21,1,paper);rect(x-12,y+2,25,1,'#f1bea9')
    oval(x,y-33,7,7,dark);oval(x,y-33,5,5,'#fff6b8')
    line(x,y-33,x,y-37,shade);line(x,y-33,x+3,y-31,shade)
    rect(x,y-67,1,14,dark)
    const flap=Math.sin(frame*.5)
    poly([[x+1,y-67],[x+7,y-67+flap],[x+13,y-68-flap],[x+12,y-62-flap],[x+6,y-61+flap],[x+1,y-61]],'#ff3546')
    rect(x+1,y-66,4,1,'#ffaaa2')
    poly([[x-17,y-42],[x,y-58],[x+17,y-42]],dark)
    poly([[x-12,y-44],[x,y-55],[x+12,y-44]],'#fb466d')
    poly([[x-12,y-44],[x,y-55],[x,y-44]],'#ff895f')
    for(const dir of [-1,1]){
      for(let i=0;i<6;i++)tree(x+dir*(42+i*9),y+5+i%2*4,23+i*13%26,'#1c1a56',i%2?'#216586':'#247a8f')
      for(let i=0;i<8;i++)oval(x+dir*(35+i*6),y+13,6,3+i%3,'#19163e')
      for(const a of [x+dir*27,x+dir*38]){
        rect(a,y-9,1,14,dark);box(a-2,y-12,5,6,'#ffe47a',dark);star(a,y-9,1,'#fffcc6')
      }
    }
    if(wide&&w<230)return
    const px=x-37+Math.round(Math.sin(frame/18)*4),py=y-52+Math.round(Math.cos(frame/7)*2)
    for(let j=1;j<12;j++)rect(px-3*j-4,py+Math.round(j*.6+Math.sin(j*.55)*2),2,1,'#fffbd5')
    poly([[px-11,py-2],[px+10,py-6],[px,py+5],[px-3,py+1]],'#fffbe7')
    poly([[px-4,py+1],[px+9,py-6],[px-3,py+4]],'#a2abfe')
  }
  draw()
  const observer=new ResizeObserver(draw)
  observer.observe(c)
  const timer=setInterval(()=>{
    if(!c.isConnected){clearInterval(timer);observer.disconnect();return}
    if(!document.hidden&&!matchMedia('(prefers-reduced-motion: reduce)').matches){frame++;draw()}
  },180)
}
