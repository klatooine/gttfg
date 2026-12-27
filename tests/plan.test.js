const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs');
const Plan=require('../web/plan.js'),TXT=fs.readFileSync(__dirname+'/../ejemplos/plan.json','utf8');
const nuevo=(g=()=>{})=>{const f=JSON.parse(TXT);g(f);return f},carga=(p,g,hoy)=>Plan.aplica(p,Plan.lee(nuevo(g)),hoy);
test('cargar un plan no toca el pasado',()=>{
  const p=carga(null,()=>{},'2027-01-10').plan,antes=structuredClone(p);
  a.equal(p.entrenos[0].desde,'2027-01-07');a.equal(Object.keys(p.menu).length,7);
  const r=carga(p,f=>{f.entreno.dias[1].n='Torso';for(const k in f.menu)f.menu[k][0].plato='Huevos';f.carreras={'2027-01-09':null,'2027-01-11':null}},'2027-01-10');
  a.deepEqual(p,antes);a.equal(r.pasados,4);
  a.deepEqual(r.plan.entrenos[0],antes.entrenos[0]);a.equal(r.plan.entrenos[1].desde,'2027-01-10');
  a.equal(r.plan.menu['2027-01-09'][0].plato,'Avena');a.equal(r.plan.menu['2027-01-10'][0].plato,'Huevos');
  a.deepEqual(Object.keys(r.plan.carreras),['2027-01-09']);
});
test('un fichero parcial deja el resto como estaba',()=>{
  const p=carga(null,()=>{},'2027-01-01').plan,r=Plan.aplica(p,Plan.lee({formato:1,nombre:'Extra',carreras:{'2027-02-02':'30 min'}}),'2027-01-08');
  a.deepEqual(r.cambios,['1 día de carrera']);a.deepEqual(r.plan,{...p,carreras:{...p.carreras,'2027-02-02':'30 min'}});
});
test('rechaza planes mal hechos y dice dónde',()=>{
  const mal=(g,re)=>a.throws(()=>carga(null,g,'2027-01-01'),re);
  mal(f=>f.formato=2,/Formato 2/);mal(f=>f.menus={},/desconocido «menus»/);mal(f=>f.menu['2027-02-30']=[],/fecha no válida/);
  mal(f=>f.entreno.dias[1].ej[1].id='g-banca',/repetido/);mal(f=>f.entreno.dias[8]=f.entreno.dias[1],/semana/);mal(f=>delete f.dieta.comidas[0].h,/falta «h»/);
  mal(f=>f.menu['2027-01-13'].pop(),/2 platos/);mal(f=>f.entreno.ajustes[0].series='x',/series/);mal(f=>f.dieta.gasto='2500',/entero/);
  mal(f=>f.tecnica.r.img=[{src:'https://otro.sitio/x.png'}],/data:image/);
  a.throws(()=>Plan.abre('{"formato":1,'),/JSON válido/);a.throws(()=>Plan.abre('null'),/objeto/);
});
test('la copia va y vuelve entera, y se comprueba',()=>{
  const p=carga(null,()=>{},'2027-01-01').plan,d={'2027-01-07':{hecho:{c1:true},kg:{'g-banca':42.5},peso:80.4,run:{km:3,min:20},modo:'casa',extras:{x1:{tipo:'comida',txt:'Roscón',kcal:350,ts:1}}}};
  const t=Plan.copia('2027-01-08',d,p,[{nombre:'Ejemplo',cuando:'2027-01-01'}]),{copia}=Plan.abre(t);
  a.deepEqual(copia.dias,d);a.deepEqual(copia.plan,p);a.equal(Plan.abre(Plan.copia('2027-01-08',{},null,[])).copia.plan,null);
  const mal=(g,re)=>{const c=JSON.parse(t);g(c);a.throws(()=>Plan.abre(JSON.stringify(c)),re)};
  mal(c=>c.dias['2027-01-07'].peso='80',/número/);mal(c=>c.dias.ayer={},/fecha/);mal(c=>c.copia=2,/versión 2/);
  a.ok(Plan.abre(TXT).plan);
});
test('las listas de la compra se añaden, se cambian y se quitan por id',()=>{
  const p=carga(null,()=>{},'2027-01-01').plan;a.equal(Object.keys(p.compra).length,2);
  const r=Plan.aplica(p,Plan.lee({formato:1,nombre:'Compra',compra:{'2027-01-07':null,'2027-02-mes':{n:'Febrero',corto:'Feb',desde:'2027-02-01',hasta:'2027-02-28',grupos:[{n:'Despensa',cosas:['Arroz, 1 kg']}]}}}),'2027-01-20');
  a.deepEqual(Object.keys(r.plan.compra),['2027-01-mes','2027-02-mes']);a.deepEqual(r.cambios,['2 listas de la compra']);
  a.throws(()=>carga(null,f=>f.compra['2027-01-mes'].grupos[0].cosas.push('Arroz, 1 kg'),'2027-01-01'),/repetido/);
});
test('valen los planes y las copias de antes de la compra',()=>{
  const p=carga(null,()=>{},'2027-01-01').plan;delete p.compra;
  const v={copia:1,fecha:'2027-01-08',dias:{},plan:p,cargados:[]};a.deepEqual(Plan.abre(JSON.stringify(v)).copia,v);
  a.deepEqual(Plan.aplica(p,Plan.lee({formato:1,nombre:'x',carreras:{'2027-02-02':'30 min'}}),'2027-01-08').plan.compra,{});
  const c={'2027-01-mes':{'Arroz, 1 kg':true}};a.deepEqual(Plan.abre(Plan.copia('2027-01-08',{},p,[],c)).copia.compra,c);
});
