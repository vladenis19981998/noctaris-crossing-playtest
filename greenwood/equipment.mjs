import '../js/player-stats.js?v=1';
import {equipRestriction} from './item-rules.mjs';
const slots=new Set(['helmet','neck','shoulders','back','armor','hands','waist','legs','boots','weapon','offhand','ring']);
const statKeys=['atk','def','maxHp','str','agi','sta','int','critChance','dodgeChance','critDmg','hpRegen','lifesteal'];
const copy=x=>JSON.parse(JSON.stringify(x));
const messages={not_equippable:'Предмет нельзя надеть.',level:'Недостаточный уровень героя.',class:'Недоступно этому классу.',armor_type:'Недоступный класс брони.',weapon_type:'Недоступный тип оружия.',offhand_type:'Недоступный предмет второй руки.',two_handed:'Сначала снимите двуручное оружие.'};
export function equipmentBlockReason(p,item){
 if(!item||!slots.has(item.slot)||item.kind==='junk')return messages.not_equippable;
 if(item.quest||item.questItem||item.isQuest||item.isQuestItem||item.story||item.storyItem||item.isStory||item.isStoryItem)return 'Сюжетный предмет нельзя надеть.';
 if(item.quality!==undefined){
  const reason=equipRestriction(item,{classId:p.class,level:p.level},p.equipment);
  if(reason)return messages[reason]||messages.not_equippable;
 }
 if(item.slot==='offhand'&&p.equipment?.weapon?.hands===2)return messages.two_handed;
 return null;
}
// Preserve all items when correcting a previously invalid loadout.
export function normalizeEquipment(p){
 if(!p?.equipment)return false;
 let changed=false;
 for(const [slot,item] of Object.entries(p.equipment)){
  if(!item)continue;
  if((item.quality!==undefined&&equipmentBlockReason(p,item))||(slot==='offhand'&&p.equipment.weapon?.hands===2)||(item.slot&&item.slot!==slot)){
   p.inventory??=[];p.inventory.push(item);delete p.equipment[slot];changed=true;
  }
 }
 if(changed){
  Object.assign(p,equipmentTotals(p));p.hp=Math.min(p.hp,p.maxHp);
 }
 return changed;
}
export function equipmentTotals(p,equipment=p.equipment){
 const result=globalThis.NoctarisStats.calculateStats(p,equipment);
 if(!statKeys.every(k=>Number.isFinite(result[k])))throw Error('В сохранении отсутствуют базовые характеристики героя.');
 return result;
}
export function equipmentChange(state,action,reference){
 if(!state?.player||!Number.isFinite(state.player.hp)||state.player.hp<=0)throw Error('Герой недоступен.');
 const next=copy(state),p=next.player;
 if(!Array.isArray(p.inventory))p.inventory=[];
 p.equipment??={};
 if(action==='equip'){
  const i=reference.index,item=p.inventory[i];
  if(!Number.isInteger(i)||i<0||!item||!slots.has(item.slot)||item.name!==reference.name||item.id!==reference.id||item.slot!==reference.slot)throw Error('Предмет изменился. Открой сумку заново.');
  if(item.quest||item.questItem||item.isQuest||item.isQuestItem||item.story||item.storyItem||item.isStory||item.isStoryItem)throw Error('Сюжетный предмет нельзя надеть.');
  if(item.id!=null&&Object.values(p.equipment).some(x=>x?.id===item.id))throw Error('Этот предмет уже надет.');
  const reason=equipmentBlockReason(p,item);if(reason)throw Error(reason);
  const old=p.equipment[item.slot];p.inventory.splice(i,1);
  if(old)p.inventory.push(old);
  if(item.slot==='weapon'&&item.hands===2&&p.equipment.offhand){
   p.inventory.push(p.equipment.offhand);delete p.equipment.offhand;
  }
  p.equipment[item.slot]=item;
 }else if(action==='unequip'){
  const slot=reference.slot,item=p.equipment[slot];
  if(!slots.has(slot)||!item||item.name!==reference.name||item.id!==reference.id)throw Error('Предмет изменился.');
  delete p.equipment[slot];p.inventory.push(item);
 }else throw Error('Неизвестное действие.');
 Object.assign(p,equipmentTotals(p));p.hp=Math.min(p.hp,p.maxHp);
 return next;
}
export function equipmentPreview(state,action,reference){
 const before=equipmentTotals(state.player),after=equipmentChange(state,action,reference).player;
 return statKeys.map(key=>({key,before:before[key],after:after[key],delta:after[key]-before[key]}));
}
