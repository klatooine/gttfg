// Lógica pura: fechas, plan de cada día y estadísticas. Sin DOM, se prueba con node.
const L=(()=>{
const pad=n=>String(n).padStart(2,'0');
const iso=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const de=s=>{const[a,m,d]=s.split('-').map(Number);return new Date(a,m-1,d,12)};
const mas=(s,n)=>{const d=de(s);d.setDate(d.getDate()+n);return iso(d)};
const sem=s=>(de(s).getDay()+6)%7; // 0 = lunes
const lunes=s=>mas(s,-sem(s));
const entre=(a,b)=>Math.round((de(b)-de(a))/864e5);

// Mezcla tipo RFC 7396. Con guardaNull, junta dos parches sin perder los borrados.
const mezcla=(a,b,guardaNull)=>{
  const o={...a};
  for(const k in b){
    const v=b[k];
    if(v===null){if(guardaNull)o[k]=null;else delete o[k]}
    else if(typeof v==='object'&&!Array.isArray(v))o[k]=mezcla(o[k]&&typeof o[k]==='object'?o[k]:{},v,guardaNull);
    else o[k]=v;
  }
  return o;
};

// --- Plan. usa() cambia el plan activo; las versiones se eligen por fecha de inicio.
let P={entrenos:[],dietas:[],carreras:{},menu:{},tecnica:{}},ini='9999-12-31',finC='';
function usa(p){
  P={...P,...p};
  ini=[...P.entrenos,...P.dietas].map(x=>x.desde).sort()[0]||'9999-12-31';
  finC=Object.keys(P.carreras).sort().at(-1)||'';
}
const vig=(v,f)=>v.findLast(x=>x.desde<=f);
const series=(s,adj)=>{
  let[n,r]=s.split('×');if(!r||!+n)return s;n=+n;
  if(adj==='mitad')n=Math.ceil(n/2);else if(adj[0]==='-')n=Math.max(1,n+ +adj);else if(adj)n=+adj;
  return`${n}×${r}`;
};

function dia(f,doc={}){
  const w=sem(f),e=vig(P.entrenos,f),d=vig(P.dietas,f);
  if(!e&&!d)return{antes:ini<'9999'&&f<ini,vacio:ini>='9999',w,modos:[],ej:[],comidas:[],sup:[],titulo:'Sin plan'};
  const g=e&&e.dias[w+1],car=P.carreras[f]||null;
  const a=Object.assign({},...(e?e.ajustes:[]).filter(x=>x.desde<=f&&f<=x.hasta));
  const k=g&&Object.entries(e.casa).find(([,c])=>c.dias.includes(w+1));
  const modos=g?['gym',...(k?['casa']:[]),...(e.soloCorrer?['correr']:[])]:[];
  const modo=modos.includes(doc.modo)?doc.modo:'gym';
  const run=(s,tip)=>({id:'r',n:'Correr',s,tip,run:true});
  let ej=[],titulo='Descanso',tag='';
  if(g&&modo==='gym'){
    titulo=g.n;tag=g.tag;ej=g.ej.map(x=>({...x,s:series(x.s,a.series||''),kg:true}));
    if(car)ej.push(run(car,'Al salir del gym'));
  }else if(modo==='casa'){
    titulo='En casa';tag=k[1].tag;const r=car||e.carreraCasa;
    ej=[...(r?[run(r,'')]:[]),...k[1].ej];
  }else if(modo==='correr'){titulo='Solo correr';ej=[run(car||a.soloCorrer||e.soloCorrer,'')]}
  else if(car){titulo=car.startsWith('Test')?car:w===5?'Carrera larga':'Correr';ej=[run(car,'A la hora que quieras')]}
  const menu=P.menu[f],corre=g&&modo==='gym'&&car;
  return{w,modo,modos,titulo,tag,ej,sinMenu:!menu,
    comidas:(d?d.comidas:[]).map((c,i)=>({...c,h:corre&&c.hCorrer||c.h,plato:menu&&menu[i]?menu[i].plato:null,cant:menu&&menu[i]?menu[i].cant:[]})),
    gasto:d&&d.gasto||null,sup:d?d.suplementos.filter(s=>s.desde<=f):[],
    aviso:g?(modo==='gym'?a.texto:modo==='casa'&&a.casa?a.casa+', los ejercicios seguidos':'')||'':'',
    antesDe:g&&modo!=='correr'?e.antes:null,nota:g&&modo==='gym'?e.nota:'',sinCarreras:!!finC&&f>finC};
}
const cuenta=(f,doc={})=>{
  const p=dia(f,doc),h=doc.hecho||{},n=a=>a.filter(x=>h[x.id]).length;
  return{ej:n(p.ej),ejT:p.ej.length,co:n(p.comidas),coT:p.comidas.length};
};
const extras=doc=>Object.entries((doc||{}).extras||{}).map(([id,e])=>({id,...e})).sort((a,b)=>(a.ts||0)-(b.ts||0));

// Resumen de [desde, hasta]; ambos incluidos. El plan se cuenta hasta «hasta», los extras también.
function resumen(dias,desde,hasta){
  const r={dias:[],ej:0,ejT:0,co:0,coT:0,vacios:0,extraKcal:0,extraCom:0,extraSinKcal:0,extraEj:0,extraMin:0,extrasLista:[],comidas:{},sesiones:{},km:0};
  for(let f=desde;f<=hasta;f=mas(f,1)){
    const doc=dias[f]||{},p=dia(f,doc),c=cuenta(f,doc),h=doc.hecho||{},x=extras(doc);
    r.ej+=c.ej;r.ejT+=c.ejT;r.co+=c.co;r.coT+=c.coT;
    const vacio=!c.ej&&!c.co&&!x.length;if(vacio)r.vacios++;
    let kcal=0;
    for(const e of x){
      r.extrasLista.push({...e,f});
      if(e.tipo==='comida'){r.extraCom++;if(e.kcal)kcal+=e.kcal;else r.extraSinKcal++}
      else{r.extraEj++;r.extraMin+=e.min||0}
    }
    r.extraKcal+=kcal;
    for(const m of p.comidas){const c=r.comidas[m.id]??={n:m.n,a:0,t:0};c.t++;if(h[m.id])c.a++}
    // La sesión cuenta por lo que tocaba, aunque se hiciera en casa.
    const base=dia(f,{});
    const g=p.ej.filter(e=>!e.run),run=p.ej.find(e=>e.run);
    const suma=(k,a,t)=>{const s=r.sesiones[k]??={a:0,t:0};s.a+=a;s.t+=t};
    if(p.modo&&p.modos.length){const soloC=p.modo==='correr';suma(base.titulo,soloC?+!!h.r:g.filter(e=>h[e.id]).length,soloC?1:g.length)}
    if(base.ej.some(e=>e.run)&&run)suma('Correr',+!!h.r,1);
    if(h.r&&doc.run&&doc.run.km)r.km+=doc.run.km;
    r.dias.push({f,...c,kcal,vacio});
  }
  r.extrasLista.reverse();
  return r;
}
// Kcal apuntadas de un día. Solo es fiable («ok») si llegan al 85 % de las del plan y ningún extra va sin kcal.
function kcalDia(f,doc={}){
  const p=dia(f,doc),h=doc.hecho||{},x=extras(doc).filter(e=>e.tipo==='comida'),s=a=>a.reduce((t,c)=>t+(c.kcal||0),0);
  const plan=s(p.comidas),kcal=s(p.comidas.filter(c=>h[c.id]))+s(x);
  return{plan,kcal,gasto:p.gasto,ok:plan>0&&kcal>=plan*.85&&x.every(e=>e.kcal)};
}
// Semanas de lunes a domingo, de la más nueva a la más vieja. 7.700 kcal de déficit ≈ 1 kg.
function semanas(dias,desde,hasta){
  const r=[];
  for(let l=lunes(desde);l<=hasta;l=mas(l,7)){
    const w={l,n:0,ok:0,kcal:0,kcalOk:0,plan:0,kg:null,peso:null,baja:null},ps=[];
    for(let i=0;i<7;i++){
      const f=mas(l,i);if(f<desde||f>hasta)continue;
      const d=dias[f]||{},k=kcalDia(f,d);w.n++;w.kcal+=k.kcal;w.plan+=k.plan;
      if(k.ok){w.ok++;w.kcalOk+=k.kcal;if(k.gasto)w.kg=(w.kg||0)+(k.gasto-k.kcal)/7700}
      if(d.peso)ps.push(d.peso);
    }
    if(ps.length)w.peso=ps.reduce((a,b)=>a+b)/ps.length;
    const a=r.at(-1);if(a&&a.peso&&w.peso)w.baja=a.peso-w.peso;
    r.push(w);
  }
  return r.reverse();
}
const pct=(a,t)=>t?Math.round(100*a/t):null;
function ultimoKg(dias,id,antesDe){
  let m=null;for(const f in dias)if(f<antesDe&&(dias[f].kg||{})[id]!=null&&(!m||f>m.f))m={f,kg:dias[f].kg[id]};
  return m;
}
const serie=(dias,g)=>Object.keys(dias).sort().map(f=>[f,g(dias[f])]).filter(x=>x[1]!=null);
const ritmo=r=>{if(!r||!r.km||!r.min)return'';const s=Math.round(r.min*60/r.km);return`${Math.floor(s/60)}:${pad(s%60)}/km`};
return{get inicio(){return ini},get plan(){return P},usa,iso,de,mas,sem,lunes,entre,mezcla,dia,cuenta,extras,resumen,kcalDia,semanas,pct,ultimoKg,serie,ritmo};
})();
if(typeof module!=='undefined')module.exports=L;
