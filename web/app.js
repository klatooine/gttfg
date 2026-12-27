{
const $=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt()};`);
const lee=(k,d)=>{try{return JSON.parse(localStorage.getItem('gttfg-'+k))??d}catch{return d}};
const pon=(k,v)=>{try{localStorage.setItem('gttfg-'+k,JSON.stringify(v));return true}catch{return false}};
const num=n=>n.toLocaleString('es-ES',{maximumFractionDigits:1,useGrouping:'always'});
const parse=s=>{const n=parseFloat(String(s).replace(/\s/g,'').replace(',','.'));return Number.isFinite(n)&&n>=0&&n<1e5?n:null};
const fec=(f,o)=>L.de(f).toLocaleDateString('es-ES',o),larga=f=>fec(f,{weekday:'long',day:'numeric',month:'long'}),corta=f=>fec(f,{day:'numeric',month:'short'});
const hoyF=()=>L.iso(new Date());

// --- Datos: todo vive en este dispositivo. Los días en localStorage, que guarda al momento; el plan, con sus dibujos, en IndexedDB.
let dias=lee('dias',{}),cargados=[],hoy=hoyF(),ver=hoy,vista='comidas',rango=lee('rango','30'),abierta=null,recien='',comprado=lee('compra',{}),cesta=null,ayuda=false;
function cambia(f,parche){
  dias={...dias,[f]:L.mezcla(dias[f]||{},parche)};
  estado(pon('dias',dias)?'':FALLO);
}
const base=(modo,f)=>new Promise((si,no)=>{
  const a=indexedDB.open('gttfg',1);a.onupgradeneeded=()=>a.result.createObjectStore('cosas');a.onerror=()=>no(a.error);
  a.onsuccess=()=>{const t=a.result.transaction('cosas',modo),r=f(t.objectStore('cosas'));t.oncomplete=()=>{a.result.close();si(r.result)};t.onerror=t.onabort=()=>{a.result.close();no(t.error)}};
});
const leePlan=()=>base('readonly',c=>c.get('plan')),guardaPlan=(plan,cargados)=>base('readwrite',c=>c.put({plan,cargados},'plan'));
const usaPlan=x=>{L.usa(x&&x.plan||Plan.vacio());cargados=x&&x.cargados||[]};
const estado=t=>{$('estado').textContent=t;$('estado').hidden=!t};

// --- Piezas
const NOTA='text-[15px] text-suave';
const COL=['c-rosa','c-cian','c-violeta','c-naranja','c-azul','c-cian','c-noche'],COM=['c-sol','c-naranja','c-rosa','c-violeta','c-cian'];
const V='<svg viewBox="0 0 24 24" class="size-6 fill-none stroke-white stroke-[3.5] opacity-0 group-aria-checked:opacity-100" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5L19 7"/></svg>';
// El tick es un botón aparte: el resto de la tarjeta sirve para ver el detalle.
const tick=(id,on,t,dis)=>`<button class="group grid size-14 flex-none place-items-center" id="t-${id}" data-t="${id}" role="checkbox" aria-checked="${!!on}" aria-label="${esc(t)}"${dis?' disabled':''}><span class="grid size-9 place-items-center rounded-full border-[2.5px] border-(--c) group-aria-checked:bg-(--f) group-aria-checked:border-(--f) group-disabled:opacity-35 ${recien===id&&on?'animate-pop':''}">${V}</span></button>`;
const campo=(k,id,v,ph,u,lab,dis,w='w-20')=>`<span class="relative flex-none ${w}"><input id="${k}-${id}" data-c="${k}" data-id="${id}" class="h-11 w-full rounded-xl bg-sup pl-2 text-right font-semibold tabular-nums placeholder:font-normal placeholder:text-suave ${u==='min'?'pr-10':'pr-8'}" inputmode="decimal" maxlength="6" autocomplete="off" aria-label="${esc(lab)}" value="${v==null?'':esc(num(v))}" placeholder="${esc(ph)}"${dis?' disabled':''}><span class="pointer-events-none absolute top-3 right-2 text-sm text-suave">${u}</span></span>`;
const seg=(lab,k,ops,act,dis)=>`<div class="flex rounded-xl bg-sup p-1" role="group" aria-label="${lab}">${ops.map(([v,t])=>`<button id="${k}-${v}" data-${k}="${v}" aria-pressed="${v===act}"${dis?' disabled':''} class="h-10 flex-1 rounded-lg text-[15px] text-suave aria-pressed:bg-[#1b0b45] aria-pressed:font-semibold aria-pressed:text-white dark:aria-pressed:bg-[#d1106f]">${t}</button>`).join('')}</div>`;
const lista=x=>`<ul class="divide-y divide-linea">${x}</ul>`;
const barra=(a,t,k='degradado',h='h-3')=>`<i class="block overflow-hidden rounded-full bg-sup ${h}"><u class="block h-full rounded-full ${k}" style="width:${t?Math.min(100,100*a/t):0}%"></u></i>`;
const tarjeta=(t,c,b,nota='',cl='p-4')=>`<section class="carta ${c}"><h2 class="flex items-baseline justify-between gap-3 bg-(--f) px-4 py-2 font-cifra text-lg tracking-wide text-white uppercase"><span>${esc(t)}</span>${nota?`<small class="font-sans text-sm tracking-normal normal-case">${esc(nota)}</small>`:''}</h2><div class="${cl}">${b}</div></section>`;
const cielo=(arriba,t,abajo='',alto='cielo-bajo min-h-[calc(150px+env(safe-area-inset-top))]')=>`<header class="cielo -mx-4 mb-5 flex flex-col px-4 pt-[max(14px,env(safe-area-inset-top))] pb-3 sm:rounded-b-3xl ${alto}">${arriba}<h1 id="titulo" class="neon mt-1 mb-auto ${abajo?'pb-2':'pt-5'} ${t.length>13?'text-[40px]':'text-[56px]'}">${esc(t)}</h1>${abajo}</header>`;
const FL=(n,a,q)=>`<button id="s${n}" class="grid size-11 place-items-center" data-ir="${L.mas(ver,n)}" aria-label="${a}"><svg viewBox="0 0 24 24" class="size-6 fill-none stroke-current stroke-[2.5]" stroke-linecap="round" stroke-linejoin="round"><path d="${q}"/></svg></button>`;

// --- Día
function cabecera(p){
  const falta=L.entre(ver,L.inicio),rel=ver===hoy?'Hoy, ':ver===L.mas(hoy,-1)?'Ayer, ':ver===L.mas(hoy,1)?'Mañana, ':'',com=vista==='comidas',l=L.lunes(ver),t=rel+larga(ver);
  const dias7=Array.from({length:7},(_,i)=>{
    const f=L.mas(l,i),q=L.dia(f,dias[f]),c=L.cuenta(f,dias[f]),a=com?c.co:c.ej,b=com?c.coT:c.ejT,n=q.titulo||'',corto=com||q.antes||q.vacio||!b?'':n==='Carrera larga'?'Correr':n.length<8?n:n.split(' ')[0].slice(0,7),lleno=b&&a===b;
    return`<button id="s-${i}" data-ir="${f}"${f===ver?' aria-current="date"':''} aria-label="${esc(larga(f)+(b?`, ${a} de ${b}`:''))}" class="grid h-[70px] content-center justify-items-center gap-0.5 rounded-xl border-[1.5px] border-[#ff2e93]/70 bg-noche/85 text-white aria-[current]:border-white aria-[current]:bg-[#d1106f]"><span class="text-xs ${f===ver?'':'text-[#5fe6eb]'}">${['LUN','MAR','MIÉ','JUE','VIE','SÁB','DOM'][i]}</span><b class="font-cifra text-[22px] leading-none ${f===hoy?'underline decoration-[#ffc93d] decoration-[3px] underline-offset-4':''}">${+f.slice(8)}</b>${com?'':`<small class="mt-0.5 h-3 text-[11px] leading-3">${esc(corto)}</small>`}<i class="mt-1 block h-1.5 w-8 overflow-hidden rounded-full ${b?'bg-white/25':'invisible'}"><u class="block h-full rounded-full ${lleno?'bg-[#ffc93d]':'bg-[#2bdbe2]'}" style="width:${b?100*a/b:0}%"></u></i></button>`}).join('');
  return cielo(`<div class="flex min-h-11 items-center justify-between"><p class="font-semibold">${t[0].toUpperCase()+t.slice(1)}</p><div class="-mr-2 flex">${ver!==hoy?`<button id="volver" class="mr-1 h-9 self-center rounded-full bg-white px-4 font-semibold text-[#1b0b45]" data-ir="${hoy}">Hoy</button>`:''}${FL(-7,'Semana anterior','M15 5l-7 7 7 7')}${FL(7,'Semana siguiente','M9 5l7 7-7 7')}</div></div>`,
    p.antes?(falta===1?'Mañana empiezas':`Faltan ${falta} días`):p.vacio?'Al gym':com?'Comidas':p.titulo,`<div class="grid grid-cols-7 gap-1.5">${dias7}</div>`,'min-h-[calc(236px+env(safe-area-inset-top))]');
}
const min=h=>{const[a,b]=h.split(':');return a*60+ +b};
// La comida que toca: la primera sin marcar de esta hora en adelante o, si no queda, la primera sin marcar.
function toca(p,h){
  const q=p.comidas.filter(c=>!h[c.id]);if(ver!==hoy)return null;
  const d=new Date(),m=d.getHours()*60+d.getMinutes();
  return(q.find(c=>min(c.h)>=m-90)||q[0]||{}).id||null;
}
function verComidas(p,d,h,dis){
  const k=L.kcalDia(ver,d),c=L.cuenta(ver,d),t=toca(p,h),ab=abierta??t,listo=c.coT&&c.co===c.coT;
  let o=k.plan?`<div class="mb-5"><p class="mb-2 flex items-baseline justify-between"><span><b class="font-cifra text-[44px] leading-none" id="kcal">${num(k.kcal)}</b> <span class="text-suave">de ${num(k.plan)} kcal</span></span><span class="text-suave tabular-nums">${c.co} de ${c.coT}</span></p>${barra(k.kcal,k.plan)}${k.kcal>k.plan?`<p class="mt-1.5 ${NOTA}">Te has pasado ${num(k.kcal-k.plan)} kcal del plan.</p>`:''}</div>`:`<div class="mb-5"><p class="mb-2 text-suave">${c.co} de ${c.coT} comidas</p>${barra(c.co,c.coT)}</div>`;
  if(listo)o+=redondo('Todo comido','Día de comidas completo.');
  if(p.sinMenu)o+=`<p class="mb-3 ${NOTA}">Falta el menú de este día. Marca las comidas en las que sigas tus cantidades.</p>`;
  o+=`<ul class="grid gap-2.5">${p.comidas.map((c,i)=>{
    const on=h[c.id],es=c.id===ab,ya=c.id===t&&!on;
    return`<li class="carta ${COM[i%5]} ${on&&!es?'opacity-75':''}">${ya?`<p class="flex justify-between bg-(--f) px-4 py-1.5 font-cifra text-[17px] tracking-wide text-white uppercase"><span>Ahora toca</span><span>${esc(c.n)}, ${esc(c.h)}</span></p>`:''}
    <div class="flex items-center border-l-[6px] border-(--c)"><button id="a-${c.id}" data-abre="${c.id}" aria-expanded="${es}" class="flex min-h-16 min-w-0 flex-1 items-center gap-3 py-2.5 pl-3 text-left">${ya?'':`<span class="w-11 flex-none font-cifra text-xl text-(--c) tabular-nums">${esc(c.h)}</span>`}<span class="min-w-0"><b class="block leading-tight font-semibold ${ya?'text-xl':''}">${esc(c.plato||c.n)}</b><small class="block ${NOTA}">${[!ya&&c.plato&&c.n,c.kcal&&num(c.kcal)+' kcal'].filter(Boolean).map(esc).join(' · ')}</small></span></button>${tick(c.id,on,c.plato||c.n,dis)}</div>
    ${es&&c.cant.length?`<ul id="cant-${c.id}" class="mx-4 border-t border-linea py-2 ${ya?'':'animate-entra'}">${c.cant.map(x=>`<li class="flex gap-2.5 py-1.5"><i class="mt-2 size-2 flex-none rounded-full bg-(--c)"></i>${esc(x)}</li>`).join('')}<li class="pt-1 pb-1.5 text-sm text-suave">Carne, pescado, pasta, arroz y legumbre seca se pesan en crudo.</li></ul>`:''}</li>`}).join('')}
  ${p.sup.map(s=>`<li class="carta c-azul"><div class="flex items-center border-l-[6px] border-(--c)"><p class="flex-1 py-2.5 pl-3"><b class="block font-semibold">${esc(s.n)}</b><small class="block ${NOTA}">${esc(s.nota)}</small></p>${tick(s.id,h[s.id],s.n,dis)}</div></li>`).join('')}</ul>`;
  return o;
}
const redondo=(t,s)=>`<div class="cielo cielo-bajo mb-5 animate-entra rounded-2xl px-4 py-5"><p class="neon text-[34px]">${t}</p><p class="mt-1">${s}</p></div>`;
const foto=(id,n)=>{const g=((L.plan.tecnica[id]||{}).img||[])[0];return`<button class="relative size-[76px] flex-none rounded-xl ${g?'border border-linea bg-white p-1':'bg-sup'}" id="i-${id}" data-i="${esc(id)}" data-n="${esc(n)}" aria-label="Cómo se hace: ${esc(n)}">${g?`<img src="${esc(g.src)}" alt="" class="size-full object-contain">`:'<svg viewBox="0 0 24 24" class="mx-auto size-9 fill-none stroke-(--c) stroke-2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13.5 4.5a1 1 0 102 0 1 1 0 10-2 0M7 21l3-5 3 2v4M10 16l2-6-4 1-1 3M12 10l3 3h3"/></svg>'}<span class="absolute -right-1.5 -bottom-1.5 grid size-6 place-items-center rounded-full bg-(--f) font-serif text-sm text-white italic">i</span></button>`};
function filaEj(e,doc,dis){
  const h=doc.hecho||{},u=e.kg&&L.ultimoKg(dias,e.id,ver),kg=(doc.kg||{})[e.id],ser=/^\d+×/.test(e.s),b=kg??(u?u.kg:parse((e.c||'').match(/\d+([.,]\d+)?/)?.[0]??'')??0);
  const paso=(n,t,q)=>`<button id="p${n<0?'m':'s'}-${e.id}" data-paso="${e.id}" data-kg="${Math.max(0,b+n)}" aria-label="${t} en ${esc(e.n)}" class="grid size-11 place-items-center rounded-xl bg-sup"><svg viewBox="0 0 24 24" class="size-5 fill-none stroke-current stroke-[3]" stroke-linecap="round" aria-hidden="true"><path d="${q}"/></svg></button>`;
  return`<li class="px-3 py-3"><div class="flex items-center gap-3">${foto(e.id,e.n)}<div class="min-w-0 flex-1"><b class="block text-lg leading-tight font-semibold">${esc(e.n)}</b><span class="${ser?'font-cifra text-[26px] leading-tight text-(--c)':'block font-semibold text-(--c)'}">${esc(e.s)}</span>${e.tip||e.kg&&!u&&e.c?`<small class="block leading-snug ${NOTA}">${esc([e.kg&&!u&&e.c,e.tip].filter(Boolean).join(' · '))}</small>`:''}</div>${tick(e.id,h[e.id],e.n,dis)}</div>
  ${e.kg&&!dis?`<div class="mt-2.5 flex items-center gap-2">${b?paso(-2.5,'Bajar 2,5 kg','M5 12h14'):''}${campo('kg',e.id,kg,u?num(u.kg):'','kg','Peso en '+e.n,0,'w-24')}${b?paso(2.5,'Subir 2,5 kg','M12 5v14M5 12h14'):`<span class="${NOTA}">Apunta tu peso de trabajo</span>`}${u&&kg==null?`<button id="pi-${e.id}" data-paso="${e.id}" data-kg="${u.kg}" class="h-11 flex-1 rounded-xl px-2 text-[15px] font-semibold text-(--c) underline">Repetir ${num(u.kg)} kg</button>`:u&&kg!==u.kg?`<span class="flex-1 text-center font-semibold text-(--c)">${kg>u.kg?'+':'−'}${num(Math.abs(kg-u.kg))} kg</span>`:''}</div>`:''}
  ${e.run&&h.r&&!dis?`<div class="mt-2.5 flex items-center gap-2">${campo('km','r',(doc.run||{}).km,'','km','Kilómetros',0,'w-24')}${campo('min','r',(doc.run||{}).min,'','min','Minutos',0,'w-24')}<span id="ritmo" class="flex-1 text-center font-cifra text-xl text-(--c)">${L.ritmo(doc.run)}</span></div>`:''}</li>`;
}
function verEntreno(p,d,dis){
  const c=L.cuenta(ver,d),M={gym:'Gym',casa:'En casa',correr:'Solo correr'},col=COL[p.w];
  if(!p.ej.length)return`<div class="carta c-cian mb-2 p-5 text-center"><p class="font-cifra text-[28px] uppercase">Hoy no hay entreno</p><p class="text-suave">Aprovecha para recuperar.</p></div>`;
  // Las superseries van juntas en un mismo bloque.
  const g=[];for(const e of p.ej){const u=g.at(-1);if(e.ss&&u&&u.ss)u.ej.push(e);else g.push({ss:!!e.ss,ej:[e]})}
  return`<div class="mb-4"><p class="mb-2 flex items-baseline justify-between"><span><b class="font-cifra text-[44px] leading-none">${c.ej}</b> <span class="text-suave">de ${c.ejT} hechos</span></span>${p.tag?`<span class="font-cifra text-xl uppercase ${col} text-(--c)">${esc(p.tag)}</span>`:''}</p>${barra(c.ej,c.ejT)}</div>`
  +(c.ej===c.ejT?redondo('Entreno hecho','A comer y a descansar.'):'')
  +(p.modos.length>1?`<div class="mb-4">${seg('Dónde entrenas','m',p.modos.map(m=>[m,M[m]]),p.modo,dis)}</div>`:'')
  +(p.aviso?`<p class="mb-3 rounded-xl border-l-[6px] border-(--c) bg-sup p-3 c-sol">${esc(p.aviso)}</p>`:'')
  +`<div class="grid gap-2.5 ${col}">${p.antesDe?`<div class="carta c-sol flex items-center gap-3 p-3">${foto(p.antesDe.id,p.antesDe.n)}<p class="flex-1"><b class="block text-lg leading-tight font-semibold">${esc(p.antesDe.n)}</b><small class="block ${NOTA}">${esc(p.antesDe.nota)}</small></p></div>`:''}
  ${g.map(b=>`<div class="carta ${b.ej[0].run?'c-cian':''}">${b.ss&&b.ej.length>1?'<p class="bg-(--f) px-3 py-1 font-cifra text-base tracking-wide text-white uppercase">Superserie, seguidos</p>':''}<ul class="divide-y divide-linea">${b.ej.map(e=>filaEj(e,d,dis)).join('')}</ul></div>`).join('')}</div>`
  +(p.nota?`<p class="mt-3 ${NOTA}">${esc(p.nota)}</p>`:'')+(p.sinCarreras?`<p class="mt-2 ${NOTA}">No hay más carreras en el plan. Pide el bloque siguiente.</p>`:'');
}
function verHoy(){
  const d=dias[ver]||{},p=L.dia(ver,d),h=d.hecho||{},dis=ver>hoy,com=vista==='comidas',tipoX=com?'comida':'ejercicio',x=L.extras(d).filter(e=>e.tipo===tipoX);
  let o=cabecera(p)+(com?filaCompra():'');
  if(p.antes)o+=`<p class="mb-4">El plan empieza el ${larga(L.inicio)}. Hasta entonces puedes mirarlo o apuntar lo que quieras.</p><button id="b-primero" class="btn-pri mb-6 w-full" data-ir="${L.inicio}">Ver el primer día</button>`;
  else if(p.vacio)o+='<p class="mb-1 font-cifra text-[28px] uppercase">Go To The Fucking Gym</p><p class="mb-4">Carga tu plan para ver qué toca entrenar y comer cada día.</p><button id="b-plan" class="btn-pri mb-6 w-full" data-v="plan">Ir a Plan</button>';
  else o+=(dis?`<p class="mb-4 ${NOTA}">Este día aún no ha llegado. Podrás marcarlo cuando toque.</p>`:'')+(com?verComidas(p,d,h,dis):verEntreno(p,d,dis));
  if(!dis)o+=`<div class="mt-6 grid gap-4">${tarjeta('Fuera del plan','c-noche',`${x.length?lista(x.map(e=>`<li class="flex items-center gap-2"><p class="flex-1 py-2.5 wrap-anywhere">${esc(e.txt)} <small class="block ${NOTA}">${detalle(e)}</small></p><button class="min-h-11 px-1 text-[15px] text-suave underline" data-q="${esc(e.id)}" aria-label="Quitar ${esc(e.txt)}">Quitar</button></li>`).join('')):`<p class="${NOTA}">${com?'Si comes algo que no está en la lista, apúntalo.':'Si haces algo que no está en la lista, apúntalo.'}</p>`}<button id="b-x" class="btn mt-3 w-full" data-extra="${tipoX}">${com?'Añadir comida':'Añadir ejercicio'}</button>`)}
  ${com?tarjeta('Peso','c-violeta',`<div class="flex items-center justify-between gap-4"><p class="${NOTA}">Al levantarte, antes de desayunar.${(u=>u?` Último: ${num(u[1])} kg.`:'')(L.serie(dias,d=>d.peso).filter(x=>x[0]<ver).at(-1))}</p>${campo('peso','p',d.peso,'','kg','Tu peso',0,'w-28')}</div>`):''}
  ${com&&ver===hoy&&tocaCopia()?tarjeta('Copia de seguridad','c-naranja',`<p>${ultima()} Si pierdes el móvil, pierdes lo apuntado.</p><button id="b-copia" class="btn-pri mt-3 w-full" data-copia>Guardar una copia</button>`):''}</div>`;
  $('hoy').innerHTML=o;recien='';
}
const detalle=e=>e.tipo==='comida'?(e.kcal?`unas ${num(e.kcal)} kcal`:'sin calorías'):'ejercicio'+(e.min?`, ${num(e.min)} min`:'');

// --- Compra
const FALLO='No se ha podido guardar en el móvil. Libera espacio o guarda una copia en Plan.';
const faltan=([id,l])=>l.grupos.flatMap(g=>g.cosas).filter(x=>!(comprado[id]||{})[x]);
// Las que aún sirven, por fecha; a igual fecha, primero la que dura más.
const cestas=()=>Object.entries(L.plan.compra||{}).filter(x=>x[1].hasta>=hoy).sort(([,a],[,b])=>a.desde.localeCompare(b.desde)||b.hasta.localeCompare(a.hasta)).slice(0,5);
// Toca comprar la semana desde dos días antes o, si el plan no ha empezado, lo primero que haya.
const tocan=()=>{const c=cestas(),t=[c.length&&c[0][1].desde,L.mas(hoy,2)].sort().at(-1);return c.filter(x=>x[1].desde<=t)};
const CARRO='<svg viewBox="0 0 24 24" class="size-7 flex-none fill-none stroke-(--c) stroke-2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 4h2.5l2 11h10.5l2-8H6.2M9 19.5h.01M16.5 19.5h.01"/></svg>';
function filaCompra(){
  const c=tocan(),n=c.reduce((t,x)=>t+faltan(x).length,0);if(!c.length)return'';
  return`<button id="b-compra" data-v="compra" class="carta c-cian mb-5 flex min-h-14 w-full items-center gap-3 px-4 text-left">${CARRO}<b class="flex-1 font-semibold">Compra</b><span class="text-suave">${n?`${n===1?'falta':'faltan'} ${plural(n,'cosa','cosas')}`:'todo comprado'}</span><svg viewBox="0 0 24 24" class="size-5 flex-none fill-none stroke-(--c) stroke-[2.5]" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>`;
}
const ATAJO='Compra GTTFG',COLC=['c-cian','c-rosa','c-azul','c-violeta','c-naranja'];
const cestaActual=()=>{const c=cestas(),t=tocan();return c.find(x=>x[0]===cesta)||t.find(x=>faltan(x).length)||t.at(-1)};
function verCompra(){
  const c=cestas(),x=cestaActual(),volver='<button id="b-volver" data-v="comidas" class="-ml-2 flex min-h-11 items-center gap-1 self-start pr-3 font-semibold"><svg viewBox="0 0 24 24" class="size-6 fill-none stroke-current stroke-[2.5]" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>Comidas</button>';
  if(!x){$('compra').innerHTML=cielo(volver,'Compra')+'<p>No hay listas de la compra en el plan.</p>';return}
  const[id,l]=x,q=faltan(x),tot=l.grupos.reduce((t,g)=>t+g.cosas.length,0),ya=comprado[id]||{},m=lee('mandada',{})[id];
  $('compra').innerHTML=`${cielo(volver,'Compra')}${c.length>1?`<div class="mb-5">${seg('Lista','cesta',c.map(([k,v])=>[esc(k),esc(v.corto)]),esc(id))}</div>`:''}
  <div class="mb-5"><p class="mb-2 flex items-baseline justify-between gap-3"><b class="font-cifra text-[28px] leading-none uppercase">${esc(l.n)}</b><span class="flex-none text-suave tabular-nums">${tot-q.length} de ${tot}</span></p>${barra(tot-q.length,tot)}</div>
  ${q.length?`<div class="mb-4"><a id="b-atajo" href="${esc(`shortcuts://run-shortcut?name=${encodeURIComponent(ATAJO)}&input=text&text=${encodeURIComponent(q.join('\n'))}`)}" class="btn-pri grid place-items-center">Mandar a Recordatorios</a>
  ${m?`<p class="mt-2 ${NOTA}">Ya tocaste el botón el ${corta(m)}. Si la lista llegó a Recordatorios, ahora saldrá dos veces.</p>`:''}
  <details id="ayuda"${ayuda?' open':''}><summary class="min-h-11 cursor-pointer py-2.5 text-[15px] text-suave underline">Preparar el atajo o copiar la lista</summary><div class="carta p-4"><p class="font-semibold">Solo la primera vez</p><ol class="mt-2 grid list-decimal gap-2 pl-5 ${NOTA}"><li>Abre la app Atajos, toca + y llama al atajo <b class="text-tinta select-all">${ATAJO}</b>, tal cual.</li><li>Añade la acción Dividir texto. En el texto pon la variable Entrada del atajo y deja la separación por líneas nuevas.</li><li>Añade Repetir con cada. Coge sola el texto dividido.</li><li>Dentro de la repetición añade la acción que crea un recordatorio. En el texto pon Ítem de repetición y elige tu lista.</li></ol><p class="mt-4 ${NOTA}">Sin atajo: copia lo que falta y pégalo en un recordatorio nuevo. El iPhone suele separarlo por líneas.</p><button id="b-texto" class="btn mt-3 w-full" data-texto>Copiar la lista</button></div></details></div>`:redondo('Todo comprado','No falta nada de esta lista.')}
  <div class="grid gap-4">${l.grupos.map((g,i)=>tarjeta(g.n,COLC[i%5],lista(g.cosas.map((t,j)=>{
    const on=!!ya[t],k=t.lastIndexOf(', '),a=k<0?t:t.slice(0,k),b=k<0?'':t.slice(k+2);
    return`<li><button id="k-${i}-${j}" data-k="${esc(t)}" role="checkbox" aria-checked="${on}" class="group flex min-h-13 w-full items-center gap-3 py-2 text-left"><span class="grid size-8 flex-none place-items-center rounded-full border-[2.5px] border-(--c) group-aria-checked:border-(--f) group-aria-checked:bg-(--f) ${recien===t&&on?'animate-pop':''}">${V}</span><span class="flex-1 group-aria-checked:text-suave group-aria-checked:line-through">${esc(a)}</span><span class="max-w-[45%] text-right text-suave">${esc(b)}</span></button></li>`}).join('')),'','px-4 py-1')).join('')}</div>`;
  recien='';
}

