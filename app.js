const DATA_API_URL = "https://script.google.com/macros/s/AKfycbz91r_yMrixt8OeAKela-aqK2KWGCpTtmq9vscudgO4Hkm7lAp2YsGkE1-tPnppplHm/exec";
const ACCESS_API_URL = "https://script.google.com/macros/s/AKfycbws8B0eP56ARDlWE7JJVi6Q0VQEFGeGBaEwyfHRKrt7_FzurNceee5eCi86raHAPAPF/exec";

let TOKEN = "";
let CURRENT_USER = null;
let DATA = null;
let DATA_VIEW = null;

const $ = id => document.getElementById(id);

function accessJsonp(params){
  return new Promise((resolve,reject)=>{
    const cb="urdm_"+Date.now()+"_"+Math.random().toString(36).slice(2);
    const s=document.createElement("script");
    const q=new URLSearchParams({...params,callback:cb});
    let finished=false;
    const clean=()=>{clearTimeout(timer);s.remove();try{delete window[cb]}catch(e){}};
    const timer=setTimeout(()=>{if(finished)return;finished=true;clean();reject(new Error("No se pudo conectar con el servidor de acceso."))},15000);
    window[cb]=d=>{if(finished)return;finished=true;clean();if(d?.ok)resolve(d);else reject(new Error(d?.error||"Acceso rechazado."))};
    s.onerror=()=>{if(finished)return;finished=true;clean();reject(new Error("No se pudo conectar con el servidor de acceso."))};
    s.src=ACCESS_API_URL+"?"+q.toString();
    document.head.appendChild(s);
  });
}

async function dataApi(params){
  const q=new URLSearchParams(params);
  const r=await fetch(DATA_API_URL+"?"+q.toString(),{cache:"no-store"});
  if(!r.ok) throw new Error("HTTP "+r.status);
  const d=await r.json();
  if(!d.ok) throw new Error(d.error||"No se pudieron obtener los datos.");
  return d;
}

async function login(){
  const dni=$("dni").value.replace(/\D/g,"");
  $("loginMsg").textContent="";
  if(!dni){$("loginMsg").textContent="Ingrese un DNI.";return}
  $("loginBtn").disabled=true;
  $("loginBtn").textContent="VERIFICANDO…";
  try{
    const d=await accessJsonp({action:"login",dni});
    TOKEN=d.token; CURRENT_USER=d.usuario;
    $("userName").textContent=(CURRENT_USER.jerarquia+" · "+CURRENT_USER.nombre).trim();
    $("loginScreen").hidden=true; $("appScreen").hidden=false;
    show("home");
  }catch(e){
    $("loginMsg").textContent=e.message==="No autorizado."?"NO AUTORIZADO.":e.message;
  }finally{
    $("loginBtn").disabled=false;$("loginBtn").textContent="INGRESAR";
  }
}

async function logout(){
  const t=TOKEN;TOKEN="";CURRENT_USER=null;DATA=null;
  try{if(t) await accessJsonp({action:"logout",token:t})}catch(e){}
  show("home");$("appScreen").hidden=true;$("loginScreen").hidden=false;
  $("dni").value="";$("loginMsg").textContent="";
}

function show(id){
  ["home","rrhh","admin","deps"].forEach(x=>$(x).hidden=x!==id);
  if(id==="rrhh" && !DATA) loadData();
  if(id==="deps" && DATA) renderFullDeps();
}

async function loadData(){
  $("connection").textContent=" · CONECTANDO…";
  $("dataError").hidden=true;
  try{
    const d=await dataApi({action:"data"});
    DATA=d;
    DATA_VIEW=DATA;
    renderData(DATA_VIEW);
    await loadRawRowsForFilter();
    $("connection").textContent=" · CONECTADO · DATOS ACTUALIZADOS";
  }catch(e){
    $("connection").textContent=" · ERROR DE CONEXIÓN";
    $("dataError").textContent=e.message;
    $("dataError").hidden=false;
  }
}

