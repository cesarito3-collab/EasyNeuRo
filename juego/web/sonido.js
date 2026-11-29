'use strict';

let raceMotor=null, skidNoise=null;

// Sonido de manejo sintetizado en el momento: motor, frenadas, derrapes y choques.
// No usa archivos de audio.
function duckMusic(){}
function activateRaceAudio(){
  if(muted)return;
  try{
    if(!sound){
      const Audio=window.AudioContext||window.webkitAudioContext;
      if(!Audio)return;
      sound=new Audio();
    }
    if(!raceMotor){
      const pitch=sound.createOscillator(), hum=sound.createOscillator();
      const mix=sound.createGain(), filter=sound.createBiquadFilter(), volume=sound.createGain();
      pitch.type='sawtooth';hum.type='triangle';hum.frequency.value=37;
      filter.type='lowpass';filter.frequency.value=195;
      mix.gain.value=.43;volume.gain.value=0;
      pitch.connect(mix);hum.connect(mix);mix.connect(filter).connect(volume).connect(sound.destination);
      pitch.start();hum.start();
      raceMotor={pitch,hum,filter,volume};
      const noise=sound.createBuffer(1,Math.floor(sound.sampleRate*.52),sound.sampleRate);
      const values=noise.getChannelData(0);
      for(let i=0;i<values.length;i++)values[i]=Math.random()*2-1;
      skidNoise=noise;
    }
    if(sound.state==='suspended')sound.resume().catch(()=>{});
  }catch{}
}

function driveMotor(g,active){
  if(!raceMotor||!sound)return;
  const at=sound.currentTime;
  const boosting=Boolean(g&&(g.burst>0||g.festivalBoost>0||g.driftBoost>0));
  raceMotor.volume.gain.setTargetAtTime(active&&!muted?(boosting?.110:.085):0,at,.10);
  if(!active||!g||muted)return;
  const rpm=(g.roadSpeed??g.diff.speed)/300;
  const brake=g.drag>0;
  const rough=(g.wear||0)*Math.sin(g.clock*49)*4;
  raceMotor.pitch.frequency.setTargetAtTime(Math.max(28,48+51*rpm+(boosting?34:0)+rough),at,.075);
  raceMotor.hum.frequency.setTargetAtTime(28+28*rpm,at,.10);
  raceMotor.filter.frequency.setTargetAtTime(brake?142:boosting?245+136*rpm:190+118*rpm,at,.088);
}

function roadEffect(effect){
  if(muted||!sound||sound.state!=='running')return;
  if(effect==='turbo'||effect==='drift-release'||effect==='drift-perfect'){
    const strong=effect!=='drift-release';
    motionTone(strong?112:196,strong?730:540,strong?.23:.16,'triangle',strong?.16:.11);
    motionTone(52,strong?184:120,.30,'sawtooth',strong?.065:.041);
    duckMusic(.32);
    return;
  }
  if(['pit-hit','pit-deep','seize'].includes(effect)){
    heavyImpact(effect);
    return;
  }
  if(effect==='gold'){
    duckMusic(.94);
    for(const [i,pitch] of [392,523.25,659.25,783.99,1046.50].entries()){
      const at=sound.currentTime+i*.070, bell=sound.createOscillator(), volume=sound.createGain();
      bell.type='triangle';bell.frequency.value=pitch;
      volume.gain.setValueAtTime(.002,at);volume.gain.exponentialRampToValueAtTime(.10,at+.018);
      volume.gain.exponentialRampToValueAtTime(.001,at+.26);
      bell.connect(volume).connect(sound.destination);bell.start(at);bell.stop(at+.27);
    }
    return;
  }
  if(effect==='skid'||effect==='drift'||effect==='crash'||effect==='rattle'){
    duckMusic(effect==='crash'?.44:.27);
    if(!skidNoise)return;
    const rubber=effect==='skid'||effect==='drift';
    const start=sound.currentTime, span=effect==='drift'?.46:effect==='crash'?.29:.21;
    const audio=sound.createBufferSource(), band=sound.createBiquadFilter(), vol=sound.createGain();
    audio.buffer=skidNoise;
    band.type=rubber?'bandpass':'lowpass';
    band.frequency.setValueAtTime(rubber?1560:effect==='crash'?575:900,start);
    band.frequency.exponentialRampToValueAtTime(rubber?640:effect==='crash'?115:270,start+span);
    vol.gain.setValueAtTime(effect==='crash'?.21:effect==='drift'?.24:.12,start);
    vol.gain.exponentialRampToValueAtTime(.001,start+span);
    audio.connect(band).connect(vol).connect(sound.destination);audio.start();audio.stop(start+span);
    return;
  }
  const calls={
    'pit-alert':[209,350,.19,'triangle'], box:[301,920,.17,'triangle'], fuel:[250,680,.19,'sine'],
    bird:[770,1300,.12,'triangle'], cattle:[173,98,.29,'triangle'],
    snake:[960,530,.20,'sine'], seal:[218,375,.21,'triangle'],
    bike:[197,479,.26,'sawtooth'], officer:[352,562,.18,'triangle']
  };
  if(calls[effect])beep(...calls[effect]);
}


