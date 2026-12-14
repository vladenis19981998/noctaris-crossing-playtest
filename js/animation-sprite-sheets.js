/* NOCTARIS optional PNG sprite-sheet loader. Visual-only.
 * A source is an explicit approved PNG path; absent/failed sources fall back.
 * Sheet layout: horizontal frames, each frameWidth x frameHeight.
 */
(function(root,factory){
 const api=factory(root);
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.NoctarisSpriteSheets=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(root){
 'use strict';
 const cache=new Map();
 function spec(frame){
  const s=frame&&frame.source;
  if(!s||typeof s!=='string'||!/^assets\/[a-zA-Z0-9_./-]+\.png$/.test(s)||s.includes('..'))return null;
  const width=frame.frameWidth,height=frame.frameHeight;
  if(!Number.isInteger(width)||width<1||!Number.isInteger(height)||height<1)return null;
  if(!Number.isInteger(frame.frames)||frame.frames<1)return null;
  return {source:s,width,height,frames:frame.frames};
 }
 function get(source){
  if(!cache.has(source)){
   const record={status:'loading',image:null};
   cache.set(source,record);
   if(typeof root.Image!=='function'){record.status='failed';return record;}
   const image=new root.Image();
   image.onload=function(){record.status=image.naturalWidth>0&&image.naturalHeight>0?'ready':'failed';};
   image.onerror=function(){record.status='failed';};
   record.image=image;
   image.src=source;
  }
  return cache.get(source);
 }
 function draw(ctx,frame,x,y,scale=1){
  const s=spec(frame);
  if(!s)return false;
  const entry=get(s.source);
  if(entry.status!=='ready')return false;
  const image=entry.image;
  if(image.naturalWidth<s.width*s.frames||image.naturalHeight<s.height)return false;
  if(!Number.isInteger(frame.frame)||frame.frame<0||frame.frame>=s.frames)return false;
  if(!Number.isFinite(scale)||scale<=0)return false;
  const anchor=frame.anchor||{x:s.width/2,y:s.height};
  if(!Number.isFinite(anchor.x)||!Number.isFinite(anchor.y))return false;
  ctx.save();
  ctx.translate(Math.round(x),Math.round(y));
  ctx.scale(frame.facing===-1?-scale:scale,scale);
  ctx.imageSmoothingEnabled=false;
  ctx.drawImage(image,frame.frame*s.width,0,s.width,s.height,
    -Math.round(anchor.x),-Math.round(anchor.y),s.width,s.height);
  ctx.restore();
  return true;
 }
 return Object.freeze({draw,status(source){return cache.get(source)?.status||'unrequested';},clear(){cache.clear();}});
});
