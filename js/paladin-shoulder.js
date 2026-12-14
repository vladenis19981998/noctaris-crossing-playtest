/* Approved shoulder-stance artwork; the combat clocks still own all impacts. */
(function(root){
 'use strict';
 const core='shoulder-core-v2',combat='shoulder-combat-v2',jump='judgment-jump-v2';
 const idle=[0,1,2,1], attack=[0,1,2,3,4,5,6,7], interrupt=[8,9,10,11,5,6,7];
 const data=(file,sequence,durations,loop=false,hit=2,contact=null)=>Object.freeze({
  file,cols:file===core?6:file===combat?5:4,sequence:Object.freeze(sequence),
  durations:Object.freeze(durations),loop,hit,contact
 });
 const clips=Object.freeze({
  idle:data(core,idle,[630,450,630,590],true),
  walk:data(core,[3,4,5,6],[150,130,150,130],true),
  hurt:data(core,[7,8,9,10,11,12],[35,45,65,90,75,85]),
  stun:data(core,[14,15,16,17],[170,165,170,165],true),
  dead:data(core,[19,20,21,22,23,24,25],[45,65,92,107,114,112,85]),
  use_potion:data(core,[0,26,27,28,0],[60,270,120,160,60]),
  loot:data(core,[0,29,30,31,0],[60,140,200,140,90]),
  victory:data(core,[0,32,33,34,0],[60,110,200,153,97]),
  attack1:data(combat,attack,[70,95,100,75,65,38,38,39],false,3,[281,211]),
  attack2:data(combat,attack,[75,100,120,82,66,34,39,39],false,3,[281,211]),
  skill_swing:data(combat,attack,[58,72,90,70,48,30,30,32],false,3,[281,211]),
  skill_interrupt:data(combat,interrupt,[61,69,65,50,29,28,28],false,2,[314,153]),
  skill_guard:data(combat,[8,9,12,9,7],[85,100,805,75,85]),
  skill_heal:data(combat,[8,9,13,9,7],[120,150,130,80,85]),
  skill_resolve:data(combat,[7,14,14,7,7],[105,130,135,80,70]),
 });
 function classIdleCell(ms,reduced=false){
  if(reduced)return idle[0];
  const d=clips.idle.durations;
  let t=Math.max(0,ms)%d.reduce((a,b)=>a+b,0),i=0;
  while(i<d.length-1&&t>=d[i])t-=d[i++];
  return idle[i];
 }
 // The new grip enters during the first existing wind-up cel and replaces
 // only the last recovery cels. The airborne cels, trail and hit are unchanged.
 function jumpBridge(frame,time){
  if(frame===0)return time<18?7:time<36?6:5;
  if(frame>=10&&frame<=12)return frame-5;
  return null;
 }
 function drawCell(c,img,i,cols,x,y,w,h){
  c.drawImage(img,(i%cols)*384,Math.floor(i/cols)*304,384,304,x,y,w,h);
 }
 const api=Object.freeze({core,combat,jump,clips,classIdleCell,jumpBridge,drawCell});
 root.NoctarisPaladinShoulder=api;
 if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof globalThis==='undefined'?window:globalThis);
