import {pixelIcon} from './icons.mjs?v=9';

export const MAGE_PORTRAIT_URL=new URL('../assets/heroes/archmage-v13-pixel/portrait.webp',import.meta.url).href;

export const WARRIOR_PORTRAIT_URL=new URL('../assets/heroes/starter-warrior-pixel/portrait.webp?v=lion-v1',import.meta.url).href;
export const ROGUE_PORTRAIT_URL=new URL('../assets/heroes/pixel-rogue-native/portrait.webp',import.meta.url).href;
export const PALADIN_PORTRAIT_URL=new URL('../assets/heroes/paladin-pixel/portrait.webp',import.meta.url).href;
const nativePortraits=new Map([['warrior',WARRIOR_PORTRAIT_URL],['mage',MAGE_PORTRAIT_URL],['rogue',ROGUE_PORTRAIT_URL],['paladin',PALADIN_PORTRAIT_URL]]);

// Reuse the map's existing icon sizing and let dialogue medallions use their full aperture.
export function setHeroPortrait(slot,classId,{compact=false}={}){
 const native=nativePortraits.get(classId);
 if(!native){
  slot.innerHTML=pixelIcon(classId);
  return;
 }
 const portrait=slot.ownerDocument.createElement('img');
 portrait.className=(classId==='rogue'?'rogue-portrait':'warrior-portrait')+(compact?' pixel-icon':'');
 portrait.src=native;
 portrait.alt='';
 portrait.draggable=false;
 portrait.style.cssText='display:block;object-fit:cover;min-width:0;min-height:0;'+
   (compact?'border-radius:50%;':'width:100%;height:100%;border-radius:inherit;')+'image-rendering:pixelated;';
 portrait.addEventListener('error',()=>{
  if(portrait.parentNode===slot)slot.innerHTML=pixelIcon(classId);
 },{once:true});
 slot.replaceChildren(portrait);
}
