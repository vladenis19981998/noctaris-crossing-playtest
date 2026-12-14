/* Native-scale outline for combat actor cels, independent of effects and timing. */
(function(root){
  'use strict';
  const EDGE='rgba(15,12,17,.74)', PAD=1;
  const MAX_BYTES=8*1024*1024, MAX_ENTRIES=96;
  const sourceIds=new WeakMap(), cache=new Map();
  let nextId=0,totalBytes=0,stamp;
  function make(w,h){
    const c=document.createElement('canvas');
    c.width=w;c.height=h;
    return c;
  }
  function remember(key,mask){
    const bytes=mask.width*mask.height*4;
    while(cache.size>=MAX_ENTRIES||totalBytes+bytes>MAX_BYTES){
      const oldest=cache.keys().next().value;
      if(oldest===undefined)break;
      totalBytes-=cache.get(oldest).bytes;
      cache.delete(oldest);
    }
    cache.set(key,{mask,bytes});
    totalBytes+=bytes;
    return mask;
  }
  function makeMask(image,sx,sy,sw,sh,w,h,smooth){
    stamp ||= make(w,h);
    if(stamp.width!==w)stamp.width=w;
    if(stamp.height!==h)stamp.height=h;
    const s=stamp.getContext('2d');
    s.clearRect(0,0,w,h);
    s.imageSmoothingEnabled=smooth;
    if(smooth)s.imageSmoothingQuality='high';
    s.drawImage(image,sx,sy,sw,sh,0,0,w,h);
    // Keep an opaque silhouette, not the wide, low-alpha fringes found in
    // antialiasing and glow. Multiplying alpha is native Canvas compositing.
    s.globalCompositeOperation='destination-in';
    for(let i=0;i<3;i++)s.drawImage(image,sx,sy,sw,sh,0,0,w,h);
    s.globalCompositeOperation='source-over';

    const mask=make(w+PAD*2,h+PAD*2),m=mask.getContext('2d');
    // 4-neighbor, one CSS px. No soft shadow, scene sampling or readback.
    m.drawImage(stamp,0,PAD);
    m.drawImage(stamp,2*PAD,PAD);
    m.drawImage(stamp,PAD,0);
    m.drawImage(stamp,PAD,2*PAD);
    m.globalCompositeOperation='destination-out';
    // Subtract the original, including its partially transparent edge.
    m.imageSmoothingEnabled=smooth;
    if(smooth)m.imageSmoothingQuality='high';
    m.drawImage(image,sx,sy,sw,sh,PAD,PAD,w,h);
    m.globalCompositeOperation='source-in';
    m.fillStyle=EDGE;
    m.fillRect(0,0,mask.width,mask.height);
    return mask;
  }
  function draw(c,image,sx,sy,sw,sh,dx,dy,dw,dh){
    if(!image||!Number.isFinite(dw)||!Number.isFinite(dh)||dw<1||dh<1)return;
    const w=Math.round(dw),h=Math.round(dh),smooth=!!c.imageSmoothingEnabled;
    // Keep unanticipated large renders from occupying the actor-sized cache.
    if((w+PAD*2)*(h+PAD*2)*4>MAX_BYTES/4)return;
    let id=sourceIds.get(image);
    if(!id){id=++nextId;sourceIds.set(image,id);}
    const key=[id,sx,sy,sw,sh,w,h,smooth?1:0].join(':');
    let mask;
    const hit=cache.get(key);
    if(hit){
      cache.delete(key);
      cache.set(key,hit);
      mask=hit.mask;
    }else{
      mask=remember(key,makeMask(image,sx,sy,sw,sh,w,h,smooth));
    }
    c.drawImage(mask,dx-PAD,dy-PAD,dw+2*PAD,dh+2*PAD);
  }
  root.NoctarisCombatContour=Object.freeze({draw});
})(window);
