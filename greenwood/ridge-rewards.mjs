/** Torvin recasts Ragar's one trophy slot on the first successful return. */
import {generateEquipment} from './item-generator.mjs';
import {QUALITY} from './item-rules.mjs';

export const RIDGE_FORGE_NODE='ice-lake';
export const RIDGE_FORGE_TROPHY='trophy:ridgeOrcCommander';
const PREFIX='ridge-convoy-forge-';
const templates=Object.freeze({
 warrior:['Секира дозора Угольного Очага','axe',1,'str'],
 paladin:['Меч дозора Угольного Очага','sword',1,'str'],
 berserker:['Двуручная секира дозора Угольного Очага','axe',2,'str'],
 rogue:['Кинжал дозора Угольного Очага','dagger',1,'agi'],
 hunter:['Лук дозора Угольного Очага','bow',2,'agi'],
 mage:['Посох дозора Угольного Очага','staff',2,'int'],
 priest:['Булава дозора Угольного Очага','mace',1,'int'],
 necromancer:['Ритуальный кинжал дозора Угольного Очага','dagger',1,'int']
});
export function ridgeTrophyCount(player){
 const n=player?.lootPouch?.[RIDGE_FORGE_TROPHY];
 return Number.isSafeInteger(n)&&n>=0?n:0;
}
export function ridgeForgeItem(run,heroClass){
 if(run?.nodeId!==RIDGE_FORGE_NODE||!Object.hasOwn(templates,heroClass)||
    !Number.isSafeInteger(run.level)||run.level<1)return null;
 const [name,weaponType,hands,primary]=templates[heroClass];
 const level=Math.min(run.level,23),quality='uncommon';
 const id=PREFIX+run.id,templateId=PREFIX+heroClass;
 const fixedAffixes={[primary]:Math.max(1,Math.round(level*QUALITY[quality].factor*.35))};
 return {...generateEquipment({slot:'weapon',name,weaponType,hands,primary,fixedAffixes},{id,level,quality}),
  kind:'equipment',templateId};
}
export function exchangeRidgeForgeTrophy(player,run,baseline){
 if(!Number.isSafeInteger(baseline)||baseline<0)return null;
 const item=ridgeForgeItem(run,player.class);
 if(!item||player.inventory?.some(x=>x.id===item.id))return null;
 const count=ridgeTrophyCount(player);
 // Preserve trophies already held at departure (including old-save trophies).
 // If the player left the corpse unsearched, the reserved slot is delivered
 // directly as the weapon when the convoy is safely returned.
 if(count>baseline){
  if(count===1)delete player.lootPouch[RIDGE_FORGE_TROPHY];
  else player.lootPouch[RIDGE_FORGE_TROPHY]=count-1;
 }
 player.inventory??=[];player.inventory.push(item);
 return item;
}
