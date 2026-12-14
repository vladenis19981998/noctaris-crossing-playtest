import {NAME_DICTIONARY} from './item-name-dictionary.mjs';
// Names are presentation only: no RNG, affix, quality or price changes.
const tiers=['common','uncommon','rare','epic'];
const catalog={
 'cloth:helmet':['Капюшон послушника','Капюшон ночного странника','Капюшон сумеречного оракула','Покров безмолвия'],
 'cloth:shoulders':['Оплечье странника','Оплечье хранителя свечей','Оплечье лунного провидца','Крылья полуночи'],
 'cloth:armor':['Одеяние ученика','Одеяние лесного мудреца','Мантия звёздного круга','Одеяние последней зари'],
 'cloth:hands':['Перчатки писаря','Перчатки рунописца','Перчатки хранителя печатей','Длань тайного слова'],
 'cloth:waist':['Льняной кушак','Кушак странствующего мага','Кушак сумеречного круга','Узы вечной ночи'],
 'cloth:legs':['Штаны странника','Штаны книжника','Поножи лунного пророка','Покров забытого пути'],
 'cloth:boots':['Башмаки послушника','Башмаки тихого шага','Сапоги звёздного путника','След полуночи'],
 'leather:helmet':['Капюшон зверолова','Капюшон лесного дозора','Капюшон серого сокола','Лик безымянного охотника'],
 'leather:shoulders':['Наплечники следопыта','Наплечники ночного дозора','Наплечники тернового стража','Крылья ворона'],
 'leather:armor':['Куртка лесного охотника','Дублёный жилет разведчика','Куртка охотника за тенями','Облачение чёрного следа'],
 'leather:hands':['Перчатки разведчика','Перчатки меткого стрелка','Перчатки тернового дозора','Хват ночного зверя'],
 'leather:waist':['Пояс зверолова','Пояс лесного лазутчика','Пояс серого волка','Узы тени'],
 'leather:legs':['Поножи следопыта','Поножи чащобного дозора','Поножи ночного охотника','Бегущий сумрак'],
 'leather:boots':['Сапоги лесника','Сапоги бесшумного дозора','Сапоги серого сокола','Шаг сквозь тень'],
 'plate:helmet':['Шлем ополченца','Шлем лесного гарнизона','Шлем Багровой стражи','Венец непокорённых'],
 'plate:shoulders':['Наплечники стражника','Наплечники пограничного дозора','Наплечники железного бастиона','Плечи несокрушимых'],
 'plate:armor':['Железная кираса','Кираса северной заставы','Кираса Багровой стражи','Сердце бастиона'],
 'plate:hands':['Рукавицы дозорного','Рукавицы оруженосца','Рукавицы железного караула','Кулаки непокорённых'],
 'plate:waist':['Кованый пояс','Пояс гарнизонного воина','Пояс железного бастиона','Оплот клятвы'],
 'plate:legs':['Железные поножи','Поножи пограничника','Поножи Багровой стражи','Стойкость павших'],
 'plate:boots':['Сапоги ополченца','Сапоги гарнизонного воина','Сапоги железного караула','Поступь бастиона'],
 'weapon:sword:1':['Меч новобранца','Клинок лесного дозора','Меч Багровой стражи','Клятва павших'],
 'weapon:axe:1':['Топор дровосека','Топор пограничника','Топор багрового знамени','Рассекатель клятв'],
 'weapon:mace:1':['Железный моргенштерн','Булава караульного','Булава железного бастиона','Глас возмездия'],
 'weapon:hammer:1':['Молот кузнеца','Молот храмового стража','Молот пепельной кузни','Суд безмолвия'],
 'weapon:dagger:1':['Клинок карманника','Кинжал лесного лазутчика','Кинжал чёрного ворона','Последний шёпот'],
 'weapon:sword:2':['Клеймор ополченца','Клеймор северной заставы','Двуручный меч Багровой стражи','Память непокорённых'],
 'weapon:axe:2':['Секира лесоруба','Секира пограничья','Секира пепельного караула','Расколотый горизонт'],
 'weapon:hammer:2':['Тяжёлый молот пехотинца','Молот крепостного дозора','Молот железного бастиона','Гром последней битвы'],
 'weapon:bow:2':['Тисовый лук','Лук лесного дозора','Лук серого сокола','Стрела полуночи'],
 'weapon:staff:2':['Ясеневый посох','Посох лесного мудреца','Посох сумеречного оракула','Свет угасших звёзд'],
 'offhand:shield':['Щит дозорного','Щит пограничного караула','Щит железного бастиона','Последний оплот'],
 'offhand:grimoire':['Книга забытых знаний','Гримуар ночного книжника','Гримуар сумеречных печатей','Летопись безмолвия'],
 'offhand:orb':['Стеклянная сфера','Сфера лунного света','Сфера сумеречного круга','Око полуночи'],
 'offhand:holyTome':['Молитвенник послушника','Молитвенник хранителя свечей','Фолиант чистого пламени','Завет последней зари'],
 'offhand:ritualSkull':['Череп отступника','Череп ночного заклинателя','Череп погребального круга','Глас забытых мёртвых'],
 'ring:str':['Железный перстень','Перстень дозорного','Перстень железного бастиона','Печать непокорённых'],
 'ring:agi':['Медное кольцо','Кольцо следопыта','Кольцо серого сокола','Печать ночного следа'],
 'ring:int':['Перстень с аметистом','Перстень книжника','Перстень сумеречного оракула','Печать звёздной тайны'],
 'ring:sta':['Костяное кольцо','Кольцо стойкости','Кольцо пограничного караула','Печать несокрушимых'],
 'neck':['Медальон путника','Медальон лесного дозора','Амулет сумеречного бастиона','Сердце последней зари'],
 'back':['Дорожный плащ','Плащ ночного странника','Плащ серого ворона','Покров угасших звёзд']
};
export function equipmentNameKey(t){
 if(t.slot==='weapon')return 'weapon:'+t.weaponType+':'+t.hands;
 if(t.slot==='offhand')return ['sword','axe','dagger'].includes(t.weaponType)?'weapon:'+t.weaponType+':1':'offhand:'+t.weaponType;
 if(t.slot==='ring')return 'ring:'+(t.primary||'sta');
 if(t.armorType)return t.armorType+':'+t.slot;
 return t.slot;
}
export function equipmentCatalogName(t,quality){
 const name=catalog[equipmentNameKey(t)]?.[tiers.indexOf(quality)];
 return name?(t.slot==='offhand'&&['sword','axe','dagger'].includes(t.weaponType)?name+' (левая рука)':name):t.name;
}
export const EQUIPMENT_NAME_KEYS=Object.freeze(Object.keys(catalog));

