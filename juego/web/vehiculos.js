'use strict';

// Vehículos 4, 5 y 6 del garaje (los 0 a 3 están en rail.js).
// Todos se pintan con los colores del piloto (SIGNATURE_KARTS[piloto].colors)
// y llevan su número, así cada personaje tiene su versión de los 7 vehículos.
// Ejes: el frente mira a -z, la cola a +z, el piso es y=0.
// Devuelve el asiento en coordenadas del vehículo; rail.js monta ahí al piloto,
// que siempre se dibuja más grande que el vehículo.

// Escala del vehículo y del piloto montado. Con estos valores el piloto
// queda más alto que el vehículo en todos los modelos.
const RIDE_SCALE = .86;
const RIDER_SCALE = 1.72;

function themeColors(pilot){
  const spec = (typeof SIGNATURE_KARTS !== 'undefined' && SIGNATURE_KARTS[pilot]) || {colors:[0xff7849,0xffd975]};
  return spec.colors;
}

function buildRideVehicle(parent, type, pilot, {T, ell, box, round, pipe, sign}){
  const [body, trim] = themeColors(pilot);
  const ink = 0x302b46, rubber = 0x262437, steel = 0x9aa0b6, white = 0xfff5db;
  const wheels = [], thrust = new T.Group();
  parent.add(thrust);
  const badge = String(pilot + 31);

  function tire(x, y, z, r, width){
    const t = new T.Group(); parent.add(t); t.position.set(x, y, z);
    pipe(t, 0, 0, 0, r, width, rubber, 'x', 'rubber');
    for (const side of [-1, 1]) pipe(t, side*width*.52, 0, 0, r*.55, .03, trim, 'x', 'metal');
    for (let i = 0; i < 6; i++){
      const a = i*Math.PI/3;
      const spoke = box(t, 0, Math.cos(a)*(r-.01), Math.sin(a)*(r-.01), width*.98, .06, .11, 0x34304e);
      spoke.rotation.x = a;
    }
    wheels.push(t);
    return t;
  }
  function flame(x, y, z, r){
    ell(thrust, x, y, z+.30, r*.8, r*.8, .5, trim, 'light');
    ell(thrust, x, y, z+.52, r*.5, r*.5, .3, 0xffffff, 'light');
  }

  if (type === 4){
    // Patineta Cohete: tabla larga, manubrio de monopatín y un cohete atrás.
    round(parent, 0, .32, 0, .96, .12, 2.55, .05, body, 'metal');
    box(parent, 0, .385, .05, .72, .014, 2.05, ink);
    for (const z of [-.55, .1, .75]) box(parent, 0, .395, z, .74, .012, .09, trim, 'light');
    for (const z of [-1.28, 1.28]) ell(parent, 0, .36, z, .47, .07, .16, body, 'metal');
    for (const z of [-.86, .86]){
      box(parent, 0, .2, z, .86, .07, .14, steel, 'metal');
      for (const x of [-.44, .44]) tire(x, .17, z, .17, .16);
    }
    pipe(parent, 0, .92, -1.02, .045, 1.1, steel, 'y', 'metal');
    pipe(parent, 0, 1.46, -1.02, .04, .74, steel, 'x', 'metal');
    for (const x of [-.39, .39]) pipe(parent, x, 1.46, -1.02, .055, .16, ink, 'x', 'rubber');
    ell(parent, 0, 1.18, -1.06, .19, .16, .05, white, 'light');
    pipe(parent, 0, .62, 1.12, .21, .78, trim, 'z', 'metal');
    ell(parent, 0, .62, .72, .21, .21, .16, body, 'metal');
    pipe(parent, 0, .62, 1.55, .15, .14, steel, 'z', 'metal');
    for (const side of [-1, 1]){
      const fin = box(parent, side*.27, .62, 1.3, .3, .05, .3, body, 'metal');
      fin.rotation.z = side*.3;
    }
    flame(0, .62, 1.55, .17);
    sign(parent, badge, 0, .62, 1.635, .3, .16, trim, ink, 0);
    sign(parent, badge, 0, 1.18, -1.115, .3, .16, ink, white, Math.PI);
    return {wheels, seat:[0, .66, .2], hover:false, thrust, height:1.55};
  }

  if (type === 5){
    // Cohete de Feria: flota, tiene aletas, anillos y una montura arriba.
    ell(parent, 0, .7, .05, .58, .52, 1.6, body, 'metal');
    ell(parent, 0, .7, -1.42, .38, .36, .48, trim, 'metal');
    ell(parent, 0, .7, -1.86, .12, .12, .12, white, 'light');
    for (const z of [-.7, .5]) pipe(parent, 0, .7, z, .6, .08, trim, 'z', 'metal');
    for (const side of [-1, 1]){
      ell(parent, side*.42, .86, -.82, .12, .12, .06, white, 'light');
      const fin = round(parent, side*.66, .48, 1.08, .52, .07, .62, .03, trim, 'metal');
      fin.rotation.z = side*.42;
    }
    round(parent, 0, 1.2, 1.12, .07, .52, .6, .03, trim, 'metal');
    pipe(parent, 0, .7, 1.62, .32, .24, steel, 'z', 'metal');
    pipe(parent, 0, .7, 1.74, .22, .06, ink, 'z');
    round(parent, 0, 1.18, .1, .56, .11, .76, .05, ink);
    for (const side of [-1, 1]) pipe(parent, side*.31, 1.18, -.34, .035, .3, steel, 'x', 'metal');
    flame(0, .7, 1.72, .26);
    sign(parent, badge, 0, .7, -1.94, .32, .17, ink, white, Math.PI);
    sign(parent, badge, 0, 1.2, 1.43, .3, .16, ink, trim, 0);
    return {wheels, seat:[0, 1.3, .1], hover:true, thrust, height:1.6};
  }

  // type 6 · Toro Mecánico: montura de feria con cuernos, patas con ruedas y cola de resorte.
  ell(parent, 0, .88, .12, .62, .5, 1.05, body, 'metal');
  ell(parent, 0, .78, .2, .5, .34, .8, trim, 'metal');
  ell(parent, 0, 1.08, -1.0, .4, .35, .44, body, 'metal');
  ell(parent, 0, .97, -1.37, .3, .21, .17, trim, 'metal');
  for (const side of [-1, 1]){
    const horn = ell(parent, side*.48, 1.36, -1.02, .34, .075, .075, white, 'metal');
    horn.rotation.z = side*.5;
    ell(parent, side*.77, 1.5, -1.02, .07, .07, .07, trim, 'light');
    ell(parent, side*.19, 1.17, -1.36, .065, .065, .035, white, 'light');
    ell(parent, side*.19, 1.17, -1.39, .03, .03, .02, ink);
    ell(parent, side*.4, 1.2, -.88, .14, .06, .1, body, 'metal');
    for (const z of [-.6, .74]){
      pipe(parent, side*.44, .5, z, .085, .5, steel, 'y', 'metal');
      tire(side*.44, .2, z, .2, .2);
    }
  }
  pipe(parent, 0, .95, -1.5, .12, .03, 0xffd36b, 'z', 'metal');
  for (let i = 0; i < 4; i++) ell(parent, 0, 1.0 + i*.09, 1.12 + i*.1, .06, .06, .06, i%2 ? trim : steel, 'metal');
  ell(parent, 0, 1.42, 1.5, .1, .12, .1, ink);
  round(parent, 0, 1.33, .16, .66, .13, .74, .06, ink);
  for (const side of [-1, 1]) box(parent, side*.34, 1.12, .16, .04, .4, .14, trim, 'metal');
  flame(-.18, .62, 1.0, .1); flame(.18, .62, 1.0, .1);
  sign(parent, badge, 0, .88, 1.17, .32, .17, ink, trim, 0);
  return {wheels, seat:[0, 1.36, .16], hover:false, thrust, height:1.55};
}
