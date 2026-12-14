/* Offsets are measured in opaque authored cels, relative to their native registration.
 * Rows marked existing document coverage, never draw a supplemental trail. */
(function(root){
 'use strict';
 const ridge=[
  ['ridgeWolf','attack',4,-151,-96,'fang','Open jaws at the front tooth line'],
  ['ridgeWolf','heavy_attack',4,-151,-96,'fang','Heavy shares the attack atlas; same jaw cel'],
  ['ridgeBear','attack',3,-222,-95,'paw','Outstretched front claw tips'],
  ['ridgeBear','heavy_attack',3,-211,-45,'pawDown','Low forward claw tips'],
  ['ridgeOgreChief','attack',3,-153,-200,'hammer','Outer face of horizontal iron maul'],
  ['ridgeOgreChief','heavy_attack',3,-112,-19,'hammerGround','Lower forward corner of lowered maul'],
  ['ridgeOgreMiner','attack',3,-85,-42,'pick','Lower forward pick tip'],
  ['ridgeOgreMiner','heavy_attack',3,-85,-42,'pickGround','Forward point of low pick head'],
  ['ridgeOrcCommander','attack',3,-170,-207,'axe','Edge of broad axe in forward strike'],
  ['ridgeOrcCommander','heavy_attack',3,-91,-35,'axeDown','Groundward cutting edge, not torso'],
  ['ridgeOrcSkirmisher','attack',4,-99,-79,'axeDown','Blade of the raised-windup autoattack from the source-Idle version'],
  ['ridgeOrcSkirmisher','heavy_attack',3,-119,-164,'axe','Outward hatchet during heavy contact cel']
 ];
 const manor=[
  ['swampManorFootman','attack',2,-156,-203,'tray','Outer serving-tray edge'],
  ['swampManorFootman','heavy_attack',2,-165,-113,'trayDown','Tray edge on the downstroke'],
  ['swampManorCandleMaid','attack',2,-105,-227,'flame','Flame near forward wax head'],
  ['swampManorCandleMaid','heavy_attack',2,-114,-292,'flame','Leading raised flame'],
  ['swampManorMaster','attack',2,-227,-160,'cane','Forward cane ferrule'],
  ['swampManorMaster','heavy_attack',2,-209,-3,'caneGround','Ferrule nearly on the floor'],
  ['swampManorCook','attack',2,-225,-151,'cleaver','Distal chopping edge of the extended blade'],
  ['swampManorCook','heavy_attack',2,-206,-28,'cleaverDown','Lower chopping edge near the floor'],
  ['swampManorHound','attack',2,-113,-91,'fang','Muzzle at closure after the previous open frame'],
  ['swampManorHound','heavy_attack',2,-125,-87,'fang','Leading muzzle on the pounce contact'],
  ['swampManorHoundkeeper','attack',2,-143,-118,'leash','End ring of the taut leather lead'],
  ['swampManorHoundkeeper','heavy_attack',2,-181,-122,'leash','Lead loop during the sweep; whistle is not contact'],
  ['swampManorWatchman','attack',2,-149,-81,'club','Far rounded end of the wooden club'],
  ['swampManorWatchman','heavy_attack',2,-129,-18,'clubDown','Lower club tip at heavy impact']
 ];
 const heroes=[
  ['warrior','attack',4,126,-78,'sword','Sword tip; existing authored pixel blade trail','existing'],
  ['warrior','heavy_attack',4,99,-12,'swordDown','Sword tip; existing authored pixel heavy trail','existing'],
  ['warrior','shield_bash',4,81,-103,'shield','Leading rim of shield on impact cel'],
  ['warrior','shield_wave',4,67,-57,'shield','Wave has its own existing authored path','existing'],
  ['rogue','attack',2,193,-215,'dagger','Point of forward dagger','existing'],
  ['rogue','rogue_cut',2,175,-150,'daggerDown','Forward slash; keep class trail','existing'],
  ['rogue','rogue_venom',2,185,-180,'dagger','Dagger point; keep class poison FX','existing'],
  ['rogue','rogue_finish',4,208,-265,'daggerUp','Upward dagger point; keep class finish FX','existing'],
  ['mage','attack',4,167,-249,'staff','Arcane release from curved staff head; reserve the authored projectile and impact','existing'],
  ['mage','fireball',3,92,-241,'staff','Outward palm; reserve the authored fireball and impact','existing']
 ];
 const make=(r,facing,source)=>r.map(([kind,clip,hitFrame,dx,dy,style,note,contactType='contact'])=>
  Object.freeze({kind,clip,hitFrame,dx,dy,style,note,contactType,facing,source:source(kind,clip)}));
 const packed=[
  ...make(manor,'left',kind=>'assets/pixel/actors/'+kind+'/manifest.json'),
  ...make(ridge,'left',kind=>'assets/pixel/actors/'+kind+'/manifest.json'),
  ...make(heroes,'right',(kind,clip)=>'assets/heroes/'+(kind==='warrior'?'starter-warrior-pixel':kind==='mage'?'archmage-v13-pixel':clip==='attack'?'pixel-rogue-native':'pixel-rogue-skills')+'/manifest.json')
 ];
 const api=Object.freeze(packed);
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.NoctarisGlobalTrailAnchors=api;
})(globalThis);
