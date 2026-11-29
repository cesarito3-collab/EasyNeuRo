'use strict';

// Fauna y personajes del lugar que reemplazan algunos obstáculos de la Ruta Mundial.
// Vienen de la edición «A Fondo». El choque sigue usando el carril del obstáculo.
// j = obstáculo para saltar · b = obstáculo que bloquea el carril
const FAUNA_CIUDAD={
  'Ushuaia':{j:'penguin',b:'seal'}, 'El Calafate':{b:'llama'}, 'El Chaltén':{b:'llama'},
  'Asunción':{b:'officer'}, 'Foz de Iguazú':{j:'toucan',b:'cow'}, 'Río de Janeiro':{j:'macaw'},
  'Santa Cruz':{b:'cow'}, 'Salar de Uyuni':{b:'llama'}, 'La Paz':{b:'llama'}, 'Cusco':{j:'llama',b:'llama'},
  'Guayaquil':{j:'snake'}, 'Quito':{j:'toucan'}, 'Caracas':{j:'macaw'}, 'San José':{j:'toucan'},
  'Antigua':{j:'macaw'}, 'Cancún':{j:'shark'}, 'San Antonio':{j:'coyote',b:'bull'},
  'Nueva Orleans':{j:'snake'}, 'Islas Azores':{b:'cow'}, 'París':{b:'mime'}, 'Moscú':{b:'bison'}
};
function faunaDe(ciudad){return ciudad?FAUNA_CIUDAD[ciudad.n]||null:null;}

function livingObstacle(fauna,kind,{T,ell,box,round,pipe,sign}) {
  const tag=kind===0?fauna?.j:kind===2?fauna?.b:null;
  if(!tag)return null;
  const g=new T.Group(), joint=(name,x,y,z)=>{
    const bone=new T.Group();bone.name=name;bone.position.set(x,y,z);g.add(bone);return bone;
  };
  const ivory=0xffeee0, ink=0x24263c;
  function eyes(head,x,y,z,angle=0){
    for(const side of [-1,1]){
      ell(head,side*x,y,z,.087,.104,.054,ivory);
      ell(head,side*x+angle,y+.003,z+.038,.043,.055,.023,ink);
      ell(head,side*x+angle-.013,y+.030,z+.051,.013,.016,.011,0xffffff,'light');
    }
  }
  if(['penguin','toucan','macaw'].includes(tag)){
    const penguin=tag==='penguin', bird=tag==='macaw'?0xc93654:0x202b46;
    const bodyY=penguin?.38:.42;
    for(const x of [-.15,.15])ell(g,x,.062,.17,.11,.063,.23,penguin?0xf2a358:0x485e76);
    ell(g,0,bodyY,0,.33,.40,.29,bird);
    ell(g,0,bodyY-.025,.136,.254,.314,.18,penguin?ivory:tag==='toucan'?0xffdc86:0xf68b60);
    for(const side of [-1,1]){
      const limb=joint(side<0?'limb-left':'limb-right',side*.23,.49,-.01);
      ell(limb,side*.12,-.125,-.025,.16,.29,.091,penguin?bird:0x3584a1);
      if(!penguin)ell(limb,side*.20,-.23,-.06,.14,.19,.062,0xffb75c);
    }
    const head=joint('actor-head',0,.71,.038);
    ell(head,0,0,.011,.25,.23,.217,bird);
    eyes(head,.103,.04,.184);
    const beak=ell(head,tag==='toucan'?.075:0,-.056,.22,penguin?.089:.15,.084,penguin?.14:.25,0xffae4d);
    beak.rotation.y=tag==='toucan'?.32:0;
    if(tag==='macaw')ell(head,0,.193,-.008,.045,.15,.057,0xe95362);
  }else if(tag==='shark'){
    ell(g,0,.32,.02,.53,.37,.91,0x728ca3);
    ell(g,0,.26,.30,.48,.24,.61,0xbacbd1);
    const fin=new T.Mesh(new T.ConeGeometry(.33,.71,6),new T.MeshStandardMaterial({color:0x52718c}));
    fin.position.set(0,.75,-.23);fin.rotation.x=-.41;g.add(fin);
    const tail=joint('actor-head',0,.35,-.69);
    ell(tail,0,.17,-.28,.14,.38,.24,0x5b7891);
    for(const side of [-1,1]){
      ell(g,side*.34,.41,.57,.038,.043,.05,ink);
      const limb=joint(side<0?'limb-left':'limb-right',side*.34,.30,.01);
      const wing=ell(limb,side*.19,-.04,0,.30,.07,.24,0x5b7891);wing.rotation.z=side*-.22;
    }
    ell(g,0,.28,.85,.27,.083,.061,0x4a3442);
  }else if(tag==='snake'){
    for(let i=0;i<9;i++){
      const jointX=Math.sin(i*.66)*.57;
      ell(g,jointX,.12,-i*.10,.20-i*.011,.105,.20, i%2?0x6a9f68:0x81aa68);
    }
    const head=joint('actor-head',0,.22,.20);
    ell(head,0,.07,.10,.22,.13,.27,0x668d60);
    eyes(head,.113,.11,.26);
    box(head,0,.046,.41,.028,.011,.15,0xec7780);
  }else if(['seal','llama','coyote','bison','bull','cow'].includes(tag)){
    const seal=tag==='seal', llama=tag==='llama', hoof=['bull','bison','cow'].includes(tag);
    const hide=seal?0x827d95:llama?0xcfb097:tag==='coyote'?0xa77557:tag==='cow'?0xede2d6:0x7a5144;
    const torsoY=seal?.47:.86;
    ell(g,0,torsoY,-.32,hoof?.67:.49,.47,.83,hide);
    ell(g,0,torsoY+.05,.20,.46,.46,.53,hide);
    if(tag==='cow'){ell(g,-.36,1.06,-.48,.31,.23,.39,0x584454);ell(g,.39,.99,.04,.25,.23,.32,0x584454);}
    if(!seal){
      for(const side of [-1,1]){
        const leg=joint(side<0?'limb-left':'limb-right',side*.315,.61,.32);
        pipe(leg,0,-.24,0,.106,.49,hide);
        ell(leg,0,-.52,.04,.135,.09,.17,ink);
        pipe(g,side*.32,.34,-.77,.093,.57,hide);
      }
    }else for(const side of [-1,1])ell(g,side*.48,.17,.20,.32,.12,.27,hide);
    if(llama)ell(g,0,1.32,.38,.24,.56,.25,hide);
    const head=joint('actor-head',0,llama?1.75:seal?.72:1.24,.39);
    ell(head,0,.04,.10,hoof?.43:.31,.32,.34,hide);
    ell(head,0,-.10,.337,hoof?.345:.25,.17,.23,seal?0xb78f79:0xc29477);
    eyes(head,hoof?.20:.145,.12,.36);
    ell(head,0,-.07,.53,.13,.071,.06,ink);
    for(const side of [-1,1]){
      const ear=ell(head,side*.247,.32,.057,.086,llama?.31:.16,.068,hide);
      ear.rotation.z=side*-.49;
      if(hoof){
        const horn=ell(head,side*.383,.32,.07,.21,.070,.090,ivory);
        horn.rotation.z=side*.53;
      }
      if(seal)for(let j=0;j<3;j++){
        const whisker=box(head,side*.24,-.10+j*.039,.454,.23,.011,.013,0xe8d9ce);
        whisker.rotation.z=side*(j-1)*.21;
      }
    }
  }else{
    const coat={officer:0x426864,marshal:0x32677a,mime:0x2b3549,conductor:0x353765,oxygen:0x4f8ca1}[tag];
    const skin=tag==='mime'?0xffede0:0xd5a084;
    for(const side of [-1,1]){
      pipe(g,side*.22,.37,.04,.132,.64,coat);
      ell(g,side*.22,.092,.15,.19,.083,.25,ink);
    }
    round(g,0,1.02,0,1.01,.86,.61,.21,coat);
    ell(g,0,.85,.18,.48,.29,.25,coat);
    for(const side of [-1,1]){
      const limb=joint(side<0?'limb-left':'limb-right',side*.48,1.28,.05);
      ell(limb,side*.086,-.24,.076,.133,.30,.134,coat);
      ell(limb,side*.14,-.47,.18,.135,.125,.129,skin);
    }
    const head=joint('actor-head',0,1.60,.067);
    ell(head,0,.08,0,.32,.33,.29,skin);
    eyes(head,.119,.10,.271);
    ell(head,0,.023,.307,.074,.078,.073,skin);
    ell(head,0,-.078,.279,.122,.036,.040,0x824b53);
    ell(head,0,.31,0,.39,.13,.34,ink);
    ell(head,0,.23,tag==='marshal'?-.29:.26,.30,.041,.19,coat);
    if(tag==='mime')for(let row=0;row<3;row++)box(g,0,.82+row*.16,.306,.62,.067,.022,ivory);
    else sign(g,tag==='oxygen'?'O₂':tag==='conductor'?'TICKET':tag==='officer'?'CONTROL':'PISTA',0,1.11,.317,.47,.18,ivory,ink);
  }
  g.userData.actor=tag;
  return g;
}

