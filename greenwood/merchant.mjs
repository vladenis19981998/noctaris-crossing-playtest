// Edmund supports canonical v1 items and legacy inventory.
import {QUALITY,CLASSES} from './item-rules.mjs';
import {generateEquipment} from './item-generator.mjs';
const slotPrice={weapon:1.5,armor:1.3,legs:1.1,helmet:1,shoulders:.9,boots:.8,hands:.7,waist:.6,back:.6,ring:.8,neck:.8,offhand:1};
export function equipmentPrice(item){
 if(!Number.isSafeInteger(item.level)||item.level<1||!Object.hasOwn(slotPrice,item.slot)||!Object.hasOwn(QUALITY,item.quality)||item.quality==='poor')throw Error('Некорректный предмет');
 return Math.max(1,Math.floor((10+item.level*10)*slotPrice[item.slot]*QUALITY[item.quality].price));
}
export const rarityLabels={poor:'Мусор',common:'Обычный',uncommon:'Необычный',rare:'Редкий',epic:'Эпический',legendary:'Легендарный'};
const mult={common:1,uncommon:1.25,rare:1.5,epic:2.5,legendary:4};
const weapons={warrior:'Меч стража',rogue:'Кинжал следопыта',mage:'Посох ученика',paladin:'Молот стража',berserker:'Топор искателя',hunter:'Лук следопыта',priest:'Посох хранителя',necromancer:'Ритуальный посох'};
const names={armor:'Доспех путника',helmet:'Шлем путника',boots:'Сапоги путника',hands:'Перчатки путника',shoulders:'Наплечники стража',back:'Плащ странника',waist:'Пояс искателя',legs:'Поножи стража',ring:'Кольцо искателя',neck:'Амулет странника',offhand:'Щит стража'};
const supplies={potions:{name:'Зелье лечения',price:15},rejuvenationPotions:{name:'Зелье омоложения (мана / ярость)',price:20},scrolls:{name:'Свиток усиления',price:20}};
const trophies={wolf_pelt:'Серая шкура',boar_hide:'Кабанья шкура',raw_meat:'Сырое мясо',boar_tusk:'Клык вепря',bandit_pouch:'Кошель разбойника',bone_shard:'Костяной осколок',orc_trophy:'Орочий трофей',ogre_tusk:'Огровый клык',ritual_shard:'Осколок ритуальной сферы',enemy_notes:'Заметки противника'};
const clone=x=>JSON.parse(JSON.stringify(x));
const whole=x=>Number.isSafeInteger(x)&&x>=0;
const levelOf=p=>Math.min(10,Math.max(1,Math.floor(p.level)||1));
const slots=['weapon','armor','helmet','boots','hands','shoulders','back','waist','legs','ring','neck','offhand'];
const price=(level,rarity)=>Math.floor((10+level*10)*mult[rarity]);
const itemLevel=(p,x)=>Number.isFinite(x.level)?Math.min(10,Math.max(1,Math.floor(x.level))):levelOf(p);
function makeItem(p,slot,level,rarity,random,nameSeed=''){
 const c=CLASSES[p.class];
 const t={slot,name:slot==='weapon'?weapons[p.class]:names[slot],catalogName:true};
 if(['armor','helmet','boots','hands','shoulders','waist','legs'].includes(slot))t.armorType=c.armor;
 if(slot==='weapon'){
  t.weaponType=({warrior:'sword',rogue:'dagger',mage:'staff',paladin:'hammer',berserker:'axe',hunter:'bow',priest:'staff',necromancer:'staff'})[p.class];
  t.hands=['staff','bow'].includes(t.weaponType)?2:1;
 }
 if(slot==='offhand')t.weaponType='shield';
 if(slot==='ring')t.primary=c.primary;
 const item=generateEquipment(t,{id:'offer',level,quality:rarity,rng:random,nameSeed});delete item.id;return item;
}
const offer=(id,item,permanent=false)=>({id,kind:'item',item,price:equipmentPrice(item),permanent});
export function ensureMerchant(state,random=Math.random){
 const old=state.merchant,count=state.completed.length,p=state.player;
 if(old?.version===2&&whole(old.since)&&old.since<=count&&count-old.since<5&&Array.isArray(old.stock)&&Array.isArray(old.buyback))return state;
 const lev=levelOf(p),lo=Math.max(1,lev-1),hi=Math.min(10,lev+1),stock=[];
 const available=slots.filter(s=>s!=='offhand'||['warrior','paladin'].includes(p.class));
 for(let i=0;i<6;i++){const slot=i===0?'weapon':i===1?'armor':i===2?'ring':available[Math.min(available.length-1,Math.floor(random()*available.length))];const roll=random(),rarity=roll<.65?'common':roll<.9?'uncommon':'rare',l=lo+Math.min(hi-lo,Math.floor(random()*(hi-lo+1)));stock.push(offer('stock-'+count+'-'+i,makeItem(p,slot,l,rarity,random,'stock-'+count+'-'+i+'-'+p.class)));}
 return {...state,merchant:{version:2,since:count,stock,buyback:Array.isArray(old?.buyback)?old.buyback:[],...(Array.isArray(old?.retiredOffers)?{retiredOffers:old.retiredOffers}:{})}};
}
export function merchantOffers(state){
 const p=state.player,l=levelOf(p),basic=['weapon','armor',...(['warrior','paladin'].includes(p.class)?['offhand']:[])];
 return ['potions','rejuvenationPotions'].map(key=>({id:'supply-'+key,kind:'supply',key,name:supplies[key].name,price:supplies[key].price,permanent:true})).concat(basic.map(slot=>offer('basic-'+slot,makeItem(p,slot,l,'common',()=>0),true)),state.merchant.stock).map(row=>row.kind!=='item'?row:{
  ...row,item:{...row.item,iconSeed:'merchant:'+p.class+':'+row.id}
 });
}
function sellable(p,item){
 return !!item&&typeof item.name==='string'&&slots.includes(item.slot)&&Object.hasOwn(mult,item.rarity)&&!item.quest&&!item.questItem&&!item.isQuest&&!item.isQuestItem&&!item.story&&!item.storyItem&&!item.isStory&&!item.isStoryItem&&!item.bound&&!item.locked&&!item.unique&&!Object.values(p.equipment||{}).some(x=>x===item||(x?.id!=null&&x.id===item.id));
}
export function merchantSales(state){
 const p=state.player,rows=[];
 for(const [index,item] of (p.inventory||[]).entries())if(sellable(p,item))rows.push({id:'item-'+index,kind:'item',index,item,price:Math.max(1,Math.floor((item.quality?equipmentPrice(item):price(itemLevel(p,item),item.rarity))*.25)),confirm:['rare','epic','legendary'].includes(item.rarity)});
 for(const [index,item] of (p.inventory||[]).entries())if(item?.kind==='junk'&&item.quality==='poor'&&whole(item.vendorPrice)&&item.vendorPrice>0&&whole(item.count)&&item.count>0&&!item.quest&&!item.questItem&&!item.isQuest&&!item.isQuestItem&&!item.story&&!item.storyItem&&!item.isStory&&!item.isStoryItem&&!item.bound&&!item.locked&&!item.unique)rows.push({id:'junk-'+index,kind:'junk',index,item,price:item.vendorPrice*item.count,qty:item.count});
 for(const [key,s] of Object.entries(supplies))if(whole(p[key])&&p[key]>0)rows.push({id:'supply-'+key,kind:'supply',key,name:s.name,price:Math.floor(s.price*.25),qty:p[key]});
 for(const [key,name] of Object.entries(trophies))if(whole(p.lootPouch?.[key])&&p.lootPouch[key]>0)rows.push({id:'material-'+key,kind:'material',key,name,price:2,qty:p.lootPouch[key]});
 return rows;
}
export function merchantTrade(state,action,id,confirmed=false,idFactory=()=>globalThis.crypto.randomUUID()){
 if(!state?.merchant||!whole(state.player?.gold))throw Error('Некорректное сохранение');
 const next=clone(state),p=next.player,m=next.merchant;
 if(!Array.isArray(p.inventory))p.inventory=[];
 function put(row,fresh){
  if(row.kind==='junk'){const item=clone(row.item);const old=p.inventory.find(x=>x.kind==='junk'&&x.id===item.id&&x.vendorPrice===item.vendorPrice);if(old)old.count+=item.count;else p.inventory.push(item);}
  else if(row.kind==='item'){const item=clone(row.item);if(fresh)item.id='merchant_'+idFactory();p.inventory.push(item);}
  else if(row.kind==='supply'){p[row.key]=(p[row.key]||0)+1;}
  else if(row.kind==='material'){p.lootPouch??={};p.lootPouch[row.key]=(p.lootPouch[row.key]||0)+1;}
 }
 function sold(row){const copy={...clone(row),id:'back-'+idFactory()};delete copy.index;delete copy.qty;delete copy.confirm;m.buyback.push(copy);if(m.buyback.length>20)m.buyback.shift();}
 if(action==='buy'||action==='back'){
  const row=(action==='buy'?merchantOffers(next):m.buyback).find(x=>x.id===id);
  if(!row||!whole(row.price)||row.price<1||p.gold<row.price)throw Error('Недостаточно золота или товар недоступен');
  p.gold-=row.price;put(row,action==='buy');
  if(action==='back')m.buyback=m.buyback.filter(x=>x.id!==id);else if(!row.permanent)m.stock=m.stock.filter(x=>x.id!==id);
 }else if(action==='sell'||action==='bulk'||action==='bulkJunk'){
  const rows=merchantSales(next),chosen=action==='bulkJunk'?rows.filter(x=>x.kind==='junk').sort((a,b)=>b.index-a.index):action==='bulk'?rows.filter(x=>x.kind==='item'&&x.item.rarity==='common').sort((a,b)=>b.index-a.index):rows.filter(x=>x.id===id);
  if(!chosen.length)throw Error('Нет доступных предметов');
  if(chosen.some(x=>x.confirm)&&!confirmed)throw Error('Нужно подтверждение продажи');
  for(const row of chosen){if(row.kind==='item'||row.kind==='junk')p.inventory.splice(row.index,1);else if(row.kind==='supply')p[row.key]--;else p.lootPouch[row.key]--;p.gold+=row.price;sold(row);}
 }else throw Error('Неизвестное действие');
 if(!whole(p.gold))throw Error('Некорректный баланс');
 return next;
}
