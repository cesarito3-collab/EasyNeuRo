'use strict';

// Taller entre etapas de la Ruta Mundial (idea tomada de «A Fondo», versión liviana).
// Las vidas y la carrocería se arrastran de ciudad en ciudad. Entre etapas se repara
// con las fichas juntadas en la ruta. No hay monedas reales ni tipo de cambio.
const TALLER_CLAVE='ruta.taller';
const TALLER_SERVICIOS=[
  {id:'chapa', nombre:'Reparar carrocería', costo:30},
  {id:'vida', nombre:'Recuperar una vida', costo:25},
  {id:'turbo', nombre:'Turbo de largada', costo:15}
];

function leerTaller(){
  try{const t=JSON.parse(localStorage.getItem(TALLER_CLAVE));if(t&&typeof t==='object')return t;}catch(e){}
  return null;
}
function guardarTaller(t){try{localStorage.setItem(TALLER_CLAVE,JSON.stringify(t));}catch(e){}}
function tallerNuevo(){guardarTaller({vida:null,chasis:100,fichas:0,turbo:false});}

// Al largar una etapa de la ruta: aplica vidas, carrocería y turbo guardados.
function tallerAlLargar(g){
  const t=leerTaller()||{vida:null,chasis:100,fichas:0,turbo:false};
  const max=g.hearts;
  g.maxHearts=max;
  g.hearts=t.vida==null?max:Math.max(1,Math.min(max,t.vida));
  g.chasis=Math.max(5,Math.min(100,t.chasis??100));
  if(t.turbo){g.festivalBoost=2.4;t.turbo=false;guardarTaller(t);g.news='¡Turbo de largada!';g.headline=2;}
}

// Golpe a la carrocería: frena un poco el auto hasta que se repare.
function golpeChasis(g,cuanto){
  if(g.chasis===undefined)return;
  g.chasis=Math.max(5,g.chasis-cuanto);
}
function factorChasis(g){return g.chasis===undefined?1:.86+.14*g.chasis/100;}

// Al ganar la etapa: guarda cómo quedó el auto y suma las fichas a la billetera.
function tallerAlTerminar(g,win){
  if(!g.ruta||!win)return;
  const t=leerTaller()||{vida:null,chasis:100,fichas:0,turbo:false};
  t.vida=Math.max(1,g.hearts);t.chasis=Math.round(g.chasis);t.fichas=(t.fichas||0)+g.count;
  guardarTaller(t);
}

function pintarTaller(g){
  const caja=$('taller');
  caja.hidden=!g.ruta;
  if(!g.ruta)return;
  const t=leerTaller()||{vida:null,chasis:100,fichas:0,turbo:false};
  const max=g.maxHearts||g.hearts, vida=t.vida==null?max:t.vida;
  $('taller-estado').textContent='Vida '+'♥'.repeat(Math.max(0,vida))+'♡'.repeat(Math.max(0,max-vida))
    +' · Carrocería '+Math.round(t.chasis??100)+' % · '+(t.fichas||0)+' fichas';
  const listo={chapa:(t.chasis??100)>=100,vida:vida>=max,turbo:t.turbo};
  $('taller-servicios').replaceChildren(...TALLER_SERVICIOS.map(s=>{
    const b=document.createElement('button');b.type='button';
    b.textContent=s.nombre+' · '+s.costo+' fichas';
    b.disabled=listo[s.id]||(t.fichas||0)<s.costo;
    if(listo[s.id])b.textContent=s.nombre+' · listo';
    b.onclick=()=>comprarTaller(g,s.id);
    return b;
  }));
}

function comprarTaller(g,id){
  const t=leerTaller()||{vida:null,chasis:100,fichas:0,turbo:false};
  const s=TALLER_SERVICIOS.find(x=>x.id===id), max=g.maxHearts||g.hearts;
  if(!s||(t.fichas||0)<s.costo)return;
  if(id==='chapa')t.chasis=100;
  if(id==='vida')t.vida=Math.min(max,(t.vida==null?max:t.vida)+1);
  if(id==='turbo')t.turbo=true;
  t.fichas-=s.costo;
  guardarTaller(t);
  beep(301,920,.17,'triangle');
  pintarTaller(g);
}
