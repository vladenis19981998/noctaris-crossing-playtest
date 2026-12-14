// Campaign archetypes from greenwood.mjs. Combat ID mapping is a separate integration.
const armor=(name,armorType,slot)=>({name,armorType,slot});
const weapon=(name,weaponType,hands=1)=>({name,weaponType,hands,slot:'weapon'});
const off=(name,weaponType)=>({name,weaponType,slot:'offhand'});
const jewel=(name,slot,primary)=>({name,slot,primary});
const junk=(id,name,vendorPrice)=>({id,name,vendorPrice});
const trophy=(id,name,chance)=>({item:{id,name,count:1},chance});
const table=(rank,gold,equipment,junk=[],trophies=[])=>({rank,gold,equipment,junk,trophies});
const wolfGear=[jewel('Кольцо из клыка','ring','agi'),jewel('Амулет лесного охотника','neck','sta')];
const leather=[armor('Куртка изгоя','leather','armor'),armor('Сапоги изгоя','leather','boots'),armor('Перчатки изгоя','leather','hands')];
const plate=[armor('Кираса изгоя','plate','armor'),armor('Шлем изгоя','plate','helmet'),armor('Латные поножи изгоя','plate','legs')];
const cloth=[armor('Одеяние изгоя','cloth','armor'),armor('Капюшон изгоя','cloth','helmet'),armor('Тканевые перчатки изгоя','cloth','hands')];
const blade=weapon('Меч изгоя','sword'),dagger=weapon('Кинжал изгоя','dagger'),bow=weapon('Лук изгоя','bow',2),staff=weapon('Посох изгоя','staff',2),shield=off('Щит изгоя','shield');
const pouch=junk('junk_torn_pouch','Рваный кошель',2),metal=junk('junk_scrap_metal','Обломок металла',2),rag=junk('junk_torn_cloth','Обрывок ткани',1);
const tables={
 wolf:table('normal',[0,2],wolfGear,[junk('junk_wolf_fur','Обрывок волчьей шкуры',1)],[trophy('wolf_pelt','Серая шкура',.2)]),
 boar:table('normal',[0,2],[jewel('Кольцо из кабаньего клыка','ring','sta'),jewel('Костяной амулет','neck','sta')],[junk('junk_broken_boar_tusk','Обломанный клык кабана',1)],[trophy('boar_tusk','Клык вепря',.2)]),
 spider:table('normal',[0,2],[jewel('Кольцо паучьей нити','ring','agi'),jewel('Амулет из хитина','neck','sta')],[junk('junk_chitin','Треснувший хитин',1)]),
 bear:table('normal',[0,3],[jewel('Кольцо медвежьего когтя','ring','str'),jewel('Амулет медведя','neck','sta')],[junk('junk_bear_fur','Клочок медвежьей шерсти',2)]),
 bandit:table('normal',[1,5],[...leather,blade,dagger],[pouch,rag]),
 archer:table('normal',[1,5],[...leather,bow,dagger],[pouch,junk('junk_broken_arrow','Сломанная стрела',1)]),
 swordsman:table('normal',[2,6],[...plate,blade,shield],[metal,pouch]),
 heavy:table('normal',[2,7],[...plate,weapon('Тяжёлый молот изгоя','hammer',2),shield],[metal]),
 mage:table('normal',[2,7],[...cloth,staff,off('Гримуар изгоя','grimoire'),weapon('Ритуальный кинжал','dagger')],[rag]),
 veteran:table('elite',[5,12],[...plate,blade,shield,weapon('Двуручный меч ветерана','sword',2)],[metal,pouch]),
 elite:table('elite',[6,14],[...plate,...cloth,blade,staff,shield],[metal,rag]),
 eliteMage:table('elite',[6,14],[...cloth,staff,off('Гримуар элитного мага','grimoire')],[rag]),
 bodyguard:table('elite',[6,14],[...plate,shield,weapon('Топор телохранителя','axe',2)],[metal]),
 warren:table('miniboss',[15,25],[...plate,weapon('Меч Варрена','sword'),off('Щит Варрена','shield')],[metal]),
 reynar:table('boss',[30,50],[...plate,weapon('Клинок Рейнара','sword',2),jewel('Перстень Рейнара','ring','str')])
};
// All enemies share the same equipment types; only junk, trophies, gold and rank differ.
const sharedEquipment=[
 ...['cloth','leather','plate'].flatMap(type=>Object.entries({helmet:'Головной убор',shoulders:'Наплечники',armor:'Нагрудник',hands:'Перчатки',waist:'Пояс',legs:'Поножи',boots:'Сапоги'}).map(([slot,name])=>armor(name+' ('+({cloth:'ткань',leather:'кожа',plate:'латы'}[type])+')',type,slot))),
 {name:'Плащ странника',slot:'back'},
 ...['str','agi','int','sta'].map((primary,i)=>jewel(['Кольцо силы','Кольцо ловкости','Кольцо интеллекта','Кольцо выносливости'][i],'ring',primary)),
 jewel('Амулет путника','neck','sta'),
 ...[['sword','Меч'],['axe','Топор'],['mace','Булава'],['hammer','Молот'],['dagger','Кинжал']].map(([type,name])=>weapon(name,type)),
 ...[['sword','Двуручный меч'],['axe','Двуручный топор'],['hammer','Двуручный молот'],['bow','Лук'],['staff','Посох']].map(([type,name])=>weapon(name,type,2)),
 ...[['shield','Щит'],['grimoire','Гримуар'],['orb','Сфера'],['holyTome','Священный фолиант'],['ritualSkull','Ритуальный череп']].map(([type,name])=>off(name,type)),
 ...[['sword','Меч'],['axe','Топор'],['dagger','Кинжал']].map(([type,name])=>({...off(name+' для второй руки',type),hands:1}))
];
export const ENEMY_LOOT_IDS=Object.freeze(Object.keys(tables));
export function enemyLootTable(id,level){
 if(!Object.hasOwn(tables,id)||!Number.isSafeInteger(level)||level<1)throw new RangeError('Unknown enemy or invalid level');
 return {...JSON.parse(JSON.stringify({...tables[id],equipment:sharedEquipment.map(t=>({...t,catalogName:true}))})),level};
}
