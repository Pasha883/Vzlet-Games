// Tiny, hand-drawn game sprites. Coordinates share the site's integer pixel grid.
import {palette} from './art.js'

const ink='#20153f',snow='#fffce9',rose='#ff73a1',red='#ff414f',wine='#ad2558',
  flame='#ff8734',sun='#ffde37',cream='#fff294',brown='#823547',tan='#cb6544',
  forest='#10545a',leaf='#13af63',lime='#9ee836',mint='#55f1cb',aqua='#8dfaff',
  blue='#3780fa',sea='#2c3dad',pale='#dbeaff',steel='#858aca',lilac='#b870ff'

function sprite(c,id){
  const {rect:r,oval:o,line:l,poly:p,box:b,star}=palette(c)
  const eye=(x,y,n=3)=>{o(x,y,n,n+1,ink);r(x-1,y-n,2,2,snow)}
  const blush=(x,y)=>r(x,y,5,2,rose)
  const smile=(x,y)=>{r(x-4,y,2,2,ink);r(x+3,y,2,2,ink);r(x-2,y+2,5,1,ink)}
  const face=(x,y,n=8)=>{
    for(const d of [-1,1]){eye(x+n*d,y);blush(x+(n+3)*d-2,y+5)}
    smile(x,y+3)
  }
  const cheek=(x,y)=>{o(x,y,7,5,snow);o(x,y-3,3,2,ink);smile(x,y)}
  const cord=(x,y,u,v,col,w=2)=>{l(x-1,y-1,u-1,v-1,ink,w+2);l(x,y,u,v,col,w)}
  const pip=(x,y)=>{o(x,y,4,4,wine);o(x,y-1,3,3,red);r(x-2,y-3,2,2,cream)}
  switch(id){
    case 1:{
      // A curved fruit, diamond rind and crown growing out of one stem.
      p([[21,33],[24,42],[34,47],[52,45],[65,31],[79,28],[89,34],[82,51],[72,59],[57,63],[39,60],[28,54],[18,37]],flame)
      p([[20,33],[30,43],[45,45],[56,40],[66,29],[84,29],[83,44],[70,55],[51,59],[33,54]],sun)
      p([[23,38],[34,45],[52,43],[64,32],[68,34],[54,48],[38,49],[29,45]],cream)
      r(17,31,6,6,brown)
      for(let x=45;x<=102;x+=14){
        const y=5+Math.round(Math.abs(x-74)*.52)
        p([[71,34],[x+(x<73?2:-8),y+1],[x+3,y],[x+(x<73?13:-2),y+16],[80,39]],forest)
        p([[73,32],[x,y+1],[x+7,y+6],[79,34]],x%3?lime:leaf)
      }
      o(75,35,15,12,flame);o(73,34,14,10,sun)
      for(const [x,y] of [[63,29],[74,28],[83,30],[68,35],[79,35],[85,41],[74,41],[62,41],[68,47],[79,47],[73,53]]){
        p([[x-4,y],[x,y+4],[x+4,y],[x,y+2]],tan);r(x-1,y-2,3,2,cream)
      }
      break
    }
    case 2:{
      cord(45,34,89,34,steel,6);r(54,34,39,2,snow)
      p([[90,33],[100,30],[101,43],[90,41]],ink);r(91,34,8,6,steel);r(94,33,5,3,snow)
      b(29,23,36,28,red,ink,2);r(54,25,7,24,wine);r(59,25,3,24,sun)
      for(const y of [28,39])b(35,y,21,6,wine)
      for(const x of [18,39]){
        p([[x-3,32],[x-3,12],[x+12,26]],flame)
        p([[x,27],[x,18],[x+7,27]],rose)
      }
      o(34,36,20,16,flame);o(34,42,15,10,cream)
      for(const x of [28,34,40])r(x,21,3,6,tan)
      eye(25,34);eye(43,34);cheek(34,42)
      for(const d of [-1,1])for(const y of [39,43])l(34+13*d,y,34+25*d,y+(y-41),ink)
      for(const x of [23,45]){o(x,51,6,4,ink);o(x,50,5,4,snow)}
      break
    }
    case 3:{
      for(const d of [-1,1]){
        const x=56+d*26,y=d===1?25:17
        o(x,y,6,6,leaf);r(x-6,y,13,39-y,leaf);o(x,39,6,6,forest)
        r(Math.min(x,56),35,26,10,leaf);r(x-4,y-2,3,23, lime)
        for(const v of [y+3,y+11])l(x+4*d,v,x+9*d,v-3,cream,2)
      }
      for(const y of [9,15])b(46,y,21,5,brown)
      b(51,5,11,39,forest);o(56,10,5,5,leaf)
      o(56,33,14,11,ink);o(56,50,18,13,ink)
      o(56,33,12,10,lime);o(56,50,16,12,leaf);r(46,34,21,18,leaf)
      for(const d of [-1,1]){
        const x=56+d*9
        r(x,38,2,10,ink);o(x+2,37,2,2,ink);o(x-1,48,2,2,ink)
        for(const y of [30,53])l(56+12*d,y,56+17*d,y-3,cream)
      }
      b(50,53,13,8,brown);r(49,45,15,3,sun)
      for(const x of [54,56,58])r(x,11,1,45,snow)
      break
    }
    case 4:{
      l(56,44,55,57,snow,2);l(55,57,60,61,snow,2);l(60,61,57,65,snow,2)
      p([[55,48],[50,54],[61,54]],leaf)
      o(56,28,23,22,forest);o(54,27,22,21,lime)
      for(let y=-20;y<=20;y++){
        const w=Math.sqrt(1-y*y/441)
        for(const dx of [-17,-7,4,14])r(53+dx*w+(y>>2)%2,y+27,Math.ceil(w*5),1,leaf)
      }
      p([[56,28],[77,17],[78,26],[77,36],[72,43]],ink)
      p([[59,28],[82,16],[84,27],[82,38],[77,45]],snow)
      p([[59,28],[79,18],[81,27],[79,37],[75,42]],red)
      for(const [x,y] of [[69,27],[76,24],[74,33]])r(x,y,2,3,ink)
      o(41,17,3,4,snow);r(37,23,3,3,cream);break
    }
    case 5:{
      for(const d of [-1,1]){
        const x=56+d*23
        p([[x-8,28],[x,23],[x+4*d,9],[x+9*d,19],[x+5*d,34]],lilac)
        cord(x,40,x+d*9,47,leaf,4);o(x+d*10,49,5,5,lime)
        for(const dx of [-2,3])r(x+10*d+dx,51,2,4,cream)
        o(56+12*d,56,8,5,leaf)
      }
      o(56,36,27,21,flame);o(55,34,26,20,sun)
      o(30,34,5,6,sun);o(82,34,4,5,flame)
      p([[56,16],[62,8],[77,6],[72,13],[60,17]],leaf);l(56,16,70,10,forest)
      o(56,28,12,12,ink);o(56,28,10,10,snow);o(57,28,7,8,lime);eye(58,28,5)
      o(56,46,15,7,ink);o(56,49,8,3,rose)
      for(const x of [45,51,57,63])p([[x,42],[x+5,42],[x+2,47]],snow)
      for(const x of [36,72]){r(x,27,2,3,flame);r(x+3,31,2,2,flame)}
      break
    }
    case 6:{
      for(const d of [-1,1]){
        for(const [x,y,u,v] of [[12,26,23,16],[23,16,26,6],[22,16,34,16],[32,16,38,10],[16,21,13,10]])l(54+x*d,y,54+u*d,v,tan,5)
        o(56+18*d,28,10,6,brown);o(56+19*d,28,7,3,rose)
      }
      o(56,58,6,6,flame);o(54,58,3,3,cream)
      o(56,34,18,17,flame)
      p([[39,29],[73,29],[76,47],[83,54],[83,57],[29,57],[29,54],[36,47]],flame)
      o(54,33,16,15,sun);p([[39,31],[69,32],[71,47],[76,53],[34,53],[39,45]],sun)
      r(31,52,49,3,cream);r(36,48,41,2,brown)
      eye(47,32);eye(65,32);cheek(56,41);o(56,37,4,3,red)
      for(const x of [49,55,61])r(x,23,3,2,snow)
      break
    }
    case 7:{
      for(const x of [32,68])p([[x,10],[x+16,20],[x,32]],brown)
      o(56,36,26,25,brown);o(56,35,23,23,flame)
      for(let y=-18;y<=18;y+=6)for(let x=-18;x<=18;x+=6)if(x*x+y*y<390){
        r(x+54,y+33,5,5,cream);r(x+54,y+33,4,4,tan)
      }
      for(const d of [-1,1]){
        const x=56+d*10
        o(56+23*d,41,6,12,brown);o(55+23*d,41,4,8,tan)
        o(x,27,12,12,brown);o(x,27,10,10,snow);o(x,27,7,7,sun);eye(x,27,5)
        for(const dx of [-4,0,4])r(x+dx,58,3,4,sun)
      }
      p([[51,34],[61,34],[56,42]],sun)
      break
    }
    case 8:{
      p([[33,34],[21,19],[14,18],[19,35],[14,47],[30,42],[43,38]],blue)
      p([[42,28],[45,8],[58,17],[66,28]],sea)
      for(const d of [-1,1]){
        const x=57+d*21
        cord(x,37,x+d*9,45,red,5)
        o(x+d*13,51,11,9,wine);o(x+d*14,49,10,8,red)
        p([[x+14*d,49],[x+26*d,41],[x+26*d,51]],ink)
        r(x+13*d,43,5,2,rose)
      }
      o(57,33,31,14,sea);o(58,31,30,13,blue)
      p([[32,35],[74,30],[90,34],[84,41],[70,46],[47,45]],pale)
      p([[57,36],[84,32],[78,41],[66,41]],ink)
      for(const x of [61,67,73])p([[x,36],[x+5,35],[x+3,39]],snow)
      eye(72,26);r(68,20,7,2,ink)
      for(const x of [49,53,57])l(x,27,x-2,32,sea,2)
      for(const x of [54,60])l(x,21,x+13,11,red,2)
      break
    }
    case 9:{
      for(const x of [41,58]){r(x,44,3,18,flame);r(x,61,10,2,flame)}
      cord(60,33,78,27,pale,6);cord(78,27,68,16,pale,6)
      p([[75,9],[98,15],[75,19]],flame)
      o(72,14,9,7,snow);eye(74,13,2);l(64,11,57,14,ink,2)
      p([[25,15],[75,33],[27,52]],tan)
      p([[30,18],[73,33],[30,49]],sun)
      o(29,34,6,19,flame);o(28,33,4,17,cream)
      for(const [x,y] of [[40,27],[51,32],[40,39]])pip(x,y)
      r(47,42,3,7,sun);r(52,41,2,4,sun)
      break
    }
    case 10:{
      b(35,56,43,7,steel);b(39,53,35,6,pale);b(51,35,10,20,steel)
      r(53,38,3,14,snow)
      l(75,35,75,46,sun,1);o(75,47,2,2,sun)
      for(const x of [38,74])o(x,14,9,9,ink)
      p([[40,12],[72,12],[83,41],[29,41]],snow)
      p([[71,12],[82,41],[72,41]],pale)
      for(const d of [-1,1]){
        const x=56+11*d
        o(x,27,6,7,ink);r(x-2,24,3,3,snow);blush(x-2,35)
        for(const y of [26,35,44])l(56+d*31,y,56+d*36,y+(y-35)/3,sun,2)
      }
      o(56,31,3,2,ink);smile(56,33)
      r(30,40,52,2,flame);r(34,42,44,2,cream)
      break
    }
    case 11:{
      b(33,28,44,24,steel)
      for(const [x,y] of [[56,16],[36,25],[76,25]]){
        b(x-8,y,17,28,pale);r(x+3,y+1,5,26,steel)
        p([[x-11,y+2],[x,y-12],[x+11,y+2]],red)
        p([[x,y-12],[x+11,y+2],[x+4,y+2]],wine)
        b(x-2,y+7,5,9,sea)
      }
      b(44,34,25,20,steel);o(56,47,6,8,ink)
      p([[13,58],[27,52],[36,43],[45,43],[60,51],[71,50],[85,39],[94,41],[98,60],[84,62],[30,62]],sea)
      for(const [x,y] of [[70,47],[18,46],[42,50]]){
        p([[x,y+9],[x+10,y-4],[x+20,y-5],[x+26,y],[x+15,y+1],[x+19,y+6],[x+26,y+8],[x+19,y+11],[x-3,y+11]],blue)
        p([[x+2,y+6],[x+10,y-5],[x+21,y-6],[x+27,y+1],[x+19,y-2],[x+11,y-1]],aqua)
        r(x+11,y-6,9,2,snow);r(x+2,y+7,8,1,aqua)
      }
      break
    }
    case 12:{
      for(const d of [-1,1]){
        cord(54,56,54+d*20,49,steel,4)
        cord(54+d*20,49,54+d*29,37,pale,4)
        const x=56+d*29
        p([[x-8,43],[x+2*d,29],[x+7,43]],steel)
        p([[x-4,41],[x+2*d,29],[x+2,41]],pale)
      }
      b(36,25,41,6,steel);o(56,56,6,6,steel)
      p([[50,19],[62,19],[66,51],[46,51]],snow)
      p([[49,23],[63,18],[63,26],[48,32]],red)
      p([[48,39],[65,33],[65,41],[47,48]],red)
      r(44,21,25,3,ink);b(48,12,17,10,sun)
      r(54,13,5,8,cream);p([[45,12],[56,5],[67,12]],red)
      for(const d of [-1,1])p([[56+d*10,16],[56+d*35,10],[56+d*35,22]],cream)
      break
    }
    case 13:{
      p([[35,12],[61,12],[61,38],[77,39],[86,47],[86,58],[34,58]],forest)
      b(31,9,34,10,leaf,ink,2);r(35,11,26,3,lime)
      r(37,19,23,28,leaf);o(68,47,16,8,leaf);r(36,44,48,9,leaf)
      r(40,20,6,30,lime);r(48,21,3,26,mint);r(39,19,2,28,cream)
      o(73,46,9,5,lime);o(79,44,5,4,cream)
      for(const [x,y] of [[38,23],[54,29],[39,35],[52,42],[62,47],[76,51],[51,50],[44,29]]){
        o(x,y,2,2,forest);r(x-1,y-2,3,2,lime)
      }
      r(33,55,53,2,ink)
      for(let x=34;x<=83;x+=6)r(x,58,4,3,forest)
      p([[81,43],[87,35],[95,36],[92,42]],lime)
      break
    }
    case 14:{
      b(44,20,13,43,brown,ink,2);r(47,25,3,36,flame);r(51,31,2,27,tan)
      p([[22,11],[65,11],[78,13],[89,24],[92,35],[77,26],[69,26],[65,34],[20,34]],steel)
      p([[27,12],[68,12],[79,16],[85,23],[67,20],[60,25],[24,25]],pale)
      b(16,9,13,28,steel,ink,2);r(19,12,5,19,pale)
      b(33,6,35,33,snow,ink,2);b(37,10,27,25,blue)
      p([[38,11],[62,11],[38,32]],aqua)
      l(38,23,50,11,snow,2);r(49,10,3,24,snow);r(37,20,26,3,snow)
      b(31,36,39,5,pale)
      break
    }
    case 15:{
      for(const d of [-1,1]){
        const x=56+d*24
        cord(55,28,x,9,steel,2);o(x+1,9,4,4,red);r(x,7,3,2,rose)
        o(x,39,15,16,brown);o(x,38,13,14,flame);o(x,39,9,10,tan)
        o(x,40,6,7,sun);o(x,41,4,4,brown);o(x,42,2,2,flame)
      }
      o(56,41,18,19,snow);o(56,47,13,15,tan)
      for(const [x,y] of [[44,32],[50,27],[56,32],[62,27],[68,32]])o(x,y,7,7,snow)
      eye(49,44);eye(63,44);cheek(56,54)
      b(48,19,17,6,steel)
      for(const d of [-1,1])for(const x of [34,39])l(56+d*x,5,56+d*(x+3),15,aqua)
      break
    }
    case 16:{
      o(56,24,16,18,steel);o(56,24,10,12,ink);o(56,24,9,11,'#6642eb')
      r(43,19,2,7,snow);l(45,15,51,9,snow,2)
      for(let i=0;i<7;i++){
        const x=33+7*i,y=i%2?54:62
        for(let v=38;v<y;v++)r(x+3*Math.sin((v+i*3)/3),v,5,1,i%2?lilac:rose)
      }
      o(56,37,26,16,wine);o(56,35,26,15,rose)
      for(const x of [35,45,56,67,77])o(x,44,6,6,lilac)
      o(42,28,4,2,snow);r(35,32,4,3,cream)
      o(56,33,5,5,ink);p([[56,32],[51,44],[61,44]],ink)
      eye(42,36,2);eye(70,36,2);break
    }
    case 17:{
      o(80,34,17,15,lilac);o(80,34,12,10,ink);o(80,34,11,9,'#6642eb')
      p([[39,36],[25,32],[20,22],[10,22],[19,41],[38,51]],pale)
      r(10,21,12,3,snow);pip(14,17);pip(17,7);pip(7,11)
      o(55,40,27,20,steel);o(53,39,25,18,snow)
      b(36,55,39,7,pale);r(35,53,41,3,blue)
      o(55,27,23,9,ink);o(55,25,22,8,red)
      for(let j=0;j<3;j++)for(let x=37+j*6;x<=73-j*6;x+=8)pip(x,26-j*6)
      face(54,42,10)
      break
    }
    case 18:{
      for(const [i,col] of [red,flame,sun,lime,mint,blue,lilac].entries()){
        const rad=31-i*3
        for(let y=-rad;y<=0;y++){
          const w=Math.sqrt(rad*rad-y*y)
          r(56-w,42+y,Math.round(w*2)+1,1,col)
        }
      }
      o(56,42,10,12,'#6642eb')
      for(const [x,y] of [[78,44],[89,45],[93,41],[83,39]])o(x,y,7,6,snow)
      o(29,48,14,13,wine);o(39,38,11,11,flame)
      o(28,47,12,11,red);o(38,39,11,10,red)
      o(37,41,7,7,sun);o(37,41,6,6,ink)
      cord(40,33,68,6,brown,6)
      for(let i=0;i<3;i++)l(25+i*2,49+i*2,68+i*2,7+i*2,cream)
      for(let i=0;i<3;i++)l(58+i*4,11-i*3,67+i*4,20-i*3,steel,2)
      l(22,46,31,55,brown,3)
      break
    }
  }
}

