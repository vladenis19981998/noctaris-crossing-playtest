import {QUALITY,SLOTS,STATS,CLASSES,SLOT_FACTOR,OFFHAND_WEAPONS,armorDefense} from './item-rules.mjs';
import {proceduralEquipmentName} from './item-names.mjs';
const primaryByArmor={cloth:'int',leather:'agi',plate:'str'};
const neutral=['sta','hp','def','crit','critDmg','dodge','lifesteal','hpRegen'];
const magicOff=['grimoire','orb','holyTome','ritualSkull'];
function roll(rng){const n=rng();if(!Number.isFinite(n)||n<0||n>=1)throw new RangeError('Invalid RNG');return n;}
function validate(t){
 if(!t||typeof t.name!=='string'||!t.name.trim()||!SLOTS.includes(t.slot))throw new TypeError('Invalid template');
 if(Object.hasOwn(SLOT_FACTOR,t.slot)&&t.slot!=='back'&&!Object.hasOwn(primaryByArmor,t.armorType))throw new TypeError('Invalid armor type');
 if(t.slot==='weapon'&&!Object.values(CLASSES).some(c=>(t.hands===1?c.one:t.hands===2?c.two:[]).includes(t.weaponType)))throw new TypeError('Invalid weapon');
 if(t.slot==='offhand'&&!Object.values(CLASSES).some(c=>c.off.includes(t.weaponType)) )throw new TypeError('Invalid offhand');
 if(t.slot==='offhand'&&OFFHAND_WEAPONS.includes(t.weaponType)&&t.hands!==1)throw new TypeError('Invalid offhand hands');
}
function primary(t){
 if(Object.hasOwn(primaryByArmor,t.armorType))return primaryByArmor[t.armorType];
 if(t.weaponType==='staff'||magicOff.includes(t.weaponType))return 'int';
 if(t.weaponType==='bow'||t.weaponType==='dagger')return t.weaponType==='dagger'&&t.primary==='int'?'int':'agi';
 if(t.slot==='weapon'||t.slot==='offhand')return t.weaponType==='mace'&&t.primary==='int'?'int':'str';
 return ['str','agi','int'].includes(t.primary)?t.primary:'sta';
}
function base(t,level,q){
 const scale=level*QUALITY[q].factor;
 const n=f=>Math.max(1,Math.round(scale*f));
 if(Object.hasOwn(SLOT_FACTOR,t.slot))return {def:armorDefense(level,q,t.slot,t.armorType)};
 if(t.slot==='neck')return {hp:n(2)};
 if(t.slot==='ring')return {[primary(t)]:n(.35)};
 if(t.slot==='weapon')return {atk:n(t.hands===2?2:1.2)};
 if(t.weaponType==='shield')return {def:n(.8)};
 if(magicOff.includes(t.weaponType))return {int:n(.4)};
 return {atk:n(.6)};
}
// Provisional balance coefficients; percentage stats scale slowly.
const factors={str:.35,agi:.35,sta:.35,int:.35,atk:.5,def:.4,hp:2,crit:.12,critDmg:.4,dodge:.1,lifesteal:.08,hpRegen:.08};
export function generateEquipment(template,{id,level,quality,rng=Math.random,nameSeed=id}={}){
 validate(template);
 if(typeof id!=='string'||!id.trim()||!Number.isSafeInteger(level)||level<1||!Object.hasOwn(QUALITY,quality)||quality==='poor')throw new TypeError('Invalid item parameters');
 const stats=base(template,level,quality);
 const allowed=[...new Set([primary(template),...neutral,'atk'])].filter(k=>!Object.hasOwn(stats,k));
 const count=QUALITY[quality].affixes;
 if(template.fixedAffixes!==undefined){
  const entries=Object.entries(template.fixedAffixes);
  if(entries.length!==count||entries.some(([k,v])=>!allowed.includes(k)||!Number.isFinite(v)||v<=0))throw new TypeError('Invalid fixed affixes');
  Object.assign(stats,template.fixedAffixes);
 }else{
  for(let i=0;i<count;i++){
   const k=allowed.splice(Math.floor(roll(rng)*allowed.length),1)[0];
   stats[k]=Math.max(1,Math.round(level*QUALITY[quality].factor*factors[k]*(.85+roll(rng)*.3)));
  }
 }
 const item={id,name:template.catalogName&&template.fixedAffixes===undefined?proceduralEquipmentName(template,quality,{seed:nameSeed,stats}):template.name,slot:template.slot,level,quality,rarity:quality,...stats};
 for(const k of ['armorType','weaponType','hands','icon','primary'])if(template[k]!==undefined)item[k]=template[k];
 return item;
}
