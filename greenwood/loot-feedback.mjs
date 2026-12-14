import {ICON_COLORS,addItemIcon,lootIconItem} from './item-icons.mjs?v=classic-items-1';
const ranks=['poor','common','uncommon','rare','epic','legendary'];
export const LOOT_COLORS=Object.freeze({...ICON_COLORS,currency:'#e7bf62'});
export function lootQuality(e){
 if(e?.type==='gold')return 'currency';
 if(e?.type==='junk')return 'poor';
 const q=e?.item?.quality||e?.item?.rarity||e?.rarity;
 return ranks.includes(q)?q:'common';
}
export function bestLootQuality(entries=[]){
 let best='currency';
 for(const e of entries){if(e.claimed)continue;const q=lootQuality(e);if(ranks.indexOf(q)>ranks.indexOf(best))best=q;}
 return best;
}
export function summarizePickup(entries=[]){
 const equipment=entries.filter(e=>e.type==='equipment'&&e.item);
 const gold=entries.filter(e=>e.type==='gold').reduce((n,e)=>n+(Number(e.amount)||0),0);
 const other=entries.filter(e=>e.type!=='equipment'&&e.type!=='gold');
 const ordered=[...equipment].sort((a,b)=>ranks.indexOf(lootQuality(b))-ranks.indexOf(lootQuality(a)));
 const sound=equipment.length?'loot-'+lootQuality(ordered[0]):other.length?'loot-item':gold?'loot-gold':null;
 const rows=ordered.map(e=>({label:e.item.name,quality:lootQuality(e),item:e.item}));
 if(gold)rows.push({label:'+'+gold+' золота',quality:'currency',item:{key:'gold'}});
 for(const e of other)rows.push({label:(e.item?.name||e.name||'Предмет')+(e.amount>1&&!String(e.name).includes('×')?' ×'+e.amount:''),quality:lootQuality(e),item:lootIconItem(e)});
 return {rows,sound};
}
export const LOOT_CHIMES=Object.freeze({
 'loot-gold':[880,1320,1760], 'loot-item':[420,620], 'loot-common':[440,660],
 'loot-uncommon':[440,554,660], 'loot-rare':[440,554,740,880],
 'loot-epic':[330,440,523,659,880], 'loot-legendary':[330,440,554,659,880,1100],
 'loot-poor':[350,450]
});
export const LOOT_TOAST_MS=2000;
let timer=null,host=null,gesture=null,expiresAt=0;
function hideLootToast(){if(host)host.hidden=true;resetSwipe();}
function scheduleLootHide(delay){clearTimeout(timer);timer=setTimeout(hideLootToast,delay);}
function resetSwipe(){gesture=null;if(host){host.style.transition='';host.style.transform='';host.style.opacity='';}}
function bindSwipe(el){
 el.addEventListener('pointerdown',e=>{if(e.isPrimary===false||(e.pointerType==='mouse'&&e.button!==0))return;gesture={id:e.pointerId,x:e.clientX,y:e.clientY,dx:0};try{el.setPointerCapture(e.pointerId);}catch{}el.style.animation='none';el.style.transition='none';});
 el.addEventListener('pointermove',e=>{if(gesture?.id!==e.pointerId)return;gesture.dx=Math.max(0,gesture.x-e.clientX);el.style.transform='translateX(calc(-50% - '+gesture.dx+'px))';el.style.opacity=String(Math.max(.2,1-gesture.dx/250));});
 const end=e=>{if(gesture?.id!==e.pointerId)return;const dismiss=e.type==='pointerup'&&gesture.dx>=Math.min(48,el.offsetWidth*.22)&&gesture.dx>Math.abs(e.clientY-gesture.y);gesture=null;el.style.transition='transform .18s ease, opacity .18s ease';el.style.transform=dismiss?'translateX(-100vw)':'';el.style.opacity=dismiss?'0':'';if(dismiss)scheduleLootHide(Math.max(0,Math.min(190,expiresAt-performance.now())));};
 el.addEventListener('pointerup',end);el.addEventListener('pointercancel',end);
}
function announce(rows,{title='Получено',effects=true,epic=false}={}){
 if(typeof document==='undefined'||!rows.length)return;
 if(!host||!host.isConnected){
  host=document.createElement('div');host.id='noctaris-loot-feedback';host.setAttribute('role','status');host.setAttribute('aria-live','polite');document.body.append(host);bindSwipe(host);
 }
 clearTimeout(timer);resetSwipe();host.style.animation='';
 host.classList.toggle('loot-fx',effects);host.classList.toggle('loot-epic',epic&&effects);
 const heading=document.createElement('strong');heading.textContent=title;host.replaceChildren(heading);
 for(const row of rows.slice(0,4)){
  const line=document.createElement('div');line.className='loot-feedback-row';line.style.color=LOOT_COLORS[row.quality]||LOOT_COLORS.common;
  const art=document.createElement('span');art.className='loot-feedback-art';art.textContent='◆';addItemIcon(art,row.item,{fallback:'◆'});
  const name=document.createElement('span');name.textContent=row.label;line.append(art,name);host.append(line);
 }
 if(rows.length>4){const extra=document.createElement('small');extra.textContent='Ещё предметов: '+(rows.length-4);host.append(extra);}
 host.hidden=false;
 expiresAt=performance.now()+LOOT_TOAST_MS;
 scheduleLootHide(LOOT_TOAST_MS);
}
export function showLootPickup(entries,options={}){
 const {rows,sound}=summarizePickup(entries);
 announce(rows,{...options,epic:rows.some(r=>r.quality==='epic'||r.quality==='legendary')});
 return sound;
}
export function showEpicDiscovery(entries,options={}){
 const e=entries.find(x=>!x.claimed&&x.type==='equipment'&&['epic','legendary'].includes(lootQuality(x)));
 if(!e||options.effects===false)return;
 announce([{label:e.item.name,quality:lootQuality(e),item:e.item}],{title:lootQuality(e)==='epic'?'Эпическая находка!':'Легендарная находка!',epic:true});
}