export function paintHybrid(canvas){
  const id=Number(canvas.dataset.hybrid)
  const {g,oval,star,rect}=palette(canvas)
  rect(0,0,112,72,'#38209b')
  for(let y=0;y<72;y+=8)for(let x=0;x<112;x+=8)if((x+y)%16)rect(x,y,8,8,'#4125ab')
  oval(56,36,43,31,'#5432c4')
  oval(56,35,38,29,'#6642eb')
  for(const [x,y,n] of [[10,36,2],[18,57,3],[95,26,2],[24,12,2],[99,53,3],[11,7,1],[84,9,2],[35,64,1],[73,64,1],[105,17,1]])star(x,y,n,n===3?sun:snow)
  oval(56,65,24,2,'#2d1784')
  const layer=document.createElement('canvas')
  layer.width=112;layer.height=72
  sprite(layer,id)
  // Two sharp rings around the silhouette keep fine details visible on projectors.
  const mask=layer.cloneNode(),ctx=mask.getContext('2d')
  ctx.drawImage(layer,0,0)
  ctx.globalCompositeOperation='source-in'
  for(const [radius,color] of [[3,snow],[2,ink]]){
    ctx.fillStyle=color;ctx.fillRect(0,0,112,72)
    for(let i=-radius;i<=radius;i++){
      const d=Math.round(Math.sqrt(radius**2-i**2))
      g.drawImage(mask,i,d);g.drawImage(mask,i,-d)
    }
  }
  g.drawImage(layer,0,0)
}
