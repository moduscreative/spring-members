"use strict";
const $=(id)=>document.getElementById(id);
const nodes={catalog:$("catalog"),tracks:$("tracks"),search:$("search"),level:$("level"),state:$("state"),dialog:$("reader"),frame:$("readerFrame")};
const projects=window.MODUS_PROJECTS;
const tracks=[...new Set(projects.map(p=>p.track))];
const key="modus-spring-boot-progress-v1";
const get=(k,f)=>{try{return JSON.parse(localStorage.getItem(k))??f}catch{return f}};
const put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
const seen=new Set((Array.isArray(get(key,[]))?get(key,[]):[]).filter(n=>projects.some(p=>p.n===n)));
let track="",selected=null;
const plain=s=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
const el=(tag,cls,label)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(label)n.textContent=label;return n};
const link=(id,mode="view")=>new URL("/file/d/"+encodeURIComponent(id)+"/"+mode,"https://drive.google.com").href;
const pdfPath=p=>"./pdfs/projeto-"+p.n+".pdf";
const anchor=(id,label)=>{const a=el("a","",label);a.href=link(id);a.target="_blank";a.rel="noopener";return a};
for(const v of [...new Set(projects.map(p=>p.level))])nodes.level.append(new Option(v,v));
const trackButtons=new Map();
for(const v of ["",...tracks]){
  const b=el("button","",v||"Todas as trilhas"); b.type="button"; b.addEventListener("click",()=>{track=v;render(); if(window.matchMedia("(max-width: 760px)").matches)$("library-title").scrollIntoView({block:"nearest"});});
  trackButtons.set(v,b);nodes.tracks.append(b);
}
function updateProgress(){
  $("progressText").replaceChildren(document.createTextNode(seen.size+" "),el("span","","/ "+projects.length+" projetos"));
  $("progress").value=seen.size;
  if(selected)$("readerComplete").textContent=seen.has(selected.n)?"Desmarcar conclusão":"Marcar como concluído";
}
function openProject(p){
  selected=p;$("readerTitle").textContent=p.title;$("readerNumber").textContent="PROJETO "+p.n+" · "+p.pages+" PÁGINAS";$("readerOpen").href=pdfPath(p);$("readerSource").href=link(p.zip);
  updateProgress();
  if(typeof nodes.dialog.showModal==="function"){
    nodes.frame.src=pdfPath(p);if(!nodes.dialog.open)nodes.dialog.showModal();
  }else window.open(pdfPath(p),"_blank","noopener");
}
function render(){
  $("library-title").textContent=track||"Todos os projetos";
  for(const [v,b] of trackButtons)b.setAttribute("aria-current",String(v===track));
  const tokens=plain(nodes.search.value.trim()).split(/\s+/).filter(Boolean);
  const filtered=projects.filter(p=>{
    const index=plain([p.n,p.title,p.goal,p.concept,p.track,p.level].join(" "));
    return (!track||p.track===track)&&(!nodes.level.value||p.level===nodes.level.value)&&
      (nodes.state.value==="done"?seen.has(p.n):nodes.state.value==="todo"?!seen.has(p.n):true)&&tokens.every(t=>index.includes(t));
  });
  $("results").textContent=filtered.length+" "+(filtered.length===1?"projeto":"projetos");
  const output=document.createDocumentFragment();
  for(const name of tracks){
    const list=filtered.filter(p=>p.track===name);if(!list.length)continue;
    const section=el("section","group"), head=el("header","group-title"), grid=el("div","grid");
    head.append(el("h3","",name),el("span","",list.length+" de 15"));
    for(const p of list){
      const card=el("article","card"), meta=el("div","meta"), actions=el("div","panel-actions"), open=el("button","open-pdf","Abrir PDF");
      meta.append(el("span","number","Projeto "+p.n),el("span","",p.level+" · "+p.pages+" pág."));
      open.type="button";open.setAttribute("aria-label","Abrir PDF: "+p.title);open.addEventListener("click",()=>openProject(p));
      actions.append(open,anchor(p.zip,"Código-fonte"));card.append(meta,el("h4","",p.title),el("p","goal",p.goal));
      if(seen.has(p.n))card.append(el("span","tag","Concluído"));
      card.append(actions);grid.append(card);
    }
    section.append(head,grid);output.append(section);
  }
  if(!filtered.length)output.append(el("p","empty","Nenhum projeto encontrado. Tente outro termo ou mude os filtros."));
  nodes.catalog.replaceChildren(output);updateProgress();
}
nodes.search.addEventListener("input",render);
nodes.level.addEventListener("change",render);nodes.state.addEventListener("change",render);
$("start").addEventListener("click",()=>openProject(projects[0]));
$("readerComplete").addEventListener("click",()=>{if(!selected)return;const n=selected.n;if(seen.has(n))seen.delete(n);else seen.add(n);put(key,[...seen]);updateProgress();});
nodes.dialog.addEventListener("close",()=>{nodes.frame.removeAttribute("src");const n=selected?.n;selected=null;render();if(n)nodes.catalog.querySelectorAll(".open-pdf").forEach(b=>{if(b.getAttribute("aria-label")==="Abrir PDF: "+projects.find(p=>p.n===n)?.title&&document.activeElement===document.body)b.focus({preventScroll:true});});});
function theme(v){document.documentElement.dataset.theme=v;$("theme").textContent=v==="dark"?"Modo claro":"Modo escuro";put("modus-spring-boot-theme",v);}
theme(get("modus-spring-boot-theme","dark")==="light"?"light":"dark");
$("theme").addEventListener("click",()=>theme(document.documentElement.dataset.theme==="dark"?"light":"dark"));
render();
