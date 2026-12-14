/* NOCTARIS hero appearance progression: presentation-only, no combat mutations. */
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else {root.NoctarisAppearanceProgression=api;api.mount(root);}
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const NAMES=Object.freeze(['Начинающий','Закалённый','Рыцарь ордена','Легендарный','Мифический']);
 const ROGUE_NAMES=Object.freeze(['Начинающая','Закалённая','Мастер Чёрного ключа','Легендарная','Мифическая']);
 function tier(level){
  const n=Number(level);
  if(!Number.isFinite(n)||n<1)return 0;
  return Math.min(4,Math.floor(Math.floor(n)/10));
 }
 function resolve(classId,level){
  const index=tier(level);
  return Object.freeze({classId:String(classId||'warrior'),tier:index,
   title:(classId==='rogue'?ROGUE_NAMES:NAMES)[index],minLevel:index*10||1,
   assetVariant:'tier_'+index,visualOnly:true});
 }
 function withAppearance(manifest,level){
  if(!manifest||typeof manifest!=='object'||!manifest.clips)throw new TypeError('Animation manifest required');
  const info=resolve(manifest.classId||manifest.id,level);
  const clips={};
  for(const [state,clip] of Object.entries(manifest.clips)){
   const variant=clip.variants&&clip.variants[info.assetVariant];
   clips[state]=variant?{...clip,...variant}:{...clip};
  }
  return {...manifest,clips,appearance:info};
 }
 function mount(root){
  if(!root||!root.document||typeof root.addEventListener!=='function')return false;
  const doc=root.document;
  function update(event){
   const player=event&&event.detail&&event.detail.player;
   const host=doc.getElementById('canvas-wrap');
   if(!player||!host)return;
   const appearance=resolve(player.class||'warrior',player.level);
   let label=doc.getElementById('noctaris-appearance-tier');
   if(!label){
    label=doc.createElement('div');
    label.id='noctaris-appearance-tier';
    Object.assign(label.style,{position:'absolute',right:'8px',bottom:'8px',
      pointerEvents:'none',zIndex:'64',font:'bold 11px monospace',
      padding:'4px 7px',background:'rgba(12,15,25,.83)',border:'1px solid #a28a63',
      color:'#f3dba7',textShadow:'0 1px 2px #000'});
    host.appendChild(label);
   }
   label.textContent='✦ '+appearance.title+' · ур. '+player.level;
   label.dataset.tier=String(appearance.tier);
   label.style.borderColor=['#706e72','#9a8270','#c3a46a','#ac7fd4','#e2c16e'][appearance.tier];
  }
  root.addEventListener('noctaris:appearance-change',update);
  root.addEventListener('noctaris:hero-start',update);
  if(doc.readyState==='loading')doc.addEventListener('DOMContentLoaded',update,{once:true});
  else update();
  return true;
 }
 return Object.freeze({tier,resolve,withAppearance,NAMES,mount});
});
