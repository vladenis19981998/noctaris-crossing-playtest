// The only Swamp file names resolved from item data are this fixed allowlist.
// Item keys and instance IDs never become path segments.
const base='swamp/';
const catalog=Object.freeze({
 'swamp-leech-sac':['leech-sac','Железа топкой пиявки','Трофей топкой пиявки.'],
 'swamp-drowned-rag':['drowned-rag','Лоскут плаща утопленника','Вымокший лоскут, снятый с утопленника.'],
 'swamp-witch-thread':['witch-thread','Нить болотной ведьмы','Нить из болотного оберега.'],
 'swamp-seal-fragment':['seal-fragment','Осколок болотной печати','Осколок древней каменной печати.'],
 'swamp-reed':['reed-bundle','Крепкий болотный тростник','Крепкие стебли, которые годятся для переправы.'],
 'swamp-reed-arrowhead':['reed-arrowhead','Тростниковый наконечник','Наконечник стрелы тростникового стрелка.'],
 'swamp-riveted-scale':['riveted-scale','Клёпаная чешуйка','Клёпаная деталь доспеха щитоносца топей.'],
 'swamp-herb-bundle':['herb-bundle','Пучок болотных трав','Связка трав болотного знахаря.'],
 'swamp-stalker-token':['stalker-token','Жетон лазутчика','Потёртый знак камышового лазутчика.']
});
const gear=Object.freeze({
 'reed-ring':'reed-ring',
 'keeper-talisman':'keeper-talisman',
 'quiet-mantle':'quiet-mantle',
 'flooded-bell-ring':'flooded-bell-ring',
 'seals-talisman':'seals-talisman'
});
const has=(o,k)=>typeof k==='string'&&Object.hasOwn(o,k);
const clean=id=>typeof id==='string'&&/^[a-z0-9_-]{1,240}$/.test(id);
const generic=base+'marsh-pouch.png';
const pathFor=file=>base+file+'.png';
const materialKey=o=>o?.materialKey||o?.key||(o?.kind==='material'||o?.type==='material'?o.id:null);
export const SWAMP_MATERIAL_INFO=Object.freeze(Object.fromEntries(Object.entries(catalog).map(([k,[file,name,description]])=>[
 k,Object.freeze({name,description,path:pathFor(file)})
])));
export function getSwampMaterialInfo(key){return has(SWAMP_MATERIAL_INFO,key)?SWAMP_MATERIAL_INFO[key]:null;}
function itemOrigin(item){
 if(!item||typeof item!=='object')return null;
 const key=materialKey(item);
 // Metal/style flags on an item never override the material key if supplied.
 if(has(catalog,key))return ['material',pathFor(catalog[key][0])];
 if(has(gear,item.templateId))return ['gear',pathFor(gear[item.templateId])];
 if(has(gear,item.id))return ['gear',pathFor(gear[item.id])];
 // Existing read-only inventory projection may provide only a saved instance
 // ID. Other regions cannot associate with an item by a matching suffix.
 if(clean(item.id)&&item.id.startsWith('swamp-')&&['ring','neck','back'].includes(item.slot)){
  const known=Object.keys(gear).find(id=>item.id.endsWith('-'+id));
  if(known)return ['gear',pathFor(gear[known])];
 }
 // Only explicit material-context keys may use the generic Swamp art.
 // Do not intercept gold/consumables/equipment, which already have native icons.
 const materialContext=item.kind==='material'||item.type==='material'||
   (!item.kind&&!item.type&&!item.slot&&key===item.key);
 if(materialContext&&clean(key)&&key.startsWith('swamp-'))return ['generic',generic];
 return null;
}
export function swampLootIconPath(item){return itemOrigin(item)?.[1]||null;}
export function swampLootFallbackPath(item){return itemOrigin(item)?.[0]==='material'?generic:null;}
