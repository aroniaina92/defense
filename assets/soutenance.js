/* SOUTENANCE · effets propres à la présentation de soutenance
   - .wordfx : le texte est découpé en mots qui apparaissent l'un après l'autre
   - canvas.tide : vagues animées (lignes fines) en bas de la couverture       */
(function(){
"use strict";
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* 1. découpe en mots, en gardant le balisage interne (<em>, <strong>) */
document.querySelectorAll(".wordfx").forEach(el=>{
  let i=0;
  const walk=node=>{
    Array.from(node.childNodes).forEach(n=>{
      if(n.nodeType===3){
        const frag=document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(part=>{
          if(!part) return;
          if(/^\s+$/.test(part)){frag.appendChild(document.createTextNode(part));return;}
          const s=document.createElement("span");s.className="w";s.style.setProperty("--i",i++);s.textContent=part;frag.appendChild(s);
        });
        n.replaceWith(frag);
      } else if(n.nodeType===1) walk(n);
    });
  };
  walk(el);
});

/* 2. vagues : quelques sinusoïdes fines qui se déplacent lentement */
document.querySelectorAll("canvas.tide").forEach(cv=>{
  const ctx=cv.getContext("2d"); let W=0,H=0,t=0;
  const size=()=>{const r=window.devicePixelRatio||1;W=cv.clientWidth;H=cv.clientHeight;cv.width=W*r;cv.height=H*r;ctx.setTransform(r,0,0,r,0,0)};
  const lines=[
    {a:16,k:.0062,s:.35,y:.40,c:"rgba(31,163,155,.55)",w:1.6},
    {a:11,k:.0094,s:-.5,y:.55,c:"rgba(79,127,214,.45)",w:1.3},
    {a:13,k:.0048,s:.22,y:.68,c:"rgba(239,123,92,.45)",w:1.3},
    {a:8, k:.012, s:.7, y:.80,c:"rgba(200,230,232,.25)",w:1}
  ];
  const draw=()=>{
    ctx.clearRect(0,0,W,H);
    lines.forEach(L=>{
      ctx.beginPath();
      for(let x=0;x<=W;x+=6){
        const y=H*L.y+Math.sin(x*L.k+t*L.s)*L.a+Math.sin(x*L.k*2.3-t*L.s*.6)*L.a*.35;
        x?ctx.lineTo(x,y):ctx.moveTo(x,y);
      }
      ctx.strokeStyle=L.c;ctx.lineWidth=L.w;ctx.stroke();
    });
  };
  size();draw();
  window.addEventListener("resize",()=>{size();draw()});
  if(!reduce){(function loop(){
    if(cv.closest(".slide.active")){t+=.016;draw()}
    requestAnimationFrame(loop);
  })();}
});
})();

/* =====================================================================
   EN-TÊTE DE NAVIGATION (fixe) : les 6 chapitres ; le chapitre en cours
   est détaillé sur une 2e ligne (ses sous-parties, dans l'ordre des diapos).
   Une diapositive le reçoit si elle porte data-ch="1..6" et data-sub="…".
   ===================================================================== */
(function(){
  const CH=[["1","Introduction"],["2","Méthodologie générale"],["3","Pratique de la pêche"],["4","Vulnérabilité"],["5","Mercure"],["6","Discussion générale"]];
  const slides=[...document.querySelectorAll("#stage > .slide")];
  const subs={};
  slides.forEach(s=>{const c=s.dataset.ch,u=s.dataset.sub;if(!c||!u)return;(subs[c]=subs[c]||[]);if(!subs[c].includes(u))subs[c].push(u)});
  slides.forEach(s=>{
    const c=s.dataset.ch;if(!c)return;
    const nav=document.createElement("nav");nav.className="chnav";nav.setAttribute("aria-label","Chapitres");
    const r1=document.createElement("div");r1.className="r1";
    CH.forEach(([n,t])=>{const e=document.createElement("span");e.className="chp c"+n+(n===c?" cur":"");e.innerHTML='<i>'+n+'</i>'+t;r1.appendChild(e)});
    const r2=document.createElement("div");r2.className="r2";
    (subs[c]||[]).forEach((u,k)=>{const e=document.createElement("span");e.className="sb"+(u===s.dataset.sub?" cur":"");e.textContent=u;r2.appendChild(e)});
    nav.appendChild(r1);nav.appendChild(r2);s.insertBefore(nav,s.firstChild);
    s.classList.add("has-nav");
  });
})();

