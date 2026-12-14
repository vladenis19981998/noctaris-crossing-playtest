/* Route registry. Each optional dungeon has a separate run and reward ledger. */
(function(root,make){
 const api=make(root);
 root.NoctarisSwampDungeons=api;
 if(typeof module==='object'&&module.exports)module.exports=api;
})(globalThis,function(root){
 'use strict';
 const specs=Object.freeze({
  'sunken-mill':Object.freeze({key:'mill',art:'mill-art-ready.json',button:'Войти в мельницу',speaker:'Милена',reward:'Награда семьи мельника'}),
  'black-alder-manor':Object.freeze({key:'manor',art:'manor-art-ready.json',button:'Войти в усадьбу',speaker:'Милена',reward:'Награда за усадьбу'})
 });
 const get=id=>id==='sunken-mill'?root.NoctarisSwampMill:id==='black-alder-manor'?root.NoctarisSwampManor:null;
 const byKind=kind=>!!(Object.hasOwn(root.NoctarisSwampMill?.arts||{},kind)||Object.hasOwn(root.NoctarisSwampManor?.arts||{},kind));
 function oldMillStatus(swamp,manorReady){
  const mill=get('sunken-mill');
  if(!manorReady)return {map:true,journal:true,canLaunch:true};
  const ledger=mill?.readLedger(swamp?.mill);
  const resumed=swamp?.outing===mill?.ID&&!!mill?.readRun(swamp?.run);
  return {map:resumed||ledger?.quest==='accepted'||ledger?.quest==='ready',
   journal:resumed||!!ledger?.quest,canLaunch:resumed||ledger?.quest==='accepted'};
 }
 function validArt(def,art){
  const hash=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
  return art?.version===1&&Object.values(def.arts).every(x=>hash(art.spriteManifestSha256?.[x.dir]))&&
    def.arenas.every(x=>hash(art.arenaSha256?.[x]));
 }
 return Object.freeze({get,specs,byKind,oldMillStatus,validArt});
});
