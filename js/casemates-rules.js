/* Pure Casemates campaign rules. Rendering, battle clocks, and storage belong to the game. */
(function (root, make) {
  const api=make();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.NoctarisCasemates=api;
})(typeof globalThis!=='undefined'?globalThis:this, function () {
  'use strict';
  const NAME='Казематы Веридана', VERSION=1, RUINS_NODE=3;
  const QUEST=Object.freeze({
    id:'veridan-casemates-prisoners', title:'Узники забытой крепости',
    intro:'В Казематах ещё держат пленников из окрестных деревень. Гаррет просит вывести их живыми.',
    rescue:'Камеры открыты. Пленники могут вернуться домой.',
    report:'Мы уже не надеялись увидеть этих людей живыми. Спасибо. Поставлю дозор у ворот — больше Изгои сюда не вернутся.'
  });
  const deepFreeze=o=>{if(o&&typeof o==='object'&&!Object.isFrozen(o)){for(const v of Object.values(o))deepFreeze(v);Object.freeze(o);}return o;};
  const int=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
  const isRecord=o=>!!o&&typeof o==='object'&&!Array.isArray(o);
  const enemy=(kind,name,hp,atk,def,xp,gold,extra={})=>({kind,sprite:kind,name,hp,maxHp:hp,atk,def,xp,gold,color:'#77614f',eyeColor:'#d7b582',...extra});
  const ENEMIES=deepFreeze({
    sword:enemy('swordsman','Мечник тюремной стражи',100,15,5,31,14),
    bow:enemy('ranger','Стрелок тюремной стражи',85,18,3,31,14),
    brute:enemy('brute','Тяжёлый тюремщик',145,18,7,42,19),
    veteran:enemy('veteran','Ветеран Изгоев',136,17,7,41,18,{isElite:true}),
    mage:enemy('renegadeMage','Маг-отступник',99,19,3,36,16),
    bodyguard:enemy('veteran','Телохранитель коменданта',157,19,8,46,21,{isElite:true}),
    officer:enemy('swordsman','Командир караула',147,20,7,43,20,{isElite:true}),
    elite:enemy('eliteRenegadeMage','Элитная отступница',123,21,4,49,22,{isElite:true,color:'#9b6bd4'}),
    reserveSword:enemy('swordsman','Резервный страж',104,16,5,0,0,{isReinforcement:true}),
    reserveBow:enemy('ranger','Резервный стрелок',86,17,4,0,0,{isReinforcement:true})
  });
  const BOSSES=deepFreeze({
    casWarden:{
      ...enemy('casWarden','Надзиратель',465,21,9,170,62,{isBoss:true}),
      intro:'Кто позволил тебе войти? Здесь я решаю, кому выходить на свободу.',
      rageAt:.30
    },
    casExecutioner:{
      ...enemy('casExecutioner','Палач',545,23,8,195,73,{isBoss:true}),
      intro:'Слышишь, как тихо в коридорах? Скоро и ты замолчишь.',
      rageAt:.30
    },
    casCommandant:{
      ...enemy('casCommandant','Комендант',675,24,11,255,94,{isBoss:true}),
      intro:'Рейнар доверил мне эту крепость. Пока я жив, ни один пленник не выйдет за ворота.',
      reinforcementsAt:.70,rageAt:.30
    }
  });
  const wave=(id,section,title,...keys)=>({id,section,title,type:'wave',enemies:keys.map(k=>ENEMIES[k])});
  const boss=(id,section,bossKind)=>({id,section,type:'boss',title:BOSSES[bossKind].name,bossKind,enemies:[BOSSES[bossKind]]});
  const rest=(id,section)=>({id,section,type:'rest',title:'Привал',hpFraction:.25,resourceFraction:.25});
  const ROUTE=deepFreeze([
    wave('corridor-1','corridors','Коридоры I','sword','bow'),
    wave('corridor-2','corridors','Коридоры II','sword','brute'),
    wave('corridor-3','corridors','Коридоры III','bow','sword','brute'),
    boss('warden','corridors','casWarden'),
    rest('rest-warden','corridors'),
    wave('barracks-1','barracks','Казармы I','veteran','sword'),
    wave('barracks-2','barracks','Казармы II','mage','veteran'),
    wave('barracks-3','barracks','Казармы III','veteran','mage','brute'),
    boss('executioner','barracks','casExecutioner'),
    rest('rest-executioner','barracks'),
    wave('hall-1','command-hall','Командный зал I','bodyguard','officer'),
    wave('hall-2','command-hall','Командный зал II','elite','bodyguard'),
    wave('hall-3','command-hall','Командный зал III','officer','elite','bodyguard'),
    boss('commandant','command-hall','casCommandant'),
    {id:'rescue',section:'command-hall',type:'rescue',title:'Освободить пленников'},
    {id:'chest',section:'command-hall',type:'chest',title:'Сундук казематов'}
  ]);
  // Only fresh one-star attempts use this route. Step IDs and boss/rest
  // cursors stay identical; the saved pace marker distinguishes old waves.
  const spareGuards={'corridor-3':1,'barracks-3':0,'hall-3':2};
  const SHORT_ROUTE=deepFreeze(ROUTE.map(step=>{
    if(!Object.hasOwn(spareGuards,step.id))return step;
    const skip=spareGuards[step.id];
    return {...step,enemies:step.enemies.filter((_,i)=>i!==skip),reserveLoot:step.enemies[skip]};
  }));
  function routeFor(run){return run?.pace===1?SHORT_ROUTE:ROUTE;}
  const DIFFICULTY=deepFreeze([
    {hp:1,damage:1,crit:5},{hp:1.15,damage:1.20,crit:8},{hp:1.30,damage:1.40,crit:12},
    {hp:1.50,damage:1.65,crit:16},{hp:1.75,damage:2,crit:20}
  ]);
  const ITEM=(id,name,rarity,slot,stats,extra={})=>({id,name,rarity,slot,stats,...extra});
  const LOOT=deepFreeze({
    warden:[
      ITEM('warden-ring','Кольцо надзирателя','epic','ring',{sta:7,def:4}),
      ITEM('forgotten-prison-key','Ключ забытой темницы','epic','neck',{agi:5,sta:6}),
      ITEM('iron-shackles-gloves','Перчатки железных оков','rare','hands',{sta:4,def:3},{armorType:'plate'}),
      ITEM('gaoler-belt','Пояс тюремщика','rare','waist',{str:4,sta:3},{armorType:'leather'})
    ],
    executioner:[
      ITEM('executioner-axe','Секира палача','epic','weapon',{atk:15,str:7},{weaponType:'axe',hands:2}),
      ITEM('blood-oath-ring','Перстень кровавой клятвы','epic','ring',{str:5,crit:4}),
      ITEM('silence-hood','Капюшон безмолвия','rare','helmet',{int:5,sta:3},{armorType:'cloth'}),
      ITEM('final-verdict-gauntlets','Рукавицы последнего приговора','rare','hands',{str:4,def:3},{armorType:'plate'})
    ],
    commandant:[
      ITEM('commandant-seal','Печать коменданта','epic','neck',{sta:7,int:5}),
      ITEM('forgotten-garrison-shield','Щит забытого гарнизона','epic','offhand',{def:10,sta:6},{weaponType:'shield'}),
      ITEM('royal-order-ring','Перстень королевского приказа','epic','ring',{int:5,crit:4}),
      ITEM('prison-guard-blade','Клинок тюремной стражи','rare','weapon',{atk:10,str:4},{weaponType:'sword',hands:1}),
      ITEM('prison-mage-mantle','Мантия тюремного мага','rare','back',{int:5,sta:3},{armorType:'cloth'}),
      ITEM('iron-bastion-boots','Сапоги железного бастиона','rare','boots',{def:4,sta:3},{armorType:'plate'})
    ]
  });
  const COMMANDANT_FIRST_NOTICE='За первую победу над Комендантом: Сигнет коменданта с основной характеристикой твоего класса.';
  const COMMANDANT_PRIMARY=Object.freeze({warrior:'str',paladin:'str',berserker:'str',rogue:'agi',hunter:'agi',mage:'int',priest:'int',necromancer:'int'});
  function firstCommandantEligible(state,run){
    return !!run&&!state?.commandantFirstReward&&!state?.best&&!state?.clears&&state?.quest!=='completed'&&
      !run.claimed.includes('commandant');
  }
  const REWARD_SOURCES=Object.freeze(['warden','executioner','commandant','chest']);
  const idOK=s=>typeof s==='string'&&/^[A-Za-z0-9_-]{1,80}$/.test(s);
  function access({level,ruinsCleared}={}) {
    if(!Number.isFinite(level)||level<5)return {ok:false,reason:'Нужен 5-й уровень.'};
    if(ruinsCleared!==true)return {ok:false,reason:'Нужно завершить Забытые каменные руины.'};
    return {ok:true,reason:''};
  }
  function canEnter(o){return access(o).ok;}
  function createRun({stars=1,level,seed,id,shortened=false}={}) {
    if(!int(level,5,999)||!int(stars,1,5)||!int(seed,0,0xffffffff)||!idOK(id))throw new TypeError('Invalid Casemates run options');
    return {version:VERSION,id,seed,stars,level:Math.min(10,level),stepIndex:0,enemyIndex:0,boss:null,rests:[],claimed:[],...(shortened&&stars===1?{pace:1}:{})};
  }
  function readRun(raw) {
    if(!isRecord(raw)||raw.version!==VERSION||!idOK(raw.id)||!int(raw.seed,0,0xffffffff)||!int(raw.stars,1,5)||
      !int(raw.level,5,10)||!int(raw.stepIndex,0,ROUTE.length)||!int(raw.enemyIndex,0,3))return null;
    if(raw.pace!==undefined&&(raw.pace!==1||raw.stars!==1))return null;
    const step=routeFor(raw)[raw.stepIndex];
    if(step?.type==='wave'?raw.enemyIndex>step.enemies.length:raw.enemyIndex!==0)return null;
    const seen=(input,allowed)=>Array.isArray(input)&&input.every(id=>allowed.includes(id))&&new Set(input).size===input.length;
    const isAtOrPast=(id)=>ROUTE.findIndex(s=>s.id===id)<=raw.stepIndex;
    const wasPassed=(id)=>ROUTE.findIndex(s=>s.id===id)<raw.stepIndex;
    if(!seen(raw.claimed,REWARD_SOURCES.filter(wasPassed))||!seen(raw.rests,['rest-warden','rest-executioner'].filter(isAtOrPast)))return null;
    let checkpoint=null;
    if(raw.boss!==null){
      const b=raw.boss;
      if(step?.type!=='boss'||!isRecord(b)||b.kind!==step.bossKind||!int(b.hp,0,10000000)||!int(b.maxHp,1,10000000)||
        b.hp>b.maxHp||!int(b.sequence,0,10000000)||!int(b.guardIndex,0,2)||typeof b.guardsStarted!=='boolean'||
        (b.guardIndex>0&&!b.guardsStarted)||(b.guardsStarted&&b.kind!=='casCommandant')||
        (b.guardsStarted&&b.guardIndex<2&&b.hp<=0)||(b.guardsStarted&&b.hp*10>b.maxHp*7))return null;
      checkpoint={kind:b.kind,hp:b.hp,maxHp:b.maxHp,sequence:b.sequence,guardIndex:b.guardIndex,guardsStarted:b.guardsStarted};
    }
    return {version:VERSION,id:raw.id,seed:raw.seed,stars:raw.stars,level:raw.level,stepIndex:raw.stepIndex,
      enemyIndex:raw.enemyIndex,boss:checkpoint,rests:raw.rests.slice(),claimed:raw.claimed.slice(),...(raw.pace===1?{pace:1}:{})};
  }
  function current(run){return routeFor(run)[run?.stepIndex]??null;}
  function advance(run,expectedStepId) {
    const step=current(run);
    if(!step||step.id!==expectedStepId)return null;
    // Runtime calls only after completing the encounter or explicit interaction.
    if(step.type==='wave'&&run.enemyIndex!==step.enemies.length)return null;
    if(step.type==='boss'&&(!run.boss||run.boss.hp!==0))return null;
    return {...run,stepIndex:run.stepIndex+1,enemyIndex:0,boss:null};
  }
  function finishEnemy(run,expectedEnemyIndex) {
    const step=current(run);
    if(step?.type!=='wave'||run.enemyIndex!==expectedEnemyIndex||run.enemyIndex>=step.enemies.length)return null;
    return {...run,enemyIndex:run.enemyIndex+1};
  }
  function useRest(run,expectedStepId) {
    const step=current(run);
    if(step?.type!=='rest'||step.id!==expectedStepId||run.rests.includes(step.id))return null;
    return {run:{...run,rests:[...run.rests,step.id]},hpFraction:step.hpFraction,resourceFraction:step.resourceFraction};
  }
  function scaleEnemy(profile,run) {
    const d=DIFFICULTY[run.stars-1];
    const extra=run.level-5;
    const hp=Math.round(profile.hp*d.hp*(1+extra*.13));
    return {...profile,hp,maxHp:hp,atk:Math.round(profile.atk*(1+extra*.105)),
      def:profile.def+Math.floor(extra*.65),xp:profile.xp?profile.xp+extra*4:0,gold:profile.gold?profile.gold+extra*2:0,level:run.level};
  }
  function initBoss(run,maxHp) {
    const step=current(run);
    if(step?.type!=='boss'||!int(maxHp,1,10000000))return null;
    if(run.boss)return run.boss.maxHp===maxHp?run:null;
    return {...run,boss:{kind:step.bossKind,hp:maxHp,maxHp,sequence:0,guardIndex:0,guardsStarted:false}};
  }
  function recordBossHealth(run,hp,sequence=run?.boss?.sequence) {
    const b=run?.boss;
    if(!b||!int(hp,0,b.hp)||!int(sequence,b.sequence,10000000)||reinforcement(run))return null;
    if(b.kind==='casCommandant'&&!b.guardsStarted&&hp*10<=b.maxHp*7) {
      // A single capped crossing guarantees the reinforcement phase even after a critical hit.
      const gate=Math.max(1,Math.floor(b.maxHp*.7));
      if (gate*10>b.maxHp*7)return {...run,boss:{...b,hp,sequence}}; // only possible for a synthetic 1-HP boss
      return {...run,boss:{...b,hp:Math.max(hp,gate),sequence,guardsStarted:true}};
    }
    return {...run,boss:{...b,hp,sequence}};
  }
  function reinforcement(run) {
    const b=run?.boss;
    if(!b?.guardsStarted||b.guardIndex>=2)return null;
    return [ENEMIES.reserveSword,ENEMIES.reserveBow][b.guardIndex];
  }
  function finishReinforcement(run,expectedGuardIndex) {
    if(!reinforcement(run)||run.boss.guardIndex!==expectedGuardIndex)return null;
    return {...run,boss:{...run.boss,guardIndex:run.boss.guardIndex+1}};
  }
  function bossPhase(kind,hp,maxHp) {
    const b=BOSSES[kind];
    if(!b||!Number.isFinite(hp)||!Number.isFinite(maxHp)||maxHp<=0||hp<=0)return null;
    const pct=hp/maxHp;
    return pct<=b.rageAt?'rage':kind==='casCommandant'?(pct<=b.reinforcementsAt?'command':'defense'):'normal';
  }
  const MOVES=deepFreeze({
    chain:{id:'chain',label:'Цепь надзирателя',animation:'heavy_attack',windup:1450,power:1.25,stunMs:1250},
    sweep:{id:'sweep',label:'Круговой взмах',animation:'heavy_attack',windup:1720,power:1.72},
    wardenGuard:{id:'wardenGuard',label:'Стойка надзирателя',animation:'idle',windup:750,power:0,guardMs:1950,guardMultiplier:.62},
    wardenRage:{id:'wardenRage',label:'Ярость надзирателя',animation:'heavy_attack',windup:1250,power:1.85},
    axe:{id:'axe',label:'Рассечение',animation:'attack',windup:1150,power:1.15,bleedTurns:2,bleedPower:.20},
    execution:{id:'execution',label:'Казнь',animation:'heavy_attack',windup:1850,power:2.15},
    flurry:{id:'flurry',label:'Серия ударов',animation:'heavy_attack',windup:1350,power:1.62,hits:3,hitGapMs:660,beatCue:true,hint:'Палач наносит три удара. Между взмахами можно защититься или прервать серию.'},
    executionRage:{id:'executionRage',label:'Ярость палача',animation:'heavy_attack',windup:1390,power:2.05,bleedTurns:3,bleedPower:.19},
    bash:{id:'bash',label:'Удар щитом',animation:'heavy_attack',windup:1420,power:1.26,stunMs:1100},
    shield:{id:'shield',label:'Оборонительная стойка',animation:'idle',windup:820,power:0,guardMs:2250,guardMultiplier:.52,riposte:true},
    order:{id:'order',label:'Приказ страже',animation:'heavy_attack',windup:1600,power:1.45},
    riposte:{id:'riposte',label:'Контратака коменданта',animation:'attack',windup:950,power:1.43},
    finalAssault:{id:'finalAssault',label:'Последний натиск',animation:'heavy_attack',windup:1380,power:1.96,hits:3,hitGapMs:720,beatCue:true,parryFirst:true,hint:'Последний натиск: три удара. Защищайся или прерви серию между взмахами.'}
  });
  const ROTATIONS=deepFreeze({
    casWarden:{normal:['chain','sweep','wardenGuard','sweep'],rage:['wardenRage','chain','sweep']},
    casExecutioner:{normal:['axe','execution','flurry'],rage:['executionRage','execution','flurry']},
    casCommandant:{defense:['bash','shield','bash'],command:['order','shield','bash'],rage:['finalAssault','bash','finalAssault']}
  });
  function bossMove(kind,{hp,maxHp,sequence=0,opening=false,riposte=false}={}) {
    const phase=bossPhase(kind,hp,maxHp);
    if(!phase||!int(sequence,0,10000000))return null;
    const grow=ROTATIONS[kind][phase];
    const move=kind==='casCommandant'&&riposte?MOVES.riposte:MOVES[grow[sequence%grow.length]];
    return {...move,phase,windup:move.windup+(opening?100:0),interruptible:true};
  }
  function randomFor(seed,key) {
    // Explicit 32-bit seed and source-qualified stream survive save/resume identically.
    let x=(seed^0x811c9dc5)>>>0;
    for(let i=0;i<key.length;i++)x=Math.imul(x^key.charCodeAt(i),0x01000193)>>>0;
    return ()=>{x=(x+0x6d2b79f5)>>>0;let z=Math.imul(x^(x>>>15),x|1);z^=z+Math.imul(z^(z>>>7),z|61);return ((z^(z>>>14))>>>0)/4294967296;};
  }
  function rewardFor(run,id,{firstCommandant=false,heroClass}={}) {
    if(!REWARD_SOURCES.includes(id))return null;
    const chest=id==='chest',rng=randomFor(run.seed,id),epic=rng()<(chest?.17+.065*run.stars:.17+.052*run.stars);
    const list=chest?Object.values(LOOT).flat():LOOT[id];
    const pool=list.filter(t=>t.rarity===(epic?'epic':'rare'));
    const primary=Object.hasOwn(COMMANDANT_PRIMARY,heroClass)?COMMANDANT_PRIMARY[heroClass]:null;
    const template=id==='commandant'&&firstCommandant&&primary
      ? ITEM('commandant-first-signet','Сигнет коменданта','rare','ring',{[primary]:5,sta:3})
      : pool[Math.floor(rng()*pool.length)];
    const idx=REWARD_SOURCES.indexOf(id);
    const lootId='cas-'+run.id+'-'+id;
    const stats=Object.fromEntries(Object.entries(template.stats).map(([k,v])=>[k,v+Math.floor((run.level-5)/2)]));
    return {id:lootId,source:id,gold:[38,49,65,95][idx]+run.stars*(idx+3),
      valor:chest?2+run.stars:0,materials:chest?[{key:'veridan-prison-token',name:'Тюремный жетон Веридана',amount:2+run.stars}]:[],
      item:{...template,...stats,quality:template.rarity,templateId:template.id,id:lootId+'-'+template.id,level:run.level,stats}};
  }
  function claim(run,id,options) {
    if(!REWARD_SOURCES.includes(id)||run.claimed.includes(id)||run.stepIndex<=ROUTE.findIndex(s=>s.id===id))return null;
    const reward=rewardFor(run,id,options);
    return {run:{...run,claimed:[...run.claimed,id]},reward};
  }
  return deepFreeze({NAME,VERSION,RUINS_NODE,QUEST,ROUTE,ENEMIES,BOSSES,MOVES,LOOT,DIFFICULTY,
    access,canEnter,createRun,readRun,current,advance,finishEnemy,useRest,scaleEnemy,initBoss,recordBossHealth,
    reinforcement,finishReinforcement,bossPhase,bossMove,rewardFor,claim,firstCommandantEligible,COMMANDANT_FIRST_NOTICE});
});