/* Thème de couleurs : « lagon » (retenu). La variante EDSMH / IH.SM reste disponible
   pour comparaison seulement en ouvrant soutenance.html?theme=ed (aucune touche, pour
   éviter un changement accidentel pendant la soutenance). */
(function(){
  let t=null;try{t=new URLSearchParams(location.search).get("theme")}catch(e){}
  document.documentElement.classList.toggle("theme-ed",t==="ed");
})();

/* Graphique « activités par village » : clic sur une catégorie de la légende = l'isoler
   (nouveau clic = tout réafficher) ; survol d'un segment = village, catégorie, valeur. */
(function(){
  document.querySelectorAll(".s-occ3").forEach(sl=>{
    const wrap=sl.querySelector(".occwrap"),tip=sl.querySelector(".otip"),btns=[...sl.querySelectorAll(".lg")];
    const names=btns.map(b=>b.textContent);
    let cur=null;
    btns.forEach(b=>b.addEventListener("click",e=>{e.stopPropagation();const k=b.dataset.k;cur=(cur===k)?null:k;
      wrap.classList.toggle("iso",cur!==null);
      sl.querySelectorAll(".iv").forEach(t=>t.remove());
      sl.querySelectorAll(".os").forEach(r=>{const on=r.dataset.k===cur;r.classList.toggle("sel",on);
        /* catégorie isolée : ramenée à gauche (base commune) pour comparer les villages */
        const dx=on?(270-parseFloat(r.getAttribute("x"))):0;r.style.translate=dx+"px 0";
        if(on)r.parentNode.appendChild(r); /* passe au premier plan */
        if(on){const t=document.createElementNS("http://www.w3.org/2000/svg","text");t.setAttribute("class","iv");
          t.setAttribute("x",270+parseFloat(r.getAttribute("width"))+12);t.setAttribute("y",parseFloat(r.getAttribute("y"))+parseFloat(r.getAttribute("height"))/2+9);
          t.textContent=(+r.dataset.p).toLocaleString("fr-FR",{maximumFractionDigits:0})+" %";r.parentNode.appendChild(t);}});
      btns.forEach(x=>x.classList.toggle("off",cur!==null&&x.dataset.k!==cur));}));
    sl.querySelectorAll(".os").forEach(r=>{
      r.addEventListener("mousemove",e=>{const box=wrap.getBoundingClientRect(),sc=box.width/wrap.offsetWidth;
        tip.textContent=r.dataset.v+" · "+names[+r.dataset.k]+" : "+(+r.dataset.p).toLocaleString("fr-FR",{maximumFractionDigits:1})+" %";
        tip.hidden=false;tip.style.left=((e.clientX-box.left)/sc+14)+"px";tip.style.top=((e.clientY-box.top)/sc-48)+"px";});
      r.addEventListener("mouseleave",()=>tip.hidden=true);
      r.addEventListener("click",e=>e.stopPropagation());
    });
  });
})();