function heavyImpact(effect){
  if(muted||!sound||sound.state!=='running')return;
  const at=sound.currentTime, deep=effect==='pit-deep', seize=effect==='seize';
  const duration=deep?.48:seize?.42:.28;
  duckMusic(duration+.40);
  const impact=sound.createOscillator(), bass=sound.createGain();
  impact.type=seize?'sawtooth':'triangle';
  impact.frequency.setValueAtTime(seize?128:deep?105:158,at);
  impact.frequency.exponentialRampToValueAtTime(seize?31:deep?33:62,at+duration);
  bass.gain.setValueAtTime(deep?.32:.24,at);bass.gain.exponentialRampToValueAtTime(.001,at+duration);
  impact.connect(bass).connect(sound.destination);impact.start(at);impact.stop(at+duration);
  if(!skidNoise)return;
  const clank=sound.createBufferSource(), filter=sound.createBiquadFilter(), volume=sound.createGain();
  clank.buffer=skidNoise;
  filter.type='bandpass';filter.Q.value=.7;
  filter.frequency.setValueAtTime(seize?910:1740,at);
  filter.frequency.exponentialRampToValueAtTime(deep?147:seize?229:412,at+duration);
  volume.gain.setValueAtTime(deep?.53:.43,at);
  volume.gain.exponentialRampToValueAtTime(.001,at+duration);
  clank.connect(filter).connect(volume).connect(sound.destination);
  clank.start(at);clank.stop(at+duration);
}


function projectileSound(style,tone){
  if(muted||!sound||sound.state!=='running')return;
  const end={shock:.58,pierce:1.37,fork:1.59,seek:.79,rebound:1.80};
  const wave={shock:'triangle',pierce:'sawtooth',fork:'sine',seek:'triangle',rebound:'triangle'};
  motionTone(tone,tone*end[style],style==='shock'?.145:.10,wave[style],.075);
  if(style==='shock')motionTone(133,62,.14,'triangle',.09);
  if(style==='fork')motionTone(tone*.72,tone*1.32,.14,'sine',.058);
}

function motionTone(start,end,span,wave,level){
  const at=sound.currentTime, osc=sound.createOscillator(), gain=sound.createGain();
  osc.type=wave;
  osc.frequency.setValueAtTime(start,at);
  osc.frequency.exponentialRampToValueAtTime(end,at+span);
  gain.gain.setValueAtTime(.001,at);
  gain.gain.linearRampToValueAtTime(level,at+.018);
  gain.gain.exponentialRampToValueAtTime(.001,at+span);
  osc.connect(gain).connect(sound.destination);
  osc.start(at);osc.stop(at+span);
}