// --- Progreso
const tabla=(th,f)=>`<table class="mt-1 w-full tabular-nums"><tr>${th.map((t,i)=>`<th class="py-1.5 ${NOTA} font-normal ${i?'text-right':'text-left'}">${t}</th>`).join('')}</tr>${f.map(r=>`<tr class="border-t border-linea">${r.map((c,i)=>`<td class="py-2.5 ${i?'pl-2 text-right':''}">${esc(c)}</td>`).join('')}</tr>`).join('')}</table>`;
// kg perdidos: «−0,5 kg» es haber bajado medio kilo.
const baja=(v,n=1)=>{if(v==null)return'–';const t=num(Math.abs(+v.toFixed(n)));return(t==='0'?'':v>0?'−':'+')+t+' kg'};
function porSemana(ayer){
  const w=L.semanas(dias,L.inicio,ayer);
  if(!w.some(x=>x.plan))return'';
  const est=w.filter(x=>x.kg!=null),tot=est.reduce((t,x)=>t+x.kg,0),g=L.dia(ayer).gasto,v=rango==='todo'?w:w.slice(0,rango==='7'?2:5),peq=t=>`<small class="block text-sm text-suave">${t}</small>`;
  return tarjeta('Por semana','c-violeta',`${est.length?`<p><b class="font-cifra text-[44px] leading-none text-(--c)">${baja(tot)}</b> <span class="text-suave">estimados desde el ${corta(L.inicio)}</span></p>`:''}
  <table class="mt-2 w-full text-[15px] tabular-nums"><thead><tr class="text-right text-sm text-suave"><th class="py-2 text-left font-normal">Semana</th><th class="font-normal">Kcal</th><th class="font-normal">Estimado</th><th class="font-normal">Báscula</th></tr></thead><tbody>${v.map(x=>`<tr class="border-t border-linea text-right align-top"><td class="py-2.5 text-left">${corta(x.l<L.inicio?L.inicio:x.l)}${peq(`${x.ok} de ${x.n} completos`)}</td><td class="py-2.5">${num(x.kcal)}${peq(x.ok?num(Math.round(x.kcalOk/x.ok))+' al día':'sin media')}</td><td class="py-2.5">${baja(x.kg)}</td><td class="py-2.5">${baja(x.baja)}</td></tr>`).join('')}</tbody></table>
  <details><summary class="min-h-11 cursor-pointer py-2.5 text-[15px] text-suave underline">Cómo se calcula</summary><div class="grid gap-2 ${NOTA}"><p>Kcal: las de las comidas marcadas más los extras.</p><p>Estimado: ${g?`gastas unas ${num(g)} kcal al día de media, con el entreno incluido. Cada 7.700 kcal que comes de menos son 1 kg.`:'falta tu gasto diario en el plan.'} Solo cuentan los días con al menos el 85 % de las kcal del plan apuntadas y sin extras a los que les falten las calorías, para que un día sin marcar no parezca un día sin comer.</p><p>Báscula: tu peso medio de la semana frente al de la anterior. Las dos primeras semanas suele moverse más por el agua.</p></div></details>`);
}
function verDatos(){
  const ayer=L.mas(hoy,-1),ini=rango==='todo'?L.inicio:[L.inicio,L.mas(ayer,1-rango)].sort()[1];
  let o=`${cielo('','Progreso')}${seg('Periodo','r',[['7','7 días'],['30','30 días'],['todo','Todo']],rango)}`;
  if(L.dia(hoy).vacio)o+='<p class="my-6">Carga un plan para empezar a contar.</p>';
  else if(ayer<L.inicio)o+=`<p class="my-6">Aún no hay días que contar. El plan empieza el ${larga(L.inicio)} y cada día entra aquí cuando termina.</p>`;
  else{
    const r=L.resumen(dias,ini,ayer),n=r.dias.length,pe=L.pct(r.ej,r.ejT),pc=L.pct(r.co,r.coT);
    const aro=(v,t,s,c)=>`<div class="text-center ${c}"><div class="relative mx-auto size-[104px]"><svg viewBox="0 0 100 100" class="size-full -rotate-90" aria-hidden="true"><circle cx="50" cy="50" r="42" class="fill-none stroke-sup" stroke-width="12"/><circle cx="50" cy="50" r="42" class="fill-none stroke-(--c)" stroke-width="12" stroke-linecap="round" pathLength="100" stroke-dasharray="${v||0} 200"${v?'':' opacity="0"'}/></svg><b class="absolute inset-0 grid place-items-center font-cifra text-[30px]">${v==null?'–':v+'%'}</b></div><p class="mt-1.5 font-semibold">${t}</p><small class="block text-sm text-suave">${s}</small></div>`;
    o+=`<p class="mt-4 mb-4 ${NOTA}">Del ${corta(ini)} al ${corta(ayer)}. Hoy entra mañana.</p><div class="grid grid-cols-3 gap-2">${aro(pe,'Entreno',`${r.ej} de ${r.ejT}`,'c-rosa')}${aro(pc,'Comidas',`${r.co} de ${r.coT}`,'c-cian')}<div class="text-center c-sol"><div class="mx-auto grid size-[104px] place-items-center rounded-full bg-sup"><b class="font-cifra text-[30px] text-(--c)">${num(Math.round(r.extraKcal/n))}</b></div><p class="mt-1.5 font-semibold">Kcal extra al día</p><small class="block text-sm text-suave">${r.extraSinKcal?`${r.extraSinKcal} sin calorías`:r.extraCom===1?'1 extra':`${r.extraCom} extras`}</small></div></div>
     ${r.vacios?`<p class="mt-4 ${NOTA}">${r.vacios===1?'Hay 1 día sin marcar nada, que cuenta':`Hay ${r.vacios} días sin marcar nada, que cuentan`} como no ${r.vacios===1?'hecho':'hechos'}.</p>`:''}`;
    const mini=(a,t,k)=>`<i class="block h-1.5 overflow-hidden rounded-full bg-linea ${t?'':'invisible'}"><u class="block h-full rounded-full ${k}" style="width:${t?100*a/t:0}%"></u></i>`;
    const fila=(t,a,b,c)=>`<div class="mb-3 last:mb-0 ${c}"><p class="mb-1 flex justify-between"><span>${esc(t)}</span><span class="tabular-nums"><b class="font-cifra text-lg">${L.pct(a,b)}%</b> <small class="${NOTA}">${a} de ${b}</small></span></p>${barra(a,b,'bg-(--c)','h-2.5')}</div>`;
    const cs={};for(const e of L.plan.entrenos)for(const k in e.dias)cs[e.dias[k].n]=COL[k-1];
    o+=`<div class="mt-6 grid gap-4">${porSemana(ayer)}${tarjeta('Día a día','c-noche',`<div class="grid grid-cols-7 gap-1">${[...'LMXJVSD'].map(x=>`<span class="text-center text-[13px] text-suave">${x}</span>`).join('')}${'<span></span>'.repeat(L.sem(ini))}${r.dias.map(d=>{
      const l=`${larga(d.f)}: ${d.ejT?`${d.ej} de ${d.ejT} ejercicios, `:''}${d.co} de ${d.coT} comidas${d.kcal?`, ${num(d.kcal)} kcal extra`:''}`;
      return`<button data-ir="${d.f}" title="${esc(l)}" aria-label="${esc(l)}" class="grid content-between gap-1 rounded-lg p-1.5 text-left font-cifra text-base leading-none ${d.vacio?'border border-dashed border-linea text-suave':'bg-sup'} h-14"><span class="flex justify-between">${+d.f.slice(8)}${L.extras(dias[d.f]).length?'<i class="size-2 self-center rounded-full bg-sol"></i>':''}</span><span class="grid gap-0.5">${mini(d.ej,d.ejT,'bg-rosa')}${mini(d.co,d.coT,'bg-cian')}</span></button>`}).join('')}</div>
      <p class="mt-3 flex flex-wrap gap-x-4 ${NOTA}">${[['bg-rosa','Entreno'],['bg-cian','Comidas'],['bg-sol','Hubo extras']].map(([k,t])=>`<span class="flex items-center gap-1.5"><i class="size-2.5 rounded-full ${k}"></i>${t}</span>`).join('')}</p>`)}
    ${tarjeta('Por sesión','c-rosa',Object.entries(r.sesiones).map(([k,s])=>fila(k,s.a,s.t,k==='Correr'?'c-cian':cs[k]||'c-rosa')).join(''))}${tarjeta('Por comida','c-cian',Object.values(r.comidas).map((c,i)=>fila(c.n,c.a,c.t,COM[i%5])).join(''))}</div>`;
  }
  const ini2=rango==='todo'?'0':L.mas(hoy,1-rango),xs=Object.keys(dias).filter(f=>f>=ini2&&f<=hoy).sort().reverse().flatMap(f=>L.extras(dias[f]).reverse().map(e=>({...e,f})));
  const ps=L.serie(dias,d=>d.peso).filter(x=>x[0]>=ini2);
  const cg=[...new Map(L.plan.entrenos.flatMap(e=>Object.values(e.dias)).flatMap(g=>g.ej).map(e=>[e.id,e])).values()].map(e=>[e,L.serie(dias,d=>(d.kg||{})[e.id])]).filter(x=>x[1].length);
  const rs=L.serie(dias,d=>d.run&&d.run.km&&d.run.min?d.run:null).reverse();
  const sec=(t,b)=>tarjeta(t,{Peso:'c-violeta','Fuera del plan':'c-noche',Cargas:'c-rosa',Carreras:'c-cian'}[t],b),vac=t=>`<p class="${NOTA}">${t}</p>`;
  o+='<div class="mt-4 grid gap-4">'
  +sec('Peso',ps.length>1?`<p id="gp-l" class="mt-1 ${NOTA}"></p><svg id="gp" class="mt-2 block h-48 w-full touch-pan-y" role="img" aria-label="Peso de ${num(ps[0][1])} a ${num(ps.at(-1)[1])} kg"></svg><details><summary class="min-h-11 cursor-pointer py-2.5 text-[15px] text-suave underline">Ver en tabla</summary>${tabla(['Día','Peso'],[...ps].reverse().map(x=>[corta(x[0]),num(x[1])+' kg']))}</details>`:ps.length?vac(`${num(ps[0][1])} kg el ${corta(ps[0][0])}. Con otro día sale la gráfica.`):vac('Apunta tu peso en Comidas y verás aquí la evolución.'))
  +sec('Fuera del plan',xs.length?lista(xs.slice(0,20).map(e=>`<li class="py-2.5 wrap-anywhere">${esc(e.txt)} <small class="${NOTA}">${corta(e.f)}, ${detalle(e)}</small></li>`).join(''))+(xs.length>20?vac(`Y ${xs.length-20} más.`):''):vac('Sin extras en este periodo.'))
  +sec('Cargas',cg.length?tabla(['Ejercicio','Primera','Última'],cg.map(([e,s])=>[e.n,num(s[0][1])+' kg',num(s.at(-1)[1])+' kg'])):vac('Apunta los kilos al lado de cada ejercicio y verás cuánto subes.'))
  +sec('Carreras',rs.length?tabla(['Día','Distancia','Ritmo'],rs.slice(0,12).map(([f,r])=>[corta(f),num(r.km)+' km',L.ritmo(r)])):vac('Marca una carrera como hecha y apunta kilómetros y minutos.'))+'</div>';
  $('datos').innerHTML=o;if(ps.length>1)grafica(ps);
}

