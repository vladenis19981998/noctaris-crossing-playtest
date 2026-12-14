/* The Sunken Mill is side content: its run/quest ledger never mutates story stars. */
(function(root,make){
 const api=make();
 root.NoctarisSwampMill=api;
 if(typeof module==='object'&&module.exports)module.exports=api;
})(globalThis,function(){
 'use strict';
 function freeze(o){if(o&&typeof o==='object'&&!Object.isFrozen(o)){Object.values(o).forEach(freeze);Object.freeze(o);}return o;}
 const ID='sunken-mill', NODE_ID='settlement', VERSION=1;
 const TITLE='Затонувшая мельница', QUEST_ID='mill-drain';
 const POSITION=freeze([61.5,53.8]);
 const arts=freeze({
   swampMillCrab:{dir:'armored-crab',source:'crab',height:117},
   swampMillHound:{dir:'root-hound',source:'hound',height:133},
   swampMillDrowned:{dir:'drowned-v3',source:'drowned',height:153},
   swampMillEffigy:{dir:'reed-effigy',source:'effigy',height:159},
   swampMillHealer:{dir:'occult-healer',source:'healer',height:152},
   swampMillGolem:{dir:'mud-golem',source:'golem',height:209},
   swampSluiceKeeper:{dir:'mill-sluice-keeper',height:179},
   swampMillstoneWarden:{dir:'mill-millstone',height:222}
 });
 const arenas=freeze(['mill-drain','mill-undercroft','millstone-hall']);
 const integer=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
 const validId=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,80}$/.test(x);
 const enemy=(kind,name,hp,atk,def,xp,gold,isBoss=false)=>({kind,name,hp,maxHp:hp,atk,def,xp,gold,isBoss,isElite:isBoss});
 const e=freeze({
  crab:enemy('swampMillCrab','Панцирный краб',159,20,7,32,12),
  hound:enemy('swampMillHound','Корневая гончая',132,22,4,34,13),
  drowned:enemy('swampMillDrowned','Утопленник',163,22,5,39,14),
  effigy:enemy('swampMillEffigy','Камышовое чучело',140,24,5,42,16),
  healer:enemy('swampMillHealer','Околдованный знахарь',151,20,4,44,17),
  golem:enemy('swampMillGolem','Болотный голем',223,26,8,50,21),
  sluiceKeeper:enemy('swampSluiceKeeper','Смотритель запруды',390,26,9,66,33,true),
  millstone:enemy('swampMillstoneWarden','Жерновник',550,30,10,106,47,true)
 });
 const waves=freeze([
  {id:'mill-drain',title:'Канава',arena:arenas[0],enemies:[e.crab,e.hound]},
  {id:'mill-under',title:'Подмельничье',arena:arenas[1],bossKind:e.sluiceKeeper.kind,intro:'Внизу скребёт клешня. Дождись, пока Смотритель запруды раскроет панцирь.',enemies:[e.drowned,e.effigy,e.sluiceKeeper]},
  {id:'mill-hall',title:'Жерновый зал',arena:arenas[2],bossKind:e.millstone.kind,intro:'Жерновник держит затвор под своим каменным колесом. Прерви его, пока он тянет воду из канавы.',enemies:[e.healer,e.golem,e.millstone]}
 ]);
 const quest=freeze({
  id:QUEST_ID,name:'Открыть сток мельницы',summary:'У семьи мельника одна просьба: открой сток под старой мельницей, пока вода не добралась до последнего сухого дома.',
  objective:{text:'Пройти Затонувшую мельницу, победить Жерновника и открыть сток.'}
 });
 const node=freeze({
  id:NODE_ID,name:TITLE,title:TITLE,section:'settlement',level:12,
  intro:'Милена: «Сток забит под самым жерновом. Если откроешь его, вода уйдёт из дворов. Мы останемся здесь».',
  outro:'Жерновник рухнул. Вода уходит из дворов по старому стоку. Семья мельника ждёт на карте, чтобы передать обещанную награду.',
  waves,enemies:waves.flatMap(w=>w.enemies)
 });
 const empty=()=>({version:VERSION,quest:null,clears:0,claimedRuns:[]});
 function readLedger(raw){
  if(!raw||raw.version!==VERSION||![null,'accepted','ready','claimed'].includes(raw.quest)||
     !integer(raw.clears,0,999999)||!Array.isArray(raw.claimedRuns)||raw.claimedRuns.length!==raw.clears||
     raw.claimedRuns.some(v=>!validId(v))||new Set(raw.claimedRuns).size!==raw.clears||
     (raw.clears>0)!==['ready','claimed'].includes(raw.quest))return null;
  return {version:VERSION,quest:raw.quest,clears:raw.clears,claimedRuns:[...raw.claimedRuns]};
 }
 const open=progress=>Array.isArray(progress?.completed)&&progress.completed.includes(NODE_ID);
 function status(progress,ledger){
  if(!open(progress))return 'locked';
  if(ledger==null)return 'available';
  const saved=readLedger(ledger);return saved?.quest||(saved?'available':'locked');
 }
 function accept(progress,ledger){
  if(status(progress,ledger)!=='available')return null;
  return {...empty(),quest:'accepted'};
 }
 function createRun({progress,ledger,id,level,seed}={}){
  if(!open(progress)||!readLedger(ledger)?.quest||!validId(id)||ledger.claimedRuns.includes(id)||
     !integer(level,1,999)||!integer(seed,0,0xffffffff))throw TypeError('Подземелье недоступно.');
  return {version:VERSION,dungeon:ID,id,nodeId:NODE_ID,stars:1,level:Math.min(level,20),seed,waveIndex:0,enemyIndex:0};
 }
 function readRun(raw){
  if(!raw||raw.version!==VERSION||raw.dungeon!==ID||raw.nodeId!==NODE_ID||raw.stars!==1||!validId(raw.id)
   ||!integer(raw.level,1,20)||!integer(raw.seed,0,0xffffffff)||!integer(raw.waveIndex,0,waves.length)||
   !integer(raw.enemyIndex,0,waves[raw.waveIndex]?.enemies.length??0))return null;
  return {version:VERSION,dungeon:ID,id:raw.id,nodeId:NODE_ID,stars:1,level:raw.level,seed:raw.seed,waveIndex:raw.waveIndex,enemyIndex:raw.enemyIndex};
 }
 const encounterNode=run=>readRun(run)?node:null;
 const current=run=>encounterNode(run)?.waves[run.waveIndex]||null;
 function finishEnemy(r,i){const w=current(r);return w&&r.enemyIndex===i&&i<w.enemies.length?{...r,enemyIndex:i+1}:null;}
 function finishWave(r){const w=current(r);return w&&r.enemyIndex===w.enemies.length?{...r,waveIndex:r.waveIndex+1,enemyIndex:0}:null;}
 function transition(prev,next,outcome){
  const before=readRun(prev),after=readRun(next);
  if(!before||!after||['id','seed','level','stars','nodeId','dungeon'].some(k=>before[k]!==after[k]))return false;
  const w=current(before),same=before.waveIndex===after.waveIndex&&before.enemyIndex===after.enemyIndex;
  if(outcome==='defeat')return same&&!!w;
  const advance=!!w&&after.waveIndex===before.waveIndex+1&&before.enemyIndex===w.enemies.length&&after.enemyIndex===0;
  if(outcome==='victory')return advance&&after.waveIndex===waves.length;
  if(outcome!=='checkpoint'||!current(after))return false;
  return same||advance||!!w&&before.waveIndex===after.waveIndex&&after.enemyIndex===before.enemyIndex+1;
 }
 function complete(progress,ledger,run){
  const r=readRun(run),d=readLedger(ledger);
  if(!open(progress)||!r||!d?.quest||r.waveIndex!==waves.length||d.claimedRuns.includes(r.id)||d.clears>=999999)return null;
  return {ledger:{...d,clears:d.clears+1,quest:d.quest==='accepted'?'ready':d.quest,claimedRuns:[...d.claimedRuns,r.id]},
   reward:{gold:58,xp:82,items:[],materials:[]}};
 }
 function claim(progress,ledger,level){
  const d=readLedger(ledger);
  if(!open(progress)||d?.quest!=='ready'||!integer(level,1,999))return null;
  const stats={sta:7,crit:3};
  return {ledger:{...d,quest:'claimed'},reward:{gold:70,xp:95,materials:[],items:[{
   id:'swamp-mill-drain-ring',templateId:'swamp-mill-drain-ring',name:'Кольцо ключника мельницы',
   kind:'equipment',slot:'ring',quality:'rare',rarity:'rare',level:Math.min(level,20),stats,...stats
  }]}};
 }
 function scaleEnemy(p,run){
  const level=Math.min(20,Math.max(node.level,run.level)),delta=level-node.level;
  const hp=Math.round(p.hp*(1+.085*delta));
  return {...p,hp,maxHp:hp,level,atk:Math.round(p.atk*(1+.07*delta)),def:p.def+Math.floor(delta*.5),xp:p.xp+delta*3,gold:p.gold+delta*2};
 }
 const move=(id,label,power,windup,hint,extra={})=>({id,label,power,windup,hint,animation:'heavy_attack',interruptible:true,...extra});
 const moves=freeze({
  crab:move('mill-crab-clamp','Удар клешнёй',1.25,1270,'Блокируй удар клешни.'),
  hound:move('mill-hound-pounce','Прыжок из канавы',1.22,1040,'Оглуши гончую до броска или уклонись.'),
  drowned:move('mill-drowned-lunge','Рывок из ила',1.29,1330,'Блокируй или прерви захват.',{stunMs:460}),
  effigy:move('mill-effigy-sweep','Хлёст камышом',1.29,1180,'Отбей широкий взмах.'),
  healer:move('mill-tonic','Смоляной настой',0,1510,'Прерви настой, иначе знахарь вылечится.',{noRush:true,healUses:2,healFraction:.15}),
  golem:move('mill-golem-punch','Удар с размаха',1.57,1550,'Блокируй тяжёлый удар.'),
  ward:move('mill-keeper-ward','Сомкнуть панцирь',0,1200,'Прерви стойку или жди раскрытия панциря.',{noRush:true,guardMs:1600,guardMultiplier:.48,openingMs:1800,openingPower:1.28}),
  snap:move('mill-keeper-snap','Дробящая клешня',1.57,1450,'Встреть клешню щитом.',{stunMs:620}),
  draw:move('millstone-feed','Втянуть воду',0,1720,'Прерви, пока Жерновник втягивает воду.',{noRush:true,healUses:1,healFraction:.13}),
  grind:move('millstone-drop','Обвал жернова',1.76,1680,'Дождись падения жернова и заблокируй удар.',{stunMs:750})
 });
 const regular=Object.fromEntries(['crab','hound','drowned','effigy','healer','golem'].map(key=>[e[key].kind,key]));
 function roleMove(kind,{hp,maxHp,healUses=0}={}){
  const m=moves[regular[kind]];
  if(!m||!(hp>0)||!(maxHp>0)||m.healFraction&&(hp>maxHp*.81||healUses>=m.healUses))return null;
  return {...m};
 }
 function bossMove(kind,{hp,maxHp,sequence=0,healUses=0}={}){
  if(!(hp>0)||!(maxHp>0)||!integer(sequence,0,100000))return null;
  if(kind===e.sluiceKeeper.kind)return {...moves[sequence%3===0?'ward':'snap']};
  if(kind===e.millstone.kind)return {...moves[hp<maxHp*.74&&healUses===0&&sequence%2===1?'draw':'grind']};
  return null;
 }
 return freeze({ID,NODE_ID,TITLE,QUEST_ID,POSITION,quest,node,arts,arenas,open,status,accept,readLedger,claim,
  createRun,readRun,encounterNode,current,finishEnemy,finishWave,transition,complete,scaleEnemy,roleMove,bossMove});
});
