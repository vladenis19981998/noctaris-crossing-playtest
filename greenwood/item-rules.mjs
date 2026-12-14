// Shared item rules for equipment, tooltips and loot generation.
export const QUALITY = Object.freeze({
 poor: Object.freeze({factor:0, affixes:0, price:0, color:'#888888'}),
 common: Object.freeze({factor:1, affixes:0, price:1, color:'#ffffff'}),
 uncommon: Object.freeze({factor:1.15, affixes:1, price:2, color:'#1eff00'}),
 rare: Object.freeze({factor:1.3, affixes:2, price:4, color:'#0070dd'}),
 epic: Object.freeze({factor:1.5, affixes:3, price:8, color:'#a335ee'})
});
export const SLOTS = Object.freeze(['helmet','neck','shoulders','back','armor','hands','waist','legs','boots','weapon','offhand','ring']);
export const ARMOR_FACTOR = Object.freeze({cloth:1,leather:1.5,plate:2});
export const SLOT_FACTOR = Object.freeze({armor:1,legs:.85,helmet:.7,shoulders:.6,boots:.5,hands:.45,waist:.35,back:.3});
export const STATS = Object.freeze(['str','agi','sta','int','atk','def','hp','crit','critDmg','dodge','lifesteal','hpRegen']);
export const OFFHAND_WEAPONS=Object.freeze(['sword','axe','dagger','mace','hammer']);
const rule=(armor,primary,one,two,off)=>Object.freeze({armor,primary,one:Object.freeze(one),two:Object.freeze(two),off:Object.freeze(off)});
export const CLASSES=Object.freeze({
 warrior:rule('plate','str',['sword','axe','mace','hammer'],['sword','axe','hammer'],['shield','sword','axe','mace','hammer']),
 paladin:rule('plate','str',['sword','mace','hammer'],['sword','hammer'],['shield']),
 berserker:rule('plate','str',['axe','sword'],['axe','sword','hammer'],['axe','sword']),
 rogue:rule('leather','agi',['dagger','sword'],[],['dagger','sword']),
 hunter:rule('leather','agi',[],['bow'],[]),
 mage:rule('cloth','int',['dagger'],['staff'],['grimoire','orb']),
 priest:rule('cloth','int',['mace'],['staff'],['holyTome']),
 necromancer:rule('cloth','int',['dagger'],['staff'],['grimoire','ritualSkull'])
});
export function armorDefense(level,quality,slot,armorType){
 if(!Number.isSafeInteger(level)||level<1||!Object.hasOwn(QUALITY,quality)||quality==='poor'||!Object.hasOwn(SLOT_FACTOR,slot))throw new RangeError('Invalid armor parameters');
 if(slot!=='back'&&!Object.hasOwn(ARMOR_FACTOR,armorType))throw new RangeError('Invalid armor type');
 return Math.max(1,Math.round(level*QUALITY[quality].factor*SLOT_FACTOR[slot]*(slot==='back'?1:ARMOR_FACTOR[armorType])));
}
// Canonical v1 item metadata. Legacy field mapping is intentionally deferred.
export function equipRestriction(item,hero,equipment={}){
 if(!item||!Object.hasOwn(QUALITY,item.quality)||item.quality==='poor'||!SLOTS.includes(item.slot))return 'not_equippable';
 if(!Number.isSafeInteger(item.level)||item.level<1||!Number.isSafeInteger(hero?.level)||hero.level<item.level)return 'level';
 if(!Object.hasOwn(CLASSES,hero.classId))return 'class';
 const c=CLASSES[hero.classId];
 if(Object.hasOwn(SLOT_FACTOR,item.slot)&&item.slot!=='back'&&item.armorType!==c.armor)return 'armor_type';
 if(item.slot==='weapon'&&!(item.hands===1?c.one:item.hands===2?c.two:[]).includes(item.weaponType))return 'weapon_type';
 if(item.slot==='offhand'){
  if(!c.off.includes(item.weaponType)||(OFFHAND_WEAPONS.includes(item.weaponType)&&item.hands!==1))return 'offhand_type';
  if(equipment.weapon?.hands===2)return 'two_handed';
 }
 return null;
}
