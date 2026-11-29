'use strict';

// Títulos que gana el jugador (no el personaje). Se guardan en el dispositivo
// y salen en la pantalla final y en la tarjeta para compartir.
const TITULOS = [
  {copas:1, nombre:'Piloto con Licencia'},
  {copas:3, nombre:'Promesa del Barrio'},
  {copas:10, nombre:'Rey de las Copas'},
  {copas:25, nombre:'Leyenda del Asfalto'},
  {copas:50, nombre:'Mito del Kart'}
];
const TITULO_MUNDIAL = 'Campeón del Mundo de Kart';

function leerTitulos(){
  try{return JSON.parse(localStorage.getItem('titulos'))||{copas:0,mundial:false};}
  catch{return {copas:0,mundial:false};}
}
function tituloActual(estado=leerTitulos()){
  if(estado.mundial)return TITULO_MUNDIAL;
  let t='';
  for(const nivel of TITULOS)if(estado.copas>=nivel.copas)t=nivel.nombre;
  return t;
}
// Suma una copa. etapaRuta: etapa alcanzada en la Ruta Mundial (o 0).
// Devuelve el título actual y si es nuevo.
function sumarCopa(etapaRuta=0){
  const antes=leerTitulos(), anterior=tituloActual(antes);
  const total=typeof CIUDADES!=='undefined'?CIUDADES.length:55;
  const estado={copas:(antes.copas||0)+1, mundial:antes.mundial||etapaRuta>=total};
  try{localStorage.setItem('titulos',JSON.stringify(estado));}catch{}
  const titulo=tituloActual(estado);
  const siguiente=TITULOS.find(n=>n.copas>estado.copas);
  return {titulo, nuevo:titulo!==anterior, copas:estado.copas, faltan:siguiente?{nombre:siguiente.nombre,copas:siguiente.copas-estado.copas}:null};
}
function nombreJugador(){
  try{return (localStorage.getItem('jugador.nombre')||'').slice(0,18);}catch{return '';}
}
function guardarNombreJugador(nombre){
  try{localStorage.setItem('jugador.nombre',String(nombre||'').trim().slice(0,18));}catch{}
}
