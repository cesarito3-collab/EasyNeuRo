'use strict';
const $ = id => document.getElementById(id);
const canvas = $('track'), c = canvas.getContext('2d',{alpha:false});
const GROUND=397, HEIGHT=495, STEP=1/120;
const LEVELS=[
  {name:'Patagonia', subtitle:'Obras eternas', sky:['#16497c','#85dada','#fce1ae'], far:'#4c7ca1', near:'#2a637c', turf:'#9ee4e1', dirt:'#2a506c', gold:'#ffd77d', city:false},
  {name:'Asunción', subtitle:'Trámite exprés', sky:['#214ca1','#a696cf','#ffd8a5'], far:'#6266a3', near:'#523f75', turf:'#a8ecd1', dirt:'#285d57', gold:'#ffcd7d', city:true},
  {name:'Buenos Aires', subtitle:'Peaje sorpresa', sky:['#1d2c6e','#b16f9e','#ffd299'], far:'#785786', near:'#4c396d', turf:'#ffd28c', dirt:'#794e59', gold:'#ffe48f', city:true},
  {name:'Altiplano', subtitle:'Operativo selfie', sky:['#483b86','#e483a1','#ffdba4'], far:'#96608a', near:'#71527f', turf:'#ffd29c', dirt:'#655479', gold:'#ffe58b', city:false}
];
const MODES=[
  {name:'Paseo', speed:245, hearts:4, gap:78, hazard:1},
  {name:'Rally', speed:285, hearts:3, gap:98, hazard:2},
  {name:'Caos', speed:330, hearts:2, gap:120, hazard:3}
];
const JOKES=[
  ['OBRA ETERNA','Inauguraron el cartel. La obra sigue en estudio.'],
  ['FALTA UN SELLO','El trámite digital pide tres fotocopias.'],
  ['TASA NUEVA','Hay una tasa para consultar cuánto cuesta la tasa.'],
  ['EN VIVO','Cerraron la calle para grabar un video sobre movilidad.'],
  ['COPA DEL REBUSQUE','La feria cobra inscripción. El puesto de reclamos cobra entrada.']
];
const SIGNATURE_RIDE=7;
let inspecting=null;
let width=850, scale=1, dpr=1, runner=0, vehicle=railScene?SIGNATURE_RIDE:0, game=null, mode='home', now=0, last=0, accumulator=0;
let muted=true, sound=null, installPrompt=null, challenge=null;
const input={held:false, buffer:0, dash:false,lane:0,slide:false,fire:false};
const day=()=>Math.floor(Date.now()/86400000);
function random(seed){
  return ()=>{
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  };
}
const clamp=(x,min,max)=>Math.min(max,Math.max(min,x));
const seconds=t=>(t/100).toFixed(2)+' s';
function load(key, fallback){try{return JSON.parse(localStorage.getItem(key))??fallback;}catch{return fallback;}}
function save(key, value){try{localStorage.setItem(key,JSON.stringify(value));}catch{}}

function layout(){
  const bounds=canvas.getBoundingClientRect();
  dpr=Math.min(window.devicePixelRatio||1,2);
  scale=bounds.height/HEIGHT;
  width=bounds.width/scale;
  if(width<460){
    scale=bounds.width/460;
    width=460;
  }
  canvas.width=Math.round(bounds.width*dpr);
  canvas.height=Math.round(bounds.height*dpr);
  draw();
}

function route(stage,tier,seed,daily){
  const rng=random(seed), diff=MODES[tier];
  const platforms=[], pickups=[], hazards=[], signs=[], safe=[{x:85,y:GROUND}];
  const loops=daily?7:10;
  const add=(x,y,w)=>platforms.push({x,y,w});
  const coins=(x,y,count,arc=0)=>{
    for(let k=0;k<count;k++)pickups.push({x:x+k*29,y:y-Math.sin(k/Math.max(1,count-1)*Math.PI)*arc,taken:false});
  };
  const hazard=(x,y)=>
    hazards.push({x,y,kind:(stage+Math.floor(rng()*3))%4,spent:false});
  add(-500,GROUND,1030);
  coins(205,GROUND-50,5,37);
  signs.push({x:365,label:'↑  SALTÁ'});
  let cursor=530;
  for(let i=0;i<loops;i++){
    const gap=diff.gap+Math.floor(rng()*20), start=cursor+gap;
    const size=478+Math.floor(rng()*92);
    add(start,GROUND,size);
    add(start+42,GROUND-69,150);
    add(start+211,GROUND-126,119);
    if(i%3!==1)add(start+355,GROUND-64,105);
    coins(cursor-46,GROUND-43,6,39);
    coins(start+55,GROUND-102,4);
    coins(start+222,GROUND-159,4);
    if(i===1||i===4||i===7){
      safe.push({x:start+44,y:GROUND});
      signs.push({x:start+44,label:'PUESTO DE CONTROL'});
    }
    if(i>=1){
      hazard(start+180,GROUND);
      if(diff.hazard>=2 && i%2===0)hazard(start+277,GROUND-126);
      if(diff.hazard>=3 && i%3!==1)hazard(start+417,GROUND-64);
    }
    if(i%2===0)signs.push({x:start+96,label:JOKES[stage][0],joke:true});
    cursor=start+size;
  }
  add(cursor,GROUND,640);
  coins(cursor+25,GROUND-42,5);
  return {platforms,pickups,hazards,signs,safe,finish:cursor+395};
}

