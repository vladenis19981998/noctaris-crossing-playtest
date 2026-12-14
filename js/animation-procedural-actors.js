/* Procedural animation manifests for sandbox testing only.
 * No PNG references and no combat effects. Not production art.
 */
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.NoctarisProceduralActors=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 function build(id,kind){
  const clips={
   idle:{frames:6,fps:5,loop:true},
   run:{frames:4,fps:12,loop:true},
   attack:{frames:6,fps:9,events:[{frame:3,type:'hit_window',id:'procedural_basic'}]},
   hit:{frames:3,fps:10},block:{frames:3,fps:8,loop:true},
   dodge:{frames:5,fps:12},stun:{frames:3,fps:5,loop:true},
   stun_recover:{frames:3,fps:8},
   death:{frames:6,fps:8},dead:{frames:1,fps:1,hold:true},
   ability_1:{frames:6,fps:9,events:[{frame:3,type:'cast',id:'procedural_ability_1'}]}
  };
  if(kind==='hero'){
   clips.ability_2={frames:7,fps:10,events:[{frame:4,type:'cast',id:'procedural_ability_2'}]};
   clips.ability_3={frames:8,fps:10,events:[{frame:4,type:'cast',id:'procedural_ability_3'}]};
  }
  return {id,kind,procedural:true,clips};
 }
 return Object.freeze({hero:build('procedural_warrior','hero'),enemy:build('procedural_enemy','enemy')});
});
