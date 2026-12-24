// Original 64 × 64 sprites. Both the big reveal and the docked badge use this grid.
const ink='#20133e',white='#fffcde',yellow='#ffdf35',orange='#fb8a24',red='#d52f54'
const wave=frame=>Math.round(Math.sin(frame*Math.PI/8)*2)
function coin({oval,rect,line},x,y){
  oval(x,y+3,19,19,ink)
  oval(x,y+3,17,17,'#d96029')
  for(let i=-12;i<=12;i+=4)rect(x+i,y+9,2,7,orange)
  oval(x,y,19,19,ink)
  oval(x,y,16,16,yellow)
  oval(x,y,13,13,'#dc5924')
  oval(x,y+1,12,12,orange)
  oval(x,y,10,10,yellow)
  line(x-13,y-8,x-8,y-13,white,2)
  rect(x-6,y-15,7,2,white)
  for(const [w,col] of [[4,ink],[2,white]]){
    line(x-7,y-4,x-2,y+5,col,w)
    line(x-2,y+5,x+4,y-4,col,w)
  }
}
function jackpot(p,f){
  const {g,line,rect,star}=p
  coin(p,23,32+wave(f))
  coin(p,40,22-wave(f))
  g.save()
  g.translate(24,40+wave(f+4))
  for(const [d,c] of [[3,ink],[0,white]]){
    line(1-d,3-d,10-d,12-d,c,4+2*d)
    line(1-d,12-d,10-d,3-d,c,4+2*d)
    for(const [x,y,w,h] of [[18,0,14,4],[28,4,4,5],[18,7,14,4],[18,10,4,5],[18,14,14,4]]){
      rect(x-d,y-d,w+2*d,h+2*d,c)
    }
  }
  g.restore()
  star(11,10,4+wave(f),white)
}
function shield({poly,line,rect,star},f){
  poly([[31,3],[40,8],[56,12],[56,30],[52,42],[44,52],[31,60],[18,52],[10,42],[6,30],[6,12],[22,8]],ink)
  poly([[31,6],[41,11],[53,14],[53,31],[48,42],[40,51],[31,56],[17,47],[9,32],[9,14],[22,11]],'#86fbff')
  poly([[31,6],[41,11],[53,14],[53,31],[48,42],[40,51],[31,56]],'#4da0f1')
  poly([[31,11],[48,17],[48,31],[42,42],[31,51],[19,41],[14,31],[14,17]],ink)
  poly([[31,14],[46,19],[45,31],[39,41],[31,48],[20,38],[17,30],[17,19]],'#5343de')
  poly([[31,14],[31,48],[20,38],[17,30],[17,19]],'#268cec')
  line(10,14,20,12,white,2)
  for(const [n,col] of [[2,ink],[0,white]]){
    line(20-n,27-n,26-n,33-n,col,5+2*n)
    line(26-n,33-n,38-n,21-n,col,5+2*n)
  }
  star(50,13,4+wave(f),white)
  star(14,44,3-wave(f),white)
  rect(27,4,7,2,white)
}
function extra({poly,box,rect,star},f){
  const body=(d,color)=>poly([[11+d,12],[49-d,12],[49-d,20],[37-d,32],[49-d,44],[49-d,52],
    [11+d,52],[11+d,44],[23+d,32],[11+d,20]],color)
  body(0,ink);body(3,'#6adaf8')
  poly([[17,14],[43,14],[43,19],[31,32],[43,44],[43,52],[17,52],[17,44],[29,32],[17,19]],'#e4ffff')
  const t=f%12
  poly([[17+Math.floor(t/2),19+Math.floor(t/2)],[43-Math.floor(t/2),19+Math.floor(t/2)],[30,31]],'#ff9616')
  rect(29,30,3,14,yellow)
  rect(29,32+t,3,2,orange)
  poly([[15,50],[30,42-Math.floor(t/3)],[45,50]],orange)
  for(const y of [5,49]){
    box(6,y,48,11,yellow,ink,3);rect(10,y+3,26,2,white);rect(10,y+6,40,2,orange)
  }
  const bob=wave(f)
  for(const [d,color] of [[3,ink],[0,'#52ff99']]){
    rect(45-d,22+bob-d,6+2*d,20+2*d,color)
    rect(38-d,29+bob-d,20+2*d,6+2*d,color)
  }
  star(12,21,3+wave(f+4),white)
}
function risk({poly,rect,box,star},f){
  for(const [x,y] of [[7,19],[16,8],[25,15],[36,5],[47,11],[54,23]]){
    const top=y+wave(f+x)*2
    poly([[x-6,36],[x-4,top+9],[x+2,top],[x+3,top+9],[x+7,top+14],[x+7,43],[x-4,43]],red)
    poly([[x-3,36],[x+1,top+7],[x+5,top+16],[x+5,45],[x-3,45]],orange)
  }
  poly([[19,17],[44,17],[53,26],[53,42],[48,47],[42,47],[42,57],[21,57],[21,47],[15,47],[10,42],[10,26]],ink)
  poly([[20,20],[43,20],[50,27],[50,40],[46,44],[39,44],[39,54],[24,54],[24,44],[17,44],[13,40],[13,27]],'#c5acf6')
  poly([[20,20],[43,20],[48,26],[46,37],[40,41],[37,41],[37,50],[24,50],[24,43],[17,43],[13,39],[13,27]],white)
  for(const x of [18,35]){
    box(x,29,11,11,ink)
    rect(x+3,32,5,5,f%8<3?'#ff365a':'#fe8725')
  }
  rect(30,40,4,4,ink)
  for(const x of [27,33])rect(x,49,3,6,ink)
  star(55,47,3+wave(f),white)
}
function rush({poly,rect,star},f){
  for(let i=0;i<5;i++){
    const x=2+(i*7+f*3)%11
    rect(x,16+i*8,24-2*i,3,i%2?white:'#e84340')
    rect(x-2,16+i*8,3,3,orange)
  }
  poly([[30,4],[57,4],[43,23],[59,23],[19,61],[26,38],[10,38]],ink)
  poly([[32,7],[51,7],[37,26],[51,26],[25,51],[31,35],[15,35]],orange)
  poly([[32,7],[47,7],[32,29],[44,29],[26,48],[31,32],[18,32]],yellow)
  poly([[32,7],[42,7],[27,25],[31,17],[23,27]],white)
  star(51,11,4+wave(f),white)
  star(44,45,3-wave(f),yellow)
}
function half(p,f){
  const {g,line}=p
  const crack=[[32,4],[27,23],[36,23],[26,35],[36,35],[29,59]]
  for(const side of [-1,1]){
    g.save()
    g.translate(side*(5+wave(f)),side*3)
    g.save()
    g.beginPath()
    g.moveTo(32+side*32,4)
    for(const [x,y] of crack)g.lineTo(x,y)
    g.lineTo(32+side*32,59)
    g.closePath()
    g.clip()
    coin(p,32,30)
    g.restore()
    for(let i=1;i<crack.length;i++){
      const [x,y]=crack[i-1],[u,v]=crack[i]
      line(x-1,Math.max(11,y),u-1,Math.min(v,50),ink,2)
    }
    g.restore()
  }
}
const sprites={double:jackpot,shield,extra,risk,rush,half}
export function drawPower(p,effect,frame){
  const {g,star}=p
  g.clearRect(0,0,64,64)
  sprites[effect](p,frame)
  star(6,51,3+wave(frame),white)
  star(56,7,3-wave(frame),yellow)
}