function begin(config){
  let stage=config?.stage??+$('level').value;
  const tier=config?.tier??+$('difficulty').value;
  const daily=config?.daily??false;
  let seed=config?.seed??(54321+stage*391);
  const pilot=config?.pilot??runner, selectedRide=config?.ride??vehicle, diff=MODES[tier];
  const ruta=config?.ruta||null;
  const useRail=ruta?true:config?.rail??Boolean(railScene);
  const ride=!useRail&&selectedRide===SIGNATURE_RIDE?SIGNATURE_KARTS[pilot].chassis:selectedRide;
  const handling=vehicleHandling(ride,pilot);
  if(useRail&&!railScene){
    $('invite').textContent='Este desafío necesita WebGL.';
    return;
  }
  const parada=ruta?rutaParada(ruta.inicio,ruta.nivel):null;
  if(parada){stage=parada.ciudad.d;seed=rutaSemilla(ruta.inicio,ruta.nivel);}
  const course=useRail?railRoute(stage,tier,seed,daily,ruta?ruta.nivel:-1):route(stage,tier,seed,daily);
  game={stage,tier,daily,seed,pilot,ride,handling,diff,rail:useRail,...course,x:85,y:GROUND,vy:0,lane:0,side:0,slide:0,
    hearts:diff.hearts+(handling.armor||0),grounded:true,coyote:0,clock:0,count:0,checkpoint:0,
    burst:0,cool:0,shots:[],shotCooldown:0,flash:0,headline:3,news:(useRail?'Cambiá de carril con ← → o deslizá el dedo.':'Mantené el salto para llegar más alto.')+' · X: '+handling.ability+(useRail?' · C: '+PILOT_SHOTS[pilot][0]:''), particles:[], target:config?.target??0,
    ruta,parada,city:parada?.ciudad||null,extraSpeed:ruta?rutaDificultad(ruta.nivel).velocidad:0,revivals:0};
  if(parada){
    game.news=parada.ciudad.n+' · '+parada.ciudad.g+'. Cuidado con '+parada.ciudad.f+'.';game.headline=4;
    save('ruta.progreso',{inicio:ruta.inicio,nivel:ruta.nivel,tier,pilot,ride:selectedRide});
  }
  mode='play'; clearInput(); accumulator=0;
  $('home').hidden=true;$('result').hidden=true;$('pause-options').hidden=true;$('hud').hidden=false;$('controls').hidden=false;
  $('fire').hidden=!useRail;
  $('steering').hidden=!useRail;$('slide').hidden=!useRail;
  $('pause').textContent='II';
  $('hud-stage').textContent=parada?'Etapa '+parada.etapa+' · '+parada.ciudad.n+(parada.vuelta>1?' · Vuelta '+parada.vuelta:''):
    (daily?'Sprint · ':'')+(useRail?DISTRICTS:LEVELS)[stage].name+' · '+handling.name;
  if(parada){game.fauna=faunaDe(parada.ciudad);aplicarBaches(game,parada.ciudad);tallerAlLargar(game);}
  if(useRail)resetRivales(game);
  activateRaceAudio();
  updateHUD();
  if(!muted)playVoice(pilot,0);
}
function clearInput(){input.held=false;input.buffer=0;input.dash=false;input.lane=0;input.slide=false;input.fire=false;}
function updateHUD(){
  if(game.rail){
    $('fire').textContent=game.shotCooldown>0?'Cargando':'Lanzar';
    $('fire').title=PILOT_SHOTS[game.pilot][0];
    $('fire').disabled=game.shotCooldown>0;
  }
  $('meters').textContent=(game.chasis!==undefined&&game.chasis<100?'🔧 '+Math.round(game.chasis)+' %  ·  ':'')+(game.rivals?game.place+'.º de '+(game.rivals.length+1)+'  ·  ':'')+'♥ '.repeat(Math.max(0,game.hearts))+'  ·  '+game.count+(game.count===1?' ficha':' fichas');
  $('dash').textContent=game.cool>0?'»  Recargando':'»  '+game.handling.ability;
  $('dash').classList.toggle('charging',game.cool>0);
  $('progress').value=game.x/game.finish;
  $('headline').hidden=game.headline<=0;
  $('headline').textContent=game.news;
}

function beep(freq, end, duration=.14, wave='sine'){
  if(muted || !sound)return;
  const at=sound.currentTime, osc=sound.createOscillator(), volume=sound.createGain();
  osc.type=wave;osc.frequency.setValueAtTime(freq,at);osc.frequency.exponentialRampToValueAtTime(end,at+duration);
  volume.gain.setValueAtTime(.075,at);volume.gain.exponentialRampToValueAtTime(.001,at+duration);
  osc.connect(volume).connect(sound.destination);osc.start(at);osc.stop(at+duration+.01);
}
function particles(x,y,color,count=9){
  for(let i=0;i<count;i++){
    const angle=Math.random()*Math.PI*2, force=45+Math.random()*150;
    game.particles.push({x,y,vx:Math.cos(angle)*force,vy:Math.sin(angle)*force-35,
      time:.32+Math.random()*.24,color,r:2+Math.random()*4});
  }
}
function hurt(fallen){
  if(!fallen && game.flash>0)return;
  game.hearts--;
  beep(150,50,.23,'triangle');
  if(game.hearts<=0){finish(false);return;}
  game.flash=1.35;game.burst=0;
  if(fallen){
    Object.assign(game,game.safe[game.checkpoint]);game.vy=0;game.grounded=true;
    game.news='Volvés al puesto de control.';game.headline=2.5;
  }else{
    game.vy=-360;game.grounded=false;particles(game.x,game.y-20,'#ff7d75',12);
    game.news=golpeDe(game.pilot);game.headline=2.2;
    if(!muted)playVoice(game.pilot,3);
  }
}
function simulate(dt){
  const g=game, car=g.handling;
  g.clock+=dt;
  g.headline-=dt;g.flash-=dt;g.cool-=dt;g.burst-=dt;
  g.coyote=g.grounded?.09:g.coyote-dt;
  if(input.buffer>0 && g.coyote>0){
    g.vy=-car.jump;g.grounded=false;g.coyote=0;input.buffer=0;
    particles(g.x,g.y,'#f3fff6',5);beep(290,690,.19,'triangle');
  }
  input.buffer-=dt;
  if(input.dash && g.cool<=0){
    g.cool=car.cooldown;g.burst=car.burst;
    g.vy=Math.min(g.vy,!g.grounded&&car.lift?-car.lift:20);
    particles(g.x-9,g.y-20,car.accent,13);beep(340,110,.24,'triangle');
  }
  input.dash=false;
  const oldY=g.y;
  g.x+=(g.diff.speed+car.speed+(g.burst>0?car.push:0))*dt;
  const gravity=(g.burst>0?390:input.held&&g.vy<0?1120:1970)*(car.gravity||1);
  g.vy+=gravity*dt;g.y+=g.vy*dt;g.grounded=false;
  if(g.vy>=0){
    for(const p of g.platforms){
      if(g.x+14<p.x || g.x-14>p.x+p.w || oldY>p.y || g.y<p.y)continue;
      g.y=p.y;g.vy=0;g.grounded=true;break;
    }
  }
  if(g.y>HEIGHT+52){hurt(true);return;}
  for(const [i,p] of g.safe.entries()){
    if(i>g.checkpoint && g.x>=p.x){
      g.checkpoint=i;
      if(i===1&&!muted)playVoice(g.pilot,1);
    }
  }
  for(const p of g.pickups){
    if(p.taken || Math.abs(g.x-p.x)>24 || Math.abs(g.y-28-p.y)>34)continue;
    p.taken=true;g.count++;
    particles(p.x,p.y,'#ffd66a',5);beep(550,930,.10);
  }
  for(const p of g.hazards){
    if(p.spent || Math.abs(g.x-p.x)>31 || g.y<=p.y-39 || g.y-57>=p.y)continue;
    if(g.burst>0 || (g.vy>0 && oldY<=p.y-34)){
      p.spent=true;g.count+=2;if(g.burst<=0)g.vy=-340;
      debris(p.x,p.y-20,car.accent);beep(190,470,.15,'triangle');
    }else{
      hurt(false);
      if(mode!=='play')return;
    }
  }
  for(const sign of g.signs){
    if(sign.joke && !sign.seen && g.x>sign.x-170){
      sign.seen=true;g.news=JOKES[g.stage][1];g.headline=3;
    }
  }
  for(const p of g.particles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=400*dt;p.time-=dt;}
  g.particles=g.particles.filter(p=>p.time>0);
  if(g.x>=g.finish)finish(true);
  else if(Math.floor(g.clock*30)!==Math.floor((g.clock-dt)*30))updateHUD();
}

