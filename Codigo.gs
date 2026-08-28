const SPREADSHEET_ID="1flYU0tL-7TdJMrw2B5SY-uQKNZWHr3_MPMd7fxPnro4";
const PREFERRED_SHEET="GENERAL";

function doGet(){
 try{
  const d=buildData();
  return ContentService.createTextOutput(JSON.stringify({ok:true,...d})).setMimeType(ContentService.MimeType.JSON);
 }catch(e){
  return ContentService.createTextOutput(JSON.stringify({ok:false,error:String(e)})).setMimeType(ContentService.MimeType.JSON);
 }
}
function buildData(){
 const ss=SpreadsheetApp.openById(SPREADSHEET_ID);
 const sh=ss.getSheetByName(PREFERRED_SHEET)||ss.getSheets()[0];
 const values=sh.getDataRange().getDisplayValues();
 if(values.length<2)throw new Error("La hoja no contiene registros.");
 const headers=values[0].map(norm);
 const rows=values.slice(1).filter(r=>r.some(v=>String(v).trim()!==""));
 const col=(...names)=>{
  for(const name of names){
   const n=norm(name),i=headers.findIndex(h=>h===n||h.includes(n)||n.includes(h));
   if(i>=0)return i;
  }
  return -1;
 };
 const cRev=col("SITUACION DE REVISTA","REVISTA");
 const cAdm=col("SITUACION ADMINISTRATIVA","ADMINISTRATIVA");
 const cDep=col("DEPENDENCIA","DESTINO","UNIDAD","REPARTICION","REPARTICIÓN");
 const cTask=col("TAREA NO OPERATIVA","NO OPERATIVA","TAREA");
 const cP=col("PISTOLA"),cC=col("CHALECO"),cB=col("BYRNA");
 const revista={"SERVICIO EFECTIVO":0,"PASIVA":0,"DISPONIBILIDAD":0},admin={},deps={};
 let task=0,pistola=0,chaleco=0,byrna=0;
 rows.forEach(r=>{
  if(cRev>=0){const v=norm(r[cRev]);if(v==="SERVICIO EFECTIVO")revista["SERVICIO EFECTIVO"]++;else if(v==="PASIVA")revista["PASIVA"]++;else if(v==="DISPONIBILIDAD")revista["DISPONIBILIDAD"]++}
  if(cAdm>=0){const v=String(r[cAdm]||"").trim();if(v)admin[v]=(admin[v]||0)+1}
  if(cDep>=0){const v=String(r[cDep]||"").trim();if(v)deps[v]=(deps[v]||0)+1}
  if(cTask>=0){const v=norm(r[cTask]);if(v&&!["NO","NO APLICA","NINGUNA","NORMAL","0","FALSE","FALSO"].includes(v))task++}
  if(cP>=0&&yes(r[cP]))pistola++;if(cC>=0&&yes(r[cC]))chaleco++;if(cB>=0&&yes(r[cB]))byrna++;
 });
 return {total:revista["SERVICIO EFECTIVO"]+revista["PASIVA"]+revista["DISPONIBILIDAD"],situacionRevista:revista,situacionAdministrativa:admin,tareaNoOperativa:task,equipamiento:{pistola,chaleco,byrna},dependencias:deps};
}
function yes(v){return ["SI","SÍ","1","X","TRUE","VERDADERO","POSEE","ENTREGADO"].includes(norm(v))}
function norm(v){return String(v==null?"":v).normalize("NFD").replace(/[\u0300-\u036f]/g,"").trim().toUpperCase()}
