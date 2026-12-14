/* Presentation only: predictable after reload, independent of the combat RNG. */
(function(root){
'use strict';
function hash(text){
 let h=2166136261;
 for(const c of String(text)){h^=c.codePointAt(0);h=Math.imul(h,16777619);}
 return h>>>0;
}
function shuffled(keys,seed){
 const out=keys.slice();let x=seed||1;
 for(let i=out.length-1;i>0;i--){
  x^=x<<13;x^=x>>>17;x^=x<<5;
  const j=(x>>>0)%(i+1);[out[i],out[j]]=[out[j],out[i]];
 }
 return out;
}
function pick(seed,section,ordinal,choices){
 const n=choices.length;
 if(!n)return null;
 if(n===1)return choices[0];
 const number=Math.max(0,Math.floor(ordinal)||0);
 // Like Greenwood, consume the bag before refilling, and do not duplicate
 // the last choice across a bag boundary. Deterministic replay reads only
 // the campaign cursor, so a save does not need visual state or a new field.
 let last=null,list=[];
 for(let cycle=0;cycle<=Math.floor(number/n);cycle++){
  list=shuffled(choices,hash(seed+'|'+section+'|'+cycle));
  if(list[0]===last){const alt=list.findIndex(k=>k!==last);[list[0],list[alt]]=[list[alt],list[0]];}
  last=list[n-1];
 }
 return list[number%n];
}
function ordinal(node,run){
 return node.waves.slice(0,run.waveIndex).reduce((n,w)=>n+w.enemies.length,numeric(run.enemyIndex));
}
function numeric(n){return Number.isFinite(n)?Math.max(0,n):0;}
function sample(durations,time,first=0,end=durations.length){
 let frame=first,at=Math.max(0,Number(time)||0);
 while(frame<end-1&&at>=durations[frame])at-=durations[frame++];
 return {frame,time:Math.min(at,durations[frame]||0)};
}
function pose(durations,progress,first=0,end=durations.length){
 const total=durations.slice(first,end).reduce((n,d)=>n+d,0);
 return sample(durations,total*Math.max(0,Math.min(1,Number(progress)||0)),first,end);
}
function locomotion(durations,clock,dx,speed,retreat){
 const cycle=durations.reduce((n,d)=>n+d,0);
 const moved=Math.abs(dx)/Math.max(.0001,speed), sign=retreat?-1:1;
 const next=((clock+sign*moved)%cycle+cycle)%cycle;
 return {...sample(durations,next),clock:next};
}
const api=Object.freeze({pick,ordinal,pose,locomotion});
if(typeof module==='object'&&module.exports)module.exports=api;
else root.NoctarisSwampPresentation=api;
})(globalThis);