// --- Plan
const plural=(n,a,b)=>`${n} ${n===1?a:b}`;
function verPlan(){
  const P=L.plan,ult=Object.keys(P.menu).sort().at(-1),car=Object.keys(P.carreras).sort().at(-1),com=Object.values(P.compra||{}).map(x=>x.hasta).sort().at(-1),e=P.entrenos.findLast(x=>x.desde<=(hoy>L.inicio?hoy:L.inicio));
  $('plan').innerHTML=`${cielo('','Plan')}<div class="grid gap-4">${tarjeta('Lo que tienes','c-rosa',`${lista([['Entreno',e?`desde el ${corta(e.desde)}`:'sin cargar'],['Carreras',car?`hasta el ${corta(car)}`:'sin cargar'],['Menú',ult?`hasta el ${corta(ult)}`:'sin cargar'],['Compra',com?`hasta el ${corta(com)}`:'sin cargar']].map(([a,b])=>`<li class="flex justify-between py-3 first:pt-0"><b class="font-semibold">${a}</b><span class="text-suave">${b}</span></li>`).join(''))}
  ${enSafari()?`<p class="mt-4 rounded-xl bg-sup p-3.5">Antes de cargar nada, toca Compartir y Añadir a pantalla de inicio, y sigue desde el icono. Safari y el icono guardan los datos por separado.</p>`:''}
  <label class="btn-pri mt-4 grid cursor-pointer place-items-center focus-within:outline-2"><span>Cargar un fichero</span><input id="fichero" type="file" accept=".json,application/json" class="sr-only"></label>
  <p class="mt-3 ${NOTA}">Elige un plan nuevo o una copia guardada. Verás qué cambia antes de aceptarlo. Un plan nuevo no toca los días pasados ni lo que ya has marcado.</p>`)}
  ${tarjeta('Copia de seguridad','c-cian',`<p class="${NOTA}">Todo está solo en este móvil. ${ultima()}</p><button id="b-copia" class="btn mt-3 w-full" data-copia>Guardar una copia</button>
  <p class="mt-3 ${NOTA}">Guárdala en iCloud Drive o mándatela. Con ella recuperas todo en otro móvil.</p>`)}
  ${tarjeta('Planes cargados','c-violeta',!cargados.length?`<p class="mt-1 ${NOTA}">Aún no hay ningún plan.</p>`:lista(cargados.map(c=>`<li class="flex justify-between py-3"><span>${esc(c.nombre)}</span><span class="text-suave">${corta(c.cuando)}</span></li>`).join('')))}
  <div><p class="${NOTA}">${listo?'Lista para usar sin conexión.':'Guardando la app para usarla sin conexión.'}</p>${(P.creditos||[]).map(c=>`<p class="mt-3 text-sm text-suave">${esc(c)}</p>`).join('')}<a class="mt-1 inline-block py-2.5 text-sm text-suave underline" href="licencias.txt">Licencias de las letras</a></div></div>`;
}
// Safari borra lo guardado de una web que no se usa; la app con icono, no.
const enSafari=()=>/iPhone|iPad/.test(navigator.userAgent)&&!navigator.standalone;
let listo=false;
const conDatos=()=>Object.keys(dias).length;
const tocaCopia=()=>{const u=lee('copia',null)||Object.keys(dias).sort()[0];return conDatos()>=7&&L.entre(u,hoy)>=30};
const ultima=()=>{const u=lee('copia',null),n=u&&L.entre(u,hoy);return!u?'Aún no has guardado ninguna copia.':n<=0?'Última copia: hoy.':`Última copia: hace ${plural(n,'día','días')}.`};
async function guardaCopia(){
  const nombre=`gttfg-copia-${hoy}.json`,f=new File([Plan.copia(hoy,dias,cargados.length?L.plan:null,cargados,comprado)],nombre,{type:'application/json'});
  try{
    if(matchMedia('(pointer:coarse)').matches&&navigator.canShare&&navigator.canShare({files:[f]}))await navigator.share({files:[f]});
    else{const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=nombre;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)}
    pon('copia',hoy);avisa('Copia guardada');pinta();
  }catch(e){if(e.name!=='AbortError')avisa('No se ha podido guardar la copia')}
}
let acepta=null;
function dialogo(t,c,ok){$('carga-t').textContent=t;$('carga-c').innerHTML=c;$('carga-ok').hidden=!ok;$('carga-ok').textContent=ok||'';if(!$('carga').open)$('carga').showModal()}
async function prueba(f){
  try{
    const x=Plan.abre(await f.text());
    if(x.copia){
      const c=x.copia,n=Object.keys(c.dias).length,a=conDatos();
      acepta=async()=>{await guardaPlan(c.plan||Plan.vacio(),c.cargados);if(!pon('dias',c.dias))throw 0;dias=c.dias;comprado=c.compra||{};pon('compra',comprado);pon('copia',c.fecha);usaPlan(c);avisa('Copia restaurada')};
      return dialogo(`Copia del ${corta(c.fecha)}`,`<p>Trae ${plural(n,'día apuntado','días apuntados')}${c.plan?' y el plan':''}.</p>${a||cargados.length?`<p class="mt-2">Sustituye todo lo que hay ahora en el móvil${a?`: ${plural(a,'día apuntado','días apuntados')} y el plan`:''}.</p>`:''}`,'Restaurar');
    }
    const r=Plan.aplica(L.plan,x.plan,hoy),lis=[{nombre:r.nombre,cuando:hoy},...cargados].slice(0,12);
    acepta=async()=>{await guardaPlan(r.plan,lis);usaPlan({plan:r.plan,cargados:lis});avisa('Plan cargado')};
    dialogo(r.nombre,(r.cambios.length?`<ul class="list-disc pl-5">${r.cambios.map(c=>`<li class="py-1">${esc(c)}</li>`).join('')}</ul>`:'<p>El fichero no cambia nada.</p>')+(r.pasados?`<p class="mt-2 ${NOTA}">${plural(r.pasados,'día del fichero ya ha pasado y se queda','días del fichero ya han pasado y se quedan')} como estaba${r.pasados===1?'':'n'}.</p>`:''),r.cambios.length&&'Cargar');
  }catch(e){dialogo('No se puede cargar',`<p class="wrap-anywhere">${esc(e.message)}</p>`)}
}
$('carga-ok').addEventListener('click',async()=>{
  $('carga-ok').disabled=true;
  try{await acepta();$('carga').close();pinta()}
  catch{dialogo('No se ha guardado','<p>El móvil no ha dejado guardarlo. Libera espacio y prueba otra vez.</p>','Reintentar')}
  $('carga-ok').disabled=false;
});
function grafica(ps){
  const s=$('gp'),W=s.clientWidth||340,H=190,a=ps[0][0],T=Math.max(1,L.entre(a,ps.at(-1)[0])),v=ps.map(p=>p[1]),lo=Math.floor(Math.min(...v)-.5),hi=Math.ceil(Math.max(...v)+.5);
  const X=f=>40+(W-54)*L.entre(a,f)/T,Y=k=>12+(H-42)*(hi-k)/(hi-lo);
  s.setAttribute('viewBox',`0 0 ${W} ${H}`);
  s.innerHTML=[lo,(lo+hi)/2,hi].map(k=>`<path d="M40 ${Y(k)}H${W}" stroke="var(--color-linea)"/><text fill="var(--color-suave)" font-size="14" x="0" y="${Y(k)+5}">${num(k)}</text>`).join('')
   +`<polyline fill="none" stroke="var(--color-violeta)" stroke-width="3" stroke-linejoin="round" points="${ps.map(p=>X(p[0])+','+Y(p[1])).join(' ')}"/><g id="gp-m"></g><text fill="var(--color-suave)" font-size="14" x="40" y="${H-4}">${corta(a)}</text><text fill="var(--color-suave)" font-size="14" x="${W}" y="${H-4}" text-anchor="end">${corta(ps.at(-1)[0])}</text>`;
  const m=i=>{const p=ps[i];$('gp-m').innerHTML=`<path d="M${X(p[0])} 12V${H-30}" stroke="var(--color-suave)" stroke-dasharray="3 3"/><circle cx="${X(p[0])}" cy="${Y(p[1])}" r="6" fill="var(--color-rosa)" stroke="var(--color-fondo)" stroke-width="2"/>`;$('gp-l').textContent=`${corta(p[0])}: ${num(p[1])} kg`};
  m(ps.length-1);
  const mv=e=>{const x=e.clientX-s.getBoundingClientRect().left;let b=0;ps.forEach((p,i)=>{if(Math.abs(X(p[0])-x)<Math.abs(X(ps[b][0])-x))b=i});m(b)};
  s.onpointermove=mv;s.onpointerdown=mv;
}

