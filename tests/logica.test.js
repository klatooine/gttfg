const {test}=require('node:test'),a=require('node:assert/strict'),J=require('../ejemplos/plan.json');
const L=require('../web/logica.js');
L.usa({entrenos:[J.entreno],dietas:[J.dieta],carreras:J.carreras,menu:J.menu,tecnica:J.tecnica});
test('cada día trae lo suyo',()=>{
  a.equal(L.dia('2027-01-06').antes,true);
  const j=L.dia('2027-01-07');a.equal(j.titulo,'Piernas');a.equal(j.ej.length,2);a.equal(j.ej[0].s,'4×5');a.equal(j.comidas[0].plato,'Avena');
  const l=L.dia('2027-01-11');a.equal(l.titulo,'Push');a.equal(l.ej[0].s,'3×5');a.equal(l.ej.at(-1).s,'20 min suaves');a.equal(l.comidas[1].h,'15:00');
  a.equal(L.dia('2027-01-12').comidas[1].h,'14:00');a.equal(L.dia('2027-01-09').titulo,'Carrera larga');a.equal(L.dia('2027-01-10').ej.length,0);
  a.equal(L.dia('2027-02-01').sinMenu,true);a.equal(L.dia('2027-02-01').comidas.length,3);
});
test('casa y solo correr',()=>{
  a.equal(L.dia('2027-01-12',{modo:'casa'}).tag,'Torso');a.equal(L.dia('2027-01-12',{modo:'casa'}).ej.length,2);
  a.deepEqual(L.cuenta('2027-01-12',{modo:'correr',hecho:{r:true}}),{ej:1,ejT:1,co:0,coT:3});
});
test('un día sin marcar no se repite y cuenta como no hecho',()=>{
  const r=L.resumen({'2027-01-11':{hecho:{'g-banca':true,c1:true,c2:true},extras:{x:{tipo:'comida',txt:'Roscón',kcal:400},y:{tipo:'comida',txt:'Caña'}}}},'2027-01-11','2027-01-12');
  a.equal(r.ejT,5);a.equal(r.ej,1);a.equal(r.co,2);a.equal(r.coT,6);a.equal(r.vacios,1);a.equal(r.extraKcal,400);a.equal(r.extraSinKcal,1);
  a.deepEqual(r.sesiones,{Push:{a:1,t:2},Correr:{a:0,t:1},Pull:{a:0,t:2}});
});
test('null borra al mezclar',()=>a.deepEqual(L.mezcla({hecho:{a:true,c:true}},{hecho:{a:null,b:true}}),{hecho:{b:true,c:true}}));
test('ritmo y fechas',()=>{a.equal(L.ritmo({km:5,min:25}),'5:00/km');a.equal(L.mas('2027-03-27',2),'2027-03-29');a.equal(L.entre('2026-12-26','2027-01-07'),12)});
test('un programa nuevo solo cambia desde su fecha',()=>{
  const b=structuredClone(J.entreno);b.desde='2027-02-01';b.dias[1].n='Torso';
  L.usa({entrenos:[J.entreno,b]});a.equal(L.dia('2027-01-25').titulo,'Push');a.equal(L.dia('2027-02-01').titulo,'Torso');L.usa({entrenos:[J.entreno]});
});
test('kcal y peso estimado por semana',()=>{
  const h={c1:true,c2:true,c3:true},D={'2027-01-07':{hecho:h,peso:80},'2027-01-08':{hecho:h,extras:{x:{tipo:'comida',txt:'Roscón',kcal:350}}},
    '2027-01-09':{hecho:{c1:true}},'2027-01-10':{hecho:h,extras:{x:{tipo:'comida',txt:'Caña'}}},'2027-01-11':{hecho:h,peso:79},'2027-01-12':{hecho:{c1:true,c2:true},extras:{x:{tipo:'comida',txt:'Pizza',kcal:900}},peso:79.4}};
  const[b,s]=L.semanas(D,'2027-01-07','2027-01-12');
  a.deepEqual([s.n,s.ok,s.kcal,s.kcalOk,s.baja],[4,2,2000*3+350+500,4350,null]);a.ok(Math.abs(s.kg-650/7700)<1e-9);
  a.deepEqual([b.n,b.ok,b.kcal],[2,2,4300]);a.ok(Math.abs(b.baja-.8)<1e-9);
});
