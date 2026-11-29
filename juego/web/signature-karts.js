'use strict';

const SIGNATURE_KARTS = [
  {id:0, name:'Chispa del Taller', detail:'Alerón partido y bobinas a la vista.', chassis:0, colors:[0xff7849,0xffd975]},
  {id:1, name:'Botín Fantasma', detail:'Punta de botín, cordones y tacos laterales.', chassis:0, colors:[0x2e85be,0xa2e9ff]},
  {id:2, name:'Brinco de Honor', detail:'Suspensión de resortes y copa en el chasis.', chassis:1, colors:[0xa83968,0xf7c35d]},
  {id:3, name:'Recortatiempos', detail:'Carro de taller con dos pinzas de caricatura.', chassis:2, colors:[0x7154ab,0xffbf51]},
  {id:4, name:'Repuestario', detail:'Carro con arco de cobre y alforjas bordadas.', chassis:2, colors:[0xf2cc92,0xb45362]},
  {id:5, name:'Saludos y Bujías', detail:'Descapotable ceremonial con mano en el respaldo.', chassis:0, colors:[0x4166a1,0x9ed4e5]},
  {id:6, name:'Espresso Doble', detail:'Cafetera de caldera y dos escapes humeantes.', chassis:2, colors:[0x493943,0xd49167]},
  {id:7, name:'Hielo en Pole', detail:'Triciclo con ruedas de hielo y una guampa.', chassis:1, colors:[0x289380,0xa2e2d8]},
  {id:8, name:'Sin Señal', detail:'Planeador con antenas y alerones de píxel.', chassis:3, colors:[0x304985,0x78eaff]},
  {id:9, name:'Mezcladora 120', detail:'Cabina de DJ con pads luminosos y parlantes.', chassis:2, colors:[0x62459d,0xe9a1f3]},
  {id:10, name:'Trenza Veloz', detail:'Roadster de banda con tres cintas aerodinámicas.', chassis:0, colors:[0xf5be57,0x588ce1]},
  {id:11, name:'Estribillo GT', detail:'Guitarra rodante con remolque de amplificador.', chassis:1, colors:[0xc05b91,0xffddb1]},
  {id:12, name:'Chapa Orbital', detail:'Camioneta dorada de planos angulares, caja abierta y ruedas anchas.', chassis:2, colors:[0xcba46d,0x343b48]},
  {id:13, name:'Caribe con Eco', detail:'Furgoneta de escenario con toldo y micrófono.', chassis:2, colors:[0x279f92,0xffa26c]},
  {id:14, name:'Chaski de Relevo', detail:'Triciclo mensajero con alforjas tejidas.', chassis:1, colors:[0x965561,0xeca95c]},
  {id:15, name:'Plata en Pista', detail:'Roadster cromado con megáfonos de tribuna.', chassis:0, colors:[0xa5afbc,0xa6c469]},
  {id:16, name:'Bruma de Té', detail:'Trineo con flotadores largos y tetera.', chassis:3, colors:[0x60799d,0xddc2cc]},
  {id:17, name:'Tuerca con Bigote', detail:'Grúa de taller con manivela y llave gigante.', chassis:2, colors:[0xd97d4b,0xe2d875]},
  {id:18, name:'Cuacmóvil Dorado', detail:'Kiosco rodante con copiloto de goma.', chassis:0, colors:[0xe6a946,0x7da4cd]},
  {id:19, name:'Caparazón de Boxes', detail:'Hoverkart con placas y patas estabilizadoras.', chassis:3, colors:[0x3a8c70,0xabd97f]}
];

