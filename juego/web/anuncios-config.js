'use strict';

// Configuración de anuncios. Los ID de abajo son los ID DE PRUEBA oficiales de
// Google AdMob: muestran anuncios de muestra y no generan dinero ni riesgo.
// Antes de publicar, reemplazalos por los ID de tus bloques de anuncios
// (AdMob → Apps → tu app → Bloques de anuncios) y cambiá pruebas a false.
// El ID de la APP (con ~) no va acá: va en AndroidManifest.xml e Info.plist
// (ver PUBLICAR.md).
window.ANUNCIOS_CONFIG = {
  pruebas: true,
  android: {
    recompensado: 'ca-app-pub-3940256099942544/5224354917',
    intersticial: 'ca-app-pub-3940256099942544/1033173712'
  },
  ios: {
    recompensado: 'ca-app-pub-3940256099942544/1712485313',
    intersticial: 'ca-app-pub-3940256099942544/4411468910'
  },
  // Pausa publicitaria al pasar de nivel: como mucho una cada N niveles ganados
  // y nunca antes de que pasen estos segundos desde la anterior.
  intersticialCadaNiveles: 3,
  intersticialMinSegundos: 150,
  // Primeros niveles sin anuncios, para que el jugador se enganche primero.
  nivelesSinAnuncios: 2,
  // Vidas que se pueden recuperar mirando un anuncio en una misma carrera.
  revivirPorCarrera: 1
};
