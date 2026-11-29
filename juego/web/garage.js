'use strict';

const GARAGE = [
  {name:'Fórmula Chispa', role:'Velocidad', ability:'Turbo', detail:'Más aceleración. El turbo es potente y dura poco.', speed:27, jump:570, cooldown:1.45, burst:.30, push:175, accent:'#ffc274'},
  {name:'Moto Volantín', role:'Saltos', ability:'Salto aéreo', detail:'Salta más alto. Usá el impulso en el aire para ganar altura.', speed:0, jump:619, cooldown:1.24, burst:.20, push:108, lift:305, accent:'#7bf6d8'},
  {name:'Camión Rompetramas', role:'Blindaje', ability:'Embestida', detail:'Una vida extra. La embestida dura más y atraviesa barricadas.', speed:-17, jump:574, armor:1, cooldown:1.9, burst:.44, push:130, accent:'#ff879e'},
  {name:'Planeador Cometa', role:'Flotación', ability:'Planeo', detail:'Cae más despacio. El impulso sostiene el planeo sobre los huecos.', speed:-8, jump:567, gravity:.82, cooldown:1.7, burst:.44, push:110, accent:'#caa8ff'},
  {name:'Patineta Cohete', role:'Reflejos', ability:'Chispazo', detail:'La más rápida en recta. El impulso es corto y se recarga enseguida.', speed:14, jump:585, cooldown:1.05, burst:.22, push:140, accent:'#ffd36b', base2d:0},
  {name:'Cohete de Feria', role:'Turbo largo', ability:'Despegue', detail:'Flota sobre la pista. El impulso dura el doble, pero tarda en volver.', speed:4, jump:560, gravity:.9, cooldown:2.15, burst:.56, push:120, accent:'#ff8bd1', base2d:3},
  {name:'Toro Mecánico', role:'Corcoveo', ability:'Corcovo', detail:'Salta como toro de feria y aguanta un golpe más. Arranca más lento.', speed:-12, jump:640, armor:1, cooldown:1.6, burst:.32, push:150, lift:220, accent:'#ff9b5c', base2d:2}
];
const CLASSIC_HANDLING = {name:'Clásico',ability:'Impulso',speed:0,jump:570,cooldown:1.6,burst:.28,push:150,accent:'#8ff4d8'};
const assetURL = name => window.arcadeAssets?.[name] || './'+name;
const imageAssets = new Map();
function picture(file) {
  if (!imageAssets.has(file)) {
    const art = new Image();
    art.src = assetURL('art/'+file+'.webp');
    imageAssets.set(file, art);
  }
  return imageAssets.get(file);
}
function readyArt(file) {
  const art = picture(file);
  return art.complete && art.naturalWidth ? art : null;
}
const pilotsArt = RUNNERS.map((_, i) => picture('pilot'+i));
GARAGE.forEach((_, i) => {if (i < 4) {picture('vehicle'+i); picture('scenic'+i); picture('ridge'+i); picture('barrier'+i);}});

// Voces: la voz del sistema lee los dichos (dichos.js).
// line 0: se presenta · 1: punto de control (silencio) · 2: gana · 3: golpe
function stopVoice() {
  if (typeof callarDicho === 'function') callarDicho();
}
function playVoice(index, line) {
  if (typeof decirDicho !== 'function') return;
  const p = RUNNERS[index] || RUNNERS[0];
  if (line === 0) decirDicho(index, p.name);
  else if (line === 2) decirDicho(index, dichoDe(index, true));
  else if (line === 3) decirDicho(index, golpeDe(index));
}

