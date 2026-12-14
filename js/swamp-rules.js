/* Noctaris chapter II rules: pure JSON data and deterministic transitions. */
(function(root,make){
 const api=make();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.NoctarisSwamp=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const NAME='Туманные топи',CHAPTER='Затопленная часовня',VERSION=1,ROSTER_VERSION=3,GREENWOOD_FINALE=7;
 function freeze(x){if(x&&typeof x==='object'&&!Object.isFrozen(x)){Object.values(x).forEach(freeze);Object.freeze(x);}return x;}
 const integer=(x,min,max)=>Number.isSafeInteger(x)&&x>=min&&x<=max;
 const record=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
 const validId=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,80}$/.test(x);
 const enemy=(kind,name,hp,atk,def,xp,gold,color,extra={})=>({kind,sprite:kind,name,hp,maxHp:hp,atk,def,xp,gold,color,eyeColor:'#b8b56c',isBoss:false,...extra});
 const ENEMIES=freeze({
  leech:enemy('swampLeech','Топкая пиявка',114,20,3,34,15,'#665646'),
  drowned:enemy('swampDrowned','Утопленник',154,23,6,42,18,'#506258'),
  witch:enemy('swampBogWitch','Болотная ведьма',143,24,4,47,20,'#78665d'),
  guard:enemy('swampGuardian','Страж трясины',195,24,9,47,22,'#666457'),
  reedArcher:enemy('swampReedArcher','Тростниковый стрелок',123,22,4,42,18,'#78835a',{role:'reed-archer'}),
  shellguard:enemy('swampShellguard','Щитоносец топей',179,24,8,51,22,'#687363',{role:'shellguard'}),
  mireHerbalist:enemy('swampMireHerbalist','Болотный знахарь',140,19,4,49,21,'#71875e',{role:'herbalist'}),
  reedStalker:enemy('swampReedStalker','Камышовый лазутчик',137,23,4,48,21,'#605f79',{role:'stalker'}),
  elder:enemy('swampBogWitch','Старая ведьма часовни',572,29,7,142,63,'#80645f',{isElite:true,isBoss:true}),
  keeper:enemy('swampGuardian','Хранитель затопленного сердца',725,33,11,178,84,'#716e55',{isElite:true,isBoss:true}),
  crab:enemy('swampArmoredCrab','Панцирный краб',179,24,8,51,22,'#68634d'),
  drownedV3:enemy('swampDrownedV3','Утопленник',154,23,6,42,18,'#506258'),
  healerV3:enemy('swampOccultHealer','Околдованный знахарь',140,19,4,49,21,'#71875e'),
  effigy:enemy('swampReedEffigy','Камышовое чучело',143,24,4,47,20,'#78665d'),
  rootHound:enemy('swampRootHound','Корневая гончая',132,23,4,45,19,'#62573e'),
  golem:enemy('swampMudGolem','Болотный голем',195,24,9,47,22,'#666457'),
  glukhomor:enemy('swampGlukhomor','Глухомор',725,33,11,178,84,'#384b41',{isElite:true,isBoss:true})
 });
 const BOSSES=freeze({swampBogWitch:ENEMIES.elder,swampGuardian:ENEMIES.keeper,swampGlukhomor:ENEMIES.glukhomor});
 const wave=(id,title,...keys)=>({id,title,enemies:keys.map(key=>ENEMIES[key])});
 const boss=(id,title,key)=>({id,title,bossKind:ENEMIES[key].kind,enemies:[ENEMIES[key]]});
 const mapNode=(id,name,level,x,y,intro,outro,waves)=>({
  id,name,title:name,section:id,level,x,y,intro,outro,waves,
  enemies:waves.flatMap(w=>w.enemies),
  ...(waves.at(-1)?.bossKind?{bossKind:waves.at(-1).bossKind}:{})
 });
 const LEGACY_NODES=freeze([
  mapNode('causeway','Старая гать',10,15,73,
   'Двое дозорных Гаррета пропали за старой гатью. Над досками поднялась вода. Расчисти дорогу и поищи выживших.',
   'Гать снова проходима. Раненый дозорный говорит, что его напарник ушёл к огням на Тихом плёсе.',
   [
   wave('causeway-1','Первый настил','leech','leech'),
   wave('causeway-2','Затопленная дорога','drowned','leech','drowned'),
   wave('causeway-3','Сторожевой мосток','drowned','witch')
  ]),
  mapNode('fen','Тихий плёс',11,34,56,
   'На торфяных кочках кто-то оставил фонари в ряд. Между ними виден безопасный след, но огни один за другим гаснут.',
   'Огни плёса снова видны с дороги. Рыбачка зовёт с крыши: вода отрезала несколько домов.',
   [
   wave('fen-1','Линия фонарей','leech','drowned'),
   wave('fen-2','Ложный проход','witch','leech','drowned'),
   wave('fen-3','Полузатонувшая лодка','guard','witch')
  ]),
  mapNode('settlement','Утонувший посёлок',13,55,64,
   'Рыбачка ждёт на чердаке. Она видела второго дозорного: он отвёл жителей к часовне, где выше берег.',
   'Жители спускаются с крыш. Рыбачка готовит лодку и показывает сухой подход к часовне.',
   [
   wave('settlement-1','Пристань','drowned','witch'),
   wave('settlement-2','Затопленные дворы','leech','guard','drowned'),
   wave('settlement-3','Дом рыбачки','witch','guard')
  ]),
  mapNode('altar','Затопленная часовня',15,72,40,
   'Старая ведьма встречает тебя у алтаря: «Колокол не зовёт мёртвых. Он спрашивает живых, кто ещё слышит».',
   'Дозорный помогает укрыться жителям. Сток за часовней заблокирован, и вода всё ещё поднимается. Нужно добраться до затвора.',
   [
   wave('altar-1','Притвор','drowned','guard'),
   wave('altar-2','Проход к алтарю','witch','guard'),
   boss('altar-3','Старая ведьма часовни','elder')
  ]),
  mapNode('heart','Сердце топей',17,87,23,
   'За часовней корни оплели сторожевой механизм. Капли на его броне подскакивают в такт подземному колоколу.',
   'Хранитель пал. Герой открыл затвор, вода убывает. Рыбачка увозит последних жителей на сухой берег.',
   [
   wave('heart-1','Корни под часовней','guard','drowned'),
   wave('heart-2','Порог печати','witch','guard','witch'),
   boss('heart-3','Хранитель затопленного сердца','keeper')
  ])
 ]);
 // V1 kept verbatim for checkpoints saved before this roster revision.
 const RECRUITS=freeze({
  'causeway-2':['drowned','leech','reedArcher'],
  'causeway-3':['reedArcher','witch'],
  'fen-1':['leech','reedArcher'],
  'fen-2':['mireHerbalist','leech','drowned'],
  'fen-3':['guard','shellguard'],
  'settlement-1':['drowned','reedStalker'],
  'settlement-2':['leech','shellguard','mireHerbalist'],
  'settlement-3':['witch','reedStalker'],
  'altar-1':['drowned','shellguard'],
  'altar-2':['mireHerbalist','reedStalker'],
  'heart-1':['guard','reedArcher'],
  'heart-2':['witch','shellguard','reedStalker']
 });
 const NODES_V2=freeze(LEGACY_NODES.map(n=>{
  const waves=n.waves.map(w=>RECRUITS[w.id]?{...w,enemies:RECRUITS[w.id].map(k=>ENEMIES[k])}:w);
  return {...n,waves,enemies:waves.flatMap(w=>w.enemies)};
 }));
 // V3 changes only narrative and fresh story-node enemies, not checkpoint geometry.
 const PLACES=freeze({
  causeway:['Дамба у деревни',['Сухая насыпь','Подступы к деревне','Дозорный настил']],
  fen:['Проклятая гать',['Засада на гати','Кривой мосток','Крабья заводь']],
  settlement:['Ведьмин остров',['Берег острова','Сушильные рамы','Двор знахаря']],
  altar:['Затопленная часовня',['Притвор','Проход к алтарю','Старая ведьма часовни']],
  heart:['Чёрный провал',['Корни над водой','Край портала','Глухомор']]
 });
 const NEW_STORY=freeze({
  causeway:['Остап','Твари бродят у деревенской дамбы. Сначала отгони их, чтобы они не добрались до спящих. После боя отправляйся по гати на Ведьмин остров.','Дамба снова под контролем дозора. Слуги ведьмы перекрыли путь на остров.'],
  fen:['Милена','За гатью есть остров, где знахарь сушил травы. Ведьма ходила туда, прежде чем люди уснули. Путь перекрыли болотные твари.','Гать свободна. С настила виден старый двор знахаря на острове.'],
  settlement:['Герой','Во дворе знахаря из корней, глины и ила собрали тварей. Надо пробиться через двор: с острова ведёт мост прямо к часовне.','Твари во дворе повержены. Ведьма унесла оставшиеся души в часовню, к алтарю.'],
  altar:['Остап','Ведьма заперлась в часовне. Ей нужны души, чтобы призвать того, кому она служит. Останови её у алтаря.','Ведьма повержена, но портал уже открыт. Из Чёрного провала выходит Глухомор, пока ещё не в полную силу.'],
  heart:['Милена','Глухомор ещё не выбрался целиком. Души жителей светятся у него внутри. Сейчас его можно победить.','Глухомор провалился обратно в портал. Души вернулись к жителям, и они очнулись. Проклятие Топей снято.']
 });
 const NEW_WAVES=freeze({
  'causeway-1':['rootHound','crab'],'causeway-2':['drownedV3','crab','effigy'],'causeway-3':['rootHound','drownedV3'],
  'fen-1':['crab','rootHound'],'fen-2':['healerV3','effigy','drownedV3'],'fen-3':['golem','crab'],
  'settlement-1':['drownedV3','rootHound'],'settlement-2':['effigy','crab','healerV3'],'settlement-3':['effigy','rootHound'],
  'altar-1':['drownedV3','crab'],'altar-2':['healerV3','golem'],
  'heart-1':['golem','drownedV3'],'heart-2':['effigy','healerV3','rootHound']
 });
 const NODES=freeze(NODES_V2.map(n=>{
  const [speaker,intro,outro]=NEW_STORY[n.id], [name,waveNames]=PLACES[n.id];
  const waves=n.waves.map((w,index)=>w.id==='heart-3'?{...boss(w.id,'Глухомор','glukhomor'),intro:'Он держится на одной руке. Пока вторая сторона портала удерживает его тело, не дай ему подняться.'}:
    w.id==='altar-3'?{...w,intro:'Ты опоздал. Души уже у Глухомора.'}:
    {...w,title:waveNames[index],enemies:NEW_WAVES[w.id].map(k=>ENEMIES[k])});
  return {...n,name,title:name,speaker,intro,outro,waves,enemies:waves.flatMap(w=>w.enemies),
   ...(waves.at(-1)?.bossKind?{bossKind:waves.at(-1).bossKind}:{})};
 }));
 const roster=version=>version===3?NODES:version===2?NODES_V2:LEGACY_NODES;
 const byId=id=>NODES.find(n=>n.id===id)||null;
 const storyVersion=p=>p?.storyVersion===3?3:2;
 const storyNodes=progress=>roster(storyVersion(progress));
 const encounterNode=run=>roster(run?.rosterVersion).find(n=>n.id===run?.nodeId)||null;
 const DIFFICULTY=freeze([{hp:1,damage:1,crit:5},{hp:1.15,damage:1.2,crit:8},{hp:1.3,damage:1.4,crit:12},
  {hp:1.5,damage:1.65,crit:16},{hp:1.75,damage:2,crit:20}]);
 const item=(id,name,rarity,slot,stats,extra={})=>({id,name,slot,quality:rarity,rarity,stats,...stats,...extra});
 const LOOT=freeze([
  item('reed-ring','Кольцо тростниковой тропы','rare','ring',{agi:8,sta:7}),
  item('keeper-talisman','Оберег привратника','rare','neck',{def:5,sta:10}),
  item('quiet-mantle','Плащ беззвучной воды','rare','back',{int:8,def:4}),
  item('flooded-bell-ring','Перстень затонувшего колокола','epic','ring',{int:13,crit:6}),
  item('seals-talisman','Оберег раскрытой печати','epic','neck',{str:12,sta:14})
 ]);
 const QUESTS_V2=freeze([
  {id:'letter',name:'Пропавший дозор',summary:'Гаррет просит найти двух дозорных и помочь жителям выбраться из затопленных домов.',
   objective:{nodeId:'altar',stars:1,text:'Пройти Затопленную часовню и найти второго дозорного.'},reward:{gold:86,xp:160,items:[],materials:[]},story:true},
  {id:'lamps',name:'Вернуть огни',summary:'Рыбачка просит найти путь между погасшими вехами.',
   objective:{nodeId:'fen',stars:1,text:'Очистить путь у Тихого плёса.'},availableAfter:'causeway',
   reward:{gold:50,xp:95,items:[],materials:[{key:'swamp-reed',name:'Крепкий болотный тростник',amount:2}]}},
  {id:'survivors',name:'Последняя лодка',summary:'Рыбачка готовит лодку. Освободи оставшихся, чтобы всем хватило места.',
   objective:{nodeId:'heart',stars:1,text:'Победить Хранителя и открыть затвор, чтобы спасти оставшихся жителей.'},availableAfter:'settlement',
   reward:{gold:102,xp:180,items:[],materials:[{key:'swamp-seal-fragment',name:'Осколок болотной печати',amount:2}]}},
  {id:'tide',name:'Третья волна тумана',summary:'Проводники хотят знать, безопасна ли дорога в самый густой туман. Для сюжета это не требуется.',
   objective:{nodeId:'fen',stars:3,text:'Пройти Тихий плёс на 3 ★.'},availableAfter:'fen',
   reward:{gold:100,xp:135,items:[],materials:[{key:'swamp-reed',name:'Крепкий болотный тростник',amount:4}]}},
  {id:'bell',name:'Колокол без эха',summary:'Кто-то снова завёл механизм под часовней. Проверь, сможет ли он работать после повторного боя.',
   objective:{nodeId:'heart',stars:4,text:'Пройти Сердце топей на 4 ★.'},availableAfter:'heart',
   reward:{gold:150,xp:200,items:[LOOT[3]],materials:[{key:'swamp-seal-fragment',name:'Осколок болотной печати',amount:3}]}}
 ]);
 const QUEST_COPY=freeze({
  letter:['Остановить Старую ведьму','Я видел, что творится у домов. Люди живы, но ведьма отняла у них души. Ищи её в часовне, пока она не открыла портал.','Победить Старую ведьму в Затопленной часовне.'],
  lamps:['Расчистить переправу','Я не пущу дозорных по настилу, пока там сидят твари. Расчисти дорогу к острову.','Пройти Проклятая гать.'],
  survivors:['Вернуть души жителям','Мой отец так и не очнулся. Если Глухомор ещё не забрал души насовсем, мы можем вернуть их.','Победить Глухомора в Чёрном провале.'],
  tide:['Третья волна тумана','Мои дозорные не видят дальше настила. Если справишься в густом тумане, я снова пущу их по гати.','Пройти Проклятая гать на 3 ★.'],
  bell:['Эхо Глухомора','Я до сих пор слышу гул из провала. Если захочешь снова туда спуститься, расскажи, что найдёшь.','Пройти Чёрный провал на 4 ★.']
 });
 const QUESTS=freeze(QUESTS_V2.map(q=>{
  const [name,summary,text]=QUEST_COPY[q.id];
  return {...q,name,summary,objective:{...q.objective,text},...(q.id==='survivors'?{availableAfter:'altar'}:{})};
 }));
 const storyQuests=p=>storyVersion(p)===3?QUESTS:QUESTS_V2;
 function createProgress(){return {version:VERSION,storyVersion:3,completed:[],stars:{},quests:{},claimedRuns:[]};}
 function readProgress(raw){
  if(!record(raw)||raw.version!==VERSION||(raw.storyVersion!==undefined&&raw.storyVersion!==3)||!Array.isArray(raw.completed)||!record(raw.stars)||!record(raw.quests)||!Array.isArray(raw.claimedRuns))return null;
  if(raw.completed.length>NODES.length||raw.completed.some((id,i)=>id!==NODES[i].id)||
    Object.keys(raw.stars).length!==raw.completed.length||Object.entries(raw.stars).some(([id,n])=>!raw.completed.includes(id)||!integer(n,1,5))||
    raw.claimedRuns.length<raw.completed.length||raw.claimedRuns.some(id=>!validId(id))||new Set(raw.claimedRuns).size!==raw.claimedRuns.length)return null;
  for(const [id,v] of Object.entries(raw.quests)){
    const q=storyQuests(raw).find(x=>x.id===id);
    if(!q||(v!=='accepted'&&v!=='claimed')||(q.availableAfter&&!raw.completed.includes(q.availableAfter))||
       v==='claimed'&&!(raw.stars[q.objective.nodeId]>=q.objective.stars))return null;
  }
  return {version:VERSION,...(raw.storyVersion===3?{storyVersion:3}:{}),completed:raw.completed.slice(),stars:{...raw.stars},quests:{...raw.quests},claimedRuns:raw.claimedRuns.slice()};
 }
 function access({level,greenwoodCleared}={}){
  if(greenwoodCleared!==true)return {ok:false,reason:'Нужно пройти Крепость Рейнара в Зеленолесье.'};
  if(level!==undefined&&(!Number.isFinite(level)||level<1))return {ok:false,reason:'Сначала выбери героя.'};
  return {ok:true,reason:''};
 }
 function canEnter(o){return access(o).ok;}
 function nodeAccess(progress,id,stars=1){
  const i=NODES.findIndex(n=>n.id===id);
  if(!Array.isArray(progress?.completed)||!record(progress?.stars)||i<0)return {ok:false,maxStars:0,reason:'Такой точки нет.'};
  if(i>0&&!progress.completed.includes(NODES[i-1].id))return {ok:false,maxStars:0,reason:'Сначала пройди: '+NODES[i-1].name+'.'};
  const maxStars=Math.min(5,(progress.stars[id]||0)+1);
  return {ok:integer(stars,1,maxStars),maxStars,reason:integer(stars,1,maxStars)?'':'Сначала победи на предыдущей сложности.'};
 }
 function seededKey(seed,key){
  let a=(seed^0x811c9dc5)>>>0;
  for(let i=0;i<key.length;i++)a=Math.imul(a^key.charCodeAt(i),0x01000193)>>>0;
  return ()=>{a=(a+0x6d2b79f5)>>>0;let x=Math.imul(a^(a>>>15),a|1);x^=x+Math.imul(x^(x>>>7),x|61);return ((x^(x>>>14))>>>0)/4294967296;};
 }
 function createRun({progress,nodeId,stars=1,level,seed,id}={}){
  if(!readProgress(progress)||!nodeAccess(progress,nodeId,stars).ok||progress.claimedRuns.includes(id)||!integer(level,1,999)||!integer(seed,0,0xffffffff)||!validId(id))
   throw new TypeError('Invalid Swamp run options');
  return {version:VERSION,rosterVersion:storyVersion(progress),id,nodeId,stars,level:Math.min(level,20),seed,waveIndex:0,enemyIndex:0};
 }
 function readRun(raw){
  if(!record(raw)||raw.version!==VERSION||!validId(raw.id)||!integer(raw.level,1,20)||!integer(raw.stars,1,5)||!integer(raw.seed,0,0xffffffff))return null;
  const rosterVersion=raw.rosterVersion===undefined?1:raw.rosterVersion;
  if(!integer(rosterVersion,1,ROSTER_VERSION))return null;
  const node=encounterNode({...raw,rosterVersion});
  if(!node||!integer(raw.waveIndex,0,node.waves.length)||
      !integer(raw.enemyIndex,0,node.waves[raw.waveIndex]?.enemies.length??0))return null;
  return {version:VERSION,rosterVersion,id:raw.id,nodeId:raw.nodeId,stars:raw.stars,level:raw.level,seed:raw.seed,waveIndex:raw.waveIndex,enemyIndex:raw.enemyIndex};
 }
 function current(run){return encounterNode(run)?.waves[run.waveIndex]||null;}
 function finishEnemy(run,expectedEnemyIndex){
  const wave=current(run);
  if(!wave||run.enemyIndex!==expectedEnemyIndex||run.enemyIndex>=wave.enemies.length)return null;
  return {...run,enemyIndex:run.enemyIndex+1};
 }
 function finishWave(run){
  const wave=current(run);
  if(!wave||run.enemyIndex!==wave.enemies.length)return null;
  return {...run,waveIndex:run.waveIndex+1,enemyIndex:0};
 }
 function isSuccessful(run){const node=byId(run?.nodeId);return !!(node&&run.waveIndex===node.waves.length&&run.enemyIndex===0);}
 function gear(template,id,level){return {...template,id,templateId:template.id,kind:'equipment',level,stats:{...template.stats}};}
 function rewardFor(run){
  const node=byId(run?.nodeId);if(!node)return null;
  const i=NODES.indexOf(node),key='swamp-'+run.id+'-'+run.nodeId,rng=seededKey(run.seed,node.id);
  const rarity=rng()<(0.10+i*.025+run.stars*.06)?'epic':'rare';
  const pool=LOOT.filter(x=>x.rarity===rarity);
  const choice=pool[Math.floor(rng()*pool.length)];
  const material=i<3?{key:'swamp-reed',name:'Крепкий болотный тростник'}:{key:'swamp-seal-fragment',name:'Осколок болотной печати'};
  return {id:key,source:node.id,gold:36+i*13+run.stars*9,xp:58+i*20+run.stars*15,
   items:[gear(choice,key+'-'+choice.id,run.level)],materials:[{...material,amount:2+run.stars}]};
 }
 function complete(progress,run){
  if(!readProgress(progress)||!readRun(run)||!isSuccessful(run)||!nodeAccess(progress,run.nodeId,run.stars).ok||progress.claimedRuns.includes(run.id))return null;
  const best=progress.stars[run.nodeId]||0, first=best===0, node=byId(run.nodeId);
  const updated={...progress,completed:first?[...progress.completed,run.nodeId]:progress.completed.slice(),
   stars:{...progress.stars,[run.nodeId]:Math.max(best,run.stars)},claimedRuns:[...progress.claimedRuns,run.id]};
  return {progress:updated,reward:rewardFor(run),first};
 }
 function questState(progress,id){
  const q=storyQuests(progress).find(x=>x.id===id);
  if(!q||!progress||(q.availableAfter&&!progress.completed.includes(q.availableAfter)))return 'locked';
  if(progress.quests[id]==='claimed')return 'claimed';
  if(progress.quests[id]!=='accepted')return 'available';
  return (progress.stars[q.objective.nodeId]||0)>=q.objective.stars?'ready':'accepted';
 }
 function acceptQuest(progress,id){
  if(questState(progress,id)!=='available')return null;
  return {...progress,quests:{...progress.quests,[id]:'accepted'}};
 }
 function claimQuest(progress,id,level=10){
  if(questState(progress,id)!=='ready'||!integer(level,1,999))return null;
  const q=storyQuests(progress).find(x=>x.id===id),r=q.reward,key='swamp-quest-'+id;
  return {progress:{...progress,quests:{...progress.quests,[id]:'claimed'}},
   reward:{id:key,source:id,gold:r.gold,xp:r.xp,items:r.items.map(t=>gear(t,key+'-'+t.id,Math.min(20,level))),
    materials:r.materials.map(m=>({...m}))}};
 }
 function scaleEnemy(profile,run){
  const node=byId(run.nodeId),d=DIFFICULTY[run.stars-1],predicted=Math.max(run.level,node.level);
  const enemyLvl=Math.min(20,Math.max(node.level,predicted));
  // HP is star-scaled here; native enemyDifficulty handles stars for damage and crit.
  const delta=enemyLvl-10,elite=run.stars>=3&&!profile.isBoss&&profile.kind!=='swampLeech';
  // On the story tier, keep all Keeper phases, tells and mechanics, but leave
  // room to recover from one missed defensive action with campaign-level gear.
  const storyKeeper=run.nodeId==='heart'&&run.stars===1&&[ENEMIES.keeper.kind,ENEMIES.glukhomor.kind].includes(profile.kind)&&profile.isBoss;
  const hp=Math.round(profile.hp*d.hp*(1+delta*.105)*(elite?1.12:1)*(storyKeeper ? .8 : 1));
  return {...profile,hp,maxHp:hp,level:enemyLvl,isElite:profile.isElite||elite,atk:Math.round(profile.atk*(1+delta*.070)*(storyKeeper ? .83 : 1)),
   def:profile.def+Math.floor(delta*.55),xp:profile.xp+delta*3,gold:profile.gold+delta*2};
 }
 const MOVES=freeze({
  soulTide:{id:'soul-tide',cue:'ЗАЩИТИСЬ ОТ ТОЛЧКА',label:'Толчок из портала',animation:'heavy_attack',windup:1540,power:1.55},
  portalSlam:{id:'portal-slam',cue:'ПРЕРВИ УДАР',label:'Удар Глухомора',animation:'heavy_attack',windup:1720,power:1.8,stunMs:800},
  soulSurge:{id:'soul-surge',cue:'ЗАЩИТИСЬ ОТ РАЗЛИВА',label:'Чёрный разлив',animation:'heavy_attack',windup:1510,power:1.95},
  tide:{id:'tide',cue:'ЗАЩИТИСЬ ОТ ПРИЛИВА',label:'Горький прилив',animation:'heavy_attack',windup:1540,power:1.32,bleedTurns:2,bleedPower:.2},
  rattle:{id:'rattle',cue:'ПРЕРВИ ЗВОН',label:'Подводный звон',animation:'heavy_attack',windup:1400,power:1.46,stunMs:950},
  curse:{id:'curse',cue:'ПРЕРВИ ПРОКЛЯТИЕ',label:'Заклятие мокрой печати',animation:'heavy_attack',windup:1720,power:1.8,bleedTurns:3,bleedPower:.24},
  mire:{id:'mire',label:'Удар вязкой земли',animation:'heavy_attack',windup:1530,power:1.60,stunMs:1050},
  stone:{id:'stone',label:'Каменная стойка',animation:'idle',windup:870,power:0,guardMs:2090,guardMultiplier:.58},
  quake:{id:'quake',label:'Надлом печати',animation:'heavy_attack',windup:1780,power:1.94},
  sweep:{id:'sweep',cue:'ДВА УДАРА · ЗАЩИТА',label:'Разлив топей',animation:'heavy_attack',windup:1330,power:1.81,hits:2,hitGapMs:660,beatCue:true},
  collapse:{id:'collapse',label:'Обвал подземных плит',animation:'heavy_attack',windup:1480,power:2.15,stunMs:1250}
 });
 const OLD_ROLE_MOVES=freeze({
  swampReedArcher:{id:'reed-pin',label:'Метка вязкой стрелы',animation:'heavy_attack',windup:1120,power:1.12,markMs:5200,markPower:1.32,hint:'Заблокируй стрелу или следующий выстрел.'},
  swampShellguard:{id:'shell-ward',label:'Сомкнуть щит',animation:'heavy_attack',windup:860,noRush:true,power:0,guardMs:1800,guardMultiplier:.43,openingMs:2500,openingPower:1.38,hint:'Прерви стойку или бей, когда щит опустится.'},
  swampMireHerbalist:{id:'mire-tonic',label:'Смоляной настой',animation:'heavy_attack',windup:1560,noRush:true,power:0,healFraction:.17,healUses:2,hint:'Прерви настой до окончания полосы.'},
  swampReedStalker:{id:'reed-double',label:'Два лезвия',animation:'heavy_attack',windup:1010,power:1.42,hits:2,hitGapMs:565,hint:'Второй выпад запаздывает. Заблокируй его или оглуши врага.'},
  swampLeech:{id:'leech-sap',label:'Присосаться',animation:'heavy_attack',windup:1000,power:1.08,sapFactor:.8,hint:'Блок не даст пиявке восстановить здоровье.'},
  swampDrowned:{id:'drowned-mud',label:'Рывок из ила',animation:'heavy_attack',windup:1240,power:1.30,stunMs:520,hint:'Прерви рывок или прими его на щит.'},
  swampBogWitch:{id:'bog-needle',label:'Тиновая игла',animation:'heavy_attack',windup:1360,power:1.18,bleedTurns:2,hint:'Заблокируй удар, иначе начнётся кровотечение.'},
  swampGuardian:{id:'bog-press',label:'Каменный пролом',animation:'heavy_attack',windup:1420,power:1.56,hint:'Отрази тяжёлый удар щитом.'}
 });
 const ROLE_MOVES=freeze({...OLD_ROLE_MOVES,
  swampOccultHealer:OLD_ROLE_MOVES.swampMireHerbalist,swampDrownedV3:OLD_ROLE_MOVES.swampDrowned,
  swampArmoredCrab:{...OLD_ROLE_MOVES.swampShellguard,label:'Прикрыться клешнёй',cue:'БЕЙ, КОГДА ОПУСТИТ КЛЕШНЮ',hint:'Прерви защиту или бей, когда клешня опустится.'},
  swampReedEffigy:{id:'reed-swipe',cue:'ЗАЩИТИСЬ ОТ РАЗМАХА',label:'Размах камышом',animation:'heavy_attack',windup:1250,power:1.3},
  swampRootHound:{id:'root-bite',cue:'ЗАЩИТИСЬ ОТ БРОСКА',label:'Бросок гончей',animation:'heavy_attack',windup:1120,power:1.45},
  swampMudGolem:{id:'mud-slam',cue:'ПРЕРВИ ОБВАЛ',label:'Иловый обвал',animation:'heavy_attack',windup:1560,power:1.58,stunMs:620}
 });
 function roleMove(kind,{hp,maxHp,healUses=0}={}){
  const m=ROLE_MOVES[kind];
  if(!m||!(hp>0)||!(maxHp>0))return null;
  if(m.healFraction&&(hp>maxHp*.82||healUses>=m.healUses))return null;
  return {...m,interruptible:true};
 }
 function bossPhase(kind,hp,maxHp){
  if(!Object.hasOwn(BOSSES,kind)||!Number.isFinite(hp)||!Number.isFinite(maxHp)||hp<=0||maxHp<=0)return null;
  return hp<=maxHp*.30?'rage':hp<=maxHp*.65?'flood':'opening';
 }
 function bossMove(kind,{hp,maxHp,sequence=0,stars=1,opening=false}={}){
  const phase=bossPhase(kind,hp,maxHp);
  if(!phase||!integer(sequence,0,10000000)||!integer(stars,1,5))return null;
  const harder=stars>=4;
  const rotation=kind==='swampBogWitch'
   ?({opening:['tide','rattle'],flood:['rattle','tide','curse'],rage:harder?['curse','rattle','sweep']:['curse','rattle']})[phase]
   :kind==='swampGlukhomor'?({opening:['soulTide','portalSlam'],flood:['portalSlam','soulTide','soulSurge'],rage:harder?['soulSurge','portalSlam','soulSurge']:['soulSurge','portalSlam']})[phase]
   :({opening:['mire','stone'],flood:['quake','stone','mire'],rage:harder?['collapse','sweep','quake']:['quake','sweep','mire']})[phase];
  const move=MOVES[rotation[sequence%rotation.length]];
  return {...move,phase,windup:move.windup+(opening?100:0),interruptible:true};
 }
 return freeze({NAME,CHAPTER,VERSION,ROSTER_VERSION,GREENWOOD_FINALE,NODES,QUESTS,ENEMIES,BOSSES,LOOT,MOVES,DIFFICULTY,
  getNode:byId,storyNodes,storyQuests,storyVersion,encounterNode,ROLE_MOVES,roleMove,createProgress,readProgress,access,canEnter,nodeAccess,
  createRun,readRun,current,finishEnemy,finishWave,isSuccessful,complete,rewardFor,
  questState,acceptQuest,claimQuest,scaleEnemy,bossPhase,bossMove});
});