function gradient(x0,y0,x1,y1,stops){
  const g=c.createLinearGradient(x0,y0,x1,y1);
  for(const [at,color] of stops)g.addColorStop(at,color);
  return g;
}
function pill(x,y,w,h,r,color){
  c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=color;c.fill();
}
function oval(x,y,rx,ry,color){
  c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill();
}
function shape(color,points){
  c.fillStyle=color;c.beginPath();
  for(const [x,y] of points)c.lineTo(x,y);
  c.closePath();c.fill();
}
function line(color,weight,points){
  c.beginPath();c.lineWidth=weight;c.strokeStyle=color;c.lineCap='round';c.lineJoin='round';
  for(const [x,y] of points)c.lineTo(x,y);
  c.stroke();
}
function textAt(text,x,y,size,color,align='center',max=width){
  c.font='900 '+size+'px system-ui';c.textAlign=align;c.fillStyle=color;c.fillText(text,x,y,max);
}

function scenery(stage,camera){
  const b=LEVELS[stage];
  c.fillStyle=gradient(0,0,0,GROUND,[[0,b.sky[0]],[.56,b.sky[1]],[1,b.sky[2]]]);
  c.fillRect(0,0,width,HEIGHT);
  const sx=width*.78, sy=HEIGHT*.24, radius=53;
  const halo=c.createRadialGradient(sx,sy,12,sx,sy,125);
  halo.addColorStop(0,'#fff9c7c8');halo.addColorStop(1,'#fff9c700');
  oval(sx,sy,125,125,halo);oval(sx,sy,radius,radius,'#fff3c7');
  for(let i=0;i<10;i++){
    const span=width+330, x=((i*231-camera*.035+now*(3+i%3))%span+span)%span-165;
    const y=80+i%5*42;
    oval(x,y,64+i%3*19,6+i%3*3,'#fff7e62c');
    oval(x+32,y+4,82,4,'#fff6e12d');
  }
  if(!artRidge(stage,camera))for(let layer=0;layer<3;layer++){
    const unit=layer===0?255:layer===1?192:125;
    const offset=camera*(.075+.085*layer), base=284+layer*42;
    for(let id=Math.floor(offset/unit)-1;id<(offset+width)/unit+2;id++){
      const x=id*unit-offset;
      const hash=(Math.imul(id+37,16807)>>>3)%127;
      const peak=base-52-hash*(layer===0?.78:.51), apex=x+unit*(.29+(hash%21)/100);
      if(b.city && layer===2){
        const w=39+hash%32,h=25+hash%83;
        const building=gradient(x,base-h,x+w,base,[[0,stage===1?'#89719f':'#a36f93'],[1,b.near]]);
        pill(x,base-h,w,h+32,2,building);
        shape('#433855',[[x+w,base-h],[x+w+12,base-h+7],[x+w+12,base+32],[x+w,base+32]]);
        for(let wx=x+7;wx<x+w-7;wx+=13)for(let wy=base-h+13;wy<base;wy+=13){
          c.fillStyle=(Math.floor(wx+wy)%4===0)?'#ffe3a78f':'#d6b6cc52';
          c.fillRect(wx,wy,5,6);
        }
        continue;
      }
      const color=layer===0?b.far:layer===1?b.near:b.dirt;
      shape(color,[[x-45,base+37],[apex,peak],[x+unit+42,base+45]]);
      shape('#111a3d39',[[apex,peak],[x+unit+42,base+45],[apex+35,base+41]]);
      if(!b.city && layer<2)shape(stage===0?'#dbf3edbd':'#ffccb19e',
        [[apex,peak],[apex+unit*.23,peak+53],[apex+22,peak+44],[apex+11,peak+56],[apex-8,peak+31],[apex-unit*.19,peak+53]]);
    }
  }
  c.fillStyle=gradient(0,GROUND-110,0,HEIGHT,[[0,'#ffdec900'],[.46,'#ffdcc944'],[1,'#17233e']]);
  c.fillRect(0,GROUND-110,width,208);
  for(let i=0;i<10;i++){
    const span=width+120,x=((i*109-camera*.36)%span+span)%span-60,y=GROUND-7+(i%3)*9;
    if(b.city){
      line('#2d395b',3,[[x,y],[x,y-59],[x+14,y-64]]);oval(x+15,y-64,5,3,'#ffde9f');
      oval(x+15,y-64,12,7,'#ffe5ae26');
    }else{
      const tall=26+(i%4)*10;
      shape('#22485d',[[x-14,y],[x,y-tall],[x+17,y]]);
      shape('#58949b',[[x-14,y],[x,y-tall],[x-3,y]]);
    }
  }
}

