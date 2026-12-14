/* Visual-only Mage V13 overlay. Original SPRITE_CFG, hand sockets and fight clocks stay authoritative. */
(function(root){
 'use strict';
 const param=new URLSearchParams(location.search);
 const mode=true;
 const base=new URL('../assets/heroes/archmage-v13-pixel/',document.currentScript.src);
 const required=Object.freeze({idle:8,walk:8,attack:8,hit:8,death:6,cast:8,fireball:8,frost_ring:8,sky_lightning:8,arcane_shield:8,loot:8,stun:8,potion:6});
 const status={mode,ready:false};
 let pack=null,loading=null;
 async function img(url){
  const model=new Image();model.decoding='async';model.src=url.href;await model.decode();return model;
 }
 function preload(){
  if(!mode)return Promise.resolve(false);
  if(loading)return loading;
  return loading=(async()=>{
   try{
    const manifest=await fetch(new URL('manifest.json?v=1',base)).then(r=>{
     if(!r.ok)throw Error('Mage pixel manifest HTTP '+r.status);return r.json();
    });
    if(manifest.facing!=='right'||manifest.format!=='noctaris-archmage-pixel-1'||manifest.frameCount!==100||
       !(manifest.nominalHeight>0)||!(manifest.idleReferenceHeight>0&&manifest.idleReferenceHeight<700))
     throw Error('Unexpected Mage pixel manifest');
    const wanted=Object.entries(required),slots=[];
    let next=0;
    async function loadClip(state,count){
     const spec=manifest.clips?.[state];
     if(spec?.frames?.length!==count||!/^[-a-z_]+\.webp$/.test(spec.image))throw Error('Missing Mage pixel '+state);
     const atlas=await img(new URL(spec.image+'?v=1',base));
     if(atlas.naturalWidth>3072||atlas.naturalHeight>3072)throw Error('Oversized Mage pixel '+state);
     for(const f of spec.frames){
      if(![f.x,f.y,f.w,f.h,f.pivotX,f.pivotY].every(Number.isFinite)||
           f.x<0||f.y<0||f.w<=0||f.h<=0||f.x+f.w>atlas.naturalWidth||f.y+f.h>atlas.naturalHeight||
           f.pivotX< -48||f.pivotX>f.w+48||f.pivotY<0||f.pivotY>f.h+24)
        throw Error('Invalid Mage pixel cel '+state);
     }
     return [state,{atlas,poses:spec.frames}];
    }
    // Don't decode thirteen overlays at once alongside the classic Mage sheets.
    const worker=async()=>{while(next<wanted.length){
     const pair=wanted[next++];slots.push(await loadClip(...pair));
    }};
    await Promise.all([worker(),worker(),worker()]);
    pack={clips:Object.fromEntries(slots),nominalHeight:manifest.nominalHeight,idleReferenceHeight:manifest.idleReferenceHeight};
    status.ready=true;
    document.documentElement.dataset.mageBodyArt='pixel';
    document.documentElement.dataset.mageBodyFrames='100';
    return true;
   }catch(e){status.error=String(e);return false;}
  })();
 }
 // Call at an already-translated hero origin; caller retains flip and blends.
 function draw(ctx,state,frame,worldArtScale,sourceCfg,contour){
  if(!status.ready||!sourceCfg?.magePixelClip||!state)return false;
  const a=pack.clips[state],p=a?.poses[frame];if(!p)return false;
  if(contour==='only')return true;
  const basis=sourceCfg.scale;
  if(!Number.isFinite(worldArtScale)||!(basis>0))return false;
  const zoom=worldArtScale/basis;
  const pxFactor=(pack.idleReferenceHeight*.329525/pack.nominalHeight)*zoom;
  if(!Number.isFinite(pxFactor)||!(pxFactor>0))return false;
  ctx.save();ctx.imageSmoothingEnabled=false;
  ctx.drawImage(a.atlas,p.x,p.y,p.w,p.h,Math.round(-p.pivotX*pxFactor),Math.round(-p.pivotY*pxFactor),Math.max(1,Math.round(p.w*pxFactor)),Math.max(1,Math.round(p.h*pxFactor)));
  ctx.restore();
  if(ctx.canvas instanceof HTMLCanvasElement)ctx.canvas.dataset.pixelHero='mage';
  return true;
 }
 const inventoryCache=new WeakMap();
 const inventoryRenderer=Object.freeze({
  resolve(cfg,frame){
   if(!status.ready||cfg?.magePixelClip!=='idle')return null;
   const a=pack.clips.idle,p=a.poses[frame];if(!p)return null;
   let cells=inventoryCache.get(cfg);if(!cells){cells=new Map();inventoryCache.set(cfg,cells);}
   if(cells.has(frame))return cells.get(frame);
   const k=pack.idleReferenceHeight/pack.nominalHeight;
   const r={a,p,bounds:{x:cfg.pivotX-p.pivotX*k,y:cfg.pivotY-p.pivotY*k,w:p.w*k,h:p.h*k}};
   cells.set(frame,r);return r;
  },
  drawResolved(c,r,cfg,x,y,w,h){
   const {p,bounds:b,a}=r,sx=w/cfg.fw,sy=h/cfg.fh;
   c.save();c.imageSmoothingEnabled=false;
   c.drawImage(a.atlas,p.x,p.y,p.w,p.h,Math.round(x+b.x*sx),Math.round(y+b.y*sy),Math.max(1,Math.round(b.w*sx)),Math.max(1,Math.round(b.h*sy)));
   c.restore();
  }
 });
 root.NoctarisMagePixel=Object.freeze({image:state=>pack?.clips?.[state]?.atlas,mode,preload,draw,status,inventoryRenderer});
})(window);
