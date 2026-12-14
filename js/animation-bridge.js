/* NOCTARIS visual-only bridge. The legacy battle system remains authoritative.
 * Observes existing visual animation keys; never mutates combat or sprite objects.
 * A future sprite renderer can use getFrame() after manifests are approved.
 */
(function(root){
  'use strict';
  const Controller=root.NoctarisAnimationController;
  if(!Controller) return;
  const actors=new Map();
  const noop=()=>{};
  function register(slot, manifest, onEvent){
    if(!manifest || !manifest.clips || !manifest.clips.idle) throw new Error('Animation manifest requires idle');
    const controller=new Controller(manifest,{onEvent:onEvent||noop});
    actors.set(slot,{controller,manifest,lastLegacyKey:null});
    return controller;
  }
  function observe(slot, legacyVisual, dtSeconds){
    const actor=actors.get(slot);
    if(!actor) return null;
    const c=actor.controller;
    if(legacyVisual){
      const key=legacyVisual.anim && legacyVisual.anim.key;
      if(key && key!==actor.lastLegacyKey){
        actor.lastLegacyKey=key;
        const raw=String(key);
        const suffix=raw.match(/(?:^|_)(ability_[123]|stun_recover|backwalk|walk|run|idle|attack|hit|hurt|block|dodge|stun|death|dead)$/);
        const state=suffix ? (suffix[1]==='hurt'?'hit':suffix[1]) : null;
        // Observe only recognized states; never infer gameplay from an unknown key.
        if(actor.manifest.clips[state]) c.request(state,{force:true});
      }
    }
    c.update(dtSeconds);
    return c.getFrame();
  }
  root.NoctarisAnimationBridge=Object.freeze({
    register,observe,
    getFrame(slot){const a=actors.get(slot);return a?a.controller.getFrame():null;},
    unregister(slot){return actors.delete(slot);},
    clear(){actors.clear();}
  });
})(typeof globalThis!=='undefined'?globalThis:window);
