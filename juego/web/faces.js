'use strict';

const RUNNERS = [
  {name:'La Reina del Chisme', crew:'Paraguay', lang:'es', intro:'Transmite en vivo hasta en la largada. Si chocás, ya sos tendencia.', skin:0xe2a27f, hair:0x6b3f2a, jersey:'#e2559a', trim:'#ffd36b', style:'chorus', fem:true, jaw:13, eyes:0x5a3a2a, face:[17,23]},
  {name:'El Patrón del Galpón', crew:'Paraguay', lang:'es', intro:'Compra la pista antes de correrla. Por las dudas, también el bache.', skin:0xd9966e, hair:0x8d8783, jersey:'#f1ede2', trim:'#3f6b4b', style:'silver', jaw:19, face:[20,22]},
  {name:'Tereré Turbo', crew:'Paraguay', lang:'es', intro:'La vuelta se mide en cebadas. Con hielo, baja el récord.', skin:0xcf8a62, hair:0x2a2330, jersey:'#2f8f5b', trim:'#bff3d8', style:'mate', jaw:14},
  {name:'La Diva de la Polka', crew:'Paraguay', lang:'es', intro:'Canta en cada curva. El arpa viaja atrás y también exige camarín.', skin:0xd59572, hair:0x241b24, jersey:'#d23c52', trim:'#ffe6a8', style:'chorus', fem:true, jaw:13, face:[17,23]},
  {name:'El Profe del Ajuste', crew:'Argentina', lang:'es', intro:'Grita los números de la vuelta. Si no le cierran, recorta la pista.', skin:0xe6a985, hair:0x6a4632, jersey:'#2b2b38', trim:'#f0c64a', style:'mop', jaw:16, beard:0x6a4632},
  {name:'El Zurdito Mágico', crew:'Argentina', lang:'es', intro:'Petiso, callado y con la zurda de oro. Esquiva conos sin mirarlos.', skin:0xe3a582, hair:0x4a3022, jersey:'#3f8fd0', trim:'#ffd76a', style:'beard', jaw:15, beard:0x5a3a28},
  {name:'La Cumbiera Turbo', crew:'Argentina', lang:'es', intro:'Arranca con palmas y termina con todo el autódromo bailando.', skin:0xeab18e, hair:0xf0c060, jersey:'#9b3fd4', trim:'#ff9be0', style:'chorus', fem:true, jaw:13, eyes:0x407d9f, face:[17,23]},
  {name:'El Streamer Gritón', crew:'Argentina', lang:'es', intro:'Corre con el chat abierto. Cada choque es un clip nuevo.', skin:0xe8b08c, hair:0x2c2430, jersey:'#1f2433', trim:'#57f2c4', style:'dj', jaw:14},
  {name:'O Mágico do Drible', crew:'Brasil', lang:'pt', intro:'Hace jueguitos con la rueda de auxilio. La cresta cambia de color en cada vuelta.', skin:0xb87550, hair:0x1f1a20, jersey:'#ffcf3d', trim:'#1f9e6a', style:'crest', jaw:15, face:[18,22]},
  {name:'A Rainha do Baile', crew:'Brasil', lang:'pt', intro:'Baila mientras maneja. El abanico de luces marca el ritmo.', skin:0x9b5a3c, hair:0x22181e, jersey:'#ff5fa2', trim:'#5ff0ff', style:'braids', fem:true, jaw:13, face:[17,23]},
  {name:'O Narrador do Gol', crew:'Brasil', lang:'pt', intro:'Relata su propia carrera. Grita tan largo que gana tiempo de vuelta.', skin:0xd9a07c, hair:0xc9c3bd, jersey:'#2d4f8a', trim:'#ffe07a', style:'silver', jaw:17, glasses:0x3a3340, face:[19,22]},
  {name:'O Rei do Churrasco', crew:'Brasil', lang:'pt', intro:'Lleva la parrilla en el kart. Huele a victoria desde la largada.', skin:0xd08a5e, hair:0x2a2026, jersey:'#b2352f', trim:'#f4e1c1', style:'beard', jaw:18, beard:0x2a2026, face:[20,22]},
  {name:'El Comediante Chilango', crew:'México', lang:'es', intro:'Cuenta un chiste por curva. El sombrero le hace de alerón.', skin:0xc98a62, hair:0x231c22, jersey:'#e9e1cf', trim:'#c8402f', style:'wave', jaw:16, beard:0x231c22},
  {name:'El Compa Tumbado', crew:'México', lang:'es', intro:'Maneja tranquilo, gorra de lado y cadena brillando al sol.', skin:0xc68560, hair:0x1d171c, jersey:'#151515', trim:'#ffcc4d', style:'rayo', jaw:14},
  {name:'Doña Receta', crew:'México', lang:'es', intro:'Abuela de cocina en video. Con la cuchara corrige la curva y al nieto.', skin:0xcf9270, hair:0xd8d2cc, jersey:'#e0703a', trim:'#fff1c9', style:'chorus', fem:true, jaw:15, glasses:0x6b4a3a, face:[19,22]},
  {name:'El Luchador Influencer', crew:'México', lang:'es', intro:'Nunca se saca la máscara. Ni para sacarse la selfie.', skin:0x4a37a8, hair:0x231c22, jersey:'#2b1f6e', trim:'#ffd23a', style:'knit', jaw:18, face:[20,21]},
  {name:'El Magnate del Muro', crew:'Mundo', lang:'es', intro:'Dice que la pista es la mejor de la historia. Su pista, claro.', skin:0xe8b391, hair:0xbab4ae, jersey:'#24304f', trim:'#d8282f', style:'silver', jaw:18, face:[20,22]},
  {name:'El Cohetero', crew:'Mundo', lang:'es', intro:'Si el kart explota, lo llama prueba exitosa.', skin:0xe9b897, hair:0x3a2f2c, jersey:'#1c1c22', trim:'#d9dde6', style:'rocket', jaw:17, face:[17,23]},
  {name:'El Youtuber Regalón', crew:'Mundo', lang:'es', intro:'Regala billetes de juguete a cada cono que esquiva.', skin:0xedbd9c, hair:0x5a3e2c, jersey:'#2a6cf0', trim:'#7dff8a', style:'bucket', jaw:15},
  {name:'La Popstar del Despecho', crew:'Mundo', lang:'es', intro:'Cada choque se convierte en canción. Cada canción, en récord.', skin:0xf0c4a2, hair:0x6a2a4a, jersey:'#8a3fd0', trim:'#ff7ab8', style:'chorus', fem:true, jaw:13, eyes:0x4a7d6a, face:[17,23]}
];

