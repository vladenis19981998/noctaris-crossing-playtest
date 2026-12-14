/* Drawn pixel event props; event IDs, choices and saves still belong to the game. */
(function(root){
 'use strict';
 const heights=Object.freeze({
  bag:63,camp:126,herbs:57,cache:66,traveler:116,well:128,merchant:153,ambush:157,
  witch:148,altar:112,chest:92,grave:112,obelisk:171,sanctuary:146,god:180,finish_gate:185,extra_shrine:132,
  'swamp-skiff':101,'swamp-kettle':85,'swamp-ferry':124,'swamp-stone':102,'swamp-reeds':59
 });
 const known=id=>Object.hasOwn(heights,id);
 const params=new URLSearchParams(location.search);
 const groveCamp=params.has('greenwoodTrial')&&params.get('greenwoodNode')==='4'&&
  !['greenwoodGrind','swampChapter','ridgeChapter','greenwoodCasemates'].some(key=>params.has(key));
 const file=id=>known(id)?(id==='camp'&&groveCamp?'assets/pixel/events/grove-camp-grounded-v1.webp':'assets/pixel/events/'+id+'.webp?v=1'):null;
 const cache=new Map();
 function sprite(id){
  if(!known(id))return null;
  if(!cache.has(id)){
   const img=new Image();img.decoding='async';
   if(id==='camp'&&groveCamp)img.onerror=()=>{img.onerror=null;img.src='assets/pixel/events/camp.webp?v=1';};
   img.src=file(id);
   cache.set(id,{img,pixel:true,height:heights[id]});
  }
  return cache.get(id);
 }
 const api=Object.freeze({heights,known,file,sprite});
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.NoctarisPixelEvents=api;
})(globalThis);
