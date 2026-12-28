const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)]

const reduced=matchMedia('(prefers-reduced-motion:reduce)'),flat=matchMedia('(max-height:630px)')
const menu=$('#menu'),nav=$('nav')
function toggle(open){
 nav.classList.toggle('open',open)
 menu.setAttribute('aria-expanded',open)
 menu.textContent=open?'Fechar':'Menu'
}
menu.onclick=()=>toggle(!nav.classList.contains('open'))
document.addEventListener('click',e=>{if(!menu.contains(e.target))toggle(false)})
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('open')){toggle(false);menu.focus()}})
function fit(){
 for(const el of all('.name')){
  const width=el.parentElement.clientWidth-2*parseFloat(getComputedStyle(el.parentElement).paddingLeft)
  el.style.transform='scaleX('+((width+el.offsetHeight*.016)/el.offsetWidth)+')'
 }
}
fit();document.fonts.ready.then(fit)
const reveal=new IntersectionObserver(entries=>entries.forEach(e=>{
 if(e.isIntersecting){e.target.classList.add('arrive');reveal.unobserve(e.target)}
}))
all('.tool>*,details,.intro>*,.send>*,footer a,footer p,.turn').forEach((el,i)=>{
 el.style.setProperty('--delay',(i%3)*70+'ms');reveal.observe(el)
})
const video=$('video'),spin=$('.spin')
const warmVideo = new IntersectionObserver(([entry], observer) => {
  if (!entry.isIntersecting) return
  video.preload = 'metadata'
  observer.disconnect()
}, {rootMargin:'600px 0px'})
warmVideo.observe(spin)
let manual=false,dragStart,angle=0,dragged=false
function seek(f){
 if(!video.duration||!Number.isFinite(f))return
 const time=((f%1+1)%1)*(video.duration-.042)
 if(Math.abs(video.currentTime-time)>.018)video.currentTime=time
}
function rotate(){
 manual=true
 if(reduced.matches){seek(video.currentTime/video.duration+.125);return}
 video.paused?video.play().catch(()=>seek(.06)):video.pause()
}
spin.onclick=()=>{if(!dragged)rotate();dragged=false}
$('.turn').onclick=rotate
spin.onpointerdown=e=>{
 dragStart=e.clientX;angle=video.currentTime/(video.duration||5);dragged=false;spin.setPointerCapture(e.pointerId)
}
spin.onpointermove=e=>{
 if(dragStart==null||Math.abs(e.clientX-dragStart)<5)return
 manual=dragged=true;video.pause();seek(angle+(e.clientX-dragStart)/spin.clientWidth)
}
spin.onpointerup=spin.onpointercancel=()=>dragStart=null
video.onended=()=>{manual=false;seek(0)}
video.onerror=()=>{spin.disabled=true;$('.turn').hidden=true;spin.innerHTML='<img src="assets/h.webp" style="width:100%" alt="Monograma de Heitor">'}
new IntersectionObserver(([entry])=>{if(!entry.isIntersecting){video.pause();manual=false}}).observe(spin)
video.onplay=()=>{$('.turn').textContent='Pausar giro';spin.setAttribute('aria-label','Pausar giro')}
video.onpause=()=>{$('.turn').textContent='Girar o H ↻';spin.setAttribute('aria-label','Girar o monograma de Heitor')}
const panels=all('article'),photos=all('.photos img'),clamp=x=>Math.max(0,Math.min(1,x))
const scene=$('#consultoria'),controls=all('.controls button')
controls.forEach((b,i)=>b.onclick=()=>{
 const y=scene.offsetTop+(scene.offsetHeight-$('.pinned').offsetHeight)*(last+(i?1:-1)+.5)/3
 scrollTo({top:y,behavior:'smooth'})
})
const opening = $('.opening')
const stage = $('.stage')
const expand = $('.expand')
const about = $('.portrait-panel')
const canvas = $('#metal')
const lettering = $('.lettering')
const cinema = $('.cinema')
const frameImage = $('.frame')
const tagline = $('.baseline')
const header = $('header')
const smooth = value => {
  const t=clamp(value)
  return t*t*(3-2*t)
}
let geometry, renderer, lastTime=0, progress=0, initialized=false

