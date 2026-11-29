'use strict';

const pilotMeshes=new WeakMap();
const headRings=[
  [-.328,.035,.040,.070],
  [-.300,.119,.111,.053],
  [-.257,.193,.165,.024],
  [-.191,.247,.214,.024],
  [-.119,.271,.227,.032],
  [-.031,.292,.235,.038],
  [.050,.297,.242,.036],
  [.133,.287,.240,.036],
  [.212,.267,.221,.042],
  [.282,.232,.191,.061],
  [.336,.166,.133,.075],
  [.367,.090,.068,.080],
  [.380,.002,.002,.081]
];

function sculptPilotFace(head,index,pilot,profile,T,materials,geometries){
  const g=profile.face||{}, n=profile.nose||{}, eye=profile.eyes||{}, brow=profile.brow||{}, mouth=profile.mouth||{};
  const shade=profile.folds??0;
  const skin=new T.Color(pilot.skin), hair=new T.Color(pilot.hair);
  const beard=pilot.beard==null?null:new T.Color(pilot.beard);
  const highlight=new T.Color(0xffd9bf), blush=new T.Color(0xda806a);
  const lip=new T.Color(0x9f575c).lerp(skin,.36);
  const ink=new T.Color(0x522739), teeth=new T.Color(0xfff5df);
  const iris=new T.Color(pilot.eyes??0x4a302a), pupil=new T.Color(0x201a27);
  const white=new T.Color(0xfff2dc), eyeShade=new T.Color(0xe3bfc1);
  const pi=Math.PI;
  const xEye=.115*(eye.spacing??1), yEye=.097+(eye.y??0);
  const xNose=.058*(n.width??1), noseLength=n.length??1;
  const eyeAperture=eye.aperture??1;
  const eyeWidth=.084*(eye.width??1);
  const doubleChin=g.doubleChin??0;
  const chinShift=g.chinY??0;
  const blend=(a,b,t)=>a+(b-a)*t;
  const gaussian=(x,y,sx,sy)=>Math.exp(-((x/sx)**2)-((y/sy)**2));
  const smooth=(lo,hi,x)=>{
    const q=Math.max(0,Math.min(1,(x-lo)/(hi-lo)));
    return q*q*(3-2*q);
  };
  function knot(table,y,column){
    let i=0;
    while(i<table.length-2&&y>table[i+1][0])i++;
    const a=table[i], b=table[i+1], p=table[Math.max(0,i-1)], q=table[Math.min(table.length-1,i+2)];
    const dy=b[0]-a[0], t=Math.max(0,Math.min(1,(y-a[0])/dy));
    const av=a[column], bv=b[column];
    const am=(bv-p[column])*dy/(b[0]-p[0]), bm=(q[column]-av)*dy/(q[0]-a[0]);
    const t2=t*t, t3=t2*t;
    return (2*t3-3*t2+1)*av+(t3-2*t2+t)*am+(-2*t3+3*t2)*bv+(t3-t2)*bm;
  }
  function section(y){
    const yBase=y-chinShift*smooth(-.067,-.305,y);
    const low=Math.exp(-(((yBase+.193)/.104)**2));
    const tip=Math.exp(-(((yBase+.287)/.057)**2));
    const cheeks=Math.exp(-(((yBase+.009)/.099)**2));
    const rx=knot(headRings,yBase,1)*(g.width??1)*
      (1+((g.jaw??1)-1)*low+((g.chin??1)-1)*tip*.86+((g.cheeks??1)-1)*cheeks*.44);
    const rz=knot(headRings,yBase,2)*(g.depth??1);
    return [Math.max(.001,rx),Math.max(.001,rz),knot(headRings,yBase,3)];
  }
  const noseRings=[
    [0, .72, 0], [.09,1.00,.43], [.22,1.02,1.00],
    [.38,.79,.79], [.63,.62,.51], [.84,.58,.25], [1,.48,0]
  ];
  function faceBeard(x,y){
    if(!beard)return 0;
    const edge=pilot.style==='friar'||pilot.style==='silver'?.116:.100;
    const yLimit=-edge+.48*Math.abs(x)+.019*Math.sin(x*49);
    const lipClear=1-gaussian(x,y+.105,.107,.036)*.97;
    return (1-smooth(yLimit-.011,yLimit+.013,y))*lipClear;
  }
  function relief(x,y){
    const xs=Math.abs(x);
    const hook=(n.hook??0)*gaussian(x,y+.026,.094,.090);
    const s=(y+hook+.067*noseLength)/(.253*noseLength);
    let bridge=0;
    if(s>0&&s<1){
      const w=knot(noseRings,s,1)*xNose*(1+((n.tip??1)-1)*Math.exp(-(((s-.23)/.19)**2)));
      const bridgeScale=blend(1,n.bridge??1,smooth(.26,.75,s));
      const pointed=1.6+(n.tip??1)*.48;
      bridge=.124*(n.projection??1)*knot(noseRings,s,2)*bridgeScale*Math.exp(-Math.pow(xs/w,pointed));
    }
    const wings=.031*(n.flare??1)*gaussian(xs-xNose*.86,y+.038*noseLength+(n.hook??0)*.34,.028,.025);
    const cheek=.027*(g.cheeks??1)*gaussian(xs-(.155*(g.width??1)),y+.025,.076,.062);
    const chin=.034*(g.chin??1)*gaussian(x,y+.235-chinShift,.102,.045);
    const jowls=.039*doubleChin*gaussian(x,y+.280-chinShift,.211,.050);
    const jawcrease=.016*doubleChin*gaussian(x,y+.231-chinShift,.187,.015);
    const eyeSocket=.028*(.28+(eye.socket??.15))*gaussian(xs-xEye,y-yEye,.086,.058);
    const cheekbone=.024*(brow.weight??1)*gaussian(xs-xEye,y-yEye-.079,.096,.034);
    const beardMass=.022*faceBeard(x,y)*gaussian(x,y+.211,.215,.173);
    return jawcrease+eyeSocket-bridge-wings-cheek-chin-jowls-cheekbone-beardMass;
  }
  function surfaceFromSection(x,y,ring){
    const [rx,rz,center]=ring;
    const local=Math.min(1,Math.abs(x/rx));
    const frontal=Math.sqrt(1-local*local);
    return center-rz*Math.pow(frontal,.77)+relief(x,y)*smooth(.02,.61,frontal);
  }
  function surface(x,y){
    return surfaceFromSection(x,y,section(y));
  }
  if(!materials.has('pilotVertex')){
    materials.set('pilotVertex',new T.MeshStandardMaterial({vertexColors:true,roughness:.71,side:T.DoubleSide}));
  }
  const mat=materials.get('pilotVertex');
  function addMesh(id,make){
    const key='face:'+index+':'+id;
    if(!geometries.has(key))geometries.set(key,make());
    const part=new T.Mesh(geometries.get(key),mat);
    part.userData.pilotFacePart=id;
    head.add(part);
  }
  function grid(uCount,vCount,vertex,front=false){
    const positions=[], colors=[],indices=[];
    for(let row=0;row<=vCount;row++){
      for(let col=0;col<=uCount;col++){
        const v=vertex(col/uCount,row/vCount);
        positions.push(v.x,v.y,v.z);
        colors.push(v.color.r,v.color.g,v.color.b);
        if(col===uCount||row===vCount)continue;
        const a=row*(uCount+1)+col, b=a+1, c=a+uCount+1, d=c+1;
        if(front)indices.push(a,c,b,b,c,d);
        else indices.push(a,b,c,b,d,c);
      }
    }
    const geo=new T.BufferGeometry();
    geo.setIndex(indices);
    geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    geo.computeVertexNormals();return geo;
  }
  addMesh('head',()=>grid(96,78,(u,v)=>{
    const y=blend(-.328+Math.min(0,chinShift),.380,v);
    const [rx,rz,center]=section(y);
    const a=(u-.5)*2*pi, c=Math.cos(a), x=rx*Math.sin(a);
    const z=c>0?surfaceFromSection(x,y,[rx,rz,center]):center-rz*c;
    const color=skin.clone();
    if(c>0){
      color.lerp(blush,.22*gaussian(Math.abs(x)-.153,y+.000,.099,.051));
      color.lerp(highlight,.11*gaussian(x,y-.055,.122,.196));
      color.multiplyScalar(1-.08*shade*gaussian(Math.abs(x)-xEye,y-yEye+.052,.081,.040));
      if(beard){
        const fibers=.90+.10*Math.sin(x*340+Math.sin(y*44)*1.3);
        color.lerp(beard,faceBeard(x,y)*.98).multiplyScalar(1-(1-fibers)*faceBeard(x,y));
      }
    }
    return {x,y,z,color};
  },true));

  for(const side of [-1,1]){
    const center=side*xEye;
    const lid=eye.lid??.15, tilt=(eye.tilt??.08)*side;
    function ocular(t,s,layer){
      const x=center+t*eyeWidth;
      const arc=Math.max(0,1-t*t)**.72;
      const yMid=yEye+t*tilt*.10;
      const upper=yMid+.049*eyeAperture*arc*(1-lid*.39);
      const lower=yMid-.030*eyeAperture*arc;
      const y=blend(lower,upper,s);
      const bulge=.038*arc*Math.sin(pi*s);
      if(layer==='white'){
        const hx=(x-center+side*.001)/(.037*(eye.iris??1));
        const hy=(y-yEye-.001)/(.037*(eye.iris??1));
        const distance=Math.hypot(hx,hy);
        const color=white.clone().lerp(eyeShade,smooth(.72,1,s)*(.24+lid*.50));
        const ring=iris.clone().multiplyScalar(.65+.35*(1-smooth(.58,1,distance))+.09*Math.sin(Math.atan2(hy,hx)*16));
        color.lerp(ring,1-smooth(.86,1.02,distance));
        color.lerp(pupil,1-smooth(.43,.50,distance));
        color.lerp(white,1-smooth(.10,.21,Math.hypot(hx+.31,hy-.34)));
        return {x,y,z:surface(x,y)-bulge-.006,color};
      }
      const top=layer==='upper';
      const yy=(top?upper:lower)+(top?1:-1)*s*(.011+.009*(top?lid:shade))*arc;
      const color=skin.clone().lerp(eyeShade,(1-s)*(.12+shade*.17));
      if(top)color.lerp(ink,(1-s)**2*(.33+(pilot.style==='chorus'||pilot.fem?.43:0)));
      else color.lerp(blush,(1-s)*.28);
      return {x,y:yy,z:surface(x,yy)-.007-.007*(1-s)*arc,color};
    }
    addMesh('eye'+side,()=>grid(36,24,(u,v)=>ocular(u*2-1,v,'white')));
    addMesh('upperlid'+side,()=>grid(24,8,(u,v)=>ocular(u*2-1,v,'upper')));
    addMesh('lowerlid'+side,()=>grid(24,6,(u,v)=>ocular(u*2-1,v,'lower')));
    addMesh('brow'+side,()=>grid(24,5,(u,v)=>{
      const t=(u*2-1), x=center+side*t*eyeWidth*1.12;
      const bend=(1-t*t)*.019*(brow.arch??1);
      const yBase=yEye+.064+(brow.height??0)+t*.065*(brow.angle??-.08)+bend;
      const thickness=(.009+.008*(1-u))*(brow.weight??1)*Math.max(0,1-t*t)**.41;
      const y=yBase+(v-.50)*thickness*2.1;
      return {x,y,z:surface(x,y)-.007,color:hair.clone().multiplyScalar(.88+.25*v)};
    }));
    addMesh('nostril'+side,()=>grid(22,6,(u,v)=>{
      const t=u*2-1, x=side*(xNose*.74)+t*.014*(n.flare??1);
      const span=Math.sqrt(Math.max(0,1-t*t));
      const y=-.057*noseLength-(n.hook??0)*.61+side*t*.006+(v-.5)*.013*span;
      const color=skin.clone().lerp(ink,span*.52);
      return {x,y,z:surface(x,y)-.004,color};
    }));
    if(shade>.22){
      addMesh('aging'+side,()=>grid(24,5,(u,v)=>{
        const x=side*(.067*(n.width??1)+u*.072*(g.width??1));
        const y=-.045-u*.089+(v-.5)*.010*Math.sin(u*pi);
        const color=skin.clone().lerp(ink,Math.sin(u*pi)*.30*shade*(1-Math.abs(v-.5)));
        return {x,y,z:surface(x,y)-.008,color};
      }));
    }
  }
  const smile=mouth.smile??.8, xMouth=.108*(mouth.width??1), yMouth=-.119+(mouth.y??0);
  const opening=.009+.022*(mouth.depth??1)*Math.max(.18,smile*.72+.35);
  function mouthLine(t){
    return yMouth+t*t*.034*smile+t*(mouth.asymmetry??0);
  }
  function mouthPatch(id,width,height,project,colorizer){
    addMesh(id,()=>grid(36,9,(u,v)=>{
      const t=u*2-1, x=t*width, span=Math.max(0,1-t*t)**.72;
      const y=mouthLine(x/xMouth)+height(span,v,t);
      return {x,y,z:surface(x,y)-project*(.78+.22*span),color:colorizer(v,span)};
    }));
  }
  mouthPatch('lip-contour',xMouth*1.035,(span,v)=>span*blend(-opening-.009,opening*.5+.010,v),.008,
    (v,span)=>skin.clone().lerp(lip,span*(.68+Math.abs(v-.50)*.36)));
  mouthPatch('mouth',xMouth,(span,v)=>span*blend(-opening,opening*.47,v),.015,()=>ink);
  if(smile>.34){
    mouthPatch('tooth-band',xMouth*.84,(span,v)=>span*blend(opening*.13,opening*.43,v),.022,
      (v,span)=>teeth.clone().multiplyScalar(.87+span*.08+v*.05));
  }
  if(doubleChin>.23){
    addMesh('jaw-fold',()=>grid(36,5,(u,v)=>{
      const t=u*2-1, x=t*.151*(g.width??1), weight=Math.max(0,1-t*t)**.62;
      const y=-.251+chinShift+t*t*.031+(v-.50)*.009*weight;
      const color=skin.clone().lerp(ink,doubleChin*weight*.24*(1-Math.abs(v-.50)));
      return {x,y,z:surface(x,y)-.007,color};
    }));
  }
  return {surface,xEye,yEye};
}

