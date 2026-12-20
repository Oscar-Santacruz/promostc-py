"use strict";
const Catalogo=(()=>{
  const diaParaguay=()=>new Intl.DateTimeFormat("sv-SE",{timeZone:"America/Asuncion"}).format(new Date());
  const fecha=s=>typeof s==="string" && /^\d{4}-\d\d-\d\d$/.test(s) && Number.isFinite(Date.parse(s)) && new Date(s).toISOString().slice(0,10)===s;
  const valido=(ok,msg)=>{if(!ok)throw new Error(msg)};
  const texto=s=>typeof s==="string" && s.trim()!=="" && s.length<=2500;
  const lista=a=>Array.isArray(a)&&a.length>0&&a.every(texto);
  const monto=n=>n===null || (Number.isSafeInteger(n)&&n>0);
  const porcentaje=n=>Number.isFinite(n)&&n>0&&n<=100;
  const dias=["lu","ma","mi","ju","vi","sa","do","todos","d10","d15","ver bases"];
  const excluir=v=>/(?:^|[^a-z])u[\W_]*e[\W_]*n[\W_]*o(?:bank|banco|[^a-z]|$)/i.test(JSON.stringify(v).normalize("NFKD").replace(/[\u0300-\u036f\u200b-\u200d]/g,""));
  function estado(p,hoy){
    if(p.antigua)return "antigua";
    if((p.ultimoDia||p.hasta) && (p.ultimoDia||p.hasta)<hoy)return "vencida";
    if(p.pendiente || !p.hasta || !p.verificada)return "verificar";
    if(p.desde && p.desde>hoy)return "próxima";
    return "vigente";
  }
  function validar(c,hoy=diaParaguay()){
    valido(c?.version===1 && fecha(c.fecha) && c.fecha<=hoy && Number.isSafeInteger(c.revision) && c.revision>0,"Revisión inválida");
    valido(!excluir(c),"Entidad excluida");
    valido(Array.isArray(c.promociones)&&c.promociones.length>0 && c.promociones.length<1500,"Catálogo vacío o excesivo");
    valido(Array.isArray(c.cambios) && c.cambios.length<=250 && c.cambios.every(v=>fecha(v.fecha)&&v.fecha<=c.fecha&&texto(v.detalle)),"Historial inválido");
    const claves=new Set();
    for(const p of c.promociones){
      const ok=x=>valido(x,"Ficha inválida "+p.clave);
      ok(texto(p.clave)&&/^[a-z0-9-]+$/.test(p.clave)&& !claves.has(p.clave));
      claves.add(p.clave);
      ok([p.emblemas,p.entidad,p.dias,p.afin].every(lista)&&p.dias.every(d=>dias.includes(d)));
      ok(["Banco","Financiera","Cooperativa","Mutual"].includes(p.tipo));
      ok(["Semanal","Mensual","Diaria","Por vigencia","—"].includes(p.per));
      ok((p.pct===null||porcentaje(p.pct))&&monto(p.limite)&&monto(p.tope));
      ok(p.pos===undefined || (lista(p.pos)&&p.pos.every(v=>["Dinelco","Bancard"].includes(v))));
      ok(!p.tiers || (Array.isArray(p.tiers)&&p.tiers.length>0&&p.tiers.every(t=>texto(t.t)&&porcentaje(t.pct)&&monto(t.limite)&&monto(t.tope))));
      ok([p.desde,p.hasta].every(v=>v===null||fecha(v))&&(!p.hasta||!p.desde||p.hasta>=p.desde));
      ok(!p.ultimoDia||(fecha(p.ultimoDia)&&p.hasta&&p.ultimoDia<=p.hasta&&(!p.desde||p.ultimoDia>=p.desde)));
      ok(!p.verificada||(fecha(p.verificada)&&p.verificada<=c.fecha));
      ok(p.verificada||p.pendiente||p.antigua||p.hasta&&p.hasta<c.fecha);
      ok(["pendiente","antigua","sinMapa","finMes"].every(k=>p[k]===undefined||typeof p[k]==="boolean"));
      ok([p.pctTxt,p.nota,p.via,p.diaTexto].every(x=>x===undefined||typeof x==="string"));
      ok(texto(p.src)&&/^https:\/\/[^"/\s]+\/[^\s"<>]*$/i.test(p.src));
      const u=new URL(p.src);
      ok(u.protocol==="https:"&&!u.username&&!u.password&&u.hostname.includes("."));
    }
    return c;
  }
  const fmt=n=>n==null?"sin dato":n.toLocaleString("es-PY");
  const date=d=>d?d.split("-").reverse().join("/"):"sin fecha";
  const label=p=>p.entidad.join(" · ")+" · "+p.emblemas.join(", ")+(p.via?" · "+p.via:"");
  function cambios(antes,lista,fecha){
    const old=new Map(antes.promociones.filter(p=>!excluir(p)).map(p=>[p.clave,p]));
    const out=[];
    for(const p of lista){
      const a=old.get(p.clave);old.delete(p.clave);
      const diff=[];
      if(!a)diff.push("nueva ficha"+(p.pct!=null?" del "+p.pct+"%":"")+" · "+estado(p,fecha));
      else{
        for(const [k,n,unit] of [["pct","porcentaje","%"],["tope","tope en Gs.",""],["limite","compra máxima en Gs.",""]]){
          if(a[k]!==p[k])diff.push(p[k]==null?n+" por confirmar":n+(a[k]==null?" ":" de "+fmt(a[k])+unit+" a ")+fmt(p[k])+unit);
        }
        if(p.hasta!==a.hasta){
          const fin=p.finMes?date(p.hasta).slice(3):date(p.hasta);
          diff.push(a.hasta&&p.hasta>a.hasta?"renovada hasta "+fin:"vigencia hasta "+fin);
        }
        if(p.ultimoDia!==a.ultimoDia)diff.push("última carga "+date(p.ultimoDia));
        if(p.per!==a.per)diff.push(p.per==="—"?"período sin confirmar":"período "+p.per.toLowerCase());
        if(JSON.stringify(p.dias)!==JSON.stringify(a.dias))diff.push("días actualizados");
        if(JSON.stringify(p.tiers)!==JSON.stringify(a.tiers))diff.push("beneficios por tarjeta actualizados");
        if(["pos","afin","emblemas","via","entidad","desde","sinMapa","diaTexto"].some(k=>JSON.stringify(p[k])!==JSON.stringify(a[k])))diff.push("cambio de condiciones");
        if(estado(a,antes.fecha)!==estado(p,fecha))diff.push(estado(p,fecha));
        if(!diff.length&&p.nota!==a.nota)diff.push("condiciones revisadas");
      }
      if(diff.length) out.push({fecha,detalle:label(p)+" · "+diff.join(", ")});
    }
    for(const p of old.values())out.push({fecha,detalle:label(p)+" · retirada"});
    return out;
  }
  function actualizar(anterior,lista,fecha){
    valido(fecha>=anterior.fecha,"Fecha anterior a la última revisión");
    const nuevos=cambios(anterior,lista,fecha);
    const previos=(anterior.cambios||[]).filter(x=>!excluir(x));
    return validar({version:1,fecha,revision:anterior.revision+1,promociones:lista,cambios:[...nuevos,...previos].slice(0,250)});
  }
  return {validar,estado,cambios,actualizar,diaParaguay};
})();
if(typeof module!=="undefined")module.exports=Catalogo;
