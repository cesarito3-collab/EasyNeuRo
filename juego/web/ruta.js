'use strict';

// Ruta Mundial: una sola línea de ciudades desde el fin del mundo hasta Moscú.
// El jugador elige dónde larga y avanza en orden. Al llegar a Moscú vuelve a
// empezar la línea (Vuelta 2, 3…) con la dificultad que siguió subiendo.
// d = aspecto del circuito 3D (0 Puerto Neón, 1 Mercado Elevado,
//     2 Distrito Céntrico, 3 Canal Industrial, 4 Autódromo de día)
// g = accidente geográfico · f = fauna o gente del lugar · j = cartel satírico
const CIUDADES = [
  {n:'Ushuaia', p:'Argentina', d:4, g:'Canal Beagle', f:'pingüinos de traje', j:'Fin del mundo. El GPS pregunta si de verdad querés seguir.'},
  {n:'El Calafate', p:'Argentina', d:4, g:'Glaciar Perito Moreno', f:'cóndores de guardia', j:'El glaciar avanza dos metros por día. La obra pública, dos por año.'},
  {n:'El Chaltén', p:'Argentina', d:4, g:'Cerro Fitz Roy', f:'huemules curiosos', j:'Capital del trekking: hasta los karts piden bastones.'},
  {n:'Bariloche', p:'Argentina', d:4, g:'Lago Nahuel Huapi', f:'perros San Bernardo', j:'Peaje de chocolate. Se paga en bombones y sin cambio.'},
  {n:'Mendoza', p:'Argentina', d:1, g:'Aconcagua', f:'viñateros apurados', j:'Vendimia: los conos son barricas y no se mueven por nada.'},
  {n:'Santiago', p:'Chile', d:2, g:'Cordillera de los Andes', f:'perros quiltros', j:'Tiembla un poco. Nadie levanta la vista del completo.'},
  {n:'Valparaíso', p:'Chile', d:0, g:'cerros y ascensores', f:'gaviotas porteñas', j:'La subida es tan empinada que el kart pide ascensor.'},
  {n:'Córdoba', p:'Argentina', d:1, g:'Sierras Chicas', f:'cuarteteros', j:'Acá el GPS habla con tonada y estira la penúltima sílaba.'},
  {n:'Rosario', p:'Argentina', d:0, g:'Río Paraná', f:'carpinchos', j:'Carpinchos cruzando. Tienen prioridad y lo saben.'},
  {n:'Buenos Aires', p:'Argentina', d:2, g:'Río de la Plata', f:'colectiveros', j:'Calle cortada por una protesta contra la calle cortada.'},
  {n:'Montevideo', p:'Uruguay', d:0, g:'la Rambla', f:'mateadores', j:'Prohibido adelantar a quien lleva el termo bajo el brazo.'},
  {n:'Asunción', p:'Paraguay', d:1, g:'Río Paraguay', f:'tereré con hielo', j:'Pausa obligatoria de tereré. El cronómetro también se sienta.'},
  {n:'Foz de Iguazú', p:'Brasil', d:4, g:'Cataratas del Iguazú', f:'coatíes aduaneros', j:'Los coatíes revisan tu mochila. Control aduanero sin sello.'},
  {n:'São Paulo', p:'Brasil', d:2, g:'Avenida Paulista', f:'motoboys', j:'Embotellamiento de 200 km. Lo festejan con una feria.'},
  {n:'Río de Janeiro', p:'Brasil', d:4, g:'Pan de Azúcar', f:'monos tití', j:'Ensayo de escola de samba: la pista se mueve al ritmo del surdo.'},
  {n:'Santa Cruz', p:'Bolivia', d:1, g:'llanos orientales', f:'perezosos', j:'Cruce de perezosos. Llegan antes que el trámite.'},
  {n:'Salar de Uyuni', p:'Bolivia', d:4, g:'el salar más grande del mundo', f:'flamencos', j:'Espejo de sal: tu kart se saca una selfie con su reflejo.'},
  {n:'La Paz', p:'Bolivia', d:3, g:'el Altiplano', f:'cholitas luchadoras', j:'A 3.600 metros el turbo respira por turnos.'},
  {n:'Cusco', p:'Perú', d:4, g:'Valle Sagrado', f:'alpacas con flequillo', j:'Alpaca en la pista. Cobra foto, propina y no le toques el flequillo.'},
  {n:'Lima', p:'Perú', d:2, g:'Costa Verde', f:'cevicheros', j:'Neblina limeña: el sol está de licencia sin goce de sueldo.'},
  {n:'Guayaquil', p:'Ecuador', d:0, g:'Malecón 2000', f:'iguanas del parque', j:'Las iguanas son inspectoras de tránsito con escamas.'},
  {n:'Quito', p:'Ecuador', d:2, g:'Mitad del Mundo', f:'colibríes', j:'Cruzás el Ecuador y el kart duda a qué hemisferio pagarle el peaje.'},
  {n:'Bogotá', p:'Colombia', d:2, g:'cerro de Monserrate', f:'vendedores de tinto', j:'Cuatro estaciones en un tramo. Traé paraguas, gafas y paciencia.'},
  {n:'Medellín', p:'Colombia', d:3, g:'Valle de Aburrá', f:'silleteros', j:'Feria de las Flores: si chocás, al menos chocás perfumado.'},
  {n:'Cartagena', p:'Colombia', d:0, g:'las murallas', f:'palenqueras', j:'La muralla pasó todas las auditorías desde 1600. Las calles, ninguna.'},
  {n:'Caracas', p:'Venezuela', d:2, g:'El Ávila', f:'guacamayas', j:'Guacamayas en vuelo: la única patrulla aérea que canta.'},
  {n:'Ciudad de Panamá', p:'Panamá', d:0, g:'Canal de Panamá', f:'portacontenedores', j:'Esclusa abierta. Esperás turno detrás de un barco de 300 metros.'},
  {n:'San José', p:'Costa Rica', d:4, g:'Volcán Arenal', f:'perezosos de tres dedos', j:'Pura vida: hasta las multas vienen con una sonrisa.'},
  {n:'Managua', p:'Nicaragua', d:3, g:'Lago Xolotlán', f:'volcanes humeantes', j:'Dirección local: de donde fue el arbolito, dos cuadras al lago.'},
  {n:'Tegucigalpa', p:'Honduras', d:1, g:'Cerro El Picacho', f:'baleaderas', j:'Puesto de baleadas en plena recta. Frenar es obligatorio, moralmente.'},
  {n:'San Salvador', p:'El Salvador', d:2, g:'Volcán de San Salvador', f:'pupuseras', j:'Surfistas cruzando. Usan la tabla de alerón.'},
  {n:'Antigua', p:'Guatemala', d:4, g:'Volcán de Agua', f:'quetzales', j:'Empedrado colonial: masaje gratis para la suspensión.'},
  {n:'Cancún', p:'México', d:4, g:'arrecife del Caribe', f:'tortugas marinas', j:'Temporada de tortugas: el tramo se corre en puntas de pie.'},
  {n:'Ciudad de México', p:'México', d:2, g:'Popocatépetl e Iztaccíhuatl', f:'trajineras', j:'Tráfico en Periférico: te venden un elote antes de la segunda marcha.'},
  {n:'Guadalajara', p:'México', d:1, g:'Barranca de Huentitán', f:'mariachis', j:'Cada curva con mariachi. La última, con serenata.'},
  {n:'Monterrey', p:'México', d:3, g:'Cerro de la Silla', f:'parrilleros', j:'A 40 grados el asfalto también hace carne asada.'},
  {n:'San Antonio', p:'Estados Unidos', d:1, g:'River Walk', f:'armadillos', j:'Armadillo en la pista: viene blindado de fábrica.'},
  {n:'Nueva Orleans', p:'Estados Unidos', d:0, g:'Delta del Misisipi', f:'caimanes del pantano', j:'Desfile de carnaval: te tiran collares, ojo con el volante.'},
  {n:'Atlanta', p:'Estados Unidos', d:3, g:'autopista de 14 carriles', f:'conductores con café gigante', j:'Catorce carriles y todos quieren la misma salida.'},
  {n:'Washington D. C.', p:'Estados Unidos', d:2, g:'Río Potomac', f:'ardillas del parque', j:'Las ardillas hacen más reuniones por minuto que el Congreso.'},
  {n:'Nueva York', p:'Estados Unidos', d:2, g:'Puente de Brooklyn', f:'palomas con actitud', j:'Un taxi te cedió el paso. Error del sistema, reiniciando.'},
  {n:'Puerto de Newark', p:'Estados Unidos', d:0, g:'Atlántico Norte', f:'estibadores', j:'Último ferry: el que llega tarde cruza el Atlántico remando.'},
  {n:'Islas Azores', p:'Portugal', d:4, g:'volcanes en medio del mar', f:'vacas con vista al mar', j:'Las vacas tienen mejor vista que el hotel cinco estrellas.'},
  {n:'Lisboa', p:'Portugal', d:0, g:'Río Tajo', f:'tranvía 28', j:'Tranvía en subida: lo empujás o esperás un fado completo.'},
  {n:'Madrid', p:'España', d:2, g:'Puerta del Sol', f:'turistas con abanico', j:'Siesta: el carril central cierra de 14 a 17.'},
  {n:'Barcelona', p:'España', d:0, g:'Sagrada Familia', f:'castellers', j:'Obra en curso desde 1882. La obra eterna de la Patagonia se siente joven.'},
  {n:'Burdeos', p:'Francia', d:4, g:'viñedos del Garona', f:'catadores', j:'Los catadores califican tu derrape: notas de goma y roble.'},
  {n:'París', p:'Francia', d:2, g:'Torre Eiffel', f:'panaderos en bicicleta', j:'Huelga de semáforos: todos en verde por solidaridad.'},
  {n:'Bruselas', p:'Bélgica', d:1, g:'Atomium', f:'vendedores de gofres', j:'Normativa europea: 400 páginas sobre el tamaño del cono.'},
  {n:'Ámsterdam', p:'Países Bajos', d:3, g:'canales', f:'diez mil bicicletas', j:'Sos el único con motor y todos te miran mal.'},
  {n:'Berlín', p:'Alemania', d:3, g:'Puerta de Brandeburgo', f:'DJ de turno', j:'El club abrió el jueves. La pista late a 130 BPM.'},
  {n:'Varsovia', p:'Polonia', d:2, g:'Río Vístula', f:'abuelas con pierogi', j:'Ciudad reconstruida ladrillo por ladrillo. Los baches también.'},
  {n:'Riga', p:'Letonia', d:0, g:'Mar Báltico', f:'buscadores de ámbar', j:'Ámbar en la playa: las fichas de este tramo brillan solas.'},
  {n:'San Petersburgo', p:'Rusia', d:0, g:'Río Nevá', f:'puentes levadizos', j:'Los puentes se levantan a la una. Si llegás tarde, dormís en la isla.'},
  {n:'Moscú', p:'Rusia', d:4, g:'Plaza Roja', f:'nieve hasta las rodillas', j:'El kart pide gorro con orejeras y un té bien caliente.'}
];

// Posición en la línea para un nivel de la ruta (nivel 0 = ciudad de partida).
function rutaParada(inicio, nivel){
  const total=inicio+nivel;
  return {ciudad:CIUDADES[total%CIUDADES.length], indice:total%CIUDADES.length, vuelta:Math.floor(total/CIUDADES.length)+1, etapa:nivel+1};
}

// Curva de dificultad: sube rápido al principio y luego casi imperceptible,
// sin techo duro, así la ruta se puede jugar casi sin fin.
function rutaDificultad(nivel){
  const n=Math.max(0,nivel);
  return {
    filas:Math.min(18,Math.floor(n/2)),                 // tramos más largos
    separacion:1-Math.min(.18,n*.006),                  // obstáculos más juntos
    dobles:Math.min(.45,n*.015),                        // más carriles bloqueados
    velocidad:Math.round(64*(1-Math.exp(-n/30)))         // velocidad extra suave
  };
}

function rutaSemilla(inicio,nivel){return 7919+((inicio+nivel)%CIUDADES.length)*131+nivel*17;}
