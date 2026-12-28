const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)]
document.documentElement.classList.add('js')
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
all('.bio>*,figure img,.tool>*,details,.intro>*,.send>*,footer a,footer p,.turn').forEach((el,i)=>{
 el.style.setProperty('--delay',(i%3)*70+'ms');reveal.observe(el)
})
const video=$('video'),spin=$('.spin')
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
 const y=scene.offsetTop+(scene.offsetHeight-innerHeight)*(last+(i?1:-1)+.5)/3
 scrollTo({top:y,behavior:'smooth'})
})
let last=-1,scheduled=false
function frame(){
 scheduled=false
 const vh=innerHeight,still=flat.matches||reduced.matches
 scene.classList.toggle('is-live',!still)
 scene.classList.toggle('is-rest',still)
 const a=still?0:clamp(scrollY/(vh*.55))
 $('.athlete').style.transform='scale('+(1+a*.24)+') translateY('+(-a*4)+'%)'
 $('.sky').style.transform='scale('+(1+a*.12)+')'
 const box=$('#consultoria').getBoundingClientRect()
 const pos=still?0:clamp(-box.top/Math.max(1,box.height-vh))
 const index=Math.min(2,Math.floor(pos*3))
 if(last!==index){
  last=index;controls[0].disabled=index===0;controls[1].disabled=index===2
  panels.forEach((el,i)=>{el.classList.toggle('current',i===index);photos[i].style.opacity=i===index?1:0})
 }
 photos[index].style.transform='scale('+(1+pos*.12)+')'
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
if(connected){copy.textContent='Falar pelo WhatsApp ↗';statusLine.textContent='Você pode revisar a mensagem antes de enviar.'}
const hint=statusLine.textContent
for(let n=1;n<=7;n++){
 const b=document.createElement('button')
 b.textContent=n;b.setAttribute('aria-label',n+(n===1?' dia':' dias')+' por semana');b.setAttribute('aria-pressed',false)
 b.onclick=()=>{
  const active=b.getAttribute('aria-pressed')==='false'
  all('.days button').forEach(el=>el.setAttribute('aria-pressed',el===b&&active))
  message.textContent=active?'Olá, Heitor! Tenho '+n+(n===1?' dia':' dias')+' por semana para treinar. Como funciona a consultoria online para essa rotina?':original
  statusLine.textContent=hint
 }
 $('.days').append(b)
}
copy.onclick=async()=>{
 if(connected){window.open('https://wa.me/'+number+'?text='+encodeURIComponent(message.textContent),'_blank','noopener,noreferrer');return}
 try{await navigator.clipboard.writeText(message.textContent);statusLine.textContent='Mensagem copiada.'}
 catch{getSelection().selectAllChildren(message);statusLine.textContent='Mensagem selecionada. Use a opção Copiar do dispositivo.'}
}
