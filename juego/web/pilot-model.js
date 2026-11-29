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
      if(top)color.lerp(ink,(1-s)**2*(.33+(pilot.style==='chorus'?.43:0)));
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

  ell(suit,0,-.328,.021,.34,.257,.244,jersey);
  ell(suit,0,-.178,.023,.15,.117,.148,skin);
  neckCloth(accent,0x25355b);
  for(const side of [-1,1]){
    gem(suit,side*.282,-.256,-.033,.13,.14,.116,jersey,side*.20);
    gem(suit,side*.285,-.323,-.153,.091,.124,.079,jersey,-side*.13);
    gem(suit,side*.242,-.365,-.243,.080,.076,.081,accent,-side*.17);
  }
  round(suit,0,-.308,.245,.17,.108,.035,.022,accent);
  gem(suit,0,-.306,.268,.039,.037,.015,jersey);

  for(const side of [-1,1]){
    const size=earShape.size??1, reach=earShape.protrusion??1;
    const earX=width*(.85+.085*reach);
    gem(head,side*earX,.039,.016,.073*size*reach,.096*size,.055*size,skin,side*.19);
    const inner=new T.Color(skin).lerp(new T.Color(0xa86258),.44).getHex();
    gem(head,side*(earX+.025*reach),.037,-.018,.032*size,.053*size,.024*size,inner,side*.19);
  }

  switch(index){
    case 0:{
      gem(head,0,.246,.045,.347,.192,.269,0xe07e3a);
      gem(head,0,.224,-.195,.292,.042,.139,0x79dcda);
      for(const side of [-1,1]){
        pipe(head,side*.325,.127,.065,.109,.085,0x26334d,'x');
        pipe(head,side*.372,.127,.065,.073,.018,0xf6d98e,'x','metal');
      }
      gem(head,0,.323,.056,.070,.058,.226,0xf6d98e);
      stripe(accent,.08);
      break;
    }
    case 1:{
      sidepart(hair);
      stripe(0xe6f4f5,.04);
      break;
    }
    case 2:{
      sidepart(hair,'crest');
      stripe(accent,.16);
      break;
    }
    case 3:{
      gem(head,0,.245,.072,width*1.05,.188,.249,hair);
      for(const [i,angle] of [-.64,-.44,-.25,.18,.53].entries()){
        gem(head,(i-2)*.110,.283+.047*Math.sin(i),-.045,.125,.184,.150,hair,angle);
      }
      for(const side of [-1,1])gem(head,side*.266,.024,-.006,.051,.143,.079,hair,side*.17);
      // Checker patch and broad chin make a track mechanic rather than a costume.
      for(let i=0;i<3;i++)box(suit,(i-1)*.056,-.310,.254,.037,.052,.031,i===1?jersey:accent);

      break;
    }
    case 4:{
      sidepart(hair,'silver');wireGlasses(pilot.glasses??0x5f4c46);
      stripe(0xd88074,.014);
      for(const side of [-1,1])for(let i=0;i<3;i++){
        const patch=box(suit,side*.167,-.254-i*.049,.25,.045,.029,.012,accent);
        patch.rotation.z=Math.PI*.25;
      }

      break;
    }
    case 5:{
      sidepart(hair,'comb');

      const cuff=round(suit,-.319,-.185,-.101,.106,.092,.097,.025,0xffe5cf);
      cuff.rotation.z=.30;
      gem(suit,-.362,-.114,-.122,.060,.073,.046,accent,-.39);
      round(suit,0,-.272,.252,.046,.173,.025,.015,0xffd79a);
      break;
    }
    case 6:{
      sidepart(hair,'comb');
      for(const side of [-1,1]){
        gem(head,side*.249,.133,.068,.073,.153,.149,0xa3a2a0,side*.12);

      }

      const cup=pipe(suit,.295,-.206,.022,.063,.091,0xffe0b6);
      cup.rotation.z=-.24;
      pipe(suit,.291,-.160,.022,.049,.010,0x56403b);
      break;
    }
    case 7:{
      sidepart(hair,'upsweep');
      pipe(suit,.295,-.244,-.026,.064,.130,0xb37847);
      pipe(suit,.295,-.173,-.026,.065,.023,0xead4a9,'y','metal');
      const straw=pipe(suit,.304,-.113,-.018,.012,.108,0x9ee8eb);
      straw.rotation.z=-.20;
      break;
    }
    case 8:{
      racingVisor(0x345978,0x6be3d5,true);
      spectacles(0xe7b575,0x535a77);
      round(suit,.20,-.258,.229,.108,.144,.034,.024,0x24294e);
      round(suit,.20,-.259,.251,.083,.101,.008,.01,0x8cf5cd,'light');
      break;
    }
    case 9:{
      racingVisor(0x2c456d,0x539adc);
      spectacles(0x826de2,0x312541);
      for(const side of [-1,1]){
        pipe(head,side*.311,.093,.024,.107,.094,accent,'x','metal');
        pipe(head,side*.357,.093,.024,.065,.030,0xffce70,'x','light');
      }
      curve(head,[[-.315,.098,.024],[-.276,.312,.03],[0,.428,.05],[.276,.312,.03],[.315,.098,.024]],.033,0x36314f);
      for(let i=0;i<3;i++)box(suit,(i-1)*.080,-.315,.265,.060,.047,.031,[0xfcb857,0xff7197,0x69e3f3][i],'light');

      break;
    }
    case 10:{
      gem(head,0,.220,.050,.304,.160,.233,hair);
      for(let j=0;j<5;j++){
        const t=(j-2)*.115;
        curve(head,[[t,.228,-.151],[t,.353,.02],[t+.03,.295,.223],[t+.045,.088,.295]],.025,hair);
      }
      for(const side of [-1,1]){
        curve(head,[[side*.145,.207,.227],[side*.233,.109,.270],[side*.294,-.053,.230]],.024,hair);
        gem(head,side*.294,-.047,.230,.036,.025,.036,accent);
      }
      stripe(0xe4ddff,.40);
      break;
    }
    case 11:{
      gem(head,0,.232,.059,.321,.178,.253,hair);
      gem(head,-.091,.306,-.099,.214,.106,.175,0xf1bf60,.36);
      for(const side of [-1,1]){
        gem(head,side*.241,.089,.075,.101,.221,.160,hair,side*.17);
        gem(head,side*.206,-.071,.151,.126,.164,.174,hair,-side*.36);
        gem(head,side*.186,-.168,.133,.108,.086,.141,0xffcb73,side*.35);
        gem(head,side*.301,-.075,-.091,.030,.044,.025,accent);
      }
      stripe(0xffd97f,.15);
      break;
    }
    case 12:{
      sidepart(hair,'crest');


      const prop=new T.Group();prop.position.set(.273,-.311,.222);prop.rotation.z=-.35;suit.add(prop);
      gem(prop,0,.03,0,.060,.120,.059,accent);
      round(prop,0,-.031,.044,.089,.031,.034,.016,0x6ddadf);
      gem(prop,0,-.088,0,.043,.053,.040,0xffb769);
      break;
    }
    case 13:{

      pipe(head,0,.255,.057,.262,.199,0x38a9ab);
      gem(head,0,.187,.046,.375,.033,.302,0xd57185);
      round(head,0,.234,-.198,.235,.098,.035,.021,0xfacb7a);
      for(let j=0;j<5;j++){
        const az=j*Math.PI*.4;
        gem(head,.258*Math.sin(az),.25,.057+.258*Math.cos(az),.054,.047,.038,[0xffbe76,0x88ecba,0xeadcff,0xf498b3,0xa2dcfa][j]);
      }
      spectacles(0xffecd2,0x423849);
      stripe(0x65d2bc,.28);
      break;
    }
    case 14:{
      gem(head,0,.216,.063,width*1.06,.203,.238,hair);
      for(const side of [-1,1]){
        gem(head,side*.197,.224,-.066,.169,.103,.144,hair,-side*.27);
        gem(head,side*.276,.057,.039,.053,.151,.135,hair,-side*.06);
      }
      for(const [i,color] of [0xe38a59,0x70bbba,0xf8c17e].entries()){
        round(suit,0,-.300-i*.043,.252,.402,.029,.019,.01,color);
      }

      break;
    }
    case 15:{
      sidepart(hair,'silver');
      stripe(accent,.12);
      break;
    }
    case 16:{
      // A racing beanie with padded ear guards reads clearly from behind.
      gem(head,0,.261,.044,.327,.199,.271,0x49668d);
      gem(head,0,.177,-.166,.321,.081,.151,0x95cdd2);
      gem(head,0,.459,.049,.084,.067,.076,0x8fddd9);
      for(const side of [-1,1])gem(head,side*.285,.058,.090,.079,.160,.137,0x597a9a,side*.17);

      break;
    }
    case 17:{
      for(const side of [-1,1])gem(head,side*.255,.120,.063,.063,.115,.153,hair);
      const green=0x4f8564;
      gem(head,0,.265,.091,.327,.165,.260,green);
      gem(head,-.012,.223,-.033,.335,.055,.217,0xbdc481,.14);
      for(const side of [-1,1]){
        const shape=[[0,-.061],[side*.083,-.082],[side*.161,-.092],[side*.199,-.061]];
        curve(head,shape.map(([xx,yy])=>[xx,yy,surface(xx,yy)-.018]),.021,hair);
      }
      stripe(0xffd392,.06);
      break;
    }
    case 18:{
      gem(head,0,.244,.072,width*1.04,.163,.234,hair);
      gem(head,-.097,.303,-.067,.236,.105,.174,hair,-.28);
      gem(head,.101,.350,-.080,.178,.096,.178,hair,.59);
      gem(head,.211,.391,-.088,.097,.070,.132,0xffd18f,.67);
      gem(head,-.260,.126,.070,.072,.117,.143,hair,-.12);
      gem(suit,.253,-.174,.184,.085,.084,.078,0xffca61);
      gem(suit,.258,-.104,.183,.055,.056,.053,0xffd879);
      gem(suit,.260,-.104,.230,.044,.024,.052,0xff8b54);

      break;
    }
    case 19:{
      gem(head,0,.239,.035,.304,.132,.227,hair);
      for(const [i,d] of [-.17,-.06,.068,.177].entries())gem(head,d,.305-(i%2)*.010,-.074,.083,.066,.163,hair,.17);
      gem(head,0,.195,.039,.318,.041,.245,0x5595e6);
      gem(head,.252,.153,.238,.069,.027,.101,accent,.31);
      gem(suit,0,-.279,.198,.183,.159,.089,0x57b994);
      for(const side of [-1,1])gem(suit,side*.080,-.269,.265,.072,.071,.023,0x93dba3,side*.31);

      break;
    }
  }
  applyPilotLikeness(head,index,{T,assetURL});
  return head;
}
