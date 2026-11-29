# Gran Carrera · Distrito Caos — cómo publicarlo gratis con anuncios

Esta carpeta es la **edición para tiendas** del juego. Sale de la versión
`Gran_Carrera_Cinco_Circuitos` de tu carpeta Descargas, con estos cambios:

| Cambio | Por qué |
|---|---|
| Se quitaron las texturas fotográficas de caras reales (Trump, Maduro, Musk, Taylor Swift, Mbappé, Vinícius, Bizarrap y otras) y se regeneraron los 40 retratos con las caras de ficción del propio modelo 3D. | La licencia CC BY-SA de una foto cubre el derecho de autor del **fotógrafo**, no el derecho de imagen de la **persona**. En una app que gana dinero con anuncios, eso es motivo de rechazo en Google Play y App Store, y abre la puerta a un reclamo legal. Los apodos y el humor siguen. |
| **Ruta Mundial**: 55 ciudades en una sola línea, de Ushuaia a Moscú. El jugador elige la ciudad de salida y avanza en orden. Al llegar a Moscú empieza la Vuelta 2, y así sigue. | Pedido del proyecto: ciudades en línea desde donde el jugador quiera y niveles casi infinitos. |
| Cada ciudad tiene su accidente geográfico, su fauna o su gente y su propio cartel satírico. | Identidad regional. Los chistes apuntan a trámites, tráfico y costumbres, no a grupos de personas. |
| Dificultad que sube de a poco: tramos más largos, obstáculos más juntos, más carriles cerrados y algo más de velocidad. Sube rápido en las primeras 20 etapas y después casi no se nota. | Que se sienta más difícil sin que el jugador lo note como un muro. |
| Cada uno de los 20 pilotos tiene dichos propios al ganar y al perder. | Personalidad y material para compartir. |
| Botón **Continuar ruta** con la etapa guardada y récord de etapa. | Motivo para volver mañana. |
| Desafíos de la Ruta Mundial con código `VL4`. | El amigo corre la misma etapa contra tu tiempo. |
| Anuncios de AdMob (solo en la app de Android e iPhone). | Ver la sección «Anuncios». |
| Páginas de privacidad y créditos. | Las dos tiendas exigen una política de privacidad si hay anuncios. La licencia CC BY-SA de una de las voces exige mostrar el crédito. |

El juego sigue siendo HTML y JavaScript sin compilación. `web/` es el juego.
`android/` e `ios/` son los proyectos nativos que genera Capacitor a partir de `web/`.

---

## 1. Antes de nada: dos cosas para confirmar

* **«ADB MOD»**: lo interpreto como tu cuenta de **AdMob** (la red de anuncios de Google para apps).
* **«Google Studio»**: lo interpreto como **Google Play Console** (la cuenta para publicar en Play Store). Si te referías a otra cosa, como Android Studio o Google AI Studio, avisá, porque cambia los pasos.

## 2. Qué se puede y qué no, sin vueltas

| Tienda | Cómo se empaqueta | Anuncios | Costo de cuenta | Qué necesitás |
|---|---|---|---|---|
| **Google Play** (Android) | Capacitor → `.aab` | AdMob, sí | USD 25, un solo pago | Android Studio en tu PC con Windows, o el workflow de GitHub incluido |
| **App Store** (iPhone/iPad) | Capacitor → Xcode | AdMob, sí | USD 99 por año | **Una Mac con Xcode**, o un servicio de compilación en la nube con Mac (Codemagic, GitHub Actions macOS). Desde Windows solo no se puede. |
| **Mac App Store** | La misma app de iPad, publicada también para Mac con chip Apple | AdMob: puede funcionar, **Google no lo garantiza** en Mac | Incluido en los USD 99 | Marcar la app como disponible en Mac en App Store Connect y probarla |
| **Microsoft Store** (Windows) | El sitio web publicado por HTTPS → PWABuilder → paquete `.msix` | **AdMob no existe para Windows.** Microsoft cerró su propio SDK de anuncios en 2020. | Gratis para cuentas individuales (verificalo al registrarte) | Publicar `web/` en un dominio propio con HTTPS |

Conclusión franca: **la plata de anuncios va a salir casi toda de Android e iPhone.**
En Windows y Mac conviene publicar igual, gratis y sin anuncios, como vidriera,
o con patrocinio directo (`web/patrocinio.js`, un cartel de un negocio que vos
le vendés a mano). Meter AdSense dentro de una app de escritorio va contra las
reglas de AdSense.

## 3. Anuncios: dónde aparecen y por qué ahí

Configuración en `web/anuncios-config.js`. Lógica en `web/anuncios.js`.

1. **Vida extra con anuncio recompensado.** Al perder todas las vidas aparece
   «▶ Ver anuncio y seguir (+1 ♥)». Solo si el jugador lo elige. Una vez por carrera.
   Es el formato que más paga y el que menos molesta.
2. **Pausa publicitaria al pasar de nivel.** Al tocar «Siguiente: Ciudad →»,
   como mucho un anuncio cada 3 niveles ganados y nunca antes de 150 segundos del anterior.
   Las primeras 2 etapas van sin anuncios para que el jugador se enganche primero.
3. **Nunca** en «Reintentar», nunca en medio de la carrera, nunca al abrir el juego.

Un anuncio en «Reintentar» corta las ganas de volver a intentar, que es justamente
lo que hace adictivo al juego. Google también penaliza los anuncios que aparecen
cuando el usuario espera otra cosa.