const heads={
 'cloth:helmet':'Капюшон','cloth:shoulders':'Оплечье','cloth:armor':'Одеяние','cloth:hands':'Перчатки','cloth:waist':'Кушак','cloth:legs':'Штаны','cloth:boots':'Башмаки',
 'leather:helmet':'Кожаный капюшон','leather:shoulders':'Кожаные наплечники','leather:armor':'Куртка','leather:hands':'Кожаные перчатки','leather:waist':'Кожаный пояс','leather:legs':'Кожаные поножи','leather:boots':'Сапоги',
 'plate:helmet':'Стальной шлем','plate:shoulders':'Латные наплечники','plate:armor':'Кираса','plate:hands':'Латные рукавицы','plate:waist':'Кованый пояс','plate:legs':'Латные поножи','plate:boots':'Латные сапоги',
 'weapon:sword:1':'Меч','weapon:axe:1':'Топор','weapon:mace:1':'Булава','weapon:hammer:1':'Молот','weapon:dagger:1':'Кинжал',
 'weapon:sword:2':'Двуручный меч','weapon:axe:2':'Двуручная секира','weapon:hammer:2':'Двуручный молот','weapon:bow:2':'Лук','weapon:staff:2':'Посох',
 'offhand:shield':'Щит','offhand:grimoire':'Гримуар','offhand:orb':'Сфера','offhand:holyTome':'Фолиант','offhand:ritualSkull':'Ритуальный череп',
 'ring:str':'Перстень','ring:agi':'Кольцо','ring:int':'Перстень','ring:sta':'Кольцо','neck':'Амулет','back':'Плащ'
};
const statSuffix={str:'могущества',agi:'проворства',sta:'стойкости',int:'мудрости',atk:'натиска',def:'защиты',hp:'жизненной силы',crit:'точности',critDmg:'сокрушения',dodge:'уклонения',lifesteal:'кровавой жатвы',hpRegen:'исцеления'};
function nameFamily(t){
 if(t.armorType&&['cloth','leather','plate'].includes(t.armorType))return t.armorType;
 if(['staff','grimoire','orb','holyTome','ritualSkull'].includes(t.weaponType)||t.primary==='int')return 'magic';
 if(['dagger','bow'].includes(t.weaponType))return 'leather';
 if(t.weaponType)return 'plate';
 return 'general';
}
// Separate deterministic name stream: no calls to the combat/drop RNG.
function hash(s){let h=2166136261;for(const c of String(s)){h=Math.imul(h^c.charCodeAt(0),16777619);}return h>>>0;}
export function proceduralEquipmentName(t,quality,{seed='',stats={}}={}){
 const key=equipmentNameKey(t),head=heads[key],pool=NAME_DICTIONARY[quality]?.[nameFamily(t)];
 if(!head||!pool||!seed)return equipmentCatalogName(t,quality);
 const source=JSON.stringify([seed,key,quality]),pick=hash(source);
 // Preserve a small share of the previously approved catalog names.
 if(pick%8===0)return equipmentCatalogName(t,quality);
 const suffixes=Object.keys(statSuffix).filter(k=>Number(stats[k])>0);
 const suffix=quality!=='common'&&suffixes.length&&pick%5===0?statSuffix[suffixes[hash(source+'stat')%suffixes.length]]:pool[hash(source+'theme')%pool.length];
 return head+' '+suffix+(t.slot==='offhand'&&['sword','axe','dagger'].includes(t.weaponType)?' (левая рука)':'');
}
