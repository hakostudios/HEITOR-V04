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
const take=$('.take'), stage=$('.campaign'), copyIntro=$('.campaign-copy')
const training=$('.training')
const ease=x=>x*x*(3-2*x)
stage.addEventListener('pointermove',e=>{
 if(e.pointerType!=='mouse'||reduced.matches)return
 stage.style.setProperty('--pan',(0.5-e.clientX/innerWidth)*14+'px')
 stage.style.setProperty('--tilt',(0.5-e.clientY/innerHeight)*9+'px')
})
stage.addEventListener('pointerleave',()=>{
 stage.style.removeProperty('--pan')
 stage.style.removeProperty('--tilt')
})
function expose(still){
 const bounds=take.getBoundingClientRect()
 const length=bounds.height-stage.offsetHeight
 const t=still||length<=0?0:clamp(-bounds.top/length)
 const cut=ease(clamp((t-.23)/.46))
 const exit=ease(clamp((t-.06)/.32))
 const wide=ease(clamp((t-.26)/.74))
 const set=(key,value)=>stage.style.setProperty('--'+key,value)
 set('dolly',1+.24*ease(clamp(t/.6)))
 set('exit',exit)
 set('beam',(t*230-55)+'%')
 set('blade',(125-250*cut)+'%')
 set('wide',wide)
 set('advance',t)
 training.style.visibility=t<=.23?'hidden':'visible'
 copyIntro.inert=exit>.95
}
for(const area of [$('figure'),$('.reel'),$('.photos')]){
 area.addEventListener('pointermove',event=>{
  if(reduced.matches || event.pointerType!=='mouse')return
  const rect=area.getBoundingClientRect()
  area.style.setProperty('--x',(event.clientX-rect.left)/rect.width-.5)
  area.style.setProperty('--y',(event.clientY-rect.top)/rect.height-.5)
 })
 area.addEventListener('pointerleave',()=>{
  area.style.setProperty('--x',0)
  area.style.setProperty('--y',0)
 })
}
let last=-1,scheduled=false
function frame(now){
 scheduled=false
 const vh=innerHeight,still=flat.matches||reduced.matches
 scene.classList.toggle('is-live',!still)
 scene.classList.toggle('is-rest',still)
 expose(still)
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
addEventListener('resize',()=>{fit();schedule()})
reduced.onchange=()=>{video.pause();schedule()}
video.onloadedmetadata=schedule
frame()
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
