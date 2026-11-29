'use strict';

// Sculpting proportions follow the stable order of RUNNERS. Most measures
// multiply the base mesh dimensions; offsets and rotations are in local space.
const PILOT_PROFILES = [
  { // Rayo Guaraní · compact, rounded racer
    face:{width:1.03,height:.96,depth:.96,cheeks:1.04,jaw:.97,chin:.93,chinY:.013,doubleChin:.12},
    eyes:{spacing:1.03,y:.005,width:.97,aperture:.96,tilt:.04,iris:1.02,lid:.17,socket:.12},
    nose:{length:.79,width:.94,projection:.84,bridge:.79,hook:-.012,tip:1.01,flare:.86},
    brow:{weight:.87,angle:-.06,height:.004,arch:1.13},
    mouth:{width:1.03,y:.007,depth:.94,smile:.86,asymmetry:.008},
    ears:{size:.92,protrusion:.99},hair:{height:.93,width:1.04},folds:.10
  },
  { // Don Gambetín · tapered, triangular bridge, close chestnut beard
    face:{width:.98,height:1.03,depth:1.08,cheeks:.89,jaw:.83,chin:.89,chinY:-.009,doubleChin:.06},
    eyes:{spacing:.98,y:-.007,width:1.07,aperture:.64,tilt:-.10,iris:.75,lid:.50,socket:.40},
    nose:{length:1.32,width:.99,projection:1.45,bridge:.56,hook:.013,tip:.62,flare:1.25},
    brow:{weight:.94,angle:-.045,height:-.013,arch:.71},
    mouth:{width:1.12,y:-.014,depth:1.04,smile:.79,asymmetry:-.006},
    ears:{size:1.22,protrusion:1.17},hair:{height:1.13,width:.92},folds:.42
  },
  { // Don Brincolín · long wedge chin, lifted cheekbones and neat tall crest
    face:{width:.91,height:1.13,depth:1.02,cheeks:1.13,jaw:.98,chin:.74,chinY:-.032,doubleChin:0},
    eyes:{spacing:1.08,y:.013,width:1.11,aperture:.65,tilt:.14,iris:.74,lid:.42,socket:.31},
    nose:{length:1.11,width:.84,projection:1.18,bridge:.81,hook:.003,tip:.83,flare:1.11},
    brow:{weight:1.16,angle:.08,height:-.011,arch:1.39},
    mouth:{width:1.24,y:-.017,depth:1.08,smile:.98,asymmetry:.012},
    ears:{size:1.01,protrusion:.91},hair:{height:1.32,width:.95},folds:.27
  },
  { // Copete a Fondo · downturned nose, restless eyes and tall unruly locks
    face:{width:1.01,height:.98,depth:1.06,cheeks:.97,jaw:1.04,chin:1.07,chinY:-.003,doubleChin:.46},
    eyes:{spacing:.96,y:.009,width:.97,aperture:1.11,tilt:-.12,iris:.78,lid:.23,socket:.43},
    nose:{length:1.13,width:.92,projection:1.40,bridge:.89,hook:.053,tip:.88,flare:1.05},
    brow:{weight:1.45,angle:.12,height:.012,arch:1.55},
    mouth:{width:1.20,y:-.009,depth:1.05,smile:1.08,asymmetry:.017},
    ears:{size:.94,protrusion:.95},hair:{height:1.27,width:1.24},folds:.54
  },
  { // Fraile Rodante · pear-shaped jaw, silver wave and nose softened at the tip
    face:{width:1.08,height:1.05,depth:1.04,cheeks:1.07,jaw:1.14,chin:1.14,chinY:-.019,doubleChin:.82},
    eyes:{spacing:1.12,y:-.003,width:1.00,aperture:.62,tilt:-.11,iris:.78,lid:.76,socket:.43},
    nose:{length:1.18,width:1.17,projection:1.20,bridge:.96,hook:.030,tip:1.16,flare:1.09},
    brow:{weight:1.18,angle:-.13,height:.012,arch:1.29},
    mouth:{width:.91,y:-.010,depth:.98,smile:.34,asymmetry:.005},
    ears:{size:1.13,protrusion:1.02},hair:{height:1.18,width:1.17},folds:.85
  },
  { // Don Saluda · tall oval, straight narrow ridge and tidy side sweep
    face:{width:.91,height:1.12,depth:.96,cheeks:1.02,jaw:.88,chin:.86,chinY:-.019,doubleChin:.17},
    eyes:{spacing:1.08,y:-.002,width:1.15,aperture:.65,tilt:.11,iris:.82,lid:.41,socket:.20},
    nose:{length:1.26,width:.86,projection:1.04,bridge:.72,hook:.011,tip:.83,flare:.89},
    brow:{weight:1.22,angle:.13,height:-.011,arch:1.42},
    mouth:{width:1.19,y:-.020,depth:.94,smile:.88,asymmetry:.006},
    ears:{size:1.05,protrusion:1.01},hair:{height:1.04,width:.96},folds:.30
  },
  { // Café de Boxes · square jowls, prominent straight nose and shaded lids
    face:{width:1.06,height:1.08,depth:1.10,cheeks:.90,jaw:1.20,chin:1.18,chinY:-.026,doubleChin:.79},
    eyes:{spacing:.96,y:-.012,width:1.04,aperture:.47,tilt:.08,iris:.66,lid:.86,socket:.63},
    nose:{length:1.39,width:1.08,projection:1.27,bridge:1.19,hook:.038,tip:.98,flare:1.13},
    brow:{weight:1.63,angle:-.19,height:-.006,arch:.72},
    mouth:{width:.94,y:-.019,depth:1.11,smile:-.46,asymmetry:-.009},
    ears:{size:1.13,protrusion:1.09},hair:{height:.88,width:1.06},folds:.93
  },
  { // Tereré Turbo · lifted cheeks, youthful soft chin and groomed dark part
    face:{width:1.01,height:1.04,depth:1.00,cheeks:1.17,jaw:.92,chin:.89,chinY:-.005,doubleChin:.18},
    eyes:{spacing:1.00,y:.005,width:1.12,aperture:.63,tilt:.075,iris:.86,lid:.43,socket:.22},
    nose:{length:1.08,width:.91,projection:1.07,bridge:.83,hook:-.008,tip:1.01,flare:1.00},
    brow:{weight:1.28,angle:.04,height:.004,arch:1.27},
    mouth:{width:1.30,y:-.006,depth:1.00,smile:1.12,asymmetry:.007},
    ears:{size:.97,protrusion:1.00},hair:{height:1.20,width:1.01},folds:.22
  },
  { // Don Modo Avión · sharp shaded cheek, low grin and narrow long bridge
    face:{width:.90,height:1.17,depth:1.07,cheeks:.87,jaw:.84,chin:.86,chinY:-.025,doubleChin:.08},
    eyes:{spacing:1.03,y:.008,width:1.03,aperture:.82,tilt:.09,iris:.82,lid:.34,socket:.42},
    nose:{length:1.31,width:.88,projection:1.24,bridge:.82,hook:.010,tip:.92,flare:.99},
    brow:{weight:1.06,angle:-.08,height:.008,arch:1.16},
    mouth:{width:.96,y:-.018,depth:1.10,smile:.48,asymmetry:.021},
    ears:{size:.96,protrusion:1.03},hair:{height:1.10,width:.94},folds:.30
  },
  { // DJ Botonera · narrow face beneath the visor and long equipment silhouette
    face:{width:.88,height:1.10,depth:.91,cheeks:.85,jaw:.88,chin:1.00,chinY:-.018,doubleChin:.20},
    eyes:{spacing:1.03,y:.005,width:1.00,aperture:.73,tilt:-.02,iris:.79,lid:.39,socket:.29},
    nose:{length:1.18,width:.83,projection:1.10,bridge:.78,hook:-.003,tip:1.03,flare:.85},
    brow:{weight:.90,angle:-.05,height:.004,arch:.86},
    mouth:{width:1.01,y:-.024,depth:1.05,smile:.28,asymmetry:.017},
    ears:{size:1.01,protrusion:.95},hair:{height:.96,width:1.08},folds:.21
  },
  { // Banda Relámpago · wide low bridge, compact chin, sculpted cornrows
    face:{width:.98,height:1.11,depth:1.02,cheeks:1.20,jaw:.90,chin:.82,chinY:-.020,doubleChin:.05},
    eyes:{spacing:1.14,y:.007,width:1.06,aperture:.69,tilt:.08,iris:.85,lid:.40,socket:.28},
    nose:{length:.94,width:1.35,projection:.98,bridge:1.02,hook:-.011,tip:1.13,flare:1.50},
    brow:{weight:1.05,angle:.01,height:.006,arch:1.18},
    mouth:{width:1.32,y:-.019,depth:1.09,smile:1.24,asymmetry:.005},
    ears:{size:.91,protrusion:.88},hair:{height:.92,width:1.14},folds:.42
  },
  { // La Corista Dorada · pointed chin, slanted blue eyes and curled bangs
    face:{width:.86,height:1.12,depth:.93,cheeks:1.12,jaw:.79,chin:.74,chinY:-.023,doubleChin:0},
    eyes:{spacing:1.13,y:.014,width:1.18,aperture:.83,tilt:.21,iris:.95,lid:.34,socket:.13},
    nose:{length:.86,width:.73,projection:.88,bridge:.66,hook:-.020,tip:.76,flare:.82},
    brow:{weight:.69,angle:.10,height:.022,arch:1.28},
    mouth:{width:1.02,y:-.006,depth:1.08,smile:.89,asymmetry:-.007},
    ears:{size:.78,protrusion:.84},hair:{height:1.20,width:1.19},folds:.12
  },
  { // Capitán Cohetín · high forehead, thin smirk and heavy lower cheek
    face:{width:1.07,height:1.14,depth:1.08,cheeks:.94,jaw:1.07,chin:1.16,chinY:-.031,doubleChin:.57},
    eyes:{spacing:.97,y:-.019,width:1.02,aperture:.52,tilt:-.10,iris:.73,lid:.61,socket:.50},
    nose:{length:1.06,width:1.08,projection:1.16,bridge:1.04,hook:.018,tip:.98,flare:1.10},
    brow:{weight:.85,angle:.13,height:.022,arch:1.44},
    mouth:{width:.98,y:-.021,depth:.98,smile:.24,asymmetry:.025},
    ears:{size:1.04,protrusion:1.06},hair:{height:1.26,width:1.06},folds:.45
  },
  { // Conejo de la Costa · square beard, full lips and curved cheekbones
    face:{width:.97,height:1.10,depth:1.02,cheeks:1.10,jaw:1.02,chin:.92,chinY:-.015,doubleChin:.12},
    eyes:{spacing:1.15,y:-.006,width:1.08,aperture:.68,tilt:.03,iris:.86,lid:.41,socket:.25},
    nose:{length:1.01,width:1.12,projection:1.05,bridge:.91,hook:.023,tip:1.18,flare:1.21},
    brow:{weight:1.17,angle:-.065,height:.001,arch:.94},
    mouth:{width:1.13,y:-.013,depth:1.17,smile:.53,asymmetry:.010},
    ears:{size:.94,protrusion:.98},hair:{height:1.08,width:1.12},folds:.23
  },
  { // Sr. Rayachaski · rounded jaw, low broad nose and full dark hair
    face:{width:1.15,height:.96,depth:1.09,cheeks:1.22,jaw:1.17,chin:1.08,chinY:-.010,doubleChin:.73},
    eyes:{spacing:1.06,y:-.007,width:1.07,aperture:.61,tilt:-.14,iris:.75,lid:.64,socket:.39},
    nose:{length:1.07,width:1.32,projection:1.10,bridge:1.19,hook:.021,tip:1.07,flare:1.38},
    brow:{weight:1.38,angle:-.02,height:.004,arch:.93},
    mouth:{width:1.23,y:-.013,depth:1.13,smile:1.15,asymmetry:-.014},
    ears:{size:.94,protrusion:1.05},hair:{height:1.20,width:1.13},folds:.74
  },
  { // Don Barba Plata · drooping cheeks, silver fringe and relaxed wide smile
    face:{width:1.18,height:.99,depth:1.06,cheeks:1.26,jaw:1.14,chin:1.10,chinY:-.016,doubleChin:.88},
    eyes:{spacing:1.15,y:-.012,width:.98,aperture:.51,tilt:-.17,iris:.70,lid:.89,socket:.50},
    nose:{length:1.16,width:1.21,projection:1.06,bridge:1.07,hook:.034,tip:1.14,flare:1.24},
    brow:{weight:.88,angle:-.09,height:.005,arch:1.18},
    mouth:{width:1.19,y:-.018,depth:1.01,smile:.90,asymmetry:.011},
    ears:{size:1.30,protrusion:1.22},hair:{height:.87,width:1.15},folds:1
  },
  { // Conde Escarcha · narrow lips, small pale eyes and jutting lower chin
    face:{width:.90,height:1.15,depth:1.02,cheeks:.92,jaw:.94,chin:1.09,chinY:-.029,doubleChin:.29},
    eyes:{spacing:.90,y:.007,width:.93,aperture:.50,tilt:.055,iris:.68,lid:.72,socket:.56},
    nose:{length:1.34,width:.78,projection:1.13,bridge:.74,hook:.028,tip:.72,flare:.89},
    brow:{weight:.75,angle:-.13,height:.002,arch:.85},
    mouth:{width:.81,y:-.023,depth:.94,smile:-.37,asymmetry:-.004},
    ears:{size:1.12,protrusion:1.10},hair:{height:1.11,width:1.08},folds:.82
  },
  { // Bigote Manivela · broad lower face, curved moustache, heavy neck
    face:{width:1.16,height:1.02,depth:1.11,cheeks:1.18,jaw:1.23,chin:1.27,chinY:-.017,doubleChin:.97},
    eyes:{spacing:1.01,y:-.005,width:1.03,aperture:.59,tilt:-.06,iris:.76,lid:.65,socket:.47},
    nose:{length:1.10,width:1.20,projection:1.36,bridge:1.01,hook:.027,tip:1.26,flare:1.22},
    brow:{weight:1.37,angle:-.11,height:.004,arch:1.06},
    mouth:{width:.96,y:-.023,depth:1.09,smile:.72,asymmetry:.006},
    ears:{size:.95,protrusion:1.06},hair:{height:.96,width:1.13},folds:.65
  },
  { // Don Jopo Pato · deep neck folds, short-lidded eyes and slanted golden crest
    face:{width:1.14,height:1.11,depth:1.08,cheeks:1.06,jaw:1.18,chin:1.25,chinY:-.030,doubleChin:1},
    eyes:{spacing:.98,y:-.006,width:.94,aperture:.43,tilt:.11,iris:.64,lid:.93,socket:.62},
    nose:{length:1.13,width:.95,projection:1.25,bridge:.93,hook:.024,tip:.92,flare:1.01},
    brow:{weight:1.21,angle:-.10,height:.002,arch:1.41},
    mouth:{width:.89,y:-.014,depth:1.16,smile:.51,asymmetry:.021},
    ears:{size:1.08,protrusion:1.09},hair:{height:1.35,width:1.24},folds:1
  },
  { // Caparazón Exprés · wide smile, low nose and short textured curls
    face:{width:1.11,height:.98,depth:1.05,cheeks:1.15,jaw:1.03,chin:.91,chinY:.001,doubleChin:.09},
    eyes:{spacing:1.13,y:.006,width:1.08,aperture:.90,tilt:.12,iris:.92,lid:.24,socket:.23},
    nose:{length:.90,width:1.20,projection:1.13,bridge:.97,hook:-.012,tip:1.15,flare:1.26},
    brow:{weight:1.18,angle:.045,height:.012,arch:1.34},
    mouth:{width:1.26,y:-.011,depth:1.13,smile:1.27,asymmetry:.012},
    ears:{size:.96,protrusion:1.02},hair:{height:1.00,width:1.05},folds:.23
  }
];

// Las pilotos llevan una sonrisa más marcada y una mandíbula más fina.
if (typeof RUNNERS !== 'undefined') RUNNERS.forEach((runner, i) => {
  const p = PILOT_PROFILES[i];
  if (!runner.fem || !p) return;
  p.mouth = {...p.mouth, smile: Math.max(p.mouth?.smile ?? 1, 1.08)};
  p.face = {...p.face, jaw: Math.min(p.face?.jaw ?? 1, .88), doubleChin: 0, chin: Math.min(p.face?.chin ?? 1, .9)};
  p.brow = {...p.brow, weight: Math.min(p.brow?.weight ?? 1, .8)};
  p.folds = Math.min(p.folds ?? 0, .12);
});
