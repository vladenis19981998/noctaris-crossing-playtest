/* Marsh travel events reuse Greenwood's first-party rest restoration and dialogue renderer.
 * Selection is stable across reloads. Consumed state travels in the campaign checkpoint. */
(function(root,make){const api=make();if(typeof module==='object')module.exports=api;else root.NoctarisSwampInterludes=api;})(typeof window!=='undefined'?window:globalThis,()=>{
'use strict';
const E={
 skiff:{id:'swamp-skiff',prop:'cache',name:'Ящик под настилом',rarity:'common',story:'Под мокрыми досками привязана старая лодка. В ней стоит дорожный ящик с почти целым замком.',choices:[
  ['Достать ящик','Промокнешь и потеряешь 10% здоровья, но найдёшь 18 золотых.',18,-.10],
  ['Обыскать только нос лодки','Небольшая добыча без риска.',8,0],
  ['Не трогать лодку','Продолжить путь.',0,0]
 ]},
 kettle:{id:'swamp-kettle',prop:'well',name:'Тёплый ключ',rarity:'uncommon',story:'Из-под корней бьёт горячий ключ. На мху лежат свежие следы дозора.',choices:[
  ['Отдохнуть у ключа','Восстановить 20% здоровья и часть боевого ресурса.',0,.20,'campRest'],
  ['Набрать воду и идти','Восстановить 10% здоровья.',0,.10],
  ['Не задерживаться','Продолжить путь.',0,0]
 ]},
 ferry:{id:'swamp-ferry',prop:'traveler',name:'Встречный лодочник',rarity:'common',story:'Лодочник вытащил судно на берег. Он дрожит от холода и просит дать ему зелье.',choices:[
  ['Отдать зелье','Потратить зелье и получить благословение жизни.',0,0,'travelerPotion'],
  ['Расспросить о тропах','Выслушать совет о дороге и получить эффект мудрости.',0,0,'travelerTalk'],
  ['Попрощаться','Продолжить путь.',0,0]
 ]},
 stone:{id:'swamp-stone',prop:'altar',name:'Старая водяная печать',rarity:'rare',story:'Под косым камнем проступают руны, слишком свежие для заброшенной часовни.',choices:[
  ['Разобрать руны','Печать даст благословение или наложит временное проклятие.',0,0,'altarRunes'],
  ['Поднять монеты у подножия','Получить 12 золотых и не тревожить печать.',12,0],
  ['Отойти от камня','Продолжить путь.',0,0]
 ]},
 reeds:{id:'swamp-reeds',prop:'herbs',name:'Светлые корни',rarity:'uncommon',story:'Между почерневшими корнями растёт белая лечебная трава. Рядом ещё видны следы Стража.',choices:[
  ['Собрать корни','Может восстановить здоровье. У болотных трав двойники.',0,0,'herbsV2'],
  ['Наложить старую повязку','Небольшое восстановление без риска.',0,.08],
  ['Пройти мимо','Продолжить путь.',0,0]
 ]}
};
const order=['causeway','fen','settlement','altar','heart'], keys=Object.keys(E), kinds=['camp','health','mana','random'];
const read=id=>Object.values(E).find(e=>e.id===id)||null;
function next(run,canRest){
 if(!run||!order.includes(run.nodeId)||![0,1].includes(run.waveIndex))return null;
 const i=order.indexOf(run.nodeId);
 if(run.waveIndex===0)return {wave:0,kind:'random',item:E[keys[i]].id,status:'pending'};
 const seed=(Math.imul(run.seed^((i+1)*997),2654435761)>>>0)/4294967296;
 const rest=canRest?.(run.stars,()=>seed);
 return rest&&kinds.includes(rest)&&rest!=='random'?{wave:1,kind:rest,item:null,status:'pending'}:null;
}
function restore(raw,run){
 if(!raw||!run||raw.wave!==run.waveIndex||!kinds.includes(raw.kind)||!['pending','claimed'].includes(raw.status))return null;
 const possible=next(run,()=>raw.kind);
 if(!possible||possible.item!==raw.item||possible.kind!==raw.kind)return null;
 return {...possible,status:raw.status};
}
function eventFor(id,rosterVersion){
 const e=read(id);
 if(!e)return null;
 let copy=e;
 if(rosterVersion===3&&id==='swamp-stone'){
  copy={...e,name:'Обломок в стене',story:'В трещине часовни застрял тёплый обломок. Под ним виднеются монеты.',
   choices:[['Коснуться обломка','Можно получить благословение или временное проклятие.',0,0,'altarRunes'],
    ['Поднять монеты','Получить 12 золотых, не тревожа обломок.',12,0],['Уйти','Продолжить путь.',0,0]]};
 }
 if(rosterVersion===3&&id==='swamp-reeds'){
  copy={...e,story:'Между почерневшими корнями растёт белая лечебная трава. На иле видны мешковатые следы голема.'};
 }
 return {...copy,title:copy.name};
}
return {next,restore,eventFor,items:Object.freeze(Object.values(E))};
});
