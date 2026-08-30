(() => {
  const DATA_URL = window.DATA_API_URL || "";
  const $ = id => document.getElementById(id);

  function renderCards(d) {
    const cards = $("numericCards");
    if (!cards) return;
    const rev = d.situacionRevista || {};
    const adm = d.situacionAdministrativa || {};
    const deps = d.dependencias || {};
    const eq = d.equipamiento || {};
    cards.innerHTML = `
      <section class="data-card"><h3>SITUACIÓN DE REVISTA</h3>
        ${Object.entries(rev).map(([k,v])=>`<div class="data-row"><span>${k}</span><b>${v}</b></div>`).join("")}
      </section>
      <section class="data-card"><h3>SITUACIÓN ADMINISTRATIVA</h3>
        ${Object.entries(adm).map(([k,v])=>`<div class="data-row"><span>${k}</span><b>${v}</b></div>`).join("")}
      </section>
      <section class="data-card"><h3>PERSONAL POR DEPENDENCIA</h3>
        ${Object.entries(deps).map(([k,v])=>`<div class="data-row"><span>${k}</span><b>${v}</b></div>`).join("")}
      </section>
      <section class="data-card task-card"><h3>TAREA NO OPERATIVA</h3><strong>${d.tareaNoOperativa || 0}</strong><small>EFECTIVOS</small></section>
      <section class="data-card equipment-card"><h3>PERSONAL CON EQUIPAMIENTO</h3>
        <div class="equip-row"><div><b>${eq.pistola||0}</b><small>PISTOLAS</small></div><div><b>${eq.chaleco||0}</b><small>CHALECOS</small></div><div><b>${eq.byrna||0}</b><small>BYRNA</small></div></div>
      </section>`;
  }

  function fillFilter(d) {
    const s=$("dependenciaFilter"); if(!s) return;
    const deps=Object.keys(d.dependencias||{}).sort((a,b)=>a.localeCompare(b));
    s.innerHTML='<option value="">GENERAL</option>'+deps.map(x=>`<option>${x.replace(/"/g,"&quot;")}</option>`).join("");
  }

  async function load() {
    if (!DATA_URL) return;
    try {
      const r=await fetch(DATA_URL+"?action=data&_= "+Date.now());
      const d=await r.json();
      if(d.ok){ fillFilter(d); renderCards(d); }
    } catch(e) { console.error(e); }
  }
  $("dependenciaFilter")?.addEventListener("change", async e=>{
    const selected=e.target.value;
    if(!selected){ load(); return; }
    try {
      const r=await fetch(DATA_URL+"?action=rows&_= "+Date.now());
      const d=await r.json();
      const rows=(d.rows||[]).filter(x=>String(x.dependencia||"").trim()===selected);
      // Aggregate exactly like the server.
      const out={total:rows.length,situacionRevista:{"SERVICIO EFECTIVO":0,"PASIVA":0,"DISPONIBILIDAD":0},situacionAdministrativa:{},dependencias:{[selected]:rows.length},tareaNoOperativa:0,equipamiento:{pistola:0,chaleco:0,byrna:0}};
      rows.forEach(x=>{
        const rv=String(x.revista||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").trim().toUpperCase();
        if(out.situacionRevista[rv]!==undefined) out.situacionRevista[rv]++;
        const a=String(x.administrativa||"").trim(); if(a) out.situacionAdministrativa[a]=(out.situacionAdministrativa[a]||0)+1;
        const t=String(x.tarea||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").trim().toUpperCase(); if(t && !["NO","NO APLICA","NORMAL","0"].includes(t)) out.tareaNoOperativa++;
        const yes=v=>["SI","1","X","VERDADERO","TRUE","POSEE","ENTREGADO"].includes(String(v||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").trim().toUpperCase());
        if(yes(x.pistola)) out.equipamiento.pistola++; if(yes(x.chaleco)) out.equipamiento.chaleco++; if(yes(x.byrna)) out.equipamiento.byrna++;
      });
      renderCards(out);
    }catch(err){console.error(err);}
  });
  load();
})();