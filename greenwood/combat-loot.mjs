import {enemyLootTable} from './enemy-loot.mjs';
import {generateLoot} from './loot-generator.mjs';
import {namedReynarReward} from './reynar-reward.mjs?v=1';
import {CLASSES,equipRestriction} from './item-rules.mjs';
const roster=['wolf','boar','bandit','archer','spider','bear','swordsman','mage','veteran','heavy','eliteMage','warren','bodyguard','reynar'];
export function combatLootId(rosterIndex){
 if(!Number.isInteger(rosterIndex)||!roster[rosterIndex])throw Error('Unknown Greenwood roster index');
 return roster[rosterIndex];
}
let lootIdCounter=0;
function makeLootId(){return globalThis.crypto?.randomUUID?.()??'combat-loot-'+Date.now().toString(36)+'-'+(++lootIdCounter);}
function fitWeaponPool(table,classId){
 if(!Object.hasOwn(CLASSES,classId))return table;
 const compatible=t=>!equipRestriction({...t,quality:'common',level:table.level},{classId,level:table.level});
 const weapons=table.equipment.filter(t=>t.slot==='weapon'&&compatible(t));
 if(!weapons.length)return table;
 let index=0;
 // Preserve pool positions, rarity rolls and the RNG stream for all drops.
 // Replace an incompatible main-hand weapon in its existing slot only.
 return {...table,equipment:table.equipment.map(t=>{
  if(t.slot!=='weapon'||compatible(t))return t;
  const matches=weapons.filter(w=>JSON.stringify(w.qualities??null)===JSON.stringify(t.qualities??null));
  return matches.length?matches[index++%matches.length]:t;
 })};
}
export function createCombatLoot(enemy,{rng=Math.random,idFactory=makeLootId,weaponClass=null,firstReynarHero=null}={}){
 const table=fitWeaponPool(enemyLootTable(enemy.lootId,enemy.level),weaponClass);
 const loot=generateLoot(table,{rng,idFactory});
 if(enemy.lootId==='reynar'&&firstReynarHero){
  const named=namedReynarReward(loot.equipment[0],firstReynarHero);
  if(named)loot.equipment[0]=named;
 }
 const entries=[];
 const add=(entry)=>entries.push({id:idFactory(),claimed:false,...entry});
 // Only an entirely empty roll gets a token coin. Equipment, material
 // and rarity rolls are unchanged, and a nonempty corpse is never skipped.
 const gold=loot.gold||(!loot.equipment.length&&!loot.junk.length&&!loot.trophies.length?1:0);
 if(gold)add({type:'gold',icon:'🪙',name:gold===1?'1 золотая монета':gold+' золота',amount:gold,tag:'Валюта'});
 for(const item of loot.equipment)add({type:'equipment',icon:'⚔️',name:item.name,item,tag:'Экипировка'});
 for(const item of loot.junk)add({type:'junk',icon:'◆',name:item.name,item,amount:item.count,rarity:'poor',tag:'Мусор'});
 for(const item of loot.trophies)add({type:'material',icon:'◆',name:item.name,key:item.id,amount:item.count??1,rarity:'common',tag:'Трофей'});
 return {enemyName:enemy.name,entries};
}