**No toques tus propios anuncios reales.** Google suspende cuentas de AdMob por eso.
Por defecto el juego usa los ID de prueba de Google, que no generan dinero ni riesgo.

## 4. Pasos en AdMob

1. En AdMob → Apps → **Agregar app**: creá una para Android y otra para iOS (todavía sin publicar).
2. En cada app creá dos bloques de anuncios: **Recompensado** e **Intersticial**.
3. Copiá los ID de los bloques (llevan `/`) en `web/anuncios-config.js` y cambiá `pruebas: true` por `pruebas: false` **solo para la versión que subís a la tienda**.
4. Copiá los ID de las apps (llevan `~`) en `admob-app-ids.json` y corré `npm run nativo:configurar`.
5. En AdMob → Privacidad y mensajes, creá el mensaje de **RGPD** (Europa) y el mensaje explicativo de **IDFA** (iPhone). El juego ya los muestra al abrir.
6. Cuando la app esté publicada, vinculala con su ficha de Play Store o App Store en AdMob.
7. Publicá un archivo `app-ads.txt` en la raíz del sitio web que pongas como «sitio del desarrollador» en las tiendas. AdMob te da el contenido exacto. Sin ese archivo los anuncios pagan menos.

## 5. Android paso a paso (desde tu PC con Windows)

```bash
cd juego
npm install
npm run android        # copia web/ al proyecto y abre Android Studio
```

En Android Studio: **Build → Generate Signed App Bundle**. Creá una clave de
subida y **guardala en dos lugares**. Si la perdés, no podés actualizar la app sin
pasar por el soporte de Google.

Alternativa sin Android Studio: cada push que toque `juego/` corre el workflow
**«Juego · compilar Android»** en GitHub Actions y deja un APK de prueba y un AAB
para descargar. Para que el AAB salga firmado, cargá en Settings → Secrets del
repositorio: `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`,
`ANDROID_KEY_ALIAS` y `ANDROID_KEY_PASSWORD`.

En Play Console:

* Las **cuentas personales nuevas** tienen que hacer una **prueba cerrada con al menos 12 personas durante 14 días seguidos** antes de poder publicar en producción. Conseguí esos 12 testers desde ya.
* Formularios obligatorios: **Seguridad de los datos** (declarar que AdMob recoge el ID de publicidad), **Contiene anuncios: Sí**, clasificación de contenido y **público objetivo: mayores de 13**. Si marcás que apunta a niños, entran las reglas de Familias y los anuncios quedan muy limitados.
* Política de privacidad: publicá `web/privacidad.html` (completá nombre, correo y fecha) y poné su URL.

## 6. iPhone y iPad

```bash
cd juego
npm install
npm run ios            # en una Mac: abre Xcode
```

En Xcode: elegí tu equipo de desarrollador (Signing & Capabilities), cambiá el
Bundle ID si querés, **Product → Archive → Distribute App**.

En App Store Connect: etiquetas de privacidad (identificador de publicidad,
datos de uso, ubicación aproximada por IP, todo usado para publicidad),
clasificación por edad y URL de la política de privacidad.
Para la Mac: en «Precios y disponibilidad», dejá activada la disponibilidad en
Mac con chip Apple y probala antes de anunciarlo.

## 7. Windows (Microsoft Store)

1. Publicá el contenido de `web/` en un dominio propio con HTTPS. Sugiero un proyecto
   separado de Cloudflare Pages, **no** dentro del sitio de EasyNeuRo: una app de
   juego y una consulta médica no deberían compartir dominio.
2. Entrá a pwabuilder.com, pegá la URL, elegí **Windows** y descargá el paquete.
3. Subilo en Partner Center. El juego ya funciona sin conexión gracias a `sw.js`.

## 8. Riesgos que siguen abiertos (leelos)

* **Personajes al límite.** Los 20 pilotos son arquetipos inventados con un solo rasgo que recuerda a un tipo de famoso (lista en `personajes-propuesta.md`). No hay nombres, caras, frases reales, camisetas con número ni escudos. Aun así, los más políticos («El Magnate del Muro», «El Profe del Ajuste», «El Patrón del Galpón») pueden hacer que un revisor rechace por **contenido político** o **suplantación**, sobre todo en Apple. Si pasa, la salida rápida es cambiarles el nombre y el rasgo.
* **Frases y voces.** Las frases de golpe, victoria y derrota están en `web/dichos.js` y son inventadas. La voz la pone la síntesis de voz del dispositivo, así que suena distinta en cada teléfono y puede no sonar si el teléfono no tiene voces en español o portugués.
* **Ficha de la tienda.** No uses nombres reales ni fotos de personas en el título, la descripción, las capturas ni las palabras clave. Ese sí es motivo de rechazo seguro.
* **Versión portátil.** `JUEGO.html` y `RALLY-PORTATIL.html` de tu PC **siguen teniendo las caras fotográficas**. No las subas a ninguna tienda ni las publiques.
* **Medición.** El juego todavía no mide cuántos reintentan, cuántos comparten ni cuántos destinatarios juegan. Sin eso no vas a saber si es viral. Es lo próximo que agregaría (Firebase Analytics, gratis).

## 9. Probar en el navegador

```bash
cd juego
npm run servir         # abre http://localhost:8080
```

En el navegador no hay anuncios (AdMob solo funciona dentro de la app). Todo lo demás se puede probar.
