'use strict';
const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
const motion=()=>matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth';
const wa=s=>'https://wa.me/5511952313921?text='+encodeURIComponent(s);
all('.zap').forEach(a=>{
 if(a.id!=='send')a.href=wa('Olá, Heitor! Quero conhecer sua consultoria de treino online.');
 a.insertAdjacentHTML('afterbegin','<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.6 17A9.8 9.8 0 1 1 7 20.4L2 22Z"/><path fill="currentColor" stroke="none" d="M8 6.8q-1.4.8-1 3.1 1.6 5.6 7.5 7.1 2.6.3 3-2.1l-3-1.7-1.3 1.3a8.2 8.2 0 0 1-3.8-3.8l1.2-1.1L9.2 6.7Z"/></svg>');
});
const head=$('header'),menu=$('.menu'),gate=$('.gate'),intro=$('#inicio'),prof=$('#professor'),sound=$('#sound');
function toggle(v){head.classList.toggle('open',v);menu.setAttribute('aria-expanded',v);menu.textContent=v?'×':'☰'}
menu.onclick=()=>toggle(!head.classList.contains('open'));
document.addEventListener('click',e=>{if(!menu.contains(e.target)&&head.classList.contains('open'))toggle(false)});
document.onkeydown=e=>{if(e.key==='Escape'&&head.classList.contains('open')){toggle(false);menu.focus()}};
let ac,enabled=false;
function latch(){
 if(!enabled)return;
 const t=ac.currentTime;
 for(const [delay,hz,end,duration,level] of [[0,340,63,.18,.16],[.105,225,43,.8,.24],[.108,905,870,.17,.04]]){
 const o=ac.createOscillator(),g=ac.createGain(),at=t+delay;
 o.frequency.setValueAtTime(hz,at);o.frequency.exponentialRampToValueAtTime(end,at+duration);
 g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(level,at+.007);g.gain.exponentialRampToValueAtTime(.0001,at+duration);o.connect(g);g.connect(ac.destination);o.start(at);o.stop(at+duration+.02)}
}
const AudioEngine=window.AudioContext||window.webkitAudioContext;
if(!AudioEngine)sound.hidden=true;
sound.onclick=()=>{enabled=!enabled;sound.setAttribute('aria-pressed',enabled);if(enabled){ac??=new AudioEngine();ac.resume();latch()}else ac.suspend()};
let height=$('#quem').offsetTop,prevP=-1,drag=null,timer,last=0,queued=false;
const links=all('nav a').map(a=>[a,$(a.hash)]);
function draw(){
 queued=false;
 const y=Math.max(0,scrollY),p=Math.min(1,y/height),s=intro.style;
 if(prevP!==p){
 s.setProperty('--gap',Math.min(50,p*54)+'%');s.setProperty('--turn',p*280+'deg');s.setProperty('--p',p);s.setProperty('--veil',Math.max(0,1-p*3));
 gate.style.visibility=p===1?'hidden':'visible';gate.inert=p>.94;prof.inert=p<.86;head.classList.toggle('in',p>.62);
 if(p>.025&&prevP>=0&&prevP<=.025)latch();prevP=p}
 const max=document.documentElement.scrollHeight-innerHeight;
 $('#progress').style.transform='scaleX('+Math.max(0,(y-height)/(max-height))+')';
 let active;
 for(const [a,el] of links)if(el.getBoundingClientRect().top<innerHeight*.34)active=a;
 if(y>=max-3)active=links.at(-1)[0];
 for(const [a] of links)if(a===active)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')
}
function go(inside=true){scrollTo({top:inside?height:0,behavior:motion()})}
addEventListener('scroll',()=>{
 if(!queued){queued=true;requestAnimationFrame(draw)}
 clearTimeout(timer);const down=scrollY>last;last=scrollY;
 if(last>1&&last<height-1)timer=setTimeout(()=>{if(!drag&&scrollY>1&&scrollY<height-1)go(down?scrollY>46:scrollY>height-46)},220)
},{passive:true});
gate.onpointerdown=e=>{if(e.button||!e.isPrimary||e.target.closest('a,button'))return;drag=[e.clientX,e.clientY,scrollY,e.pointerType==='mouse'];gate.setPointerCapture(e.pointerId)};
gate.onpointermove=e=>{if(drag){let d=Math.hypot(e.clientX-drag[0],drag[3]?e.clientY-drag[1]:0);if(d>5)scrollTo({top:Math.min(height,drag[2]+d*2.8),behavior:'instant'})}else if(e.pointerType==='mouse'){gate.style.setProperty('--rx',(e.clientY/height-.5)*-13+'deg');gate.style.setProperty('--ry',(e.clientX/innerWidth-.5)*17+'deg')}};
gate.onpointerup=()=>{if(drag){drag=null;go()}};
gate.onpointercancel=gate.onlostpointercapture=()=>drag=null;
$('.enter').onclick=e=>{e.preventDefault();go();if(e.detail===0)setTimeout(()=>{if(!prof.inert)$('.bio h2').focus({preventScroll:true})},900)};
draw();
// Registro de exemplo
let values=[20,10],sets=[];
function setUI(){
 const n=sets.length,done=n===3;
 all('output').forEach((o,i)=>o.value=values[i]);$('#reset').disabled=!n&&values.join()==='20,10';
 $('#setTitle').textContent=done?'Exercício concluído':'Série '+(n+1)+' de 3';
 all('.bars i').forEach((el,i)=>el.classList.toggle('filled',i<n));
 $('#adjust').hidden=done;$('#history').hidden=!done;
 if(done)$('#history').innerHTML=sets.map((v,i)=>'<div class="row">Série '+(i+1)+'<span>'+v+' ✓</span></div>').join('');
 $('#status').textContent=done?'3 séries registradas na simulação.':n?'Série '+n+' registrada • '+sets[n-1]:'Ajuste os valores e teste o registro.';
 $('#record').textContent=done?'Testar de novo':'Registrar série';
}
all('#adjust button').forEach((b,i)=>b.onclick=()=>{const k=Math.floor(i/2);values[k]=Math.max(k,Math.min(k?99:300,values[k]+(i%2?1:-1)));setUI()});
function resetSets(){sets=[];values=[20,10];setUI()}
$('#reset').onclick=resetSets;$('#record').onclick=()=>{if(sets.length===3)return resetSets();sets.push(values.join(' kg × '));setUI()};
// Galeria
const rail=$('.film'),frames=all('.film button'),viewer=$('#viewer'),full=$('#expanded'),cap=$('dialog span');
let pic=0,press,moved=false,swipe;
function railUI(){const max=rail.scrollWidth-rail.clientWidth;$('.prev').disabled=rail.scrollLeft<=2;$('.next').disabled=rail.scrollLeft>=max-2;$('.line div').style.width=100*(rail.scrollLeft+rail.clientWidth)/rail.scrollWidth+'%'}
function stops(){return frames.map(f=>Math.min(rail.scrollWidth-rail.clientWidth,f.offsetLeft-frames[0].offsetLeft))}
function move(dir){const points=stops().filter(x=>(x-rail.scrollLeft)*dir>4);if(points.length)rail.scrollTo({left:dir>0?points[0]:points.at(-1),behavior:motion()})}
$('.prev').onclick=()=>move(-1);$('.next').onclick=()=>move(1);rail.onscroll=railUI;
rail.onpointerdown=e=>{if(e.pointerType==='mouse'&&!e.button){press=[e.clientX,rail.scrollLeft];moved=false}};
rail.onpointermove=e=>{if(!press)return;let d=press[0]-e.clientX;if(!moved&&Math.abs(d)>6){moved=true;rail.setPointerCapture(e.pointerId);rail.classList.add('dragging')}if(moved)rail.scrollLeft=press[1]+d};
rail.onpointerleave=()=>{if(!moved)press=null};
rail.onpointerup=rail.onlostpointercapture=rail.onpointercancel=()=>{if(!press)return;const target=rail.scrollLeft+(rail.scrollLeft-press[1])*1.4;press=null;if(moved){rail.classList.remove('dragging');rail.scrollTo({left:stops().reduce((a,b)=>Math.abs(a-target)<Math.abs(b-target)?a:b),behavior:motion()});setTimeout(()=>moved=false,50)}};
function show(i){
 pic=(i+frames.length)%frames.length;const frame=frames[pic],img=frame.querySelector('img');
 viewer.classList.remove('card');full.src=img.src;full.alt=img.alt;cap.textContent=frame.querySelector('span').textContent;if(!viewer.open)viewer.showModal();
 if(motion()==='smooth')full.animate([{opacity:.3},{opacity:1}],{duration:260})
}
frames.forEach((f,i)=>{f.insertAdjacentHTML('beforeend','<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/></svg>');f.onclick=()=>{if(!moved)show(i)}});
$('dialog .next').onclick=()=>show(pic+1);$('dialog .prev').onclick=()=>show(pic-1);
rail.onkeydown=viewer.onkeydown=e=>{if(!['ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();const dir=e.key==='ArrowLeft'?-1:1;if(!viewer.open)move(dir);else if(!viewer.classList.contains('card'))show(pic+dir)};
viewer.onclick=e=>{if(e.target===viewer)viewer.close()};
full.ontouchstart=e=>{swipe=e.touches.length===1?e.touches[0].clientX:null};
full.ontouchend=e=>{if(swipe===null||viewer.classList.contains('card'))return;const dx=e.changedTouches[0].clientX-swipe;if(Math.abs(dx)>48)show(pic+(dx<0?1:-1))};
function measure(){height=$('#quem').offsetTop;railUI();draw()}
addEventListener('resize',measure);addEventListener('load',measure);measure();
// Credencial
const form=$('#profile'),canvas=$('canvas'),ctx=canvas.getContext('2d'),stamp=$('.coin img'),save=$('#save'),ready=$('#ready'),tilt=$('.tilt');
const codes={'Ganhar massa':'Dínamo','Ganhar força':'Atlas','Perder gordura':'Faísca','Ter mais fôlego':'Pulso','Voltar a treinar':'Fênix','Competir':'Apex'};
function options(sel,key,list,index){$(sel).innerHTML=list.map((v,i)=>'<label><input type="radio" name="'+key+'" value="'+v+'" aria-label="'+v+(key==='days'?(i?' dias':' dia'):'')+'" '+(i===index?'checked':'')+'><span>'+v+'</span></label>').join('')}
options('.choices','goal',Object.keys(codes),0);options('.days','days',[1,2,3,4,5,6,7],2);
function profile(){
 const name=$('#name').value.trim(),goal=form.elements.goal.value,n=form.elements.days.value;
 return {name,goal,code:codes[goal],days:n+(n==='1'?' dia':' dias')+' por semana'}
}
function grad(x,y,w,h,...colors){let g=ctx.createLinearGradient(x,y,w,h);colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c));return g}
function block(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
function type(t,x,y,n,f,c,m){ctx.font=n+'px '+f+', Arial, sans-serif';ctx.fillStyle=c;ctx.fillText(t,x,y,m)}
function slash(x,w,c){ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x+w,0);ctx.lineTo(x+w-510,900);ctx.lineTo(x-510,900);ctx.fill()}
function drawPass(){
 const {name,code,goal,days}=profile(),gold='#ffcf27';
 ctx.clearRect(0,0,1440,900);ctx.save();ctx.beginPath();ctx.roundRect(0,0,1440,900,57);ctx.clip();
 block(0,0,1440,900,grad(0,0,1440,680,'#39393b','#141415','#090909','#242426'));
 for(let i=0;i<1440;i+=20)for(let j=0;j<900;j+=20){block(i,j,4,4,'#00000038');block(i,j+4,4,1,'#ffffff15')}
 slash(1130,9,'#ffffff14');slash(1170,215,grad(820,50,1390,530,'#550003','#ff2736','#910006'));slash(1406,22,'#d60e1a');slash(1450,190,grad(1450,240,860,750,'#480508','#d4161b','#550202'));
 block(0,618,1440,282,grad(0,618,0,900,'#101011ee','#080809'));block(70,618,1300,2,'#ffffff44');block(73,75,12,56,gold);
 type('PROFESSOR HEITOR',110,119,47,'O','#fff',700);type('FORMANDO MUTANTES',74,185,34,'M','#c0c0c3',675);
 type('CODINOME',74,310,34,'M',gold,650);type(code.toUpperCase(),62,456,154,'O',grad(0,355,0,490,'#ffffff','#c5c5c8','#818187'),825);
 type(name.toUpperCase()||'MUTANTE',74,553,54,'S','#fff',810);
 if(stamp.complete&&stamp.naturalWidth){ctx.save();ctx.beginPath();ctx.arc(1136,321,233,0,Math.PI*2);ctx.clip();ctx.drawImage(stamp,874,68,527,527);ctx.restore()}
 type('OBJETIVO',74,704,33,'M','#bdbdc0',560);type(goal,72,784,56,'S','#fff',540);block(645,681,2,104,'#ffffff44');
 type('FREQUÊNCIA',708,704,33,'M','#bdbdc0',610);type(days,706,784,56,'S','#fff',612);
 block(72,841,1296,6,'#3f4043');block(72,841,1296*parseInt(days)/7,6,gold);
 ctx.lineWidth=7;ctx.strokeStyle=grad(0,0,1440,800,'#eee','#424244','#a6a6a9','#151518','#87878a');ctx.beginPath();ctx.roundRect(3,3,1434,894,54);ctx.stroke();ctx.restore();
 canvas.setAttribute('aria-label',[name||'Mutante','Codinome '+code,goal,days].join('. '));
}
form.oninput=drawPass;stamp.addEventListener('load',drawPass);document.fonts.ready.then(drawPass);drawPass();
$('.art').onpointermove=e=>{if(e.pointerType!=='mouse')return;const b=e.currentTarget.getBoundingClientRect(),x=(e.clientX-b.x)/b.width,y=(e.clientY-b.y)/b.height;tilt.style.setProperty('--yaw',((x-.5)*32)+'deg');tilt.style.setProperty('--pitch',((.5-y)*26)+'deg');tilt.style.setProperty('--shine',(100-100*x)+'%')};
$('.art').onpointerleave=()=>tilt.removeAttribute('style');
let blobURL;
form.onsubmit=e=>{
 e.preventDefault();const {name,days,goal,code}=profile();drawPass();
 save.href=canvas.toDataURL('image/png');
 canvas.toBlob(blob=>{if(blob&&!ready.hidden){if(blobURL)URL.revokeObjectURL(blobURL);blobURL=URL.createObjectURL(blob);save.href=blobURL}},'image/png');
 $('#send').href=wa('Olá, Heitor! '+(name?'Sou '+name+'. ':'')+'Criei minha credencial mutante ('+code+'). Quero '+goal.toLowerCase()+' e posso treinar '+days+'. Como funciona a consultoria online?');
 $('#outcome').textContent=(name?name+', seu':'Seu')+' codinome é '+code+'. Sua meta é '+goal.toLowerCase()+' com '+days+' de treino.';
 form.hidden=true;ready.hidden=false;$('#ready h3').focus({preventScroll:true});$('#perfil').scrollIntoView({block:'start',behavior:motion()});
 if(motion()==='smooth')tilt.animate([{transform:'rotateY(-84deg) scale(.82)',opacity:.2},{transform:'rotateY(16deg) rotateZ(-7deg) scale(1.025)',opacity:1,offset:.7},{transform:getComputedStyle(tilt).transform}],{duration:850,easing:'cubic-bezier(.22,.7,.3,1)'});
};
$('#openCard').onclick=()=>{viewer.classList.add('card');full.src=save.href;full.alt=canvas.getAttribute('aria-label');cap.textContent='No celular, segure a imagem para salvar.';viewer.showModal()};
$('#edit').onclick=()=>{ready.hidden=true;form.hidden=false;save.removeAttribute('href');$('#send').removeAttribute('href');form.scrollIntoView({block:'center',behavior:motion()});$('#name').focus({preventScroll:true})};
