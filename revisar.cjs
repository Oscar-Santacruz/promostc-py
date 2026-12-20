"use strict";
const fs=require("node:fs");
const cat=require(fs.existsSync("./dist/catalogo.js")?"./dist/catalogo.js":"./catalogo.js");
const read=path=>JSON.parse(fs.readFileSync(path,"utf8"));
const [input,parches,fecha=cat.diaParaguay(),salida="nuevo.json"]=process.argv.slice(2);
const c=cat.validar(read(input));
let nuevo=c;
if(parches){
  const patch=read(parches);
  if(!Array.isArray(patch)||new Set(patch.map(p=>p.clave)).size!==patch.length)throw new Error("Parches inválidos o repetidos");
  const items=new Map(c.promociones.map(p=>[p.clave,p]));
  for(const p of patch){
    const a=items.get(p.clave);
    if(!p.clave||p.eliminar)throw new Error("Conservá el historial. Usá pendiente o una vigencia comprobada.");
    const next={...a,...p};
    if(next.hasta!==a?.hasta && a?.ultimoDia && !Object.hasOwn(p,"ultimoDia"))throw new Error("Revisá el último día aplicable en "+p.clave);
    if(Object.hasOwn(p,"pct") && !Object.hasOwn(p,"pctTxt"))next.pctTxt=p.pct==null?"Por confirmar":p.pct+"%";
    if(!next.pendiente&&!next.antigua && next.verificada!==fecha)throw new Error("Falta fecha de verificación en "+p.clave);
    items.set(p.clave,next);
  }
  nuevo=cat.actualizar(c,[...items.values()],fecha);
  console.log(cat.cambios(c,nuevo.promociones,fecha).map(v=>v.detalle).join("\n"));
  fs.writeFileSync(salida,JSON.stringify(nuevo,null,2)+"\n");
}
const totales={};
for(const p of nuevo.promociones){
  const e=cat.estado(p,nuevo.fecha); totales[e]=(totales[e]||0)+1;
}
console.log(nuevo.fecha,nuevo.revision,totales);
