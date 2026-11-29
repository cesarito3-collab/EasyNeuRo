'use strict';

// Dichos propios de cada piloto (mismo orden que RUNNERS en faces.js).
// gana: al terminar el tramo · pierde: al quedarse sin vidas
const DICHOS = [
  {gana:['¡Sobró un tornillo y igual ganamos!','Esto lo arreglé con alambre y fe.'], pierde:['Ese ruido no estaba en el manual.','Tranquilos, era una prueba de motor.']},
  {gana:['Un caño al cono y a la meta.','La gambeta no se entrena, se respira.'], pierde:['¿Penal? Eso fue penal.','Me hicieron falta y el árbitro era un bache.']},
  {gana:['¡Salto de festejo homologado!','Brinqué tanto que me cobraron peaje aéreo.'], pierde:['Salté justo cuando no había que saltar.','El suelo se movió, lo juro.']},
  {gana:['La melena llegó primero. Yo un rato después.','Peinado aerodinámico, resultado histórico.'], pierde:['El viento me despeinó la estrategia.','Me tapó el flequillo justo en la curva.']},
  {gana:['Bendito sea el carril de la izquierda.','Recé en cada curva y funcionó.'], pierde:['Fue una prueba de humildad.','Perdono al cono. Al bache, todavía no.']},
  {gana:['Saludo al público, al cono y a la meta.','Gané y saludé a todos. A todos.'], pierde:['Estaba saludando y se me pasó la curva.','Saludé tanto que me olvidé del volante.']},
  {gana:['Espresso doble, victoria doble.','Con cafeína hasta las curvas se enderezan.'], pierde:['Sin café no hay reflejos.','Pedí descafeinado por error.']},
  {gana:['Una cebada más y bajo el récord.','Tereré frío, motor caliente.'], pierde:['Se me terminó el hielo.','Paré a cebar y me pasaron todos.']},
  {gana:['Ya lo publiqué antes de llegar.','Victoria en vivo, con filtro y todo.'], pierde:['Se cayó la señal y el kart también.','Estaba en modo avión. Literal.']},
  {gana:['¡Remix de victoria en la meta!','Este bache va directo a mi próximo tema.'], pierde:['Se me cortó la base.','El bajo vibró más que la suspensión.']},
  {gana:['Arranqué por la banda y nadie me vio.','Trenzas al viento, rivales al espejo.'], pierde:['Me cerraron la banda.','Pedí el pase y no llegó.']},
  {gana:['¡Estribillo final y confeti!','Esta vuelta merece bis.'], pierde:['Desafiné en la última curva.','Me tapó la purpurina.']},
  {gana:['Primero la meta, después la órbita.','Un pequeño paso para el kart, un gran paso para el estacionamiento.'], pierde:['Abortamos el despegue.','Error de cálculo: la Tierra estaba ahí.']},
  {gana:['¡Y narro mi propio adelantamiento!','Micrófono abierto: ganó el conejo.'], pierde:['Se me acoplaron los parlantes.','Narré tan rápido que me pasé la meta.']},
  {gana:['Mensaje entregado, meta avisada.','Crucé de punta a punta sin escala.'], pierde:['El mensaje llegó, yo no.','Me desvié por un atajo que era un desvío.']},
  {gana:['Discurso de victoria: punto uno, gané.','Prometí ganar y por una vez se cumplió.'], pierde:['Fue culpa de la gestión anterior.','Las rectas estaban mal diseñadas desde antes.']},
  {gana:['El hielo es mi aliado.','Llegué frío, calculador y con abrigo.'], pierde:['Se me congeló el volante.','Patiné en mi propia escarcha.']},
  {gana:['El bigote hace de alerón, lo dije.','Arranque a manivela, llegada a lo grande.'], pierde:['Se trabó la manivela.','El bigote pidió entrar a boxes.']},
  {gana:['El patito copiloto también festeja.','Viento de frente, peinado intacto.'], pierde:['El patito me distrajo.','Ese viento estaba en mi contra, tremendamente en contra.']},
  {gana:['Caparazón aerodinámico confirmado.','Lento de nombre, rápido de hecho.'], pierde:['Se me abrió la valija en la curva.','Me escondí en el caparazón un segundo de más.']}
];

function dichoDe(piloto, gano){
  const lista=(DICHOS[piloto]||DICHOS[0])[gano?'gana':'pierde'];
  return lista[Math.floor(Math.random()*lista.length)];
}
