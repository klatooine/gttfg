{
const $=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt()};`);
const lee=(k,d)=>{try{return JSON.parse(localStorage.getItem('gttfg-'+k))??d}catch{return d}};
const pon=(k,v)=>{try{localStorage.setItem('gttfg-'+k,JSON.stringify(v));return true}catch{return false}};
const num=n=>n.toLocaleString('es-ES',{maximumFractionDigits:1,useGrouping:'always'});
const parse=s=>{const n=parseFloat(String(s).replace(/\s/g,'').replace(',','.'));return Number.isFinite(n)&&n>=0&&n<1e5?n:null};
const fec=(f,o)=>L.de(f).toLocaleDateString('es-ES',o),larga=f=>fec(f,{weekday:'long',day:'numeric',month:'long'}),corta=f=>fec(f,{day:'numeric',month:'short'});
const hoyF=()=>L.iso(new Date());

// --- Datos: todo vive en este dispositivo. Los días en localStorage, que guarda al momento; el plan, con sus dibujos, en IndexedDB.
let dias=lee('dias',{}),cargados=[],hoy=hoyF(),ver=hoy,vista='comidas',rango=lee('rango','30');
function cambia(f,parche){
  dias={...dias,[f]:L.mezcla(dias[f]||{},parche)};
  estado(pon('dias',dias)?'':'No se ha podido guardar en el móvil. Libera espacio o guarda una copia en Plan.');
}
const base=(modo,f)=>new Promise((si,no)=>{
  const a=indexedDB.open('gttfg',1);a.onupgradeneeded=()=>a.result.createObjectStore('cosas');a.onerror=()=>no(a.error);
  a.onsuccess=()=>{const t=a.result.transaction('cosas',modo),r=f(t.objectStore('cosas'));t.oncomplete=()=>{a.result.close();si(r.result)};t.onerror=t.onabort=()=>{a.result.close();no(t.error)}};
});
const leePlan=()=>base('readonly',c=>c.get('plan')),guardaPlan=(plan,cargados)=>base('readwrite',c=>c.put({plan,cargados},'plan'));
const usaPlan=x=>{L.usa(x&&x.plan||Plan.vacio());cargados=x&&x.cargados||[]};
const estado=t=>{$('estado').textContent=t;$('estado').hidden=!t};

// --- Piezas
const H1='text-[34px] leading-tight font-semibold tracking-tight',H2='text-xl font-semibold',NOTA='text-[15px] text-suave';
const V='<svg viewBox="0 0 24 24" class="size-5 fill-none stroke-fondo stroke-[3.5] opacity-0 group-aria-checked:opacity-100" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5L19 7"/></svg>';
const K={e:'group-aria-checked:border-ent group-aria-checked:bg-ent',m:'group-aria-checked:border-com group-aria-checked:bg-com'};
const tick=(id,on,t,s,k,dis)=>`<button class="group flex min-h-16 flex-1 items-center gap-3.5 py-2.5 text-left" id="t-${id}" data-t="${id}" role="checkbox" aria-checked="${!!on}"${dis?' disabled':''}><span class="grid size-7 flex-none place-items-center rounded-full border-2 border-suave/60 group-disabled:border-linea ${K[k]}">${V}</span><span><b class="block font-semibold">${esc(t)}</b>${s?`<small class="block ${NOTA}">${esc(s)}</small>`:''}</span></button>`;
const campo=(k,id,v,ph,u,lab,dis,w='w-20')=>`<span class="relative flex-none ${w}"><input id="${k}-${id}" data-c="${k}" data-id="${id}" class="h-11 w-full rounded-xl bg-sup pl-2 text-right tabular-nums placeholder:text-suave/70 ${u==='min'?'pr-10':'pr-8'}" inputmode="decimal" maxlength="6" autocomplete="off" aria-label="${esc(lab)}" value="${v==null?'':esc(num(v))}" placeholder="${esc(ph)}"${dis?' disabled':''}><span class="pointer-events-none absolute top-3 right-2 text-sm text-suave">${u}</span></span>`;
const info=(id,n)=>`<button class="-mr-2 grid size-11 flex-none place-items-center" data-i="${esc(id)}" data-n="${esc(n)}" aria-label="Más sobre ${esc(n)}"><span class="grid size-6 place-items-center rounded-full border-[1.5px] border-suave font-serif text-sm text-suave italic">i</span></button>`;
const seg=(lab,k,ops,act,dis)=>`<div class="flex rounded-xl bg-sup p-1" role="group" aria-label="${lab}">${ops.map(([v,t])=>`<button id="${k}-${v}" data-${k}="${v}" aria-pressed="${v===act}"${dis?' disabled':''} class="h-10 flex-1 rounded-lg text-[15px] text-suave aria-pressed:bg-fondo aria-pressed:font-semibold aria-pressed:text-tinta">${t}</button>`).join('')}</div>`;
const lista=x=>`<ul class="divide-y divide-linea">${x}</ul>`;
const barrita=(a,t,k,h='h-1')=>`<i class="block overflow-hidden rounded-full bg-linea ${h} ${t?'':'invisible'}"><u class="block h-full rounded-full ${k}" style="width:${t?100*a/t:0}%"></u></i>`;

// --- Hoy
function filaEj(e,doc,dis){
  const h=doc.hecho||{},u=e.kg&&L.ultimoKg(dias,e.id,ver),kg=(doc.kg||{})[e.id];
  const s=[e.s,e.ss&&'superserie',e.kg&&!u&&e.c,e.tip].filter(Boolean).join(' · ');
  return`<li><div class="flex items-center gap-1.5">${tick(e.id,h[e.id],e.n,s,'e',dis)}${e.kg&&!dis?campo('kg',e.id,kg,u?num(u.kg):'','kg','Peso en '+e.n):''}${info(e.id,e.n)}</div>`
  +(e.run&&h.r&&!dis?`<div class="flex items-center gap-2 pb-3 pl-[42px]">${campo('km','r',(doc.run||{}).km,'','km','Kilómetros',0,'w-24')}${campo('min','r',(doc.run||{}).min,'','min','Minutos',0,'w-24')}<span id="ritmo" class="${NOTA}">${L.ritmo(doc.run)}</span></div>`:'')+'</li>';
}
function cabecera(d,p){
  const c=L.cuenta(ver,d),falta=L.entre(ver,L.inicio),rel=ver===hoy?'Hoy, ':ver===L.mas(hoy,-1)?'Ayer, ':ver===L.mas(hoy,1)?'Mañana, ':'';
  const l=L.lunes(ver),t=rel+larga(ver);
  return`<div class="flex items-center justify-between"><p class="text-suave">${t[0].toUpperCase()+t.slice(1)}</p><div class="-mr-2 flex">${ver!==hoy?`<button id="volver" class="min-h-11 px-3 font-semibold underline" data-ir="${hoy}">Hoy</button>`:''}${[[-7,'Semana anterior','M15 5l-7 7 7 7'],[7,'Semana siguiente','M9 5l7 7-7 7']].map(([n,a,q])=>`<button id="s${n}" class="grid size-11 place-items-center" data-ir="${L.mas(ver,n)}" aria-label="${a}"><svg viewBox="0 0 24 24" class="size-5 fill-none stroke-current stroke-2" stroke-linecap="round" stroke-linejoin="round"><path d="${q}"/></svg></button>`).join('')}</div></div>
  <h1 id="titulo" class="${H1}">${esc(p.antes?(falta===1?'Mañana empiezas':`Faltan ${falta} días`):p.vacio?p.titulo:vista==='comidas'?'Comidas':p.titulo)}</h1>
  <div class="my-5 grid grid-cols-7 gap-1">${Array.from({length:7},(_,i)=>{const f=L.mas(l,i),c=L.cuenta(f,dias[f]);
    return`<button id="s-${i}" data-ir="${f}"${f===ver?' aria-current="date"':''} aria-label="${esc(larga(f))}" class="grid gap-1 rounded-xl px-2 pt-2 pb-2.5 text-center aria-[current]:bg-sup"><span class="text-[13px] text-suave">${'LMXJVSD'[i]}</span><b class="text-lg leading-none font-semibold ${f===hoy?'underline decoration-2 underline-offset-4':''}">${+f.slice(8)}</b><span class="mt-1 grid gap-0.5">${vista==='comidas'?barrita(c.co,c.coT,'bg-com'):barrita(c.ej,c.ejT,'bg-ent')}</span></button>`}).join('')}</div>`;
}
const titular=(t,a,b)=>`<div class="mb-1 flex items-baseline justify-between"><h2 class="${H2}">${esc(t)}</h2>${b?`<span class="${NOTA} tabular-nums">${a} de ${b}</span>`:''}</div>`;
function verHoy(){
  const d=dias[ver]||{},p=L.dia(ver,d),h=d.hecho||{},dis=ver>hoy,c=L.cuenta(ver,d),com=vista==='comidas',tipoX=com?'comida':'ejercicio',x=L.extras(d).filter(e=>e.tipo===tipoX);
  let o=cabecera(d,p);
  if(p.antes)o+=`<p class="mb-4">El plan empieza el ${larga(L.inicio)}. Hasta entonces puedes mirarlo o apuntar lo que quieras.</p><button id="b-primero" class="btn-pri mb-8 w-full" data-ir="${L.inicio}">Ver el primer día</button>`;
  else if(p.vacio)o+='<p class="mb-4 text-suave">Go To The Fucking Gym</p><p class="mb-4">Carga tu plan para ver qué toca entrenar y comer cada día.</p><button id="b-plan" class="btn-pri mb-8 w-full" data-v="plan">Ir a Plan</button>';
  else{
    const M={gym:'Gym',casa:'En casa',correr:'Solo correr'};
    if(dis)o+=`<p class="mb-4 ${NOTA}">Este día aún no ha llegado. Podrás marcarlo cuando toque.</p>`;
    o+='<section>'+(com?titular('Lo que toca',c.co,c.coT)+(p.sinMenu?`<p class="${NOTA}">Falta el menú de este día. Marca las comidas en las que sigas tus cantidades.</p>`:'')
    +lista(p.comidas.map((c,i)=>`<li class="flex items-center gap-1.5">${tick(c.id,h[c.id],c.plato||c.n,(c.plato?c.n+', ':'')+c.h,'m',dis)}${c.cant.length?`<button class="min-h-11 flex-none px-1 text-[15px] text-suave underline" id="cant-${i}" data-cant="${i}" aria-label="Cantidades de ${esc(c.plato)}">Cantidad</button>`:''}</li>`).join('')
    +p.sup.map(s=>`<li class="flex">${tick(s.id,h[s.id],s.n,s.nota,'m',dis)}</li>`).join(''))
    :(p.ej.length?titular(p.tag||'Lo que toca',c.ej,c.ejT):'')
    +(p.modos.length>1?`<div class="my-2">${seg('Dónde entrenas','m',p.modos.map(m=>[m,M[m]]),p.modo,dis)}</div>`:'')
    +(p.aviso?`<p class="mt-3 ${NOTA}">${esc(p.aviso)}</p>`:'')
    +(p.ej.length?lista((p.antesDe?`<li class="flex items-center gap-1.5 py-2.5"><p class="flex-1"><b class="block font-semibold">${esc(p.antesDe.n)}</b><small class="block ${NOTA}">${esc(p.antesDe.nota)}</small></p>${info(p.antesDe.id,p.antesDe.n)}</li>`:'')+p.ej.map(e=>filaEj(e,d,dis)).join('')):'<p>Hoy no hay entreno. Aprovecha para recuperar.</p>')
    +(p.nota?`<p class="mt-2 ${NOTA}">${esc(p.nota)}</p>`:'')
    +(p.sinCarreras?`<p class="mt-2 ${NOTA}">No hay más carreras en el plan. Pide el bloque siguiente.</p>`:''))+'</section>';
  }
  if(!dis)o+=`<section class="mt-9">${titular('Fuera del plan')}${x.length?lista(x.map(e=>`<li class="flex items-center gap-2"><p class="flex-1 py-3 wrap-anywhere">${esc(e.txt)} <small class="${NOTA}">${detalle(e)}</small></p><button class="min-h-11 text-[15px] text-suave underline" data-q="${esc(e.id)}" aria-label="Quitar ${esc(e.txt)}">Quitar</button></li>`).join('')):`<p class="${NOTA}">${com?'Si comes algo que no está en la lista, apúntalo.':'Si haces algo que no está en la lista, apúntalo.'}</p>`}<button id="b-x" class="btn mt-3 w-full" data-extra="${tipoX}">${com?'Añadir comida':'Añadir ejercicio'}</button></section>`
  +(com?`<section class="mt-9 flex items-center justify-between gap-4"><div><h2 class="${H2}">Peso</h2><p class="${NOTA}">Al levantarte, antes de desayunar</p></div>${campo('peso','p',d.peso,'','kg','Tu peso',0,'w-28')}</section>`:'')+(com&&ver===hoy&&tocaCopia()?`<section class="mt-9 rounded-2xl bg-sup p-4"><p>${ultima()} Si pierdes el móvil, pierdes lo apuntado.</p><button id="b-copia" class="btn-pri mt-3 w-full" data-copia>Guardar una copia</button></section>`:'');
  $('hoy').innerHTML=o;
}
const detalle=e=>e.tipo==='comida'?(e.kcal?`unas ${num(e.kcal)} kcal`:'sin calorías'):'ejercicio'+(e.min?`, ${num(e.min)} min`:'');

// --- Progreso
const tabla=(th,f)=>`<table class="mt-1 w-full tabular-nums"><tr>${th.map((t,i)=>`<th class="py-1.5 ${NOTA} font-normal ${i?'text-right':'text-left'}">${t}</th>`).join('')}</tr>${f.map(r=>`<tr class="border-t border-linea">${r.map((c,i)=>`<td class="py-2.5 ${i?'pl-2 text-right':''}">${esc(c)}</td>`).join('')}</tr>`).join('')}</table>`;
// kg perdidos: «−0,5 kg» es haber bajado medio kilo.
const baja=(v,n=1)=>{if(v==null)return'–';const t=num(Math.abs(+v.toFixed(n)));return(t==='0'?'':v>0?'−':'+')+t+' kg'};
function porSemana(ayer){
  const w=L.semanas(dias,L.inicio,ayer);
  if(!w.some(x=>x.plan))return'';
  const est=w.filter(x=>x.kg!=null),tot=est.reduce((t,x)=>t+x.kg,0),g=L.dia(ayer).gasto,v=rango==='todo'?w:w.slice(0,rango==='7'?2:5),peq=t=>`<small class="block text-sm text-suave">${t}</small>`;
  return`<section><h2 class="${H2}">Por semana</h2>${est.length?`<p class="mt-2"><b class="text-[28px] font-semibold tabular-nums">${baja(tot)}</b> <span class="text-suave">estimados desde el ${corta(L.inicio)}</span></p>`:''}
  <table class="mt-2 w-full text-[15px] tabular-nums"><thead><tr class="text-right text-sm text-suave"><th class="py-2 text-left font-normal">Semana</th><th class="font-normal">Kcal</th><th class="font-normal">Estimado</th><th class="font-normal">Báscula</th></tr></thead><tbody>${v.map(x=>`<tr class="border-t border-linea text-right align-top"><td class="py-2.5 text-left">${corta(x.l<L.inicio?L.inicio:x.l)}${peq(`${x.ok} de ${x.n} completos`)}</td><td class="py-2.5">${num(x.kcal)}${peq(x.ok?num(Math.round(x.kcalOk/x.ok))+' al día':'sin media')}</td><td class="py-2.5">${baja(x.kg)}</td><td class="py-2.5">${baja(x.baja)}</td></tr>`).join('')}</tbody></table>
  <details><summary class="min-h-11 cursor-pointer py-2.5 text-[15px] text-suave underline">Cómo se calcula</summary><div class="grid gap-2 ${NOTA}"><p>Kcal: las de las comidas marcadas más los extras.</p><p>Estimado: ${g?`gastas unas ${num(g)} kcal al día de media, con el entreno incluido. Cada 7.700 kcal que comes de menos son 1 kg.`:'falta tu gasto diario en el plan.'} Solo cuentan los días con al menos el 85 % de las kcal del plan apuntadas y sin extras a los que les falten las calorías, para que un día sin marcar no parezca un día sin comer.</p><p>Báscula: tu peso medio de la semana frente al de la anterior. Las dos primeras semanas suele moverse más por el agua.</p></div></details></section>`;
}
function verDatos(){
  const ayer=L.mas(hoy,-1),ini=rango==='todo'?L.inicio:[L.inicio,L.mas(ayer,1-rango)].sort()[1];
  let o=`<h1 class="${H1} mb-4">Progreso</h1>${seg('Periodo','r',[['7','7 días'],['30','30 días'],['todo','Todo']],rango)}`;
  if(L.dia(hoy).vacio)o+='<p class="my-6">Carga un plan para empezar a contar.</p>';
  else if(ayer<L.inicio)o+=`<p class="my-6">Aún no hay días que contar. El plan empieza el ${larga(L.inicio)} y cada día entra aquí cuando termina.</p>`;
  else{
    const r=L.resumen(dias,ini,ayer),n=r.dias.length,pe=L.pct(r.ej,r.ejT),pc=L.pct(r.co,r.coT);
    const g=(v,t,s,b)=>`<div><b class="block text-[40px] leading-none font-semibold tracking-tight tabular-nums">${v}</b><p class="mt-1 mb-2 text-[15px]">${t}<small class="block text-sm text-suave">${s}</small></p>${b}</div>`;
    o+=`<p class="mt-5 mb-4 ${NOTA}">Del ${corta(ini)} al ${corta(ayer)}. Hoy entra mañana.</p><div class="grid grid-cols-3 gap-4">${g(pe==null?'–':pe+'%','Entreno',`${r.ej} de ${r.ejT}`,barrita(r.ej,r.ejT,'bg-ent','h-1.5'))}${g(pc==null?'–':pc+'%','Comidas',`${r.co} de ${r.coT}`,barrita(r.co,r.coT,'bg-com','h-1.5'))}${g(num(Math.round(r.extraKcal/n)),'Kcal extra al día',r.extraSinKcal?`${r.extraSinKcal} sin calorías`:r.extraCom===1?'1 extra':`${r.extraCom} extras`,'')}</div>
     ${r.vacios?`<p class="mt-4 ${NOTA}">${r.vacios===1?'Hay 1 día sin marcar nada, que cuenta':`Hay ${r.vacios} días sin marcar nada, que cuentan`} como no ${r.vacios===1?'hecho':'hechos'}.</p>`:''}`;
    o+=`<div class="mt-9 grid gap-9">${porSemana(ayer)}<section><h2 class="${H2}">Día a día</h2><div class="mt-2 grid grid-cols-7 gap-1">${[...'LMXJVSD'].map(x=>`<span class="text-center text-[13px] text-suave">${x}</span>`).join('')}${'<span></span>'.repeat(L.sem(ini))}${r.dias.map(d=>{
      const l=`${larga(d.f)}: ${d.ejT?`${d.ej} de ${d.ejT} ejercicios, `:''}${d.co} de ${d.coT} comidas${d.kcal?`, ${num(d.kcal)} kcal extra`:''}`;
      return`<button data-ir="${d.f}" title="${esc(l)}" aria-label="${esc(l)}" class="grid content-between gap-1 rounded-lg p-1.5 text-left text-sm ${d.vacio?'border border-dashed border-linea text-suave':'bg-sup'} h-14"><span class="flex justify-between">${+d.f.slice(8)}${L.extras(dias[d.f]).length?'<i class="size-2 self-center rounded-full bg-ext"></i>':''}</span><span class="grid gap-0.5">${barrita(d.ej,d.ejT,'bg-ent','h-1.5')}${barrita(d.co,d.coT,'bg-com','h-1.5')}</span></button>`}).join('')}</div>
      <p class="mt-3 flex flex-wrap gap-x-4 ${NOTA}">${[['bg-ent','Entreno'],['bg-com','Comidas'],['bg-ext','Hubo extras']].map(([k,t])=>`<span class="flex items-center gap-1.5"><i class="size-2.5 rounded-full ${k}"></i>${t}</span>`).join('')}</p></section>`;
    const fila=(t,a,b,k)=>`<div class="mt-3"><p class="mb-1 flex justify-between"><span>${esc(t)}</span><span class="tabular-nums">${L.pct(a,b)}% <small class="${NOTA}">${a} de ${b}</small></span></p>${barrita(a,b,k,'h-2')}</div>`;
    o+=`<section><h2 class="${H2}">Por sesión</h2>${Object.entries(r.sesiones).map(([k,s])=>fila(k,s.a,s.t,'bg-ent')).join('')}<h2 class="${H2} mt-8">Por comida</h2>${Object.values(r.comidas).map(c=>fila(c.n,c.a,c.t,'bg-com')).join('')}</section></div>`;
  }
  const ini2=rango==='todo'?'0':L.mas(hoy,1-rango),xs=Object.keys(dias).filter(f=>f>=ini2&&f<=hoy).sort().reverse().flatMap(f=>L.extras(dias[f]).reverse().map(e=>({...e,f})));
  const ps=L.serie(dias,d=>d.peso).filter(x=>x[0]>=ini2);
  const cg=[...new Map(L.plan.entrenos.flatMap(e=>Object.values(e.dias)).flatMap(g=>g.ej).map(e=>[e.id,e])).values()].map(e=>[e,L.serie(dias,d=>(d.kg||{})[e.id])]).filter(x=>x[1].length);
  const rs=L.serie(dias,d=>d.run&&d.run.km&&d.run.min?d.run:null).reverse();
  const sec=(t,b)=>`<section><h2 class="${H2}">${t}</h2>${b}</section>`,vac=t=>`<p class="mt-1 ${NOTA}">${t}</p>`;
  o+='<div class="mt-9 grid gap-9">'
  +sec('Peso',ps.length>1?`<p id="gp-l" class="mt-1 ${NOTA}"></p><svg id="gp" class="mt-2 block h-48 w-full touch-pan-y" role="img" aria-label="Peso de ${num(ps[0][1])} a ${num(ps.at(-1)[1])} kg"></svg><details><summary class="min-h-11 cursor-pointer py-2.5 text-[15px] text-suave underline">Ver en tabla</summary>${tabla(['Día','Peso'],[...ps].reverse().map(x=>[corta(x[0]),num(x[1])+' kg']))}</details>`:ps.length?vac(`${num(ps[0][1])} kg el ${corta(ps[0][0])}. Con otro día sale la gráfica.`):vac('Apunta tu peso en la pantalla de hoy y verás aquí la evolución.'))
  +sec('Fuera del plan',xs.length?lista(xs.slice(0,20).map(e=>`<li class="py-2.5 wrap-anywhere">${esc(e.txt)} <small class="${NOTA}">${corta(e.f)}, ${detalle(e)}</small></li>`).join(''))+(xs.length>20?vac(`Y ${xs.length-20} más.`):''):vac('Sin extras en este periodo.'))
  +sec('Cargas',cg.length?tabla(['Ejercicio','Primera','Última'],cg.map(([e,s])=>[e.n,num(s[0][1])+' kg',num(s.at(-1)[1])+' kg'])):vac('Apunta los kilos al lado de cada ejercicio y verás cuánto subes.'))
  +sec('Carreras',rs.length?tabla(['Día','Distancia','Ritmo'],rs.slice(0,12).map(([f,r])=>[corta(f),num(r.km)+' km',L.ritmo(r)])):vac('Marca una carrera como hecha y apunta kilómetros y minutos.'))+'</div>';
  $('datos').innerHTML=o;if(ps.length>1)grafica(ps);
}

// --- Plan
const plural=(n,a,b)=>`${n} ${n===1?a:b}`;
function verPlan(){
  const P=L.plan,ult=Object.keys(P.menu).sort().at(-1),car=Object.keys(P.carreras).sort().at(-1),e=P.entrenos.findLast(x=>x.desde<=(hoy>L.inicio?hoy:L.inicio));
  $('plan').innerHTML=`<h1 class="${H1} mb-4">Plan</h1><div class="grid gap-9"><section>
  ${lista([['Entreno',e?`desde el ${corta(e.desde)}`:'sin cargar'],['Carreras',car?`hasta el ${corta(car)}`:'sin cargar'],['Menú',ult?`hasta el ${corta(ult)}`:'sin cargar']].map(([a,b])=>`<li class="flex justify-between py-3"><b class="font-semibold">${a}</b><span class="text-suave">${b}</span></li>`).join(''))}
  ${enSafari()?`<p class="mt-4 rounded-2xl bg-sup p-4">Antes de cargar nada, toca Compartir y Añadir a pantalla de inicio, y sigue desde el icono. Safari y el icono guardan los datos por separado.</p>`:''}
  <label class="btn-pri mt-4 grid cursor-pointer place-items-center focus-within:outline-2"><span>Cargar un fichero</span><input id="fichero" type="file" accept=".json,application/json" class="sr-only"></label>
  <p class="mt-3 ${NOTA}">Elige un plan nuevo o una copia guardada. Verás qué cambia antes de aceptarlo. Un plan nuevo no toca los días pasados ni lo que ya has marcado.</p></section>
  <section><h2 class="${H2}">Copia de seguridad</h2><p class="mt-1 ${NOTA}">Todo está solo en este móvil. ${ultima()}</p><button id="b-copia" class="btn mt-3 w-full" data-copia>Guardar una copia</button>
  <p class="mt-3 ${NOTA}">Guárdala en iCloud Drive o mándatela. Con ella recuperas todo en otro móvil.</p></section>
  <section><h2 class="${H2}">Cargados</h2>${!cargados.length?`<p class="mt-1 ${NOTA}">Aún no hay ningún plan.</p>`:lista(cargados.map(c=>`<li class="flex justify-between py-3"><span>${esc(c.nombre)}</span><span class="text-suave">${corta(c.cuando)}</span></li>`).join(''))}
  <p class="mt-6 ${NOTA}">${listo?'Lista para usar sin conexión.':'Guardando la app para usarla sin conexión.'}</p>${(P.creditos||[]).map(c=>`<p class="mt-3 text-sm text-suave">${esc(c)}</p>`).join('')}</section></div>`;
}
// Safari borra lo guardado de una web que no se usa; la app con icono, no.
const enSafari=()=>/iPhone|iPad/.test(navigator.userAgent)&&!navigator.standalone;
let listo=false;
const conDatos=()=>Object.keys(dias).length;
const tocaCopia=()=>{const u=lee('copia',null)||Object.keys(dias).sort()[0];return conDatos()>=7&&L.entre(u,hoy)>=30};
const ultima=()=>{const u=lee('copia',null),n=u&&L.entre(u,hoy);return!u?'Aún no has guardado ninguna copia.':n<=0?'Última copia: hoy.':`Última copia: hace ${plural(n,'día','días')}.`};
async function guardaCopia(){
  const nombre=`gttfg-copia-${hoy}.json`,f=new File([Plan.copia(hoy,dias,cargados.length?L.plan:null,cargados)],nombre,{type:'application/json'});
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
      acepta=async()=>{await guardaPlan(c.plan||Plan.vacio(),c.cargados);if(!pon('dias',c.dias))throw 0;dias=c.dias;pon('copia',c.fecha);usaPlan(c);avisa('Copia restaurada')};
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
   +`<polyline fill="none" stroke="var(--color-tinta)" stroke-width="2" stroke-linejoin="round" points="${ps.map(p=>X(p[0])+','+Y(p[1])).join(' ')}"/><g id="gp-m"></g><text fill="var(--color-suave)" font-size="14" x="40" y="${H-4}">${corta(a)}</text><text fill="var(--color-suave)" font-size="14" x="${W}" y="${H-4}" text-anchor="end">${corta(ps.at(-1)[0])}</text>`;
  const m=i=>{const p=ps[i];$('gp-m').innerHTML=`<path d="M${X(p[0])} 12V${H-30}" stroke="var(--color-suave)" stroke-dasharray="3 3"/><circle cx="${X(p[0])}" cy="${Y(p[1])}" r="6" fill="var(--color-tinta)" stroke="var(--color-fondo)" stroke-width="2"/>`;$('gp-l').textContent=`${corta(p[0])}: ${num(p[1])} kg`};
  m(ps.length-1);
  const mv=e=>{const x=e.clientX-s.getBoundingClientRect().left;let b=0;ps.forEach((p,i)=>{if(Math.abs(X(p[0])-x)<Math.abs(X(ps[b][0])-x))b=i});m(b)};
  s.onpointermove=mv;s.onpointerdown=mv;
}

function pinta(){
  const a=document.activeElement;
  if(a&&a.matches('main input')){a.addEventListener('blur',()=>setTimeout(pinta,350),{once:true});return}
  const id=a&&a.id;
  const dia=vista==='comidas'||vista==='entreno';$('hoy').hidden=!dia;$('datos').hidden=vista!=='datos';$('plan').hidden=vista!=='plan';
  for(const v of['comidas','entreno','datos','plan']){vista===v?$('n-'+v).setAttribute('aria-current','page'):$('n-'+v).removeAttribute('aria-current')}
  (dia?verHoy:vista==='datos'?verDatos:verPlan)();
  if(id&&$(id)&&document.activeElement!==$(id))$(id).focus({preventScroll:true});
}
const ir=f=>{ver=f;if(vista==='datos'||vista==='plan')vista='comidas';pinta()};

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
  const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.t){const h=(dias[ver]||{}).hecho||{};cambia(ver,{hecho:{[d.t]:h[d.t]?null:true}});pinta()}
  else if(d.m){cambia(ver,{modo:d.m==='gym'?null:d.m});pinta()}
  else if(d.ir)ir(d.ir),d.ir&&b.closest('#datos')&&scrollTo(0,0);
  else if(d.v){const D=['comidas','entreno'];if(d.v===vista||!D.includes(vista))ver=hoy;vista=d.v;pinta();scrollTo(0,0)}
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
    $('info-c').innerHTML=t?`<p class="mt-1 text-suave">${esc(t.musculos)}</p>${(t.img||[]).length?`<div class="mt-3 grid ${t.img.length>1?'grid-cols-2':''} gap-2 rounded-2xl border border-linea bg-white p-3 text-neutral-800">${t.img.map((g,i)=>`<figure class="grid content-end ${t.img.length===3&&i===2?'col-span-2 mx-auto w-1/2':''}"><img src="${esc(g.src)}" alt="${esc(d.n+', '+(g.txt||'posición '+(i+1)))}" class="mx-auto max-h-56 w-full object-contain"><figcaption class="mt-1 text-center text-sm">${esc(g.txt||(t.img.length===2?['Inicio','Final'][i]:''))}</figcaption></figure>`).join('')}</div>`:''}${t.nota?`<p class="mt-2 ${NOTA}">${esc(t.nota)}</p>`:''}<ol class="my-4 grid list-decimal gap-2.5 pl-6">${t.pasos.map(x=>`<li>${esc(x)}</li>`).join('')}</ol><p class="rounded-xl bg-sup p-3.5">${esc(t.ojo)}</p>`:'<p class="mt-2 text-suave">Aún no hay explicación para este ejercicio.</p>';
    $('info').showModal();$('info').scrollTop=0;
  }
  else if(d.cant){
    const c=L.dia(ver,dias[ver]||{}).comidas[d.cant];$('info-t').textContent=c.plato;
    $('info-c').innerHTML=`<p class="mt-1 text-suave">${esc(c.n)}, ${esc(c.h)}</p><ul class="my-3 divide-y divide-linea">${c.cant.map(x=>`<li class="py-2.5">${esc(x)}</li>`).join('')}</ul><p class="${NOTA}">Carne, pescado, pasta, arroz y legumbre seca se pesan en crudo.</p>`;$('info').showModal();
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
const vuelve=()=>{const n=hoyF();if(document.hidden||n===hoy)return;if(ver===hoy)ver=n;hoy=n;pinta()};
document.addEventListener('visibilitychange',vuelve);setInterval(vuelve,30000);
// Dos ventanas abiertas a la vez comparten lo guardado.
addEventListener('storage',e=>{if(e.key==='gttfg-dias'){dias=lee('dias',{});pinta()}});
let anchoG=innerWidth;addEventListener('resize',()=>{if(vista==='datos'&&innerWidth!==anchoG){anchoG=innerWidth;pinta()}});
leePlan().then(usaPlan,()=>estado('No se ha podido leer el plan guardado. Cierra la app y vuelve a abrirla.')).then(pinta);
if('serviceWorker'in navigator){
  navigator.serviceWorker.register('sw.js').catch(()=>{}); // Si la web ya no está publicada, sigue la versión instalada.
  navigator.serviceWorker.ready.then(()=>{listo=true;if(vista==='plan')pinta()});
}
if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});
}