async function loadRawRowsForFilter(){
  try{
    const raw=await dataApi({action:"rows"});
    if(Array.isArray(raw.rows)){
      DATA._rows=raw.rows;
      buildDependencyFilter(raw.rows);
    } else {
      buildDependencyFilterFromAggregate(DATA.dependencias||{});
    }
  }catch(e){
    // Fallback: the current numeric API can still populate the general view.
    buildDependencyFilterFromAggregate(DATA?.dependencias||{});
  }
}

function buildDependencyFilter(rows){
  const select=$("dependencyFilter");
  const deps=[...new Set(rows.map(r=>String(r.dependencia||"").trim()).filter(Boolean))]
    .sort((a,b)=>a.localeCompare(b,"es"));
  select.innerHTML='<option value="">GENERAL · TODAS LAS DEPENDENCIAS</option>'+
    deps.map(d=>`<option value="${esc(d)}">${esc(d)}</option>`).join("");
}

function buildDependencyFilterFromAggregate(obj){
  const select=$("dependencyFilter");
  const deps=Object.keys(obj||{}).sort((a,b)=>a.localeCompare(b,"es"));
  select.innerHTML='<option value="">GENERAL · TODAS LAS DEPENDENCIAS</option>'+
    deps.map(d=>`<option value="${esc(d)}">${esc(d)}</option>`).join("");
}

function parseYes(v){
  const n=String(v??"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").trim().toUpperCase();
  return ["SI","1","X","VERDADERO","TRUE","POSEE","ENTREGADO"].includes(n);
}
function normalizeText(v){
  return String(v??"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").trim().toUpperCase();
}
function calculateFromRows(rows, selected){
  const filtered=selected?rows.filter(r=>String(r.dependencia||"").trim()===selected):rows;
  const revista={"SERVICIO EFECTIVO":0,"PASIVA":0,"DISPONIBILIDAD":0};
  const admin={}, deps={};
  let task=0,pistola=0,chaleco=0,byrna=0;
  filtered.forEach(r=>{
    const rev=normalizeText(r.revista);
    if(rev==="SERVICIO EFECTIVO")revista["SERVICIO EFECTIVO"]++;
    else if(rev==="PASIVA")revista.PASIVA++;
    else if(rev==="DISPONIBILIDAD")revista.DISPONIBILIDAD++;
    const a=String(r.administrativa||"").trim(); if(a)admin[a]=(admin[a]||0)+1;
    const d=String(r.dependencia||"").trim(); if(d)deps[d]=(deps[d]||0)+1;
    const t=normalizeText(r.tarea); if(t && !["NO","NO APLICA","NORMAL","0"].includes(t))task++;
    if(parseYes(r.pistola))pistola++;
    if(parseYes(r.chaleco))chaleco++;
    if(parseYes(r.byrna))byrna++;
  });
  const total=Object.values(revista).reduce((a,b)=>a+Number(b||0),0);
  return {total:total,situacionRevista:revista,situacionAdministrativa:admin,tareaNoOperativa:task,equipamiento:{pistola,chaleco,byrna},dependencias:deps};
}
function applyDependencyFilter(){
  const selected=$("dependencyFilter").value;
  if(!DATA) return;
  if(selected && Array.isArray(DATA._rows)){
    DATA_VIEW=calculateFromRows(DATA._rows,selected);
    $("filterNote").textContent="Mostrando: "+selected;
  } else {
    DATA_VIEW=DATA;
    $("filterNote").textContent="Mostrando numerica general";
  }
  renderData(DATA_VIEW);
}

