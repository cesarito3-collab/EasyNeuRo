'use strict';

// Dichos inventados de cada piloto (mismo orden que RUNNERS en faces.js).
// Ninguno es una frase real de una persona ni una letra de canción.
// golpe: cuando le pega un obstáculo · gana: al terminar el tramo · pierde: sin vidas
const DICHOS = [
  {golpe:['¡K mira, oo!','¡Ndeee, me arruinaste el filtro!','¡Esto va directo a la story!','¡Ay, se me cayó el celu!'], gana:['¡Vamo a ino!','Esto va a la story.','Ya soy tendencia, che.'], pierde:['Mañana hago descargo.','Corten la transmisión, por favor.']},
  {golpe:['¡Jake bache!','¡Íbamos a estar mejor y mirá!','¡Anotá la patente de ese bache!','¡Ese pozo no estaba en mi campo!','¡Que alguien llame a mi gente!'], gana:['¡Vamo a ino, che!','Todo se arregla con un llamadito.','La pista ya es mía, igual que el galpón.'], pierde:['Esto lo arreglo en la oficina.','Mañana compro otra pista.']},
  {golpe:['¡Jake bache, se me volcó el yuyo!','¡Se me volcó el yuyo, che!','¡Mi guampa, no!','¡Pará que se me sale el hielo!'], gana:['¡Vamo a ino, que hace calor!','Frío por dentro, campeón por fuera.','Una cebada más y bajo el récord.'], pierde:['Estamos peor, che.','Me faltó hielo.','Paré a cebar y me pasaron todos.']},
  {golpe:['¡K mira, oo, me desafinaste el arpa!','¡Me desafinaste el arpa!','¡Ay, mi peinado de gala!','¡Eso no estaba en el compás!'], gana:['¡Ueno va!','¡Otra, otra!','Que suene el arpa, que gané.'], pierde:['Hoy no era mi compás.','Se me cortó una cuerda.']},
  {golpe:['¡Esto es culpa del déficit!','¡Ese bache no figura en la planilla!','¡No me toquen la calculadora!'], gana:['Les dije que los números cerraban.','Ajuste hecho, récord bajado.'], pierde:['Recálculo y vuelvo.','La planilla tenía un error de tipeo.']},
  {golpe:['¡Fue falta, réferi, mirá el VAR!','¡Me cortaron el pase!','¡Ese cono me marcó de atrás!'], gana:['La zurda no se explica.','Un caño al cono y a la meta.'], pierde:['Me marcaron entre tres.','No me la pasaron nunca.']},
  {golpe:['¡Se me cortó el autotune!','¡Uy, me fui de tono!','¡Mi micrófono con brillitos!'], gana:['¡Arriba las palmas!','Esta vuelta pide bis.'], pierde:['Me fui de tono.','Se cortó la música, se cortó la carrera.']},
  {golpe:['¡Chat, chat, me chocaron!','¡Clipeen eso, clipeen eso!','¡Me laggeó la pista!'], gana:['Clip para la historia.','¡Chat, ganamos, ganamos!'], pierde:['Se me laggeó la vida.','Corto el directo, vuelvo en cinco.']},
  {golpe:['¡Ai, ai, simulei não!','¡Pênalti, juiz!','¡Minha crista, não!'], gana:['Drible e alegria.','Mais um drible pra coleção.'], pierde:['Faltou samba.','Hoje a bola não quis.']},
  {golpe:['¡Quebrou meu passinho!','¡Ai, meu leque de luz!','¡Perdi o compasso!'], gana:['Rebola e vence.','O baile é meu.'], pierde:['Perdi o ritmo.','Acabou a música cedo.']},
  {golpe:['¡Bateeeeu!','¡Que pancada, minha gente!','¡Olha o susto na transmissão!'], gana:['¡Golaaaço de kart!','Que corrida, que corrida!'], pierde:['Fim de transmissão.','E o narrador fica sem voz.']},
  {golpe:['¡Queimou minha picanha!','¡Caiu o carvão!','¡Ai, minha pinça!'], gana:['Carne no ponto, vitória no ponto.','Churrasco liberado pra todo mundo.'], pierde:['Passou do ponto.','Esqueci a carne no fogo.']},
  {golpe:['¡No manches, qué trancazo!','¡Ay, mi sombrero!','¡Ese bache tiene mala leche!'], gana:['¡Ya ni la amuelas, gané!','Y el chiste final: llegué primero.'], pierde:['Me quedé sin chiste.','Este no da risa, carnal.']},
  {golpe:['¡Ay, mi compa, se me cayó la gorra!','¡Cuidado con la cadena!','¡Así no, viejón!'], gana:['Pura vida tumbada.','Tranquilo y en primer lugar.'], pierde:['Me ganó el requinto.','Se desafinó la troca.']},
  {golpe:['¡Mijo, me volcaste el mole!','¡Ay, mi cuchara!','¡Con cuidado, que traigo la olla!'], gana:['Así se cocina una carrera.','A comer, que ganó la abuela.'], pierde:['Se me quemaron los frijoles.','Faltó sazón en la última curva.']},
  {golpe:['¡Esto no estaba en el guion!','¡Golpe bajo, golpe bajo!','¡Réferi, cuente lento!'], gana:['¡Llave final!','La máscara gana otra vez.'], pierde:['Me hicieron rendir.','Pido revancha en la próxima función.']},
  {golpe:['¡Exijo un recuento!','¡Ese bache es una vergüenza!','¡Mis abogados van a hablar!'], gana:['La mejor victoria de la historia, créanme.','Gané por muchísimo. Muchísimo.'], pierde:['Fue un fraude de baches.','Nadie corre mejor que yo, nadie.']},
  {golpe:['¡Era una prueba controlada!','¡Todo según el plan, más o menos!','¡Anotá eso como dato útil!'], gana:['Próxima parada: Marte.','Despegue perfecto.'], pierde:['Explosión programada.','Desarmado rápido no planificado.']},
  {golpe:['¡Ese golpe vale un millón!','¡Llueven billetes!','¡Esto lo subo con título en mayúsculas!'], gana:['¡Ganador se lleva todo!','Desafío superado, regalo para todos.'], pierde:['Desafío fallido, suscríbanse igual.','Último en llegar paga la cuenta.']},
  {golpe:['¡Esto va a mi próxima canción!','¡Me rompiste el corazón y el kart!','¡Ay, mi guitarra!'], gana:['Factura de despecho cobrada.','Primer lugar y nuevo disco.'], pierde:['Me rompieron el corazón y el kart.','Esta derrota tiene canción.']}
];

