// Resolves only approved asset paths; never derives paths from procedural names.
import {swampLootIconPath,swampLootFallbackPath} from '../js/swamp-loot-icons.mjs';
const root=new URL('../assets/items/',import.meta.url);
const armors=['cloth','leather','plate'],slots=['helmet','shoulders','armor','hands','waist','legs','boots'];
const weapons=new Set(['sword_1','axe_1','mace_1','hammer_1','dagger_1','sword_2','axe_2','hammer_2','bow_2','staff_2']);
const offhands=['shield','grimoire','orb','holyTome','ritualSkull'];
const junk=['wolf_fur','broken_boar_tusk','chitin','bear_fur','torn_pouch','scrap_metal','torn_cloth','broken_arrow'];
export const ICON_COLORS=Object.freeze({poor:'#888888',common:'#ffffff',uncommon:'#1eff00',rare:'#0070dd',epic:'#a335ee',legendary:'#ff8000'});
function legacyIconPath(item){
 if(!item)return null;
 const key=item.materialKey||item.key||item.id;
 if(item.kind==='junk'||item.quality==='poor'){
  const id=String(item.id||item.itemId||'').replace(/^junk_/,'');
  return junk.includes(id)?'junk/'+id+'.png':null;
 }
 if(key==='wolf_pelt'||key==='boar_tusk')return 'trophies/'+key+'.png';
 if(key==='potions'||key==='rejuvenationPotions')return 'consumables/'+key+'.png';
 if(key==='gold'||item.type==='gold')return 'currency/gold.png';
 const slot=item.slot;
 if(armors.includes(item.armorType)&&slots.includes(slot))return item.armorType+'/'+slot+'.png';
 if(slot==='weapon'||slot==='offhand'){
  if(slot==='offhand'&&offhands.includes(item.weaponType))return 'offhand/'+item.weaponType+'.png';
  const w=item.weaponType+'_'+(item.hands||(slot==='offhand'?1:0));
  return weapons.has(w)?'weapons/'+w+'.png':null;
 }
 if(slot==='ring'){
  const primary=['str','agi','int','sta'].includes(item.primary)?item.primary:['str','agi','int','sta'].sort((a,b)=>(Number(item[b])||0)-(Number(item[a])||0))[0];
  return 'accessories/ring_'+primary+'.png';
 }
 if(slot==='neck'||slot==='back')return 'accessories/'+slot+'.png';
 return null;
}
// Cosmetic only. Each family has 3 or 4 new drawings; project the saved ID
// to one of them so the same item keeps its appearance across every screen.
export function iconPath(item){return swampLootIconPath(item)||legacyIconPath(item);}
const equipmentQualities=new Set(['common','uncommon','rare','epic','legendary']);
export function equipmentIconPath(item){
 if(!item||!equipmentQualities.has(item.quality||item.rarity))return null;
 const seed=item.iconSeed||item.id;
 if(typeof seed!=='string'||!seed)return null;
 const path=iconPath(item);
 if(!path||!/^(cloth|leather|plate|weapons|offhand|accessories)\//.test(path))return null;
 const count=/^(cloth|leather|plate)\//.test(path)||['accessories/back.png','accessories/neck.png','offhand/shield.png'].includes(path)?4:3;
 let hash=2166136261;
 for(let i=0;i<seed.length;i++)hash=Math.imul(hash^seed.charCodeAt(i),16777619);
 // Avalanche the low bits so sequential IDs don't cycle through small families.
 hash=Math.imul(hash^(hash>>>16),0x7feb352d);
 hash=Math.imul(hash^(hash>>>15),0x846ca68b);
 const variant=((hash^(hash>>>16))>>>0)%count+1;
 return 'equipment-v2/'+path.slice(0,-4)+'-'+variant+'.png';
}
export function legacyItemIconUrl(item){const path=swampLootFallbackPath(item)||legacyIconPath(item);return path?new URL(path,root).href:null;}
export function itemIconUrl(item){const path=swampLootIconPath(item)||equipmentIconPath(item);return path?new URL(path,root).href:legacyItemIconUrl(item);}
export function lootIconItem(entry){return entry?.item||{key:entry?.type==='gold'?'gold':entry?.type==='potion'?'potions':entry?.key,type:entry?.type,quality:entry?.rarity};}
export function iconColor(item){return ICON_COLORS[item?.quality||item?.rarity]||'#555555';}
export function addItemIcon(host,item,{size='100%',fallback='',replace=true,onMissing=null}={}){
 const src=itemIconUrl(item);if(!src)return false;
 const img=document.createElement('img');img.className='noctaris-item-icon';img.src=src;img.alt='';img.draggable=false;
 img.style.cssText='display:block;width:'+size+';height:'+size+';aspect-ratio:1;object-fit:contain;image-rendering:pixelated;box-sizing:border-box;border:1px solid '+iconColor(item)+';border-radius:0;flex-shrink:0;background:#090909';
 const legacy=legacyItemIconUrl(item);
 img.addEventListener('error',()=>{
  if(legacy&&img.src!==legacy){img.src=legacy;return;}
  if(replace){host.textContent=fallback;if(!fallback&&host.tagName==='SPAN')host.remove();}
  else img.remove();
  onMissing?.();
 });
 if(replace)host.replaceChildren(img);else host.prepend(img);
 return true;
}

// A single static atlas of 12 painted cells in 4 columns × 3 rows.
const emptySlots=Object.freeze(['helmet','neck','shoulders','back','armor','hands','waist','legs','boots','weapon','offhand','ring']);
const emptySlotArt=new URL('empty-slots-v1.png',root).href.replaceAll("'",'%27').replaceAll('"','%22').replaceAll('&','&amp;');
export function emptyEquipmentIcon(slot){
 const index=emptySlots.indexOf(slot);
 if(index<0)return '';
 const x=index%4*100/3,y=Math.floor(index/4)*50;
 return '<span class="noctaris-empty-slot" data-empty-slot="'+slot+'" aria-hidden="true" style="background:url('+emptySlotArt+') '+x+'% '+y+'%/400% 300% no-repeat;image-rendering:pixelated"></span>';
}
