/* NOCTARIS animation manifest registry — asset-independent.
 * Registration is metadata-only. No combat state, canvas, or asset map changes.
 */
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.NoctarisAnimationManifests=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const REQUIRED=['idle','run','attack','hit','block','dodge','stun','stun_recover','death','dead'];
 const HERO_ABILITIES=['ability_1','ability_2','ability_3'];
 const ENEMY_ABILITIES=['ability_1'];
 const registry=new Map();
 function validate(manifest,kind,strict){
  const errors=[];
  if(!manifest||typeof manifest!=='object')return {ok:false,errors:['manifest required']};
  if(typeof manifest.id!=='string'||!manifest.id.trim())errors.push('nonempty id required');
  if(!manifest.clips||typeof manifest.clips!=='object')errors.push('clips required');
  const clips=manifest.clips||{};
  if(!clips.idle)errors.push('idle required by controller');
  if(strict){
   for(const state of REQUIRED.concat(kind==='hero'?HERO_ABILITIES:ENEMY_ABILITIES)){
    if(!clips[state])errors.push('missing '+state);
   }
  }
  for(const [name,clip] of Object.entries(clips)){
   if(!clip||!Number.isInteger(clip.frames)||clip.frames<1)errors.push(name+': invalid frames');
   if(!clip||!Number.isFinite(clip.fps)||clip.fps<=0)errors.push(name+': invalid fps');
   if(clip&&clip.source!==undefined&&(typeof clip.source!=='string'||!clip.source.trim()))errors.push(name+': invalid source');
   if(clip&&clip.events!==undefined){
    if(!Array.isArray(clip.events))errors.push(name+': events must be array');
    else for(const event of clip.events){
     if(!event||!Number.isInteger(event.frame)||event.frame<0||event.frame>=clip.frames||typeof event.type!=='string')errors.push(name+': invalid event');
    }
   }
  }
  if(kind!=='hero'&&kind!=='enemy')errors.push('kind must be hero or enemy');
  return {ok:errors.length===0,errors};
 }
 function register(kind,manifest,{strict=false}={}){
  const result=validate(manifest,kind,strict);
  if(!result.ok)throw new Error('[Noctaris Manifests] '+result.errors.join('; '));
  if(registry.has(manifest.id))throw new Error('[Noctaris Manifests] duplicate '+manifest.id);
  const snapshot={...manifest,kind,clips:{}};
  for(const [name,clip] of Object.entries(manifest.clips)){
   snapshot.clips[name]=Object.freeze({...clip,events:Object.freeze((clip.events||[]).map(e=>Object.freeze({...e})))});
  }
  Object.freeze(snapshot.clips);Object.freeze(snapshot);
  registry.set(snapshot.id,snapshot);
  return snapshot;
 }
 return Object.freeze({
  register,validate,
  get(id){return registry.get(id)||null;},
  list(){return Array.from(registry.keys());},
  clear(){registry.clear();},
  REQUIRED:Object.freeze(REQUIRED.slice())
 });
});
