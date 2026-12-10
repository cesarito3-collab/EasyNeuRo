// Prueba completa visor ↔ servidor, sin internet (desde NeuroVisor 3.14.1).
// El servidor (../index.js) corre en este mismo proceso con una base D1 imitada (SQLite) y el navegador (Chromium sin
// ventana, Playwright) le habla como si fuera https://easyneuro.cesarito3.workers.dev. Nada sale del equipo.
// Compara, con los mismos EEG, el detector de una PRO de referencia con la red adentro (v3.11) contra la PRO nueva (red en
// el servidor), y revisa que el Básico (Lite) no tenga detector ni se conecte a internet.
//
// uso: node server/pruebas/probar-visor.mjs <PRO-v3.11.html> <PRO-nueva.html> <Basico-nuevo.html> <spikenet-w.js> <edf>...
//   spikenet-w.js (los pesos) está solo en la copia privada del visor: nunca en este repositorio.
//   Necesita Node 22 o más y Playwright con Chromium.
import { createRequire } from "module";
import { pathToFileURL, fileURLToPath } from "url";
import { createHash } from "crypto";
import fs from "fs";
import path from "path";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const [proRef, proNueva, liteNueva, wFile, ...edfs] = process.argv.slice(2);
if (!edfs.length) {
  console.error("uso: node probar-visor.mjs <PRO-v3.11.html> <PRO-nueva.html> <Basico-nuevo.html> <spikenet-w.js> <edf>...");
  process.exit(2);
}
const aqui = path.dirname(fileURLToPath(import.meta.url));
const worker = (await import(pathToFileURL(path.join(aqui, "..", "index.js")))).default;
const { d1Local } = await import(pathToFileURL(path.join(aqui, "d1-local.mjs")));
const SRV = "https://easyneuro.cesarito3.workers.dev";
const env = { DB: d1Local(), ENTORNO: "prueba" };
let pasos = 0, fallas = 0;
const ok = (c, t) => {
  pasos++;
  if (!c) fallas++;
  console.log((c ? "  ok: " : "  FALLA: ") + t);
};
async function api(p, { method = "GET", body, admin, token } = {}) {
  const h = {};
  if (admin) h["X-Admin-Clave"] = admin;
  if (token) h.Authorization = "Bearer " + token;
  if (body !== undefined && typeof body !== "string") (h["Content-Type"] = "application/json"), (body = JSON.stringify(body));
  const r = await worker.fetch(new Request(SRV + p, { method, headers: h, body }), env);
  return { r, j: await r.json().catch(() => null) };
}
// ---------- servidor listo: tablas, administrador de prueba, red y dos cuentas ----------
await api("/api/admin/estado", { admin: "x" });
const ADM = "ADM-PRUEBA-0000-0000"; // solo existe en esta base de prueba en memoria
env.DB._db.prepare("INSERT INTO ajustes (clave, valor) VALUES ('admin_hash', ?)").run(createHash("sha256").update("admin:" + ADM).digest("hex"));
let q = await api("/api/admin/modelo", { method: "PUT", admin: ADM, body: fs.readFileSync(wFile, "utf8") });
ok(q.j?.ok, "red cargada en el servidor (" + q.j?.ver + ")");
const codPro = (await api("/api/admin/cuentas", { method: "POST", admin: ADM, body: { email: "pro@ejemplo.com", nombre: "Dr. Pro", plan: "pro", vence: "2099-12-31", limite_horas_dia: 50 } })).j.codigo;
const codLite = (await api("/api/admin/cuentas", { method: "POST", admin: ADM, body: { email: "lite@ejemplo.com", plan: "lite" } })).j.codigo;
const cuentaDe = async (email) => (await api("/api/admin/cuentas", { admin: ADM })).j.cuentas.find((c) => c.email === email);

