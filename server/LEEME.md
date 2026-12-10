# Servidor de NeuroVisor (Cloudflare Workers)

Cuentas de médicos (Lite / PRO) y la red entrenada de puntas de NeuroVisor PRO (desde la v3.12).

## Qué hay acá

| Archivo | Qué hace |
|---|---|
| `index.js` | El servidor: entrar con correo y código, ver el plan, analizar tramos con la red, página de administración (`/api/admin/...`). |
| `red.js` | El cálculo de la red (el mismo de NeuroVisor v3.11). **Los pesos no están en este repositorio**: se cargan en la base D1. |
| `../public/admin.html` | Página `/admin` para crear cuentas, pasar a Lite o PRO, desactivar, cambiar códigos y ver el uso. |
| `pruebas/` | Pruebas sin internet: base D1 imitada con SQLite (`node:sqlite`, Node 22 o más). |

Bases D1 (en `wrangler.jsonc`): `neurovisor` para producción (rama `main`) y `neurovisor-pruebas` para las vistas previas
de las otras ramas. Nunca se mezclan.

## Cómo funciona

- El administrador crea la cuenta en `/admin` y le pasa al médico su correo y el código (`NV-XXXX-XXXX-XXXX-XXXX`).
  El código se muestra una sola vez; en la base queda solo su huella (SHA-256).
- El visor PRO entra con correo y código y recibe una sesión de 60 días que se renueva sola mientras se usa.
- Cada tramo que manda el visor (19 canales × 64 s a 128 Hz, en números sin unidades, sin nombre ni fechas) se analiza
  en memoria y se descarta. Antes de cada tramo se vuelve a leer la cuenta: si se pasa a Lite, se desactiva o vence,
  deja de funcionar en el acto.
- Se anota solo cuántos segundos de EEG se analizaron por cuenta y por día (para el límite diario y para el panel).
- Los registros de Cloudflare guardan solo los errores del servidor, no los encabezados (que llevan el token y la clave).

## Qué visor le habla a este servidor

| Visor | Qué hace con el servidor |
|---|---|
| **Básico** (Lite, `lite.html`) | Nada. No tiene detector automático ni botón de cuenta y no se conecta a internet. Desde la 3.14.1 el detector ni siquiera viene en el archivo. Muestra «el diagnóstico lo hace el médico». |
| **PRO** 3.12, 3.13, 3.14 y 3.14.1 (`index.html`) | Entra con cuenta (`/api/entrar`), comprueba la cuenta al abrir (`/api/yo`) y manda los tramos a la red (`/api/red`). Mismo lenguaje en todas: el servidor no cambia entre versiones. |

- Desde la 3.14.1 el visor anota su versión en el nombre del equipo, así que en `/admin`, columna «Equipos», se ve
  qué versión usa cada médico (por ejemplo `Chrome · Windows · NeuroVisor 3.14.1`).
- El servidor no rechaza versiones viejas: una PRO 3.12 sigue funcionando (decisión del dueño, 2026-12-10). La 3.12
  tiene un error de lectura a 200/250/500 Hz que se corrigió en la 3.13; conviene que los médicos actualicen.

## Puesta en marcha (una sola vez por base)

1. Plan **Workers Paid** (5 USD/mes) en Cloudflare: el plan gratis corta cada pedido a los 10 ms de CPU y la red
   necesita unos 300-450 ms por tramo.
2. Crear las tablas y la clave de administrador (lo hace Claude con el conector de Cloudflare, o a mano con el SQL de
   `ESQUEMA` en `index.js` y `INSERT INTO ajustes (clave, valor) VALUES ('admin_hash', '<sha256 de "admin:" + clave>')`).
3. Cargar la red: `curl -X PUT --data-binary @spikenet-w.js -H "X-Admin-Clave: ADM-..." https://<servidor>/api/admin/modelo`
   (el archivo `spikenet-w.js` está en la copia privada del visor, `src/spikenet-w.js`).
4. Entrar a `/admin`, cambiar la clave de administrador y crear las cuentas.

## Pruebas

```
node server/pruebas/probar-servidor.mjs <spikenet-w.js> [<spikenet.js de v3.11>]   # 41 pruebas, red bit a bit igual a v3.11
node server/pruebas/probar-admin.mjs server -                                    # 14 pruebas de la página /admin
node server/pruebas/probar-visor.mjs <PRO-v3.11.html> <PRO-nueva.html> <Basico-nuevo.html> <spikenet-w.js> <edf>...
                                                                                 # 52 pruebas (con 10 EEG): visor ↔ servidor
```

`probar-visor.mjs` abre el visor de verdad en Chromium (Playwright) y le hace hablar con este servidor dentro del mismo
proceso, sin internet. Revisa: el Básico sin detector ni pedidos a internet; la PRO bloqueada sin cuenta; entrar con
código mal y bien escrito; los candidatos de la red idénticos a una PRO 3.11 con la red adentro; el límite de horas;
sin internet; cuenta desactivada; recargar con la sesión guardada y la gracia de 3 días. Los dos HTML de la PRO y los
pesos están solo en la copia privada del visor. Con la computadora muy cargada puede vencer una espera de 30 s; en ese
caso, repetirla sola.

## Lo que NO resuelve

- El resto del detector (crisis por reglas, filtro IFCN y de artefactos), los patrones y el sueño siguen dentro del
  HTML de la PRO. Una cuenta Lite que abra la PRO podría correrlos desde la consola del navegador; la red no.
  (El Básico ya no los lleva desde la 3.14.1.)
- Las demás funciones PRO se bloquean en el navegador: alguien con conocimientos puede destrabarlas. Lo único que no se
  puede destrabar es la red, porque decide el servidor.
- No cobra: el pago (PayPal) y el alta automática de cuentas son otro paso.
- Este repositorio es público: el código del servidor y la arquitectura de la red se ven; los pesos no.
- Quien tenga una cuenta PRO podría intentar copiar la red mandándole muchos tramos; lo limita el tope de horas por día.