function renderData(d){
  const reliableTotal=Object.values(d.situacionRevista||{}).reduce((a,b)=>a+Number(b||0),0);
  d.total=reliableTotal;
  $("total").textContent=num(reliableTotal);
  const r=d.situacionRevista||{};
  $("revista").innerHTML=[
    rev("SERVICIO EFECTIVO",r["SERVICIO EFECTIVO"],"green"),
    rev("PASIVA",r["PASIVA"],"red"),
    rev("DISPONIBILIDAD",r["DISPONIBILIDAD"],"gold")
  ].join("");
  $("administrativa").innerHTML=rows(d.situacionAdministrativa);
  $("dependenciasList").innerHTML=rows(d.dependencias);
  $("task").textContent=num(d.tareaNoOperativa);
  $("pistola").textContent=num(d.equipamiento?.pistola);
  $("chaleco").textContent=num(d.equipamiento?.chaleco);
  $("byrna").textContent=num(d.equipamiento?.byrna);
  renderFullDeps();
}

function num(v){return Number.isFinite(Number(v))?Number(v).toLocaleString("es-AR"):0}
function rev(label,v,c){return `<div class="row rev-row ${c}"><span>${esc(label)}</span><strong>${num(v)}</strong></div>`}
function rows(obj){
  const entries=Object.entries(obj||{}).sort((a,b)=>Number(b[1])-Number(a[1]));
  if(!entries.length)return '<div class="row">Sin datos</div>';
  return entries.map(([k,v])=>`<div class="row"><span title="${esc(k)}">${esc(k)}</span><strong>${num(v)}</strong></div>`).join("");
}
function renderFullDeps(){
  $("depsFull").innerHTML=Object.entries(DATA?.dependencias||{}).sort((a,b)=>Number(b[1])-Number(a[1])).map(([k,v])=>`<div class="row"><span>${esc(k)}</span><strong>${num(v)}</strong></div>`).join("")||'<div class="row">Sin datos</div>';
}
function esc(v){return String(v??"").replace(/[&<>"']/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"}[m]))}

async function loadImage(src){
  return new Promise((resolve,reject)=>{
    const img=new Image();
    img.onload=()=>resolve(img);
    img.onerror=()=>reject(new Error("No se pudo cargar el recurso visual: "+src));
    img.src=src;
  });
}

