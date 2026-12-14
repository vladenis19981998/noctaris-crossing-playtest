/* The story pilot is attached only to newly started first-clear V3 runs. */
(function(root){
 const repairTimes=Object.freeze([6500,9500,12000]);
 const objectives=Object.freeze({causeway:'repair',fen:'lantern'});
 const kind=(run,id)=>run?.rosterVersion===3&&run.id===id&&Object.hasOwn(objectives,run.nodeId)?objectives[run.nodeId]:null;
 function repairMs(run,value){
  return Number.isFinite(value)?Math.min(repairTimes[run.waveIndex]||0,Math.max(0,Math.floor(value))):0;
 }
 function permitsAdvance(run,next,objective,stamp){
  if(!objective||next.waveIndex===run.waveIndex)return true;
  return next.waveIndex===run.waveIndex+1&&stamp?.kind===objective&&stamp.wave===run.waveIndex;
 }
 const api=Object.freeze({repairTimes,kind,repairMs,permitsAdvance});
 root.NoctarisSwampObjectives=api;
 if(typeof module==='object'&&module.exports)module.exports=api;
})(globalThis);
