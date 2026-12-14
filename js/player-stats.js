// Shared battle and campaign-map stat calculation. Legacy formulas preserved for heroes without v1 equipment bonuses.
(function(root){
'use strict';
const CLASSES={
warrior:{name:'Воин',baseHp:150,baseMana:100,baseAtk:12,baseDef:8,baseStr:10,baseAgi:5,baseSta:12,critChance:5,dodgeChance:5,hpRegen:1,color:'#4a7a9a',weapon:'sword'},
rogue:{name:'Разбойница',baseHp:100,baseMana:100,baseAtk:10,baseDef:4,baseStr:6,baseAgi:12,baseSta:6,critChance:15,dodgeChance:15,hpRegen:0,color:'#3a5a3a',weapon:'dagger'},
mage:{name:'Маг',baseHp:80,baseMana:140,baseAtk:15,baseDef:3,baseStr:4,baseAgi:8,baseSta:4,critChance:10,dodgeChance:5,hpRegen:0,color:'#5a3a7a',weapon:'staff'},
paladin:{name:'Паладин',baseHp:130,baseMana:110,baseAtk:10,baseDef:7,baseStr:8,baseAgi:5,baseSta:10,critChance:5,dodgeChance:5,hpRegen:2,color:'#8a7a3a',weapon:'mace'},
berserker:{name:'Берсерк',baseHp:110,baseMana:80,baseAtk:18,baseDef:2,baseStr:14,baseAgi:6,baseSta:5,critChance:20,dodgeChance:0,hpRegen:0,color:'#8a3a3a',weapon:'axe'},
hunter:{name:'Охотник',baseHp:105,baseMana:110,baseAtk:12,baseDef:4,baseStr:7,baseAgi:12,baseSta:7,critChance:12,dodgeChance:12,hpRegen:0,color:'#606244',weapon:'bow'},
priest:{name:'Жрец',baseHp:112,baseMana:145,baseAtk:9,baseDef:6,baseStr:5,baseAgi:6,baseSta:9,critChance:6,dodgeChance:6,hpRegen:3,color:'#a68b49',weapon:'staff'},
necromancer:{name:'Некромант',baseHp:88,baseMana:155,baseAtk:14,baseDef:3,baseStr:5,baseAgi:7,baseSta:5,critChance:12,dodgeChance:5,hpRegen:0,color:'#6c4689',weapon:'staff'}
};
const RUN_EFFECTS={
 wisdom:{name:'Мудрость странника',icon:'📖',desc:'+15% опыта боевого ранга',duration:1800000},
 godPower:{name:'Могущество древнего бога',icon:'👑',duration:3600000,desc:'+35% атаки, +25% защиты, +10 п.п. критического шанса, +30 п.п. критического урона, +10 п.п. вампиризма',modifiers:[{stat:'atk',factor:1.35},{stat:'def',factor:1.25},{stat:'critChance',add:10},{stat:'critDmg',add:30},{stat:'lifesteal',add:10}]},
 godPrice:{name:'Цена бессмертных',icon:'💔',duration:3600000,bad:true,desc:'−40% максимального HP, −50% регенерации',modifiers:[{stat:'maxHp',factor:.6},{stat:'hpRegen',factor:.5}]},
 ancestorPower:{name:'Сила предков',icon:'⚔️',desc:'+10% атаки и +10% защиты',modifiers:[{stat:'atk',factor:1.1},{stat:'def',factor:1.1}]},
 divineProtection:{name:'Божественное покровительство',icon:'✨',desc:'+20% защиты, +25% максимального HP, +30% регенерации здоровья',modifiers:[{stat:'def',factor:1.2},{stat:'maxHp',factor:1.25},{stat:'hpRegen',factor:1.3}]},
 bloodPact:{name:'Кровавый договор',icon:'🩸',desc:'+20% атаки, +5 п.п. вампиризма, +5 п.п. критического шанса',modifiers:[{stat:'atk',factor:1.2},{stat:'lifesteal',add:5},{stat:'critChance',add:5}]},
 blood:{name:'Дар крови',icon:'🩸',desc:'+15% атаки',stat:'atk',factor:1.15},
 stone:{name:'Каменная кожа',icon:'🛡',desc:'+15% защиты',stat:'def',factor:1.15},
 life:{name:'Жизненная сила',icon:'❤',desc:'+20% максимального HP',stat:'maxHp',factor:1.2},
 war:{name:'Дух войны',icon:'⚔',desc:'+5 п.п. критического шанса',stat:'critChance',add:5},
 weakness:{name:'Бремя слабости',icon:'⛓',desc:'−10% атаки',stat:'atk',factor:.9,bad:true},
 knightWrath:{name:'Гнев павшего рыцаря',icon:'💀',desc:'−20% защиты',stat:'def',factor:.8,bad:true},
 decay:{name:'Угасание жизни',icon:'☠',desc:'−15% максимального HP',stat:'maxHp',factor:.85,bad:true}
};
function runEffectStats(p,stats){
 for(const id of new Set(p.runEffects||[])){const e=RUN_EFFECTS[id];if(e)for(const m of e.modifiers||(e.stat?[e]:[]))stats[m.stat]=stats[m.stat]*(m.factor||1)+(m.add||0);}
 stats.atk=Math.max(1,Math.floor(stats.atk));stats.def=Math.max(0,Math.floor(stats.def));stats.maxHp=Math.max(1,Math.floor(stats.maxHp));stats.critChance=Math.min(100,Math.max(0,stats.critChance));return stats;
}
function calculateStats(p, equipment=p.equipment){
 const items=Object.values(equipment||{}).filter(Boolean);
 const bonuses=[...(p.abilities||[]),...(p.battleAbilities||[])];
 const itemBonus=stat=>items.reduce((total,item)=>total+(Number(item[stat])||0),0);
 const abilityBonus=stat=>bonuses.reduce((total,ability)=>total+(ability.stat===stat?(Number(ability.value)||0):0),0);
 const cd=CLASSES[p.class];
 const str=(p.baseStr??cd.baseStr)+itemBonus('str')+abilityBonus('str');
 const agi=(p.baseAgi??cd.baseAgi)+itemBonus('agi')+abilityBonus('agi');
 const sta=(p.baseSta??cd.baseSta)+itemBonus('sta')+abilityBonus('sta');
 const intelligence=(p.baseInt??0)+itemBonus('int')+abilityBonus('int');
 const magicClass=['mage','priest','necromancer'].includes(p.class);
 const intelligenceAttack=magicClass?Math.floor(intelligence*.8):0;
 return runEffectStats(p,{
  str,agi,sta,int:intelligence,
  atk:Math.max(1,Math.floor((p.baseAtk+Math.floor(str*.8)+Math.floor(agi*.3)+intelligenceAttack+itemBonus('atk')+abilityBonus('atk'))*.92)),
  def:Math.max(0,Math.floor((p.baseDef+Math.floor(sta*.5)+itemBonus('def')+abilityBonus('def'))*.95)),
  maxHp:Math.max(1,p.baseHp+sta*5+str*2+itemBonus('hp')+abilityBonus('maxHp')),
  critChance:Math.max(0,Math.min(100,(p.baseCritChance??cd.critChance)+itemBonus('crit')+abilityBonus('crit'))),
  dodgeChance:Math.max(0,Math.min(75,(p.baseDodgeChance??cd.dodgeChance)+itemBonus('dodge')+abilityBonus('dodge'))),
  hpRegen:(p.baseHpRegen??cd.hpRegen)+itemBonus('hpRegen')+abilityBonus('hpRegen'),
  critDmg:(p.baseCritDmg??150)+itemBonus('critDmg')+abilityBonus('critDmg'),
  lifesteal:(p.baseLifesteal??0)+itemBonus('lifesteal')+abilityBonus('lifesteal')
 });
}
// A completed location or a new campaign attempt starts with normal resources.
// Equipment and persistent effects determine the health cap; rage starts empty.
function resourceLabel(classId){return classId==='warrior'?'Ярость':classId==='rogue'?'Энергия':'Мана';}
function restoreCombatResources(p){
 Object.assign(p,calculateStats(p));
 p.hp=p.maxHp;
 p.maxMana=(p.class==='warrior'||p.class==='rogue')?100:(Number.isFinite(p.maxMana)&&p.maxMana>0?p.maxMana:CLASSES[p.class].baseMana);
 p.mana=p.class==='warrior'?0:p.maxMana;
 if(p.class==='warrior'){p.resourceVersion=1;p.ragePeaceMs=0;}
 return p;
}
root.NoctarisStats=Object.freeze({CLASSES,RUN_EFFECTS,calculateStats,runEffectStats,restoreCombatResources,resourceLabel});
})(globalThis);