function animateLivingObstacle(model,time,phase){
  const tag=model.userData.actor;
  if(!tag)return 0;
  const angle=time*(tag==='penguin'?10:8)+phase;
  const l=model.getObjectByName('limb-left'),r=model.getObjectByName('limb-right'),head=model.getObjectByName('actor-head');
  const flight=['macaw','toucan','shark'].includes(tag);
  if(l)l.rotation.z=Math.sin(angle)*.35;
  if(r)r.rotation.z=-Math.sin(angle)*.35;
  if(head)head.rotation.y=Math.sin(angle*.38)*.23;
  model.rotation.z=Math.sin(angle)*.045;
  return flight?Math.max(0,Math.sin(angle*.60))*(tag==='shark'?.51:.31):Math.abs(Math.sin(angle))*.058;
}


// Baches de Asunción: algunos obstáculos para saltar se vuelven pozos de agua.
// 1 chico y 2 mediano se saltan (el mediano pide más altura). 3 profundo solo se esquiva.
const CIUDADES_CON_BACHES=['Asunción','Santa Cruz','La Paz','Tegucigalpa','Managua'];
function aplicarBaches(course,ciudad){
  if(!ciudad||!CIUDADES_CON_BACHES.includes(ciudad.n))return;
  const deep=ciudad.n==='Asunción'?[5,12,19]:[9];
  let row=0, lastX=null;
  for(const h of course.hazards){
    if(h.x!==lastX){row++;lastX=h.x;}
    if(row<2||h.kind!==0)continue;
    h.pit=deep.includes(row)?3:row%3===0?2:1;
  }
}