function platform(p,camera,b){
  const x=p.x-camera,y=p.y,w=p.w,main=y===GROUND,h=main?HEIGHT-y+5:30;
  if(x+w<-12 || x>width)return;
  const edge=main?12:8;
  c.save();c.beginPath();c.rect(Math.max(0,x),y,Math.min(width,x+w+edge)-Math.max(0,x),h);c.clip();
  shape('#15162d',[[x,y],[x+w,y],[x+w+edge,y+edge],[x+w+edge,y+h],[x,y+h]]);
  c.fillStyle=gradient(0,y,0,y+h,[[0,b.dirt],[.25,'#3e4c64'],[.62,'#273750'],[1,'#181a34']]);
  c.fillRect(x,y,w,h);
  c.fillStyle=gradient(0,y,0,y+12,[[0,b.turf],[.22,'#ffffffb0'],[.45,b.turf],[1,'#0e2036']]);
  c.fillRect(x,y,w,12);
  shape('#ffffff22',[[x,y],[x+w,y],[x+w+edge,y+edge],[x+edge,y+edge]]);
  shape('#0009207a',[[x+w,y],[x+w+edge,y+edge],[x+w+edge,y+h],[x+w,y+h]]);
  if(main){
    for(let i=0;i<Math.ceil(w/68);i++){
      const u=x+15+i*68, depth=35+(i*17%19);
      shape('#20334e',[[u-5,y+23],[u+31,y+20],[u+44,y+36],[u+32,y+depth+21],[u+3,y+depth+18]]);
      shape('#57708898',[[u-5,y+23],[u+31,y+20],[u+39,y+28],[u-2,y+30]]);
      line('#91a5ad38',1.3,[[u+40,y+48],[u+52,y+56],[u+64,y+54]]);
      if(i%3===0)line('#58dae34e',2,[[u+7,y+14],[u+18,y+14]]);
    }
    c.fillStyle=gradient(0,y+21,0,y+h,[[0,'#00000000'],[1,'#110b2b95']]);
    c.fillRect(x,y+21,w,h-21);
  }else{
    for(let u=x+13;u<x+w-4;u+=16)oval(u,y+17,2,2,'#a5c0d78c');
    c.fillStyle='#19192d';c.fillRect(x,y+25,w,5);
  }
  c.restore();
}
function token(x,y,t,k){
  y+=Math.sin(t*5+k*.9)*3;
  const w=4+7*Math.abs(Math.cos(t*3+k*.35));
  oval(x,y,w+6,16,'#ffe9a330');
  oval(x+1.8,y+1.5,w,11,'#ba732e');
  oval(x,y,w,11,gradient(x-w,y-9,x+w,y+11,[[0,'#fff4b0'],[.55,'#ffda6d'],[1,'#d49134']]));
  if(w>6)textAt('◆',x,y+3,9,'#ae6b38');
}
function signpost(x,label,b){
  c.fillStyle='#314058';c.fillRect(x-20,GROUND-54,4,54);c.fillRect(x+16,GROUND-54,4,54);
  pill(x-58,GROUND-87,116,32,5,'#192f47');pill(x-57,GROUND-85,114,2,1,b.gold);
  textAt(label,x,GROUND-67,10,'#fff2ce','center',108);
}
function obstacle(p,b,camera){
  if(p.spent)return;
  const x=p.x-camera,y=p.y, swing=Math.sin(now*5+p.x)*2;
  if(x<-50||x>width+50)return;
  oval(x,y,31,6,'#09192c6b');
  const art=readyArt('barrier'+p.kind);
  if(art){
    const w=p.kind%2?64:74, h=w*art.naturalHeight/art.naturalWidth;
    const glow=Math.sin(now*8+p.x)*2;
    oval(x+12,y-33,8+glow,7+glow,b.gold+'40');
    c.drawImage(art,x-w/2,y-h*.87,w,h);
    return;
  }
  if(p.kind===0 || p.kind===2){
    pill(x-26,y-36,52,34,6,'#12293c');
    pill(x-24,y-35,48,14,4,p.kind===0?'#ff9850':'#ffdc73');
    for(let i=-18;i<=14;i+=12)shape('#273145',[[x+i,y-35],[x+i+6,y-35],[x+i+13,y-21],[x+i+6,y-21]]);
    textAt(p.kind===0?'OBRA':'PEAJE',x,y-9,8,'#fff0d5');
    oval(x+19,y-39,4,4+swing*.2,'#ffef9b');
  }else{
    pill(x-22,y-32,44,27,5,p.kind===1?'#86dbc5':'#dda6ea');
    pill(x-18,y-40+swing,36,20,5,'#f3ebdd');
    line('#334257',2,[[x-12,y-34+swing],[x+11,y-34+swing]]);
    oval(x-11,y-6,5,5,'#15283e');oval(x+11,y-6,5,5,'#15283e');
    textAt(p.kind===1?'FILA':'SELFIE',x,y-13,8,'#303248');
  }
}
function character(x,y,index,t,grounded,burst,hero=false){
  const p=RUNNERS[index], stride=hero?0:grounded?Math.sin(t*19):.6;
  if(!hero && grounded)oval(x,y+2,24,5,'#09132855');
  c.save();c.translate(x,y);if(hero)c.scale(2.8,2.8);
  c.rotate(burst?.15:hero?-.055:.065);
  const bob=hero?Math.sin(t*2.5)*2:grounded?-Math.abs(stride)*3:0;
  c.translate(0,bob);
  line('#26344e',12,[[-6,-27],[-8+stride*9,-15],[-10+stride*15,-3]]);
  line('#314564',12,[[7,-27],[9-stride*10,-13],[8-stride*15,-3]]);
  pill(-20+stride*15,-8,21,8,4,'#20324c');pill(-1-stride*15,-8,21,8,4,p.trim);
  line('#293750',12,[[-13,-45],[-15-stride*12,-32]]);
  oval(-15-stride*12,-30,5,5,'#d79269');
  pill(-13,-51,29,31,9,gradient(-13,-51,16,-22,[[0,p.trim],[.25,p.jersey],[1,'#413750']]));
  line(p.trim,2,[[-9,-40],[11,-33]]);
  line(p.jersey,9,[[12,-45],[18+stride*10,-35]]);
  oval(20+stride*10,-34,5.5,5.5,'#e8a17d');
  const view=hero?Math.round((Math.sin(t*1.45)+1)*1.5):burst?5:4;
  c.drawImage(faceFrame(index,view),-39,-106,78,78);
  if(burst){
    line('#91ffddbe',3,[[-28,-42],[-65,-41]]);
    line('#fce38e9a',2,[[-21,-28],[-58,-28]]);
  }
  c.restore();
}
function gate(x,b){
  c.fillStyle='#202f45';c.fillRect(x-40,GROUND-101,7,101);c.fillRect(x+35,GROUND-101,7,101);
  for(let i=0;i<8;i++)for(let j=0;j<2;j++){
    c.fillStyle=(i+j)%2?'#252b3d':'#fff3dd';c.fillRect(x-40+i*10,GROUND-105+j*10,10,10);
  }
  pill(x-41,GROUND-86,83,26,4,b.gold);textAt('META',x,GROUND-67,14,'#233241');
}
function draw(){
  const menu=mode==='home';
  const stage=menu?Number($('level').value)||0:game.stage;
  const depth=Boolean(railScene&&(menu||game.rail));
  $('depth').hidden=!depth;
  $('screen').classList.toggle('rail-mode',depth);
  if(depth){
    if(menu&&inspecting){
      railScene.inspect(runner,vehicle,inspecting,+$('inspect-angle').value,now);
    }else railScene.show(menu?null:game,now,menu,stage,menu?vehicle:game.ride,menu?runner:game.pilot);
    return;
  }
  const b=LEVELS[stage];
  c.setTransform(1,0,0,1,0,0);
  c.fillStyle=gradient(0,0,0,Math.max(1,canvas.height),[[0,b.sky[0]],[.45,b.sky[0]],[.57,'#192744'],[1,'#192744']]);
  c.fillRect(0,0,canvas.width,canvas.height);
  const frameY=(canvas.height-HEIGHT*scale*dpr)/2;
  c.save();c.setTransform(scale*dpr,0,0,scale*dpr,0,frameY);
  const camera=mode==='home'?now*22:game.x-width*.29;
  c.beginPath();c.rect(0,0,width,HEIGHT);c.clip();scenery(stage,camera);scenicProps(stage,camera);
  if(mode==='home'){
    platform({x:camera-28,y:GROUND,w:width+55},camera,b);
    if(width>620){
      const heroX=width*.73;
      const light=c.createRadialGradient(heroX,GROUND-110,15,heroX,GROUND-110,220);
      light.addColorStop(0,'#fff2ae85');light.addColorStop(1,'#ffd57a00');
      oval(heroX,GROUND-110,220,220,light);
      garageCar(heroX,GROUND-1,vehicle,runner,now,true,false,true);
      textAt(GARAGE[vehicle].name.toUpperCase(),heroX+6,GROUND+43,19,'#fff4dc','center',width*.35);
    }
  }else{
    for(const p of game.platforms)platform(p,camera,b);
    for(const s of game.signs)if(s.x-camera>-90 && s.x-camera<width+90)signpost(s.x-camera,s.label,b);
    for(const [i,p] of game.pickups.entries())if(!p.taken && p.x-camera>-20 && p.x-camera<width+20)token(p.x-camera,p.y,now,i);
    for(const p of game.hazards)obstacle(p,b,camera);
    if(game.finish-camera<width+60)gate(game.finish-camera,b);
    for(const p of game.particles){
      c.globalAlpha=Math.min(1,p.time*3);
      if(p.shard){
        c.save();c.translate(p.x-camera,p.y);c.rotate(p.angle+p.time*13);
        shape(p.color,[[-p.r,0],[0,-p.r],[p.r,p.r*.55],[-p.r*.35,p.r]]);
        c.restore();
      }else oval(p.x-camera,p.y,p.r,p.r,p.color);
    }
    c.globalAlpha=1;
    if(game.flash<=0 || Math.floor(game.flash*15)%2===0)garageCar(game.x-camera,game.y,game.ride,game.pilot,game.clock,game.grounded,game.burst>0);
    if(mode==='pause'){
      c.fillStyle='#0a172caa';c.fillRect(0,0,width,HEIGHT);
      textAt('EN PAUSA',width*.5,HEIGHT*.49,42,'#fff2d4');
    }
  }
  finishLighting();
  c.restore();
}

