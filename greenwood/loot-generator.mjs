import {generateEquipment} from './item-generator.mjs';
// Integer basis points; legendary disabled.
export const LOOT_RATES=Object.freeze({
 normal:Object.freeze([1500,500,80,10,7910]),
 elite:Object.freeze([2500,2000,800,150,4550]),
 miniboss:Object.freeze([2500,3500,3000,1000,0]),
 boss:Object.freeze([0,4000,4500,1500,0])
});
const qualities=['common','uncommon','rare','epic',null];
const ranges={normal:[1,1,2],elite:[1,1,3],miniboss:[1,2,2],boss:[2,3,0]};
function roll(rng){const n=rng();if(!Number.isFinite(n)||n<0||n>=1)throw new RangeError('Invalid RNG');return n;}
function integer(min,max,rng){return min+Math.floor(roll(rng)*(max-min+1));}
export function rollQuality(rank,rng=Math.random){
 if(!Object.hasOwn(LOOT_RATES,rank))throw new RangeError('Unknown enemy rank');
 let n=Math.floor(roll(rng)*10000);
 for(let i=0;i<qualities.length;i++){n-=LOOT_RATES[rank][i];if(n<0)return qualities[i];}
 throw new Error('Invalid loot rates');
}
function pick(items,rng){return items[integer(0,items.length-1,rng)];}
function validRange(a){return Array.isArray(a)&&a.length===2&&a.every(n=>Number.isSafeInteger(n)&&n>=0)&&a[0]<=a[1];}
// Enemy-specific tables supplied by caller; no hero class input.
// IDs must be unique across encounters; caller owns persistence and reward claiming.
export function generateLoot(enemy,{rng=Math.random,idFactory}={}){
 const {rank,level,equipment=[],junk=[],trophies=[],gold}=enemy??{};
 if(!Object.hasOwn(ranges,rank)||!Number.isSafeInteger(level)||level<1||typeof idFactory!=='function'||!validRange(gold)||!Array.isArray(equipment)||!Array.isArray(junk)||!Array.isArray(trophies))throw new TypeError('Invalid enemy loot table');
 const guaranteed=rank==='boss'||rank==='miniboss';
 if(guaranteed&&gold[0]<1)throw new TypeError('Guaranteed gold required');
 // Every possible quality needs an eligible template, including guaranteed encounters.
 for(let i=0;i<4;i++)if(LOOT_RATES[rank][i]>0&&!equipment.some(t=>!t.qualities||t.qualities.includes(qualities[i])))throw new TypeError('Missing equipment quality pool');
 for(const j of junk)if(typeof j.id!=='string'||typeof j.name!=='string'||!Number.isSafeInteger(j.vendorPrice)||j.vendorPrice<0)throw new TypeError('Invalid junk');
 for(const t of trophies)if(!t.item||!Number.isFinite(t.chance)||t.chance<0||t.chance>1)throw new TypeError('Invalid trophy');
 const [min,max,junkMax]=ranges[rank];
 const result={gold:integer(gold[0],gold[1],rng),equipment:[],junk:[],trophies:[]};
 const ids=new Set();
 const count=integer(min,max,rng);
 for(let i=0;i<count;i++){
  const quality=rollQuality(rank,rng);if(!quality)continue;
  const pool=equipment.filter(t=>!t.qualities||t.qualities.includes(quality));
  const id=idFactory();if(ids.has(id))throw new Error('Duplicate equipment ID');ids.add(id);
  result.equipment.push(generateEquipment(pick(pool,rng),{id,level,quality,rng}));
 }
 const stacks=new Map();
 const junkCount=junk.length&&junkMax?integer(0,junkMax,rng):0;
 for(let i=0;i<junkCount;i++){
  const j=pick(junk,rng),old=stacks.get(j.id);
  if(old)old.count++;else stacks.set(j.id,{id:j.id,name:j.name,quality:'poor',rarity:'poor',kind:'junk',vendorPrice:j.vendorPrice,count:1});
 }
 result.junk=[...stacks.values()];
 for(const t of trophies)if(roll(rng)<t.chance)result.trophies.push({...t.item});
 return result;
}
