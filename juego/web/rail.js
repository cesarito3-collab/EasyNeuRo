'use strict';

const DISTRICTS = [
  {name:'Puerto Neón', zone:'Aduana nocturna', fog:0x26184c, sky:0x140f37, wall:[0x40326d,0x4a307c,0x236685], lit:0xffba67, edge:0x56dfec, cargo:0x315269},
  {name:'Mercado Elevado', zone:'Trámite exprés', fog:0x312560, sky:0x191034, wall:[0x59305e,0x464c8c,0x623768], lit:0xffcd8f, edge:0xff73b7, cargo:0x674071},
  {name:'Distrito Céntrico', zone:'Peaje sorpresa', fog:0x22245c, sky:0x110f29, wall:[0x32458a,0x3c2c72,0x234a70], lit:0xffd487, edge:0x9975ff, cargo:0x384f88},
  {name:'Canal Industrial', zone:'Operativo selfie', fog:0x153957, sky:0x0b192e, wall:[0x235377,0x296674,0x3e3a72], lit:0xffaa76, edge:0x71f2c8, cargo:0x375d69},
  {name:'Autódromo del Rebusque', zone:'Feria a cielo abierto', fog:0xb2eaf6, sky:0x75d9f2, daylight:true}
];
const PILOT_SHOTS=[['Selfie Rebotadora', 'LIVE', 16736162], ['Sombrero Bumerán', 'PIRI', 15258778], ['Cubito de Tereré', 'HIELO', 7990752], ['Nota de Arpa', 'POLKA', 16770728], ['Billete Recortado', 'AJUSTE', 15779402], ['Pelota Zurda', 'CAÑO', 16766826], ['Palma Sonora', 'PALMAS', 16751584], ['Emoji Gritón', 'CHAT', 5763780], ['Jueguito de Goma', 'DRIBLE', 16764733], ['Destello de Baile', 'BAILE', 6287615], ['Grito de Gol', 'GOOL', 16769146], ['Chorizo Volador', 'BRASA', 16742986], ['Chiste Rápido', 'JAJA', 16739162], ['Nota Tumbada', 'COMPA', 16763981], ['Frijol Saltarín', 'SAZÓN', 14708794], ['Máscara Bumerán', 'LLAVE', 16765498], ['Ladrillo de Goma', 'MURO', 14166063], ['Mini Cohete', 'LANZA', 14278118], ['Billete de Juguete', 'REGALO', 8257418], ['Corazón Partido', 'PENA', 16743096]];
const TRACK_LANE=3.55, WORLD_SCALE=.043, ROW_LENGTH=30;
const railScene=buildRailScene();

function railRoute(stage,tier,seed,daily,nivel=-1){
  const rng=random(seed), hazards=[], pickups=[], signs=[], pads=[], safe=[{x:85,lane:0}];
  // nivel>=0: Ruta Mundial, la dificultad sube de a poco (ver ruta.js)
  const extra=nivel>=0?rutaDificultad(nivel):{filas:0,separacion:1,dobles:0};
  const count=(daily?19:28)+extra.filas;
  let x=635, prior=0;
  const addTokens=(lane,start,n,y=0)=>{
    for(let j=0;j<n;j++)pickups.push({lane,x:start+j*34,air:y,taken:false});
  };
  addTokens(0,245,6);
  for(let row=0;row<count;row++){
    const safeLane=clamp(prior+(rng()>.5?1:-1),-1,1);
    const open=row===0?-1:safeLane;
    const blocked=[-1,0,1].filter(lane=>lane!==open);
    addTokens(open,x-128,7);
    const main=row===0?0:blocked[Math.floor(rng()*blocked.length)];
    const style=row===0?0:Math.floor(rng()*3);
    hazards.push({lane:main,x,kind:style,spent:false,checked:false});
    if(tier===2 || (tier===1&&row%3!==0) || (row>0&&rng()<extra.dobles)){
      hazards.push({lane:blocked.find(lane=>lane!==main),x,kind:row===0?2:row%2===0?1:2,spent:false,checked:false});
    }
    if(row%4===1)addTokens(main,x-95,6,70);
    if(row%5===2)signs.push({x:x-74,joke:true});
    if(DISTRICTS[stage].daylight&&row%5===1)pads.push({x:x+103,lane:open,spent:false});
    if(row%7===4)safe.push({x:x+105,lane:open});
    x+= Math.round(([310,274,240][tier]+Math.floor(rng()*70))*extra.separacion);
    prior=open;
  }
  return {platforms:[],pickups,hazards,signs,pads,safe,finish:x+150};
}

function simulateRail(dt){
  const g=game, car=g.handling;
  g.clock+=dt;
  g.headline-=dt;g.flash-=dt;g.cool-=dt;g.burst-=dt;g.slide-=dt;
  g.festivalBoost=Math.max(0,(g.festivalBoost||0)-dt);
  if(input.lane){
    const before=g.lane;
    g.lane=clamp(g.lane+input.lane,-1,1);
    if(g.lane!==before&&g.y>=GROUND)roadEffect('skid');
    input.lane=0;
  }
  g.side+=(g.lane-g.side)*Math.min(1,dt*13);
  const ground=g.y>=GROUND;
  if(input.slide && ground){ g.slide=.66; input.slide=false; }
  if(input.buffer>0 && ground){
    g.vy=-car.jump;
    g.slide=0;
    input.buffer=0;
    beep(290,690,.15,'triangle');
  }
  input.buffer-=dt;
  if(input.dash && g.cool<=0){
    g.cool=car.cooldown;g.burst=car.burst;
    if(!ground)g.vy=Math.min(g.vy,car.lift?-car.lift:20);
    roadEffect('turbo');
  }
  input.dash=false;
  g.shotCooldown=Math.max(0,g.shotCooldown-dt);
  if(input.fire&&g.shotCooldown===0){
    g.shots.push({x:g.x+19,lane:g.lane,life:.77});
    g.shotCooldown=1.55;beep(460,710,.11,'triangle');
  }
  input.fire=false;
  for(const shot of g.shots){
    const from=shot.x;
    shot.x+=850*dt;shot.life-=dt;
    const hit=g.hazards.find(p=>!p.spent&&!p.checked&&p.kind===0&&p.lane===shot.lane&&p.x>=from&&p.x<=shot.x);
    if(hit){
      hit.spent=true;shot.life=0;g.count+=2;
      railScene?.spark(0,hit.lane,hit.x,PILOT_SHOTS[g.pilot][2],11);
    }
  }
  g.shots=g.shots.filter(shot=>shot.life>0);
  const oldX=g.x;
  g.roadSpeed=g.diff.speed+car.speed+(g.extraSpeed||0)+(g.burst>0?car.push:0)+(g.festivalBoost>0?84:0);
  g.drag=g.slide>0?1:0;
  g.roadSpeed*=factorChasis(g);
  g.x+=g.roadSpeed*dt;
  updateRivales(g,dt);
  const gravity=((g.burst>0&&!ground)?390:input.held&&g.vy<0?1120:1970)*(car.gravity||1);
  g.vy+=gravity*dt;g.y=Math.min(GROUND,g.y+g.vy*dt);
  if(g.y===GROUND&&g.vy>0)g.vy=0;
  g.grounded=g.y===GROUND;
  for(const [i,p] of g.safe.entries()){
    if(i>g.checkpoint&&g.x>=p.x){
      g.checkpoint=i;
      if(i===1&&!muted)playVoice(g.pilot,1);
    }
  }
  for(const p of g.pickups){
    if(p.taken||Math.abs(g.x-p.x)>27||Math.abs(g.side-p.lane)>.34||Math.abs(GROUND-g.y-p.air)>34)continue;
    p.taken=true;g.count++;beep(550,930,.075);
    railScene?.spark(g.side*.5,p.lane,g.x,0xffd184,4);
  }
  for(const p of g.hazards){
    if(p.warned||p.spent||p.checked||p.x-g.x>260||p.x<g.x)continue;
    if(p.pit>=2||(p.kind===2&&g.fauna?.b==='officer')){
      p.warned=true;
      if(Math.abs(g.lane-p.lane)<.5){
        g.news=p.pit===3?'¡Jake bache! Pozo profundo, cambiá de carril.':p.pit?'¡Jake bache!':'¡Jake, zorro! Control adelante.';
        g.headline=1.6;roadEffect('pit-alert');
      }
    }
  }
  for(const p of g.hazards){
    const reach=p.pit===3?36:p.pit===2?23:11;
    if(p.spent||p.checked||oldX>p.x-reach||g.x<p.x-reach)continue;
    p.checked=true;
    if(Math.abs(g.side-p.lane)>(p.pit===3?.52:.43))continue;
    if(p.pit){
      if(p.pit<3&&GROUND-g.y>(p.pit===2?56:23)){g.count+=3;beep(540,855,.11);continue;}
      if(g.flash>0)continue;
      roadEffect(p.pit===3?'pit-deep':'pit-hit');heavyImpact(p.pit===3?'pit-deep':'pit-hit');
      railScene?.spark(0,p.lane,g.x,0x9b9191,p.pit===3?26:13);golpeChasis(g,p.pit===3?30:15);
      g.hearts-=p.pit===3?2:1;g.flash=1.25;g.burst=0;g.slide=0;
      if(g.hearts<=0){finish(false);return;}
      g.news=p.pit===3?'¡Pozo profundo! Se fue media suspensión.':golpeDe(g.pilot);g.headline=2.2;
      continue;
    }
    const jumped=GROUND-g.y>48 && p.kind===0;
    const slid=g.slide>0 && p.kind===1;
    if(jumped||slid){g.count+=3;beep(540,855,.11);continue;}
    if(g.burst>0&&p.kind!==2){
      p.spent=true;g.count+=2;
      railScene?.spark(0,p.lane,g.x,0xff9563,13);roadEffect('rattle');golpeChasis(g,3);
      continue;
    }
    if(g.flash>0)continue;
    g.hearts--;g.flash=1.25;g.burst=0;g.slide=0;golpeChasis(g,12);
    railScene?.spark(0,p.lane,g.x,0xff6b79,18);roadEffect('crash');heavyImpact('pit-hit');
    if(g.hearts<=0){finish(false);return;}
    g.news=golpeDe(g.pilot);g.headline=2.2;
    if(!muted)playVoice(g.pilot,3);
  }
  for(const sign of g.signs){
    if(!sign.seen&&g.x>sign.x-170){
      sign.seen=true;g.headline=3;
      g.news=g.city&&(g.signCount=(g.signCount||0)+1)%2===1?g.city.n+': '+g.city.j:(JOKES[g.stage]||JOKES[0])[1];
    }
  }
  for(const pad of g.pads){
    if(pad.spent||!g.grounded||Math.abs(g.x-pad.x)>22||Math.abs(g.side-pad.lane)>.35)continue;
    pad.spent=true;
    g.festivalBoost=.79;
    g.news='¡Sello exprés! Impulso sin trámite.';
    g.headline=2;
    railScene?.spark(0,pad.lane,g.x,0x56ffe1,14);
    roadEffect('turbo');
  }
  if(g.x>=g.finish)finish(true);
  else if(Math.floor(g.clock*24)!==Math.floor((g.clock-dt)*24))updateHUD();
}

