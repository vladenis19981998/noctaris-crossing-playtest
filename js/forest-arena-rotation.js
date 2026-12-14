/* Approved pixel forest art, no saved state or combat rules. */
(function(root){
'use strict';
const ids=Object.freeze(['grove','sawmill','crossing']);
const chapterNodes=Object.freeze([1,2,3,4,5,6,7]);
const arenaSets=new Map(chapterNodes.map(node=>[
 node,Object.freeze(['a','b','c'].map(variant=>node+'-'+variant))
]));
const arenaSet=(node,grind=false)=>!grind&&arenaSets.has(node)?arenaSets.get(node):ids;
const marshArenas=Object.freeze({
 causeway:'village-dike',fen:'lantern-causeway',settlement:'witch-islet',altar:'flooded-chapel',heart:'black-sinkhole'
});
const marshRoll=id=>id.startsWith('marsh-');
const marshGround=Object.freeze({
 "marsh-village-dike": 0.73,
 "marsh-lantern-causeway": 0.735,
 "marsh-witch-islet": 0.72,
 "marsh-flooded-chapel": 0.77,
 "marsh-black-sinkhole": 0.72,
 "marsh-village-dike-b": 0.73,
 "marsh-village-dike-c": 0.73,
 "marsh-lantern-causeway-b": 0.686,
 "marsh-lantern-causeway-c": 0.74,
 "marsh-witch-islet-b": 0.76,
 "marsh-witch-islet-c": 0.76,
 "marsh-flooded-chapel-b": 0.77,
 "marsh-flooded-chapel-c": 0.77,
 "marsh-black-sinkhole-b": 0.72,
 "marsh-black-sinkhole-c": 0.72
});
const marshChoices=base=>['marsh-'+base,'marsh-'+base+'-b','marsh-'+base+'-c'];
function marshBaseFor(run,node,outing){
 const section=node.section||node.id;
 return !outing&&!run.dungeon&&Object.hasOwn(marshArenas,section)?marshArenas[section]:null;
}
function marshCursor(node,run){
 const waveIndex=Math.max(0,Math.min(run.waveIndex,node.waves.length-1));
 const enemyIndex=Math.max(0,Math.min(run.enemyIndex,(node.waves[waveIndex]?.enemies.length??1)-1));
 return {waveIndex,enemyIndex};
}
const artPath=id=>marshRoll(id)?'assets/backgrounds/swamp/story-v2/'+id.slice(6)+'.webp':ids.includes(id)
 ?'assets/pixel/backgrounds/forest-release/'+id+'.webp?v=plain-woods-1'
 :'assets/pixel/backgrounds/greenwood-arenas/'+id+'.webp';
const swampSections=new Set(['causeway','fen','settlement']);
function crop(iw,ih,W,H,ground,y=.768){
 if(![iw,ih,W,H,ground].every(Number.isFinite)||Math.min(iw,ih,W,H,ground)<=0||ground>=H)return null;
 const road=ih*y;
 const scale=Math.max(W/iw,H/ih,ground/road,(H-ground)/(ih-road));
 const sw=W/scale,sh=H/scale;
 return {sx:Math.max(0,(iw-sw)/2),sy:Math.max(0,Math.min(ih-sh,road-ground/scale)),sw,sh};
}
function swampChoice(api,run,node,outing){
 const section=node.section||node.id;
 const wave=node.waves[run.waveIndex];
 const base=marshBaseFor(run,node,outing);
 if(base)return api.pick(run.seed+'/'+run.id+'/story',section,api.ordinal(node,marshCursor(node,run)),marshChoices(base));
 return swampSections.has(section)&&wave&&run.enemyIndex<wave.enemies.length
  ?api.pick(run.seed+'/'+run.id+'/'+(outing||'story'),section,api.ordinal(node,run),ids):null;
}
if(typeof module==='object'&&module.exports){module.exports={ids,chapterNodes,arenaSet,artPath,crop,swampChoice,marshGround};return;}
const params=new URLSearchParams(location.search);
const enabled=params.get('art')==='pixel';
const cache=new Map(),api=root.NoctarisSwampPresentation;
let index=-1,forest=null,seed='none',activeIds=ids,section='greenwood';
function load(id){
 if(!enabled||!id)return Promise.resolve(null);
 if(cache.has(id))return cache.get(id).promise;
 const image=new Image(),entry={value:null,promise:null};cache.set(id,entry);
 image.decoding='async';
 entry.promise=new Promise(resolve=>{
  let settled=false;
  const finish=value=>{
   if(settled)return;
   settled=true;clearTimeout(timer);entry.value=value;
   if(!value)cache.delete(id);
   resolve(value);
  };
  const timer=setTimeout(()=>finish(null),2500);
  image.src=new URL(artPath(id),document.baseURI).href;
  image.decode().then(()=>finish(image.naturalWidth&&image.naturalHeight?{id,image}:null),()=>finish(null));
 });
 return entry.promise;
}
function begin(runSeed,node,grind){
 seed=runSeed;index=-1;forest=null;activeIds=arenaSet(node,grind);
 section=activeIds===ids?'greenwood':'greenwood-'+node;
}
function advance(){
 if(!enabled)return;
 const id=api.pick(seed,section,++index,activeIds);
 forest=cache.get(id)?.value??null;
 // When a load fails, keep the old scene this time; do not flip art mid-battle.
 if(!forest)void load(id);
}
function warm(node,grind){return enabled?Promise.all(arenaSet(node,grind).map(load)):Promise.resolve([]);}
async function swamp(run,node,outing){
 if(!enabled)return null;
 const id=swampChoice(api,run,node,outing);
 const result=await load(id),base=marshBaseFor(run,node,outing);
 if(result||!base)return result;
 // If the selected file is temporarily unavailable, stay in the same new set.
 const alternatives=marshChoices(base).filter(other=>other!==id);
 return (await Promise.all(alternatives.map(load))).find(Boolean)??null;
}
function draw(c,v,W,H,ground){
 const d=c.canvas.dataset;
 if(!v){if(d.pixelForestArena)delete d.pixelForestArena;return false;}
 const b=v.image,r=crop(b.naturalWidth,b.naturalHeight,W,H,ground,
  marshGround[v.id]??.768);
 if(!r)return false;
 c.save();c.imageSmoothingEnabled=false;
 c.drawImage(b,r.sx,r.sy,r.sw,r.sh,0,0,W,H);c.restore();
 if(d.pixelForestArena!==v.id)d.pixelForestArena=v.id;
 return true;
}
root.NoctarisForestArenas=Object.freeze({enabled,begin,advance,warm,swamp,draw,active:()=>forest});
})(globalThis);
