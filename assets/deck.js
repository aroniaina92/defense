/* Moteur de la présentation : navigation, notes, chrono, vue d'ensemble, guide, zoom.
   En principe, il n'est pas nécessaire de modifier ce fichier. */
(function(){
"use strict";
/* ================= notes de l'orateur =================
   Lues dans le document : chaque diapositive contient un bloc ::: notes
   avec ::: speech (discours complet) et ::: bullets (points clés). */
const NOTES = Array.from(document.querySelectorAll("#stage > .slide")).map(s=>{
  const sp=s.querySelector(".notes .speech"), bl=s.querySelectorAll(".notes .bullets li");
  return {s: sp ? Array.from(sp.querySelectorAll("p")).map(p=>p.innerHTML) : [],
          b: Array.from(bl).map(li=>li.innerHTML)};
});
/* ================= helpers ================= */
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
const NS="http://www.w3.org/2000/svg";
function el(tag,attrs,parent,text){const e=document.createElementNS(NS,tag);for(const k in attrs)e.setAttribute(k,attrs[k]);if(text!=null)e.textContent=text;if(parent)parent.appendChild(e);return e}
const css=v=>getComputedStyle(document.documentElement).getPropertyValue(v).trim();
const fr=(v,d)=>v.toLocaleString("fr-FR",{minimumFractionDigits:d,maximumFractionDigits:d});
function showTip(tip,html,evt,host){tip.innerHTML=html;tip.classList.add("show");const r=host.getBoundingClientRect(),sc=r.width/host.offsetWidth;let x=(evt.clientX-r.left)/sc+16,y=(evt.clientY-r.top)/sc+12;if(x>host.offsetWidth-360)x-=380;tip.style.left=x+"px";tip.style.top=y+"px"}
function hideTip(tip){tip.classList.remove("show")}

/* ================= deck engine ================= */
const slides=$$("#stage > .slide"),N=slides.length;
/* pagination en bas à droite (absente des couvertures) */
slides.forEach((s,i)=>{if(s.matches(".s-cover"))return;const p=document.createElement("div");p.className="pgnum";p.textContent=(i+1)+" / "+N;s.appendChild(p)});
let cur=0,showBullets=false,notesFs=1;
const startTimes=[];let timerOn=false,t0=0,elapsed=0,slideT0=0,slideElapsed=0;
const cumTarget=[];slides.reduce((a,s,i)=>(cumTarget[i]=a+ +s.dataset.sec,cumTarget[i]),0);
const mmss=s=>{s=Math.max(0,Math.round(s));return Math.floor(s/60)+":"+String(s%60).padStart(2,"0")};
function fit(){const vp=$("#viewport"),w=vp.clientWidth,h=vp.clientHeight,g=document.body.classList.contains("is-fs")||document.body.classList.contains("audience")?0:16,s=Math.min((w-g)/1600,(h-g)/900);const st=$("#stage");st.style.transform=`translate(${-800*s}px,${-450*s}px) scale(${s})`}
function frags(i){return $$("#stage > .slide:nth-child("+(i+1)+") .frag")}
function counters(i){slides[i].querySelectorAll("[data-count]").forEach(c=>{const end=+c.dataset.count;if(matchMedia("(prefers-reduced-motion: reduce)").matches){c.textContent=end.toLocaleString("fr-FR");return}const t=performance.now();(function step(n){const p=Math.min(1,(n-t)/1100),e=1-Math.pow(1-p,3);c.textContent=Math.round(end*e).toLocaleString("fr-FR");if(p<1)requestAnimationFrame(step)})(t)})}
function go(i,fromBack){
  i=Math.max(0,Math.min(N-1,i));
  if(i!==cur){slideElapsed=0;slideT0=performance.now()}
  slides[cur].classList.remove("active");cur=i;const s=slides[i];
  s.classList.add("active");void s.offsetWidth;
  frags(i).forEach(f=>f.classList.toggle("on",!!fromBack));
  counters(i);
  $("#count").textContent=(i+1)+" / "+N;$("#stitle").textContent=s.dataset.title;
  $("#progress").style.width=((i+1)/N*100)+"%";
  renderNotes();
  if(!PRESENTER)try{history.replaceState(null,"","#s"+(i+1))}catch(e){}
  sync();
}
function next(){const f=frags(cur).find(f=>!f.classList.contains("on"));if(f){f.classList.add("on");sync();return}if(cur<N-1)go(cur+1)}
function prev(){const on=frags(cur).filter(f=>f.classList.contains("on"));if(on.length){on[on.length-1].classList.remove("on");sync();return}if(cur>0)go(cur-1,true)}
function renderNotes(){
  const n=NOTES[cur];$("#speech").innerHTML=n.s.map(p=>"<p>"+p+"</p>").join("");
  $("#bullets").innerHTML=n.b.map(b=>"<li>"+b+"</li>").join("");
  $("#target").textContent=mmss(+slides[cur].dataset.sec);$("#cum").textContent=mmss(cumTarget[cur]);
  $("#next-prev").textContent=cur<N-1?slides[cur+1].dataset.title:"Fin";
  $("#speech").hidden=showBullets;$("#bullets").hidden=!showBullets;
  $("#t-speech").setAttribute("aria-pressed",!showBullets);$("#t-bullets").setAttribute("aria-pressed",showBullets);
}
function setNotesSize(){$("#speech").style.fontSize=(notesFs*100)+"%";$("#bullets").style.fontSize=(notesFs*100)+"%"}
function tick(){
  const now=performance.now();
  const tot=elapsed+(timerOn?(now-t0)/1000:0);
  const sl=slideElapsed+(timerOn?(now-slideT0)/1000:0);
  $("#clock").textContent=mmss(tot)+" / "+mmss(cumTarget[N-1]);
  $("#slide-clock").textContent=mmss(sl);
  const tgt=+slides[cur].dataset.sec,p=Math.min(1,sl/tgt),pace=$("#pace");pace.style.width=(p*100)+"%";
  pace.style.background=sl>tgt*1.15?css("--no"):sl>tgt*.85?css("--warn"):css("--ok");
  $("#clock").style.color=tot>cumTarget[cur]+20?"#f0a58f":"";
  requestAnimationFrame(tick);
}
function toggleTimer(){const now=performance.now();if(timerOn){elapsed+=(now-t0)/1000;slideElapsed+=(now-slideT0)/1000}else{t0=now;slideT0=now}timerOn=!timerOn;$("#b-timer").setAttribute("aria-pressed",timerOn)}
function toggleNotes(){const a=$("#app"),on=!a.classList.contains("with-notes");a.classList.toggle("with-notes",on);$("#b-notes").setAttribute("aria-pressed",on);setTimeout(fit,380);fit()}
function overview(){
  const ov=$("#overview"),open=ov.hidden;ov.hidden=!open;$("#b-over").setAttribute("aria-pressed",open);
  if(!open)return;ov.innerHTML="";
  slides.forEach((s,i)=>{const b=document.createElement("button");b.className="thumb"+(i===cur?" cur":"");
    const box=document.createElement("div");box.className="box";const c=s.cloneNode(true);c.classList.add("active");c.querySelectorAll(".frag").forEach(f=>f.classList.add("on"));c.querySelectorAll(".rise").forEach(r=>r.classList.remove("rise"));box.appendChild(c);
    b.appendChild(box);const cap=document.createElement("div");cap.className="cap";cap.innerHTML=`<b>${i+1}. ${s.dataset.title}</b><span>${mmss(+s.dataset.sec)}</span>`;b.appendChild(cap);
    b.onclick=()=>{ov.hidden=true;$("#b-over").setAttribute("aria-pressed",false);go(i)};ov.appendChild(b);
    requestAnimationFrame(()=>{c.style.transform=`scale(${box.clientWidth/1600})`})});
}
function buildGuide(){
  const g=$("#guide");g.innerHTML="";
  const hd=document.createElement("header");hd.innerHTML=`<button class="bbtn back" id="g-back" style="color:var(--ink);border-color:var(--line)">← Retour à la présentation</button><h1>Guide de l'orateur · Thèse baie de Ranobe</h1><p>${N} diapositives · durée cible ${mmss(cumTarget[N-1])} · discours complet et points clés par diapositive</p>`;g.appendChild(hd);
  slides.forEach((s,i)=>{const sec=document.createElement("section");sec.className="gslide";
    const box=document.createElement("div");box.className="box";const c=s.cloneNode(true);c.classList.add("active");c.querySelectorAll(".rise").forEach(r=>r.classList.remove("rise"));c.querySelectorAll(".frag").forEach(f=>f.classList.add("on"));box.appendChild(c);
    const txt=document.createElement("div");txt.innerHTML=`<div class="meta">Diapo ${i+1} · ${mmss(+s.dataset.sec)} · cumul ${mmss(cumTarget[i])}</div><h2>${s.dataset.title}</h2><div class="sp">${NOTES[i].s.map(p=>"<p>"+p+"</p>").join("")}</div>`;
    const ul=document.createElement("ul");ul.innerHTML=NOTES[i].b.map(b=>"<li>"+b+"</li>").join("");txt.appendChild(ul);
    sec.appendChild(box);sec.appendChild(txt);g.appendChild(sec)});
  $("#g-back").onclick=()=>{document.body.classList.remove("guide-mode");try{history.replaceState(null,"","#s"+(cur+1))}catch(e){};fit()};
}
function openGuide(){buildGuide();document.body.classList.add("guide-mode");window.scrollTo(0,0);try{history.replaceState(null,"","#guide")}catch(e){}}
function fullscreen(){const d=document;try{if(!d.fullscreenElement)d.documentElement.requestFullscreen().catch(()=>{});else d.exitFullscreen()}catch(e){}}


/* ================= vue présentateur (deux fenêtres) =================
   S ouvre une seconde fenêtre « présentateur » : diapo en cours, diapo suivante,
   notes et chrono. La fenêtre d'origine devient la vue « public » (sans barre),
   à partager dans Zoom / Meet / Teams ou à placer sur le projecteur.
   Les deux fenêtres restent synchronisées, quelle que soit celle qui est pilotée. */
const PRESENTER=location.hash==="#presenter";
let peer=PRESENTER?window.opener:null,applying=false,bc=null;
try{bc=new BroadcastChannel("deck-sync")}catch(e){}
function send(m){m.deck=1;try{if(peer&&!peer.closed)peer.postMessage(m,"*")}catch(e){}try{bc&&bc.postMessage(m)}catch(e){}}
function state(){return{t:"state",i:cur,f:frags(cur).filter(f=>f.classList.contains("on")).length}}
let ready=false;
function sync(){if(!applying&&ready)send(state());if(PRESENTER)renderNext()}
function apply(st){applying=true;try{if(st.i!==cur)go(st.i);frags(cur).forEach((f,j)=>f.classList.toggle("on",j<st.f));if(PRESENTER)renderNext()}finally{applying=false}}
function onMsg(m){if(!m||!m.deck)return;
  if(m.t==="state")apply(m);
  else if(m.t==="hello"&&!PRESENTER){document.body.classList.add("audience");send(state())}
  else if(m.t==="bye"&&!PRESENTER){document.body.classList.remove("audience")}
  else if(m.t==="ask"&&PRESENTER){send(state())}}
window.addEventListener("message",e=>onMsg(e.data));
if(bc)bc.onmessage=e=>onMsg(e.data);
function openPresenter(){
  const url=location.href.split("#")[0]+"#presenter";
  const w=window.open(url,"deck-presenter","width=1400,height=860");
  if(!w){alert("Autorisez les fenêtres pop-up pour ce fichier, puis réessayez.");return}
  peer=w;document.body.classList.add("audience");
}
function renderNext(){
  const box=$("#pv-next .box");if(!box)return;box.innerHTML="";
  const fs=frags(cur),on=fs.filter(f=>f.classList.contains("on")).length;
  let lbl;
  if(on<fs.length){/* étapes restantes : on montre la même diapo avec l'étape suivante */
    const c=slides[cur].cloneNode(true);c.classList.add("active");c.querySelectorAll(".rise").forEach(r=>r.classList.remove("rise"));
    Array.from(c.querySelectorAll(".frag")).forEach((f,j)=>f.classList.toggle("on",j<=on));box.appendChild(c);
    lbl="Étape suivante ("+(on+1)+" / "+fs.length+")";
  }else if(cur<N-1){const c=slides[cur+1].cloneNode(true);c.classList.add("active");c.querySelectorAll(".rise").forEach(r=>r.classList.remove("rise"));c.querySelectorAll(".frag").forEach(f=>f.classList.remove("on"));box.appendChild(c);
    lbl="Diapo suivante : "+slides[cur+1].dataset.title;
  }else{box.innerHTML='<div class="end">Fin de la présentation</div>';lbl="—"}
  $("#pv-next .lbl").textContent=lbl;
  const c=box.querySelector(".slide");if(c)c.style.transform=`scale(${box.clientWidth/1600})`;
}
if(PRESENTER){
  document.body.classList.add("presenter-mode");document.title="Présentateur · "+document.title;
  $("#app").classList.add("with-notes");
  const pv=document.createElement("div");pv.id="pv-next";pv.innerHTML='<div class="lbl"></div><div class="box"></div><div class="hint">Partagez l’autre fenêtre (vue public). Les deux restent synchronisées.</div>';
  $("#app").insertBefore(pv,$("#notes"));
  window.addEventListener("resize",renderNext);
  window.addEventListener("beforeunload",()=>send({t:"bye"}));
}

/* interactions on slides: figure tabs and zoom */
$$(".fig.tabs").forEach(f=>{const btns=f.querySelectorAll(".figtabs .tg"),imgs=f.querySelectorAll(".imgwrap img"),caps=f.querySelectorAll("figcaption .cap");
  btns.forEach(b=>b.onclick=e=>{e.stopPropagation();const i=+b.dataset.i;btns.forEach((x,j)=>x.setAttribute("aria-pressed",j===i));imgs.forEach((x,j)=>x.hidden=j!==i);caps.forEach((x,j)=>x.hidden=j!==i)})});
function zoom(src){const lb=$("#lb");const im=lb.querySelector("img");im.hidden=false;im.src=src;const h=lb.querySelector(".lbhtml");if(h)h.hidden=true;lb.hidden=false}
$$(".fig .imgwrap").forEach(w=>w.addEventListener("click",e=>{e.stopPropagation();const im=[...w.querySelectorAll("img")].find(i=>!i.hidden);if(im)zoom(im.src)}));
$$("[data-zoom]").forEach(b=>b.addEventListener("click",e=>{e.stopPropagation();zoom(b.dataset.zoom)}));
$$("[data-zoom-target]").forEach(b=>b.addEventListener("click",e=>{e.stopPropagation();const src=document.querySelector(b.dataset.zoomTarget);if(!src)return;
  const lb=$("#lb");lb.querySelector("img").hidden=true;let h=lb.querySelector(".lbhtml");if(!h){h=document.createElement("div");h.className="lbhtml";lb.insertBefore(h,lb.firstChild);h.onclick=ev=>ev.stopPropagation()}
  h.hidden=false;h.innerHTML=src.innerHTML;lb.hidden=false}));
$("#lb").onclick=e=>{e.stopPropagation();$("#lb").hidden=true};
/* toolbar */
(function(){const b=document.createElement("button");b.className="bbtn";b.id="b-pres";b.innerHTML='<span class="lbl">Vue présentateur</span><kbd>S</kbd>';
  b.title="Ouvre une seconde fenêtre avec notes, chrono et diapo suivante";$("#b-notes").after(b);b.onclick=openPresenter;if(PRESENTER)b.hidden=true;
  const h=$("#help");if(h){const d=document.createElement("div");d.innerHTML="<kbd>S</kbd>vue présentateur (seconde fenêtre, à garder pour vous)";h.appendChild(d)}})();
$("#b-prev").onclick=prev;$("#b-next").onclick=next;$("#b-notes").onclick=toggleNotes;$("#b-over").onclick=overview;$("#b-timer").onclick=toggleTimer;$("#clock").onclick=toggleTimer;
$("#b-guide").onclick=openGuide;$("#b-fs").onclick=fullscreen;$("#b-help").onclick=()=>{$("#help").hidden=!$("#help").hidden};
$("#t-speech").onclick=()=>{showBullets=false;renderNotes()};$("#t-bullets").onclick=()=>{showBullets=true;renderNotes()};
$("#t-bigger").onclick=()=>{notesFs=Math.min(1.8,notesFs+.1);setNotesSize()};$("#t-smaller").onclick=()=>{notesFs=Math.max(.7,notesFs-.1);setNotesSize()};
/* PDF button only where printing works (file opened directly in a browser, not inside an embedded viewer) */
let topLevel=false;try{topLevel=window.self===window.top}catch(e){}
if(topLevel){$("#b-print").hidden=false;$("#b-print").onclick=()=>window.print()}
document.addEventListener("keydown",e=>{
  if(document.body.classList.contains("guide-mode")){if(e.key==="Escape"||e.key==="g"||e.key==="G")$("#g-back").click();return}
  if(e.target.closest&&e.target.closest("input,textarea"))return;
  const k=e.key;
  if(["ArrowRight","PageDown"," ","Enter"].includes(k)){if(k==="Enter"&&e.target.tagName==="BUTTON")return;e.preventDefault();next()}
  else if(["ArrowLeft","PageUp","Backspace"].includes(k)){e.preventDefault();prev()}
  else if(k==="Home")go(0);else if(k==="End")go(N-1);
  else if(k==="n"||k==="N")toggleNotes();else if((k==="s"||k==="S")&&!PRESENTER)openPresenter();else if(k==="o"||k==="O")overview();else if(k==="t"||k==="T")toggleTimer();
  else if(k==="b"||k==="B"){showBullets=!showBullets;renderNotes()}else if(k==="f"||k==="F")fullscreen();
  else if(k==="g"||k==="G")openGuide();else if((k==="p"||k==="P")&&topLevel)window.print();
  else if(k==="?")$("#help").hidden=!$("#help").hidden;
  else if(k==="Escape"){$("#overview").hidden=true;$("#help").hidden=true;$("#lb").hidden=true}
});
/* touch swipe */
let sx=null;$("#viewport").addEventListener("touchstart",e=>{sx=e.touches[0].clientX},{passive:true});
$("#viewport").addEventListener("touchend",e=>{if(sx==null)return;const dx=e.changedTouches[0].clientX-sx;if(Math.abs(dx)>50)(dx<0?next:prev)();sx=null});
$("#stage").addEventListener("click",e=>{if(e.target.closest("button,.panel,.tg,a,.fig"))return;next()});
/* plein écran : barre et notes masquées ; la barre réapparaît si la souris touche le bas de l'écran */
function checkFs(){const fs=!!document.fullscreenElement||(Math.abs(innerHeight-screen.height)<3&&Math.abs(innerWidth-screen.width)<3);
  document.body.classList.toggle("is-fs",fs);if(!fs)document.body.classList.remove("show-bar");fit();requestAnimationFrame(fit);setTimeout(fit,300)}
window.addEventListener("resize",checkFs);document.addEventListener("fullscreenchange",checkFs);
/* la barre n'apparaît qu'après un arrêt de la souris en bas de l'écran (≈ 0,7 s),
   et disparaît dès que la souris quitte la fenêtre (passage vers l'autre écran) */
let barTimer=null;const hideBar=()=>{clearTimeout(barTimer);barTimer=null;document.body.classList.remove("show-bar")};
document.addEventListener("mousemove",e=>{if(!document.body.classList.contains("is-fs"))return;
  if(e.clientY>innerHeight-70&&e.clientY<innerHeight-2){if(!barTimer&&!document.body.classList.contains("show-bar"))barTimer=setTimeout(()=>{barTimer=null;document.body.classList.add("show-bar")},700)}
  else if(!e.target.closest("#bar"))hideBar()});
document.documentElement.addEventListener("mouseleave",hideBar);window.addEventListener("blur",hideBar);
window.addEventListener("beforeprint",()=>{slides.forEach(s=>s.querySelectorAll(".frag").forEach(f=>f.classList.add("on")))});

/* init */
const h=location.hash;let start=0;const m=/^#s(\d+)$/.exec(h);if(m)start=+m[1]-1;
slides[0].classList.add("active");go(start);fit();
if(h==="#guide")openGuide();
if(h==="#print"){slides.forEach(s=>s.querySelectorAll(".frag").forEach(f=>f.classList.add("on")))}
requestAnimationFrame(tick);checkFs();
ready=true;
if(PRESENTER){send({t:"hello"});renderNext();setTimeout(renderNext,300)}

})();