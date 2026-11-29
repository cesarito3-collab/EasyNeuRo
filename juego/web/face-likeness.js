'use strict';

const pilotLikenessResources=new WeakMap();

function likenessRecord(index){
  return typeof LIKENESS_MESHES==='undefined'?null:LIKENESS_MESHES[index]||null;
}

// WebGL image and topology are shared by all instances of a pilot.
function loadPilotLikeness(index,{T,assetURL}){
  const record=likenessRecord(index);
  if(!record)return Promise.resolve(null);
  let byPilot=pilotLikenessResources.get(T);
  if(!byPilot){byPilot=new Map();pilotLikenessResources.set(T,byPilot);}
  if(byPilot.has(index))return byPilot.get(index);
  const promise=(async()=>{
    const {positions,uvs,indices,texture}=record;
    if(!positions||!uvs||!indices||!texture||positions.length<9||
      positions.length%3||uvs.length!==positions.length/3*2||indices.length%3){
      return null;
    }
    const resolveURL=assetURL||(path=>path);
    const map=await new T.TextureLoader().loadAsync(resolveURL(texture));
    map.colorSpace=T.SRGBColorSpace;
    map.anisotropy=2;
    map.wrapS=map.wrapT=T.ClampToEdgeWrapping;
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    geometry.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));
    const winding=Array.from(indices);
    let orientation=0;
    for(let i=0;i<winding.length;i+=3){
      const a=winding[i]*3,b=winding[i+1]*3,c=winding[i+2]*3;
      orientation+=(positions[b]-positions[a])*(positions[c+1]-positions[a+1])-
        (positions[b+1]-positions[a+1])*(positions[c]-positions[a]);
    }
    if(orientation>0){
      for(let i=0;i<winding.length;i+=3){
        const b=winding[i+1];winding[i+1]=winding[i+2];winding[i+2]=b;
      }
    }
    geometry.setIndex(winding);
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
    const material=new T.MeshStandardMaterial({
      map,transparent:true,alphaTest:.025,depthWrite:true,
      roughness:.82,metalness:0,emissive:0xffffff,emissiveMap:map,emissiveIntensity:.14,
      polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1
    });
    return {geometry,material,edgeColor:record.edgeColor==null?null:new T.Color(record.edgeColor),
      fit:makePilotFaceFit(map.image,positions,uvs,winding),backings:new WeakMap()};
  })().catch(()=>null);
  byPilot.set(index,promise);
  return promise;
}

