'use strict';

// Capa de anuncios. En la app nativa (Capacitor + @capacitor-community/admob)
// muestra anuncios de AdMob. En el navegador no hay AdMob: los métodos
// devuelven false y el juego sigue sin anuncios (o con el patrocinio directo
// de patrocinio.js).
//
// Reglas de colocación (pensadas para cumplir las políticas de AdMob y no
// matar las ganas de reintentar):
// · Recompensado: solo si el jugador lo elige ("Ver anuncio y seguir").
// · Intersticial: solo al pasar de nivel, con tope de frecuencia.
// · Nunca en el botón Reintentar, nunca en medio de la carrera.
const Anuncios = (() => {
  const cfg = window.ANUNCIOS_CONFIG || {};
  const cap = window.Capacitor;
  const nativo = !!(cap && cap.isNativePlatform && cap.isNativePlatform());
  const plataforma = nativo ? cap.getPlatform() : 'web';
  let admob = null, listo = false, ultimoIntersticial = 0, nivelesDesdeAnuncio = 0;

  function plugin() {
    if (!nativo) return null;
    return (cap.Plugins && cap.Plugins.AdMob) || (cap.registerPlugin ? cap.registerPlugin('AdMob') : null);
  }
  function ids() { return cfg[plataforma] || {}; }

  async function iniciar() {
    admob = plugin();
    if (!admob) return false;
    try {
      await admob.initialize({ initializeForTesting: !!cfg.pruebas });
      // iOS: permiso de rastreo (ATT). Si lo niega, AdMob sirve anuncios no personalizados.
      if (plataforma === 'ios' && admob.trackingAuthorizationStatus) {
        const t = await admob.trackingAuthorizationStatus();
        if (t && t.status === 'notDetermined') await admob.requestTrackingAuthorization();
      }
      // Consentimiento GDPR/UMP para usuarios de Europa (obligatorio para AdMob).
      if (admob.requestConsentInfo) {
        const c = await admob.requestConsentInfo();
        if (c && c.isConsentFormAvailable && c.status === 'REQUIRED') await admob.showConsentForm();
      }
      listo = true;
      precargar();
    } catch (e) { listo = false; }
    return listo;
  }

  let recompensadoCargado = null, intersticialCargado = null;
  function precargar() {
    if (!listo) return;
    if (!recompensadoCargado && ids().recompensado) {
      recompensadoCargado = admob.prepareRewardVideoAd({ adId: ids().recompensado, isTesting: !!cfg.pruebas })
        .then(() => true).catch(() => { recompensadoCargado = null; return false; });
    }
    if (!intersticialCargado && ids().intersticial) {
      intersticialCargado = admob.prepareInterstitial({ adId: ids().intersticial, isTesting: !!cfg.pruebas })
        .then(() => true).catch(() => { intersticialCargado = null; return false; });
    }
  }

  // Devuelve true solo si el jugador miró el anuncio hasta ganar la recompensa.
  async function recompensa() {
    if (!listo) return false;
    const cargado = recompensadoCargado ? await recompensadoCargado : false;
    recompensadoCargado = null;
    if (!cargado) { precargar(); return false; }
    let gano = false;
    const oyente = admob.addListener ? await admob.addListener('onRewardedVideoAdReward', () => { gano = true; }) : null;
    try {
      const item = await admob.showRewardVideoAd();
      if (item && (item.amount > 0 || item.type)) gano = true;
    } catch (e) { /* cerrado o fallido */ }
    if (oyente && oyente.remove) oyente.remove();
    ultimoIntersticial = Date.now(); // no encadenar otro anuncio enseguida
    precargar();
    return gano;
  }

  // Llamar cuando el jugador gana un nivel y pasa al siguiente.
  async function alPasarNivel(nivel) {
    nivelesDesdeAnuncio++;
    if (!listo || nivel < (cfg.nivelesSinAnuncios ?? 2)) return false;
    if (nivelesDesdeAnuncio < (cfg.intersticialCadaNiveles ?? 3)) return false;
    if (Date.now() - ultimoIntersticial < (cfg.intersticialMinSegundos ?? 150) * 1000) return false;
    const cargado = intersticialCargado ? await intersticialCargado : false;
    intersticialCargado = null;
    if (!cargado) { precargar(); return false; }
    try { await admob.showInterstitial(); } catch (e) { precargar(); return false; }
    ultimoIntersticial = Date.now(); nivelesDesdeAnuncio = 0;
    precargar();
    return true;
  }

  return {
    nativo, plataforma, iniciar, recompensa, alPasarNivel,
    get disponible() { return listo; },
    revivirPorCarrera: cfg.revivirPorCarrera ?? 1
  };
})();
Anuncios.iniciar();
