// Square-wave lead and triangle harmony. Notes are [MIDI key, ms, optional slide to key].
// Zero is a rest. The pick accents follow the card's lift and bounce.
const scores={
  enable:[[[72,74],[79,125]]],
  pick:[
    [[60,66,67],[0,105],[67,58],[72,58],[76,58],[79,62],[0,91],[84,168]],
    [[48,95],[0,76],[48,120],[55,116],[0,91],[64,202]]
  ],
  buzz:[
    [[67,55,79],[79,62],[0,26],[79,131]],
    [[55,117],[0,26],[67,134]]
  ],
  right:[
    [[72,82],[76,82],[79,82],[84,146],[0,36],[83,75],[84,235]],
    [[48,164],[55,164],[60,100],[67,75],[64,252]]
  ],
  wrong:[
    [[54,143],[0,34],[53,285,45]],
    [[42,143],[0,34],[41,285,33]]
  ],
  cat:[
    [[67,83,79],[79,45],[78,40],[79,45],[79,182,65],[0,91],[72,52,81],[81,131,72]],
    [[55,83,67],[67,130],[67,182,53],[0,91],[60,52,69],[69,131,60]]
  ],
  double:[
    [[76,48],[79,48],[84,94],[0,47],[79,48],[84,48],[88,173]],
    [[52,96],[60,94],[0,47],[55,96],[64,186]]
  ],
  shield:[
    [[55,89,67],[62,84,74],[67,110,79],[74,231]],
    [[43,173],[55,110],[62,243]]
  ],
  extra:[
    [[72,54],[0,97],[76,54],[0,97],[79,54],[84,136]],
    [[60,54],[0,97],[64,54],[0,97],[67,54],[72,156]]
  ],
  risk:[
    [[66,121,60],[0,42],[66,121,60],[0,42],[54,182]],
    [[42,121],[0,42],[42,121],[0,42],[36,182]]
  ],
  rush:[
    [[81,49],[0,75],[81,49],[0,51],[81,49],[0,27],[81,49],[0,12],[81,103,69]],
    [[57,49],[0,75],[57,49],[0,51],[57,49],[0,27],[57,49],[0,12],[57,103,45]]
  ],
  half:[
    [[79,65],[75,65],[72,65],[67,65],[63,65],[60,164,48]],
    [[55,130],[48,130],[43,65],[48,164,36]]
  ]
}
const hz=key=>440*2**((key-69)/12)
export function playCue(ctx,output,name,start){
  if(!Object.hasOwn(scores,name))return
  scores[name].forEach((notes,voice)=>{
    let time=start
    for(const [key,ms,slide] of notes){
      const end=time+ms/1000
      if(key){
        const osc=ctx.createOscillator(),env=ctx.createGain()
        osc.type=voice?'triangle':'square'
        osc.frequency.setValueAtTime(hz(key),time)
        if(slide)osc.frequency.exponentialRampToValueAtTime(hz(slide),end)
        const peak=voice ? .16 : .09
        env.gain.setValueAtTime(0,time)
        env.gain.linearRampToValueAtTime(peak,time+.004)
        env.gain.exponentialRampToValueAtTime(peak*.42,end-.018)
        env.gain.linearRampToValueAtTime(0,end-.002)
        osc.connect(env).connect(output)
        osc.start(time)
        osc.stop(end)
      }
      time=end
    }
  })
}

export function hallAudio(){
  const controls=document.createElement('div')
  controls.className='hall-sfx'
  controls.innerHTML=`<button type="button" aria-label="Звук в зале" aria-pressed="false">
    <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M1 8h5V6h2V4h2V2h2v20h-2v-2H8v-2H6v-2H1z"/>
      <path class="waves" d="M14 7h2v2h2v6h-2v2h-2v-3h2v-4h-2zM17 3h2v2h2v3h2v8h-2v3h-2v2h-2v-3h2v-3h2V9h-2V6h-2z"/>
      <path class="cross" d="M14 8h3v3h-3zm6 0h3v3h-3zm-3 3h3v3h-3zm-3 3h3v3h-3zm6 0h3v3h-3z"/>
    </svg><span>Включить звук</span></button>
    <input type="range" min="1" max="100" aria-label="Громкость звуков зала"><output></output>`
  const button=controls.querySelector('button'),slider=controls.querySelector('input')
  const label=button.querySelector('span'),level=controls.querySelector('output')
  const Audio=window.AudioContext||window.webkitAudioContext
  const pending=[]
  let ctx,master,current,nextStart=0,muted=localStorage.getItem('vz-hall-muted')==='1'
  slider.value=localStorage.getItem('vz-hall-volume')||60
  const enabled=()=>!muted&&ctx?.state==='running'
  function update(){
    const on=enabled()
    if(!on)pending.length=0
    button.setAttribute('aria-pressed',String(on))
    button.title=on?'Выключить звук':'Включить звук'
    label.textContent=on?'Звук':button.title
    slider.hidden=level.hidden=!on
    level.textContent=slider.value+'%'
    if(master)master.gain.setTargetAtTime(on?slider.valueAsNumber/100:0,ctx.currentTime,.008)
  }
  // SSE can outrun the view request. Wait for the matching frame, dropping stale cues.
  function sync(version,cue){
    if(!enabled())return
    const now=performance.now()
    if(cue)pending.push({...cue,at:now})
    while(pending.length&&(pending[0].version<=version||now-pending[0].at>1500)){
      const {name,at}=pending.shift()
      if(now-at<=1500)play(name)
    }
  }
  function play(name){
    if(!enabled())return
    // Keep rapid steals distinct and fade the previous cue before the next one.
    const start=Math.max(ctx.currentTime+.035,nextStart)
    if(current)current.gain.setTargetAtTime(0,start-.012,.004)
    current=ctx.createGain()
    current.connect(master)
    playCue(ctx,current,name,start)
    nextStart=start+.115
  }
  function init(){
    if(ctx)return
    ctx=new Audio()
    master=ctx.createGain()
    master.connect(ctx.destination)
    ctx.onstatechange=update
  }
  button.onclick=async()=>{
    muted=enabled()
    localStorage.setItem('vz-hall-muted',muted?'1':'0')
    if(!muted){
      try{
        init()
        await ctx.resume()
        update()
        play('enable')
      }catch{label.textContent='Повторить включение'}
    }else update()
  }
  slider.oninput=()=>{
    localStorage.setItem('vz-hall-volume',slider.value)
    update()
  }
  if(!Audio)controls.hidden=true
  else{
    // Autoplay policy may leave the context suspended until the projector operator clicks.
    if(!muted)try{init()}catch{}
    update()
  }
  return {controls,sync}
}
