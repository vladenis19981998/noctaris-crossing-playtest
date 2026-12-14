// Retire the pre-V1 equipment format without destroying saved items.
import {QUALITY,SLOTS} from './item-rules.mjs';
import {generateEquipment} from './item-generator.mjs';
import {enemyLootTable} from './enemy-loot.mjs';
import {rollQuality} from './loot-generator.mjs';
import {equipmentPrice} from './merchant.mjs';
import '../js/player-stats.js?v=1';
const protectedItem=x=>!!(x?.quest||x?.questItem||x?.isQuest||x?.isQuestItem||x?.story||x?.storyItem||x?.isStory||x?.isStoryItem);
export function isRetiredEquipment(x){return !!x&&SLOTS.includes(x.slot)&&!protectedItem(x)&&x.kind!=='junk'&&(!Object.hasOwn(QUALITY,x.quality)||x.quality==='poor');}
export function generateCurrentEquipment({level,quality=null,slot=null,rank='normal',rng=Math.random,idFactory=()=>globalThis.crypto.randomUUID()}={}){
 const q=quality==='legendary'?'epic':quality??rollQuality(rank,rng)??'common';
 const pool=enemyLootTable('bandit',Math.max(1,Math.floor(level)||1)).equipment.filter(t=>!slot||t.slot===slot);
 if(!pool.length)throw Error('Unknown equipment slot');
 const t=pool[Math.floor(rng()*pool.length)];
 return generateEquipment(t,{id:idFactory(),level:Math.max(1,Math.floor(level)||1),quality:q,rng});
}
export function retireLegacyEquipment(p){
 if(!p||typeof p!=='object')return false;
 const inventory=Array.isArray(p.inventory)?p.inventory:[],equipment=p.equipment||{};
 const removed=inventory.filter(isRetiredEquipment),worn=Object.entries(equipment).filter(([,x])=>isRetiredEquipment(x));
 if(!removed.length&&!worn.length)return false;
 const nextEquipment={...equipment};for(const [slot] of worn)delete nextEquipment[slot];
 // Compute before mutation. Invalid/corrupt legacy saves are not overwritten.
 const totals=worn.length?globalThis.NoctarisStats.calculateStats(p,nextEquipment):null;
 if(totals&&Object.values(totals).some(v=>typeof v==='number'&&!Number.isFinite(v)))throw Error('Cannot safely recalculate old equipment');
 p.retiredEquipment=[...(Array.isArray(p.retiredEquipment)?p.retiredEquipment:[]),...removed,...worn.map(([,x])=>x)];
 p.inventory=inventory.filter(x=>!isRetiredEquipment(x));p.equipment=nextEquipment;
 if(totals){Object.assign(p,totals);p.hp=Math.min(p.hp,p.maxHp);}
 return true;
}
export function retireMerchantEquipment(state){
 const m=state?.merchant;if(!m)return false;
 let changed=false;
 for(const field of ['stock','buyback']){
  if(!Array.isArray(m[field]))continue;
  const removed=m[field].filter(x=>x.kind==='item'&&isRetiredEquipment(x.item));
  if(!removed.length)continue;
  m.retiredOffers=[...(m.retiredOffers||[]),...removed];
  m[field]=m[field].filter(x=>!removed.includes(x));changed=true;
 }
 // Rebuild stock once if obsolete offers were removed, preserving valid buyback.
 if(changed)m.version=0;
 return changed;
}
export function activePeaceEvents(entries){return (Array.isArray(entries)?entries:[]).filter(e=>e&&e.kind!=='loot');}
export {equipmentPrice};
