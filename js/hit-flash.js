/* A brief red tint on the actor that actually lost HP. */
(function(root){
 'use strict';
 function create(clock){
  const pulses=new WeakMap(),duration=115,cooldown=340;
  function start(owner,actor,damage){
   if(!owner||!actor||!Number.isFinite(damage)||damage<=0)return false;
   const now=clock(),last=pulses.get(actor);
   if(last?.owner===owner&&now-last.at<cooldown)return false;
   pulses.set(actor,{owner,at:now});return true;
  }
  function opacity(owner,actor,reduced=false){
   const last=actor&&pulses.get(actor);
   if(!last||last.owner!==owner)return 0;
   const age=clock()-last.at;
   if(age<0||age>=duration)return 0;
   return (reduced?.19:.44)*Math.min(1,(duration-age)/82);
  }
  return Object.freeze({start,opacity});
 }
 const api=Object.freeze({create});
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.NoctarisHitFlash=api;
})(globalThis);
