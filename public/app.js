import { PresenceClock } from './presence-clock.js';
const $ = selector => document.querySelector(selector);
const frame = $('#frame'), status = $('#status'), pause = $('#pause'), presence = $('#presence'), boxes = $('#boxes');
function today() { const d=new Date();return `${d.getFullYear()}-${d.getMonth()+1}-${d.getDate()}`; }
let day=today(),saved;
try { saved=JSON.parse(localStorage.getItem('presence-work-time') || '{}'); } catch { saved={}; }
let clock=new PresenceClock(saved?.day===day ? saved.total : 0);
let running=true,timer,objectUrl,frameSequence=0,inferenceBusy=false,modelReady=false,lastInference=-Infinity,worker;
function persist() { try { localStorage.setItem('presence-work-time',JSON.stringify({day,total:clock.total})); } catch {} }
function stopPresence(message) { clock.stop(performance.now());presence.textContent=message;boxes.replaceChildren();persist(); }
function renderClock() {
  if(today()!==day) { day=today();clock=new PresenceClock();persist(); }
  const seconds=Math.floor(clock.tick(performance.now())/1000);
  $('#counter').textContent=[Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60].map(n=>String(n).padStart(2,'0')).join(':');
  if(clock.present && performance.now()-clock.observedAt>=15000) stopPresence('Detección pendiente · contador en pausa');
}
setInterval(renderClock,250);setInterval(persist,5000);renderClock();
function startDetector() {
  worker=new Worker('/detector-worker.js',{type:'module'});
  worker.onmessage=({data})=>{
    if(data.type==='progress') presence.textContent=`Descargando detector de Hugging Face · ${data.progress}%`;
    if(data.type==='ready') { modelReady=true;presence.textContent='Detector listo · esperando imagen'; }
    if(data.type==='error') { inferenceBusy=false;modelReady=false;stopPresence(data.message); }
    if(data.type==='result') {
      inferenceBusy=false;
      if(!running || document.hidden || performance.now()-data.capturedAt>15000) return;
      const detected=data.people.length>0;
      clock.observe(detected,performance.now());
      presence.textContent=detected ? `Persona detectada · contando tiempo (${Math.round(Math.max(...data.people.map(p=>p.score))*100)}%)` : 'Sin persona visible · contador en pausa';
      boxes.replaceChildren();
      for(const person of data.people) {
        const b=person.box,box=document.createElement('div');box.className='person-box';
        box.style.cssText=`left:${b.xmin*100}%;top:${b.ymin*100}%;width:${(b.xmax-b.xmin)*100}%;height:${(b.ymax-b.ymin)*100}%`;
        boxes.append(box);
      }
    }
  };
  worker.onerror=()=>{modelReady=false;inferenceBusy=false;stopPresence('No se pudo cargar el detector. Recarga para reintentar.');};
  worker.postMessage({type:'load'});
}
async function update() {
  if(!running || document.hidden) return;
  const sequence=++frameSequence;
  try {
    const response=await fetch('/api/frame',{cache:'no-store',signal:AbortSignal.timeout(15000)});
    if(!response.ok) throw new Error('Cámara desconectada. Revisa el PC y su conexión.');
    const blob=await response.blob();
    if(!running || document.hidden || sequence!==frameSequence) return;
    const next=URL.createObjectURL(blob);frame.src=next;frame.hidden=false;
    if(objectUrl) URL.revokeObjectURL(objectUrl);objectUrl=next;
    status.textContent='Conectada · '+new Date().toLocaleTimeString();
    if(modelReady && !inferenceBusy && performance.now()-lastInference>3000) {
      inferenceBusy=true;lastInference=performance.now();
      const bytes=await blob.arrayBuffer();worker.postMessage({type:'detect',image:bytes,capturedAt:lastInference},[bytes]);
    }
  } catch(error) { status.textContent=error.message;stopPresence('Sin imagen · contador en pausa'); }
  if(running && !document.hidden) timer=setTimeout(update,1000);
}
pause.onclick=()=>{
  running=!running;pause.textContent=running?'Pausar':'Reanudar';clearTimeout(timer);frameSequence++;
  if(running) update(); else stopPresence('Cámara pausada · contador en pausa');
};
document.addEventListener('visibilitychange',()=>{clearTimeout(timer);frameSequence++;stopPresence('Página inactiva · contador en pausa');if(!document.hidden && running) update();});
window.addEventListener('pagehide',()=>{clock.stop(performance.now());persist();});
const story=$('#story'),tale=$('#tale');
story.onclick=async()=>{
  story.disabled=true;tale.textContent='Claude está imaginando una historia a partir de una foto…';
  try {const response=await fetch('/api/story',{method:'POST',signal:AbortSignal.timeout(45000)});const data=await response.json();if(!response.ok) throw new Error(data.error || 'No se pudo crear la historia');tale.textContent=data.story;}
  catch(error) {tale.textContent=error.message;}
  finally {story.disabled=false;}
};
startDetector();update();