function buildPilot(parent,index,x,y,z,{T,ell,box,round,pipe}){
  const pilot=RUNNERS[index], suit=new T.Group(), head=new T.Group();
  const {skin,hair}=pilot;
  const jersey=parseInt(pilot.jersey.slice(1),16), accent=parseInt(pilot.trim.slice(1),16);
  const profile=typeof PILOT_PROFILES!=='undefined'?PILOT_PROFILES[index]||{}:{};
  const proportions=profile.face||{}, hairShape=profile.hair||{}, earShape=profile.ears||{};
  const width=.297*(proportions.width??1);
  suit.position.set(x,y,z);parent.add(suit,head);
  head.position.set(x,y+.034,z);
  head.scale.set(1.17,1.17*(proportions.height??1),1.17);

  function gem(p,x,y,z,rx,ry,rz,color,angle=0){
    if(p===head&&color===hair&&y>.20){
      const rise=hairShape.height??1, wide=hairShape.width??1;
      y=.20+(y-.20)*rise;ry*=rise;x*=wide;rx*=wide;
    }
    const part=ell(p,x,y,z,rx,ry,rz,color);
    part.rotation.z=angle;
    return part;
  }
  if(!pilotMeshes.has(T))pilotMeshes.set(T,{materials:new Map(),geometries:new Map()});
  const {materials,geometries}=pilotMeshes.get(T);
  function pilotMaterial(color){
    if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,roughness:.48}));
    return materials.get(color);
  }
  function curve(p,points,r,color){
    const key=[r,...points.flat()].join(',');
    if(!geometries.has(key)){
      const path=new T.CatmullRomCurve3(points.map(point=>new T.Vector3(...point)));
      geometries.set(key,new T.TubeGeometry(path,points.length*3,r,5,false));
    }
    const part=new T.Mesh(geometries.get(key),pilotMaterial(color));
    p.add(part);return part;
  }
  const {surface,xEye,yEye}=sculptPilotFace(head,index,pilot,profile,T,materials,geometries);
  function neckCloth(vest,color){
    round(suit,0,-.174,.014,.32,.115,.335,.036,color);
    for(const side of [-1,1]){
      gem(suit,side*.185,-.249,.206,.055,.129,.021,vest,side*.27);
      round(suit,side*.233,-.232,.03,.085,.09,.22,.026,color);
    }
  }
  function stripe(backColor,angle=0){
    for(const side of [-1,1]){
      gem(suit,side*.167,-.307,.229,.031,.137,.016,backColor,side*angle);
      gem(suit,side*.168,-.310,-.208,.025,.135,.014,backColor,-side*angle);
    }
  }
  function hairLock(points,radius,color,flatten=.6){
    const wide=hairShape.width??1, rise=hairShape.height??1;
    const coords=points.map(([xx,yy,zz])=>[xx*wide,.20+(yy-.20)*rise,zz]);
    const key='lock:'+radius+':'+flatten+':'+coords.flat().join(',');
    if(!geometries.has(key)){
      const path=new T.CatmullRomCurve3(coords.map(point=>new T.Vector3(...point)));
      const holder=new T.BufferGeometry(), xyz=[], indices=[];
      const longitudinal=14, radial=10;
      for(let i=0;i<=longitudinal;i++){
        const t=i/longitudinal, center=path.getPoint(t), tangent=path.getTangent(t);
        const up=new T.Vector3(0,1,.2);
        const nr=new T.Vector3().crossVectors(tangent,up).normalize();
        const binormal=new T.Vector3().crossVectors(nr,tangent).normalize();
        const thick=(.04+.96*Math.pow(Math.sin(Math.PI*t),.70))*(1-.35*t)*radius;
        for(let j=0;j<=radial;j++){
          const angle=j/radial*2*Math.PI;
          const node=center.clone().addScaledVector(nr,Math.cos(angle)*thick).addScaledVector(binormal,Math.sin(angle)*thick*flatten);
          xyz.push(node.x,node.y,node.z);
          if(i<longitudinal&&j<radial){
            const a=i*(radial+1)+j, b=a+radial+1;
            indices.push(a,b,a+1,b,b+1,a+1);
          }
        }
      }
      holder.setIndex(indices);holder.setAttribute('position',new T.Float32BufferAttribute(xyz,3));holder.computeVertexNormals();
      geometries.set(key,holder);
    }
    head.add(new T.Mesh(geometries.get(key),pilotMaterial(color)));
  }
  function sidepart(color=hair,style='part'){
    let form, bands, ridge;
    if(style==='crest'){
      form=[[.172,.263,.046],[.104,.337,-.100],[-.074,.344,-.159],[-.195,.286,-.145]];
      bands=6;ridge=.055;
    }else if(style==='silver'){
      form=[[-.250,.231,-.104],[-.131,.347,-.160],[.033,.341,-.150],[.227,.242,-.075]];
      bands=7;ridge=.038;
    }else if(style==='comb'){
      form=[[.214,.248,-.07],[.143,.316,-.16],[-.075,.317,-.143],[-.243,.276,-.077]];
      bands=8;ridge=.041;
    }else if(style==='upsweep'){
      form=[[.222,.262,-.038],[.084,.313,-.163],[-.104,.360,-.152],[-.251,.241,-.047]];
      bands=6;ridge=.056;
    }else{
      form=[[.203,.253,-.097],[.101,.315,-.158],[-.096,.319,-.155],[-.237,.233,-.042]];
      bands=6;ridge=.045;
    }
    gem(head,0,.202,.071,width*1.015,.18,.222,color);
    for(let i=0;i<bands;i++){
      const turn=i-(bands-1)*.5;
      const strands=form.map(([xx,yy,zz],k)=>[xx+turn*.012,yy+turn*.013+(k===1?(i%2)*.005:0),zz+turn*.029]);
      const tint=new T.Color(color).multiplyScalar(.85+(i%3)*.13).getHex();
      hairLock(strands,ridge,tint);
    }
    for(const side of [-1,1])gem(head,side*width*.88,.113,.069,.065,.131,.158,color,side*.15);
  }
  function racingVisor(crown,peak,backwards=false){
    gem(head,0,.25,.028,.348,.174,.257,crown);
    gem(head,0,.192,backwards?.263:-.260,.326,.031,.191,peak);
    round(head,0,.258,backwards?.276:-.209,.208,.077,.043,.025,peak);
  }
  function spectacles(frame,lens){
    for(const side of [-1,1]){
      const ex=side*xEye*1.08, front=surface(ex,yEye)-.069;
      gem(head,ex,yEye,front,.116,.071,.031,frame);
      gem(head,ex,yEye,front-.027,.096,.057,.015,lens);
      gem(head,ex-.016,yEye+.026,front-.041,.033,.010,.004,0xc9f5f3,-.33);
      box(head,ex+side*.108,yEye+.015,front+.089,.028,.018,.164,frame);
    }
    const bridge=Math.min(surface(0,yEye),surface(xEye,yEye)-.079);
    box(head,0,yEye+.009,bridge,.081,.018,.020,frame);
  }
  function wireGlasses(color){
    const hoop='wire-glasses';
    if(!geometries.has(hoop))geometries.set(hoop,new T.TorusGeometry(.089,.011,8,28));
    for(const side of [-1,1]){
      const ex=side*xEye*1.05, front=surface(ex,yEye)-.05;
      const lens=new T.Mesh(geometries.get(hoop),pilotMaterial(color));
      lens.position.set(ex,yEye,front);lens.scale.y=.86;head.add(lens);
      box(head,ex+side*.084,yEye+.020,front+.077,.016,.016,.139,color);
    }
    box(head,0,yEye+.013,Math.min(surface(0,yEye),surface(xEye,yEye)-.056),.072,.014,.017,color);
  }

  // Torso con forma: pecho ancho, cintura más fina y cadera.
  ell(suit,0,-.30,.021,.335,.2,.235,jersey);
  ell(suit,0,-.41,.021,pilot.fem?.25:.27,.13,.2,jersey);
  ell(suit,0,-.255,-.05,pilot.fem?.2:.24,.1,.16,new T.Color(jersey).lerp(new T.Color(0xffffff),.08).getHex());
  ell(suit,0,-.178,.023,.15,.117,.148,skin);
  neckCloth(accent,0x25355b);
  // Brazos y piernas livianos: grupos con articulación (hombro, codo, cadera,
  // rodilla) hechos con la misma esfera compartida. Sin esqueleto ni skinning:
  // se animan girando los grupos (ver posePilot).
  const pants=new T.Color(jersey).multiplyScalar(.42).getHex();
  const limbs={arms:[],elbows:[],hips:[],knees:[]};
  function joint(p,x,y,z){const g=new T.Group();g.position.set(x,y,z);p.add(g);return g;}
  // Segmento de brazo o pierna liso (cápsula compartida), sin el efecto de bolitas apiladas.
  function limb(p,x,y,z,r,len,color,along='y'){
    const key='cap'+r+':'+len;
    if(!geometries.has(key))geometries.set(key,new T.CapsuleGeometry(r,len,4,10));
    const m=new T.Mesh(geometries.get(key),pilotMaterial(color));
    m.position.set(x,y,z);if(along==='z')m.rotation.x=Math.PI/2;p.add(m);return m;
  }
  const shoe=new T.Color(accent).lerp(new T.Color(0x24263c),.25).getHex();
  // Cinturón con hebilla dorada (y falda para las pilotas).
  ell(suit,0,-.47,.02,.3,.045,.235,0x2a2238);
  round(suit,0,-.47,-.215,.09,.065,.03,.012,0xffcf55,'metal');
  if(pilot.fem)ell(suit,0,-.545,.0,.31,.1,.27,jersey);
  for(const side of [-1,1]){
    gem(suit,side*.282,-.256,-.033,.13,.14,.116,jersey,side*.20);
    const shoulder=joint(suit,side*.31,-.25,-.03);
    limb(shoulder,0,-.10,0,.08,.1,jersey);
    const elbow=joint(shoulder,0,-.20,0);
    limb(elbow,0,-.075,0,.07,.08,jersey);
    ell(elbow,0,-.155,0,.079,.034,.079,accent);
    // Mano de caricatura: palma grande, cuatro dedos y pulgar.
    const hand=joint(elbow,0,.047,0);hand.scale.setScalar(1.2);
    ell(hand,0,-.235,0,.092,.088,.062,skin);
    for(let f=0;f<4;f++)ell(hand,(f-1.5)*.044*side,-.322+Math.abs(f-1.5)*.012,-.012,.024,.05,.026,skin);
    ell(hand,-side*.088,-.215,-.03,.026,.052,.028,skin,'satin');
    const hip=joint(suit,side*.16,-.50,-.02);
    limb(hip,0,0,-.145,.105,.16,pants,'z');
    const knee=joint(hip,0,0,-.29);
    limb(knee,0,-.11,0,.09,.14,pants);
    ell(knee,0,-.2,0,.098,.035,.098,new T.Color(pants).multiplyScalar(.7).getHex());
    const foot=joint(knee,0,.0525,.0115);foot.scale.setScalar(1.45);
    if(pilot.fem){
      // Bota de plataforma con brillo.
      ell(foot,0,-.16,-.02,.088,.08,.09,accent,'light');
      ell(foot,0,-.245,-.07,.11,.07,.16,accent,'light');
      ell(foot,0,-.315,-.07,.118,.045,.17,0xfff0f6);
    }else{
      // Zapatilla grande: suela blanca, capellada del color del piloto y puntera.
      ell(foot,0,-.29,-.075,.112,.045,.185,0xf7f3ea);
      ell(foot,0,-.30,-.075,.115,.02,.19,accent);
      ell(foot,0,-.235,-.06,.1,.075,.16,shoe);
      ell(foot,0,-.245,-.19,.085,.055,.07,0xf7f3ea);
      ell(foot,0,-.19,-.10,.05,.018,.07,0xffffff);
    }
    limbs.arms.push(shoulder);limbs.elbows.push(elbow);limbs.hips.push(hip);limbs.knees.push(knee);
  }
  head.userData.limbs=limbs;head.userData.dance=index%6;
  posePilot(head,'ride');
  round(suit,0,-.308,.245,.17,.108,.035,.022,accent);
  gem(suit,0,-.306,.268,.039,.037,.015,jersey);

  for(const side of [-1,1]){
    const size=earShape.size??1, reach=earShape.protrusion??1;
    const earX=width*(.85+.085*reach);
    gem(head,side*earX,.039,.016,.073*size*reach,.096*size,.055*size,skin,side*.19);
    const inner=new T.Color(skin).lerp(new T.Color(0xa86258),.44).getHex();
    gem(head,side*(earX+.025*reach),.037,-.018,.032*size,.053*size,.024*size,inner,side*.19);
  }

  // Pelo largo para las pilotos: casco de pelo, cortina atrás y mechones a los lados.
  function longHair(color,length=1,bangs=true){
    gem(head,0,.232,.059,.321,.178,.253,color);
    gem(head,0,-.03-.07*length,.175,.300,.300*length,.135,color);
    gem(head,0,.12,.16,.318,.22,.17,color);
    for(const side of [-1,1]){
      gem(head,side*.248,.070,.070,.098,.230,.160,color,side*.14);
      gem(head,side*.222,-.110*length,.140,.118,.180*length,.160,color,-side*.22);
    }
    gem(suit,0,-.205,.205,.235,.120,.080,color);
    if(bangs){
      gem(head,-.085,.292,-.168,.205,.080,.110,color,.32);
      gem(head,.135,.282,-.150,.140,.068,.100,color,-.42);
    }
  }
  function lashes(){
    for(const side of [-1,1]){
      const ex=side*xEye, front=surface(ex,yEye+.045)-.012;
      gem(head,ex,yEye+.045,front,.072,.013,.010,0x1d1722,side*.12);
      gem(head,ex+side*.07,yEye+.06,front+.006,.020,.010,.008,0x1d1722,side*.6);
    }
  }
  function mustache(color){
    for(const side of [-1,1]){
      const shape=[[side*.01,-.060],[side*.070,-.072],[side*.130,-.088],[side*.165,-.115]];
      curve(head,shape.map(([xx,yy])=>[xx,yy,surface(xx,yy)-.020]),.024,color);
    }
  }
  if(pilot.fem)lashes();
  // Nuca con pelo: desde la cámara de carrera se ve la parte de atrás de la cabeza.
  else if(index!==15&&index!==16)gem(head,0,.11,.165,.29,.21,.16,hair);

  function inHand(o,side,y){const e=limbs.elbows[side>0?1:0];if(!e)return;e.add(o);o.position.set(0,y,-.03);}
  switch(index){
    case 0:{ // La Reina del Chisme · celular dorado gigante
      longHair(hair,1.05);
      gem(head,.16,.25,-.06,.06,.16,.18,0xe8b46a,-.4);
      const phone=new T.Group();phone.position.set(.33,-.11,-.13);phone.rotation.set(-.25,-.35,-.18);suit.add(phone);inHand(phone,1,-0.27);
      round(phone,0,0,0,.15,.25,.028,.022,0xffcf55,'metal');
      round(phone,0,.005,-.016,.125,.205,.006,.012,0x2b2444,'light');
      ell(phone,0,.07,-.022,.03,.03,.005,0xff5fa2,'light');
      for(const side of [-1,1])gem(head,side*.29,-.02,-.04,.022,.022,.022,0xffd36b);
      break;
    }
    case 1:{ // El Patrón del Galpón · sombrero piri y reloj enorme
      sidepart(hair,'silver');mustache(0x8d8783);
      pipe(head,0,.300,.050,.250,.150,0xe8d49a);
      pipe(head,0,.235,.050,.420,.022,0xe2cc8e);
      pipe(head,0,.260,.050,.254,.040,0x3f6b4b);
      const watch=new T.Group();watch.position.set(-.33,-.24,-.07);watch.rotation.z=.25;suit.add(watch);inHand(watch,-1,-0.17);
      pipe(watch,0,0,0,.105,.045,0xffd36b,'z','metal');
      pipe(watch,0,0,-.024,.085,.01,0xfdf7e6,'z','light');
      box(watch,0,.03,-.03,.010,.06,.006,0x302b46);box(watch,.02,0,-.03,.05,.010,.006,0x302b46);
      break;
    }
    case 2:{ // Tereré Turbo · guampa con hielo que no se acaba
      sidepart(hair,'upsweep');
      pipe(suit,.31,-.235,-.05,.075,.150,0x9a6a3d);
      pipe(suit,.31,-.150,-.05,.077,.026,0xead4a9,'y','metal');
      for(const [dx,dz] of [[-.02,-.02],[.025,.01],[0,.03]])box(suit,.31+dx,-.122,-.05+dz,.045,.045,.045,0xd9fbff,'light');
      const straw=pipe(suit,.325,-.08,-.04,.012,.14,0xd8dde6,'y','metal');straw.rotation.z=-.22;
      stripe(accent,.08);
      break;
    }
    case 3:{ // La Diva de la Polka · arpa en la espalda
      longHair(hair,1.15,false);
      gem(head,-.20,.25,-.08,.05,.05,.05,0xff6b7a);gem(head,-.235,.24,-.05,.04,.04,.04,0xffd36b);
      const harp=new T.Group();harp.position.set(0,-.18,.30);harp.rotation.z=.12;suit.add(harp);
      curve(harp,[[-.16,-.24,0],[-.20,.05,0],[-.08,.32,0],[.12,.30,0]],.026,0xb5793f);
      curve(harp,[[.12,.30,0],[.16,.02,0],[.13,-.24,0]],.024,0xb5793f);
      box(harp,-.015,-.25,0,.31,.035,.04,0xb5793f);
      for(let i=0;i<5;i++)box(harp,-.13+i*.055,-.02+i*.035,0,.006,.42-i*.06,.006,0xfff1c4,'metal');
      break;
    }
    case 4:{ // El Profe del Ajuste · megáfono con forma de calculadora
      gem(head,0,.245,.072,width*1.05,.188,.249,hair);
      for(const [i,angle] of [-.7,-.4,-.1,.25,.6].entries())gem(head,(i-2)*.115,.30+.05*Math.sin(i*2),-.02,.13,.20,.15,hair,angle);
      for(const side of [-1,1])gem(head,side*.27,.05,.0,.06,.15,.09,hair,side*.2);
      const mega=new T.Group();mega.position.set(.36,-.12,-.02);mega.rotation.set(0,-Math.PI/2+.35,.35);suit.add(mega);inHand(mega,1,-0.27);
      pipe(mega,0,0,-.10,.075,.16,0xf0c64a,'z','metal');
      pipe(mega,0,0,-.19,.095,.02,0xffe48a,'z','metal');
      round(mega,0,0,.04,.15,.18,.06,.02,0x3a3c4f);
      for(let r=0;r<3;r++)for(let c=0;c<3;c++)box(mega,(c-1)*.04,.03-r*.04,.075,.03,.03,.012,r===0&&c===2?0xff6b5a:0xdfe4ef,'light');
      round(suit,0,-.272,-.25,.05,.17,.02,.015,0xf0c64a);
      break;
    }
    case 5:{ // El Zurdito Mágico · botín izquierdo de oro
      sidepart(hair,'comb');
      const boot=new T.Group();boot.position.set(-.33,-.16,-.12);boot.rotation.set(0,.4,.35);suit.add(boot);inHand(boot,-1,-0.28);
      round(boot,0,0,0,.10,.11,.24,.04,0xffcf3d,'metal');
      round(boot,0,-.06,-.02,.105,.03,.26,.012,0x2b2b38);
      for(let i=0;i<3;i++)box(boot,0,.055,-.06+i*.05,.08,.012,.012,0xffffff,'light');
      for(let i=0;i<4;i++)ell(boot,(i%2?.03:-.03),-.085,-.08+i*.05,.014,.014,.014,0xdfe4ef,'metal');
      stripe(accent,.04);
      break;
    }
    case 6:{ // La Cumbiera Turbo · micrófono con brillos
      longHair(hair,1.0);
      for(const side of [-1,1])gem(head,side*.235,.20,.02,.07,.05,.12,0xffffff,side*.3);
      const mic=new T.Group();mic.position.set(.30,-.13,-.16);mic.rotation.set(.45,0,-.25);suit.add(mic);inHand(mic,1,-0.26);
      pipe(mic,0,-.10,0,.03,.22,0xff9be0,'y','metal');
      ell(mic,0,.06,0,.075,.075,.075,0xd9dde6,'metal');
      for(let i=0;i<6;i++){const a=i*Math.PI/3;ell(mic,Math.cos(a)*.072,.06+Math.sin(a)*.03,Math.sin(a)*.072,.016,.016,.016,[0xffffff,0xff9be0,0x9bf7ff][i%3],'light');}
      for(let i=0;i<5;i++)gem(suit,(i-2)*.07,-.32+(i%2)*.04,-.25,.018,.018,.012,0xffffff);
      break;
    }
    case 7:{ // El Streamer Gritón · auriculares gigantes con luces
      sidepart(hair,'upsweep');
      curve(head,[[-.33,.08,.03],[-.29,.34,.03],[0,.47,.05],[.29,.34,.03],[.33,.08,.03]],.040,0x1f2433);
      for(const side of [-1,1]){
        pipe(head,side*.34,.07,.03,.15,.12,0x1f2433,'x');
        pipe(head,side*.41,.07,.03,.11,.02,0x57f2c4,'x','light');
        ell(head,side*.42,.07,.03,.04,.04,.04,0xff4fd8,'light');
      }
      const boom=curve(head,[[-.36,.0,-.02],[-.30,-.13,-.16],[-.14,-.15,-.26]],.012,0x1f2433);
      ell(head,-.13,-.15,-.27,.03,.025,.025,0x57f2c4,'light');
      break;
    }
    case 8:{ // O Mágico do Drible · cresta teñida de colores
      gem(head,0,.205,.06,width*1.0,.16,.235,0x1f1a20);
      const colors=[0xff4f6d,0xffa24a,0xffe14a,0x4ff0a0,0x4fc4ff,0xb27bff];
      for(let i=0;i<6;i++){
        const z=-.17+i*.075;
        gem(head,0,.34+Math.sin(i/5*Math.PI)*.07,z,.052,.13,.05,colors[i],-.35+i*.12);
      }
      stripe(accent,.12);
      break;
    }
    case 9:{ // A Rainha do Baile · abanico de luces
      gem(head,0,.24,.06,.33,.19,.26,hair);
      for(let i=0;i<14;i++){
        const a=i/14*Math.PI*2;
        gem(head,Math.cos(a)*.30,.18+Math.sin(a)*.18,.10+Math.abs(Math.sin(a))*.05,.08,.08,.08,hair);
      }
      gem(head,0,.39,.08,.17,.11,.16,hair);
      const fan=new T.Group();fan.position.set(.32,-.06,-.10);fan.rotation.set(-.3,-.4,-.3);suit.add(fan);inHand(fan,1,-0.27);
      const lights=[0xff5fa2,0x5ff0ff,0xffe14a,0x9b7bff,0x4ff0a0];
      for(let i=0;i<9;i++){
        const a=-1.0+i*.25;
        const rib=box(fan,Math.sin(a)*.11,Math.cos(a)*.11,0,.03,.22,.008,lights[i%5],'light');
        rib.rotation.z=-a;
      }
      pipe(fan,0,-.02,0,.03,.03,0xffffff,'z','metal');
      for(const side of [-1,1])gem(head,side*.30,-.03,-.03,.028,.028,.028,0x5ff0ff);
      break;
    }
    case 10:{ // O Narrador do Gol · micrófono antiguo
      sidepart(hair,'silver');spectacles(0x3a3340,0x9fc6d8);
      const mic=new T.Group();mic.position.set(.30,-.10,-.17);mic.rotation.set(.3,0,-.2);suit.add(mic);inHand(mic,1,-0.26);
      pipe(mic,0,-.12,0,.025,.20,0x3a3340,'y','metal');
      round(mic,0,.06,0,.13,.17,.09,.04,0xd9dde6,'metal');
      for(let i=0;i<4;i++)box(mic,0,.0+i*.04,-.047,.10,.01,.006,0x5a5f74);
      pipe(mic,0,.06,0,.075,.12,0xffe07a,'z','metal');
      round(suit,0,-.272,-.25,.18,.05,.02,.015,0xffe07a);
      break;
    }
    case 11:{ // O Rei do Churrasco · pinza gigante
      sidepart(hair,'comb');
      round(suit,0,-.34,-.235,.34,.26,.02,.02,0xf4e1c1);
      round(suit,0,-.19,-.24,.18,.03,.015,.01,0xf4e1c1);
      const tong=new T.Group();tong.position.set(.34,-.12,-.10);tong.rotation.set(.2,0,-.5);suit.add(tong);inHand(tong,1,-0.26);
      for(const side of [-1,1]){
        const arm=box(tong,side*.025,.05,0,.022,.36,.022,0xd9dde6,'metal');arm.rotation.z=side*.08;
        box(tong,side*.04,.24,0,.04,.05,.04,0xd9dde6,'metal');
      }
      round(tong,0,-.16,0,.07,.12,.05,.02,0x6b3a24);
      ell(tong,0,.30,0,.07,.04,.035,0xa8452f);
      break;
    }
    case 12:{ // El Comediante Chilango · sombrero enorme
      gem(head,0,.205,.06,width*1.0,.16,.235,hair);mustache(hair);
      pipe(head,0,.33,.06,.21,.20,0xe8c77a);
      ell(head,0,.43,.06,.21,.05,.21,0xe8c77a);
      pipe(head,0,.25,.06,.60,.035,0xe2bd6e);
      ell(head,0,.27,.06,.60,.05,.60,0xe2bd6e);
      pipe(head,0,.27,.06,.215,.04,0xc8402f);
      for(let i=0;i<10;i++){const a=i/10*Math.PI*2;ell(head,Math.cos(a)*.52,.29,.06+Math.sin(a)*.52,.03,.02,.03,0xc8402f);}
      break;
    }
    case 13:{ // El Compa Tumbado · cadena de oro con forma de guitarra
      gem(head,0,.25,.04,.34,.17,.27,0x151515);
      const peak=gem(head,.12,.23,-.24,.24,.03,.17,0x151515,.0);peak.rotation.y=.6;
      gem(head,0,.34,.04,.06,.03,.06,0xffcc4d);
      for(let i=0;i<9;i++){const a=Math.PI*(.15+i*.0875);ell(suit,Math.cos(a)*.17,-.20-Math.sin(a)*.10,-.215-Math.sin(a)*.04,.018,.018,.018,0xffcc4d,'metal');}
      const g=new T.Group();g.position.set(0,-.36,-.265);g.rotation.z=.4;suit.add(g);
      ell(g,0,-.03,0,.055,.06,.015,0xffcc4d,'metal');ell(g,0,.03,0,.04,.045,.015,0xffcc4d,'metal');
      box(g,0,.10,0,.016,.11,.012,0xffcc4d,'metal');
      for(const side of [-1,1])gem(head,side*.29,-.01,-.03,.024,.024,.024,0xffffff);
      break;
    }
    case 14:{ // Doña Receta · cuchara de madera gigante
      gem(head,0,.232,.059,.321,.178,.253,hair);
      gem(head,0,.36,.18,.13,.12,.12,hair);
      wireGlasses(pilot.glasses??0x6b4a3a);
      round(suit,0,-.34,-.235,.32,.24,.02,.02,0xfff1c9);
      for(let i=0;i<4;i++)ell(suit,(i-1.5)*.08,-.40,-.248,.02,.02,.006,0xe0703a);
      const spoon=new T.Group();spoon.position.set(.33,-.06,-.10);spoon.rotation.set(.1,0,-.35);suit.add(spoon);inHand(spoon,1,-0.26);
      pipe(spoon,0,-.08,0,.022,.40,0xc28a55);
      ell(spoon,0,.17,0,.075,.11,.025,0xc28a55);
      ell(spoon,0,.17,-.012,.055,.085,.012,0xa86e3e);
      break;
    }
    case 15:{ // El Luchador Influencer · máscara brillante
      gem(head,0,.12,.03,.335,.335,.29,0x2b1f6e);
      for(const side of [-1,1]){
        const ex=side*xEye*1.05, front=surface(ex,yEye)-.012;
        const ring=gem(head,ex,yEye,front,.095,.070,.012,0xffd23a,side*.35);
        curve(head,[[side*.05,.30,-.20],[side*.17,.36,-.10],[side*.24,.30,.02]],.022,0xff4f6d);
      }
      curve(head,[[0,.40,-.15],[0,.45,.05],[0,.38,.25]],.03,0xffd23a);
      gem(head,0,-.12,-.26,.07,.03,.02,0xffd23a);
      round(suit,0,-.30,-.25,.22,.10,.02,.02,0xffd23a,'metal');
      break;
    }
    case 16:{ // El Magnate del Muro · corbata larguísima
      for(const side of [-1,1])gem(head,side*.255,.120,.063,.063,.125,.153,hair);
      gem(head,0,.17,.22,.25,.10,.08,hair);
      round(suit,0,-.20,-.225,.11,.06,.04,.02,0xffffff);
      ell(suit,0,-.235,-.245,.035,.03,.02,0xd8282f);
      const tie=new T.Group();tie.position.set(0,-.25,-.25);suit.add(tie);
      const knotless=[[0,0,0],[.01,-.11,-.01],[.03,-.22,-.03],[.05,-.32,-.05]];
      for(const [i,[tx,ty,tz]] of knotless.entries()){
        const s=box(tie,tx,ty-.05,tz,.08+i*.012,.13,.014,0xd8282f);s.rotation.x=-.2-i*.04;
      }
      const tip=box(tie,.055,-.42,-.06,.08,.08,.014,0xd8282f);tip.rotation.z=Math.PI/4;
      gem(suit,-.15,-.27,-.24,.03,.035,.008,0xfdf7e6);
      break;
    }
    case 17:{ // El Cohetero · cohete de bolsillo
      sidepart(hair,'part');
      const r=new T.Group();r.position.set(-.18,-.24,-.26);r.rotation.z=-.15;suit.add(r);
      box(suit,-.18,-.31,-.25,.13,.11,.02,0x2a2a33);
      pipe(r,0,.07,0,.035,.16,0xd9dde6,'y','metal');
      ell(r,0,.17,0,.035,.05,.035,0xd9dde6,'metal');
      ell(r,0,.17,-.03,.016,.016,.008,0x6be3ff,'light');
      for(const side of [-1,1]){const f=box(r,side*.04,.01,0,.03,.05,.008,0xff5a4a);f.rotation.z=side*.4;}
      ell(r,0,-.03,0,.025,.04,.025,0xffb347,'light');
      break;
    }
    case 18:{ // El Youtuber Regalón · lluvia de billetes de juguete
      gem(head,0,.20,.06,width*1.0,.15,.23,hair);
      for(const [i,d] of [-.15,-.05,.05,.15].entries())gem(head,d,.30-(i%2)*.01,-.06,.08,.06,.15,hair,.15);
      const bills=[[.34,.02,-.16,.5],[.38,-.16,-.06,-.4],[-.36,-.04,-.14,.9],[-.32,.18,-.02,-.7],[.26,.26,-.18,.2],[-.24,-.22,-.22,1.2],[.0,.36,.06,-.3],[.12,-.40,-.30,.7]];
      for(const [bx,by,bz,a] of bills){
        const b=box(suit,bx,by,bz,.20,.10,.008,0x7dff8a,'light');b.rotation.set(a*.6,a,a*.4);
        const mark=ell(suit,bx,by,bz,.03,.03,.006,0x2a6cf0);mark.rotation.set(a*.6,a,a*.4);
      }
      break;
    }
    case 19:{ // La Popstar del Despecho · guitarra con corazón roto
      longHair(hair,1.1);
      gem(head,0,.33,.06,.17,.05,.18,0xff7ab8);
      const g=new T.Group();g.position.set(0,-.33,-.27);g.rotation.z=-.65;suit.add(g);
      ell(g,0,-.05,0,.14,.13,.04,0xff7ab8,'metal');ell(g,0,.09,0,.11,.10,.04,0xff7ab8,'metal');
      pipe(g,0,.0,-.04,.04,.01,0x2b2444,'z');
      box(g,0,.30,0,.04,.32,.03,0x4a2a3a);
      box(g,0,.48,0,.07,.08,.035,0x4a2a3a);
      const h1=box(g,-.035,-.05,-.045,.06,.09,.01,0xd8282f,'light');h1.rotation.z=.5;
      const h2=box(g,.035,-.05,-.045,.06,.09,.01,0xd8282f,'light');h2.rotation.z=-.5;h2.position.x+=.015;
      break;
    }
  }
  applyPilotLikeness(head,index,{T,assetURL});
  return head;
}

