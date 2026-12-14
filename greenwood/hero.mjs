// Read-only projection of the existing game checkpoint. No writes to game storage.
import {equipRestriction} from './item-rules.mjs';
import {equipmentPrice} from './merchant.mjs';
import {getSwampMaterialInfo} from '../js/swamp-loot-icons.mjs?v=rc3';
export const checkpointKey='obsidian_knight_camp_checkpoint_v83';
const classes={warrior:'Воин',rogue:'Разбойница',mage:'Маг',paladin:'Паладин',berserker:'Берсерк',hunter:'Охотник',priest:'Жрец',necromancer:'Некромант'};
const slots={helmet:'Голова',neck:'Шея',shoulders:'Плечи',back:'Спина',armor:'Грудь',hands:'Перчатки',waist:'Пояс',legs:'Ноги',boots:'Обувь',weapon:'Правая рука',offhand:'Левая рука',ring:'Кольцо'};
const materials={'veridan-prison-token':'Тюремный жетон Веридана',valor_token:'Знак доблести',wolf_pelt:'Серая шкура',boar_hide:'Кабанья шкура',raw_meat:'Сырое мясо',boar_tusk:'Клык вепря',bandit_pouch:'Кошель разбойника',bone_shard:'Костяной осколок',orc_trophy:'Орочий трофей',ogre_tusk:'Огровый клык',ritual_shard:'Осколок ритуальной сферы',enemy_notes:'Заметки противника'};
const qty=n=>Number.isFinite(Number(n))?Math.max(0,Math.floor(Number(n))):0;
export function readHero(storage){
 let p;try{const saved=JSON.parse(storage.getItem(checkpointKey)||'null');if(saved?.version===1&&Object.hasOwn(classes,saved?.run?.player?.class))p=saved.run.player;}catch{}
 if(!p)return {name:'Герой',level:1,gold:0,source:'demo',stats:{},gear:Object.entries(slots).map(([key,label])=>({key,label,value:'—'})),bag:[]};
 const itemStats=x=>Object.fromEntries(['atk','def','hp','crit','dodge','str','agi','sta','int','critDmg','lifesteal','hpRegen'].filter(k=>x?.[k]!=null&&Number.isFinite(Number(x[k]))).map(k=>[k,Number(x[k])]));
 const gear=Object.entries(slots).map(([key,label])=>({key,label,value:p.equipment?.[key]?.name||'—',rarity:p.equipment?.[key]?.rarity,kind:'gear',itemId:p.equipment?.[key]?.id,iconItem:p.equipment?.[key]?{id:p.equipment[key].id,templateId:p.equipment[key].templateId,quality:p.equipment[key].quality,iconSeed:p.equipment[key].iconSeed,slot:key,armorType:p.equipment[key].armorType,weaponType:p.equipment[key].weaponType,hands:p.equipment[key].hands,primary:p.equipment[key].primary,...itemStats(p.equipment[key]),rarity:p.equipment[key].rarity}:null,itemLevel:p.equipment?.[key]?.level,bonuses:itemStats(p.equipment?.[key])}));
 const restriction=x=>x.quality&&x.kind!=='junk'?equipRestriction(x,{classId:p.class,level:p.level},p.equipment):null;
 const sale=x=>{try{return Math.max(1,Math.floor(equipmentPrice(x)*.25));}catch{return null;}};
 const bag=(Array.isArray(p.inventory)?p.inventory:[]).map((x,index)=>({x,index})).filter(({x})=>x&&typeof x.name==='string').map(({x,index})=>({key:x.slot||'junk',label:x.kind==='junk'?'Мусор':slots[x.slot]||'Предмет',value:x.name,rarity:x.quality||x.rarity,kind:x.kind==='junk'?'junk':'item',count:x.count,restriction:restriction(x),salePrice:x.kind==='junk'?x.vendorPrice*x.count:sale(x),inventoryIndex:index,itemId:x.id,iconItem:{id:x.id,templateId:x.templateId,iconSeed:x.iconSeed,kind:x.kind,slot:x.slot,armorType:x.armorType,weaponType:x.weaponType,hands:x.hands,primary:x.primary,quality:x.quality,rarity:x.rarity,...itemStats(x)},itemLevel:x.level,bonuses:itemStats(x)}));
 for(const [key,count] of Object.entries(p.lootPouch||{}))if(qty(count))bag.push({key:'material',materialKey:key,kind:'material',label:getSwampMaterialInfo(key)?.name||materials[key]||key,value:'× '+qty(count)});
 for(const [key,label] of [['potions','Зелье лечения'],['rejuvenationPotions','Зелье омоложения'],['scrolls','Свиток усиления']])if(qty(p[key]))bag.push({key,kind:'supply',label,value:'× '+qty(p[key])});
 const stats=Object.fromEntries(['xp','xpToNext','hp','maxHp','mana','maxMana','atk','def','critChance','str','agi','sta','int','dodgeChance','critDmg','hpRegen','lifesteal'].filter(k=>p[k]!=null&&Number.isFinite(Number(p[k]))).map(k=>[k,Number(p[k])]));
 return {name:classes[p.class],classId:p.class,stats,level:Math.max(1,qty(p.level)),gold:qty(p.gold),source:'checkpoint',gear,bag};
}