function measure() {
  const width = stage.clientWidth
  const height = stage.clientHeight
  const unit = lettering.offsetWidth/872
  geometry = {
    width, height, unit,
    eyeX: lettering.offsetLeft + 334*unit,
    eyeY: lettering.offsetTop + 74*unit,
    distance: $('#sobre').getBoundingClientRect().top + scrollY,
    // Clearance accounts for the slant of the original O, including on portrait screens.
    crossing: Math.max((width+.19*height)/43, height/105)
  }
  renderer?.resize(width,height)
}
function prepareMetal() {
  if (reduced.matches || renderer || !lettering.naturalWidth) return
  try {
    renderer = createMetal(canvas,lettering)
    if (renderer) {
      renderer.resize(geometry.width,geometry.height)
      schedule()
    }
  } catch (error) {
    console.warn('Projeção por CSS ativa.',error)
  }
}
canvas.addEventListener('webglcontextlost',event=>{
  event.preventDefault()
  renderer=null
  stage.classList.remove('enhanced')
  schedule()
})
canvas.addEventListener('webglcontextrestored',prepareMetal)

function fullFrame(full) {
  stage.classList.toggle('full',full)
  expand.setAttribute('aria-pressed',String(full))
  expand.setAttribute('aria-label',full?'Voltar à abertura':'Ver composição completa')
  measure()
  schedule()
}
expand.onclick=()=>fullFrame(!stage.classList.contains('full'))
document.addEventListener('keydown',event=>{
  if(event.key==='Escape' && stage.classList.contains('full')) fullFrame(false)
})
for(const area of [stage,$('figure'),$('.reel'),$('.photos')]){
  const target=area===stage ? window : area
  target.addEventListener('pointermove',event=>{
    if(reduced.matches || event.pointerType!=='mouse' || (area===stage && progress===1)) return
    const rect=area.getBoundingClientRect()
    area.style.setProperty('--x',(event.clientX-rect.left)/rect.width-.5)
    area.style.setProperty('--y',(event.clientY-rect.top)/rect.height-.5)
  },{passive:true})
  target.addEventListener('pointerleave',()=>{
    area.style.setProperty('--x',0)
    area.style.setProperty('--y',0)
  })
}

function projection(t) {
  const {unit,crossing}=geometry
  if (t<=.6) return unit*(1+.9*t*t+5.6*t*t*t)
  const start=unit*2.5336
  if (t<=.9) {
    const u=(t-.6)/.3
    return start*Math.pow(crossing/start,u*(.31+.69*u))
  }
  return crossing*Math.pow(5,(t-.9)*10)
}

function drawLettering(now) {
  const {width,height,eyeX,eyeY,unit}=geometry
  const centre=smooth((progress-.16)/.63)
  const x=eyeX+(width*.5-eyeX)*centre
  const y=eyeY+(height*.5-eyeY)*centre
  const scale=projection(progress)
  if(renderer && !reduced.matches) {
    const light=progress<.01 ? (now%7400)/3600-.26 : .05+progress*1.15
    renderer.draw(x,y,scale,progress,light)
    stage.classList.add('enhanced')
  } else {
    lettering.style.transform='translate('+(x-eyeX)+'px,'+(y-eyeY)+'px) scale('+scale/unit+')'
  }
}

function openingShot(now) {
  if (scrollY>8 && stage.classList.contains('full')) fullFrame(false)
  const {distance}=geometry
  const target=reduced.matches ? 0 : clamp(scrollY/distance)
  const elapsed=Math.min(50,now-lastTime)
  lastTime=now
  if (!initialized || reduced.matches || scrollY>distance+12 || Math.abs(progress-target)>.3) {
    progress=target
  } else {
    progress+=(target-progress)*(1-Math.exp(-elapsed/52))
    if(Math.abs(progress-target)<.0004) progress=target
  }
  initialized=true
  const complete=progress>=1
  opening.style.visibility=complete?'hidden':'visible'
  const shown=smooth((progress-.895)/.075)
  const controls=1-smooth(progress/.16)
  stage.style.setProperty('--controls',controls)
  stage.inert=progress>.16
  header.style.opacity=controls
  header.inert=progress>.16
  about.inert=!reduced.matches && progress<.9
  // Keep the portrait under the aperture until its normal scroll position takes over.
  about.style.visibility=(!reduced.matches && progress<.86) ? 'hidden' : 'visible'
  about.style.transform=(!reduced.matches && progress>=.86 && scrollY<distance)
    ? 'translateY('+(scrollY-distance)+'px)' : 'none'
  about.style.setProperty('--drift',((1-shown)*42)+'px')
  if(reduced.matches) about.style.setProperty('--drift','0px')
  cinema.style.opacity=1-shown
  cinema.style.setProperty('--ambient',1-smooth((progress-.56)/.32))
  frameImage.style.opacity=1-smooth((progress-.59)/.29)
  tagline.style.opacity=1-smooth((progress-.035)/.19)
  if(!complete && !reduced.matches) drawLettering(now)
  if(reduced.matches) lettering.style.transform='none'
  if(progress!==target) schedule()
}