// ---------- navegador: todo pedido al servidor pasa por acá; cualquier otro pedido a internet se corta y se anota ----------
const b = await chromium.launch();
const LOG = [], AFUERA = [];
let caido = false;
async function nueva(file) {
  const ctx = await b.newContext();
  const p = await ctx.newPage();
  p.errs = [];
  p.on("pageerror", (e) => p.errs.push(e.message));
  p.on("dialog", (d) => d.accept());
  await ctx.route(SRV + "/**", async (route) => {
    const rq = route.request(), u = new URL(rq.url());
    const body = rq.postDataBuffer();
    LOG.push({ path: u.pathname, method: rq.method(), bytes: body ? body.length : 0, headers: rq.headers(), body: body && body.length < 4000 ? body.toString() : "" });
    if (caido) return route.abort("internetdisconnected");
    const h = { ...rq.headers() };
    delete h["content-length"];
    const r = await worker.fetch(new Request(rq.url(), { method: rq.method(), headers: h, body: body && body.length ? body : undefined }), env);
    route.fulfill({ status: r.status, headers: Object.fromEntries(r.headers), body: Buffer.from(await r.arrayBuffer()) });
  });
  await ctx.route(/^https?:\/\//, (route) => (route.request().url().startsWith(SRV) ? route.fallback() : (AFUERA.push(route.request().url()), route.abort())));
  await ctx.addInitScript(() => {
    try {
      localStorage.setItem("nv.medAck", "true"); // aviso «no es dispositivo médico» ya leído
    } catch {}
  });
  await p.goto(pathToFileURL(file).href);
  await p.waitForFunction(() => typeof state !== "undefined" && typeof proNote === "function");
  await p.evaluate(() => document.querySelector("#medDlg")?.close());
  return p;
}
const abrir = async (p, f) => {
  await p.setInputFiles("#recordInput", f);
  await p.waitForFunction((n) => state.rec && state.rec.name && n.includes(state.rec.name.replace(/\.edf$/i, "")), f, { timeout: 120000 });
};
const detectar = (p) =>
  p.evaluate(async () => {
    $("detNet").checked = true;
    let error = null;
    try {
      await runDetector();
    } catch (e) {
      error = e.message;
    }
    return { error, info: $("detInfo").textContent, toast: $("toast").textContent, list: DET.list.map((d) => ({ type: d.type, t: d.t, ch: d.ch, z: d.z, net: d.net ?? null, art: d.art || "" })) };
  });
const entrar = async (p, email, cod) => {
  await p.click("#cuentaBtn");
  await p.fill("#nvcEmail", email);
  await p.fill("#nvcCodigo", cod);
  await p.click("#nvcEntrar");
  await p.waitForFunction(() => /Listo|Lite/.test(document.querySelector("#nvcStatus").textContent), null, { timeout: 15000 });
  const st = await p.evaluate(() => ({ status: $("nvcStatus").textContent, locked: PRO_LOCKED, btn: $("cuentaBtn").textContent }));
  await p.evaluate(() => document.querySelector("#cuentaDlg").close());
  return st;
};
const toastTras = async (p, accion) => {
  await p.evaluate(() => ($("toast").textContent = ""));
  await accion();
  await p.waitForTimeout(250);
  return p.evaluate(() => $("toast").textContent);
};

console.log("1. Básico (Lite): sin cuenta, sin internet, sin detector");
const pl = await nueva(liteNueva);
const l0 = await pl.evaluate(() => ({
  locked: PRO_LOCKED,
  cuenta: !!document.querySelector("#cuentaBtn"),
  nvRed: typeof nvRed,
  reglas: typeof runDetector,
  onda: typeof ondaOne,
  html: ["runDetector", "findSpikes", "ondaCtx", "SN_W64"].filter((w) => document.documentElement.outerHTML.includes(w)),
  ver: typeof NV_VERSION === "string" ? NV_VERSION : "",
  marca: document.querySelector(".brand-name")?.textContent || "",
  titulo: document.title,
  aviso: (document.querySelector(".med-note")?.textContent || "") + " " + (document.querySelector(".med-seal")?.textContent || ""),
}));
ok(l0.locked && !l0.cuenta && l0.nvRed === "undefined", "Básico bloqueado, sin botón de cuenta ni conexión con la red");
ok(l0.reglas === "undefined" && l0.onda === "undefined" && !l0.html.length, "Básico sin detector automático: ni reglas, ni forma de onda, ni red en el archivo" + (l0.html.length ? " (quedó " + l0.html.join(", ") + ")" : ""));
ok(/diagnóstico lo hace el médico/i.test(l0.aviso), "Básico: aviso «el diagnóstico lo hace el médico» a la vista");
ok(!l0.ver || (l0.marca.includes(l0.ver) && l0.titulo.includes(l0.ver)), `Básico: muestra su versión (${l0.ver || "sin versión"}) en la barra y en el título`);
await abrir(pl, edfs[0]);
let t = await toastTras(pl, () => pl.click("#detBtn"));
ok(/Disponible solo en la versión PRO/.test(t), "Básico: el botón Detector dice «" + t + "»");
t = await toastTras(pl, () => pl.keyboard.press("d"));
ok(/Disponible solo en la versión PRO/.test(t), "Básico: la tecla D dice lo mismo");
ok(LOG.length === 0 && AFUERA.length === 0, "Básico: ningún pedido a internet" + (AFUERA.length ? " (" + AFUERA.slice(0, 3).join(", ") + ")" : ""));
ok(pl.errs.length === 0, "Básico: sin errores de JavaScript " + pl.errs.join(" | "));

console.log("2. PRO sin cuenta");
LOG.length = 0;
const p = await nueva(proNueva);
const s0 = await p.evaluate(() => ({
  locked: PRO_LOCKED,
  btn: $("cuentaBtn").textContent,
  pesos: typeof SN_W64,
  fwd: typeof snForward,
  html: document.documentElement.outerHTML.includes("SN_W64"),
  ver: typeof NV_VERSION === "string" ? NV_VERSION : "",
  marca: document.querySelector(".brand-name")?.textContent || "",
  titulo: document.title,
}));
const VER = s0.ver;
ok(s0.locked && s0.btn === "Cuenta", "arranca bloqueada (como el Básico) con el botón «Cuenta»");
ok(s0.pesos === "undefined" && s0.fwd === "undefined" && !s0.html, "la red (pesos y cálculo) NO está en el archivo");
ok(!VER || (s0.marca.includes(VER) && s0.titulo.includes(VER)), `muestra su versión (${VER || "sin versión"}) en la barra y en el título`);
if (VER) {
  const lt = await p.evaluate(async () => {
    const h = await liteTemplate();
    return { largo: h.length, det: ["runDetector", "findSpikes", "ondaCtx"].filter((w) => h.includes(w)), ver: h.includes(NV_VERSION) };
  });
  ok(lt.largo > 100000 && !lt.det.length && lt.ver, "el Básico que lleva adentro la PRO (CD del paciente, Básico con marca) tampoco tiene detector");
}
ok(LOG.length === 0, "sin cuenta no hace ningún pedido al servidor");
await abrir(p, edfs[0]);
let d = await detectar(p);
ok(!d.error && d.list.length === 0 && /Cuenta/.test(d.toast), "sin cuenta el detector queda bloqueado y dice cómo entrar («" + d.toast + "»)");
ok(LOG.length === 0, "no mandó nada sin cuenta");

console.log("3. Cuenta Lite");
let st = await entrar(p, "lite@ejemplo.com", codLite);
ok(st.locked && st.btn === "Cuenta Lite", "Lite: PRO sigue bloqueado («" + st.status + "»)");
d = await detectar(p);
ok(d.list.length === 0 && LOG.filter((x) => x.path === "/api/red").length === 0, "Lite: detector bloqueado, ninguna señal enviada");
// alguien que destraba la interfaz a mano (consola del navegador): la red igual no responde, porque decide el servidor
await p.evaluate(() => {
  setProLocked(false);
  nvRedMotivo = () => null;
});
d = await detectar(p);
ok(d.error && /versión PRO/.test(d.error) && d.list.length === 0, "Lite con la interfaz destrabada a mano: el servidor se niega («" + d.error + "»)");
await p.evaluate(() => nvSalir());

console.log("4. Cuenta PRO: código mal escrito y bien");
await p.click("#cuentaBtn");
await p.fill("#nvcEmail", "pro@ejemplo.com");
await p.fill("#nvcCodigo", "NV-0000-0000-0000-0000");
await p.click("#nvcEntrar");
await p.waitForFunction(() => /incorrecto/.test($("nvcStatus").textContent));
ok(await p.evaluate(() => PRO_LOCKED), "código equivocado: «" + (await p.evaluate(() => $("nvcStatus").textContent)) + "»");
await p.evaluate(() => document.querySelector("#cuentaDlg").close());
LOG.length = 0;
st = await entrar(p, "PRO@ejemplo.com ", codPro.toLowerCase());
ok(!st.locked && st.btn === "PRO ✓", "PRO: se desbloquea («" + st.status + "»), con el correo y el código escritos distinto");
if (VER) {
  const c = await cuentaDe("pro@ejemplo.com");
  ok(String(c.equipos_txt || "").includes("NeuroVisor " + VER), `/admin ve qué versión usa el equipo («${c.equipos_txt}»)`);
  const ent = LOG.find((x) => x.path === "/api/entrar");
  ok(ent && !/correo|codigo/.test(Object.keys(ent.headers).join(" ")) && !/paciente|nombre/i.test(ent.body.replace(/"equipo":"[^"]*"/, "")), "al entrar solo viajan correo, código, equipo y versión");
}

console.log("5. Igual que la v3.11 en cada EEG (red en el servidor = red adentro)");
const pRef = await nueva(proRef);
await pRef.evaluate(() => setProLocked(false));
let totRed = 0, totBytes = 0;
for (const f of edfs) {
  LOG.length = 0;
  await abrir(p, f);
  await abrir(pRef, f);
  const t0 = Date.now();
  const a = await detectar(p);
  const ms = Date.now() - t0;
  const r = await detectar(pRef);
  const reds = LOG.filter((x) => x.path === "/api/red");
  totRed += reds.length;
  totBytes += reds.reduce((s, x) => s + x.bytes, 0);
  const mismo = !a.error && a.list.length === r.list.length && a.list.every((x, i) => x.type === r.list[i].type && x.t === r.list[i].t && x.ch === r.list[i].ch && Math.abs(x.z - r.list[i].z) < 1e-9 && x.art === r.list[i].art);
  const nNet = a.list.filter((x) => x.net !== null).length;
  ok(mismo, `${path.basename(f)}: ${a.list.length} candidatos (${nNet} de la red) idénticos a la referencia; ${reds.length} tramos, ${(reds.reduce((s, x) => s + x.bytes, 0) / 1e6).toFixed(1)} MB, ${(ms / 1000).toFixed(1)} s${a.error ? " ERROR " + a.error : ""}${mismo ? "" : " (referencia: " + r.list.length + ")"}`);
  const raro = reds.find((x) => (x.bytes - 12) % (19 * 4) !== 0 || Object.keys(x.headers).some((k) => /cookie|x-/.test(k)));
  ok(!raro, "  cada tramo es solo la señal (19 canales × muestras, sin encabezados extra)");
}
console.log(`   total: ${totRed} tramos, ${(totBytes / 1e6).toFixed(1)} MB enviados`);

console.log("6. Sin marcar la red: no se manda nada");
LOG.length = 0;
const sinRed = await p.evaluate(async () => {
  $("detNet").checked = false;
  await runDetector();
  return DET.list.length;
});
ok(LOG.length === 0, `detector por reglas en la PRO: ${sinRed} candidatos, 0 pedidos al servidor`);

console.log("7. Límite de horas por día");
const idPro = (await cuentaDe("pro@ejemplo.com")).id;
await api(`/api/admin/cuentas/${idPro}`, { method: "POST", admin: ADM, body: { limite_horas_dia: 0.05 } });
await abrir(p, edfs[0]);
LOG.length = 0;
d = await detectar(p);
const nTram = LOG.filter((x) => x.path === "/api/red").length;
ok(d.error && /límite/.test(d.error) && nTram <= 6, `pasado el límite se corta y avisa, sin reintentar (${nTram} pedidos): ${d.error}`);
await api(`/api/admin/cuentas/${idPro}`, { method: "POST", admin: ADM, body: { limite_horas_dia: 50 } });

console.log("8. Sin internet");
caido = true;
LOG.length = 0;
const t1 = Date.now();
d = await detectar(p);
ok(d.error && /Sin conexión/.test(d.error), `sin internet avisa en ${((Date.now() - t1) / 1000).toFixed(1)} s: ${d.error}`);
ok(!(await p.evaluate(() => PRO_LOCKED)), "sin internet las demás funciones PRO siguen (gracia de 3 días)");
caido = false;

console.log("9. El administrador desactiva la cuenta");
await api(`/api/admin/cuentas/${idPro}`, { method: "POST", admin: ADM, body: { activa: false } });
d = await detectar(p);
const tras = await p.evaluate(() => ({ locked: PRO_LOCKED, btn: $("cuentaBtn").textContent, token: !!nvc.token }));
ok(d.error && /desactivada/.test(d.error) && tras.locked && !tras.token, "en el siguiente uso: avisa, borra la sesión y bloquea PRO (" + d.error + ")");

console.log("10. Recargar con sesión guardada");
await api(`/api/admin/cuentas/${idPro}`, { method: "POST", admin: ADM, body: { activa: true } });
const p2 = await nueva(proNueva);
st = await entrar(p2, "pro@ejemplo.com", codPro);
LOG.length = 0;
await p2.reload();
const listo2 = await p2
  .waitForFunction(() => typeof nvc !== "undefined" && nvc.visto > 0 && !PRO_LOCKED, null, { timeout: 60000 })
  .then(() => true)
  .catch(() => false);
if (!listo2) {
  const e2 = await p2.evaluate(() => ({ visto: typeof nvc !== "undefined" ? nvc.visto : null, token: typeof nvc !== "undefined" ? !!nvc.token : null, bloq: PRO_LOCKED, aviso: $("toast").textContent }));
  console.log("  (tras recargar: " + JSON.stringify(e2) + " | al entrar: " + JSON.stringify(st) + " | pedidos: " + LOG.map((x) => x.path).join(", ") + ")");
}
await p2.waitForTimeout(500);
ok(LOG.length === 1 && LOG[0].path === "/api/yo", "al abrir con sesión: un solo pedido (comprobar la cuenta), ninguna señal");
// la gracia: si la última comprobación fue hace más de 3 días y no hay internet, se bloquea
caido = true;
await p2.evaluate(() => {
  const g = JSON.parse(localStorage.getItem("nv.cuenta"));
  g.visto = Date.now() - 4 * 86400000;
  localStorage.setItem("nv.cuenta", JSON.stringify(g));
});
await p2.reload();
await p2.waitForFunction(() => typeof nvc !== "undefined");
await p2.waitForTimeout(800);
ok(await p2.evaluate(() => PRO_LOCKED), "más de 3 días sin comprobar y sin internet: PRO bloqueado");
caido = false;

ok(AFUERA.length === 0, "ningún pedido a otro lugar de internet" + (AFUERA.length ? " (" + AFUERA.slice(0, 3).join(", ") + ")" : ""));
const errs = [...p.errs, ...pRef.errs, ...p2.errs];
ok(errs.length === 0, "sin errores de JavaScript " + errs.join(" | "));
await b.close();
console.log(`\n${pasos - fallas}/${pasos} bien`);
process.exit(fallas ? 1 : 0);