const CREWS=[
  {name:'Paraguay', slots:[0,1,2,3]},
  {name:'Argentina', slots:[4,5,6,7]},
  {name:'Brasil', slots:[8,9,10,11]},
  {name:'México', slots:[12,13,14,15]},
  {name:'Mundo', slots:[16,17,18,19]}
];
let crew=0;
function vehicleHandling(id,pilot){
  if(id!==SIGNATURE_RIDE)return GARAGE[id]||CLASSIC_HANDLING;
  const kart=SIGNATURE_KARTS[pilot], base=GARAGE[kart.chassis];
  return {...base,name:kart.name,detail:kart.detail};
}
function updateInspector(){
  const face=inspecting==='face';
  const pilot=RUNNERS[runner], car=vehicleHandling(vehicle,runner);
  $('inspect-face').setAttribute('aria-pressed',String(face));
  $('inspect-ride').setAttribute('aria-pressed',String(!face));
  $('inspection-name').textContent=face?pilot.name:car.name;
  $('inspection-detail').textContent=face?pilot.intro:car.detail;
}
function toggleInspector(open){
  if(open&&!railScene)return;
  inspecting=open?'face':null;
  $('showcase').hidden=!open;
  $('home').hidden=open;
  if(open){$('inspect-angle').value='-14';updateInspector();$('inspect-back').focus();}
  else $('inspect').focus();
}
$('inspect').hidden=!railScene;
$('inspect').onclick=()=>toggleInspector(true);
$('inspect-back').onclick=()=>toggleInspector(false);
$('inspect-face').onclick=()=>{inspecting='face';updateInspector();};
$('inspect-ride').onclick=()=>{inspecting='ride';updateInspector();};