function garageCar(x,y,vehicle,pilot,clock,grounded,boost,showroom=false){
  const id=GARAGE[vehicle ?? 0]?.base2d ?? vehicle ?? 0, car=readyArt('vehicle'+id), portrait=readyArt('pilot'+pilot);
  const kit=GARAGE[id], size=showroom?2.95:1.05, hover=id===3?Math.sin(clock*7)*2.5-4:0;
  const lean=showroom?-.025:boost?-.10:grounded?Math.sin(clock*40)*.012:-.09;
  if(!car){
    character(x,y,pilot,clock,grounded,boost,showroom);
    return;
  }
  c.save(); c.translate(x,y); c.scale(size,size);
  if(grounded || showroom){
    oval(0,-1,50,7,'#11162467');
    oval(1,-1,41,4,'#110b2d78');
  }
  c.translate(0,hover);c.rotate(lean);
  if(boost){
    const vapor=gradient(-102,-23,-20,-23,[[0,kit.accent+'00'],[.62,kit.accent+'8c'],[1,'#fff8e6']]);
    for(let j=0;j<4;j++)line(vapor,3-j*.4,[[-96+j*7,-12-j*7],[-39,-11-j*6]]);
  }
  if(id===3){
    oval(0,-3,52,9,'#997cf659');
    oval(0,-6,34,3,'#7bffdaab');
  }
  const w=showroom?139:108, unit=w/480;
  const carY=-[289,272,296,235][id]*unit;
  const seatX=([179,165,190,318][id]-240)*unit;
  const seatY=carY+[119,126,110,134][id]*unit;
  const headWidth=showroom?41:38;
  if(portrait&&id!==2)c.drawImage(portrait,seatX-headWidth/2,seatY-headWidth*.82,headWidth,headWidth);
  const artHeight=w*car.naturalHeight/car.naturalWidth;
  c.drawImage(car,-w/2,carY,w,artHeight);
  if(id===2 && portrait){
    c.save();
    c.beginPath();c.roundRect(seatX-42*unit,seatY-25*unit,75*unit,40*unit,2);c.clip();
    c.globalAlpha=.92;c.drawImage(portrait,seatX-11,seatY-14,22,22);c.restore();
  }
  c.restore();
  if(showroom && portrait){
    const at=x-146, top=y-251;
    oval(at,top,49,49,'#291c37ba');oval(at,top,43,43,'#ffd2ab47');
    c.drawImage(portrait,at-49,top-58,98,98);
    textAt(RUNNERS[pilot].name.toUpperCase(),at,top+66,12,'#fff1de','center',132);
  }
}

function artRidge(stage,camera) {
  const art=readyArt('ridge'+stage);
  if(!art)return false;
  const span=stage===0||stage===3?1180:1050;
  const shift=camera*.15, h=span*art.naturalHeight/art.naturalWidth;
  const y=GROUND+24-h;
  for(let i=Math.floor(shift/span)-1;i<=(shift+width)/span+1;i++){
    c.save();c.translate(i*span-shift+(i%2?span:0),y);
    if(i%2)c.scale(-1,1);
    c.drawImage(art,0,0,span+1,h);
    c.restore();
  }
  return true;
}

function scenicProps(stage,camera){
  const art=readyArt('scenic'+stage);
  if(!art)return;
  const tile=425, shift=camera*.36;
  for(let id=Math.floor(shift/tile)-1;id<=(shift+width)/tile+1;id++){
    const x=id*tile-shift+(id%2)*45;
    const w=stage===0||stage===3?176:167, h=w*art.naturalHeight/art.naturalWidth;
    c.save();c.globalAlpha=.86+Math.abs(id%3)*.06;c.translate(x,GROUND+29);
    if(id%2)c.scale(-1,1);
    c.drawImage(art,-w/2,-h,w,h);c.restore();
  }
}

function finishLighting(){
  const wash=c.createRadialGradient(width*.54,HEIGHT*.45,Math.min(120,width*.22),width*.53,HEIGHT*.46,Math.max(HEIGHT*.56,width*.62));
  wash.addColorStop(0,'#11122b00');wash.addColorStop(.71,'#15102f10');wash.addColorStop(1,'#11122882');
  c.fillStyle=wash;c.fillRect(0,0,width,HEIGHT);
}

function debris(x,y,color){
  for(let i=0;i<13;i++){
    const angle=Math.random()*Math.PI*2, power=60+Math.random()*190;
    game.particles.push({x,y,vx:Math.cos(angle)*power,vy:Math.sin(angle)*power-70,
      time:.48+Math.random()*.3,color,r:3+Math.random()*6,shard:true,angle});
  }
}