async function makePoster(){
  const source=DATA_VIEW||DATA;
  const c=$("poster"),x=c.getContext("2d"),W=c.width,H=c.height;
  x.clearRect(0,0,W,H);

  const [logo,personal,pistolaImg,chalecoImg,byrnaImg]=await Promise.all([
    loadImage("assets/escudo-policia.png"),
    loadImage("assets/personal.png"),
    loadImage("assets/pistola.png"),
    loadImage("assets/chaleco.png"),
    loadImage("assets/byrna.png")
  ]);

  // Fondo general azul/blanco.
  x.fillStyle="#071e36";x.fillRect(0,0,W,H);
  x.fillStyle="#0d3c69";x.fillRect(0,0,W,150);
  x.fillStyle="#d2a52a";x.fillRect(0,150,W,5);

  // Escudo original, sin círculo artificial.
  x.drawImage(logo,35,20,105,105);

  x.fillStyle="#fff";
  x.font="700 27px Arial";
  x.fillText("POLICÍA DE LA PROVINCIA DE CÓRDOBA",165,48);
  x.font="700 43px Arial";
  x.fillText("UNIDAD REGIONAL DEPARTAMENTAL MINAS",165,100);
  x.fillStyle="#e0b52d";
  x.font="700 22px Arial";
  x.fillText($("dependencyFilter")?.value ? "RESUMEN NUMÉRICO · "+$("dependencyFilter").value : "RESUMEN NUMÉRICO · RECURSO HUMANO",165,133);

  // Total destacado.
  x.fillStyle="#fff";
  x.beginPath();x.roundRect(1300,20,255,108,20);x.fill();
  x.strokeStyle="#d2a52a";x.lineWidth=3;x.stroke();
  x.fillStyle="#0b3157";x.textAlign="center";
  x.font="700 17px Arial";x.fillText("TOTAL DE EFECTIVOS",1427,50);
  x.font="700 57px Arial";x.fillText(num(source?.total),1427,104);
  x.textAlign="left";

  const cards=[
    {x:30,y:178,w:500,h:365,title:"SITUACIÓN DE REVISTA",items:[
      ["SERVICIO EFECTIVO",source?.situacionRevista?.["SERVICIO EFECTIVO"]||0,"#e8f5ee","#2f875b"],
      ["PASIVA",source?.situacionRevista?.PASIVA||0,"#fdeaea","#d23d3d"],
      ["DISPONIBILIDAD",source?.situacionRevista?.DISPONIBILIDAD||0,"#fff6dc","#c99819"]]},
    {x:550,y:178,w:500,h:365,title:"SITUACIÓN ADMINISTRATIVA",items:Object.entries(source?.situacionAdministrativa||{})},
    {x:1070,y:178,w:500,h:365,title:"PERSONAL POR DEPENDENCIA",items:Object.entries(source?.dependencias||{})}
  ];

  cards.forEach((card,idx)=>{
    x.fillStyle="#fff";x.beginPath();x.roundRect(card.x,card.y,card.w,card.h,16);x.fill();
    x.strokeStyle="#32659a";x.lineWidth=3;x.stroke();
    x.fillStyle="#0b3157";x.font="700 18px Arial";x.fillText(card.title,card.x+22,card.y+34);
    x.strokeStyle="#d5e0e9";x.lineWidth=1;x.beginPath();x.moveTo(card.x+22,card.y+50);x.lineTo(card.x+card.w-22,card.y+50);x.stroke();

    if(idx===0){
      card.items.forEach((it,i)=>{
        const yy=card.y+63+i*39;
        x.fillStyle=it[2];x.beginPath();x.roundRect(card.x+15,yy,card.w-30,33,8);x.fill();
        x.fillStyle="#18324a";x.font="700 14px Arial";x.fillText(it[0],card.x+27,yy+22);
        x.textAlign="right";x.fillStyle=it[3];x.font="700 23px Arial";x.fillText(num(it[1]),card.x+card.w-27,yy+24);x.textAlign="left";
      });
      return;
    }

    // Todas las categorías se muestran, repartidas en dos columnas para que
    // ninguna dependencia o situación administrativa quede fuera de la placa.
    const cols=card.items.length>8?2:(card.items.length>5?2:1);
    const colItems=Array.from({length:cols},()=>[]);
    card.items.forEach((it,i)=>colItems[i%cols].push(it));
    const colW=(card.w-44-(cols-1)*18)/cols;
    const rowH=31;

    colItems.forEach((items,ci)=>{
      const cx=card.x+22+ci*(colW+18);
      if(ci>0){
        x.strokeStyle="#dbe3ea";x.lineWidth=1;x.beginPath();
        x.moveTo(cx-9,card.y+60);x.lineTo(cx-9,card.y+card.h-18);x.stroke();
      }
      items.forEach((it,i)=>{
        const yy=card.y+62+i*rowH;
        x.fillStyle="#18324a";x.font="700 11px Arial";
        x.fillText(String(it[0]).slice(0,34),cx,yy+17);
        x.textAlign="right";x.fillStyle="#32659a";x.font="700 18px Arial";
        x.fillText(num(it[1]),cx+colW,yy+18);x.textAlign="left";
        x.strokeStyle="#e1e8ee";x.lineWidth=1;x.beginPath();
        x.moveTo(cx,yy+24);x.lineTo(cx+colW,yy+24);x.stroke();
      });
    });
  });


  // Tarea no operativa: card completamente roja.
  x.fillStyle="#c94343";x.beginPath();x.roundRect(30,570,700,225,16);x.fill();
  x.strokeStyle="#e36a6a";x.lineWidth=2;x.stroke();
  x.fillStyle="#fff";x.font="700 19px Arial";x.fillText("TAREA NO OPERATIVA",55,610);
  x.drawImage(personal,55,628,58,58);
  x.textAlign="center";x.font="700 72px Arial";x.fillText(num(source?.tareaNoOperativa),380,710);
  x.font="700 17px Arial";x.fillText("EFECTIVOS",380,742);x.textAlign="left";

  // Equipamiento: blanco con iconos originales.
  x.fillStyle="#fff";x.beginPath();x.roundRect(750,570,820,225,16);x.fill();
  x.strokeStyle="#d2a52a";x.lineWidth=3;x.stroke();
  x.fillStyle="#0b3157";x.font="700 19px Arial";x.fillText("PERSONAL CON EQUIPAMIENTO",780,610);
  const eq=[
    [pistolaImg,"PISTOLAS",source?.equipamiento?.pistola],
    [chalecoImg,"CHALECOS",source?.equipamiento?.chaleco],
    [byrnaImg,"BYRNA",source?.equipamiento?.byrna]
  ];
  eq.forEach((e,i)=>{
    const xx=790+i*255;
    if(i>0){x.strokeStyle="#dbe3ea";x.lineWidth=1;x.beginPath();x.moveTo(xx-25,635);x.lineTo(xx-25,765);x.stroke();}
    x.drawImage(e[0],xx,632,55,55);
    x.fillStyle="#32659a";x.font="700 43px Arial";x.fillText(num(e[2]),xx+72,675);
    x.fillStyle="#18324a";x.font="700 14px Arial";x.fillText(e[1],xx+72,704);
  });

  x.fillStyle="#d2a52a";x.fillRect(0,845,W,5);
  x.fillStyle="#fff";x.textAlign="center";x.font="700 20px Arial";x.fillText("COMPROMISO  ·  SERVICIO  ·  PROTECCIÓN",W/2,878);x.textAlign="left";
  return c;
}

