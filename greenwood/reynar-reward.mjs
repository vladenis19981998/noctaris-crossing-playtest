import {CLASSES,QUALITY} from './item-rules.mjs';
import {generateEquipment} from './item-generator.mjs';
const weapons=Object.freeze({
 warrior:['Клинок Рейнара','sword',2],
 paladin:['Молот королевской печати','hammer',2],
 berserker:['Топор мятежного гарнизона','axe',2],
 rogue:['Кинжал дозора крепости','dagger',1],
 hunter:['Лук крепостной стражи','bow',2],
 mage:['Посох из тайника Рейнара','staff',2],
 priest:['Посох караульной часовни','staff',2],
 necromancer:['Посох из запечатанного арсенала','staff',2]
});
export const reynarRewardName=classId=>Object.hasOwn(weapons,classId)?weapons[classId][0]:null;
// Reuse the already rolled rarity and item ID. No RNG or extra equipment slot.
export function namedReynarReward(rolled,hero){
 const classId=hero?.classId, name=reynarRewardName(classId);
 if(!name||!rolled||!Number.isSafeInteger(hero.level)||hero.level<1||
  !['uncommon','rare','epic'].includes(rolled.quality))return null;
 const [,weaponType,hands]=weapons[classId];
 const quality=rolled.quality,level=Math.min(rolled.level,hero.level);
 const scale=level*QUALITY[quality].factor;
 const entries=[[CLASSES[classId].primary,.35],['sta',.35],['hp',2]].slice(0,QUALITY[quality].affixes);
 const fixedAffixes=Object.fromEntries(entries.map(([k,f])=>[k,Math.max(1,Math.round(scale*f))]));
 return {...generateEquipment({name,slot:'weapon',weaponType,hands,fixedAffixes},
  {id:rolled.id,level,quality}),templateId:'reynar-first-'+classId};
}