function buildSignatureKart(parent,pilot,{T,ell,box,round,pipe,sign}){
  const spec=SIGNATURE_KARTS[pilot]||SIGNATURE_KARTS[0];
  const [body,trim]=spec.colors;
  const ink=0x302b46, rubber=0x282638, steel=0x989db2, white=0xfff5db;
  const wheels=[], thrust=new T.Group();
  const seat=[0,1.03,-.14];
  const build={
    slab(x,y,z,w,h,d,r,color=body,finish='metal'){
      return round(parent,x,y,z,w,h,d,r,color,finish);
    },
    orb(x,y,z,w,h,d,color=body,finish='metal'){
      return ell(parent,x,y,z,w,h,d,color,finish);
    },
    axle(x,y,z,r,h,color=steel,axis='y',finish='metal'){
      return pipe(parent,x,y,z,r,h,color,axis,finish);
    },
    beam(x,y,z,w,h,d,color=trim,finish='metal'){
      return box(parent,x,y,z,w,h,d,color,finish);
    }
  };
  const {slab,orb,axle,beam}=build;
  const treadPalette=[0x31314a,0x39354e,0x2e2b3f];
  function wheel(x,z,r,width,face=trim,kind='road'){
    const tire=new T.Group();
    tire.position.set(x,r,z);
    parent.add(tire);
    pipe(tire,0,0,0,r,width,rubber,'x','rubber');
    for(const side of [-1,1]){
      pipe(tire,side*(width*.5+.012),0,0,r*.69,.031,ink,'x','metal');
      pipe(tire,side*(width*.5+.032),0,0,r*.51,.032,face,'x','metal');
      pipe(tire,side*(width*.5+.057),0,0,r*.205,.022,steel,'x','metal');
    }
    const tread=kind==='block'?12:8;
    for(let n=0;n<tread;n++){
      const a=n*Math.PI*2/tread;
      const strip=box(tire,0,Math.cos(a)*(r-.012),Math.sin(a)*(r-.012),width*.91,.059,(kind==='block'?.145:.092),treadPalette[n%3],'rubber');
      strip.rotation.x=a;
    }
    wheels.push(tire);
  }
  function wheelSet(front,rear,color=trim,kind){
    for(const [span,z,r,width] of [front,rear]){
      if(span===0)wheel(0,z,r,width,color,kind);
      else for(const side of [-1,1])wheel(side*span,z,r,width,color,kind);
    }
  }
  function cockpit(y,z=-.14,width=.64){
    seat[1]=y;seat[2]=z;
    slab(0,y-.41,z,width,.165,.80,.071,ink);
    slab(0,y-.22,z+.28,width*.91,.41,.145,.07,ink);
    beam(0,y-.323,z-.28,width*.75,.064,.071,trim);
  }
  function rear(x,height,z,color=trim,r=.116){
    axle(x,height,z,r,.26,ink,'z');
    axle(x,height,z+.136,r*.72,.034,color,'z','light');
    ell(thrust,x,height,z+.32,r*.77,r*.72,.51,color,'light');
    ell(thrust,x,height,z+.54,r*.50,r*.45,.30,white,'light');
  }
  function lamps(x,y,z,fore=false){
    for(const side of [-1,1])slab(side*x,y,z,.22,.088,.065,.029,fore?0xfff0a6:0xff6d8d,'light');
  }
  function lapels(x,y,z,size,a,color=trim){
    const vane=slab(x,y,z,size[0],size[1],size[2],.064,color);
    vane.rotation.y=a;return vane;
  }
  function badge(word,y,z,w=.51){
    if(sign)sign(parent,word,0,y,z,w,.212,white,ink);
  }
  parent.add(thrust);
  thrust.visible=false;

  switch(spec.id){
    case 0: {
      wheelSet([.87,-1.06,.29,.285],[.94,.84,.36,.36]);
      slab(0,.44,-.09,1.73,.37,2.50,.16);
      orb(0,.51,-1.14,.48,.23,.73);
      slab(0,.42,-1.47,1.61,.11,.34,.047,trim);
      for(const side of [-1,1]){
        axle(side*.62,.48,.59,.17,.69,0x6f7599,'z');
        axle(side*.62,.48,.79,.105,.09,trim,'z','light');
        slab(side*.67,.85,1.01, .73,.14,.36,.054,trim);
        slab(side*.68,.67,1.04,.115,.28,.152,.037);
        rear(side*.39,.41,1.13);
      }
      cockpit(.94);lamps(.61,.48,1.17);badge('TALLER',.48,1.25,.69);
      break;
    }
    case 1: {
      wheelSet([.71,-1.03,.25,.25],[.84,.98,.32,.29]);
      orb(0,.43,-.09,.71,.38,1.54);
      orb(0,.46,-1.26,.71,.32,.59,trim);
      slab(0,.31,-1.23,1.45,.14,.89,.071,0x304a64);
      for(let i=0;i<4;i++){
        const lace=beam(0,.681+i*.015,-1+i*.197,.47-i*.035,.035,.049,white);
        lace.rotation.y=(i%2?.34:-.34);
      }
      for(const side of [-1,1]){
        for(const z of [-.54,.04,.62]){
          slab(side*.68,.31,z,.20,.21,.28,.057,0x2a4d71);
        }
        lapels(side*.46,.63,1.12,[.25,.12,.45],side*.25,trim);
        rear(side*.23,.39,1.19,trim);
      }
      cockpit(.94,-.05);lamps(.49,.43,1.22);badge('10½',.51,1.31,.46);
      break;
    }
    case 2: {
      wheelSet([0,-1.12,.27,.24],[1.00,.60,.43,.38],trim,'block');
      slab(0,.50,-.16,.81,.28,2.45,.11);
      orb(0,.43,-1.13,.49,.31,.61,trim);
      for(const side of [-1,1]){
        axle(side*.66,.56,.74,.104,.67,steel);
        for(let n=0;n<5;n++)axle(side*.66,.32+n*.12,.74,.17,.046,0xffcb5c);
        lapels(side*.6,.64,1.0,[.55,.14,.57],side*.24,body);
        rear(side*.36,.41,1.12);
      }
      orb(0,.76,1.02,.25,.31,.21,trim);
      for(const side of [-1,1])orb(side*.22,.78,1.03,.092,.152,.075,trim);
      axle(0,.55,1.04,.087,.20,trim);
      slab(0,.43,1.06,.36,.09,.32,.038,ink);
      cockpit(1.04,-.25);lamps(.45,.43,1.2);
      break;
    }
    case 3: {
      wheelSet([.93,-.94,.38,.32],[.94,.90,.44,.36],trim,'block');
      slab(0,.52,0,1.86,.52,2.18,.18);
      slab(0,.81,.63,1.59,.23,.82,.095,0x38334b);
      slab(0,.56,-1.04,1.60,.33,.37,.09,trim);
      for(const side of [-1,1]){
        const jaw=slab(side*.38,.55,-1.32,.22,.190,.69,.055,steel);
        jaw.rotation.y=side*.47;
        const hook=slab(side*.88,.76,.66,.24,.23,.94,.052,trim);
        hook.rotation.z=side*.30;
        rear(side*.42,.59,1.17);
      }
      cockpit(1.18,-.31);lamps(.70,.56,1.08);badge('RECORTE',.68,1.137,.72);
      break;
    }
    case 4: {
      wheelSet([.80,-1.01,.33,.26],[.76,.91,.37,.28],0xb76a56);
      slab(0,.51,0,1.56,.38,2.61,.18);
      slab(0,.69,.84,.64,.31,.64,.075);
      for(const side of [-1,1]){
        slab(side*.73,.67,.69,.39,.46,.81,.13,0xd49168);
        for(let j=0;j<4;j++)beam(side*.73,.76,.98-j*.15,.399,.041,.066,trim);
        const post=slab(side*.60,.91,1.13,.115,.51,.114,.035,0xc88862);
        post.rotation.z=side*.11;
        rear(side*.29,.41,1.21,0xffc587);
      }
      slab(0,1.15,1.13,1.19,.11,.125,.044,0xe8b984);
      orb(0,1.23,1.13,.14,.15,.081,trim);
      cockpit(1.13,-.42);lamps(.47,.47,1.28);badge('REZO',.66,1.25,.49);
      break;
    }
    case 5: {
      wheelSet([.78,-1.01,.29,.23],[.94,1.00,.30,.3],steel);
      slab(0,.41,-.12,1.77,.38,2.80,.164);
      slab(0,.62,-1.01,1.21,.30,.91,.14);
      slab(0,.53,1.03,1.90,.22,.66,.083,0x83bcd4);
      for(const side of [-1,1]){
        slab(side*.91,.57,.20,.173,.22,1.56,.066,trim);
        rear(side*.50,.34,1.33);
      }
      orb(.63,.80,1.02,.23,.17,.075,0xffda9f);
      for(let j=0;j<4;j++){
        const finger=orb(.48+j*.102,.95+(j===0||j===3?0:.065),1.04,.055,.17,.068,0xffda9f);
        finger.rotation.z=(j-1.5)*.14;
      }
      cockpit(1.03,-.27);lamps(.67,.5,1.34);badge('HOLA',.58,1.40,.50);
      break;
    }
    case 6: {
      wheelSet([.88,-.93,.30,.29],[.93,.94,.34,.37],0xb28371);
      slab(0,.49,-.08,1.73,.41,2.64,.16);
      slab(0,.69,.625,1.61,.41,1.05,.12,0x664854);
      axle(0,.78,.98,.38,.55,0xdca47d);
      axle(0,1.08,.98,.397,.088,white);
      axle(0,1.13,.98,.307,.028,0x573425);
      for(let j=0;j<4;j++){
        const a=Math.PI*.65+j*.76;
        orb(.37+Math.sin(a)*.195,.81+Math.cos(a)*.215,1.00,.089,.105,.089,0xdca47d);
      }
      for(const side of [-1,1]){
        axle(side*.75,.70,.66,.11,.35,0xdbbea7,'z');
        rear(side*.60,.44,1.21,trim);
      }
      cockpit(1.11,-.37);lamps(.52,.46,1.31);badge('DOBLE',.57,1.38,.55);
      break;
    }
    case 7: {
      wheelSet([0,-1.09,.32,.27],[.83,.68,.38,.33],0x8fe8e8,'block');
      slab(0,.45,-.22,.84,.34,2.39,.14);
      orb(0,.52,-.93,.52,.29,.57,trim);
      slab(0,.60,.72,1.58,.37,.78,.12,0x66c9c3);
      for(const side of [-1,1]){
        slab(side*.67,.85,.74,.29,.28,.43,.077,0xbbf0f4);
        rear(side*.43,.44,1.13,0x81efe5);
      }
      axle(.34,.90,1.01,.235,.48,0xa86746);
      axle(.34,1.12,1.01,.265,.071,steel);
      axle(.34,1.159,1.01,.198,.018,0x579451);
      const straw=axle(.46,1.30,1.02,.028,.35,steel);
      straw.rotation.z=-.40;
      cockpit(1.12,-.34);lamps(.46,.53,1.11);badge('FRÍO',.55,1.167,.50);
      break;
    }
    case 8: {
      orb(0,.50,0,.85,.38,1.38);
      orb(0,.61,-.53,.63,.29,.79,0x6079ae);
      for(const side of [-1,1]){
        for(let j=0;j<3;j++){
          slab(side*(.74+j*.17),.47-j*.04,.31+j*.22,.36,.17,.92-j*.15,.044,body);
          beam(side*(.74+j*.17),.50-j*.04,.67+j*.2,.28,.065,.06,trim,'light');
        }
        const antenna=axle(side*.66,.89,1.04,.045,.47,steel);
        antenna.rotation.z=side*.44;
        orb(side*.76,1.086,1.04,.076,.062,.076,trim,'light');
        rear(side*.48,.42,1.07,trim);
      }
      cockpit(1.01,-.27);lamps(.46,.57,1.19);
      badge('OFF',.48,1.28,.49);
      break;
    }
    case 9: {
      wheelSet([.91,-.96,.35,.32],[.90,.91,.36,.34],0xf0b9fc);
      slab(0,.53,0,1.85,.55,2.52,.14);
      slab(0,.83,.63,1.63,.23,.91,.076,0x2c335f);
      const pads=[0xf4a677,0x7df8cb,0xbd93ff,0xff82b0];
      for(let row=0;row<3;row++)for(let i=0;i<4;i++){
        slab((i-1.5)*.29,.968,.35+row*.25,.23,.061,.18,.024,pads[(row+i)%4],'light');
      }
      for(const side of [-1,1]){
        slab(side*.78,.73,.92,.45,.64,.49,.1,ink);
        axle(side*.78,.77,1.218,.152,.046,steel,'z');
        axle(side*.78,.77,1.246,.114,.053,trim,'z');
        rear(side*.42,.45,1.29,0xc38afb);
      }
      cockpit(1.16,-.40);lamps(.52,.56,1.266);badge('120 BPM',.67,1.33,.73);
      break;
    }
    case 10: {
      wheelSet([.83,-1.14,.29,.29],[.99,.77,.32,.35],0x467cb9);
      orb(0,.44,-.20,.75,.32,1.56);
      slab(0,.32,-1.18,1.54,.15,.65,.052,0xffe7ab);
      orb(0,.56,-1.23,.50,.23,.70,trim);
      for(const side of [-1,1]){
        for(let j=0;j<3;j++){
          const sash=slab(side*(.64+j*.141),.62-j*.095,.85+j*.08,.168,.095,.76,.047,j%2?trim:0xf8d17b);
          sash.rotation.y=side*(.11+j*.10);
        }
        rear(side*.40,.42,1.15,trim);
      }
      cockpit(.96,-.23);lamps(.54,.45,1.29);badge('BANDA',.53,1.35,.55);
      break;
    }
    case 11: {
      wheelSet([.61,-1.04,.25,.22],[.79,.67,.29,.28],0xe3c1ae);
      orb(0,.48,.18,.79,.32,.86);
      orb(0,.52,-.58,.47,.26,.78,trim);
      slab(0,.51,-1.08,.33,.16,1.18,.064,0x784d58);
      for(const x of [-.063,0,.063])beam(x,.61,-1.06,.008,.013,1.06,white);
      axle(0,.779,.13,.244,.029,0x423454);
      axle(0,.797,.13,.153,.037,0x252335);
      for(const x of [-.38,.38])wheel(x,1.655,.192,.24,trim);
      slab(0,.43,1.535,.94,.39,.66,.10,ink);
      slab(0,.45,1.87,.76,.27,.029,.034,0xaf7492);
      for(let j=0;j<4;j++)beam(0,.351+j*.052,1.893,.65,.011,.045,trim);
      slab(0,.26,1.18,.14,.10,.42,.038,steel);
      cockpit(1.05,-.33);
      rear(-.57,.46,.99,trim,.102);rear(.57,.46,.99,trim,.102);
      lamps(.31,.43,1.894);badge('BIS',.53,1.93,.38);
      break;
    }
    case 12: {
      wheelSet([.86,-1.03,.41,.36],[.91,1.01,.43,.39],0x827260);
      slab(0,.55,.01,1.84,.48,2.87,.064,0xcba46d);
      slab(0,.33,.11,1.90,.18,2.98,.051,0x31343f);
      const hood=slab(0,.79,-.86,1.73,.13,1.14,.025,0xd7b681);hood.rotation.x=-.20;
      for(const side of [-1,1]){
        const panel=slab(side*.857,.86,.29,.12,.54,2.12,.025,0xcba46d);panel.rotation.x=.12;
        slab(side*.93,.64,.46,.11,.06,1.37,.02,0x423d3f);
      }
      const windshield=slab(0,1.07,-.52,1.55,.55,.065,.027,0x506c88);windshield.rotation.x=-.65;
      slab(0,.77,.91,1.45,.05,.74,.025,0x363941);
      slab(0,.85,1.39,1.77,.29,.12,.024,0xb79461);
      beam(0,.67,-1.44,1.58,.035,.025,0xfff2be,'light');
      cockpit(1.33,.09);
      lamps(.62,.6,1.48);badge('CHAPA',.81,1.46,.43);
      break;
    }
    case 13: {
      wheelSet([.82,-1.07,.34,.30],[.91,.94,.35,.34],trim);
      slab(0,.51,0,1.75,.53,2.65,.14);
      slab(0,.79,.61,1.88,.17,1.13,.072,0xe19c71);
      for(const side of [-1,1]){
        axle(side*.79,1.10,.82,.049,.72,steel);
        rear(side*.64,.49,1.26);
      }
      for(let j=0;j<6;j++)slab((j-2.5)*.295,1.47,.65,.298,.095,.86,.02,j%2?trim:0x9addb9);
      const stem=axle(.56,1.13,.99,.05,.49,steel);
      stem.rotation.z=-.37;
      slab(.65,1.37,.99,.22,.27,.22,.064,0x6d5769);
      for(let j=0;j<3;j++)beam(.65,1.30+j*.062,1.116,.15,.023,.018,0xe1a287);
      for(const x of [-.53,-.22])orb(x,.87,1.00,.105,.16,.11,0xffdc83);
      cockpit(1.13,-.44);lamps(.44,.52,1.35);badge('EN VIVO',.69,1.36,.66);
      break;
    }
    case 14: {
      wheelSet([0,-1.12,.29,.24],[.79,.82,.37,.34],0xe6a975,'block');
      orb(0,.49,-.60,.44,.29,.92);
      slab(0,.51,.28,.91,.34,1.81,.13);
      for(const side of [-1,1]){
        slab(side*.65,.68,.76,.45,.48,.76,.092,0x9f6156);
        slab(side*.70,.85,.85,.48,.12,.64,.050,trim);
        for(let j=0;j<5;j++){
          const color=[0xf2ae61,0x487c80,0xefd2a1][j%3];
          beam(side*.65,.515+j*.065,1.15,.367,.036,.034,color);
        }
        rear(side*.36,.43,1.16,trim);
      }
      slab(0,.79,1.01,.47,.35,.34,.081,0xe1c1a0);
      beam(0,.82,1.192,.37,.024,.018,body);
      cockpit(1.08,-.37);lamps(.52,.49,1.25);badge('POSTA',.55,1.28,.51);
      break;
    }
    case 15: {
      wheelSet([.96,-1.06,.31,.30],[.94,.96,.34,.32],0xbac6cb);
      slab(0,.49,.05,1.74,.38,2.64,.176,body);
      orb(0,.56,-.75,.71,.34,.68,trim);
      slab(0,.70,1.0,1.66,.14,.41,.058,steel);
      for(const side of [-1,1]){
        const horn=new T.Group();
        horn.position.set(side*.69,.68,.83);
        horn.rotation.y=side*.38;parent.add(horn);
        pipe(horn,0,0,0,.13,.40,0x879aab,'z','metal');
        pipe(horn,0,0,.21,.22,.09,trim,'z','metal');
        pipe(horn,0,0,.268,.155,.026,ink,'z','metal');
        rear(side*.45,.43,1.24,0xd2e7a7);
      }
      cockpit(1.04,-.26);lamps(.62,.48,1.35);badge('MICRO',.59,1.426,.54);
      break;
    }
    case 16: {
      orb(0,.51,-.23,.62,.35,1.34);
      slab(0,.48,.16,.96,.22,2.30,.14);
      for(const side of [-1,1]){
        orb(side*.79,.33,.01,.237,.18,1.47,0xa4bdcf);
        slab(side*.74,.44,.46,.28,.21,1.32,.11,0x6886ac);
        beam(side*.79,.28,.52,.143,.055,1.39,0xc7f5ff,'light');
        rear(side*.68,.39,1.24,0xa1dfec);
      }
      orb(0,.77,1.04,.36,.29,.31,0xd6bdc4);
      orb(0,1.00,1.04,.26,.08,.22,trim);
      orb(0,1.095,1.04,.075,.078,.06,steel);
      const spout=orb(.345,.92,1.04,.217,.073,.087,trim);
      spout.rotation.z=.53;
      orb(-.36,.82,1.05,.119,.18,.066,trim);
      cockpit(1.03,-.40);lamps(.62,.43,1.34);badge('TÉ',.55,1.34,.35);
      break;
    }
    case 17: {
      wheelSet([.87,-.88,.37,.35],[.99,.95,.44,.38],0xdca86d,'block');
      slab(0,.53,.04,1.91,.50,2.40,.14,body);
      slab(0,.77,.69,1.50,.21,1.1,.085,0x54526a);
      slab(.64,.89,.74,.45,.32,.84,.105,trim);
      const handle=slab(.62,1.18,.90,.21,.69,.16,.058,steel);
      handle.rotation.z=.38;
      for(const side of [-1,1]){
        const wrench=slab(-.68+side*.13,.84,1.04,.127,.22,.39,.045,trim);
        wrench.rotation.y=side*.26;
        rear(side*.48,.56,1.34,0xf0a96e);
      }
      slab(-.68,.88,.74,.17,.20,.64,.045,steel);
      cockpit(1.25,-.30);lamps(.64,.60,1.38);badge('A MANO',.68,1.44,.68);
      break;
    }
    case 18: {
      wheelSet([.81,-1.07,.29,.29],[.87,.92,.32,.33],0xf7cd72);
      orb(0,.47,-.24,.83,.34,1.41);
      slab(0,.56,.88,1.43,.24,.87,.092,0x7493b5);
      slab(0,.72,1.05,1.39,.14,.53,.06,trim);
      const duck=new T.Group();
      duck.position.set(.54,.735,1.03);duck.rotation.y=.39;
      parent.add(duck);
      ell(duck,0,.11,0,.25,.16,.22,0xf6c960,'metal');
      ell(duck,0,.30,.15,.164,.172,.169,0xffd26c,'metal');
      ell(duck,0,.25,.29,.118,.054,.092,0xe87c4c,'metal');
      for(const side of [-1,1]){
        ell(duck,side*.099,.341,.256,.034,.044,.017,ink,'metal');
        rear(side*.42,.43,1.35,0xffc459);
      }
      cockpit(1.0,-.30);lamps(.54,.54,1.37);badge('CUAC',.63,1.4,.51);
      break;
    }
    case 19: {
      const shellPalette=[0x76ae72,0x447f66,0x96bd74];
      orb(0,.59,-.05,.87,.45,1.31,body);
      orb(0,.57,-.91,.59,.32,.59,trim);
      slab(0,.50,.70,1.17,.19,.91,.10,0x367761);
      const scaleRows=[[0,.99,.31],[-.41,.86,.61],[.41,.86,.61],[0,.82,1.0]];
      for(const [i,[x,y,z]] of scaleRows.entries()){
        const tile=slab(x,y,z,.41,.15,.44,.055,shellPalette[i%3]);
        tile.rotation.y=i*Math.PI*.25;
      }
      for(const side of [-1,1]){
        for(const z of [-.55,.79]){
          orb(side*.89,.38,z,.24,.15,.35,0x396f60);
          orb(side*.95,.31,z,.15,.09,.25,trim,'light');
        }
        rear(side*.50,.42,1.22,0xaeef93);
      }
      cockpit(1.09,-.40);lamps(.50,.53,1.34);badge('EXPRÉS',.58,1.379,.62);
      break;
    }
  }
  return {wheels,seat,thrust};
}