function buildRailScene(){
  const el=document.getElementById('depth');
  if(!el||!window.THREE)return null;
  const T=window.THREE;
  let renderer;
  try{
    renderer=new T.WebGLRenderer({canvas:el,antialias:true,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:true});
  }catch{
    return null;
  }
  const scene=new T.Scene();
  const camera=new T.PerspectiveCamera(58,1,.15,195);
  renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.32;
  const ambient=new T.HemisphereLight(0xbdd5ff,0x5f2449,2.15);
  scene.add(ambient);
  const key=new T.DirectionalLight(0xffdcb3,2.65);
  key.position.set(-6,14,8);scene.add(key);
  const fill=new T.DirectionalLight(0x9c73ff,2.2);
  fill.position.set(12,6,-22);scene.add(fill);
  scene.fog=new T.FogExp2(0x251848,.0135);
  scene.background=new T.Color(0x140f37);

  const material=new Map(), geometry=new Map(), labels=new Map();
  const bendAmount={value:.004};
  function bendMaterial(mat){
    mat.onBeforeCompile=shader=>{
      shader.uniforms.streetCurve=bendAmount;
      shader.vertexShader='uniform float streetCurve;\n'+shader.vertexShader.replace(
        '#include <project_vertex>',`
          vec4 streetWorld=vec4(transformed,1.0);
          #ifdef USE_INSTANCING
            streetWorld=instanceMatrix*streetWorld;
          #endif
          streetWorld=modelMatrix*streetWorld;
          float streetDepth=clamp(-streetWorld.z-4.0,0.0,124.0);
          vec4 mvPosition=viewMatrix*(streetWorld+vec4(streetDepth*streetDepth*streetCurve,0.0,0.0,0.0));
          gl_Position=projectionMatrix*mvPosition;
        `);
    };
    return mat;
  }
  const rng=seed=>{
    let n=seed>>>0;
    return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};
  };
  function paint(color,kind='satin'){
    const id=kind+color;
    if(!material.has(id)){
      material.set(id,bendMaterial(kind==='light'?
        new T.MeshBasicMaterial({color,toneMapped:false}):
        new T.MeshStandardMaterial({color,roughness:kind==='rubber'?.9:.54,metalness:kind==='metal'?.38:.07})));
    }
    return material.get(id);
  }
  function mesh(parent,geo,mat,x,y,z){
    const ob=new T.Mesh(geo,mat);
    ob.position.set(x,y,z);parent.add(ob);
    return ob;
  }
  const cube=new T.BoxGeometry(1,1,1), sphere=new T.SphereGeometry(1,16,12), cylinder=new T.CylinderGeometry(1,1,1,16);
  const cone=new T.ConeGeometry(1,1,16);
  function box(parent,x,y,z,w,h,d,color,kind){
    const ob=mesh(parent,cube,paint(color,kind),x,y,z);
    ob.scale.set(w,h,d);return ob;
  }
  function round(parent,x,y,z,w,h,d,r,color,kind){
    const id=[w,h,d,r].join(',');
    if(!geometry.has(id)){
      const s=new T.Shape(), a=w/2-r,b=h/2-r;
      s.moveTo(-a,-h/2+r*.55);
      s.lineTo(a,-h/2+r*.55);s.quadraticCurveTo(w/2-r*.5,-h/2+r*.55,w/2-r*.5,-b);
      s.lineTo(w/2-r*.5,b);s.quadraticCurveTo(w/2-r*.5,h/2-r*.5,a,h/2-r*.5);
      s.lineTo(-a,h/2-r*.5);s.quadraticCurveTo(-w/2+r*.5,h/2-r*.5,-w/2+r*.5,b);
      s.lineTo(-w/2+r*.5,-b);s.quadraticCurveTo(-w/2+r*.5,-h/2+r*.55,-a,-h/2+r*.55);
      const g=new T.ExtrudeGeometry(s,{depth:Math.max(.05,d-r*.52),steps:1,curveSegments:4,bevelEnabled:true,bevelSegments:2,bevelSize:r*.48,bevelThickness:r*.26});
      g.translate(0,0,-(d-r*.52)/2);geometry.set(id,g);
    }
    return mesh(parent,geometry.get(id),paint(color,kind),x,y,z);
  }
  function ell(parent,x,y,z,rx,ry,rz,color,kind){
    const ob=mesh(parent,sphere,paint(color,kind),x,y,z);ob.scale.set(rx,ry,rz);return ob;
  }
  function pipe(parent,x,y,z,r,h,color,axis='y',kind){
    const ob=mesh(parent,cylinder,paint(color,kind),x,y,z);ob.scale.set(r,h,r);
    if(axis==='x')ob.rotation.z=Math.PI/2;
    if(axis==='z')ob.rotation.x=Math.PI/2;
    return ob;
  }
  function letters(text,ink=0xfde8cf,back=0x281c51){
    const id=[text,ink,back].join('/');
    if(labels.has(id))return labels.get(id);
    const a=document.createElement('canvas');a.width=512;a.height=128;
    const p=a.getContext('2d');
    const color=x=>'#'+x.toString(16).padStart(6,'0');
    p.fillStyle=color(back);p.fillRect(0,0,512,128);
    p.strokeStyle=color(ink);p.lineWidth=7;p.strokeRect(8,9,496,109);
    p.fillStyle=color(ink);p.font='italic 900 56px system-ui';p.textAlign='center';p.textBaseline='middle';
    p.fillText(text,256,66,462);
    const texture=new T.CanvasTexture(a);texture.colorSpace=T.SRGBColorSpace;
    const mat=bendMaterial(new T.MeshBasicMaterial({map:texture,toneMapped:false}));labels.set(id,mat);return mat;
  }
  const signPlane=new T.PlaneGeometry(1,1);
  function sign(parent,text,x,y,z,w,h,ink,back,angle=0){
    const ob=mesh(parent,signPlane,letters(text,ink,back),x,y,z);
    ob.scale.set(w,h,1);ob.rotation.y=angle;
    return ob;
  }
  function shadowTexture(){
    const a=document.createElement('canvas');a.width=64;a.height=64;
    const t=a.getContext('2d'), g=t.createRadialGradient(32,32,3,32,32,31);
    g.addColorStop(0,'#0b0717d9');g.addColorStop(.6,'#0d082466');g.addColorStop(1,'#0d082400');
    t.fillStyle=g;t.fillRect(0,0,64,64);
    return new T.CanvasTexture(a);
  }
  const shadowMat=bendMaterial(new T.MeshBasicMaterial({map:shadowTexture(),transparent:true,depthWrite:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-2}));
  function shadow(parent,x,z,w,d){
    const blob=mesh(parent,signPlane,shadowMat,x,.028,z);blob.rotation.x=-Math.PI/2;blob.scale.set(w,d,1);return blob;
  }
  function batchGroup(source){
    const items=new Map(), ret=new T.Group(), m=new T.Matrix4();
    source.updateMatrixWorld(true);
    source.traverse(node=>{
      if(!node.isMesh)return;
      const id=node.geometry.uuid+node.material.uuid;
      if(!items.has(id))items.set(id,[]);
      items.get(id).push(node);
    });
    for(const list of items.values()){
      if(list.length===1){
        const node=list[0].clone();list[0].matrixWorld.decompose(node.position,node.quaternion,node.scale);ret.add(node);
      }else{
        const merged=new T.InstancedMesh(list[0].geometry,list[0].material,list.length);
        for(const [i,node] of list.entries())merged.setMatrixAt(i,m.copy(node.matrixWorld));
        merged.instanceMatrix.needsUpdate=true;ret.add(merged);
      }
    }
    return ret;
  }

  function topiary(g,x,z,scale,variant){
    const greens=[0x2d8e66,0x328259,0x438d4b];
    shadow(g,x+.48*scale,z-.29*scale,2.75*scale,1.91*scale);
    pipe(g,x,.74*scale,z,.17*scale,1.48*scale,0x8c5b44);
    ell(g,x,1.90*scale,z,.78*scale,1.02*scale,.76*scale,greens[variant%3]);
    ell(g,x-.40*scale,1.80*scale,z+.18*scale,.54*scale,.63*scale,.52*scale,0x4caa68);
    ell(g,x+.15*scale,2.44*scale,z-.13*scale,.53*scale,.55*scale,.52*scale,0x65bc61);
  }
  function flowerBed(g,x,z,tone){
    ell(g,x,-.04,z,1.76,.26,1.46,0x62ae52);
    for(let i=0;i<5;i++){
      const theta=i*Math.PI*.4, cx=x+Math.cos(theta)*.95, cz=z+Math.sin(theta)*.75;
      pipe(g,cx,.28,cz,.032,.51,0x357e4c);
      for(let n=0;n<4;n++){
        const petal=theta+n*Math.PI*.5;
        ell(g,cx+Math.sin(petal)*.13,.54,cz+Math.cos(petal)*.13,.125,.074,.125,tone);
      }
      ell(g,cx,.58,cz,.125,.087,.125,0xffc647);
    }
  }
  function stall(g,x,z,tone,caption){
    const side=Math.sign(x);
    shadow(g,x+.46,z-.28,6.98,6.46);
    box(g,x,.21,z,3.9,.50,4.75,0x8f7997);
    round(g,x,1.13,z,3.72,1.36,3.56,.16,0xffe1ac);
    for(const dz of [-1.61,1.61])pipe(g,x-side*1.48,2.05,z+dz,.109,1.79,0xe6b883);
    box(g,x-side*1.70,1.85,z,.73,.18,3.72,0xaf684f);
    for(let j=0;j<8;j++){
      const roof=box(g,x,2.86,z+(j-3.5)*.50,4.22,.17,.505,j%2?tone:0xfff1bd);
      roof.rotation.z=side*.19;
      round(g,x-side*2.05,2.43,z+(j-3.5)*.5,.23,.37,.501,.095,j%2?tone:0xfff1bd);
    }
    sign(g,caption,x-side*2.20,2.61,z,2.89,.64,0xfff6db,0x155c62,-side*Math.PI/2);
    round(g,x,1.18,z+1.82,2.77,.83,.16,.12,tone);
  }
  function festivalBanner(g,z,title){
    for(const side of [-1,1]){
      round(g,side*6.8,2.48,z,.55,4.98,.71,.14,0x236b76);
      box(g,side*6.8,.17,z,.95,.34,1.11,0xf4cc8c);
      ell(g,side*6.8,5.1,z,.36,.34,.36,0xfbc340);
      pipe(g,side*5.95,1.14,z, .135,2.30,0xf9efd2);
    }
    round(g,0,4.66,z,13.97,.42,.51,.18,0x247b86);
    round(g,0,4.04,z,7.55,1.03,.43,.17,0xe47b63);
    sign(g,title,0,4.02,z+.267,7.15,.91,0xffeeba,0x265766);
    for(let j=-5;j<=5;j++){
      const x=j*1.07, y=5.28+Math.abs(j)*.13;
      const flag=mesh(g,cone,paint([0xf58a50,0xe85a6e,0x4bc1bb,0xf3c649][(j+8)%4]),x,y,z);
      flag.scale.set(.39,.79,.116);flag.rotation.z=Math.PI;
    }
  }
  function festivalStreet(i){
    const g=new T.Group(), r=rng(9826+i*331);
    // Short strips follow the same curved projection as the props and pickup lanes.
    const asphalt=0x46525c, chalk=0xfaf1c5, tiles=12, stride=ROW_LENGTH/tiles;
    for(let j=0;j<tiles;j++){
      const z=-ROW_LENGTH/2+(j+.5)*stride;
      box(g,0,-.29,z,82,.46,stride+.015,0x63ac53);
      box(g,0,-.105,z,12.15,.20,stride+.013,asphalt);
      for(const side of [-1,1]){
        box(g,side*TRACK_LANE*.5,.003,z,.105,.012,1.26,chalk);
        box(g,side*5.80,.003,z,.13,.012,stride+.008,chalk);
        box(g,side*6.12,.032,z,.60,.067,stride+.006,(j%2)?0xf48f65:0xffedc4);
        box(g,side*6.86,-.02,z,.86,.05,stride+.013,0xb89569);
      }
    }
    for(const side of [-1,1]){
      ell(g,side*23,-.57,-7,13,2.28,9,i%2?0x5aab65:0x77b95e);
      ell(g,side*34,-1,-4,14,3.1,12,0x65b17a);
      for(const z of [-10,-1,11]){
        topiary(g,side*(9+r()*5),z,.88+r()*.56,(i+side+5)%3);
        flowerBed(g,side*(7.8+r()*1.6),z+2.6,(i+z+12)%2?0xfff4cb:0xff936b);
      }
      if(i===0)stall(g,side*11,-4,side<0?0xf37c72:0x3ca6a5,side<0?'TERERÉ TURBO':'TALLER DE BACHES');
      if(i===1&&side===1){
        for(let step=0;step<4;step++){
          box(g,10.0+step*.61,.22+step*.32,-2,.72,.43+step*.62,9.6,0xeee1b4);
          box(g,10.0+step*.61,.48+step*.61,-2,.62,.17,9.65,step%2?0x409f9e:0xe27671);
        }
        for(const z of [-6,2])pipe(g,12.1,2.63,z,.13,2.5,0x276669);
        round(g,11.08,3.87,-2,4.09,.25,10.12,.14,0xf7b949);
        sign(g,'TRIBUNA DEL VUELTO',8.95,3.57,-2,5.71,.61,0xffefc9,0x236d69,-Math.PI/2);
      }
      if(i===2&&side===-1){
        const balloonLost=side*14;
        for(let j=0;j<3;j++){
          const x=balloonLost+j*.57,y=5.1+j*.48;
          pipe(g,x,y*.5,3,.024,y-.40,0x9e7d63);
          ell(g,x,y,3,.49,.72,.49,[0xd86786,0xe8bc5e,0x278a93][j]);
          ell(g,x-.12,y+.26,3+.32,.133,.21,.074,0xffdfbc);
        }
        stall(g,-10.9,3,0x6887c6,'VUELTO EN CUPONES');
      }
      for(const z of [-13,4,13]){
        round(g,side*7.48,.39,z,.31,.73,.31,.064,0x268087);
        box(g,side*7.48,.46,z,.326,.13,.326,0xffd16a);
      }
    }
    for(const [x,y,z] of [[9+i*2,11,-11],[-14-i*2,13,5]]){
      ell(g,x,y,z,3.2,.64,1.25,0xf3fcff);
      ell(g,x-.68,y+.52,z,.99,.85,.99,0xf3fcff);
      ell(g,x+.54,y+.46,z,1.2,.78,1.0,0xf3fcff);
    }
    if(i===0)festivalBanner(g,-5,'AUTÓDROMO DEL REBUSQUE');
    if(i===2)festivalBanner(g,-5,'FERIA DEL REBUSQUE');
    return batchGroup(g);
  }

  function street(i,type){
    if(DISTRICTS[type].daylight)return festivalStreet(i);
    const g=new T.Group(), b=DISTRICTS[type], r=rng(9301+type*111+i*73);
    box(g,0,-.24,0,13.4,.43,ROW_LENGTH+.01,0x302b4d);
    for(let lane=-1;lane<=1;lane++){
      const x=lane*TRACK_LANE;
      box(g,x,-.026,0,3.23,.05,ROW_LENGTH,0x3f3b62);
      for(const side of [-1,1]){
        box(g,x+side*.85,.066,0,.10,.11,ROW_LENGTH,0x9aacc8,'metal');
        box(g,x+side*1.55,.011,0,.052,.023,ROW_LENGTH,0x675889,'metal');
      }
      for(let n=-14;n<15;n+=1.50)box(g,x,.019,n,2.24,.055,.28,n%3===0?0x74678d:0x565376);
    }
    for(const side of [-1,1]){
      const x=side*7.75;
      box(g,x,-.04,0,2.33,.54,ROW_LENGTH,0x473962);
      box(g,side*6.56,.24,0,.18,.17,ROW_LENGTH,b.edge,'light');
      box(g,side*6.71,.14,0,.18,.16,ROW_LENGTH,0x2c244b);
      for(let z=-13;z<15;z+=3.1)box(g,x,.247,z,2.05,.035,.047,0x746187);
      for(let z=-10;z<=10;z+=10){
        const tall=[10.2,6.6,13.7,7.6][type]+r()*[9,5,11,5][type]+i*.66,w=3.3+r()*2.7;
        const color=b.wall[Math.floor(r()*b.wall.length)];
        const bx=side*(8.61+w*.45), d=8.6+r()*.86;
        box(g,bx,tall/2,z,w,tall,d,color);
        box(g,bx,.55,z,w+.32,1.1,d+.27,0x282443);
        box(g,bx,tall-.12,z,w+.37,.46,d+.34,0x806c9d);
        box(g,bx,tall*.52,z,w+.07,.15,d+.22,0x8a749e);
        const wall=bx-side*w*.501;
        for(let h=2.7;h<tall-1;h+=2.12){
          for(let dz=-d/2+.83;dz<d/2-.25;dz+=1.52){
            const glow=r()>.25;
            box(g,wall,h,z+dz,.09,1.33,1.08,0x271c3f);
            box(g,wall-side*.054,h+.025,z+dz,.029,1.12,.88,glow?(r()>.21?b.lit:b.edge):0x535073,glow?'light':undefined);
            if(glow)box(g,wall-side*.071,h+.17,z+dz-.09,.015,.64,.024,0xffffd2,'light');
          }
        }
        for(const dz of [-d*.5,d*.5])box(g,wall-side*.068,tall*.5,z+dz,.15,tall,.17,0x765e91);
        if(type===1){
          for(let j=0;j<7;j++){
            const canopy=box(g,wall-side*.62,2.33,z+(j-3)*.49,1.28,.12,.50,j%2?0xad4f99:0xeca8c2);
            canopy.rotation.z=side*.19;
          }
          box(g,wall-side*1.22,2.20,z,.075,.23,3.52,0xf2bb8f);
        }else if(type===3){
          for(const dz of [-2.3,2.1]){
            pipe(g,bx,tall+.91,z+dz,.41,1.9,0x745c8b,'y','metal');
            pipe(g,bx,tall+1.85,z+dz,.49,.19,b.edge,'y','light');
          }
        }
        if(type===2&&z===0){
          box(g,wall-side*.22,7.91,z,.40,2.20,5.0,0x653768);
          sign(g,'TRÁMITE 24 H',wall-side*.432,7.91,z,4.71,1.95,0xffb1ec,0x452154,-side*Math.PI/2);
        }
        if((i+z+side)%3===0){
          box(g,wall-side*.26,4.95,z+2,.47,1.38,3.05,0x2d214c);
          sign(g,['ADUANA','TASA 2×1','FILA VIP','SIN SISTEMA'][(Math.abs(i+z+side))%4],
            wall-side*.505,4.96,z+2,2.88,1.09,b.edge,0x2b2352,-side*Math.PI/2);
        }
      }
      for(const z of [-10,7]){
        pipe(g,side*7.1,1.9,z,.089,3.76,0x79739c);
        box(g,side*6.72,3.78,z,.85,.095,.11,0x78779e,'metal');
        round(g,side*6.31,3.69,z,.52,.22,.35,.1,0x6f658c);
        box(g,side*6.30,3.58,z,.40,.045,.25,b.lit,'light');
      }
    }
    if(i%2===0){
      box(g,0,7.42,-4,14.15,.29,.84,0x3e335d,'metal');
      box(g,0,7.25,-4,13.23,.055,.06,b.edge,'light');
      sign(g,['PUERTO / MUELLE 04','MERCADO / ACCESO B','DISTRITO / VÍA ALTA','CANAL / ZONA 08'][type],0,6.81,-3.51,5.75,.95,b.lit,0x271b4c);
    }
    const lampColor=b.edge;
    if(type===0){
      // Dock cranes and painted containers.
      for(const x of [-9.3,9.3]){
        box(g,x,4.6,0,.36,8.6,.42,0xeca45d,'metal');
        box(g,x,8.76,-2.1,.51,.43,5.1,0xeca45d,'metal');
        pipe(g,x,7.1,-4.4,.031,2.8,0xb8b5ca);
        box(g,x,5.62,-4.4,.48,.33,.48,0xc98263);
      }
    }else if(type===1){
      for(const z of [-11,2,11]){
        box(g,-7.75,1.23,z,1.53,1.8,2.15,0x7f497d);
        for(let j=0;j<5;j++)box(g,-7.47,2.24,z+(j-2)*.40,1.95,.11,.41,j%2?0xffa96e:0xf6d6aa);
      }
    }else if(type===2){
      for(const x of [-8.7,8.7]){
        box(g,x,3.3,5,.58,5.92,1.32,0x46324c);
        sign(g,'TURNO 000',x,5.12,5.69,1.23,.66,lampColor,0x271a40);
        box(g,x,6.32,5,.66,.19,1.39,lampColor,'light');
      }
    }else{
      for(const x of [-9,9]){
        pipe(g,x,2.5,6,.91,4.67,0x466582,'y','metal');
        pipe(g,x,4.77,6,.97,.17,lampColor,'y','light');
        box(g,x,1.21,6,1.82,.18,1.76,0x8494ac);
      }
    }
    return batchGroup(g);
  }
  const segments=new T.Group();scene.add(segments);
  const versions=[];
  let shownDistrict=-1;
  function setupDistrict(index){
    if(shownDistrict===index)return;
    shownDistrict=index;segments.clear();
    const district=DISTRICTS[index];
    scene.fog.color.setHex(district.fog);scene.background.setHex(district.sky);
    const day=district.daylight;
    scene.fog.density=day?.0105:.0135;
    renderer.toneMappingExposure=day?1.08:1.32;
    ambient.color.setHex(day?0xd2edff:0xbdd5ff);
    ambient.groundColor.setHex(day?0x75a35b:0x5f2449);
    ambient.intensity=day?1.94:2.15;
    key.color.setHex(day?0xffecd0:0xffdcb3);
    key.intensity=day?2.62:2.65;
    fill.color.setHex(day?0xb4e9fa:0x9c73ff);
    fill.intensity=day?.66:2.2;
    if(!versions[index])versions[index]=[0,1,2].map(i=>street(i,index));
    for(let i=0;i<8;i++)segments.add(versions[index][i%3].clone());
  }

  const modelKit={T,ell,box,round,pipe,sign};
  function classicRide(g,index,pilot){
    const [chassis,highlight]=themeColors(pilot), wheels=[];
    const big=index===2, moto=index===1, hover=index===3;
    if(hover){
      ell(g,0,.49,0,1.03,.37,1.56,chassis,'metal');
      ell(g,0,.73,-.24,.63,.24,.71,0x465586,'metal');
      for(const x of [-.82,.82]){
        round(g,x,.47,.13,.26,.29,1.99,.12,0x333c66,'metal');
        box(g,x,.371,.19,.12,.066,1.69,highlight,'light');
        pipe(g,x,.24,.78,.16,.1,0x6dffe5,'y','light');
      }
    }else{
      const r=big?.44:moto?.34:.28;
      for(const z of [-.91,.94])for(const x of moto?[0]:[-.83,.83]){
        const tire=new T.Group();g.add(tire);tire.position.set(x,r,z);
        pipe(tire,0,0,0,r,big?.35:.25,0x222440,'x','rubber');
        for(const side of [-1,1]){
          pipe(tire,side*(big?.186:.135),0,0,r*.66,.029,0x42476c,'x','metal');
          pipe(tire,side*(big?.203:.154),0,0,r*.37,.055,highlight,'x','metal');
        }
        for(let i=0;i<8;i++){
          const angle=i*Math.PI/4;
          const b=box(tire,0,Math.cos(angle)*(r-.012),Math.sin(angle)*(r-.012),big?.341:.235,.074,.14,0x34304e);
          b.rotation.x=angle;
        }
        wheels.push(tire);
      }
      round(g,0,big?.76:moto?.55:.44,.0,big?1.64:moto?.57:1.46,big?.56:.38,big?2.79:moto?1.99:2.62,.16,chassis,'metal');
      round(g,0,big?.55:.37,1.20,big?1.66:moto?.49:1.56,.21,.29,.088,0x555775,'metal');
      if(big){
        round(g,0,1.17,-.11,1.48,.63,1.34,.16,chassis,'metal');
        round(g,0,1.24,.572,1.29,.34,.065,.05,0x345284,'metal');
        for(const side of [-1,1])pipe(g,side*.79,1.0,.62,.082,.72,0x747aa1,'y','metal');
      }else if(moto){
        round(g,0,.81,.39,.63,.16,.55,.07,0x26364c);
        box(g,0,.93,-.56,.77,.10,.12,0x83b5bb,'metal');
      }else{
        round(g,0,.6,-.33,1.14,.18,1.02,.08,highlight,'metal');
        for(const side of [-1,1])box(g,side*.64,.62,.92,.057,.38,.065,0x3b3a56,'metal');
        round(g,0,.80,.98,1.76,.123,.32,.06,highlight,'metal');
      }
    }
    for(const side of [-1,1]){
      const x=side*(moto?.16:.56), y=big?.76:hover?.55:.48;
      round(g,x,y,hover?1.16:1.36,.23,.14,.062,.045,0xff6b9a,'light');
      round(g,x,y,hover?-1.22:-1.29,.25,.145,.055,.04,0xfff1b4,'light');
    }
    const badge=String(pilot+31);
    const badgeY=big?.78:moto?.50:hover?.53:.48;
    sign(g,badge,0,badgeY,hover?1.46:1.45,moto?.27:.44,.19,highlight,0x302547);
    if(!moto)sign(g,badge,0,big?.80:.48,hover?-1.55:-1.34,.45,.18,highlight,0x302547,Math.PI);
    const thrust=new T.Group();g.add(thrust);
    for(const side of [-1,1]){
      ell(thrust,side*.43,.35,1.34,.105,.102,.54,highlight,'light');
      ell(thrust,side*.43,.35,1.55,.071,.067,.38,0xffffff,'light');
    }
    return {wheels,thrust,hover,seat:[0,big?1.49:moto?1.10:hover?1.02:.94,big?-.17:.24]};
  }
  // Arma vehículo + piloto. El vehículo va achicado (RIDE_SCALE) y el piloto
  // agrandado (RIDER_SCALE): el personaje siempre se ve más grande que lo que maneja.
  function car(index,pilot,world=scene){
    const g=new T.Group(), body=new T.Group(), driverKit=new T.Group();
    g.add(body,driverKit);
    let ride;
    if(index===SIGNATURE_RIDE){
      ride=buildSignatureKart(body,pilot,modelKit);
      ride.hover=SIGNATURE_KARTS[pilot].chassis===3;
    }else if(index>=4)ride=buildRideVehicle(body,index,pilot,modelKit);
    else ride=classicRide(body,index,pilot);
    body.scale.setScalar(RIDE_SCALE);
    const [sx,sy,sz]=ride.seat;
    driverKit.position.set(sx*RIDE_SCALE,sy*RIDE_SCALE,sz*RIDE_SCALE);
    driverKit.scale.setScalar(RIDER_SCALE);
    const head=buildPilot(driverKit,pilot,0,0,0,modelKit);
    return {g,wheels:ride.wheels,head,hover:ride.hover,shadow:shadow(world,0,0,2.72*RIDE_SCALE,3.49*RIDE_SCALE),thrust:ride.thrust};
  }

  function striped(parent,w,y,z){
    box(parent,0,y,z,w,.41,.25,0xf58155,'metal');
    for(let i=-3;i<=3;i++){
      const mesh=box(parent,i*.32,y,z+.132,.11,.33,.014,0xffe8bb,'light');
      mesh.rotation.z=-.39;
    }
  }
  function festivalObstacle(kind){
    const g=new T.Group(), coral=0xed8359, cream=0xffedc4, mint=0x359c91, dark=0x2c5762;
    shadow(g,0,.16,3.33,1.65);
    if(kind===0){
      for(const x of [-.96,.96]){
        round(g,x,.19,0,.43,.38,.65,.08,dark);
        round(g,x,.53,0,.26,.78,.28,.06,coral);
        ell(g,x,.93,.01,.11,.105,.11,0xfac543,'light');
      }
      round(g,0,.64,0,2.45,.29,.36,.10,coral);
      for(let j=-3;j<=3;j++){
        const strip=box(g,j*.30,.64,.179,.13,.215,.024,cream);
        strip.rotation.z=.48;
      }
      sign(g,'BACHE EN PAUSA',0,.31,.286,1.36,.315,cream,dark);
    }else if(kind===1){
      for(const x of [-1.29,1.29]){
        round(g,x,.98,0,.27,1.95,.35,.08,mint);
        round(g,x,.13,0,.39,.26,.64,.09,dark);
        box(g,x,.61,.186,.23,.19,.014,cream);
      }
      round(g,0,1.90,0,2.84,.41,.40,.13,0xf0b244);
      sign(g,'↓  AGACHATE  ↓',0,1.90,.212,2.42,.36,0xfff0d4,dark);
      for(const x of [-1.14,1.14])box(g,x,1.68,.21,.22,.08,.05,mint,'light');
    }else{
      round(g,0,1.07,-.40,2.40,2.12,1.71,.16,mint);
      round(g,0,.28,-.41,2.60,.54,1.87,.14,dark);
      round(g,0,2.18,-.40,2.70,.42,1.93,.16,coral);
      round(g,0,1.24,.46,1.54,.66,.096,.11,cream);
      sign(g,'FILA ÚNICA',0,1.26,.515,1.47,.38,cream,dark);
      for(const x of [-1.09,1.09])box(g,x,1.39,.491,.095,.88,.04,cream);
      round(g,0,2.48,-.07,1.07,.26,.42,.11,0xfbc658);
      round(g,0,2.71,-.07,.64,.30,.42,.11,coral);
    }
    return batchGroup(g);
  }

  function obstacle(type,kind){
    const g=new T.Group(), b=DISTRICTS[type];
    if(b.daylight)return festivalObstacle(kind);
    if(kind===0){
      round(g,0,.26,0,2.60,.39,.73,.10,0x3c324d);
      for(const x of [-1.04,1.04]){
        round(g,x,.52,0,.22,.84,.23,.065,0xa66355);
        ell(g,x,.95,.06,.135,.119,.11,0xffb749,'light');
      }
      striped(g,2.50,.62,.095);
      sign(g,['MUELLE EN OBRA','PUESTO CERRADO','PEAJE SORPRESA','BACHE CON WIFI'][type],0,.32,.38,1.32,.33,0xffdfae,0x3a2946);
    }else if(kind===1){
      for(const x of [-1.27,1.27]){
        round(g,x,1.23,0,.23,2.42,.27,.055,0x6a4a7b,'metal');
        box(g,x,.19,0,.45,.18,.52,0x3e3256);
      }
      round(g,0,1.87,0,2.76,.30,.38,.09,0x2c3158,'metal');
      for(const x of [-.8,0,.8])box(g,x,1.70,.13,.26,.062,.06,b.edge,'light');
      sign(g,'AGACHATE',0,1.88,.206,1.34,.33,0xffe4a9,0x322547);
    }else{
      round(g,0,1.34,-2.18,2.86,2.67,5.24,.19,b.cargo,'metal');
      for(let z=-4.45;z<.4;z+=.48)for(const x of [-1.43,1.43]){
        box(g,x,1.4,z,.075,2.32,.071,0x7482a6,'metal');
      }
      for(const x of [-1.26,1.26]){
        box(g,x,1.32,.49,.15,2.61,.105,0x736487,'metal');
        box(g,x*.81,.43,.48,.19,.12,.066,0xff5975,'light');
      }
      box(g,0,.21,.50,2.62,.19,.19,0x282645);
      box(g,0,2.58,.50,2.70,.17,.19,0x787a9a);
      box(g,0,1.42,.511,.046,2.22,.045,0x332541);
      sign(g,'CARGA',0,1.26,.531,1.72,.42,b.edge,0x2a2249);
      box(g,0,1.70,.552,1.88,.058,.034,b.edge,'light');
    }
    return batchGroup(g);
  }
  const coins=new T.Group();scene.add(coins);
  const tokenMat=paint(0xffbd39,'metal'), coreMat=paint(0xffff94,'light');
  const tokenGeo=new T.CylinderGeometry(.31,.31,.105,16);
  tokenGeo.rotateX(Math.PI/2);
  const emblem=new T.BoxGeometry(.19,.19,.019);emblem.rotateZ(Math.PI*.25);
  const tokenPool=new T.InstancedMesh(tokenGeo,tokenMat,128);
  const tokenCore=new T.InstancedMesh(emblem,coreMat,128);
  tokenPool.frustumCulled=false;tokenCore.frustumCulled=false;coins.add(tokenPool,tokenCore);
  const mover=new T.Object3D();
  const sceneryObstacles=new T.Group();scene.add(sceneryObstacles);
  const variantCache={};
  const roadPits=new T.Group();scene.add(roadPits);
  const pitPool=[];
  for(const severity of [1,2,3]){
    for(let index=0;index<4;index++){
      const pit=new T.Group();roadPits.add(pit);
      const r=.81+severity*.25, depth=.78+severity*.49;
      const outline=new T.Shape(), lake=new T.Shape();
      for(let point=0;point<=16;point++){
        const a=point*Math.PI/8;
        const edge=(.83+.14*Math.cos(a*3+.5)+.08*Math.sin(a*7));
        const x=Math.cos(a)*r*edge, z=Math.sin(a)*depth*edge;
        if(point===0){outline.moveTo(x,z);lake.moveTo(x*.81,z*.83);}
        else{outline.lineTo(x,z);lake.lineTo(x*.81,z*.83);}
      }
      const rim=mesh(pit,new T.ShapeGeometry(outline),paint(0x443541),0,.035,0);
      rim.rotation.x=-Math.PI/2;
      const water=mesh(pit,new T.ShapeGeometry(lake),paint(0x110e1b,'metal'),0,.046,0);
      water.rotation.x=-Math.PI/2;
      for(let j=0;j<4;j++){
        const sheen=ell(pit,Math.sin(j*2.6)*.35,.055,(j-1.5)*.20,.16+(.45+.43*Math.sin(j*3))*severity*.13,.008,.032+j*.006,0x564f63,'metal');
        sheen.rotation.y=j*.15;
      }
      if(severity>1){
        for(const side of [-1,1]){
          const x=side*(r*.87+.13);
          pipe(pit,x,.22,depth*.58,.07,.40,0xd98d43);
          ell(pit,x,.43,depth*.58,.093,.071,.085,severity===3?0xff8b54:0xffcb61,'light');
        }
        if(severity===3)sign(pit,'POZO',0,.81,-depth*.78,1.01,.32,0xffedbd,0x712b27);
      }
      pit.visible=false;
      pitPool.push({severity,pit});
    }
  }
  function paintPits(route,cruise){
    for(const entry of pitPool)entry.pit.visible=false;
    for(const p of route){
      const z=cruise-p.x*WORLD_SCALE;
      if(!p.pit||z>8||z<-106)continue;
      const entry=pitPool.find(c=>c.severity===p.pit&&!c.pit.visible);
      if(!entry)continue;
      entry.pit.visible=true;entry.pit.position.set(p.lane*TRACK_LANE,0,z);
    }
  }
  const pool=[];
  function setupTraffic(index,fauna){
    sceneryObstacles.clear();pool.length=0;
    const key=index+':'+(fauna?fauna.j+'/'+fauna.b:'');
    if(!variantCache[key])variantCache[key]=[0,1,2].map(kind=>(fauna&&livingObstacle(fauna,kind,modelKit))||obstacle(index,kind));
    for(let i=0;i<30;i++){
      const kinds=variantCache[key].map(item=>item.clone());
      const wrapper=new T.Group();
      for(const child of kinds)wrapper.add(child);
      sceneryObstacles.add(wrapper);pool.push({wrapper,kinds});
    }
  }

  const finishGate=new T.Group();scene.add(finishGate);
  for(const x of [-5.3,5.3]){
    round(finishGate,x,2.3,0,.27,4.58,.50,.10,0x8165ad,'metal');
    box(finishGate,x,2.2,.258,.16,3.9,.032,0x99ffdc,'light');
  }
  round(finishGate,0,4.41,0,11,.68,.66,.16,0x4c3b77);
  for(let i=0;i<16;i++)for(let j=0;j<2;j++)box(finishGate,(i-7.5)*.347,4.47+j*.20,.338,.333,.19,.024,(i+j)%2===0?0xffefbd:0x312449,'light');
  sign(finishGate,'META',0,4.03,.369,2.02,.47,0xfff2b2,0x322250);
  const festivalFinish=new T.Group();scene.add(festivalFinish);
  festivalBanner(festivalFinish,0,'META / VUELTO EN CHISTES');
  const festivalMarkings=new T.Group();
  for(let i=0;i<15;i++)for(let j=0;j<2;j++){
    box(festivalMarkings,(i-7)*.39,.005,j*.36-.175,.39,.018,.36,(i+j)%2?0x374e57:0xf6ebc2);
  }
  festivalFinish.add(batchGroup(festivalMarkings));
  const pads=new T.Group();scene.add(pads);
  const padMesh=new T.Group();
  round(padMesh,0,.031,0,2.19,.06,1.82,.025,0x18686a,'metal');
  for(const x of [-.98,.98])box(padMesh,x,.068,0,.07,.035,1.65,0x87ffee,'light');
  for(const z of [-.51,.0,.51]){
    for(const side of [-1,1]){
      const arrow=box(padMesh,side*.33,.075,z,.78,.035,.116,0x87ffee,'light');
      arrow.rotation.y=side*.51;
    }
  }
  const template=batchGroup(padMesh);
  for(let i=0;i<8;i++)pads.add(template.clone());
  const visibleShots=new T.Group();scene.add(visibleShots);
  let shotPilot=-1;
  function paintShots(pilot,shots,cruise,time){
    if(shotPilot!==pilot){
      visibleShots.clear();shotPilot=pilot;
      const [name,stamp,tint]=PILOT_SHOTS[pilot];
      for(let i=0;i<3;i++){
        const model=new T.Group();visibleShots.add(model);
        const form=pilot%5;
        if(form===0)pipe(model,0,0,0,.36,.31,tint,'z','metal');
        if(form===1)ell(model,0,0,0,.31,.31,.39,tint,'metal');
        if(form===2)round(model,0,0,0,.54,.58,.38,.094,tint,'metal');
        if(form===3)mesh(model,new T.OctahedronGeometry(.40),paint(tint,'metal'),0,0,0);
        if(form===4)round(model,0,0,0,.71,.25,.47,.095,tint,'metal');
        sign(model,stamp,0,0,.42,.41,.19,0xffffe4,0x302349);
        const tail=ell(model,0,0,.58,.080,.08,.31,tint,'light');tail.name=name;
      }
    }
    for(const [i,model] of visibleShots.children.entries()){
      const shot=shots[i];
      model.visible=Boolean(shot);
      if(shot){
        model.position.set(shot.lane*TRACK_LANE,.69,cruise-shot.x*WORLD_SCALE);
        model.rotation.z=Math.sin(time*11+i)*.37;
      }
    }
  }
  const shotGeometry=new T.OctahedronGeometry(.16);
  const fragments=[];
  const debris=new T.Group();scene.add(debris);
  for(let i=0;i<45;i++){
    const mat=bendMaterial(new T.MeshBasicMaterial({color:0xffffff,toneMapped:false}));
    const object=mesh(debris,shotGeometry,mat,0,0,0);
    object.visible=false;
    fragments.push({object,mat,time:0});
  }
  function spark(offset,lane,x,color,amount){
    let active=0;
    for(const f of fragments){
      if(f.time>0)continue;
      f.x=(lane+offset)*TRACK_LANE;f.y=.45;f.z=x*WORLD_SCALE;
      f.vx=(Math.random()-.5)*7;f.vy=.8+Math.random()*3.5;f.vz=(Math.random()-.5)*6;
      f.time=.26+Math.random()*.30;f.mat.color.setHex(color);
      if(++active>=amount)break;
    }
  }
  let model=null, modelKey='', trafficDist=-1, lastFrame=0, targetX=0;
  let rivalModels=[], rivalModelKey='';
  let camWidth=0, camHeight=0, previousGame=null;
  function resizeViewport(){
    const rect=el.getBoundingClientRect();
    if(!rect.width||!rect.height)return false;
    if(rect.width!==camWidth||rect.height!==camHeight){
      camWidth=rect.width;camHeight=rect.height;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,rect.width<600?1.38:1.55));
      renderer.setSize(camWidth,camHeight,false);
      camera.aspect=rect.width/rect.height;
      camera.fov=camera.aspect<.83?68:55;
      camera.updateProjectionMatrix();
    }
    return true;
  }
  function show(gameState,time,menu,stage,vehicle,pilot){
    if(!resizeViewport())return;
    inspectionFrame='';
    setupDistrict(stage);
    const fauna=menu?null:gameState.fauna||null, trafficKey=stage+':'+(fauna?fauna.j+'/'+fauna.b:'');
    if(trafficDist!==trafficKey){trafficDist=trafficKey;setupTraffic(stage,fauna);}
    if(previousGame!==gameState){
      previousGame=gameState;
      for(const f of fragments){f.time=0;f.object.visible=false;}
    }
    const id=vehicle<0?0:vehicle, match=id+':'+pilot;
    if(match!==modelKey){
      if(model){scene.remove(model.g,model.shadow);}
      model=car(id,pilot);scene.add(model.g);modelKey=match;
    }
    const rivals=menu?null:gameState.rivals;
    const rivalKey=rivals?rivals.map(r=>r.ride+':'+r.pilot).join(','):'';
    if(rivalKey!==rivalModelKey){
      for(const m of rivalModels)scene.remove(m.g,m.shadow);
      rivalModels=rivals?rivals.map(r=>{const m=car(r.ride,r.pilot);scene.add(m.g);return m;}):[];
      rivalModelKey=rivalKey;
    }
    const dt=Math.max(0,Math.min(.045,time-lastFrame));
    lastFrame=time;
    const cruise=menu?(64+time*6):gameState.x*WORLD_SCALE;
    const fair=DISTRICTS[stage].daylight;
    bendAmount.value=(fair?.0062:.0048)*Math.sin(.83+cruise*.023+stage*1.4);
    const phase=cruise%ROW_LENGTH;
    for(let i=0;i<segments.children.length;i++)segments.children[i].position.z=phase+ROW_LENGTH*(1-i);
    const side=menu?(camera.aspect>1.35?.90:0):gameState.side;
    const px=side*TRACK_LANE;
    const air=menu?0:(GROUND-gameState.y)*.023;
    const active=!menu&&(gameState.burst>0||gameState.festivalBoost>0);
    const slide=menu?0:gameState.slide>0?1:0;
    const bob=model.hover?.15+Math.sin(time*8)*.085:0;
    model.g.position.set(px,.048+air+bob,0);
    model.g.rotation.y=menu?2.45:clamp((gameState.side-gameState.lane)*.48,-.37,.37);
    model.g.rotation.x=menu?0:clamp(-gameState.vy*.00028,-.26,.28);
    model.g.scale.y+=(1-slide*.39-model.g.scale.y)*Math.min(dt*15,1);
    model.shadow.position.x=px;
    model.shadow.scale.set(2.72*RIDE_SCALE+air*.32,3.49*RIDE_SCALE+air*.32,1);
    model.g.visible=menu||gameState.flash<=0||Math.floor(gameState.flash*13)%2===0;
    model.thrust.visible=active||model.hover;
    model.thrust.scale.z=active?1.55+Math.sin(time*68)*.32:.29;
    for(const w of model.wheels)w.rotation.x=cruise*2.48;
    model.head.rotation.y=Math.sin(time*3)*(menu?.13:.035);
    if(menu)posePilot(model.head,'ride',time,{steer:Math.sin(time*1.3)*.4});
    else if(gameState.x>=gameState.finish)posePilot(model.head,'dance',time);
    else if(gameState.flash>.6)posePilot(model.head,'hit',time);
    else posePilot(model.head,'ride',time,{steer:clamp((gameState.side-gameState.lane)*1.6,-1,1)});
    for(const [i,m] of rivalModels.entries()){
      const r=rivals[i], z=cruise-r.x*WORLD_SCALE;
      const seen=z>-122&&z<12;
      m.g.visible=m.shadow.visible=seen;
      if(!seen)continue;
      const sway=r.lane-r.side;
      m.g.position.set(r.side*TRACK_LANE,.048+(m.hover?.15+Math.sin(time*8+i)*.085:0),z);
      m.g.rotation.set(0,clamp(sway*.48,-.37,.37),0);
      m.shadow.position.set(r.side*TRACK_LANE,m.shadow.position.y,z);
      for(const w of m.wheels)w.rotation.x=(r.x*WORLD_SCALE)*2.48;
      m.thrust.visible=m.hover;
      posePilot(m.head,r.finish?'dance':'ride',time+i,{steer:clamp(sway*1.6,-1,1)});
    }
    targetX+=(px-targetX)*Math.min(dt*6.5,1);
    const narrow=camera.aspect<.83;
    if(menu){
      camera.position.set(narrow?0:-1.40,narrow?4.8:4.02,narrow?11.9:9.5);
      camera.lookAt(narrow?0:-1.65,1.52,-16);
    }else{
      camera.position.set(targetX*.31,narrow?5.7:4.45,narrow?12.9:8.95);
      camera.position.y+=air*.15;
      camera.lookAt(targetX*.64,narrow?-.20:1.42,-15.9);
    }
    const end=menu?-999:cruise-gameState.finish*WORLD_SCALE;
    finishGate.visible=!fair && end>-126 && end<12;
    festivalFinish.visible=fair && end>-126 && end<12;
    finishGate.position.z=festivalFinish.position.z=end;
    pads.visible=fair;
    let padCount=0;
    if(fair){
      const entries=menu?[{x:(cruise+10.5)/WORLD_SCALE,lane:1}]:gameState.pads;
      for(const pad of entries){
        const z=cruise-pad.x*WORLD_SCALE;
        if(pad.spent||z>9||z<-112||padCount>=pads.children.length)continue;
        const model=pads.children[padCount++];
        model.visible=true;model.position.set(pad.lane*TRACK_LANE,0,z);
      }
    }
    for(let i=padCount;i<pads.children.length;i++)pads.children[i].visible=false;
    let obCount=0,tokenCount=0;
    const route=menu?
      [{lane:-1,x:(cruise+16)/WORLD_SCALE,kind:2},{lane:1,x:(cruise+26)/WORLD_SCALE,kind:2},
       {lane:0,x:(cruise+18)/WORLD_SCALE,kind:0},{lane:0,x:(cruise+39)/WORLD_SCALE,kind:1}]
      :gameState.hazards;
    for(const p of route){
      const z=cruise-p.x*WORLD_SCALE;
      if(p.pit||p.spent||z>9||z<-147||obCount>=pool.length)continue;
      const instance=pool[obCount++];
      const action=animateLivingObstacle(instance.kinds[p.kind],time,p.x*.012);
      instance.wrapper.visible=true;instance.wrapper.position.set(p.lane*TRACK_LANE,action,z);
      for(let i=0;i<3;i++)instance.kinds[i].visible=i===p.kind;
    }
    for(let i=obCount;i<pool.length;i++)pool[i].wrapper.visible=false;
    paintPits(route,cruise);
    const collecting=menu?Array.from({length:12},(_,i)=>({x:(cruise+7+i*2.1)/WORLD_SCALE,lane:i>6?1:0,air:0})):gameState.pickups;
    for(const p of collecting){
      const z=cruise-p.x*WORLD_SCALE;
      if(p.taken||z>6||z<-133||tokenCount>=128)continue;
      mover.position.set(p.lane*TRACK_LANE,.58+p.air*.023+Math.sin(time*6+z*.3)*.09,z);
      mover.rotation.set(.04,time*4+z*.093,0);mover.scale.setScalar(1);mover.updateMatrix();
      tokenPool.setMatrixAt(tokenCount,mover.matrix);
      mover.translateZ(.071);mover.updateMatrix();
      tokenCore.setMatrixAt(tokenCount++,mover.matrix);
    }
    tokenPool.count=tokenCore.count=tokenCount;
    tokenPool.instanceMatrix.needsUpdate=tokenCore.instanceMatrix.needsUpdate=true;
    for(const f of fragments){
      f.time-=dt;
      f.object.visible=f.time>0&&!menu;
      if(!f.object.visible)continue;
      f.x+=f.vx*dt;f.y+=f.vy*dt;f.z+=f.vz*dt;f.vy-=7*dt;
      f.object.position.set(f.x,f.y,cruise-f.z);
      f.object.rotation.x+=dt*9;f.object.rotation.z+=dt*7;
    }
    paintShots(pilot,menu?[]:gameState.shots,cruise,time);
    renderer.render(scene,camera);
  }


  const gallery=new T.Scene(), galleryCamera=new T.PerspectiveCamera(33,1,.05,48);
  gallery.background=new T.Color(0x201a3d);
  gallery.add(new T.HemisphereLight(0xe9efff,0xd4a5bc,1.9));
  const portraitLight=new T.DirectionalLight(0xffe4ca,2.85);
  portraitLight.position.set(-3,4,-5);gallery.add(portraitLight);
  const portraitFill=new T.DirectionalLight(0xa5cafa,1.45);
  portraitFill.position.set(4,2,4);gallery.add(portraitFill);
  const display=new T.Group();
  gallery.add(display);
  let galleryKey='', inspectionFrame='';
  const exhibitBounds=new T.Box3(), exhibitCenter=new T.Vector3(), exhibitSize=new T.Vector3();
  let galleryHead=null;
  function inspect(pilot,vehicle,view,angle,time){
    if(!resizeViewport())return;
    const face=view==='face';
    const key=[pilot,vehicle,view].join(':');
    const animated=time!==undefined&&!window.poseFija;
    const frame=[key,angle,camWidth,camHeight].join(':');
    if(frame===inspectionFrame&&!animated)return;
    if(key!==galleryKey){
      display.clear();
      let head;
      if(face)head=buildPilot(display,pilot,0,0,0,modelKit);
      else{
        const preview=car(vehicle,pilot,display);
        preview.thrust.visible=false;
        display.add(preview.g);
        head=preview.head;
      }
      head.userData.likenessReady?.then(()=>{if(key===galleryKey)inspectionFrame='';});
      galleryHead=head;
      posePilot(head,face?'dance':'ride',0,{seated:!face});
      exhibitBounds.setFromObject(display).getCenter(exhibitCenter);
      exhibitBounds.getSize(exhibitSize);
      if(face&&!window.poseFija){
        // Pedestal hexagonal con borde luminoso, como en las fichas de personaje.
        const base=new T.Group(), r=Math.max(exhibitSize.x,exhibitSize.z)*.62, y=exhibitBounds.min.y;
        const hex=new T.CylinderGeometry(r,r*1.08,.09,6);
        const top=new T.Mesh(hex,paint(0x1d2a52,'metal'));top.position.y=y-.05;base.add(top);
        const rim=new T.Mesh(new T.CylinderGeometry(r*1.09,r*1.09,.03,6),paint(0x56dfec,'light'));rim.position.y=y-.075;base.add(rim);
        const low=new T.Mesh(new T.CylinderGeometry(r*1.18,r*1.26,.08,6),paint(0x141c38,'metal'));low.position.y=y-.13;base.add(low);
        base.rotation.y=Math.PI/6;display.add(base);
      }
      galleryKey=key;
    }
    if(animated)posePilot(galleryHead,'dance',time,{seated:!face});
    else posePilot(galleryHead,face?'stand':'ride',0,{seated:!face});
    const aspect=camWidth/camHeight, radians=angle*Math.PI/180;
    const fit=Math.max(exhibitSize.y,Math.max(exhibitSize.x,exhibitSize.z)/Math.min(aspect,1.4));
    const radius=fit/(2*Math.tan(galleryCamera.fov*Math.PI/360))*(face?1.39:1.49);
    galleryCamera.aspect=aspect;galleryCamera.updateProjectionMatrix();
    galleryCamera.position.set(exhibitCenter.x+Math.sin(radians)*radius,
      exhibitCenter.y+(face?.045:.29)*radius,exhibitCenter.z-Math.cos(radians)*radius);
    galleryCamera.lookAt(exhibitCenter);
    renderer.render(gallery,galleryCamera);
    inspectionFrame=frame;
  }

  el.addEventListener('webglcontextlost',e=>{
    e.preventDefault();
    if(mode==='play')pause();
    $('headline').hidden=false;
    $('headline').textContent='Se interrumpió el modo 3D. Recargá la página para volver.';
  });
  return {show,spark,inspect};
}