// The face patch overlays the frontal sculpt only. Relax underlying skin where
// a strong pixel would be hidden by the old nose or cheeks, keeping the profile.
function makePilotFaceFit(image,positions,uvs,indices){
  const canvas=document.createElement('canvas');
  const width=150, height=150, size=18;
  canvas.width=width;canvas.height=height;
  const context=canvas.getContext('2d',{willReadFrequently:true});
  if(!context)return null;
  let pixels;
  try{
    context.drawImage(image,0,0,width,height);
    pixels=context.getImageData(0,0,width,height).data;
  }catch{
    return null;
  }
  let lowX=Infinity, highX=-Infinity, lowY=Infinity, highY=-Infinity;
  for(let i=0;i<positions.length;i+=3){
    lowX=Math.min(lowX,positions[i]);highX=Math.max(highX,positions[i]);
    lowY=Math.min(lowY,positions[i+1]);highY=Math.max(highY,positions[i+1]);
  }
  if(highX-lowX<.01||highY-lowY<.01)return null;
  const cells=Array.from({length:size*size},()=>[]);
  const bucket=(value,low,high)=>Math.max(0,Math.min(size-1,Math.floor((value-low)/(high-low)*size)));
  const bx=value=>bucket(value,lowX,highX), by=value=>bucket(value,lowY,highY);
  for(let i=0;i<indices.length;i+=3){
    const a=indices[i]*3,b=indices[i+1]*3,c=indices[i+2]*3;
    const ax=positions[a],ay=positions[a+1], ex=positions[b]-ax,ey=positions[b+1]-ay;
    const fx=positions[c]-ax,fy=positions[c+1]-ay;
    const denom=ex*fy-ey*fx;
    if(Math.abs(denom)<1e-9)continue;
    const triangle={a,b,c,ax,ay,ex,ey,fx,fy,inv:1/denom};
    const x0=bx(Math.min(ax,positions[b],positions[c])), x1=bx(Math.max(ax,positions[b],positions[c]));
    const y0=by(Math.min(ay,positions[b+1],positions[c+1])), y1=by(Math.max(ay,positions[b+1],positions[c+1]));
    for(let y=y0;y<=y1;y++){
      for(let x=x0;x<=x1;x++)cells[y*size+x].push(triangle);
    }
  }
  const linear=value=>{
    const s=value/255;
    return s<=.04045?s/12.92:((s+.055)/1.055)**2.4;
  };
  return (x,y)=>{
    if(x<lowX||x>highX||y<lowY||y>highY)return null;
    let result=null;
    for(const {a,b,c,ax,ay,ex,ey,fx,fy,inv} of cells[by(y)*size+bx(x)]){
      const dx=x-ax, dy=y-ay;
      const wb=(dx*fy-dy*fx)*inv, wc=(ex*dy-ey*dx)*inv, wa=1-wb-wc;
      if(Math.min(wa,wb,wc)<-.001)continue;
      const ai=a/3*2, bi=b/3*2, ci=c/3*2;
      const u=uvs[ai]*wa+uvs[bi]*wb+uvs[ci]*wc;
      const v=uvs[ai+1]*wa+uvs[bi+1]*wb+uvs[ci+1]*wc;
      const px=Math.max(0,Math.min(width-1,Math.round(u*(width-1))));
      const py=Math.max(0,Math.min(height-1,Math.round((1-v)*(height-1))));
      const offset=(py*width+px)*4, alpha=pixels[offset+3]/255;
      if(alpha<.035)continue;
      const z=positions[a+2]*wa+positions[b+2]*wb+positions[c+2]*wc;
      if(!result||z<result.z)result={z,alpha,r:linear(pixels[offset]),g:linear(pixels[offset+1]),b:linear(pixels[offset+2])};
    }
    return result;
  };
}

function conformPilotFace(mesh,resource){
  if(!resource.fit)return;
  const source=mesh.geometry;
  if(resource.backings.has(source)){
    mesh.geometry=resource.backings.get(source);
    return;
  }
  const geometry=source.clone(), point=geometry.getAttribute('position'), shade=geometry.getAttribute('color');
  const tint=geometry.getAttribute('color'), matching=resource.edgeColor;
  for(let i=0;i<point.count;i++){
    const z=point.getZ(i);
    if(z>-.035)continue;
    const fit=resource.fit(point.getX(i),point.getY(i));
    if(!fit)continue;
    if(tint&&matching){
      const mix=.32*Math.sin(fit.alpha*Math.PI);
      const base=1-mix;
      tint.setXYZ(i,base*tint.getX(i)+mix*matching.r,base*tint.getY(i)+mix*matching.g,base*tint.getZ(i)+mix*matching.b);
    }
    if(fit.z<z-.006)continue;
    const t=Math.min(1,Math.max(0,(fit.alpha-.065)/.57));
    const amount=t*t*(3-2*t);
    const relaxed=z+(fit.z+.011-z)*amount;
    point.setZ(i,relaxed);
  }
  point.needsUpdate=true;
  if(tint&&matching)tint.needsUpdate=true;
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  resource.backings.set(source,geometry);
  mesh.geometry=geometry;
}

function applyPilotLikeness(head,index,kit){
  if(head.userData.likenessReady)return head.userData.likenessReady;
  const ready=loadPilotLikeness(index,kit).then(resource=>{
    if(!resource)return false;
    const faceParts=head.children.filter(part=>part.userData.pilotFacePart);
    for(const part of faceParts){
      if(part.userData.pilotFacePart==='head')conformPilotFace(part,resource);
      else part.visible=false;
    }
    const model=new kit.T.Mesh(resource.geometry,resource.material);
    model.name='pilot-likeness';
    model.renderOrder=1;
    head.add(model);
    return true;
  });
  head.userData.likenessReady=ready;
  return ready;
}