// Poses y festejos propios (no copian bailes de otros juegos).
// mode: 'ride' (manejando), 'hit' (golpe), 'stand' (parado), 'dance' (festejo).
// seated: true cuando va arriba del vehículo, así las piernas no se mueven.
function posePilot(head,mode,t=0,{steer=0,seated=true}={}){
  const L=head&&head.userData.limbs;if(!L)return;
  const {arms,elbows,hips,knees}=L, style=head.userData.dance||0;
  const sides=[-1,1];
  // Piernas
  for(let i=0;i<2;i++){
    if(seated||mode==='ride'){hips[i].rotation.set(0,0,0);knees[i].rotation.set(0,0,0);}
    else{hips[i].rotation.set(-Math.PI/2,0,0);knees[i].rotation.set(Math.PI/2,0,0);}
  }
  if(mode==='ride'){
    for(let i=0;i<2;i++){const side=sides[i];
      arms[i].rotation.set(1.05,0,side*.10+steer*.35);elbows[i].rotation.set(.55,0,0);}
    return;
  }
  if(mode==='hit'){
    for(let i=0;i<2;i++){const side=sides[i], w=Math.sin(t*28+i*2)*.35;
      arms[i].rotation.set(-.3+w,0,side*2.5);elbows[i].rotation.set(.4,0,0);}
    return;
  }
  if(mode==='stand'){
    arms[0].rotation.set(0,0,-.18);elbows[0].rotation.set(.2,0,0);
    arms[1].rotation.set(0,0,2.7);elbows[1].rotation.set(.35,0,0);
    return;
  }
  // Festejos
  const b=Math.sin(t*7), c=Math.cos(t*7);
  for(let i=0;i<2;i++){const side=sides[i], o=i?Math.PI:0, w=Math.sin(t*7+o);
    switch(style){
      case 0: // Manos al cielo saltando
        arms[i].rotation.set(0,0,side*(2.6+.25*b));elbows[i].rotation.set(.2+.2*c,0,0);break;
      case 1: // El remo
        arms[i].rotation.set(1.2+.6*w,0,side*.25);elbows[i].rotation.set(.9,0,0);break;
      case 2: // Puño al cielo y mano en la cintura
        if(i){arms[i].rotation.set(0,0,2.9-.35*Math.abs(b));elbows[i].rotation.set(.6*Math.abs(c),0,0);}
        else{arms[i].rotation.set(-.2,0,-.7);elbows[i].rotation.set(-1.6,0,0);}
        break;
      case 3: // La ola
        arms[i].rotation.set(0,0,side*(1.55+.45*w));elbows[i].rotation.set(.5+.5*Math.sin(t*7+o+1),0,0);break;
      case 4: // El pasito
        arms[i].rotation.set(.5*w,0,side*.35);elbows[i].rotation.set(1.3,0,0);break;
      default: // El molino
        if(i){arms[i].rotation.set(t*9,0,.35);elbows[i].rotation.set(.1,0,0);}
        else{arms[i].rotation.set(.3,0,-.5);elbows[i].rotation.set(1.2,0,0);}
    }
    if(!seated){
      const kick=style===4?Math.max(0,Math.sin(t*7+o)):Math.max(0,Math.sin(t*14+o))*.35;
      hips[i].rotation.set(-Math.PI/2+kick*.9,0,0);knees[i].rotation.set(Math.PI/2-kick*.5,0,0);
    }
  }
}
