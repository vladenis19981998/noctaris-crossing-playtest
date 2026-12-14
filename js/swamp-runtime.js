/* Chapter II combat adapter. The Greenwood parent alone owns campaign saves/rewards. */
// The old Drowned and Herbalist paths remain unchanged for V1/V2.
const swampStoryPixelKinds=Object.freeze({
 swampArmoredCrab:'armored-crab',swampDrownedV3:'drowned-v3',swampOccultHealer:'occult-healer',
 swampReedEffigy:'reed-effigy',swampRootHound:'root-hound',swampMudGolem:'mud-golem',swampGlukhomor:'glukhomor'
});
const swampKinds={...swampStoryPixelKinds,swampLeech:'leech',swampDrowned:'drowned',swampBogWitch:'witch',swampGuardian:'guardian',swampReedArcher:'reed-archer',swampShellguard:'shellguard',swampMireHerbalist:'mire-herbalist',swampReedStalker:'reed-stalker'};
const swampDrawHeights={swampArmoredCrab:110,swampDrownedV3:150,swampOccultHealer:155,swampReedEffigy:158,swampRootHound:98,swampMudGolem:200,swampGlukhomor:228,swampLeech:82,swampDrowned:155,swampBogWitch:155,swampGuardian:213,swampReedArcher:155,swampShellguard:174,swampMireHerbalist:155,swampReedStalker:151};
let ridgeCombat=null;
const swampRule=()=>ridgeQuery?ridgeCombat:window.NoctarisSwamp;
const swampDungeon=id=>!ridgeQuery&&id?window.NoctarisSwampDungeons?.get(id):null;
const swampBattleRule=run=>swampDungeon(run?.dungeon)||swampRule();
function swampNode(run){return (!ridgeQuery&&!run?.dungeon&&window.NoctarisSwampSideCombat?.outingNode(swampOutingId,run))||swampBattleRule(run).encounterNode(run);}

