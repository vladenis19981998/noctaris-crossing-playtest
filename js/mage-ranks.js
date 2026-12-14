((root)=>{
'use strict';
// Each card is a single explicit rule. No card modifies another class.
const names={fire:'Огненный шар',frost:'Кольцо льда',shatter:'Ледяной раскол',lightning:'Небесная молния',seal:'Огненная печать',shield:'Магический щит',surge:'Прилив маны',staff:'Заряд посоха',all:'Магия'};
const icons={fire:'flame',frost:'frost',shatter:'frost',lightning:'storm',seal:'seal',shield:'defense',surge:'mana',staff:'staff',all:'mana'};
const mod=(key,value,when)=>({key,value,when});
const proc=(event,kind,value,key='',delay=0)=>({event,kind,value,key,delay});
const rows=[
 // Fireball (8)
 ['hot_core','Жаркое пламя','common','fire','Огненный шар наносит на 8% больше урона.',mod('damage:fire',.08)],
 ['ember_fuel','Бережное пламя','common','fire','Огненный шар требует на 3 маны меньше.',mod('cost:fire',3)],
 ['flame_memory','Быстрое повторение','common','fire','Огненный шар можно применить снова на 0,5 с раньше.',mod('cd:fire',500)],
 ['quick_ignition','Быстрый огненный шар','rare','fire','Подготовка Огненного шара занимает на 0,12 с меньше.',mod('cast:fire',120)],
 ['last_embers','Последние угли','rare','fire','Огненный шар наносит на 14% больше урона врагу, у которого осталось не более 30% здоровья.',mod('damage:fire',.14,'targetLow')],
 ['cold_fire','Ледяное пламя','epic','fire','Огненный шар наносит на 16% больше урона, если начать заклинание, пока враг скован льдом.',mod('damage:fire',.16,'rooted')],
 ['fire_echo','Обратная искра','rare','fire','Если враг не заблокировал Огненный шар, маг восстанавливает 4 маны.',proc('fireHit','mana',4)],
 ['white_flame','Белое пламя','epic','fire','Огненный шар наносит на 18% больше урона главарям.',mod('damage:fire',.18,'boss')],
 // Frost Ring / Shatter (8)
 ['bitter_ring','Колючий иней','common','frost','Кольцо льда наносит на 9% больше урона.',mod('damage:frost',.09)],
 ['thin_ice','Тонкий лёд','common','frost','Кольцо льда требует на 3 маны меньше.',mod('cost:frost',3)],
 ['winter_clock','Скорое кольцо','common','frost','Кольцо льда можно применить снова на 0,6 с раньше.',mod('cd:frost',600)],
 ['deep_frost','Крепкий лёд','rare','frost','Кольцо льда удерживает врага на месте на 0,3 с дольше.',mod('root',300)],
 ['sharpened_crust','Острые осколки','rare','shatter','Ледяной раскол наносит на 12% больше урона.',mod('damage:shatter',.12)],
 ['splinter_feed','Сила осколков','rare','shatter','Маг восстанавливает 5 маны, когда разбивает лёд под врагом.',proc('shatterHit','mana',5)],
 ['frostguard','Иней на щите','rare','frost','Щит поглощает ещё 7% урона, полученного от врага, скованного льдом.',mod('shieldAbsorb',.07,'rooted')],
 ['blue_kindling','Огонь изо льда','epic','shatter','После Ледяного раскола Огненный шар будет готов на 0,7 с раньше.',proc('shatterHit','refund',700,'fire')],
 // Lightning (7)
 ['charged_air','Грозовой воздух','common','lightning','Молния наносит на 9% больше урона.',mod('damage:lightning',.09)],
 ['copper_focus','Медный проводник','common','lightning','Молния требует на 4 маны меньше.',mod('cost:lightning',4)],
 ['storm_clock','Скорая гроза','common','lightning','Молнию можно призвать снова на 0,8 с раньше.',mod('cd:lightning',800)],
 ['ringing_shock','Гулкий разряд','rare','lightning','Молния оглушает врага на 0,18 с дольше.',mod('lightningStun',180)],
 ['take_the_charge','Пойманная молния','epic','lightning','Если молния прерывает подготовку вражеского удара, маг восстанавливает 7 маны.',proc('lightningInterrupt','mana',7)],
 ['opening_bolt','Первый гром','rare','lightning','Молния наносит на 15% больше урона врагу, у которого осталось не меньше 75% здоровья.',mod('damage:lightning',.15,'targetHigh')],
 ['spark_in_rune','Искра в печати','epic','lightning','Если молния прерывает вражеский удар, Огненная печать будет готова на 1,2 с раньше.',proc('lightningInterrupt','refund',1200,'seal')],
 // Fire Seal (7)
 ['short_fuse','Быстрая печать','common','seal','Огненная печать начинает реагировать на врагов на 0,12 с раньше.',mod('sealArm',120)],
 ['wide_sigil','Широкая печать','common','seal','Печать улавливает приближение врага на 15% дальше.',mod('sealRadius',.15)],
 ['lasting_mark','Долгая печать','common','seal','Огненная печать остаётся на земле на 1,25 с дольше.',mod('sealLife',1250)],
 ['rising_flame','Взрывная печать','rare','seal','Огненная печать наносит на 12% больше урона.',mod('damage:seal',.12)],
 ['cheap_sigil','Бережная печать','common','seal','Огненная печать требует на 4 маны меньше.',mod('cost:seal',4)],
 ['steam_column','Столб пара','epic','seal','Огненная печать наносит на 16% больше урона врагу, скованному льдом.',mod('damage:seal',.16,'rooted')],
 ['salvage_embers','Остывшие угли','rare','seal','Если печать исчезает, не сработав, маг восстанавливает 7 маны.',proc('sealExpire','mana',7)],
 // Shield and survival (7)
 ['tight_weave','Бережный щит','common','shield','Пока маг держит щит, он тратит на 10% меньше маны.',mod('shieldDrain',.10)],
 ['thick_barrier','Крепкий щит','common','shield','Щит поглощает ещё 5% полученного урона.',mod('shieldAbsorb',.05)],
 ['last_barrier','Последняя преграда','epic','shield','Если у мага осталось не более 30% здоровья, щит поглощает ещё 8% полученного урона.',mod('shieldAbsorb',.08,'heroLow')],
 ['shield_siphon','Сбор осколков','rare','shield','Удар, остановленный щитом восстанавливает 4 маны. Не чаще раза в 3 с.',proc('shieldBlock','mana',4,'',3000)],
 ['mending_ward','Целительный щит','epic','shield','Удар, остановленный щитом восстанавливает 3% от полного запаса здоровья. Не чаще раза в 5,5 с.',proc('shieldBlock','heal',.03,'',5500)],
 ['steady_mind','Ясная голова','rare','all','Маг приходит в себя после оглушения на 0,18 с раньше.',mod('heroStun',180)],
 ['braced_robe','Защита от сильных ударов','common','all','Тяжёлые атаки врагов наносят магу на 5% меньше урона.',mod('incomingHeavy',.05)],
 // Mana and channeling (7)
 ['full_stream','Полный поток','rare','surge','Каждую секунду Прилив восстанавливает дополнительно 1,25% от полного запаса маны.',mod('surgeRate',.0125)],
 ['hasty_stream','Скорый прилив','common','surge','Прилив маны можно применить снова на 2 с раньше.',mod('cd:surge',2000)],
 ['deep_reserve','Подземный источник','common','all','В бою маг восстанавливает дополнительно 0,45 маны в секунду.',mod('manaRegen',.45)],
 ['last_reserves','Последние запасы','common','all','При запасе маны не выше 30% атакующие заклинания требуют на 2 маны меньше.',mod('cost:*',2,'manaLow')],
 ['battle_spark','Собрать искру','common','all','Победа над врагом восстанавливает 4 маны.',proc('kill','mana',4)],
 ['balm_stream','Целительный прилив','epic','surge','Если удерживать Прилив маны все 3 с, маг восстановит 3% от полного запаса здоровья.',proc('surgeComplete','heal',.03)],
 ['warm_stream','Тёплый поток','rare','surge','Если удерживать Прилив маны до конца, Огненный шар будет готов на 0,6 с раньше.',proc('surgeComplete','refund',600,'fire')],
 // Staff (6)
 ['firm_staff','Твёрдая рука','common','staff','Заряды посоха наносят на 7% больше урона.',mod('damage:staff',.07)],
 ['staff_focus','Точный заряд','common','staff','Вероятность усиленного попадания посохом выше на 3 процентных пункта.',mod('staffCrit',3)],
 ['long_arc','Дальняя дуга','rare','staff','Заряд посоха наносит на 11% больше урона далёкому врагу.',mod('damage:staff',.11,'far')],
 ['staff_echo','Эхо сильного удара','rare','staff','Усиленное попадание посохом восстанавливает 3 маны. Не чаще раза в 2,5 с.',proc('staffCritHit','mana',3,'',2500)],
 ['third_charge','Третий заряд','rare','staff','Каждое третье незаблокированное попадание посохом восстанавливает 4 маны.',proc('staffThird','mana',4)],
 ['stun_conductor','Удар по оглушённому','rare','staff','Заряд посоха наносит на 13% больше урона оглушённому врагу.',mod('damage:staff',.13,'stunned')]
];
const cards=Object.freeze(rows.map(([id,name,rarity,school,desc,rule])=>Object.freeze({id:'mr_'+id,name,rarity,school,label:names[school],desc,icon:icons[school],class:'mage',rule:Object.freeze(rule)})));
const byId=new Map(cards.map(x=>[x.id,x]));
const active=p=>p?.class==='mage'?(p.battleAbilities||[]).map(x=>byId.get(x?.id)).filter(Boolean):[];
function choices(p,rarity,rand=Math.random){
 const taken=new Set(active(p).map(x=>x.id)),left=cards.filter(x=>!taken.has(x.id));
 const pick=[],match=left.filter(x=>x.rarity===rarity);
 for(const bag of [match,left]){
  while(pick.length<3&&bag.length){
   const item=bag.splice(Math.min(bag.length-1,Math.floor(rand()*bag.length)),1)[0];
   if(!pick.includes(item))pick.push(item);
  }
 }
 return pick;
}
const matches=(w,c)=>!w||!!c?.[w];
function value(p,key,ctx){
 return active(p).reduce((sum,a)=>a.rule.key===key&&matches(a.rule.when,ctx)?sum+a.rule.value:sum,0);
}
function damage(p,key,raw,ctx){return raw*(1+Math.min(.24,value(p,'damage:'+key,ctx)));}
function cost(p,key,raw){
 return Math.max(1,raw-Math.min(Math.floor(raw*.20),value(p,'cost:'+key)+value(p,'cost:*',{manaLow:p?.mana<=p?.maxMana*.30})));
}
function cooldown(p,key,raw){return raw-Math.min(raw*.20,value(p,'cd:'+key));}
const timers=new WeakMap();
const cooldownKeys={fire:'skillCooldownUntil',seal:'fireSealUntil'};
function event(p,name,now=Date.now()){
 if(p?.class!=='mage'||p.hp<=0)return {mana:0,hp:0};
 const beforeMana=p.mana,beforeHp=p.hp;
 const activeCards=active(p);
 if(!activeCards.length)return {mana:0,hp:0};
 let state=timers.get(p);if(!state){state={at:new Map(),staff:0};timers.set(p,state);}
 const third=name==='staffHit'&&++state.staff%3===0;
 for(const {id,rule:r} of activeCards){
  if(!(r.event===name||(third&&r.event==='staffThird'))||now<(state.at.get(id)||0))continue;
  if(r.delay)state.at.set(id,now+r.delay);
  if(r.kind==='mana')p.mana=Math.min(p.maxMana,p.mana+r.value);
  if(r.kind==='heal')p.hp=Math.min(p.maxHp,p.hp+Math.max(1,Math.floor(p.maxHp*r.value)));
  if(r.kind==='refund'){
   const k=cooldownKeys[r.key];
   if(k&&p[k]>now)p[k]=Math.max(now,p[k]-r.value);
  }
 }
 return {mana:p.mana-beforeMana,hp:p.hp-beforeHp};
}
function reset(p){if(p&&typeof p==='object')timers.delete(p);}
function reconcile(run){
 const p=run?.player;if(p?.class!=='mage')return 0;
 const prior=p.battleAbilities||[];
 const next=active(p).filter((x,i,a)=>a.indexOf(x)===i);
 // An old generic card was already earned; give its choice back once.
 const old=prior.filter(x=>x?.id&&!String(x.id).startsWith('mr_')).length;
 p.battleAbilities=next;
 if(old)run.pendingAbilityChoices=(run.pendingAbilityChoices||0)+old;
 if(run.abilityChoices?.some(x=>!byId.has(x.id)))run.abilityChoices=[];
 return old;
}
// Display numbers directly from the rules so balance changes cannot leave stale labels.
const rankNumber=new Intl.NumberFormat('ru-RU',{maximumFractionDigits:4});
function displayEffect(card){
 const r=card.rule,n=v=>rankNumber.format(v),pct=(sign='+')=>sign+n(r.value*100)+'%',time=(sign='−')=>sign+n(r.value/1000)+' с';
 const key=r.key.split(':')[0];
 let effect,detail='';
 if(r.event){
  if(r.kind==='mana')effect='+'+n(r.value)+' маны';
  else if(r.kind==='heal')effect=pct()+' здоровья';
  else if(r.kind==='refund')effect=time()+' до повтора';
  detail=card.desc;
 }else{
  switch(key){
   case 'damage': effect=pct()+' урона';break;
   case 'cost': effect='−'+n(r.value)+' маны';break;
   case 'cd': effect=time()+' до повтора';break;
   case 'cast': effect=time()+' подготовки';break;
   case 'root': effect=time('+')+' удержания';detail='Враг дольше скован льдом';break;
   case 'lightningStun': effect=time('+')+' оглушения';break;
   case 'sealArm': effect=time()+' до готовности';detail='Печать начинает действовать раньше';break;
   case 'sealLife': effect=time('+')+' действия';detail='Дольше лежит на земле';break;
   case 'sealRadius': effect=pct()+' к дальности';detail='Дальность действия печати';break;
   case 'shieldDrain': effect=pct('−')+' расхода';detail='Мана при удержании';break;
   case 'shieldAbsorb': effect='Ещё '+n(r.value*100)+'% урона';detail=r.when?card.desc:'Щит принимает на себя эту долю урона';break;
   case 'heroStun': effect=time()+' оглушения';detail='Маг быстрее приходит в себя';break;
   case 'incomingHeavy': effect=pct('−')+' урона';detail='От тяжёлых атак врага';break;
   case 'surgeRate': effect=pct()+' маны в секунду';detail='Доля от полного запаса';break;
   case 'manaRegen': effect='+'+n(r.value)+' маны в секунду';detail='В бою';break;
   case 'staffCrit': effect='+'+n(r.value)+' из 100';detail='Вероятность усиленного попадания';break;
  }
  if(r.when&&!detail)detail=card.desc;
 }
 return {effect,detail};
}
const api=Object.freeze({cards,choices,value,damage,cost,cooldown,event,reset,reconcile,displayEffect});
if(typeof module!=='undefined'&&module.exports)module.exports=api;
else root.NoctarisMageRanks=api;
})(globalThis);