function selectionUI(forceCrew=false){
  if(forceCrew)crew=CREWS.findIndex(group=>group.slots.includes(runner));
  for(const [index,pick] of [...$('crews').children].entries())pick.setAttribute('aria-pressed',String(index===crew));
  for(const [index,pick] of [...$('roster').children].entries()){
    pick.hidden=!CREWS[crew].slots.includes(index);
    pick.setAttribute('aria-pressed',String(index===runner));
  }
  for(const [index,pick] of [...$('garage').children].entries())pick.setAttribute('aria-pressed',String(index===vehicle));
  const pilot=RUNNERS[runner];
  $('pilot-detail').textContent=pilot.name+(pilot.intro?' · '+pilot.intro:'');
  const car=vehicleHandling(vehicle,runner);
  $('vehicle-detail').textContent=(vehicle===SIGNATURE_RIDE?car.name:car.role)+' · '+car.detail;
  if(railScene)for(const [index,pick] of [...$('garage').children].entries()){
    const img=pick.querySelector('img');
    if(index<GARAGE.length&&img)img.src=picture('ride'+index+'-'+runner).src;
  }
  const signature=$('personal-ride');
  if(signature){
    signature.querySelector('img').src=picture('signature'+runner).src;
    signature.title=SIGNATURE_KARTS[runner].name;
  }
}
function paintRoster(){
  function options(id,list,images,pick){
    for(const [i,item] of list.entries()){
      const button=document.createElement('button'), icon=images(i).cloneNode();
      icon.alt='';button.type='button';
      button.append(icon,item.name);
      button.onclick=()=>{pick(i);setChallenge(null);selectionUI();};
      $(id).append(button);
    }
  }
  for(const [i,group] of CREWS.entries()){
    const btn=document.createElement('button');btn.type='button';btn.textContent=group.name;
    btn.onclick=()=>{crew=i;selectionUI();};
    $('crews').append(btn);
  }
  options('roster',RUNNERS,i=>pilotsArt[i],i=>{runner=i;stopVoice();});
  options('garage',GARAGE,i=>picture(railScene?'ride'+i+'-'+runner:'vehicle'+(GARAGE[i].base2d??i)),i=>{vehicle=i;});
  if(railScene){
    const btn=document.createElement('button'), icon=document.createElement('img');
    btn.id='personal-ride';btn.type='button';icon.alt='';
    btn.append(icon,'Kart propio');
    btn.onclick=()=>{vehicle=SIGNATURE_RIDE;setChallenge(null);selectionUI();};
    $('garage').append(btn);
  }
  $('pilot-count').textContent=RUNNERS.length+' pilotos';
  selectionUI(true);
}
function finish(win){
  if(game.ride===SIGNATURE_RIDE)picture('signature'+game.pilot);else if(game.ride>=0)picture('ride'+game.ride+'-'+game.pilot);
  mode='result';clearInput();updateHUD();$('headline').hidden=true;$('controls').hidden=true;$('hud').hidden=true;
  const g=game, time=Math.round(g.clock*100), stage=(g.rail?DISTRICTS:LEVELS)[g.stage];
  const thresholds=g.daily?[20,40]:[32,61];
  const medal=g.count>=thresholds[1]?'Oro':g.count>=thresholds[0]?'Plata':'Bronce';
  const vehicleKey=g.ride===-1?'':g.ride===SIGNATURE_RIDE?'.'+g.ride+'.'+g.pilot:'.'+g.ride;
  const key=g.ruta?'ruta.best.'+g.ruta.inicio+'.'+g.ruta.nivel+'.'+g.tier+vehicleKey:
    (g.rail?'rail.':'')+(g.daily?'via.sprint.'+g.seed:'via.best.'+g.stage+'.'+g.tier)+vehicleKey;
  const best=load(key,null);
  if(win && (!best||time<best.time))save(key,{time,medal});
  $('result-mode').textContent=g.parada?'RUTA MUNDIAL · ETAPA '+g.parada.etapa+' · '+g.parada.ciudad.n+', '+g.parada.ciudad.p+' · '+g.diff.name:
    (g.daily?'SPRINT DIARIO · ':'')+stage.name+' · '+g.diff.name+' · '+g.handling.name;
  if(g.ruta&&win){
    const record=load('ruta.record',0);
    if(g.parada.etapa>record)save('ruta.record',g.parada.etapa);
    save('ruta.progreso',{inicio:g.ruta.inicio,nivel:g.ruta.nivel+1,tier:g.tier,pilot:g.pilot,ride:g.ride});
  }
  tallerAlTerminar(g,win);pintarTaller(g);
  $('result-quote').textContent='«'+dichoDe(g.pilot,win)+'» — '+RUNNERS[g.pilot].name;
  $('result-rank').hidden=!win;
  if(win){
    const premio=sumarCopa(g.parada?g.parada.etapa:0);
    $('result-rank').textContent=(premio.nuevo?'¡Nuevo título! ':'')+premio.titulo+' · '+premio.copas+(premio.copas===1?' copa':' copas')
      +(premio.faltan?' · Te faltan '+premio.faltan.copas+' para '+premio.faltan.nombre:'');
    $('result-rank').classList.toggle('new',premio.nuevo);
  }
  $('player-name-row').hidden=!win;$('player-name').value=nombreJugador();
  $('revive').hidden=win||g.daily||g.target>0||!Anuncios.disponible||g.revivals>=Anuncios.revivirPorCarrera;
  $('result-title').textContent=win?'Vía libre':'Corte de ruta';
  if(g.rivals)g.place=racePlace(g);
  $('result-info').textContent=win?(g.rivals?g.place+'.º puesto · ':'')+medal+' · '+g.count+' fichas · '+seconds(time)
    +(g.target?' · '+(time<g.target?'Ganaste el duelo':time===g.target?'Empate':'Rival: '+seconds(g.target)):'')
    :Math.min(99,Math.floor(g.x/g.finish*100))+' % del tramo · '+g.count+' fichas';
  $('result-best').textContent=win&&(!best||time<best.time)?'Récord local':best?'Récord local · '+seconds(best.time):'';
  $('next').hidden=!win||g.daily||(!g.ruta&&g.stage>=(g.rail?DISTRICTS:LEVELS).length-1);
  if(g.ruta)$('next').textContent='Siguiente: '+rutaParada(g.ruta.inicio,g.ruta.nivel+1).ciudad.n+' →';
  else $('next').textContent='Siguiente tramo →';
  $('share').hidden=!win;$('card').hidden=!win;$('share-code').hidden=true;$('share-status').textContent='';
  const fields=[g.stage,g.tier,g.seed,g.pilot,g.daily?1:0,time];
  const code=(g.ruta?['VL4',g.ruta.inicio,g.ruta.nivel,g.tier,g.pilot,time,g.ride]:
    g.rail?['VL3',...fields,g.ride]:g.ride===-1?['VL1',...fields]:['VL2',...fields,g.ride]).join('.');
  $('share-code').value=location.protocol.startsWith('http')?location.href.split('#')[0]+'#'+code:code;
  $('result').hidden=false;$('retry').focus();
  if(win){beep(440,880,.36,'triangle');if(!muted)playVoice(g.pilot,2);}
}
function decode(code){
  const viaje=/^VL4\.(\d{1,2})\.(\d{1,4})\.([0-2])\.(\d{1,2})\.(\d{1,7})\.([0-7])$/.exec(code);
  if(viaje){
    const [inicio,nivel,tier,pilot,target,ride]=viaje.slice(1).map(Number);
    if(inicio>=CIUDADES.length||pilot>=RUNNERS.length||target===0||!railScene)return null;
    return {ruta:{inicio,nivel},tier,pilot,ride,rail:true,daily:false,target};
  }
  const match=/^VL([123])\.([0-9])\.([0-2])\.(\d{1,9})\.(\d{1,2})\.([01])\.(\d{1,7})(?:\.([0-7]))?$/.exec(code);
  if(!match || (match[1]!=='1')!==(match[8]!==undefined))return null;
  const [stage,tier,seed,pilot,daily,target]=match.slice(2,8).map(Number);
  const ride=match[1]!=='1'?Number(match[8]):-1;
  const rail=match[1]==='3';
  if(target===0 || (ride===SIGNATURE_RIDE&&!rail) || stage>=(rail?DISTRICTS:LEVELS).length || pilot>=RUNNERS.length)return null;
  return {stage,tier,seed,pilot,ride,rail,daily:daily===1,target};
}
function showHome(){
  mode='home';clearInput();stopVoice();paintContinue();
  for(const id of ['result','hud','headline','controls','pause-options'])$(id).hidden=true;
  $('home').hidden=false;$('start').focus();
}
function pause(){
  if(mode==='play'){
    mode='pause';clearInput();stopVoice();$('pause').textContent='▶';$('pause-options').hidden=false;
  }else if(mode==='pause'){
    mode='play';$('pause').textContent='II';$('pause-options').hidden=true;
  }
}
function pressJump(){
  if(mode!=='play')return;
  input.held=true;input.buffer=.12;
}
function bindTouch(id,press,release=()=>{}){
  const button=$(id);
  button.onpointerdown=e=>{e.preventDefault();button.setPointerCapture(e.pointerId);press();};
  button.onpointerup=release;button.onpointercancel=release;button.onlostpointercapture=release;
  button.onclick=e=>{if(e.detail===0){press();release();}};
}
bindTouch('jump',pressJump,()=>input.held=false);
bindTouch('dash',()=>input.dash=true);
bindTouch('left',()=>input.lane=-1);
bindTouch('right',()=>input.lane=1);
bindTouch('slide',()=>input.slide=true);
bindTouch('fire',()=>input.fire=true);
let railTouch=null;
$('depth').onpointerdown=e=>{
  if(mode!=='play')return;
  $('depth').setPointerCapture(e.pointerId);
  railTouch={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false};
};
$('depth').onpointermove=e=>{
  if(mode!=='play'||railTouch?.id!==e.pointerId||railTouch.moved)return;
  const x=e.clientX-railTouch.x,y=e.clientY-railTouch.y;
  if(Math.max(Math.abs(x),Math.abs(y))<30)return;
  railTouch.moved=true;
  if(Math.abs(x)>Math.abs(y))input.lane=Math.sign(x);
  else if(y>0)input.slide=true;
  else pressJump();
};
$('depth').onpointerup=e=>{
  if(railTouch?.id!==e.pointerId)return;
  if(!railTouch.moved)pressJump();
  input.held=false;railTouch=null;
};
$('depth').onpointercancel=$('depth').onlostpointercapture=()=>{railTouch=null;input.held=false;};
canvas.onpointerdown=e=>{
  if(mode!=='play')return;
  canvas.setPointerCapture(e.pointerId);pressJump();
};
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=()=>input.held=false;
window.addEventListener('keydown',e=>{
  if(inspecting&&e.code==='Escape'){e.preventDefault();toggleInspector(false);return;}
  if((mode!=='play'&&mode!=='pause') || e.target instanceof HTMLInputElement)return;
  if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyX','KeyP','Escape'].includes(e.code))e.preventDefault();
  if(e.repeat)return;
  if(e.code==='KeyP'||e.code==='Escape')pause();
  if(e.code==='Space'||e.code==='ArrowUp')pressJump();
  if(e.code==='KeyX'&&mode==='play')input.dash=true;
  if(e.code==='KeyC'&&mode==='play'&&game.rail)input.fire=true;
  if(mode==='play'&&game.rail){
    if(e.code==='ArrowDown'||e.code==='KeyS')input.slide=true;
    if(e.code==='ArrowLeft'||e.code==='KeyA')input.lane=-1;
    if(e.code==='ArrowRight'||e.code==='KeyD')input.lane=1;
  }
});
window.addEventListener('keyup',e=>{if(e.code==='Space'||e.code==='ArrowUp')input.held=false;});
window.addEventListener('blur',()=>{if(mode==='play')pause();});
$('pause').onclick=pause;
$('resume').onclick=pause;
$('quit').onclick=showHome;
$('start').onclick=()=>begin(challenge);
$('daily').onclick=()=>{
  const seed=day();
  begin({daily:true,seed,stage:seed%LEVELS.length,tier:1,pilot:0,ride:0});
};
$('retry').onclick=()=>begin({stage:game.stage,tier:game.tier,daily:game.daily,seed:game.seed,pilot:game.pilot,ride:game.ride,rail:game.rail,target:game.target,ruta:game.ruta});
$('next').onclick=async()=>{
  if(game.ruta){
    const ruta={inicio:game.ruta.inicio,nivel:game.ruta.nivel+1};
    const config={tier:game.tier,pilot:game.pilot,ride:game.ride,rail:true,ruta};
    $('next').disabled=true;
    await Anuncios.alPasarNivel(ruta.nivel); // pausa natural entre niveles, con tope de frecuencia
    $('next').disabled=false;
    begin(config);return;
  }
  const stage=game.stage+1,tier=game.tier,pilot=game.pilot;
  $('level').value=String(stage);
  begin({stage,tier,pilot,ride:game.ride,rail:game.rail});
};
$('menu').onclick=showHome;
$('audio').onclick=()=>{
  if(!sound){
    const Audio=window.AudioContext||window.webkitAudioContext;
    if(Audio)sound=new Audio();
  }
  muted=!muted;if(muted)stopVoice();$('audio').setAttribute('aria-pressed',String(!muted));
  $('audio').textContent=muted?'♪':'♫';
  if(!muted && sound){sound.resume().catch(()=>{});beep(370,620);activateRaceAudio();}
};
$('voice-preview').onclick=()=>playVoice(runner,3);
$('share').onclick=async()=>{
  const value=$('share-code').value;
  const titulo=tituloActual();
  const message=(titulo?'Soy '+titulo+' en Gran Carrera. ':'')+'¿Podés batir mi tiempo en Gran Carrera? '+value;
  try{
    if(navigator.share)await navigator.share({title:'Gran Carrera · Distrito Caos',text:message});
    else{await navigator.clipboard.writeText(value);$('share-status').textContent='Desafío copiado.';}
  }catch{
    $('share-code').hidden=false;$('share-code').select();
    $('share-status').textContent='Copiá el desafío seleccionado.';
  }
};
$('player-name').onchange=()=>guardarNombreJugador($('player-name').value);
$('card').onclick=async()=>{
  const rideKey=game.ride===SIGNATURE_RIDE?'signature'+game.pilot:game.ride>=0?'ride'+game.ride+'-'+game.pilot:null;
  if(rideKey&&!readyArt(rideKey)){try{await picture(rideKey).decode();}catch(e){}}
  guardarNombreJugador($('player-name').value);
  const card=document.createElement('canvas');card.width=1080;card.height=1080;
  const pen=card.getContext('2d'), stage=(game.rail?DISTRICTS:LEVELS)[game.stage];
  const capture=game.rail?$('depth'):canvas;
  pen.fillStyle='#101e34';pen.fillRect(0,0,1080,1080);
  const shot=Math.max(1080/capture.width,425/capture.height);
  pen.save();pen.beginPath();pen.rect(0,0,1080,425);pen.clip();
  pen.drawImage(capture,540-capture.width*shot/2,Math.min(0,Math.max(425-capture.height*shot,212-capture.height*shot*.66)),capture.width*shot,capture.height*shot);pen.restore();
  pen.fillStyle='#ffce62';pen.fillRect(0,425,1080,12);pen.font='900 34px system-ui';pen.fillText('GRAN CARRERA',60,512);
  pen.fillStyle='#fff2d4';pen.font='900 95px system-ui';pen.fillText('DISTRITO CAOS',60,627,940);
  pen.drawImage(readyArt('pilot'+game.pilot)||faceFrame(game.pilot,2),843,445,177,177);
  const rideArt=rideKey&&readyArt(rideKey);
  if(rideArt){
    const rw=330,rh=rw*rideArt.height/rideArt.width,rx=1080-rw-28,ry=425-rh-18;
    pen.fillStyle='rgba(16,30,52,.72)';pen.beginPath();pen.roundRect(rx-12,ry-12,rw+24,rh+24,22);pen.fill();
    pen.drawImage(rideArt,rx,ry,rw,rh);
  }
  pen.fillStyle='#fff2d4';
  pen.font='700 37px system-ui';pen.fillText(stage.name+' · '+game.diff.name,60,715,940);
  pen.fillText($('result-info').textContent,60,782,940);
  const titulo=tituloActual(), jugador=nombreJugador();
  if(titulo||jugador){
    pen.fillStyle='#ffce62';pen.font='800 36px system-ui';
    pen.fillText([jugador,titulo].filter(Boolean).join(' · '),60,840,940);
  }
  pen.fillStyle='#9af4da';pen.font='750 32px system-ui';pen.fillText('¿Podés batir mi tiempo?',60,892);
  pen.font='600 18px monospace';pen.fillText($('share-code').value,60,950,940);
  card.toBlob(blob=>{
    if(!blob)return;
    const link=document.createElement('a'), url=URL.createObjectURL(blob);
    link.href=url;link.download='Gran-Carrera-Distrito-Caos.png';link.click();
    setTimeout(()=>URL.revokeObjectURL(url),30000);
  },'image/png');
};

