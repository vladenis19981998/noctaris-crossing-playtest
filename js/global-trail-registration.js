/* Contact registration counterpart to PixelArt.draw, kept testable independent of combat. */
(function(root){
 'use strict';
 function clipFor(pack,state,elite){
  const suffix=elite?({ability_1:'heavy_attack',block:'attack'}[state]||state):state;
  const name=Object.hasOwn(pack?.clips??{},suffix)?suffix:({attack1:'attack'}[suffix]||suffix);
  return {name,spec:pack?.clips?.[name]};
 }
 function celIndex(frame,count,runtimeHit,clip){
  const lim=clip.frames.length-1,last=Math.max(1,count-1),f=Math.min(last,Math.max(frame||0,0)); 
  if(Number.isInteger(runtimeHit)&&runtimeHit>0&&runtimeHit<last&&
      Number.isInteger(clip.hit)&&clip.hit>0&&clip.hit<lim){
   if(f<=runtimeHit)return Math.round(f*clip.hit/runtimeHit);
   return Math.round(clip.hit+(f-runtimeHit)*(lim-clip.hit)/(last-runtimeHit));
  }
  return Math.round(f*lim/last);
 }
 function pixelCel(pack,state,frame,count,runtimeHit,height,elite=false){
  const {name,spec}=clipFor(pack,state,elite);
  if(!spec?.frames?.length||!(pack.height>0)||!(height>0)||!Number.isFinite(count)||count<=0)return null;
  const index=elite&&state==='block'?[1,2,2,1][Math.min(3,Math.max(0,frame))]:celIndex(frame,count,runtimeHit,spec);
  const cel=spec.frames[index];if(!cel)return null;
  return {kind:pack.id??null,clip:name,frame:index,cel,scale:height/pack.height,flip:false,absoluteRound:true};
 }
 function nativeCel(cfg,state,frame,scale,flip=false,corePoseOffset=null){
  if(!cfg||!Number.isInteger(frame)||frame<0||!(scale>0))return null;
  const f=cfg.casRects?.[frame];
  const cel=f??{w:cfg.fw,h:cfg.fh,pivotX:cfg.pivotX,pivotY:cfg.pivotY};
  if(![cel.w,cel.h,cel.pivotX,cel.pivotY].every(Number.isFinite))return null;
  return {clip:state,frame,cel,scale,flip,corePoseOffset};
 }
 returnAPI();
 function returnAPI(){
  const api=Object.freeze({pixelCel,nativeCel,celIndex,clipFor});
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.NoctarisTrailRegistration=api;
 }
})(globalThis);
