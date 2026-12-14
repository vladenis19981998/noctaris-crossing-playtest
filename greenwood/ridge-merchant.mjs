/** Ridge-local stock and buyback; defer ordinary trading/validation to established merchant. */
import {merchantOffers,merchantSales,merchantTrade,equipmentPrice} from './merchant.mjs?v=3';
import {generateEquipment} from './item-generator.mjs';
import {CLASSES} from './item-rules.mjs';
import {ridgeAccess,readRidge} from './ridge-session.mjs';
import {trophies as trophy} from '../js/ridge-combat.mjs';
const scope=s=>s.ridge?.merchant;
const clone=x=>structuredClone(x);
const withShop=(s,m)=>({...s,ridge:{...readRidge(s.ridge),merchant:m}});
const see=s=>({...s,merchant:scope(s)});
export function ensureRidgeMerchant(s){
 const c=readRidge(s?.ridge);
 if(!c||!ridgeAccess(s).ok||c.run||!c.progress.completed.includes('ember-hold'))throw Error('Кузня доступна на карте между вылазками.');
 const old=scope(s),count=c.progress.completed.length,p=s.player;
 const level=Math.min(30,Math.max(1,Math.floor(p.level)||1)),cls=CLASSES[p.class];
 const sameShelf=old?.version===1&&Number.isInteger(old.since)&&old.since<=count&&count-old.since<2&&Array.isArray(old.stock)&&Array.isArray(old.buyback);
 if(sameShelf&&!old.stock.some(row=>row.item?.level>level))return s;
 const shelfCount=sameShelf?old.since:count;
 if(!cls)throw Error('Не удалось определить класс героя.');
 const catalog=[
  {slot:'armor',armorType:cls.armor,name:'Куртка горного дозора'},
  {slot:'boots',armorType:cls.armor,name:'Сапоги для перевала'},
  {slot:'back',name:'Плащ с подкладкой'},
  {slot:'ring',primary:cls.primary,name:'Кольцо с горным хрусталём'},
  {slot:'neck',name:'Амулет с медной скобой'}
 ];
 const offers=catalog.map((t,i)=>{
  const id='ridge-stock-'+shelfCount+'-'+i;
  const item=generateEquipment({...t,catalogName:true},{id:'offer',level:Math.max(1,level-(i%3)),quality:i===3&&shelfCount>=4?'rare':i%2?'uncommon':'common',
   rng:()=>((i*37+shelfCount*31+29)%97)/97,nameSeed:id+'-'+p.class});
  delete item.id;return {id,kind:'item',item,price:equipmentPrice(item),permanent:false};
 });
 // Correct obsolete level-20 rows in place. Do not regenerate anything already bought.
 const stock=sameShelf?old.stock.map(row=>row.item?.level>level?(offers.find(offer=>offer.id===row.id)||row):row):offers;
 return withShop(s,{version:1,since:shelfCount,stock,buyback:Array.isArray(old?.buyback)?clone(old.buyback):[]});
}
export function ridgeMerchantOffers(s){return merchantOffers(see(s)).filter(r=>r.kind==='supply'||r.id.startsWith('ridge-'));}
export function ridgeMerchantSales(s){
 const rows=merchantSales(see(s));
 for(const [id,name] of Object.entries(trophy)){
  const key='trophy:'+id,qty=s.player.lootPouch?.[key];
  if(Number.isSafeInteger(qty)&&qty>0)rows.push({id:'material-'+key,key,name,qty,kind:'material',price:id==='ridgeOgreChief'?12:id==='ridgeOrcCommander'?8:4});
 }
 return rows;
}
export function ridgeMerchantBuyback(s){return clone(scope(s)?.buyback||[]);}
export function ridgeMerchantTrade(s,action,id,confirmed=false,makeId=()=>crypto.randomUUID()){
 const c=readRidge(s?.ridge);
 if(!c||c.run||!ridgeAccess(s).ok||!scope(s)||!c.progress.completed.includes('ember-hold'))throw Error('Лавка недоступна.');
 if(action==='buy'&&!ridgeMerchantOffers(s).some(r=>r.id===id))throw Error('Товар недоступен.');
 if(action==='sell'&&id?.startsWith('material-trophy:')){
  const row=ridgeMerchantSales(s).find(r=>r.id===id);
  if(!row)throw Error('Трофея нет в сумке.');
  const p=clone(s.player),m=clone(scope(s));p.lootPouch[row.key]--;p.gold+=row.price;
  const {key,name,price,kind}=row;m.buyback=[...m.buyback,{id:'back-'+makeId(),key,name,price,kind}].slice(-20);
  return withShop({...s,player:p},m);
 }
 const next=merchantTrade(see(s),action,id,confirmed,makeId);
 return withShop({...s,player:next.player},next.merchant);
}
