/* Noctaris rogue-only skill unlocks and per-battle rank upgrades. */
(function(root,make){
 const api=make();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.NoctarisRogueRanks=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const GENDER='female',TITLE='Разбойница',RESOURCE='Энергия',COMBO_MAX=5;
 const R=Object.freeze;
 const SKILLS=R({
  cut:R({id:'cut',name:'Теневой надрез',level:1,skillLevel:1,label:'Разбойница · приём',icon:'dagger',description:'Быстрый удар. При попадании начинает или продолжает связку на текущей цели.'}),
  venom:R({id:'venom',name:'Ядовитое жало',level:2,skillLevel:2,label:'Разбойница · яд',icon:'venom',description:'Укол с ядом. После попадания яд продолжает наносить урон этой цели.'}),
  finish:R({id:'finish',name:'Смертельная связка',level:3,skillLevel:3,label:'Разбойница · завершающий приём',icon:'finish',description:'Тратит накопленные на этой цели очки серии. Чем длиннее серия, тем сильнее удар.'}),
  veil:R({id:'veil',name:'Завеса',level:4,skillLevel:4,label:'Разбойница · защита',icon:'veil',description:'Короткое окно защиты, чтобы пережить опасный удар и продолжить связку.'})
 });
 const n=(v)=>Number.isFinite(Number(v))?Number(v):0;
 const integer=(v,min,max)=>Math.min(max,Math.max(min,Math.floor(n(v))));
 const levelOf=p=>typeof p==='number'?p:n(p?.level);
 function available(skill,level){return Object.hasOwn(SKILLS,skill)&&levelOf(level)>=SKILLS[skill].level;}
 function formatUnlock(skill,level){return Object.hasOwn(SKILLS,skill)&&!available(skill,level)?'Откроется на '+SKILLS[skill].level+'-м уровне.':'';}
 const mod=(key,value,comboAt=0)=>R({key,value,comboAt});
 const proc=(event,kind,value,{comboAt=0,delay=0}={})=>R({event,kind,value,comboAt,delay});
 const fmt=new Intl.NumberFormat('ru-RU',{maximumFractionDigits:3});
 const val=v=>fmt.format(v);
 const cards=R([
  R({id:'rr_keen_edge',name:'Точная кромка',rarity:'common',skill:'cut',icon:'dagger',rule:mod('damage:cut',.10)}),
  R({id:'rr_reserve',name:'Ровное дыхание',rarity:'common',skill:'all',icon:'energy',rule:mod('energyRegen',1.6)}),
  R({id:'rr_gentle_sting',name:'Лёгкое жало',rarity:'common',skill:'venom',icon:'venom',rule:mod('cost:venom',3)}),
  R({id:'rr_lingering_venom',name:'Долгий яд',rarity:'rare',skill:'venom',icon:'venom',rule:mod('poisonDuration',1.25)}),
  R({id:'rr_finish_school',name:'Последний разрез',rarity:'rare',skill:'finish',icon:'finish',rule:mod('damage:finish',.14,3)}),
  R({id:'rr_calm_cover',name:'Густая завеса',rarity:'rare',skill:'veil',icon:'veil',rule:mod('veilDuration',.65)}),
  R({id:'rr_returning_finish',name:'Перехват дыхания',rarity:'epic',skill:'finish',icon:'energy',rule:proc('finisherContact','energy',7,{comboAt:3})}),
  R({id:'rr_double_opening',name:'Второй надрез',rarity:'epic',skill:'cut',icon:'dagger',rule:proc('cutContact','combo',1,{delay:3500})})
 ].map(card=>R({...card,class:'rogue',label:SKILLS[card.skill]?.name||RESOURCE,desc:describe(card.rule,card.skill)})));
 function describe(rule,skill){
  const name=SKILLS[skill]?.name;
  if(rule.key==='energyRegen')return 'В бою дополнительно восстанавливается '+val(rule.value)+' энергии в секунду.';
  if(rule.key==='poisonDuration')return 'Яд от Ядовитого жала действует на '+val(rule.value)+' с дольше.';
  if(rule.key==='veilDuration')return 'Завеса действует на '+val(rule.value)+' с дольше.';
  if(rule.key==='cost:venom')return 'Ядовитое жало требует на '+val(rule.value)+' энергии меньше.';
  if(rule.key?.startsWith('damage:'))return name+' наносит на '+val(rule.value*100)+'% больше урона'+(rule.comboAt?' при трате '+rule.comboAt+' и более очков серии.':'.');
  if(rule.kind==='energy')return 'Успешная Смертельная связка возвращает '+val(rule.value)+' энергии, если было потрачено '+rule.comboAt+' или больше очков серии.';
  return 'Первое успешное попадание Теневым надрезом даёт ещё '+val(rule.value)+' очко серии, не чаще раза в '+val(rule.delay/1000)+' с.';
 }
 const byId=new Map(cards.map(card=>[card.id,card]));
 const cardId=value=>typeof value==='string'?value:value?.id;
 function active(player){
  if(player?.class!=='rogue'||!Array.isArray(player.battleAbilities))return [];
  return [...new Set(player.battleAbilities.map(cardId))].map(id=>byId.get(id)).filter(Boolean);
 }
 function remaining(player){
  return player?.class==='rogue'?unlockedCards(player).length:0;
 }
 function unlockedCards(player){
  const taken=new Set(active(player).map(c=>c.id));
  return cards.filter(c=>!taken.has(c.id)&&(c.skill==='all'||available(c.skill,player)));
 }
 function choices(player,rarity,rng=Math.random){
  if(player?.class!=='rogue')return [];
  const pool=unlockedCards(player),choice=[];
  for(const bag of [pool.filter(c=>c.rarity===rarity),pool.slice()]){
   while(bag.length&&choice.length<3){
    const i=integer(n(rng())*bag.length,0,bag.length-1),[card]=bag.splice(i,1);
    if(!choice.includes(card))choice.push(card);
   }
  }
  return choice;
 }
 const comboIn=ctx=>integer(ctx?.combo??ctx?.comboBefore,0,COMBO_MAX);
 function value(p,key,ctx){return active(p).reduce((sum,c)=>c.rule.key===key&&comboIn(ctx)>=c.rule.comboAt?sum+c.rule.value:sum,0);}
 function damage(p,skill,raw,ctx){return n(raw)*(1+Math.min(.24,value(p,'damage:'+skill,ctx)));}
 function cost(p,skill,raw){const base=Math.max(0,n(raw));return Math.max(base===0?0:1,base-Math.min(Math.floor(base*.25),value(p,'cost:'+skill)));}
 const timings=new WeakMap();
 function event(p,name,ctx={}){
  const out={energy:0,hp:0,combo:0};
  if(p?.class!=='rogue'||n(p.hp)<=0||ctx.hit===false||ctx.blocked||n(ctx.damage)<=0)return out;
  const time=Number.isFinite(ctx.now)?ctx.now:globalThis.performance?.now?.()??Date.now();
  let at=timings.get(p);if(!at){at=new Map();timings.set(p,at);}
  for(const {id,rule} of active(p)){
   if(rule.event!==name||comboIn(ctx)<rule.comboAt||time<(at.get(id)||0))continue;
   if(rule.delay)at.set(id,time+rule.delay);
   out[rule.kind]+=rule.value;
  }
  return out;
 }
 function reset(p){if(p&&typeof p==='object')timings.delete(p);}
 function reconcile(run){
  const p=run?.player;if(p?.class!=='rogue')return 0;
  const old=Array.isArray(p.battleAbilities)?p.battleAbilities:[];
  const hadNonClass=[...new Set(old.map(cardId).filter(id=>typeof id==='string'&&id.length>0&&!byId.has(id)))].length;
  p.battleAbilities=active(p);
  if(Array.isArray(run.abilityChoices)){
   run.abilityChoices=[...new Set(run.abilityChoices.map(cardId))].map(id=>byId.get(id)).filter(card=>card&&!p.battleAbilities.includes(card)&&
     (card.skill==='all'||available(card.skill,p)));
  }
  if(hadNonClass)run.pendingAbilityChoices=Math.max(0,Math.floor(n(run.pendingAbilityChoices)))+hadNonClass;
  return hadNonClass;
 }
 function resetBattle(p){
  if(p?.class!=='rogue')return false;
  reset(p);p.battleAbilities=[];p.battleRank=1;p.battleXp=0;return true;
 }
 return R({GENDER,TITLE,RESOURCE,COMBO_MAX,SKILLS,cards,available,formatUnlock,active,choices,remaining,value,damage,cost,event,reset,reconcile,resetBattle,
  displayEffect(card){return byId.get(cardId(card))?.desc||'';}});
});
