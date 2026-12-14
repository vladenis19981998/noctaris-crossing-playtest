/* The Black Alder Manor is side content; old Sunken Mill records are independent. */
(function(root,make){
 const api=make();
 root.NoctarisSwampManor=api;
 if(typeof module==='object'&&module.exports)module.exports=api;
})(globalThis,function(){
 'use strict';
 function freeze(o){if(o&&typeof o==='object'&&!Object.isFrozen(o)){Object.values(o).forEach(freeze);Object.freeze(o);}return o;}
 const ID='black-alder-manor', NODE_ID='settlement', VERSION=1;
 const TITLE='Усадьба Чёрной Ольхи', QUEST_ID='alder-clock';
 const POSITION=freeze([61.5,53.8]);
 const arts=freeze({
   swampManorWatchman:{dir:'manor-watchman',height:150},
   swampManorHound:{dir:'manor-hound',height:105},
   swampManorFootman:{dir:'manor-footman',height:150},
   swampManorCandleMaid:{dir:'manor-candle-maid',height:151},
   swampManorHoundkeeper:{dir:'manor-houndkeeper',height:169},
   swampManorCook:{dir:'manor-cook',height:209},
   swampManorMaster:{dir:'manor-master',height:204}
 });
 const arenas=freeze(['manor-yard','manor-kitchen','manor-dining']);
 const integer=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
 const validId=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,80}$/.test(x);
 const enemy=(kind,name,hp,atk,def,xp,gold,isBoss=false)=>({kind,name,hp,maxHp:hp,atk,def,xp,gold,isBoss,isElite:isBoss});
 const e=freeze({
  watchman:enemy('swampManorWatchman','Дворовый сторож',161,21,6,36,13),
  hound:enemy('swampManorHound','Промокшая гончая',132,22,4,34,13),
  footman:enemy('swampManorFootman','Слуга с подносом',171,22,7,39,14),
  candleMaid:enemy('swampManorCandleMaid','Свечница',139,23,4,41,17),
  houndkeeper:enemy('swampManorHoundkeeper','Псарь',335,24,7,69,32,true),
  cook:enemy('swampManorCook','Повар',400,27,9,83,39,true),
  master:enemy('swampManorMaster','Хозяин усадьбы',512,28,10,106,47,true)
 });
 const waves=freeze([
  {id:'manor-kennel',title:'Двор и псарня',arena:arenas[0],bossKind:e.houndkeeper.kind,intro:'Увидишь «ПРЕРВИ СВИСТ» — сбей зов. Если Псарь успеет свистнуть, защищайся от гончей.',enemies:[e.watchman,e.hound,e.houndkeeper]},
  {id:'manor-kitchen',title:'Служебное крыло и кухня',arena:arenas[1],bossKind:e.cook.kind,intro:'Защищайся от тяжёлого тесака. Когда он застрянет, бей, пока не исчезла полоса уязвимости.',enemies:[e.footman,e.candleMaid,e.cook]},
  {id:'manor-dining-room',title:'Парадная столовая',arena:arenas[2],bossKind:e.master.kind,intro:'Хозяин дважды стучит тростью. На первый стук не трать защиту. После второго приготовься к удару.',enemies:[e.master]}
 ]);
 const quest=freeze({
  id:QUEST_ID,name:'За порогом усадьбы',summary:'Милена просит заглянуть в усадьбу. Посыльный ушёл туда до наводнения. С тех пор над домом всё та же ночь, а двери на рассвете не открываются.',
  objective:{text:'Пройти двор и кухню, победить Хозяина и открыть двери усадьбы.'}
 });
 const node=freeze({
  id:NODE_ID,name:TITLE,title:TITLE,section:'settlement',level:12,
  intro:'Каждую ночь часы усадьбы замирают на одном ударе. Если Хозяин перестанет держать двери, посыльный сможет выйти сам.',
  outro:'Часы наконец идут дальше. Двери открылись, и посыльный сам вышел во двор. Милена ждёт на карте, чтобы передать обещанную награду.',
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
   reward:{gold:56,xp:78,items:[],materials:[]}};
 }
 function claim(progress,ledger,level){
  const d=readLedger(ledger);
  if(!open(progress)||d?.quest!=='ready'||!integer(level,1,999))return null;
  const stats={sta:7,crit:3};
  return {ledger:{...d,quest:'claimed'},reward:{gold:75,xp:95,materials:[],items:[{
   id:'swamp-alder-brass-medal',templateId:'swamp-alder-brass-medal',name:'Латунная медаль Чёрной Ольхи',
   kind:'equipment',slot:'neck',quality:'rare',rarity:'rare',level:Math.min(level,20),stats,...stats
  }]}};
 }
 function scaleEnemy(p,run){
  const level=Math.min(20,Math.max(node.level,run.level)),delta=level-node.level;
  const hp=Math.round(p.hp*(1+.085*delta));
  return {...p,hp,maxHp:hp,level,atk:Math.round(p.atk*(1+.07*delta)),def:p.def+Math.floor(delta*.5),xp:p.xp+delta*3,gold:p.gold+delta*2};
 }
 const move=(id,label,power,windup,hint,extra={})=>({id,label,power,windup,hint,animation:'heavy_attack',interruptible:true,...extra});
 const moves=freeze({
  watch:move('manor-watchman-lunge','Удар дубинкой',1.31,1290,'Блокируй удар дубинки.'),
  hound:move('manor-hound-pounce','Выпад гончей',1.23,1050,'Защищайся или прерви выпад.'),
  footman:move('manor-footman-tray','Взмах подносом',1.26,1220,'Блокируй широкий взмах подносом.'),
  candle:move('manor-candle-flare','Вспышка свечей',1.29,1420,'Прерви Свечницу до вспышки.'),
  whistle:move('manor-kennel-whistle','Свист Псаря',1.35,1520,'Прерви свист, пока гончая не бросилась вперёд.',{noRush:true,manorHoundCall:true,animation:'signal'}),
  strike:move('manor-houndkeeper-strike','Удар Псаря',1.37,1330,'Блокируй удар Псаря.'),
  chop:move('manor-cook-chop','Тяжёлый тесак',1.68,1660,'Защищайся от удара, затем бей, пока тесак застрял.',{recoveryOpeningMs:1550,recoveryOpeningPower:1.24}),
  quickChop:move('manor-cook-quick-chop','Короткий взмах тесаком',1.29,1050,'Блокируй быстрый взмах тесаком.',{animation:'attack'}),
  cane:move('manor-cane-two-knocks','Два стука тростью',1.79,1880,'Прибереги защиту до второго стука; удар последует за ним.',{stunMs:610,manorCaneTell:true}),
  thrust:move('manor-cane-thrust','Короткий выпад',1.39,1180,'Отбей выпад тростью.')
 });
 const regular={
  [e.watchman.kind]:'watch',[e.hound.kind]:'hound',[e.footman.kind]:'footman',[e.candleMaid.kind]:'candle'
 };
 function roleMove(kind,{hp,maxHp}={}){
  const m=moves[regular[kind]];return m&&hp>0&&maxHp>0?{...m}:null;
 }
 function bossMove(kind,{hp,maxHp,sequence=0}={}){
  if(!(hp>0)||!(maxHp>0)||!integer(sequence,0,100000))return null;
  if(kind===e.houndkeeper.kind)return {...moves[sequence%3===0?'whistle':'strike']};
  if(kind===e.cook.kind)return {...moves[sequence%3===1?'quickChop':'chop']};
  if(kind===e.master.kind)return {...moves[sequence%3===1?'thrust':'cane']};
  return null;
 }
 function caneKnock(windup){
  if(!windup?.casMove?.manorCaneTell||!(windup.displayTotal>0))return 0;
  const elapsed=1-windup.remaining/windup.displayTotal;
  return elapsed>=.60?2:elapsed>=.27?1:0;
 }
 const shortCues=freeze({
  'manor-watchman-lunge':'ЗАЩИТИСЬ ОТ ДУБИНКИ',
  'manor-hound-pounce':'ЗАЩИТИСЬ ОТ БРОСКА',
  'manor-footman-tray':'ЗАЩИТИСЬ ОТ ВЗМАХА',
  'manor-candle-flare':'ПРЕРВИ ВСПЫШКУ',
  'manor-houndkeeper-strike':'ЗАЩИТИСЬ ОТ РЕМНЯ',
  'manor-cook-quick-chop':'БЫСТРЫЙ ВЗМАХ · ЗАЩИТА',
  'manor-cane-thrust':'ВЫПАД · ЗАЩИТА СЕЙЧАС'
 });
 function combatCue(windup){
  const m=windup?.casMove;
  if(m?.manorHoundCall)return 'ПРЕРВИ СВИСТ';
  if(m?.recoveryOpeningMs&&m.id==='manor-cook-chop')return 'ЗАЩИТИСЬ, ЗАТЕМ БЕЙ';
  if(m?.manorCaneTell)return ['ЖДИ ДВА СТУКА','СТУК 1/2 · ЖДИ','СТУК 2/2 · ЗАЩИТА'][caneKnock(windup)];
  return Object.hasOwn(shortCues,m?.id)?shortCues[m.id]:'';
 }
 return freeze({ID,NODE_ID,TITLE,QUEST_ID,POSITION,quest,node,arts,arenas,open,status,accept,readLedger,claim,
  createRun,readRun,encounterNode,current,finishEnemy,finishWave,transition,complete,scaleEnemy,roleMove,bossMove,caneKnock,combatCue});
});

