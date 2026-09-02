const PERSONAL_API="https://script.google.com/macros/s/AKfycbzs4JIjgTI-inmQRu9FpKZeLc2oOP0d3LLO7SWmVTLwWrSkfF0ZYZGHC4m1L2Icr0PG/exec";
let REGISTROS=[];let DEPENDENCIA_ACTUAL="";let ORDEN_GS=[];const $=id=>document.getElementById(id);
function esc(v){return String(v??"").replace(/[&<>"']/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"}[m]))}
function norm(v){return String(v??"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/°/g,"").replace(/º/g,"").replace(/\s+/g," ").trim().toUpperCase()}
function depKey(v){return norm(v).replace(/N\s*°/g,"N").replace(/N\s*º/g,"N")}
async function cargarRegistros(){
  $("statusMessage").textContent="Cargando nómina...";
  try{
    const r=await fetch(PERSONAL_API+"?_="+Date.now(),{cache:"no-store"});
    if(!r.ok)throw new Error("HTTP "+r.status);
    const d=await r.json();
    if(!d.ok)throw new Error(d.error||"No se pudieron obtener los datos.");
    REGISTROS=Array.isArray(d.registros)?d.registros.filter(x=>String(x.dni||"").trim()):[];
    ORDEN_GS=Array.isArray(d.dependencias)?d.dependencias.map(x=>String(x||"").trim()).filter(Boolean):[];
    if(!REGISTROS.length)throw new Error("El servidor no devolvió registros de personal.");
    cargarDependencias();render();
  }catch(e){console.error(e);$("statusMessage").textContent="NO SE PUDO CONECTAR CON EL SERVIDOR.";$("dataError").textContent=e.message;$("dataError").hidden=false}
}
function ordenDependencia(nombre){const k=depKey(nombre);const i=ORDEN_GS.findIndex(x=>depKey(x)===k);return i<0?999999:i}
function cargarDependencias(){
  const deps=[...new Set(REGISTROS.map(r=>String(r.dependencia||"").trim()).filter(Boolean))];
  deps.sort((a,b)=>{const oa=ordenDependencia(a),ob=ordenDependencia(b);if(oa!==ob)return oa-ob;return a.localeCompare(b,"es")});
  $("dependencySelect").innerHTML='<option value="">GENERAL · TODAS LAS DEPENDENCIAS</option>'+deps.map(d=>`<option value="${esc(d)}">${esc(d)}</option>`).join("");
}
function registrosVisibles(){if(!DEPENDENCIA_ACTUAL)return REGISTROS;return REGISTROS.filter(r=>String(r.dependencia||"").trim()===DEPENDENCIA_ACTUAL)}
function revistaClass(v){const x=norm(v);return x==="PASIVA"?"red":x==="DISPONIBILIDAD"?"gold":"green"}
function tieneTarea(v){const x=norm(v);return x&&!['NO','NO APLICA','NORMAL','0'].includes(x)}
function agrupar(registros){const grupos={};registros.forEach(r=>{const dep=String(r.dependencia||"").trim()||"SIN DEPENDENCIA";(grupos[dep]??=[]).push(r)});return grupos}
function render(){
  const visibles=registrosVisibles();$("totalPersonnel").textContent=visibles.length;$("totalLabel").textContent=visibles.length===1?"EFECTIVO":"EFECTIVOS";$("statusMessage").textContent=DEPENDENCIA_ACTUAL?`Mostrando ${visibles.length} efectivos de ${DEPENDENCIA_ACTUAL}.`:`Mostrando ${visibles.length} efectivos de la nómina general.`;
  const cont=$("dependencyList");if(!visibles.length){cont.innerHTML='<div class="no-results">NO HAY EFECTIVOS PARA LA SELECCIÓN.</div>';return}
  const grupos=agrupar(visibles);const deps=Object.keys(grupos).sort((a,b)=>{const oa=ordenDependencia(a),ob=ordenDependencia(b);if(oa!==ob)return oa-ob;return a.localeCompare(b,"es")});cont.innerHTML=deps.map(dep=>crearGrupo(dep,grupos[dep])).join("");
}
function crearGrupo(dep,people){return `<section class="dependency-group"><header class="dependency-header"><h3>${esc(dep)}</h3><div class="dependency-total"><strong>${people.length}</strong><span>${people.length===1?"EFECTIVO":"EFECTIVOS"}</span></div></header><div class="dep-table-wrap"><table class="dep-table"><thead><tr><th>N°</th><th>DNI</th><th>JERARQUÍA</th><th>APELLIDO Y NOMBRE</th><th>SITUACIÓN DE REVISTA</th><th>SITUACIÓN ADMINISTRATIVA</th><th>TAREA NO OPERATIVA</th></tr></thead><tbody>${people.map((r,i)=>fila(r,i+1)).join("")}</tbody></table></div></section>`}
function fila(r,n){const tarea=tieneTarea(r.tareaNoOperativa);return `<tr><td class="numero">${n}</td><td class="dni">${esc(r.dni)}</td><td class="rank">${esc(r.jerarquia)}</td><td class="person-name">${esc(r.apellidoNombre)}</td><td><span class="status-pill ${revistaClass(r.situacionRevista)}">${esc(r.situacionRevista)}</span></td><td>${esc(r.situacionAdministrativa)||"—"}</td><td>${tarea?`<span class="task-pill">${esc(r.tareaNoOperativa)}</span>`:"—"}</td></tr>`}
function registrosParaExportar(){const selected=String($("dependencySelect").value||"").trim();return selected?REGISTROS.filter(r=>String(r.dependencia||"").trim()===selected):[...REGISTROS]}
function excelSafe(v){return String(v??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;")}
function exportarExcel(){
  const people=registrosParaExportar();if(!people.length){alert("No hay registros para exportar.");return}const selected=String($("dependencySelect").value||"").trim();const titulo=selected||"GENERAL · TODAS LAS DEPENDENCIAS";const grupos=agrupar(people);const deps=Object.keys(grupos).sort((a,b)=>{const oa=ordenDependencia(a),ob=ordenDependencia(b);if(oa!==ob)return oa-ob;return a.localeCompare(b,"es")});let body="";
  deps.forEach(dep=>{body+=`<tr class="dep-title"><td colspan="7">${excelSafe(dep)} · ${grupos[dep].length} ${grupos[dep].length===1?"EFECTIVO":"EFECTIVOS"}</td></tr><tr class="headers"><th>N°</th><th>DNI</th><th>JERARQUÍA</th><th>APELLIDO Y NOMBRE</th><th>SITUACIÓN DE REVISTA</th><th>SITUACIÓN ADMINISTRATIVA</th><th>TAREA NO OPERATIVA</th></tr>`;grupos[dep].forEach((r,i)=>{body+=`<tr><td>${i+1}</td><td>${excelSafe(r.dni)}</td><td>${excelSafe(r.jerarquia)}</td><td>${excelSafe(r.apellidoNombre)}</td><td>${excelSafe(r.situacionRevista)}</td><td>${excelSafe(r.situacionAdministrativa)}</td><td>${excelSafe(r.tareaNoOperativa)}</td></tr>`})});
  const html=`<!doctype html><html><head><meta charset="UTF-8"><style>body{font-family:Arial,sans-serif;color:#173d61;margin:22px}h1{color:#123f69;font-size:20px;margin:0 0 4px}p{color:#687f94;font-size:10px;margin:0 0 14px}table{border-collapse:collapse;width:100%;font-size:9px}th{background:#0b3157;color:#fff;padding:7px;border:1px solid #0b3157;text-align:left}td{padding:6px;border:1px solid #d8e1e8}.dep-title td{background:#eaf1f6;color:#123f69;font-weight:bold;font-size:11px;border-top:2px solid #32659a}.headers th{background:#32659a;font-size:8px}</style></head><body><h1>PERSONAL POR DEPENDENCIA</h1><p>UNIDAD REGIONAL DEPARTAMENTAL MINAS · ${excelSafe(titulo)} · ${people.length} ${people.length===1?"EFECTIVO":"EFECTIVOS"}</p><table>${body}</table></body></html>`;
  const blob=new Blob(["\ufeff",html],{type:"application/vnd.ms-excel;charset=utf-8"});const url=URL.createObjectURL(blob);const a=document.createElement("a");const safe=(selected||"GENERAL").replace(/[^a-z0-9áéíóúñ ]/gi,"_").trim()||"GENERAL";a.href=url;a.download=`URDM_PERSONAL_${safe}.xls`;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)
}
function exportarPDF(){if(!registrosParaExportar().length){alert("No hay registros para exportar.");return}window.print()}
$("dependencySelect").addEventListener("change",e=>{DEPENDENCIA_ACTUAL=e.target.value;render()});
$("exportExcel").addEventListener("click",exportarExcel);$("exportPdf").addEventListener("click",exportarPDF);
if(requireSession()){showUser();bindLogout();cargarRegistros()}
