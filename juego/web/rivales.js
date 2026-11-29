'use strict';

// Tres rivales de la computadora que corren el mismo tramo.
// Son otros pilotos del plantel (personajes inventados) en su propio vehículo.
// Esquivan los obstáculos cambiando de carril y se acomodan al ritmo del jugador.
const RIVAL_INICIO=[137,27,62], RIVAL_CARRIL=[-1,1,0], RIVAL_RITMO=[1.06,.96,1.01];

function elegirRivales(pilot,seed){
  const otros=RUNNERS.map((_,i)=>i).filter(i=>i!==pilot);
  const elegidos=[];
  let s=Math.abs(seed|0)+pilot*7;
  while(elegidos.length<3){
    s=(s*1103515245+12345)%2147483648;
    const p=otros[s%otros.length];
    if(!elegidos.includes(p))elegidos.push(p);
  }
  return elegidos;
}

function resetRivales(g){
  const pilotos=elegirRivales(g.pilot,g.seed);
  const filas=[];
  for(const h of [...g.hazards].sort((a,b)=>a.x-b.x)){
    const fila=filas[filas.length-1];
    if(fila&&fila.x===h.x)fila.lanes.push(h.lane);else filas.push({x:h.x,lanes:[h.lane]});
  }
  g.hazardRows=filas;
  g.rivals=pilotos.map((pilot,i)=>({pilot,ride:[4,5,6,0,1,2,3][(pilot+i)%7],name:RUNNERS[pilot].name,
    x:RIVAL_INICIO[i],lane:RIVAL_CARRIL[i],side:RIVAL_CARRIL[i],pace:RIVAL_RITMO[i],row:0,finish:0}));
  g.place=racePlace(g);
}

function updateRivales(g,dt){
  if(!g.rivals)return;
  for(const [i,rival] of g.rivals.entries()){
    if(rival.finish)continue;
    const gap=g.x-rival.x;
    const speed=(g.diff.speed+(g.extraSpeed||0))*rival.pace+Math.sin(g.clock*.41+i*1.9)*25+clamp(gap*.095,-44,84);
    rival.x=Math.min(g.finish,rival.x+Math.max(115,speed)*dt);
    if(rival.x===g.finish){rival.finish=g.clock;continue;}
    const threat=g.hazardRows[rival.row];
    if(threat&&threat.x-rival.x<205){
      rival.row++;
      const free=[-1,0,1].filter(lane=>!threat.lanes.includes(lane));
      if(!free.includes(rival.lane)&&free.length)rival.lane=free[(Math.floor(threat.x)+i)%free.length];
    }
    rival.side+=(rival.lane-rival.side)*Math.min(dt*9,1);
  }
  g.place=racePlace(g);
}

function racePlace(g){
  return 1+(g.rivals||[]).filter(r=>r.finish||r.x>g.x).length;
}