function pinta(){
  const a=document.activeElement;
  if(a&&a.matches('main input')){a.addEventListener('blur',()=>setTimeout(pinta,350),{once:true});return}
  const id=a&&a.id;
  const dia=vista==='comidas'||vista==='entreno';$('hoy').hidden=!dia;$('compra').hidden=vista!=='compra';$('datos').hidden=vista!=='datos';$('plan').hidden=vista!=='plan';
  for(const v of['comidas','entreno','datos','plan']){vista===v||v==='comidas'&&vista==='compra'?$('n-'+v).setAttribute('aria-current','page'):$('n-'+v).removeAttribute('aria-current')}
  (dia?verHoy:vista==='compra'?verCompra:vista==='datos'?verDatos:verPlan)();
  if(id&&$(id)&&document.activeElement!==$(id))$(id).focus({preventScroll:true});
}
const ir=f=>{ver=f;abierta=null;if(vista==='datos'||vista==='plan')vista='comidas';pinta()};

// --- Extras
let deshacer=null,tAviso;
function avisa(t,des){$('aviso').firstElementChild.textContent=t;$('aviso').lastElementChild.hidden=!des;$('aviso').firstElementChild.className=des?'':'py-2.5';$('aviso').hidden=false;clearTimeout(tAviso);tAviso=setTimeout(()=>$('aviso').hidden=true,6000)}
const tipo=()=>$('x-ej').checked?'ejercicio':'comida';
function forma(){
  const c=tipo()==='comida';$('x-kc').hidden=!c;$('x-mn').hidden=c;
  const v=new Map();for(const f of Object.keys(dias).sort().reverse())for(const e of L.extras(dias[f]))if(e.tipo===tipo()&&!v.has(e.txt))v.set(e.txt,e);
  $('x-prev').innerHTML=[...v.values()].slice(0,4).map(e=>`<button type="button" data-p="${esc(JSON.stringify([e.txt,e.kcal||'',e.min||'']))}" class="min-h-10 rounded-full bg-sup px-3.5 text-[15px]">${esc(e.txt)}</button>`).join('');
}
const borr=()=>pon('borrador',[tipo(),$('x-txt').value,$('x-kcal').value,$('x-min').value]);
function abreExtra(t){
  if(ver>hoy||(vista!=='comidas'&&vista!=='entreno')){ver=hoy;pinta()}
  const b=lee('borrador',null);
  $('xf').reset();$(t==='ejercicio'?'x-ej':'x-com').checked=true;$('x-err').textContent='';
  if(b&&b[1]){$('x-txt').value=b[1];$('x-kcal').value=b[2];$('x-min').value=b[3]}
  $('extra-t').textContent=ver===hoy?'Añadir algo fuera del plan':`Añadir al ${fec(ver,{weekday:'long',day:'numeric'})}`;
  forma();$('extra').showModal();$('x-txt').focus();
}
$('xf').addEventListener('input',()=>{forma();borr()});
$('xf').addEventListener('submit',e=>{
  e.preventDefault();const txt=$('x-txt').value.trim(),c=tipo()==='comida',crudo=$(c?'x-kcal':'x-min').value.trim(),n=crudo?parse(c?crudo.replace(/\.(?=\d{3}$)/,''):crudo):null;
  if(!txt){$('x-err').textContent='Escribe qué ha sido.';return}
  if(crudo&&n==null){$('x-err').textContent='Pon solo un número.';return}
  const x={tipo:tipo(),txt,ts:Date.now()};if(n)x[c?'kcal':'min']=Math.round(n);
  cambia(ver,{extras:{['x'+Date.now().toString(36)+Math.random().toString(36).slice(2,6)]:x}});
  const t=tipo();pon('borrador',null);$('extra').close();if(vista==='comidas'||vista==='entreno')vista=t==='comida'?'comidas':'entreno';else avisa('Apuntado');pinta();
});