const menuLevels=railScene?DISTRICTS:LEVELS;
for(const [i,level] of menuLevels.entries())$('level').append(new Option(level.name+' · '+(level.zone||level.subtitle),i));
if(railScene)$('level').value=String(DISTRICTS.length-1);
if(!railScene){
  $('edition').textContent='GRAN CARRERA · MODO LATERAL';
  $('control-help').textContent='WebGL no disponible · Circuitos laterales · Espacio para saltar';
}
function setChallenge(config, message=''){
  if(config?.rail&&!railScene){
    config=null;message='Este desafío necesita WebGL.';
  }
  challenge=config;
  if(config){
    runner=config.pilot;
    if(config.ride>=0)vehicle=config.ride;
    $('difficulty').value=String(config.tier);
    if(config.ruta)$('route-start').value=String(config.ruta.inicio);else $('level').value=String(config.stage);
    if($('roster').children.length)selectionUI(true);
  }
  $('invite').textContent=config?'Duelo cargado · '+seconds(config.target)+' a batir':message;
  $('start').textContent=config?'Aceptar duelo →':'Circuito libre';
  $('start').classList.toggle('primary',!!config);$('start-route').hidden=!!config;
}
function readChallengeURL(){
  const fragment=location.hash.slice(1);
  if(/^R[12]\./.test(fragment)){
    location.replace('./'+(fragment.startsWith('R1.')?'clasico.html':'rally.html')+'#'+fragment);
    return;
  }
  setChallenge(decode(fragment));
  if(challenge&&inspecting)toggleInspector(false);
  if(challenge && mode!=='home')showHome();
}
window.addEventListener('hashchange',readChallengeURL);
readChallengeURL();
$('duel').onsubmit=e=>{
  e.preventDefault();
  const code=$('duel-input').value.trim().split('#').pop(), config=decode(code);
  if(config){setChallenge(config);$('start').focus();}
  else setChallenge(null,'El código del desafío es inválido.');
};
for(const id of ['difficulty','level'])$(id).onchange=()=>setChallenge(null);
// Ruta Mundial: salida elegida por el jugador y continuación guardada.
for(const [i,ciudad] of CIUDADES.entries())$('route-start').append(new Option(ciudad.n+' · '+ciudad.p,i));
$('route-start').value=String(load('ruta.salida',1));
$('route-start').onchange=()=>{save('ruta.salida',+$('route-start').value);setChallenge(null);};
function paintContinue(){
  const p=load('ruta.progreso',null), record=load('ruta.record',0);
  const ok=p&&railScene&&p.inicio<CIUDADES.length;
  $('continue-route').hidden=!ok;
  if(ok){
    const parada=rutaParada(p.inicio,p.nivel);
    $('continue-route').textContent='Continuar ruta · Etapa '+parada.etapa+' · '+parada.ciudad.n+(record?' · Récord: etapa '+record:'');
  }
}
paintContinue();
$('start-route').hidden=!railScene;
$('start-route').onclick=()=>{
  const inicio=+$('route-start').value;save('ruta.salida',inicio);
  tallerNuevo();
  begin({ruta:{inicio,nivel:0},rail:true});
};
$('continue-route').onclick=()=>{
  const p=load('ruta.progreso',null);if(!p)return;
  runner=p.pilot<RUNNERS.length?p.pilot:runner;
  begin({ruta:{inicio:p.inicio,nivel:p.nivel},tier:p.tier,pilot:runner,ride:p.ride??vehicle,rail:true});
};
// Segunda oportunidad: el jugador elige mirar un anuncio para recuperar una vida.
$('revive').onclick=async()=>{
  $('revive').disabled=true;
  const gano=await Anuncios.recompensa();
  $('revive').disabled=false;
  if(!gano||mode!=='result'){$('share-status').textContent=gano?'':'El anuncio no terminó. Podés reintentar el tramo.';return;}
  game.revivals++;game.hearts=1;game.flash=2.2;game.burst=0;game.slide=0;
  game.news='¡Segunda oportunidad! Una vida extra.';game.headline=2.5;
  mode='play';clearInput();accumulator=0;
  $('result').hidden=true;$('hud').hidden=false;$('controls').hidden=false;
  updateHUD();
};
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;});
$('install').onclick=async()=>{
  if(!installPrompt){$('install-help').showModal();return;}
  await installPrompt.prompt();installPrompt=null;
};
window.addEventListener('appinstalled',()=>{$('install').hidden=true;});
if(matchMedia('(display-mode: standalone)').matches || navigator.standalone || Anuncios.nativo)$('install').hidden=true;
if(!Anuncios.nativo && location.protocol.startsWith('http') && 'serviceWorker' in navigator){
  navigator.serviceWorker.register('./sw.js').catch(()=>{});
}
paintRoster();
new ResizeObserver(layout).observe(canvas);
function animate(ts){
  const elapsed=last?Math.min(.08,(ts-last)/1000):0;
  last=ts;now=ts/1000;
  if(mode==='play'){
    accumulator+=elapsed;
    while(accumulator>=STEP && mode==='play'){if(game.rail)simulateRail(STEP);else simulate(STEP);accumulator-=STEP;}
  }else accumulator=0;
  driveMotor(game,mode==='play');
  draw();requestAnimationFrame(animate);
}
requestAnimationFrame(animate);
