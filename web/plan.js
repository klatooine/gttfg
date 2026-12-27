// Ficheros de plan: se comprueban y se funden con el plan guardado. Sin DOM, se prueba con node.
// Regla principal: cargar un fichero nunca cambia los días que ya han pasado.
const Plan=(()=>{
const falla=t=>{throw new Error(t)};
const fechaOk=f=>{
  if(!/^\d{4}-\d\d-\d\d$/.test(f))return false;
  const[a,m,d]=f.split('-').map(Number),x=new Date(Date.UTC(a,m-1,d));
  return x.getUTCMonth()===m-1&&x.getUTCDate()===d;
};

// --- Forma del fichero. Un tipo es una función (valor, sitio); «?» al final de la clave es opcional.
const txt=(v,s)=>typeof v==='string'||falla(`${s}: se esperaba un texto`);
const ent=(v,s)=>Number.isInteger(v)&&v>=0||falla(`${s}: se esperaba un número entero`);
const bool=(v,s)=>typeof v==='boolean'||falla(`${s}: se esperaba true o false`);
const fecha=(v,s)=>typeof v==='string'&&fechaOk(v)||falla(`${s}: fecha no válida, ${JSON.stringify(v)}`);
const lista=t=>(v,s)=>Array.isArray(v)?v.forEach((x,i)=>t(x,`${s}[${i+1}]`)):falla(`${s}: se esperaba una lista`);
const esObj=(v,s)=>v!==null&&typeof v==='object'&&!Array.isArray(v)||falla(`${s}: se esperaba un objeto`);
const mapa=(t,clave)=>(v,s)=>{esObj(v,s);for(const k in v){clave&&clave(k,s);t(v[k],`${s}.${k}`)}};
const nulo=t=>(v,s)=>v===null||t(v,s);
const obj=campos=>(v,s)=>{
  esObj(v,s);
  for(const k in v)if(!Object.hasOwn(campos,k)&&!Object.hasOwn(campos,k+'?'))falla(`${s}: campo desconocido «${k}»`);
  for(const c in campos){const op=c.endsWith('?'),k=op?c.slice(0,-1):c;if(Object.hasOwn(v,k)&&!(op&&v[k]===null))campos[c](v[k],`${s}.${k}`);else if(!op)falla(`${s}: falta «${k}»`)}
};
const semana=(k,s)=>/^[1-7]$/.test(k)||falla(`${s}: día de la semana no válido, «${k}»`);
const series=(v,s)=>v==='mitad'||/^-?\d{1,2}$/.test(v)||falla(`${s}: ajuste de series no válido, «${v}»`);
const imagen=(v,s)=>/^data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+/]+=*$/.test(v)||falla(`${s}: se espera data:image/webp, png o jpeg en base64`);
const ej=lista(obj({id:txt,n:txt,s:txt,'ss?':bool,'c?':txt,'tip?':txt}));
const ENTRENO=obj({desde:fecha,dias:mapa(obj({n:txt,'tag?':txt,ej}),semana),'casa?':mapa(obj({tag:txt,dias:lista(ent),ej})),
  'carreraCasa?':txt,'soloCorrer?':txt,'antes?':obj({id:txt,n:txt,nota:txt}),'nota?':txt,
  'ajustes?':lista(obj({desde:fecha,hasta:fecha,'series?':series,'texto?':txt,'casa?':txt,'soloCorrer?':txt}))});
const DIETA=obj({desde:fecha,'gasto?':ent,comidas:lista(obj({id:txt,n:txt,h:txt,'hCorrer?':txt,'kcal?':ent})),'suplementos?':lista(obj({id:txt,n:txt,'nota?':txt,desde:fecha}))});
const MENU=lista(obj({plato:txt,'cant?':lista(txt)})),TECNICA=mapa(obj({musculos:txt,pasos:lista(txt),'ojo?':txt,'img?':lista(obj({src:imagen,'txt?':txt})),'nota?':txt}));
// Listas de la compra por id. Lo comprado se guarda aparte, por id de lista y texto de la línea.
const COMPRA=obj({n:txt,corto:txt,desde:fecha,hasta:fecha,grupos:lista(obj({n:txt,cosas:lista(txt)}))});
const FICHERO=obj({formato:ent,nombre:txt,'entreno?':ENTRENO,'dieta?':DIETA,'carreras?':mapa(nulo(txt),fecha),'menu?':mapa(nulo(MENU),fecha),'tecnica?':TECNICA,'compra?':mapa(nulo(COMPRA)),'creditos?':txt});
const GUARDADO=obj({entrenos:lista(ENTRENO),dietas:lista(DIETA),carreras:mapa(txt,fecha),menu:mapa(MENU,fecha),tecnica:TECNICA,'compra?':mapa(COMPRA),creditos:lista(txt)});

const sinRepetir=(s,ids)=>{const v=new Set();for(const i of ids){if(!i||i==='r'||v.has(i))falla(`${s}: id vacío, reservado o repetido, «${i}»`);v.add(i)}};
const json=t=>{try{return JSON.parse(t)}catch{falla('El fichero no es un JSON válido. Puede que se haya cortado al descargarlo.')}};

function lee(texto){
  const f=typeof texto==='string'?json(texto):texto;
  if(f&&f.formato!==undefined&&f.formato!==1)falla(`Formato ${f.formato} desconocido, se esperaba 1`);
  FICHERO(f,'plan');
  const e=f.entreno,d=f.dieta;
  if(e){
    for(const k in e.dias)sinRepetir(e.dias[k].n,e.dias[k].ej.map(x=>x.id));
    for(const k in e.casa||{})sinRepetir(k,e.casa[k].ej.map(x=>x.id));
    e.casa??={};e.ajustes??=[];for(const k in e.dias)e.dias[k].tag??='';
  }
  if(d){d.suplementos??=[];sinRepetir('dieta',[...d.comidas,...d.suplementos].map(x=>x.id))}
  for(const k in f.menu||{})for(const p of f.menu[k]||[])p.cant??=[];
  for(const k in f.compra||{})if(f.compra[k])sinRepetir(`compra ${k}`,f.compra[k].grupos.flatMap(g=>g.cosas));
  for(const k in f.tecnica||{})f.tecnica[k].ojo??='';
  return f;
}

const vacio=()=>({entrenos:[],dietas:[],carreras:{},menu:{},tecnica:{},compra:{},creditos:[]});
const es=f=>f.split('-').reverse().map(Number).join('/');
const dias=(n,de)=>`${n} ${n===1?'día':'días'} ${de}`;
// Coloca una versión con fecha de inicio. Si empezaba antes de hoy, empieza hoy.
const versiona=(v,x,hoy)=>{const n={...x,desde:v.length&&x.desde<hoy?hoy:x.desde};return[[...v.filter(y=>y.desde!==n.desde),n].sort((a,b)=>a.desde<b.desde?-1:1),n.desde]};
// Funde por fecha y cuenta los días puestos y los pasados, que se dejan como estaban.
function porFecha(m,nuevos,hoy){
  const o={...m},primero=!Object.keys(m).length;let n=0,pasados=0;
  for(const f in nuevos){if(!primero&&f<hoy){pasados++;continue}n++;if(nuevos[f]===null)delete o[f];else o[f]=nuevos[f]}
  return[o,n,pasados];
}
/** Devuelve {plan, nombre, cambios, pasados} sin tocar el plan recibido. */
function aplica(antes,f,hoy){
  const p={...vacio(),...antes},cambios=[];let d,n,p1,p2;
  if(f.entreno){[p.entrenos,d]=versiona(p.entrenos,f.entreno,hoy);cambios.push(`Entreno nuevo desde el ${es(d)}`)}
  if(f.dieta){[p.dietas,d]=versiona(p.dietas,f.dieta,hoy);cambios.push(`Comidas y horarios nuevos desde el ${es(d)}`)}
  [p.carreras,n,p1]=porFecha(p.carreras,f.carreras||{},hoy);if(n)cambios.push(dias(n,'de carrera'));
  [p.menu,n,p2]=porFecha(p.menu,f.menu||{},hoy);if(n)cambios.push(dias(n,'de menú'));
  for(const k of Object.keys(p.menu).sort())if(k>=hoy){
    const c=p.dietas.findLast(x=>x.desde<=k)?.comidas.length??0;
    if(p.menu[k].length!==c)falla(`El menú del ${es(k)} tiene ${p.menu[k].length} platos y la dieta de ese día ${c} comidas`);
  }
  n=Object.keys(f.tecnica||{}).length;if(n){p.tecnica={...p.tecnica,...f.tecnica};cambios.push(`Explicación de ${n} ${n===1?'ejercicio':'ejercicios'}`)}
  n=Object.keys(f.compra||{}).length;if(n){p.compra={...p.compra,...f.compra};for(const k in p.compra)if(!p.compra[k])delete p.compra[k];cambios.push(`${n} ${n===1?'lista':'listas'} de la compra`)}
  if(f.creditos&&!p.creditos.includes(f.creditos))p.creditos=[...p.creditos,f.creditos];
  return{plan:p,nombre:f.nombre,cambios,pasados:p1+p2};
}

// --- Copia de seguridad: todo lo apuntado y el plan entero, en un fichero.
const num=(v,s)=>typeof v==='number'&&Number.isFinite(v)||falla(`${s}: se esperaba un número`);
const DIA=obj({'hecho?':mapa(bool),'kg?':mapa(num),'peso?':num,'modo?':txt,'run?':obj({'km?':num,'min?':num}),
  'extras?':mapa(obj({tipo:(v,s)=>v==='comida'||v==='ejercicio'||falla(`${s}: tipo desconocido`),txt,'kcal?':num,'min?':num,'ts?':num}))});
const COPIA=obj({copia:ent,fecha,dias:mapa(DIA,fecha),plan:nulo(GUARDADO),cargados:lista(obj({nombre:txt,cuando:fecha})),'compra?':mapa(mapa(bool))});
const copia=(fecha,dias,plan,cargados,compra={})=>JSON.stringify({copia:1,fecha,dias,plan,cargados,compra});
/** Lee cualquiera de los dos ficheros: {copia} o {plan}. */
function abre(texto){
  const f=json(texto);
  if(f&&f.copia!==undefined){if(f.copia!==1)falla(`Copia de versión ${f.copia} desconocida, se esperaba 1`);COPIA(f,'copia');return{copia:f}}
  return{plan:lee(f)};
}
return{lee,aplica,abre,copia,vacio,fechaOk};
})();
if(typeof module!=='undefined')module.exports=Plan;