const faceFrames = new Map();

function faceFrame(index, view) {
  const key = index*10+view;
  if(faceFrames.has(key))return faceFrames.get(key);
  const p=RUNNERS[index]||RUNNERS[0], image=document.createElement('canvas');
  image.width=224;
  image.height=224;
  const c=image.getContext('2d'), faces=[];
  const yaw=[0,.16,.34,.50,.68,.86][view]||0, cs=Math.cos(yaw), sn=Math.sin(yaw);
  function position(x,y,z){
    const depth=z*cs-x*sn, factor=1/(1-depth*.0055);
    return [112+(x*cs+z*sn)*3.18*factor,113+y*3.18*factor,depth];
  }
  function ellipsoid(x,y,z,rx,ry,rz,color,angle=0){
    const rows=13, cols=20, ax=Math.cos(angle), ay=Math.sin(angle);
    function point(a,b){
      const px=Math.sin(a)*Math.cos(b), py=Math.cos(a), pz=Math.sin(a)*Math.sin(b);
      const dx=rx*px,dy=ry*py;
      const plotted=position(x+dx*ax-dy*ay,y+dx*ay+dy*ax,z+rz*pz);
      const nx=px/rx,ny=py/ry,nz=pz/rz;
      const ox=nx*ax-ny*ay,oy=nx*ay+ny*ax;
      plotted.push(ox*cs+nz*sn,oy,nz*cs-ox*sn);
      return plotted;
    }
    const mesh=Array.from({length:rows+1},(_,i)=>Array.from({length:cols+1},(_,j)=>point(i/rows*Math.PI,j/cols*2*Math.PI)));
    for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){
      const poly=[mesh[i][j],mesh[i+1][j],mesh[i+1][j+1],mesh[i][j+1]];
      const avg=n=>poly.reduce((sum,v)=>sum+v[n],0)*.25;
      const nx=avg(3),ny=avg(4),nz=avg(5);
      if(nz<-.004)continue;
      const light=Math.max(0,(-.42*nx-.66*ny+.62*nz)/Math.hypot(nx,ny,nz));
      const gloss=Math.max(0,(-.24*nx-.43*ny+.87*nz)/Math.hypot(nx,ny,nz))**15;
      const shade=.57+.49*light, tint=28*gloss;
      const channel=n=>Math.round(Math.min(255,((color>>n)&255)*shade+tint));
      faces.push({poly,depth:avg(2),paint:'rgb('+channel(16)+','+channel(8)+','+channel(0)+')'});
    }
  }
  const {skin,hair,style}=p;
  const [headWidth,headHeight]=p.face||[19,22];
  const jersey=parseInt(p.jersey.slice(1),16), trim=parseInt(p.trim.slice(1),16);
  ellipsoid(0,32,-5,27,13,14,jersey);
  ellipsoid(0,24,-3,10.8,6,12,trim);
  if(p.crew==='Cabildo'&&style!=='knit'){
    ellipsoid(0,29,8,3,11,2.2,trim,-.14);
    ellipsoid(-8,29,7,3,8,2.3,0xffeed5,.52);
    ellipsoid(8,29,7,3,8,2.3,0xffeed5,-.52);
  }

  ellipsoid(0,18,-3,10,7,11,skin);
  ellipsoid(0,-3,-3,headWidth,headHeight,15,skin);
  ellipsoid(0,7,3,p.jaw,14,15,skin);
  for(const side of [-1,1]){
    ellipsoid(side*(headWidth-1),-.1,-2,4.3,6.9,5,skin);
    ellipsoid(side*(headWidth+.6),.8,2.2,2.5,3.7,1.6,0xae604e);
    ellipsoid(side*10.8,4.4,14,5.6,4.3,2.8,skin);
  }
  ellipsoid(0,0,14,4.5,6.3,6.6,skin,-.13);

  if(p.beard){
    const long=style==='friar'||style==='silver';
    ellipsoid(0,long?13:12,7,15.3,long?12.6:11.1,12.3,p.beard);
    ellipsoid(0,7.2,15.5,8.5,4.5,4.4,skin);
    for(const side of [-1,1]){
      ellipsoid(side*12,6,6,4.6,9.5,8,p.beard);
      if(long){
        ellipsoid(side*7.8,15,15,3.5,6.6,2.6,hair,side*.23);
        ellipsoid(side*4,17,16,3.8,6.8,2.3,p.beard,side*.14);
      }
    }
  }

  const tight=style==='coffee'||style==='frost'||style==='crest';
  const smile=style==='chorus'||style==='crest'||style==='braids'||style==='wave'||style==='mate'||style==='knit'||style==='shell'||style==='duck';
  ellipsoid(0,9.2,19,smile?7.8:6.45,smile?2.5:1.7,1.6,style==='chorus'?0xba3a49:p.beard?0x583135:0x8a484d,-.08);
  if(smile){
    ellipsoid(.42,8.45,20.5,5.65,1.27,.91,0xfff4e2,-.08);
    for(const side of [-1,1])ellipsoid(side*6.18,8.2-side*.35,19.45,1.65,1.26,.9,0xa45652,side*-.37);
  }

  for(const side of [-1,1]){
    const x=side*7.05;
    const eyeY=tight?-4.4:-3.9, eyeHeight=tight?2.45:3.4;
    ellipsoid(x,eyeY,12.85,4.68,eyeHeight,3.5,0xfff6e9,.10*side);
    ellipsoid(x+.75,eyeY,15.5,2.39,Math.min(eyeHeight,2.75),1.55,p.eyes||0x472e38);
    ellipsoid(x+.91,eyeY+.04,16.66,1.15,1.28,.66,0x191b2e);
    ellipsoid(x+.5,eyeY-.66,17.18,.62,.62,.45,0xffffff);
    ellipsoid(x,-9,13.4,5.05,style==='mop'||style==='coffee'?2.35:1.64,2.2,hair,side*(tight?-.23:-.10));
  }

  if(p.glasses){
    const dark=style==='aviator'||style==='dj'||style==='bucket';
    for(const side of [-1,1]){
      const x=side*7.28;
      ellipsoid(x,-4.05,16.1,6.52,4.92,2.16,p.glasses,side*.07);
      ellipsoid(x,-4.13,17.95,5.55,4.04,1.4,dark?0x342d45:skin,side*.04);
      if(dark)ellipsoid(x-.8,-5.25,19.08,2.9,.78,.42,0xa198ab,-.28);
      else{
        ellipsoid(x,-4.37,19.01,3.98,2.51,.66,0xfff1dd);
        ellipsoid(x+.32,-4.36,19.57,1.92,2.02,.79,0x644b41);
      }
      ellipsoid(side*15.5,-4.9,11.8,2.9,.95,5.1,p.glasses,side*.12);
    }
    ellipsoid(0,-4.9,18.22,2.93,.84,.98,p.glasses);
  }

  function hairSweep(base=hair, shine=trim){
    ellipsoid(0,-19.6,-5,headWidth+1,9.1,14.9,base);
    ellipsoid(-4,-22.6,6.2,15,7.45,9.98,base,-.36);
    ellipsoid(-8,-21.1,9.5,9.7,3.35,5.7,shine,-.31);
    ellipsoid(13,-15.8,4.1,4.9,5.2,7.6,base,-.36);
  }

  if(style==='mop'){
    ellipsoid(0,-20,-3,21,11,16,hair);
    for(const [x,y,z,a] of [[-15,-16,0,-.7],[-10,-22,9,-.55],[-2,-22,12,-.32],[6,-22,12,-.46],[12,-19,9,-.54],[18,-14,2,-.46]]){
      ellipsoid(x,y,z,7.9,10.9,7.1,hair,a);
    }
    for(const x of [-17,17])ellipsoid(x,-3,2,3.25,11,6,hair,.18*Math.sign(x));
  }else if(style==='rayo'||style==='aviator'||style==='dj'||style==='wrench'){
    const cap=style==='rayo'?0xad394d:style==='wrench'?0xcb8747:0x30364e;
    ellipsoid(0,-19,-5,21,10,17,cap);
    ellipsoid(0,-16,3,20.5,3.7,15.8,hair);
    ellipsoid(0,-15.6,style==='aviator'?-10.1:14.3,17.6,2.1,11.1,cap,-.10);
    if(style==='aviator')ellipsoid(0,-18.4,13.1,10.4,2.22,1.65,trim);
    else ellipsoid(0,-22,9.9,4.72,3.22,3.12,trim,.12);
    if(style==='dj'){
      ellipsoid(0,-24,-5,23,6.7,13.8,0x212135);
      for(const side of [-1,1]){
        ellipsoid(side*20,-3.5,1,4.7,8.4,6.7,0x4b4b6b);
        ellipsoid(side*22,-3.1,2,3.4,5.6,4.7,trim);
      }
    }
    if(style==='wrench'){
      for(const side of [-1,1]){
        ellipsoid(side*6.1,5,18,8.9,3.7,2.6,hair,side*-.23);
        ellipsoid(side*12.4,3.55,16.5,5.1,2.65,2.4,hair,side*-.55);
      }
    }
  }else if(style==='bucket'){
    ellipsoid(0,-23,-4,20.2,9.3,16.3,0x2b858a);
    ellipsoid(0,-17.6,4,22.5,3.9,17.7,0xf19a62,.10);
    for(const [x,y,color] of [[-13,-21,trim],[-6,-25,0xad5988],[1,-21,0x82d2ba],[9,-24,trim],[16,-20,0xaa5a8f]])ellipsoid(x,y,12.8,2.15,1.65,1.5,color,.15);
  }else if(style==='braids'){
    ellipsoid(0,-17.8,-5,19.8,8.1,13.5,hair);
    for(let i=-3;i<=3;i++){
      ellipsoid(i*4.2,-21+Math.abs(i)*.48,-1,2.52,4.95,12.0,hair,i*.10);
      ellipsoid(i*4.29,-23.1+Math.abs(i)*.52,1.82,1.9,1,6.98,0x524047,i*.10);
    }
    for(const side of [-1,1])for(let j=0;j<3;j++)ellipsoid(side*(16.2+j*1.92),-13+j*4,-6.1,3.16,9.9,3.2,hair,side*.31);
  }else if(style==='chorus'){
    ellipsoid(0,-15,-7,20.9,15.8,12.8,hair);
    for(const side of [-1,1]){
      for(let j=0;j<3;j++)ellipsoid(side*(17.35+j*1.1),-8.6+j*9,-.87,5.9,9.85,6.1,j%2?0xcb8058:hair,side*(j%2?-.45:.23));
      ellipsoid(side*17.8,6.52,5.3,1.88,3.26,1.15,trim);
    }
    ellipsoid(-5.7,-21,10.3,13.4,5.59,6.57,hair,.38);
    ellipsoid(-4.8,-22.5,13.1,10.8,2.23,3.57,0xffd17e,.45);
  }else if(style==='frost'){
    ellipsoid(0,-19,-4.9,20.7,11.3,16.4,0x69504f);
    ellipsoid(0,-18.6,8,17.7,7.35,7.8,0x98735f);
    for(const side of [-1,1]){
      ellipsoid(side*18.4,-9.3,1.2,5.16,10.91,8.8,0x705454,side*.09);
      ellipsoid(side*20.13,-7.4,6.1,2.62,7.76,3.9,0x926b59,side*.08);
    }
  }else if(style==='shell'){
    ellipsoid(0,-19,-4,19.6,8.5,15.1,hair);
    for(let i=-3;i<=3;i++)ellipsoid(i*4.1,-23+Math.abs(i)*1.1,2.8,4.68,5.54,7.1,hair,i*.10);
    ellipsoid(0,-14.6,4.9,20.5,2.08,14.4,0x6c9ad5,.08);
    ellipsoid(19,-15.6,-1,4.1,3.1,3.2,trim);
  }else if(style==='duck'){
    ellipsoid(0,-20,-5,20.1,10.0,14.9,hair);
    ellipsoid(-4,-25,7.8,19.8,8.2,10.5,hair,.37);
    ellipsoid(-8.8,-27.1,11.5,13.0,3.58,4.31,0xffd270,.36);
    ellipsoid(-20.7,24,-.9,6.58,4.8,4.55,0xf4bf4e);
    ellipsoid(-20.7,19.7,1.9,4.3,4.01,3.9,0xffd870);
    ellipsoid(-21.2,20.2,5.24,1.15,1.08,.81,0x362b35);
    ellipsoid(-23.8,22,5.34,3.42,1.03,1.73,0xe88746,-.08);
  }else if(style==='knit'){
    ellipsoid(0,-16,-5,21.7,12.4,16.4,hair);
    for(const side of [-1,1]){
      ellipsoid(side*15.2,-13,2.4,5.7,13.4,8.1,hair,side*.44);
      ellipsoid(side*8.05,-18.3,9.8,9.7,8.1,6.3,hair,side*.45);
      ellipsoid(side*10.1,30,9,2.45,8,3.0,trim,side*.30);
    }
  }else{
    const shine=style==='coffee'?0x9d98a3:style==='silver'||style==='friar'?0xeee0c0:0x68453d;
    hairSweep(hair,shine);
    if(style==='rocket'){
      ellipsoid(2.1,-28.4,1.4,4.6,6.9,6.3,hair,.52);
      ellipsoid(-8.4,-27.3,-2,6.2,5.3,6.9,hair,-.26);
    }else if(style==='wave'){
      ellipsoid(8.1,-19.8,8.2,10.2,4.9,7.15,hair,.43);
      ellipsoid(9.9,-21.55,11.8,8.53,1.72,3.61,0x685042,.42);
    }else if(style==='mate'){
      ellipsoid(-12.4,-17.25,7.3,7.28,5.24,5.93,hair,-.66);
    }
  }

  switch(style){
    case 'mate':
      ellipsoid(-15,23,17,5.5,5.95,3.82,0x99603a);
      ellipsoid(-15,18.1,17,5.65,1.24,4.01,0xe0ce9c);
      ellipsoid(-15,17.6,17,4.65,.92,3.09,0x73963e);
      ellipsoid(-15.6,14.5,17,1.22,5.16,.98,0xb6d8bc,-.27);
      break;
    case 'coffee':
      ellipsoid(14.5,25.6,15.4,6.25,1.42,4.65,0xc6b3a5);
      ellipsoid(14.4,22.25,16,4.4,4.05,3.22,0xf9ead0);
      ellipsoid(14.5,19.15,16.25,3.9,1.05,2.62,0x81563b);
      ellipsoid(18.7,22.1,16,1.74,1.92,1.12,0xe8dcc6);
      break;
    case 'rocket':
      ellipsoid(-18.2,24,15.1,3.67,8.25,3.23,0xe5ede7,-.34);
      ellipsoid(-20.5,26,15.2,4.01,1.75,3.24,trim,-.20);
      ellipsoid(-16.6,20.45,17.88,1.75,1.74,.94,0x388fc1);
      ellipsoid(-20.9,30.9,15.27,1.86,3.28,2.08,0xffd47e,-.35);
      break;
    case 'bucket':
      ellipsoid(-17.4,22.6,16,1.99,6.63,1.9,0x27364d,-.25);
      ellipsoid(-15.5,16.9,16,3.32,3.38,2.47,0xcfd3f6,-.25);
      break;
    case 'wave':
      ellipsoid(17.6,26.1,18,4.0,5.34,2.4,skin,.40);
      for(let j=0;j<4;j++)ellipsoid(14.9+j*1.45,21.1,18,1.11,3.72-Math.abs(j-1.5)*.55,1.14,skin,.22);
      break;
    case 'chorus':
      ellipsoid(-13.8,26.51,16,5.16,6.38,1.82,0x986042,-.59);
      ellipsoid(-13.6,26.2,17.73,1.83,1.89,.73,0x48384c,-.57);
      ellipsoid(-8.8,22.4,17.44,1.31,5.79,1.01,0xc98e65,.86);
      break;
  }

  faces.sort((a,b)=>a.depth-b.depth);
  for(const {poly,paint} of faces){
    c.beginPath();
    for(const [x,y] of poly)c.lineTo(x,y);
    c.closePath();
    c.fillStyle=paint;
    c.strokeStyle=paint;
    c.lineWidth=.65;
    c.fill();
    c.stroke();
  }
  faceFrames.set(key,image);
  return image;
}
