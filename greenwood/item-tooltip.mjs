import {addItemIcon} from './item-icons.mjs?v=classic-items-1';
import {QUALITY,CLASSES,equipRestriction} from './item-rules.mjs';
import {equipmentPrice} from './merchant.mjs';
const rarityNames={poor:'Мусор',common:'Обычный',uncommon:'Необычный',rare:'Редкий',epic:'Эпический',legendary:'Легендарный'};
const classNames={warrior:'Воин',paladin:'Паладин',berserker:'Берсеркер',rogue:'Разбойница',hunter:'Охотник',mage:'Маг',priest:'Жрец',necromancer:'Некромант'};
const slots={helmet:'Голова',neck:'Амулет',shoulders:'Плечи',back:'Плащ',armor:'Нагрудник',hands:'Перчатки',waist:'Пояс',legs:'Поножи',boots:'Обувь',weapon:'Оружие',offhand:'Вторая рука',ring:'Кольцо'};
const types={cloth:'Ткань',leather:'Кожа',plate:'Латы',sword:'Меч',axe:'Топор',mace:'Булава',hammer:'Молот',dagger:'Кинжал',staff:'Посох',bow:'Лук',shield:'Щит',grimoire:'Гримуар',orb:'Сфера',holyTome:'Священный том',ritualSkull:'Ритуальный череп'};
const reasons={level:'Недостаточный уровень',class:'Недоступно классу',armor_type:'Неподходящий тип брони',weapon_type:'Недоступное оружие',offhand_type:'Недоступная вторая рука',two_handed:'Обе руки заняты двуручным оружием',not_equippable:'Нельзя экипировать'};
const stats=[['atk','Атака'],['def','Защита'],['hp','Здоровье'],['str','Сила'],['agi','Ловкость'],['sta','Выносливость'],['int','Интеллект'],['crit','Шанс крита','%'],['critDmg','Критический урон','%'],['dodge','Уклонение','%'],['lifesteal','Вампиризм','%'],['hpRegen','Регенерация здоровья']];
export function itemTooltipData(item,{player,compare=true,price}={}){
 const quality=item.quality||item.rarity, junk=item.kind==='junk'||quality==='poor',lines=[];
 const add=(text,tone='')=>lines.push({text,tone});
 add(rarityNames[quality]||'Предмет');
 if(Number.isFinite(item.level))add('Уровень предмета: '+item.level);
 const type=[slots[item.slot],types[item.armorType||item.weaponType],item.hands===2?'Двуручное':item.hands===1?'Одноручное':null].filter(Boolean).join(' · ');
 if(type)add(type);
 if(item.count>0)add('Количество: '+item.count);
 for(const [key,label,unit=''] of stats){const n=item[key];if(Number.isFinite(n)&&n!==0)add(label+': '+(n>0?'+':'')+n+unit,n>0?'good':'bad');}
 if(!junk&&item.quality&&Number.isSafeInteger(item.level)){
  const allowed=Object.keys(CLASSES).filter(classId=>!equipRestriction(item,{classId,level:item.level}));
  if(allowed.length&&allowed.length<Object.keys(CLASSES).length)add('Классы: '+allowed.map(c=>classNames[c]).join(', '));
  add('Требуется уровень '+item.level,player&&player.level<item.level?'bad':'');
  if(player){const reason=equipRestriction(item,{classId:player.class,level:player.level},player.equipment);if(reason)add(reasons[reason]||'Нельзя экипировать','bad');}
 }
 if(!junk&&compare&&player?.equipment?.[item.slot]&&player.equipment[item.slot]!==item){
  const current=player.equipment[item.slot];
  if(!item.id||item.id!==current.id){
   add('Сравнение: '+current.name);
   for(const [key,label,unit=''] of stats){const delta=(Number(item[key])||0)-(Number(current[key])||0);if(delta)add(label+': '+(delta>0?'+':'')+Number(delta.toFixed(2))+unit,delta>0?'good':'bad');}
   if(item.slot==='weapon'&&item.hands===2&&player.equipment.offhand)add('При надевании снимается предмет второй руки','bad');
  }
 }
 if(price==null){try{price=junk?item.vendorPrice*(item.count||1):Math.max(1,Math.floor(equipmentPrice(item)*.25));}catch{}}
 if(Number.isFinite(price))add('Цена продажи: '+price+' ◉');
 return {name:item.name||'Предмет',color:QUALITY[quality]?.color||(quality==='legendary'?'#ff8000':'#eee'),lines};
}
let tip=null,active=null;
export function hideItemTooltip(){tip?.remove();tip=null;active=null;}
export function showItemTooltip(anchor,item,options={}){
 if(!anchor||!item||!anchor.isConnected)return;
 hideItemTooltip();active=anchor;
 const data=itemTooltipData(item,options),el=document.createElement('div');tip=el;el.id='noctaris-item-tooltip';el.setAttribute('role','tooltip');
 el.style.cssText='position:fixed;z-index:2147483647;pointer-events:none;background:#171511;color:#e8dcc5;border:1px solid '+data.color+';border-radius:5px;padding:10px 12px;box-shadow:0 4px 18px #000b;font:13px/1.35 Georgia,serif;width:max-content;max-width:min(320px,calc(100vw - 24px));max-height:calc(100vh - 16px);overflow:hidden;box-sizing:border-box;text-align:left;';
 const name=document.createElement('strong');name.textContent=data.name;name.style.cssText='display:block;font-size:15px;margin-bottom:5px;color:'+data.color;el.append(name);
 const art=document.createElement('span');art.style.cssText='float:left;width:36px;height:36px;margin:0 7px 4px 0';if(addItemIcon(art,item,{fallback:''}))el.prepend(art);
 for(const line of data.lines){const row=document.createElement('div');row.textContent=line.text;if(line.tone)row.style.color=line.tone==='good'?'#64e480':'#ff7777';el.append(row);}
 document.body.append(el);
 const r=anchor.getBoundingClientRect(),w=el.offsetWidth,h=el.offsetHeight;
 el.style.left=Math.max(8,Math.min(innerWidth-w-8,r.left))+'px';el.style.top=Math.max(8,Math.min(innerHeight-h-8,r.bottom+8+h<=innerHeight?r.bottom+8:r.top-h-8))+'px';
}
export function bindItemTooltip(anchor,item,options={}){
 if(!anchor||!item)return;
 anchor.removeAttribute('title');
 anchor.style.userSelect='none';anchor.style.webkitUserSelect='none';anchor.style.webkitTouchCallout='none';
 let timer=null,start=null,held=false;
 const cancel=()=>{clearTimeout(timer);timer=null;start=null;};
 anchor.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')showItemTooltip(anchor,item,options);});
 anchor.addEventListener('pointerleave',e=>{cancel();if(e.pointerType==='mouse'&&active===anchor)hideItemTooltip();});
 anchor.addEventListener('pointerdown',e=>{held=false;cancel();if(e.pointerType==='mouse')return;start=[e.clientX,e.clientY];timer=setTimeout(()=>{held=true;showItemTooltip(anchor,item,options);},400);});
 anchor.addEventListener('pointermove',e=>{if(start&&Math.hypot(e.clientX-start[0],e.clientY-start[1])>10)cancel();});
 anchor.addEventListener('pointerup',cancel);anchor.addEventListener('pointercancel',cancel);
 anchor.addEventListener('contextmenu',e=>{e.preventDefault();});
 anchor.addEventListener('selectstart',e=>e.preventDefault());
 anchor.addEventListener('click',e=>{if(held){e.preventDefault();e.stopImmediatePropagation();held=false;return;}if(options.tap){showItemTooltip(anchor,item,options);}else hideItemTooltip();},true);
}
if(typeof document!=='undefined'){
 const editable=e=>e.target instanceof Element&&!!e.target.closest('input,textarea,select,[contenteditable="true"]');
 document.addEventListener('contextmenu',e=>{if(!editable(e))e.preventDefault();},true);
 document.addEventListener('selectstart',e=>{if(!editable(e))e.preventDefault();},true);
 document.addEventListener('pointerdown',e=>{if(active&&!active.contains(e.target))hideItemTooltip();},true);
 document.addEventListener('keydown',e=>{if(e.key==='Escape')hideItemTooltip();});
 window.addEventListener('resize',hideItemTooltip);
}