/* Ch. 4 · scénarios de mesure : boutons + clics (fragments) */
(function(){
  document.querySelectorAll(".s-sc4").forEach(sl=>{
    let PR=/#(print|guide)$/.test(((performance.getEntriesByType("navigation")[0])||{}).name||"");
    const D=JSON.parse(sl.querySelector(".scdata").textContent),keys=["main","nofish","oct","count"];
    const btns=[...sl.querySelectorAll(".scb")],msgs=[...sl.querySelectorAll(".scm")],frs=[...sl.querySelectorAll(".scf")];
    function set(i){if(PR)i=2; /* PDF : « octobre seulement » */const k=keys[i];
      btns.forEach((b,j)=>b.classList.toggle("on",j===i));msgs.forEach((m,j)=>m.classList.toggle("show",j===i));
      sl.querySelectorAll(".sd").forEach(c=>{const r=c.dataset.r,[a,b]=D.rng[r],v=D.S[k][r][+c.dataset.g];c.setAttribute("x",(D.x0+(v-a)/(b-a)*(D.x1-D.x0)-10).toFixed(1));});
      sl.querySelectorAll(".pb").forEach(p=>{const pv=D.S[k][p.dataset.r][3];p.querySelector("text").textContent="p = "+pv;p.classList.toggle("sig",parseFloat(pv.replace(",","."))<0.05);});}
    btns.forEach((b,i)=>b.addEventListener("click",e=>{e.stopPropagation();set(i);}));
    const mo=new MutationObserver(()=>set(frs.filter(f=>f.classList.contains("on")).length));
    frs.forEach(f=>mo.observe(f,{attributes:true,attributeFilter:["class"]}));
    if(PR)set(2);window.addEventListener("beforeprint",()=>{PR=true;set(2)});window.addEventListener("afterprint",()=>{PR=false;set(frs.filter(f=>f.classList.contains("on")).length)});
  });
})();

/* Ch. 5 · infobulle des concentrations */
(function(){
  document.querySelectorAll(".s-hg5").forEach(sl=>{
    const tip=sl.querySelector(".htip"),pad=sl.querySelector(".pad")||sl;
    sl.querySelectorAll("[data-t]").forEach(r=>{
      r.addEventListener("mousemove",e=>{const box=pad.getBoundingClientRect(),sc=box.width/pad.offsetWidth;
        tip.textContent=r.dataset.t;tip.hidden=false;tip.style.left=((e.clientX-box.left)/sc+16)+"px";tip.style.top=((e.clientY-box.top)/sc-52)+"px";});
      r.addEventListener("mouseleave",()=>tip.hidden=true);
      r.addEventListener("click",e=>e.stopPropagation());
    });
  });
})();

/* Ch. 5 · scénario avec / sans Scombridae */
(function(){
  document.querySelectorAll(".s-sc5").forEach(sl=>{
    const D=JSON.parse(sl.querySelector(".sc5data").textContent);
    const btns=[...sl.querySelectorAll(".s5b")],msgs=[...sl.querySelectorAll(".s5m")],frs=[...sl.querySelectorAll(".s5f")];
    const X=v=>D.X0+Math.log10(1+Math.max(v,0)/D.S)/Math.log10(1+D.VMAX/D.S)*(D.X1-D.X0);
    const fr=(v,d)=>v.toLocaleString("fr-FR",{minimumFractionDigits:d,maximumFractionDigits:d});
    let PR=/#(print|guide)$/.test(((performance.getEntriesByType("navigation")[0])||{}).name||"");
    function set(i){if(PR)i=1;const st=D.st[i];
      btns.forEach((b,j)=>b.classList.toggle("on",j===i));msgs.forEach((m,j)=>m.classList.toggle("show",j===i));
      sl.querySelectorAll(".sp").forEach(c=>{const v=+c.dataset.v.split(",")[i];c.setAttribute("cx",X(v).toFixed(1));});
      sl.querySelector(".kn").textContent=st.n;sl.querySelector(".kp").textContent=fr(st.pct,1)+"\u00a0%";sl.querySelector(".km").textContent=fr(st.max,st.max>=10?1:2);}
    btns.forEach((b,i)=>b.addEventListener("click",e=>{e.stopPropagation();set(i);}));
    const mo=new MutationObserver(()=>set(frs.filter(f=>f.classList.contains("on")).length));
    frs.forEach(f=>mo.observe(f,{attributes:true,attributeFilter:["class"]}));
    if(PR)set(1);window.addEventListener("beforeprint",()=>{PR=true;set(1)});window.addEventListener("afterprint",()=>{PR=false;set(frs.filter(f=>f.classList.contains("on")).length)});
  });
})();