// The specular pass runs only while visible. No perpetual render loop below the fold.
let gleamTimer
function lightPass() {
  clearTimeout(gleamTimer)
  if(document.hidden || !renderer || reduced.matches || progress>=.01) return
  const now=performance.now()
  if(!scheduled) drawLettering(now)
  const phase=now%7400
  gleamTimer=setTimeout(lightPass,phase<4850 ? 42 : 7400-phase)
}
document.addEventListener('visibilitychange',lightPass)


let last=-1,scheduled=false
function frame(now){
 scheduled=false
 const vh=innerHeight,still=flat.matches||reduced.matches
 scene.classList.toggle('is-live',!still)
 scene.classList.toggle('is-rest',still)
 const previous=progress
 openingShot(now)
 if(progress<.01 && previous>=.01) lightPass()
 $('.reel').style.setProperty('--pitch',still?'0deg':(spin.getBoundingClientRect().top/vh-.3)*18+'deg')
 const box=scene.getBoundingClientRect()
 const pos=still?0:clamp(-box.top/Math.max(1,box.height-$('.pinned').offsetHeight))
 const index=Math.min(2,Math.floor(pos*3))
 if(last!==index){
  last=index;controls[0].disabled=index===0;controls[1].disabled=index===2
  panels.forEach((el,i)=>{el.classList.toggle('current',i===index);photos[i].style.opacity=i===index?1:0})
 }
 photos[index].style.transform='scale('+(1+pos*.12)+')'
 const portrait=$('figure')
 const portraitY=portrait.getBoundingClientRect().top
 const retreat=still ? 0 : clamp(-portraitY/vh)
 portrait.querySelector('img').style.scale=1+retreat*.1
 const offset=clamp((vh-box.top)/vh)
 $('.photos').style.clipPath=still?'none':'inset('+((1-offset)*18)+'% 0 0 0)'
 const r=spin.getBoundingClientRect()
 if(!manual&&!still&&r.top<vh&&r.bottom>0)seek((vh-r.top)/(vh+r.height)-.5)
}
function schedule(){if(!scheduled){scheduled=true;requestAnimationFrame(frame)}}
addEventListener('scroll',schedule,{passive:true})
addEventListener('resize',()=>{fit();measure();schedule()})
reduced.onchange=()=>{
 video.pause()
 stage.classList.remove('enhanced')
 measure()
 prepareMetal()
 schedule()
 lightPass()
}
video.onloadedmetadata=schedule
measure()
frame(performance.now())
lettering.decode().then(()=>{
 measure()
 prepareMetal()
 schedule()
 lightPass()
}).catch(()=>stage.classList.remove('enhanced'))
const message=$('#message'),original=message.textContent,copy=$('#copy'),statusLine=$('#status')
const number=window.heitorWhatsApp||'',connected=/^[1-9]\d{9,14}$/.test(number)
const whatsapp=$('#whatsapp')
function setContactLink(){
 whatsapp.href='https://wa.me/'+(connected?number:'')+'?text='+encodeURIComponent(message.textContent)
}
setContactLink()
if(connected){
 whatsapp.firstChild.textContent='Falar pelo WhatsApp '
 statusLine.textContent='Você pode revisar a mensagem antes de enviar.'
}
const hint=statusLine.textContent
for(let n=1;n<=7;n++){
 const b=document.createElement('button')
 b.textContent=n;b.setAttribute('aria-label',n+(n===1?' dia':' dias')+' por semana');b.setAttribute('aria-pressed',false)
 b.onclick=()=>{
  const active=b.getAttribute('aria-pressed')==='false'
  all('.days button').forEach(el=>el.setAttribute('aria-pressed',el===b&&active))
  message.textContent=active?'Olá, Heitor! Tenho '+n+(n===1?' dia':' dias')+' por semana para treinar. Como funciona a consultoria online para essa rotina?':original
  setContactLink()
  statusLine.textContent=hint
 }
 $('.days').append(b)
}
copy.onclick=async()=>{
 try{await navigator.clipboard.writeText(message.textContent);statusLine.textContent='Mensagem copiada.'}
 catch{getSelection().selectAllChildren(message);statusLine.textContent='Mensagem selecionada. Use a opção Copiar do dispositivo.'}
}