function dichoDe(piloto, gano){
  const lista=(DICHOS[piloto]||DICHOS[0])[gano?'gana':'pierde'];
  return lista[Math.floor(Math.random()*lista.length)];
}

function golpeDe(piloto){
  const lista=(DICHOS[piloto]||DICHOS[0]).golpe;
  return lista[Math.floor(Math.random()*lista.length)];
}

// Voz del piloto: la voz del sistema lee el dicho, con un tono propio para cada uno.
// Si el dispositivo no tiene voces, el dicho igual aparece escrito en pantalla.
let vozActiva=null;
function decirDicho(piloto, texto){
  const synth=window.speechSynthesis;
  if(!synth||typeof SpeechSynthesisUtterance==='undefined'||!texto)return;
  const p=RUNNERS[piloto]||RUNNERS[0];
  try{
    synth.cancel();
    const u=new SpeechSynthesisUtterance(texto.replace(/[¡!¿?]/g,''));
    u.lang=p.lang==='pt'?'pt-BR':'es-419';
    const voces=synth.getVoices(), base=p.lang==='pt'?'pt':'es';
    const voz=voces.find(v=>v.lang&&v.lang.toLowerCase().startsWith(base));
    if(voz)u.voice=voz;
    u.pitch=Math.max(.4,Math.min(1.9,(p.fem?1.35:.85)+((piloto*37)%9-4)*.06));
    u.rate=1.08;u.volume=.85;
    vozActiva=u;synth.speak(u);
  }catch(e){}
}
function callarDicho(){
  try{window.speechSynthesis?.cancel();}catch(e){}
  vozActiva=null;
}
