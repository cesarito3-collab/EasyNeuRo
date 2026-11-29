'use strict';
const CACHE='gran-carrera-distrito-caos-copa-10';
const SHELL=[
  './','./index.html','./via.css','./via.js','./faces.js','./garage.js','./face-likeness.js','./pilot-profiles.js','./pilot-model.js','./signature-karts.js','./vehiculos.js','./rail.js','./vendor/three.min.js','./manifest.webmanifest','./ruta.js','./creditos.html','./privacidad.html','./dichos.js','./titulos.js','./taller.js','./fauna.js','./rivales.js','./sonido.js','./anuncios.js','./anuncios-config.js',
  './via192.png','./via512.png','./rally.html','./clasico.html','./recorrido.js',
  './patrocinio.js','./rally.webp','./icon192.png','./icon512.png',
  ...[0,1,2,3].flatMap(i=>[
    './art/vehicle'+i+'.webp','./art/scenic'+i+'.webp','./art/ridge'+i+'.webp','./art/barrier'+i+'.webp'
  ]),
  ...Array.from({length:20},(_,i)=>[
    './art/pilot'+i+'.webp','./art/signature'+i+'.webp',
    ...[0,1,2,3,4,5,6].map(v=>'./art/ride'+v+'-'+i+'.webp')
  ]).flat()
];
self.addEventListener('install',event=>event.waitUntil(
  caches.open(CACHE).then(cache=>cache.addAll(SHELL)).then(()=>self.skipWaiting())
));
self.addEventListener('activate',event=>event.waitUntil(
  caches.keys().then(keys=>Promise.all(keys.filter(key=>
    key!==CACHE && (key.startsWith('gran-carrera-distrito-caos-') || key.startsWith('gran-carrera-via-libre-') || /^ruta-mundial-\d/.test(key))
  ).map(key=>caches.delete(key)))).then(()=>self.clients.claim())
));
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET'||new URL(event.request.url).origin!==location.origin)return;
  event.respondWith(caches.open(CACHE).then(async cache=>{
    const copy=await cache.match(event.request,{ignoreSearch:true});
    if(event.request.mode!=='navigate'&&copy){
      const range=event.request.headers.get('Range');
      const bytes=range && /^bytes=(\d+)-(\d*)$/.exec(range);
      if(!bytes)return copy;
      const blob=await copy.blob(), start=Number(bytes[1]);
      const end=Math.min(blob.size-1,bytes[2]?Number(bytes[2]):blob.size-1);
      if(start>end)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+blob.size}});
      return new Response(blob.slice(start,end+1,blob.type),{status:206,headers:{
        'Content-Type':blob.type,'Content-Length':String(end-start+1),
        'Content-Range':'bytes '+start+'-'+end+'/'+blob.size,'Accept-Ranges':'bytes'
      }});
    }
    try{return await fetch(event.request);}
    catch{return copy || (event.request.mode==='navigate'?await cache.match('./index.html'):null) || Response.error();}
  }));
});