let swampCurrentKind=null,swampCurrentArena=null,swampInterludeState=null,swampInterludeEntered=false;
let ravenReplay=false,ravenAftermathSeen=null,ravenOutroOpen=false;
const ravenStory=()=>ridgeQuery&&!!casRun?.nodeId?.startsWith('raven-');
function ravenDialogue(title,entries,action,done){
 const lines=Array.isArray(entries)?entries:[entries];
 showGreenwoodFinalDialogue(title,lines,action,done,'raven');
}
function ravenPostFight(){
 if(!ravenStory()||!game?.gameStarted||!game.player||swampNextBusy||ravenOutroOpen||
   swampWorldAction||swampWorldDone||sceneExit?.phase!=='ready'||!swampWorldReady())return;
 // Match Greenwood: once the victory pose/loot is settled, the next story beat
 // opens itself. A world interaction such as the book still needs a click.
 if(casClearPending){swampNext();return;}
 if(ravenReplay)return;
 const at=casRun.enemyIndex,key=casRun.id+':'+casRun.waveIndex+':'+at, lines=swampWave(casRun)?.aftermath?.[at-1];
 if(!lines?.length||key===ravenAftermathSeen)return;
 ravenAftermathSeen=key;
 ravenDialogue(swampNode(casRun).name,lines,'Продолжить',()=>updateUI());
}
let swampOutingId=null,swampCurrentPixelForest=null;
let swampObjective=null,swampRepair=0,swampRepairStarted=false,swampObjectiveStamp=null;
let swampObjectiveHud=null,swampObjectiveHudKey='';
let swampWorldAction=null,swampWorldDone=null,swampWorldFinishAt=0,swampPropButton=null,swampInterludeCache=null;
const SWAMP_LANTERN_USE_MS=1080;
let swampLanternBar=null;
const swampLanternX=.81;
const ridgeWorldField=()=>ridgeQuery?ridgeCombat?.ridgeFieldWave(casRun):null;
const ravenField=()=>swampObjective==='raven-ledger';
// Store the journal's ground point as the stage finishes the final approach.
function ravenFieldX(W,H){
 const route=window.NoctarisLocationRoute,x=W*swampLanternX;
 return x+(route?.offset(game,swampWorldAction?.worldX,swampLanternX,W,H)||0);
}
function drawRavenLedger(c,x,floor,size,open){
 c.save();c.translate(Math.round(x),Math.round(floor));
 const k=Math.max(2,Math.round(size/29));c.scale(k,k);
 const rect=(color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
 rect('rgba(17,17,20,.43)',-10,-2,21,3);
 rect('#282223',-7,-3,14,3);rect('#56514d',-6,-6,12,4);rect('#85827a',-5,-8,10,3);
 rect('#333334',-4,-16,8,11);rect('#575453',-3,-16,5,10);rect('#796f61',-2,-15,2,8);
 rect('#272326',-8,-18,16,3);rect('#544e49',-7,-20,14,3);rect('#95836b',-5,-21,10,2);
 if(open){
  rect('#2f231d',-7,-24,14,4);rect('#c5a573',-6,-24,5,3);rect('#e3c991',0,-24,6,3);
  rect('#856942',-5,-23,3,1);rect('#9b7c54',1,-23,4,1);
 }else{
  rect('#2c1f1f',-5,-25,10,5);rect('#66453b',-4,-25,8,4);rect('#b89563',-4,-21,8,1);
  rect('#c69854',0,-24,1,3);
 }
 c.restore();
}
const swampLampObjective=()=>swampObjective==='lantern'||swampObjective==='signal'||!!ridgeWorldField();
const swampLampAction=()=>ridgeWorldField()?.verb||(swampObjective==='signal'?'Зажечь сигнальный огонь':'Зажечь фонарь');
function swampQuestExitGoal(){
 return swampLampObjective() && casClearPending ? .67 : .89;
}
function swampStartLantern(a){
 if(lootInspectState)return;
 const width=canvas.clientWidth||844;
 const lampsize=Math.min(107,Math.max(58,(canvas.clientHeight||365)*.26));
 const objX=ravenField()?ravenFieldX(width,canvas.clientHeight)/width:swampLanternX;
 const targetX=objX-Math.min(.12,Math.max(.038,lampsize*.72/width));
 lootInspectState={questLantern:a,phase:'approach',timer:0,targetX,progress:0};
 noctarisTurns.postRetreat=false;
 playerVisual.targetX=playerVisual.x;
 setLootInspectMotionAnim();
 updateCorpseLootHint();
}
function swampAdvanceLantern(state,dt){
 if(document.hidden)return;
 const a=playerVisual.anim,cls=playerVisual.kind;
 if(!a||swampWorldAction!==state.questLantern||state.questLantern.wave!==casRun?.waveIndex){
  lootInspectState=null;return;
 }
 playerVisual.targetX=playerVisual.x;
 state.timer+=dt;
 if(state.phase==='approach'){
  playerVisual.x=moveTowards(playerVisual.x,state.targetX,dt*.00083);
  playerVisual.targetX=playerVisual.x;
  if(Math.abs(playerVisual.x-state.targetX)>.003)return;
  playerVisual.x=playerVisual.targetX=state.targetX;
  const mage=window.noctarisMageV13;
  if(cls==='mage'&&!mageLootArtReady()&&state.timer<2600&&
   (mage?.status==='loading'||mage?.actions?.loot==='loading')){
   if(a.key!=='mage_idle')a.play('mage_idle',true);
   return;
  }
  state.phase='inspect';state.timer=0;
  setLootInspectIdleAnim();
  return;
 }
 if(state.phase==='inspect'){
  state.progress=Math.min(1,state.timer/SWAMP_LANTERN_USE_MS);
  if(a.key==='warrior_loot'||a.key==='rogue_loot'){
   // Hold the authored lowered cel until the action bar resolves.
   const hit=a.key==='warrior_loot'?5:SPRITE_CFG[a.key].hitFrame??3;
   if(a.frame<hit)a.update(dt);
   if(a.frame>=hit){a.frame=hit;a.time=0;a.finished=false;}
  }else if(a.key==='mage_loot_enter'){
   if(SPRITE_CFG[a.key]?.authoredMageLoot)a.update(dt);
   if(a.finished&&mageLootArtReady('mage_loot_search'))a.play('mage_loot_search',true);
  }else if(a.key==='mage_loot_search'&&SPRITE_CFG[a.key]?.authoredMageLoot)a.update(dt);
  if(state.progress<1)return;
  swampFinishWorldTap(state.questLantern);
  state.phase='rise';state.timer=0;
  if(cls==='mage'&&mageLootArtReady('mage_loot_exit'))a.play('mage_loot_exit',true);
  return;
 }
 if(state.phase==='rise'){
  if(a.key==='warrior_loot'||a.key==='rogue_loot'||(a.key==='mage_loot_exit'&&SPRITE_CFG[a.key]?.authoredMageLoot))a.update(dt);
  if(state.timer<180||(!a.finished&&state.timer<700&&['warrior_loot','rogue_loot','mage_loot_exit'].includes(a.key)))return;
  lootInspectState=null;
  setLootInspectIdleAnim();
 }
}
function swampPaintLanternProgress(x,top){
 const state=lootInspectState,shown=!!(state?.questLantern&&state.phase!=='approach');
 if(shown&&!swampLanternBar){
  const box=document.createElement('div');box.id='swamp-lantern-use';
  box.style.cssText='position:absolute;z-index:7;transform:translate(-50%,-100%);width:116px;padding:4px 6px;border:1px solid #94734f;border-radius:4px;background:#231b13f5;color:#fff4d1;text-align:center;font:700 11px/1.35 system-ui,sans-serif;pointer-events:none';
  const title=document.createElement('div');
  const bar=document.createElement('progress');bar.max=1;
  bar.style.cssText='display:block;width:100%;height:8px;margin-top:3px;accent-color:#e6ac50';
  box.append(title,bar);document.getElementById('canvas-wrap').append(box);
  swampLanternBar={box,bar,title};
 }
 if(!swampLanternBar)return;
 const {box,bar,title}=swampLanternBar;box.hidden=!shown;
 if(!shown)return;
 box.style.left=x+'px';box.style.top=top+'px';
 const field=ridgeWorldField();
 const label=field?.working||(swampObjective==='signal'?'Зажигаю сигнальный огонь':'Зажигаю фонарь');
 title.textContent=state.phase==='rise'?(field?.done||(swampObjective==='signal'?'Сигнальный огонь горит':'Фонарь зажжён')):label;
 bar.setAttribute('aria-label',label);
 bar.value=state.progress;
}

function swampResetObjective(saved=0){
 swampRepair=swampObjective==='repair'?window.NoctarisSwampObjectives.repairMs(casRun,saved):0;
 swampRepairStarted=!!casRun?.enemyIndex;
 swampObjectiveStamp=null;swampWorldAction=null;swampWorldDone=null;swampWorldFinishAt=0;swampInterludeCache=null;
 if(swampPropButton)swampPropButton.hidden=true;
 if(swampLanternBar)swampLanternBar.box.hidden=true;
}
function swampObjectiveCheckpoint(){
 return swampObjective?{wave:casRun.waveIndex,repair:Math.floor(swampRepair),stamp:swampObjectiveStamp,worldDone:swampWorldDone}:null;
}
function swampUpcomingInterlude(){
 if(!swampInterludeCache||swampInterludeCache.wave!==casRun.waveIndex)
  swampInterludeCache={wave:casRun.waveIndex,value:window.NoctarisSwampInterludes?.next(casRun,window.NoctarisRestSites.chooseRestSite)};
 return swampInterludeCache.value;
}
function swampWorldReady(){
 return (!lootInspectState||!!lootInspectState.questLantern)&&!game.inCombat&&!game.abilityDeathGate&&!rankChoiceOpen()&&!hasPendingCorpseLoot()&&!isGameplayPaused()&&!sceneFade&&!travelActive&&game.player.hp>0;
}
function swampTickObjective(ms){
 ravenPostFight();
 if(!swampObjective||!casRun||!game?.gameStarted)return;
 const wave=swampWave(casRun);
 if(!wave){swampObjectiveHud?.remove();swampObjectiveHud=null;return;}
 const repair=swampObjective==='repair', index=casRun.waveIndex;
 const limit=window.NoctarisSwampObjectives.repairTimes[index]||0;
 const ready=casRun.enemyIndex===wave.enemies.length;
 if(repair&&swampRepairStarted&&game.player.hp>0&&!document.hidden&&!isGameplayPaused())
  swampRepair=Math.min(limit,swampRepair+ms);
 // After the usual corpse/scene flow, allow a direct tap on the object.
 if(ready&&casClearPending&&!swampWorldAction&&!swampWorldDone&&!swampNextBusy&&swampWorldReady()&&sceneExit?.phase==='ready'&&
   (swampInterludeState?.status==='claimed'||!swampUpcomingInterlude())&&(!repair||index===2))
  swampGateObjective();
 if(swampWorldAction&&swampWorldReady()){
  if(swampWorldFinishAt&&!lootInspectState&&performance.now()>=swampWorldFinishAt){
   const {kind,wave}=swampWorldAction;swampWorldFinishAt=0;
   swampAdvanceWave({kind,wave});return;
  }
  if(repair&&index<2&&swampRepair>=limit){
   swampAdvanceWave({kind:'repair',wave:index});return;
  }
 }
 const percent=limit&&repair?Math.floor(swampRepair/limit*100):0;
 const nextKey=[swampObjective,index,repair?Math.floor(percent/5):ready,swampWorldDone,!!swampWorldAction].join(':');
 if(!swampObjectiveHud){
  swampObjectiveHud=document.createElement('div');swampObjectiveHud.id='swamp-objective-hud';
  swampObjectiveHud.style.cssText='position:absolute;z-index:4;left:50%;transform:translateX(-50%);top:8px;max-width:48%;padding:5px 8px;pointer-events:none;color:#fff0c4;background:#211e18ee;border:1px solid #8e7554;border-radius:4px;font:700 clamp(10px,2.1vw,13px)/1.2 system-ui,sans-serif;text-align:center';
  if(ravenField())Object.assign(swampObjectiveHud.style,{top:'auto',bottom:'8px',maxWidth:'44%'});
  document.getElementById('canvas-wrap').append(swampObjectiveHud);swampObjectiveHudKey='';
 }
 if(swampObjectiveHudKey!==nextKey){
  swampObjectiveHudKey=nextKey;
  swampObjectiveHud.textContent=repair?(swampWorldDone?'Затвор открыт':'Затвор '+(index+1)+'/3 · '+Math.floor(percent/5)*5+'%'):
   swampObjective==='signal'?(swampWorldDone?'Сигнальный огонь горит':'Сигнальный огонь · '+(ready?'зажги фонарь':'отбей площадку')):
   ridgeWorldField()?(swampWorldDone?ridgeWorldField().done:ready?ridgeWorldField().verb:ridgeWorldField().goal):
   'Фонари '+(index+(swampWorldDone?1:0))+'/3'+(swampWorldAction&&!swampWorldDone?' · Впереди фонарь':'');
 }
}
function swampGateObjective(){
 const kind=swampObjective,wave=casRun.waveIndex;
 if(swampWorldAction)return true;
 if(swampWorldDone===kind||kind==='repair'&&wave<2&&swampRepair>=window.NoctarisSwampObjectives.repairTimes[wave]){
  swampAdvanceWave({kind,wave});return true;
 }
 swampRepairStarted=true;
 swampWorldAction={kind,wave,...(ravenField()?{worldX:window.NoctarisLocationRoute?.pin(game,swampLanternX,canvas.clientWidth,canvas.clientHeight)}:{})};
 if(kind==='signal')casNextButton('Сначала зажги огонь',true);
 else if(ridgeWorldField())casNextButton('Сначала используй объект',true);
 if(swampLampObjective()&&playerVisual.kind==='warrior')window.NoctarisStarterWarriorNative?.preload('loot');
 return true;
}
function swampQuestTap(fromProp=false){
 const a=swampWorldAction;
 if(!a)return false;
 if((a.kind==='signal'||ridgeWorldField())&&!fromProp)return true;
 if(swampWorldDone||!swampWorldReady()||a.wave!==casRun.waveIndex||
  a.kind==='repair'&&(a.wave<2||swampRepair<window.NoctarisSwampObjectives.repairTimes[a.wave]))return true;
 if(swampLampObjective()){swampStartLantern(a);return true;}
 swampFinishWorldTap(a);
 return true;
}
function swampFinishWorldTap(a){
 if(a!==swampWorldAction||swampWorldDone||a.wave!==casRun?.waveIndex)return;
 const field=ridgeWorldField();
 if(a.kind==='signal'||field){
  const next=field?ridgeCombat.finishRidgeField(casRun):ridgeCombat.lightRidgeSignal(casRun);
  if(!next)return;
  casRun=next;
 }
 swampWorldDone=a.kind;
 casStore(a.kind==='signal'||field?'snapshot':'checkpoint');
 log(field?.done||(a.kind==='signal'?'Сигнальный огонь горит':a.kind==='lantern'?'Фонарь зажжён · '+(a.wave+1)+'/3':'Затвор открыт'),'crit');
 swampWorldFinishAt=performance.now()+(swampLampObjective()?760:620);
}
function swampDrawQuestProps(c,W,H,groundY){
 if(!swampObjective||!game?.gameStarted||!window.NoctarisSwampQuestProps)return;
 const props=window.NoctarisSwampQuestProps, repair=swampObjective==='repair';
 const wave=casRun.waveIndex, size=Math.round(Math.min(107,Math.max(58,H*(repair?.28:.26))));
 if(ravenField()&&!swampWorldAction&&!swampWorldDone){if(swampPropButton)swampPropButton.hidden=true;return;}
 const floor=Math.round(getCharacterGroundY(groundY)), x=Math.round(ravenField()?ravenFieldX(W,H):W*(repair?.22:swampLanternX));
 const done=!!swampWorldDone, limit=window.NoctarisSwampObjectives.repairTimes[wave]||0;
 const clickable=!!swampWorldAction&&!done&&!lootInspectState&&swampWorldReady()&&(!repair||wave===2&&swampRepair>=limit);
 if(repair){
  const working=swampRepairStarted&&swampRepair<limit&&game.player.hp>0;
  const phase=working?(swampRepair%820)/820:0;
  const pose=working?(phase<.28?1:phase<.49?2:phase<.70?3:0):0;
  props.draw(c,done?'gate-open':wave===2&&swampRepair>=limit?'gate-fixed':'gate-broken',x,floor,size,clickable);
  props.draw(c,'ostap-'+pose,Math.round(x-size*.54),floor,Math.round(size*1.42));
 }else{
  if(swampObjective==='lantern'&&wave>0){
   const previous=Math.round(W*.14);
   props.glow(c,previous+size*.12,floor-size*.38,size);
   props.draw(c,'lamp-on',previous,floor,Math.round(size*.86));
  }
  const field=ridgeWorldField();
  if(done&&!field)props.glow(c,x+size*.11,floor-size*.39,size*1.35);
  if(ravenField())drawRavenLedger(c,x,floor,size,done);
  else props.draw(c,field?(done?field.after:field.before):done?'lamp-on':'lamp-off',x,floor,size,clickable);
  swampPaintLanternProgress(Math.round(x+(worldCameraX||0)),floor-size-5);
 }
 if(clickable&&!swampPropButton){
  swampPropButton=document.createElement('button');swampPropButton.type='button';swampPropButton.id='swamp-quest-object';
  swampPropButton.style.cssText='position:absolute;z-index:8;transform:translate(-50%,-100%);background:transparent;border:0;padding:0;touch-action:manipulation;cursor:pointer;min-width:44px;min-height:44px;';
  const label=document.createElement('span');
  label.style.cssText='position:absolute;top:0;left:50%;transform:translate(-50%,-100%);color:#fff1ca;background:#231b13eb;border:1px solid #b39461;border-radius:4px;padding:4px 7px;white-space:nowrap;font:700 12px system-ui,sans-serif;pointer-events:none';
  const text=repair?'Открыть затвор':swampLampAction();
  label.textContent=text;swampPropButton.setAttribute('aria-label',text);
  swampPropButton.append(label);swampPropButton.onclick=()=>swampQuestTap(true);
  document.getElementById('canvas-wrap').append(swampPropButton);
 }
 if(swampPropButton){
  swampPropButton.hidden=!clickable;
  if(clickable){
   const text=repair?'Открыть затвор':swampLampAction();
   if(swampPropButton.getAttribute('aria-label')!==text){swampPropButton.setAttribute('aria-label',text);swampPropButton.firstElementChild.textContent=text;}
   const st=swampPropButton.style;
   st.left=Math.round(x+(worldCameraX||0))+'px';st.top=floor+'px';
   st.width=Math.round(size*.86)+'px';st.height=size+'px';
  }
 }
}

function swampWave(run){return swampNode(run)?.waves[run.waveIndex]||null;}
function swampOfferInterlude(){
  if(ridgeQuery||swampInterludeEntered||swampOutingId)return false;
  const p=window.NoctarisSwampInterludes;
  if(!p)return false;
  swampInterludeState??=p.next(casRun,window.NoctarisRestSites.chooseRestSite);
  if(!swampInterludeState||swampInterludeState.status==='claimed')return false;
  swampInterludeEntered=true;casStore();
  // Same turn/scene transition as Greenwood, including safe keyboard/touch interactions.
  const e=swampInterludeState;
  beginPeaceTravel({kind:e.kind,item:e.item});
  return true;
}
function swampResumeInterlude(){
 casClearPending=true;game.waveCleared=true;
 if(!swampOfferInterlude())swampAdvanceWave();
}
function swampIntro(title,body,speaker,enter){
 casPanel(title,body,'В бой',enter,speaker,'swamp-battle-dialogue-title');
}
function swampInterludeClaimed(){
 if(!swampInterludeState||swampInterludeState.status==='claimed'||!casRun)return;
 swampInterludeState={...swampInterludeState,status:'claimed'};casStore();
}
const swampTrophy={
 swampDrownedV3:['swamp-drowned-rag','Лоскут плаща утопленника'],
 swampOccultHealer:['swamp-herb-bundle','Пучок болотных трав'],
 swampArmoredCrab:['swamp-crab-shell','Осколок шипастой клешни'],
 swampReedEffigy:['swamp-effigy-twine','Бечёвка чучела'],
 swampRootHound:['swamp-root-tooth','Корневой клык'],
 swampMudGolem:['swamp-golem-clay','Комок зачарованной глины'],
 swampLeech:['swamp-leech-sac','Железа топкой пиявки'],
 swampDrowned:['swamp-drowned-rag','Лоскут плаща утопленника'],
 swampBogWitch:['swamp-witch-thread','Нить болотной ведьмы'],
 swampGuardian:['swamp-seal-fragment','Осколок болотной печати'],
 swampReedArcher:['swamp-reed-arrowhead','Тростниковый наконечник'],
 swampShellguard:['swamp-riveted-scale','Клёпаная чешуйка'],
 swampMireHerbalist:['swamp-herb-bundle','Пучок болотных трав'],
 swampReedStalker:['swamp-stalker-token','Жетон лазутчика']
};
function swampCorpseLoot(enemy){
 if(ridgeQuery)return ridgeCombat.corpse(enemy,casRun);
 const entry=swampTrophy[enemy.kind];if(!entry)return null;
 const [key,name]=entry,amount=enemy.isElite?2:1;
 const suffix=casRun.id+'-'+casRun.waveIndex+'-'+game.currentEnemyIndex;
 const entries=[{id:'trophy-'+suffix,key,name,amount,type:'material',icon:'✦',tag:'Трофей',desc:'Понадобится для поручений Топей. Можно продать торговцу.',claimed:false}];
 const draw=((Math.imul(casRun.seed^((game.currentEnemyIndex+1)*1009)^((casRun.waveIndex+1)*9011),2654435761)>>>0)/4294967296);
 if(draw<.15)entries.push({id:'tonic-'+suffix,name:'Зелье лечения',amount:1,type:'potion',icon:'✦',tag:'Расходник',claimed:false});
 return {enemyName:enemy.name,entries};
}

function swampArenaFor(run,node){
 const section=node.section||node.id;
 const dungeon=swampDungeon(run?.dungeon);
 if(dungeon)return dungeon.current(run)?.arena||dungeon.arenas.at(-1);
 if(!Object.hasOwn(casBackdropDir,section)||!['causeway','fen','settlement','altar','heart'].includes(section))return section;
 const lastWave=Math.min(run.waveIndex,node.waves.length-1);
 const lastEnemy=Math.max(0,node.waves[lastWave].enemies.length-1);
 const cursor={waveIndex:lastWave,enemyIndex:Math.min(run.enemyIndex,lastEnemy)};
 const visual=window.NoctarisSwampPresentation;
 return visual.pick(run.seed+'/'+run.id+'/'+(swampOutingId||'story'),section,visual.ordinal(node,cursor),[section,section+'-alt']);
}
async function swampLoadWave(run){
 const node=swampNode(run);
 if(!node)throw Error('Неизвестная локация Топей');
 const wave=swampWave(run),enemy=wave?.enemies[run.enemyIndex],kind=enemy?.kind;
 const pixel=window.NoctarisPixelArt;
 if(pixel?.mode)await pixel.ready;
 const assets=pixel?.mode&&enemy&&!run.dungeon?pixel.preload(pixel.swampKey(enemy)):null;
 const [arena,,pixelReady,pixelForestVisual]=await Promise.all([
  casLoadBackground(run.dungeon?swampArenaFor(run,node):node.section||node.id,run.dungeon?null:swampArenaFor(run,node)),kind?casLoadBoss(kind):null,assets,
  !ridgeQuery&&!run.dungeon?window.NoctarisForestArenas?.swamp(run,node,swampOutingId):null,
  kind==='swampManorHoundkeeper'?casLoadBoss('swampManorHound'):
  ['ridgeRavenGreyHealer','ridgeRavenAgna'].includes(kind)?casLoadBoss('ridgeRavenInfantry'):null
 ]);
 // The legacy leech death has three slots; using that clock with the
 // four authored pixel cels skips an in-between and makes the fall jump.
 // Keep the 650 ms timeline and last-frame hold, changing only the pixel
 // death clock after its replacement sheet has actually loaded.
 if(!ridgeQuery&&kind==='swampLeech'&&pixelReady){
  const key=kind+'_dead',config=SPRITE_CFG[key];
  const frames=pixel.pack(kind)?.clips?.death?.frames;
  const times=frames?.map(f=>f.durationMs);
  if(config&&times?.length===4&&times.every(t=>Number.isFinite(t)&&t>=20)&&
    times.reduce((a,b)=>a+b,0)===config.frameDurations.reduce((a,b)=>a+b,0)){
   SPRITE_CFG[key]={...config,frames:times.length,frameDurations:times,loop:false,holdLastFrame:true};
  }
 }
 return {arena,kind,pixelForestVisual};
}
function swampUseWave({arena,kind,pixelForestVisual=null}){
 if(swampCurrentKind&&swampCurrentKind!==kind){
  if(!(swampCurrentKind==='swampManorHound'&&kind==='swampManorHoundkeeper'))casUnloadBoss(swampCurrentKind);
  if(swampCurrentKind==='swampManorHoundkeeper'&&kind!=='swampManorHound')casUnloadBoss('swampManorHound');
 }
 if((swampCurrentPixelForest?.id??swampCurrentArena)!==(pixelForestVisual?.id??arena)){bleedPools=[];bloodParticles=[];sceneScroll=0;}
 swampCurrentPixelForest=pixelForestVisual;
 swampCurrentArena=arena;swampCurrentKind=kind||null;
}
async function swampPrepare(payload){
 if(ridgeQuery){
  ridgeCombat??=await import('./ridge-combat.mjs?v=raven-bridge-1');
  const r=ridgeCombat.readRun(payload.run);
  if(!r||r.stars!==greenwoodDifficulty||r.nodeId!==ridgeRequestedNode||!ridgeCombat.encounterNode(r)?.waves[r.waveIndex]||
    !Number.isSafeInteger(payload.serial)||payload.serial<0)throw Error('Неверная контрольная точка Грозового Кряжа.');
  Object.assign(swampKinds,ridgeCombat.kinds);Object.assign(swampDrawHeights,ridgeCombat.heights);
  casRun=r;casResume=null;casSnapshotSerial=payload.serial;
  ravenReplay=payload.storyReplay===true;ravenAftermathSeen=null;ravenOutroOpen=false;
  swampUseWave(await swampLoadWave(r));return;
 }
 const route=swampDungeon(payload.swamp?.outing),raw=payload.swamp?.run;
 if(route?raw?.dungeon!==route.ID:!!raw?.dungeon)throw Error('Неверная вылазка Топей.');
 const r=(route||swampRule()).readRun(raw);
 if(!r||r.stars!==greenwoodDifficulty||r.nodeId!==swampRequestedNode)throw Error('Неверная контрольная точка Топей');
 casRun=r;casResume=payload.swamp.checkpoint||null;casSnapshotSerial=Number(payload.swamp.serial)||0;
 swampOutingId=typeof payload.swamp.outing==='string'?payload.swamp.outing:null;
 if(swampOutingId&&!route&&!window.NoctarisSwampSideCombat?.outingNode(swampOutingId,r))throw Error('Неизвестная вылазка');
 if(route){
  for(const [kind,art] of Object.entries(route.arts)){swampKinds[kind]=art.dir;swampDrawHeights[kind]=art.height;}
  for(const arena of route.arenas)casBackdropDir[arena]=arena;
 }
 swampInterludeState=window.NoctarisSwampInterludes?.restore(casResume?.interlude,r)||null;
 swampInterludeEntered=false;
 swampObjective=swampOutingId?null:window.NoctarisSwampObjectives.kind(r,payload.swamp.pilotRun);
 const savedObjective=casResume?.swampObjective;
 swampResetObjective(savedObjective?.wave===r.waveIndex?savedObjective.repair:0);
 if(swampObjective==='repair')await window.NoctarisSwampQuestProps.preloadOstap();
 if(swampObjective&&savedObjective?.wave===r.waveIndex&&savedObjective.worldDone===swampObjective)
  swampWorldDone=swampObjective;
 swampUseWave(await swampLoadWave(r));
}
function swampPlayerEnemy(spec){
 const enemy=swampBattleRule(casRun).scaleEnemy(spec,casRun);
 const hp=Math.max(1,Math.round(enemy.hp||enemy.maxHp||1));
 return {...spec,...enemy,sprite:spec.kind,hp,maxHp:hp,eyeColor:'#9dbd81',level:enemy.level||swampNode(casRun).level};
}
async function swampBeginWave(){
 const node=swampNode(casRun),wave=swampWave(casRun);
 casContactFx?.reset();
 casSection=node.section||node.id;
 casStep={id:wave?.id||node.id,title:wave?.title||node.name,section:casSection,type:'wave'};
 casClearPending=false;
 game.pendingCorpseLoot=null;game.enemyHp=0;game.currentEnemyIndex=0;game.enemies=[];
 game.inCombat=false;game.waveCleared=false;game.heroBleed=null;game.tactical=null;
 currentEnemyVisual=null;queueEnemiesVisual=[];sceneExit=null;sceneScroll=0;travelActive=false;peaceScene=null;pendingPeaceScenes=[];
 casNextButton('Подготовка…',true);
 if(ridgeQuery){
  swampObjective=ridgeCombat.ridgeSignalWave(casRun)?'signal':ridgeWorldField()?.kind??null;
  swampResetObjective();
  if(swampObjective&&(casRun.signal===1||casRun.field===1))swampWorldDone=swampObjective;
 }
 try{swampUseWave(await swampLoadWave(casRun));}catch(e){casPanel('Не удалось открыть локацию',e.message,'Повторить',swampBeginWave);return;}
 if(!wave){swampVictory();return;}
 if(casRun.enemyIndex>=wave.enemies.length){
  if(swampObjective&&(swampInterludeState?.status==='claimed'||!swampUpcomingInterlude())){
   casClearPending=true;game.waveCleared=true;
   swampGateObjective();
   return;
  }
  casPanel(wave.title,'Здесь больше никого нет. Можно двигаться дальше.','Продолжить',swampResumeInterlude);return;
 }
 // Use the standard wave renderer and attack director; texture loading is lazy per opponent.
 game.enemies=wave.enemies.map(swampPlayerEnemy);game.currentEnemyIndex=casRun.enemyIndex;
 const storyArea=ridgeQuery?'ridge':casRun.rosterVersion===3?'swamp':null;
 const lastEnemy=game.enemies.length-1;
 if(storyArea&&!swampOutingId&&!casRun.dungeon&&casRun.waveIndex===node.waves.length-1&&lastEnemy>=0)
  game.enemies[lastEnemy]=window.NoctarisStoryMinibosses.promote(game.enemies[lastEnemy],storyArea,node.id);
 const enter=()=>{swampRepairStarted=true;spawnCurrentEnemy();updateUI();};
 const first=casRun.waveIndex===0&&casRun.enemyIndex===0,enemy=wave.enemies[casRun.enemyIndex];
 const tell=wave.tells?.[enemy?.kind?.slice(5).replace(/^./,x=>x.toLowerCase())];
 if(ravenStory()){
  if(!ravenReplay&&first)ravenDialogue(node.name,node.dialogueIntro,'В бой',enter);
  else if(!ravenReplay&&tell)ravenDialogue(enemy.name,tell,'В бой',enter);
  else enter();
  return;
 }
 if(first||(casRun.dungeon?enemy?.isBoss:!!wave.bossKind))swampIntro(first?node.name:wave.title,
  first?(swampObjective==='repair'?'Я чиню затвор. Держи тварей подальше, пока я не закончу.':
   swampObjective==='lantern'?'На гати три погасших фонаря. После каждой стычки зажги один, прежде чем идти дальше.':node.intro):(wave.intro||'Страж ждёт впереди. Следи за подготовкой его особого приёма.'),
  ridgeQuery?(first?node.speaker:enemy?.name||'Герой'):(casRun.rosterVersion===3&&!swampOutingId?
   (first?(swampObjective==='lantern'?'Милена':node.speaker):enemy?.name||node.speaker):(node.id==='settlement'?'Милена':'Остап')),enter);
 else enter();
}
function swampKilled(enemy){
 if(!casRun||!swampKinds[enemy.kind])return;
 const next=swampBattleRule(casRun).finishEnemy(casRun,game.currentEnemyIndex);
 if(!next)return;
 casRun=next;
 game.player.gold=(game.player.gold||0)+(Number(enemy.gold)||0);
 if(enemy.isBoss&&swampTrophy[enemy.kind]){const [key]=swampTrophy[enemy.kind];const pouch=game.player.lootPouch??={};pouch[key]=(pouch[key]||0)+1;}
 casBankExperience();
 casStore();
}
async function swampAdvanceWave(stamp=null){
 if(swampObjective&&!stamp&&swampGateObjective())return;
 const next=swampBattleRule(casRun).finishWave(casRun);
 if(!next)return;
 casRun=next;
 swampResetObjective();
 swampObjectiveStamp=stamp;
 swampInterludeState=null;swampInterludeEntered=false;
 if(!swampWave(casRun)){swampVictory();return;}
 casStore();
 await swampBeginWave();
}
function swampVictory(){
 casNextButton('Локация пройдена',true);
 if(ravenStory()&&!ravenReplay){
  if(ravenOutroOpen)return;
  ravenOutroOpen=true;
  const story=swampNode(casRun);
  ravenDialogue(story.name,story.outro,'На карту',()=>{ravenOutroOpen=false;casStore('victory');});
  return;
 }
 casStore('victory');
}
function swampFinishIfCleared(){
 if(game.currentEnemyIndex<game.enemies.length)return;
 casClearPending=true;
}
let swampNextBusy=false;
function swampNext(){
 if(swampNextBusy)return true;
 if(casClearPending){if(swampOfferInterlude())return true;casClearPending=false;if(!stageNativeRouteMove(()=>swampAdvanceWave(),{windowHint:stageNativeDungeonWindow({...casRun,waveIndex:(casRun.waveIndex??0)+1})}))swampAdvanceWave();return true;}
 if(!game.inCombat&&game.currentEnemyIndex<game.enemies.length){
  // Even identical consecutive enemies rotate the arena. Do not switch a
  // visible corpse's background or release its texture before the fade.
  const before=casRun;
  swampNextBusy=true;casNextButton('Подготовка…',true);
  swampLoadWave(before).then(ready=>{
   if(casRun!==before){swampNextBusy=false;return;}
   beginSceneFade(()=>{
    swampNextBusy=false;
    if(casRun!==before)return;
    swampUseWave(ready);sceneExit=null;
    const wave=swampWave(before),enemy=wave?.enemies[before.enemyIndex];
    const enter=()=>{spawnCurrentEnemy();updateUI();};
    if(before.dungeon&&enemy?.isBoss)swampIntro(enemy.name,wave.intro,'Милена',enter);
    else if(before.nodeId.startsWith('raven-')&&enemy?.kind){
     const key=enemy.kind.slice(5).replace(/^./,x=>x.toLowerCase()),tell=wave?.tells?.[key];
     if(tell&&!ravenReplay)ravenDialogue(enemy.name,tell,'В бой',enter);else enter();
    }
    else enter();
   });
  }).catch(e=>{
   swampNextBusy=false;
   casPanel('Не удалось загрузить арену',e.message,'Повторить',swampNext);
  });
  return true;
 }
 return false;
}
function swampTacticalProfile(e){
 if(!swampKinds[e?.kind])return null;
 const boss=!!e.isBoss;
 const role={swampManorCandleMaid:[3,59],swampManorHound:[3,55],swampReedArcher:[3,55],swampShellguard:[3,77],swampMireHerbalist:[3,52],swampOccultHealer:[3,52],swampArmoredCrab:[3,77],swampReedStalker:[3,61]}[e.kind];
 return {boss,casBoss:true,swampRole:!boss,name:'Особый приём',verb:'готовит приём',period:boss?2:role?.[0]||4,
  windup:boss?1650:1450,power:boss?1.35:1.12,poise:boss?104:role?.[1]||68,
  archetype:e.kind==='swampReedArcher'?'ranger':'swordsman'};
}
function swampChooseMove(t){
 const hp=game.enemyHp,maxHp=game.enemyMaxHp;
 const choice=t.profile.boss?swampBattleRule(casRun).bossMove(t.enemy.kind,{
  hp,maxHp,sequence:t.specialsStarted||0,stars:casRun.stars,opening:!t.openingTellDone,healUses:t.swampHealUses||0,mini:t.enemy.ravenMini
 }):swampBattleRule(casRun).roleMove(t.enemy.kind,{hp,maxHp,healUses:t.swampHealUses||0});
 if(choice?.ravenRaise&&t.ravenRaiseUsed)return {...choice,id:'raven-rod',label:'Удар жезлом',verb:'заносит жезл',
  cue:'ПРЕРВИ ЗАМАХ',power:1.24,windup:1130,manorHoundCall:false,ravenRaise:false,noRush:false};
 return choice;
}
function swampMayPrepare(t){
 if(t?.profile?.storyMiniBoss)return true;
 return !swampQuery||!t?.profile?.swampRole||!!swampChooseMove(t);
}
function swampHealEnemy(t,computed,label){
 const hp=game.enemyHp,maxHp=game.enemyMaxHp;
 const gain=Math.min(Math.max(0,maxHp-hp),Math.max(0,Math.round(computed)));
 if(!(hp>0)||!gain)return 0;
 game.enemyHp=hp+gain;t.enemy.hp=game.enemyHp;
 tacticalFloating('+'+gain+' ОЗ','#b7ed84',true,16);
 log(label+' '+gain+' ОЗ.','crit');updateUI();
 return gain;
}
function swampTryUtility(m,t){
 if(!swampQuery||!m.healFraction)return false;
 if((t.swampHealUses||0)<m.healUses&&swampHealEnemy(t,game.enemyMaxHp*m.healFraction,t.enemy.name+' восстанавливает')){
  t.swampHealUses=(t.swampHealUses||0)+1;
 }
 return true;
}
function swampAdvanceEffects(t,delta){
 if(!swampQuery)return;
 const charge=t.windup;
 const knock=window.NoctarisSwampManor?.caneKnock(charge)||0;
 if(knock>(charge?.manorKnock||0)){
  charge.manorKnock=knock;
  tacticalFloating(knock===1?'СТУК 1/2':'СТУК 2/2','#f2db99',true,15);
 }
 t.swampMarkTime=Math.max(0,(t.swampMarkTime||0)-delta);
 t.swampOpeningTime=Math.max(0,(t.swampOpeningTime||0)-delta);
 if(!(t.casGuardTime>0)&&t.swampWardOpening){
  const opening=t.swampWardOpening;t.swampWardOpening=null;
  t.swampOpeningTime=opening.ms;t.swampOpeningPower=opening.power;
  tacticalFloating(t.enemy?.kind==='swampArmoredCrab'?'КЛЕШНЯ ОПУЩЕНА · УЯЗВИМ':'ЩИТ ОПУЩЕН · УЯЗВИМ','#f2db99',true,15);
  log(t.enemy.name+': щит опущен. Время ударить.','crit');
 }
}
function swampOpeningReaction(t,damage){
 if(!swampQuery||!(t?.swampOpeningTime>0))return null;
 return {damage:Math.max(1,Math.round(damage*t.swampOpeningPower)),blocked:false,counter:false};
}
function swampContactStatus(t,m,blocked,damage){
 if(!swampQuery||!m)return;
 if(blocked||!(damage>0))return;
 if(m.markMs){
  t.swampMarkTime=m.markMs;t.swampMarkPower=m.markPower;
  tacticalFloating('МЕТКА СТРЕЛКА','#e6b86d',false,16);
  log('Метка: следующий обычный выстрел сильнее. Блок или уклонение снимет метку.','dmg');
 }
 if(m.sapFactor)swampHealEnemy(t,damage*m.sapFactor,t.enemy.name+' вытягивает');
}
function swampResolveMark(t,{isHeavy,blocked=false,dodged=false,damage=0}={}){
 if(!swampQuery||isHeavy||!(t?.swampMarkTime>0))return damage;
 t.swampMarkTime=0;
 if(blocked||dodged){
  tacticalFloating('МЕТКА СНЯТА','#abe6ac',false,15);
  log(blocked?'Блок снял метку стрелка.':'Уклонение сняло метку стрелка.','dodge');
  return damage;
 }
 const marked=Math.max(1,Math.round(damage*t.swampMarkPower));
 tacticalFloating('УДАР ПО МЕТКЕ','#e6b86d',false,15);
 return marked;
}
// The Houndkeeper's dog is the animated attacker for one resolved boss move.
// Its auxiliary actor owns no save cursor and carries no reward.
function swampManorStatusCue(t,turn){
 if(t?.enemy?.kind==='swampManorCook'&&t.swampOpeningTime>0&&t.manorCookOpeningDuration>0){
  const bonus=Math.round((t.swampOpeningPower-1)*100);
  return {label:'ТЕСАК ЗАСТРЯЛ · БЕЙ +'+bonus+'%',left:Math.min(1,t.swampOpeningTime/t.manorCookOpeningDuration)};
 }
 if(turn?.phase==='manor_hound'&&turn.manorHound&&!turn.manorHound.hit){
  return {label:turn.manorHound.risen?'ПАВШИЙ ПОДНЯЛСЯ · ЗАЩИТИСЬ':'ГОНЧАЯ · ЗАЩИТИСЬ'};
 }
 return null;
}
function swampManorCookOpening(m,t){
 if(m?.recoveryOpeningMs&&t?.enemy?.kind==='swampManorCook'){
  t.swampOpeningTime=m.recoveryOpeningMs;t.swampOpeningPower=m.recoveryOpeningPower;
  t.manorCookOpeningDuration=m.recoveryOpeningMs;
  tacticalFloating('ТЕСАК ЗАСТРЯЛ','#f2db99',true,15);
 }
}
function swampManorCallHound(prepared,turn){
 const t=tacticalState(),boss=currentEnemyVisual,risen=!!prepared?.casMove?.ravenRaise;
 const kind=risen?'ridgeRavenInfantry':'swampManorHound';
 if(!prepared?.casMove?.manorHoundCall||!t||!boss||!SPRITE_CFG[kind+'_attack']||
   (risen?!['ridgeRavenGreyHealer','ridgeRavenAgna'].includes(boss.kind):boss.kind!=='swampManorHoundkeeper'))return false;
 if(risen)t.ravenRaiseUsed=true;
 const a=boss.anim,cfg=SPRITE_CFG[a?.key];
 if(a&&cfg?.casBoss){a.frame=cfg.hitFrame;a.time=0;a.finished=false;}
 const from=Math.min(.99,boss.x+.095),target=Math.min(from-.02,Math.max(0,playerVisual.x+.13));
 const v={kind,x:from,y:boss.y,targetX:from,targetY:boss.y,visible:true,dead:false,attackAnim:0,hurtAnim:0,flash:0,shake:0,phase:0,anim:createAnimator(kind),manorHoundCall:true};
 v.anim?.play(kind+'_run',true);queueEnemiesVisual.push(v);
 turn.manorHound={v,from,target,prepared,age:0,hit:false,returnFrom:target,risen};
 t.windup=null;turn.phase='manor_hound';
 log(risen?'Лекарь поднимает павшего для одного удара.':'Псарь свистит. Гончая бросается вперёд.','dmg');
 return true;
}
function swampManorStepHound(turn,dt){
 const h=turn.manorHound;
 if(!h){turn.completeStrike();return;}
 const end=()=>{queueEnemiesVisual=queueEnemiesVisual.filter(x=>x!==h.v);turn.manorHound=null;turn.completeStrike();};
 if(!game?.inCombat||!turn.valid()||game.player.hp<=0||!currentEnemyVisual||currentEnemyVisual.dead){end();return;}
 h.age+=dt;
 // Clamp to the same ground point used by contact and the start of retreat.
 // Frame steps that cross the approach boundary used to stop short here.
 if(h.age<250){h.v.x=h.from+(h.target-h.from)*(h.age/250);return;}
 if(!h.retreat)h.v.x=h.target;
 if(!h.swung){h.swung=true;h.v.anim?.play(h.v.kind+'_attack',true);}
 if(!h.hit&&h.age>=450){
  h.hit=true;
  const a=h.v.anim,cfg=SPRITE_CFG[a?.key];if(a&&cfg){a.frame=cfg.hitFrame;a.time=0;}
  enemyAttack(true,h.prepared,null,true);
  return;
 }
 if(h.age>=690){
  if(!h.retreat){h.retreat=true;h.v.anim?.play(h.v.kind+(h.risen?'_dead':'_run'),true);}
  if(!h.risen)h.v.x=h.target+(h.from-h.target)*Math.min(1,(h.age-690)/225);
 }
 if(h.age>=(h.risen?1360:915))end();
}
function swampDrawRoute(host){
 const node=swampNode(casRun),mark='swamp-'+node.id+'-'+casRun.waveIndex;
 if(host.dataset.casRoute===mark)return;host.dataset.casRoute=mark;host.replaceChildren();
 host.setAttribute('aria-label','Волны: '+node.name);
 node.waves.forEach((r,i)=>{
  const n=document.createElement('span');n.className='route-marker'+(r.bossKind?' boss':'');
  n.style.left=(i+.5)/node.waves.length*100+'%';n.style.opacity=i===casRun.waveIndex?'1':i<casRun.waveIndex?'.58':'.35';
  if(swampObjective==='lantern')n.style.color=i<casRun.waveIndex?'#ffd27a':'#d7c6a9';
  n.textContent=swampObjective==='lantern'?(i<casRun.waveIndex?'✦':'◇'):r.bossKind?'☠':'◆';n.title=r.title;host.append(n);
 });
}