document.addEventListener('click',e=>{
  if(e.target.closest('#b-atajo')){pon('mandada',{...lee('mandada',{}),[cestaActual()[0]]:hoy});setTimeout(pinta,500);return}
  const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.t){const h=(dias[ver]||{}).hecho||{};cambia(ver,{hecho:{[d.t]:h[d.t]?null:true}});recien=d.t;abierta=null;pinta()}
  else if(d.abre){const t=b.getAttribute('aria-expanded')==='true';abierta=t?'':d.abre;pinta()}
  else if(d.paso){cambia(ver,{kg:{[d.paso]:+d.kg}});pinta()}
  else if(d.m){cambia(ver,{modo:d.m==='gym'?null:d.m});pinta()}
  else if(d.ir)ir(d.ir),d.ir&&b.closest('#datos')&&scrollTo(0,0);
  else if(d.v){const D=['comidas','entreno'];if(d.v===vista||!D.includes(vista))ver=hoy;vista=d.v;abierta=null;cesta=null;pinta();scrollTo(0,0)}
  else if(d.k){
    const[id]=cestaActual(),n={...comprado[id]};if(n[d.k])delete n[d.k];else n[d.k]=true;
    cesta=id;comprado={...comprado,[id]:n};recien=d.k;estado(pon('compra',comprado)?'':FALLO);pinta();
  }
  else if(d.cesta){cesta=d.cesta;pinta()}
  else if('texto'in d)navigator.clipboard.writeText(faltan(cestaActual()).join('\n')).then(()=>avisa('Lista copiada'),()=>avisa('No se ha podido copiar'));
  else if(d.r){rango=d.r;pon('rango',rango);pinta()}
  else if('extra'in d)abreExtra(d.extra||(vista==='entreno'?'ejercicio':'comida'));
  else if(d.kcal){$('x-kcal').value=d.kcal;borr()}
  else if(d.p){const[t,k,m]=JSON.parse(d.p);$('x-txt').value=t;$('x-kcal').value=k;$('x-min').value=m;borr()}
  else if(d.q){
    const x=dias[ver].extras[d.q],f=ver;cambia(f,{extras:{[d.q]:null}});pinta();
    deshacer=()=>{cambia(f,{extras:{[d.q]:x}});pinta()};
    avisa('Quitado',true);
  }
  else if(b.parentNode===$('aviso')){deshacer&&deshacer();deshacer=null;$('aviso').hidden=true}
  else if(d.i){
    const t=L.plan.tecnica[d.i];$('info-t').textContent=d.n;
    $('info-c').innerHTML=t?`<p class="mt-1 font-semibold text-rosa">${esc(t.musculos)}</p>${(t.img||[]).length?`<div class="mt-3 grid ${t.img.length>1?'grid-cols-2':''} gap-2 rounded-2xl border border-linea bg-white p-3 text-neutral-800">${t.img.map((g,i)=>`<figure class="grid content-end ${t.img.length===3&&i===2?'col-span-2 mx-auto w-1/2':''}"><img src="${esc(g.src)}" alt="${esc(d.n+', '+(g.txt||'posición '+(i+1)))}" class="mx-auto max-h-56 w-full object-contain"><figcaption class="mt-1 text-center text-sm">${esc(g.txt||(t.img.length===2?['Inicio','Final'][i]:''))}</figcaption></figure>`).join('')}</div>`:''}${t.nota?`<p class="mt-2 ${NOTA}">${esc(t.nota)}</p>`:''}<ol class="my-4 grid list-decimal gap-2.5 pl-6">${t.pasos.map(x=>`<li>${esc(x)}</li>`).join('')}</ol>${t.ojo?`<p class="rounded-xl border-l-[6px] border-(--c) bg-sup p-3.5 c-sol">${esc(t.ojo)}</p>`:''}`:'<p class="mt-2 text-suave">Aún no hay explicación para este ejercicio.</p>';
    $('info').showModal();$('info').scrollTop=0;
  }
  else if('copia'in d)guardaCopia();
  else if('cierra'in d)b.closest('dialog').close();
});
for(const i of['info','extra','carga'])$(i).addEventListener('click',e=>{if(e.target===$(i))$(i).close()});
document.addEventListener('change',e=>{
  const i=e.target,k=i.dataset.c;if(i.id==='fichero'){if(i.files[0])prueba(i.files[0]);i.value='';return}if(!k)return;
  const v=i.value.trim()?parse(i.value):null;
  if(i.value.trim()&&v==null){i.setAttribute('aria-invalid','true');i.value='';return}
  // No se repinta aquí: el toque que quita el foco puede ser ya sobre otro botón.
  cambia(ver,k==='kg'?{kg:{[i.dataset.id]:v}}:k==='peso'?{peso:v}:{run:{[k]:v}});
  if($('ritmo'))$('ritmo').textContent=L.ritmo((dias[ver]||{}).run);
});
// Al volver a la app puede ser otro día.
const vuelve=()=>{const n=hoyF();if(document.hidden||n===hoy)return;if(ver===hoy)ver=n;hoy=n;abierta=null;pinta()};
document.addEventListener('toggle',e=>{if(e.target.id==='ayuda')ayuda=e.target.open},true);
document.addEventListener('visibilitychange',vuelve);setInterval(vuelve,30000);
// Dos ventanas abiertas a la vez comparten lo guardado.
addEventListener('storage',e=>{if(e.key==='gttfg-dias'){dias=lee('dias',{});pinta()}else if(e.key==='gttfg-compra'){comprado=lee('compra',{});pinta()}});
let anchoG=innerWidth;addEventListener('resize',()=>{if(vista==='datos'&&innerWidth!==anchoG){anchoG=innerWidth;pinta()}});
leePlan().then(usaPlan,()=>estado('No se ha podido leer el plan guardado. Cierra la app y vuelve a abrirla.')).then(pinta);
if('serviceWorker'in navigator){
  navigator.serviceWorker.register('sw.js').catch(()=>{}); // Si la web ya no está publicada, sigue la versión instalada.
  navigator.serviceWorker.ready.then(()=>{listo=true;if(vista==='plan')pinta()});
}
if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});
}