async function openPreview(){if(!DATA)return;await makePoster();$("modal").hidden=false}
function closePreview(){$("modal").hidden=true}
async function downloadPng(){if(!DATA)return;await makePoster();const a=document.createElement("a");a.download="URDM_MINAS_RECURSO_HUMANO.png";a.href=$("poster").toDataURL("image/png");a.click()}
async function sharePng(){
  if(!DATA)return;await makePoster();
  try{
    const blob=await new Promise(r=>$("poster").toBlob(r,"image/png"));
    const file=new File([blob],"URDM_MINAS_RECURSO_HUMANO.png",{type:"image/png"});
    if(navigator.canShare?.({files:[file]})){await navigator.share({title:"URDM Minas · Recurso Humano",files:[file]});}
    else if(navigator.share){await navigator.share({title:"URDM Minas · Recurso Humano",text:"Resumen numérico de Recurso Humano."});}
    else alert("El navegador no permite compartir archivos. Utilice DESCARGAR PNG.");
  }catch(e){if(e.name!=="AbortError")alert("No se pudo compartir la placa.")}
}

$("loginBtn").onclick=login;
$("dni").addEventListener("keydown",e=>{if(e.key==="Enter")login()});
$("logoutBtn").onclick=logout;
document.querySelectorAll("[data-module]").forEach(b=>b.onclick=()=>show(b.dataset.module));
document.querySelectorAll("[data-home]").forEach(b=>b.onclick=()=>show("home"));
$("refresh").onclick=()=>{DATA=null;DATA_VIEW=null;$("dependencyFilter").innerHTML='<option value="">GENERAL · TODAS LAS DEPENDENCIAS</option>';loadData()};
$("dependencyFilter").onchange=applyDependencyFilter;
$("preview").onclick=openPreview;$("closePreview").onclick=closePreview;
if($("closePreview2")) $("closePreview2").onclick=closePreview;$("modalBg").onclick=closePreview;
$("download").onclick=downloadPng;$("download2").onclick=downloadPng;$("share").onclick=sharePng;$("share2").onclick=sharePng;
