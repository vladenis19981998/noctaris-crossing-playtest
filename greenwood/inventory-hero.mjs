// Presentation only: use the same source atlas and idle timing as combat.
// No reference to the battle animator, so preview cannot advance combat.
export function idleFrames(cfg){
 if(!cfg||!(cfg.frames>0)||!(cfg.fw>0)||!(cfg.fh>0))return [];
 return Array.isArray(cfg.sequence)&&cfg.sequence.length?cfg.sequence.slice():Array.from({length:cfg.frames},(_,i)=>i);
}
export function idleFrameAt(cfg,elapsed=0,reduced=false){
 const sequence=idleFrames(cfg);if(!sequence.length)return null;
 const durations=sequence.map((_,i)=>cfg.frameDurations?.[i]>0?cfg.frameDurations[i]:1000/(cfg.fps>0?cfg.fps:3));
 const total=durations.reduce((a,b)=>a+b,0);
 let t=reduced?0:Math.max(0,elapsed)%total;
 let i=0;while(i<sequence.length-1&&t>=durations[i]){t-=durations[i++];}
 const index=sequence[i],cols=cfg.cols||cfg.frames;
 return {index,sx:(index%cols)*cfg.fw,sy:((cfg.atlasRow||0)+Math.floor(index/cols))*cfg.fh,sw:cfg.fw,sh:cfg.fh};
}
export function sourceReady(image){
 if(!image)return false;
 return 'naturalWidth' in image?!!(image.complete&&image.naturalWidth&&image.naturalHeight):!!(image.width>0&&image.height>0);
}
export function fitIdle(bounds,w,h,pivotY){
 const bottom=Math.max(bounds.y+bounds.h,pivotY);
 const scale=Math.min(w*.92/Math.max(1,bounds.w),h*.89/Math.max(1,bottom-bounds.y));
 return {scale,x:w/2-(bounds.x+bounds.w/2)*scale,y:h*.94-bottom*scale};
}
function scanBounds(image,cfg,doc){
 const frames=[...new Set(idleFrames(cfg))],cols=cfg.cols||cfg.frames;
 const scratch=doc.createElement('canvas');scratch.width=cfg.fw;scratch.height=cfg.fh;
 const c=scratch.getContext('2d',{willReadFrequently:true});
 let x0=cfg.fw,y0=cfg.fh,x1=-1,y1=-1;
 for(const index of frames){
  const sx=(index%cols)*cfg.fw,sy=((cfg.atlasRow||0)+Math.floor(index/cols))*cfg.fh;
  c.clearRect(0,0,cfg.fw,cfg.fh);c.drawImage(image,sx,sy,cfg.fw,cfg.fh,0,0,cfg.fw,cfg.fh);
  const bytes=c.getImageData(0,0,cfg.fw,cfg.fh).data;
  for(let y=0;y<cfg.fh;y++)for(let x=0;x<cfg.fw;x++)if(bytes[(y*cfg.fw+x)*4+3]>22){x0=Math.min(x,x0);x1=Math.max(x,x1);y0=Math.min(y,y0);y1=Math.max(y,y1);}
 }
 if(x1<0)return null;
 return {x:x0,y:y0,w:x1-x0+1,h:y1-y0+1};
}
export function createInventoryHeroPreview(doc){
 let cache=new WeakMap(),last=null,start=0;
 const portraits=new Map();
 function reset(){last=null;start=0;}
 function draw({canvas,image,cfg,classId,nativeRenderer,portraitUrl,now=0,reduced=false,dpr=1}){
  if(!canvas)return;
  const rect=canvas.getBoundingClientRect(),w=Math.round(rect.width*Math.min(2,Math.max(1,dpr))),h=Math.round(rect.height*Math.min(2,Math.max(1,dpr)));
  if(w<8||h<8)return;
  const ready=sourceReady(image)&&idleFrames(cfg).length>0;
  if(!last||last.classId!==classId||last.image!==image||last.cfg!==cfg||last.ready!==ready)start=now;
  const frame=ready?idleFrameAt(cfg,now-start,reduced):null;
  const native=frame?nativeRenderer?.resolve(cfg,frame.index):null;
  let portrait=null;
  if(!ready&&portraitUrl){portrait=portraits.get(portraitUrl);if(!portrait){portrait=doc.createElement('img');portrait.src=portraitUrl;portraits.set(portraitUrl,portrait);}}
  const portraitReady=sourceReady(portrait);
  if(last&&last.classId===classId&&last.image===image&&last.cfg===cfg&&last.ready===ready&&last.frame===frame?.index&&last.w===w&&last.h===h&&last.portraitReady===portraitReady&&last.native===native)return;
  if(canvas.width!==w)canvas.width=w;if(canvas.height!==h)canvas.height=h;
  const c=canvas.getContext('2d');if(!c)return;
  c.clearRect(0,0,w,h);
  const glow=c.createRadialGradient(w*.5,h*.73,2,w*.5,h*.73,Math.max(3,w*.60));
  glow.addColorStop(0,'rgba(225,206,172,.12)');glow.addColorStop(1,'rgba(225,206,172,0)');c.fillStyle=glow;c.fillRect(0,0,w,h);
  c.fillStyle='rgba(0,0,0,.35)';c.beginPath();c.ellipse(w*.5,h*.94,w*.32,Math.max(2,h*.021),0,0,Math.PI*2);c.fill();
  if(frame){
   let byConfig=cache.get(image);if(!byConfig){byConfig=new WeakMap();cache.set(image,byConfig);}
   let bounds=byConfig.get(cfg);
   if(!bounds){try{bounds=scanBounds(image,cfg,doc);}catch{}bounds ||= {x:0,y:0,w:cfg.fw,h:cfg.fh};byConfig.set(cfg,bounds);}
   let fit=fitIdle(bounds,w,h,cfg.pivotY??cfg.fh);
   if(native){
    // Retain compact framing when possible; fit the trim union if the new
    // shoulders/boots would otherwise clip. The floor remains at 94%.
    const b=native.bounds;
    if(fit.x+b.x*fit.scale<0||fit.x+(b.x+b.w)*fit.scale>w||fit.y+b.y*fit.scale<0||fit.y+(b.y+b.h)*fit.scale>h)
     fit=fitIdle(b,w,h,cfg.pivotY??cfg.fh);
    nativeRenderer.drawResolved(c,native,cfg,Math.round(fit.x),Math.round(fit.y),Math.round(cfg.fw*fit.scale),Math.round(cfg.fh*fit.scale));
   }else{
    c.imageSmoothingEnabled=false;
    c.drawImage(image,frame.sx,frame.sy,frame.sw,frame.sh,Math.round(fit.x),Math.round(fit.y),Math.round(cfg.fw*fit.scale),Math.round(cfg.fh*fit.scale));
   }
   if(native)canvas.dataset.previewResolution='native';else delete canvas.dataset.previewResolution;
   canvas.dataset.previewSource='idle';canvas.dataset.previewFrame=String(frame.index);
  }else if(portraitReady){
   delete canvas.dataset.previewResolution;
   const scale=Math.min(w*.9/portrait.naturalWidth,h*.86/portrait.naturalHeight);
   const dw=portrait.naturalWidth*scale,dh=portrait.naturalHeight*scale;
   c.imageSmoothingEnabled=true;c.drawImage(portrait,(w-dw)/2,(h-dh)/2,dw,dh);canvas.dataset.previewSource='portrait';delete canvas.dataset.previewFrame;
  }else{delete canvas.dataset.previewResolution;canvas.dataset.previewSource='loading';delete canvas.dataset.previewFrame;}
  canvas.dataset.previewClass=classId;
  last={classId,image,cfg,ready,frame:frame?.index,w,h,portraitReady,native};
 }
 return {draw,reset};
}
