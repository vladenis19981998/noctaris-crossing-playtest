import {manualTrialURL} from './manual-combat-pilot.mjs?v=1';
import {questMarkState,setMapQuestMarks,setMissionNumber} from './quest-map-markers.mjs?v=quest-rail-2';
import {ensureRidgeMerchant,ridgeMerchantOffers,ridgeMerchantSales,ridgeMerchantBuyback,ridgeMerchantTrade} from './ridge-merchant.mjs?v=ridge-pacing-1';
import {createRidgeCampaign} from './ridge-campaign.mjs?v=raven-bridge-1';
import {reynarRewardName} from './reynar-reward.mjs?v=1';
import {ridgeAccess} from './ridge-session.mjs?v=raven-bridge-1';
import {xpProgress} from './run-results.mjs?v=1';
import '../js/casemates-rules.js?v=cas-short-1';
import '../js/swamp-rules.js?v=quest-voice-1';
import {createSwampCampaign} from './swamp-campaign.mjs?v=world-routes-1';
import {ensureSwampMerchant,swampMerchantOffers,swampMerchantSales,swampMerchantBuyback,swampMerchantTrade,SWAMP_NPCS,swampBoard,swampTasks,acceptSwampQuest,claimSwampQuest} from './swamp-side.mjs?v=marsh-route-1';
import {installAtmosphere} from './atmosphere.mjs?v=2';
import {createCampaignStorage,latestCampaignBackup,resetCampaignSave,restoreCampaignSave} from './campaign-storage.mjs?v=2';
import {createDailyRewardFx} from './daily-reward-fx.mjs';
import {copyHeroProgress} from './run-results.mjs?v=1';
import {dailyBoard,dailyTasks,dailyResetAt,recordDailyKills,claimDailyQuest,acceptDailyQuest} from './daily-quests.mjs?v=prologue-1';
import {nodes,links,unlocked,complete,finished,dungeonUnlocked,storyPositions,specialPositions,grindSites,rollGrindSites,replaceGrindSite,routePaths} from './greenwood.mjs?v=story-handoff-1';
import {ensureMerchant,merchantOffers,merchantSales,merchantTrade,rarityLabels} from './merchant.mjs?v=3';
import {readHero,checkpointKey} from './hero.mjs?v=rogue-1';
import {equipmentChange,equipmentPreview,normalizeEquipment} from './equipment.mjs?v=2';
import {retireLegacyEquipment,retireMerchantEquipment} from './current-items.mjs?v=1';
import {showEquipmentError,markEquipUnavailable} from './equipment-feedback.mjs';
import {addItemIcon,emptyEquipmentIcon} from './item-icons.mjs?v=classic-items-1';
import {bindItemTooltip,hideItemTooltip,itemTooltipData} from './item-tooltip.mjs?v=classic-items-1';
import {pixelIcon} from './icons.mjs?v=9';
import {setDialoguePortrait,setDialogueScene,dialogueSpeakerName} from './dialogue-portraits.mjs?v=raven-bridge-1';
import {setHeroPortrait} from './hero-portraits.mjs?v=pixel-only-1';
import {CAMPAIGN_MAX_STARS,normalizeCampaignStars,campaignStarsFor,nextCampaignDifficulty,canPlayCampaignDifficulty,recordCampaignStars} from './campaign-stars.mjs?v=1';
let done=[],selected=1,level=1,pages=[],page=0,returnFocus=null,onClose=null;
const $=id=>document.getElementById(id);
const dailyRewardFx=createDailyRewardFx($('daily-reward-xp'),$('hero-gold'));
const campaignMode=new URLSearchParams(location.search).get('campaign')==='1';
const helpTitle=campaignMode?'Справка · Кампания':'Справка · Демонстрация';
const artParams=new URLSearchParams(location.search);
const continuousRoutes=campaignMode&&artParams.get('noctarisRouteStage')!=='0';
const fullPixel=artParams.get('art')==='pixel';
const warriorPixelQuery=fullPixel?'&art=pixel&warriorSkin=pixel':artParams.get('warriorSkin')==='pixel'?'&warriorSkin=pixel':'';
const normalCampaignKey=artParams.get('lootTest')==='1'?'noctaris_loot_equipment_v1_test':'noctaris_greenwood_campaign_trial_v18';
const inspectionMode=campaignMode&&artParams.get('inspect')==='1';
const inspectionQuery=inspectionMode?'&inspect=1':'';
const crossingProfile=campaignMode&&artParams.get('crossing')==='1'&&artParams.get('testHero')==='1';
const campaignKey=crossingProfile?'noctaris_crossing_preview_v1':inspectionMode?normalCampaignKey+':inspection-v1':normalCampaignKey;
// The normal campaign keeps the same save key as the old persist=1 mode.
// A developer can still request an isolated in-memory session with persist=0.
const persistCampaign=campaignMode&&new URLSearchParams(location.search).get('persist')!=='0';
const campaignStorage=createCampaignStorage({persistent:persistCampaign,storage:()=>window.localStorage});
if(crossingProfile&&campaignStorage.getItem(campaignKey)===null){
 campaignStorage.setItem(campaignKey,JSON.stringify({
  version:2,completed:[1],player:{class:'warrior',level:2,hp:100,gold:10,inventory:[],equipment:{},xp:0}
 }));
}
if(inspectionMode){
 // First entry inherits the existing hero and unlocked route, never writes to the original.
 // The initialization marker also prevents reset from re-importing the original automatically.
 const initialized=campaignKey+':initialized';
 try{
  if(campaignStorage.getItem(initialized)===null){
   const original=window.localStorage.getItem(normalCampaignKey);
   if(original!==null&&campaignStorage.getItem(campaignKey)===null)campaignStorage.setItem(campaignKey,original);
   campaignStorage.setItem(initialized,'1');
  }
 }catch{} // Ordinary progression still works if browser storage is unavailable.
}
const inspectButton=$('campaign-inspection-toggle');
inspectButton.hidden=!campaignMode;
$('campaign-inspection-badge').hidden=!inspectionMode;
inspectButton.setAttribute('aria-pressed',String(inspectionMode));
inspectButton.textContent=inspectionMode?'Выход из осмотра':'Осмотр';
inspectButton.title=inspectionMode?'Вернуться к обычному прохождению':'Осмотреть локации с бессмертным героем; используется отдельный сейв';
inspectButton.onclick=()=>{
 if(!campaignMode||trialToken)return;
 const target=new URL(location.href);
 if(inspectionMode)target.searchParams.delete('inspect');else target.searchParams.set('inspect','1');
 location.assign(target.href);
};
let campaignState=null,trialToken=null,trialNode=null,trialReplay=false,trialDifficulty=1,trialGrind=null,briefed=false,trialSave=null;
let trialQuestSaved={},trialQuestKeys=new Set(),trialPrologue=false;
const greenwoodBoardOpen=state=>!!state&&(state.prologue===true||state.completed.includes(1));
const needsPrologue=()=>campaignMode&&!campaignState&&!done.length;
function beginPrologue(){
 if(trialToken||!needsPrologue())return;
 closeLocation(false);try{trialSave=campaignStorage.getItem(campaignKey);}catch{trialSave=undefined;}
 trialPrologue=true;trialNode=1;trialDifficulty=1;trialGrind=null;
 trialToken=Array.from(crypto.getRandomValues(new Uint32Array(4)),n=>n.toString(16).padStart(8,'0')).join('');
 $('campaign-battle-title').textContent='Пролог · Дым над дозором';
 $('campaign-frame').title='Пролог · Дым над дозором';
 $('campaign-battle').hidden=false;setInert(true);
 loadCampaignFrame('../index.html?greenwoodTrial='+trialToken+'&greenwoodNode=1&greenwoodStars=1&greenwoodPrologue=1&v=greenwood-stock-bandits-1'+warriorPixelQuery+inspectionQuery);
}
const GARRETT_CAMP_POSITION=[28,67];
// World state follows the existing completion flags, including old campaign saves.
function podgoryeAfterLiberation(progress){
 if(!progress.includes(5))return null;
 return progress.includes(6)?{
   label:'Подгорье свободно',
   visible:'Брат Марты вернулся с другими пленниками. Семьи снова вместе.',
   dialogue:'Брат вернулся с заставы. Мы открыли ставни: впервые за много дней вечером не надо прятать свет.'
 }:{
   label:'Подгорье свободно',
   visible:'Жители выходят из подвалов и открывают дома. Марта ждёт брата.',
   dialogue:'Мы снова можем выйти на улицу. Я открыла дом для соседей. Брата всё ещё держат на Северной заставе.'
 };
}
function greenwoodFinalPages(){
 const pages=nodes[6].dialogue.slice(3);
 const api=globalThis.NoctarisSwamp;
 const progress=api.readProgress(campaignState?.swamp?.progress)||api.createProgress();
 if(api.storyVersion(progress)===3)return pages;
 return [...pages.slice(0,-1),{speaker:'Гаррет',text:'У границы Туманных топей пропали двое дозорных. Если возьмёшься их найти, начни со Старой гати.'}];
}
const arrivalDialogue=[
 {speaker:'Герой',text:'Дозорная вышка горит. На тракте на меня напали. Где остальные солдаты?'},
 {speaker:'Гаррет',text:'Рейнар поднял мятеж. Те, кто остался верен королю, теперь здесь, со мной.'},
 {speaker:'Герой',text:'А разбойники? Откуда их столько?'},
 {speaker:'Гаррет',text:'Рейнар открыл Казематы. Варрен собрал беглых и захватил Подгорье.'},
 {speaker:'Герой',text:'Чем могу помочь?'},
 {speaker:'Гаррет',text:'Нам нужны оружие и доспехи. Обоз пропал у Лесной опушки. Найди его, пока ящики не растащили.'}
];
const firstGarrettBriefing=arrivalDialogue;
const garrettGuideActive=()=>campaignState?.prologue===true&&campaignState.garrettBriefed===true&&!done.includes(1);
const garrettNeedsBriefing=()=>campaignState?.prologue===true&&!campaignState.garrettBriefed&&!done.includes(1);
function openGarrettBriefing(storageFailed=false){
 if(trialToken||campaignState?.prologue!==true)return;
 closeLocation(false);
 const cleared=done.includes(1),title='Лагерь Гаррета';
 const entries=cleared?arrivalDialogue.slice(0,4):campaignState.garrettBriefed?arrivalDialogue:firstGarrettBriefing;
 if(cleared){openPages(title,entries);return;}
 let snapshot;
 try{snapshot=campaignStorage.getItem(campaignKey);}catch{}
 const questEntries=storageFailed?[{text:'Браузер не сохранил прогресс. Не закрывай эту вкладку.'},...entries]:entries;
 const finish={
   label:'Показать на карте',
   run:()=>{
     if(campaignState?.prologue!==true||done.includes(1))return;
     if(!campaignState.garrettBriefed){
       const next={...campaignState,garrettBriefed:true};
       let changed=false;
       try{
         changed=snapshot!==undefined&&campaignStorage.getItem(campaignKey)!==snapshot;
         if(!changed)campaignStorage.setItem(campaignKey,JSON.stringify(next));
       }catch{} // The same guide works in a temporary game without browser storage.
       if(changed){
         campaignState=loadCampaign();done=campaignState?.completed||[];level=campaignState?.player.level||1;selected=nextCampaignNode();updateHeroHeader();render();
         openPages('Сохранение изменилось',[{text:'Открой лагерь заново. Прогресс другой вкладки сохранён.'}]);return;
       }
       campaignState=next;
     }
     briefed=true;selected=1;render();
     $('map').querySelector('[data-node="1"]')?.focus({preventScroll:true});
   }
 };
 openPages(title,questEntries,null,null,finish);
}
function openPrologueBase(){
 if(trialToken||campaignState?.prologue!==true)return;
 const q=nodes[0];
 closeLocation(false);
 const detail=$('detail');detail.innerHTML='<div class="dialog-top"><span>Опорный лагерь</span><button id="prologue-base-close" type="button">Закрыть ×</button></div><div class="info-head"><div class="eyebrow">Зеленолесье</div><h2>Лагерь Гаррета</h2><p>Здесь собрались солдаты гарнизона, оставшиеся верными королю. Гаррет держит дозоры и выдаёт задания.</p></div><div class="actions"><button id="prologue-base-talk">Говорить с Гарретом</button><button id="prologue-base-daily">Ежедневные поручения</button><button id="prologue-base-quest" class="primary">'+(done.includes(1)?'Лесная опушка':'Пропавший обоз')+'</button></div>';
 $('prologue-base-close').onclick=()=>closeLocation();
 $('prologue-base-talk').onclick=()=>openGarrettBriefing();
 $('prologue-base-daily').onclick=()=>{closeLocation(false);openDailyQuests('garrett');};
 $('prologue-base-quest').onclick=()=>{if(garrettNeedsBriefing()){openGarrettBriefing();return;}selected=q.id;briefed=true;render();openLocation();};
 $('location-overlay').hidden=false;setInert(true);$('prologue-base-quest').focus();
}
function outstandingQuestKills(counts){
 const delta={};
 for(const key of trialQuestKeys){
  const count=counts?.[key],saved=trialQuestSaved[key]||0;
  if(Number.isSafeInteger(count)&&count>saved)delta[key]=count-saved;
 }
 return delta;
}
const campaignClasses=['warrior','rogue','mage','paladin','berserker','hunter','priest','necromancer'];
function validPlayer(p){return !!p&&campaignClasses.includes(p.class)&&Number.isFinite(p.hp)&&p.hp>0&&Number.isFinite(p.level)&&p.level>=1;}
function loadCampaign(){try{
 const s=JSON.parse(campaignStorage.getItem(campaignKey)||'null');
 if(!validPlayer(s?.player))return null;
 const completed=s.version===1&&[1,2].includes(s.completed)?Array.from({length:s.completed},(_,i)=>i+1):s.version===2&&Array.isArray(s.completed)?[...s.completed]:null;
 if(!completed||completed.some(id=>![1,2,3,4,5,6,7].includes(id))||new Set(completed).size!==completed.length||completed.some(id=>!unlocked(id,completed)))return null;
 const next={...s,version:2,completed:completed.sort((a,b)=>a-b),stars:normalizeCampaignStars(completed,s.stars),player:s.player};
 // Keep the original save if recovery cannot safely calculate its stats.
 try{const repaired=JSON.parse(JSON.stringify(next));const retired=retireLegacyEquipment(repaired.player),merchant=retireMerchantEquipment(repaired),normalized=normalizeEquipment(repaired.player);if(retired||merchant||normalized){campaignStorage.setItem(campaignKey,JSON.stringify(repaired));return repaired;}}catch{}
 return next;
 }catch{}return null;}
const storyUnlocked=(id)=>unlocked(id,done);
function campaignCanFight(id){return campaignMode&&[1,2,3,4,5,6,7].includes(id)&&storyUnlocked(id)&&!done.includes(id);}
function campaignCanReplay(id){return campaignMode&&!!campaignState&&done.includes(id)&&[1,2,3,4,5,6,7].includes(id);}
function earnedStars(id){return campaignStarsFor(done,campaignState?.stars,id);}
function starsText(count){return '★'.repeat(count)+'☆'.repeat(CAMPAIGN_MAX_STARS-count);}
function nextCampaignNode(){return nodes.find(n=>storyUnlocked(n.id)&&!done.includes(n.id))?.id||(finished(done)?7:1);}
if(campaignMode){campaignState=loadCampaign();done=campaignState?[...campaignState.completed]:[];selected=nextCampaignNode();level=campaignState?.player.level||1;}
function beginCampaignBattle(id,replay=false,difficulty=1,site=null){
 if(trialToken)return;
 if(needsPrologue()){beginPrologue();return;}
 if(site){
  if(!campaignMode||!campaignState||!done.length||!activeGrind.includes(site.id)||!grindSites.includes(site))return;
 }else if(!(replay?campaignCanReplay(id):campaignCanFight(id))||!canPlayCampaignDifficulty(earnedStars(id),difficulty))return;
 try{trialSave=campaignStorage.getItem(campaignKey);}catch{trialSave=undefined;}
 trialQuestSaved={};trialQuestKeys=new Set();
 closeLocation(false);trialNode=id;trialReplay=replay;trialDifficulty=difficulty;trialGrind=site?.id??null;
 trialToken=Array.from(crypto.getRandomValues(new Uint32Array(4)),n=>n.toString(16).padStart(8,'0')).join('');
 const name=site?.name??nodes[id-1].name;
 $('campaign-battle-title').textContent=name+(site?' · лесная вылазка':' · '+difficulty+' ★'+(trialReplay?' · повторное прохождение':''));
 $('campaign-frame').title='Сражение · '+name;
 $('campaign-battle').hidden=false;setInert(true);
 loadCampaignFrame('../index.html?greenwoodTrial='+trialToken+'&greenwoodNode='+id+(id===2&&!site&&artParams.get('crossing')==='1'?'&crossing=1':'')+'&greenwoodStars='+difficulty+(trialReplay?'&greenwoodReplay=1':'')+(id===1&&!replay&&!site&&campaignState?'&greenwoodResume=1':'')+(site?'&greenwoodGrind='+encodeURIComponent(site.id)+'&greenwoodGrindName='+encodeURIComponent(site.name):'')+'&v='+(id===2&&artParams.get('crossing')==='1'?'crossing-release-6':id===3?'ruins-provisions-1':id===4?'grove-trail-1':'reynar-first-1')+warriorPixelQuery+inspectionQuery);
}
window.noctarisSaveGreenwoodQuestKills=(source,token,node,grind,difficulty,counts)=>{
 if(!campaignMode||!trialToken||trialCasemates||trialSwamp||trialRidge||
    source!==$('campaign-frame').contentWindow||token!==trialToken||node!==trialNode||
    (grind??null)!==trialGrind||difficulty!==trialDifficulty||!greenwoodBoardOpen(campaignState)||
    typeof trialSave!=='string')return;
 const delta=outstandingQuestKills(counts);
 if(!Object.keys(delta).length)return;
 try{
  if(campaignStorage.getItem(campaignKey)!==trialSave)return;
  const {dailyQuests}=recordDailyKills(campaignState,delta);
  if(JSON.stringify(dailyQuests)!==JSON.stringify(campaignState.dailyQuests)){
   // Commit only the journal. Player, loot, XP and story still settle at run end.
   const raw=JSON.stringify({...JSON.parse(trialSave),dailyQuests});
   campaignStorage.setItem(campaignKey,raw);
   trialSave=raw;campaignState={...campaignState,dailyQuests};
  }
  for(const key of Object.keys(delta))trialQuestSaved[key]=counts[key];
 }catch{} // Keep the existing final save as a fallback if storage is unavailable.
};
function saveCampaignDefeat(earned,questKills){
 if(!validPlayer(earned)||campaignState&&earned.class!==campaignState.player.class)return false;
 const player=campaignState?.player?copyHeroProgress(structuredClone(campaignState.player),earned):{...earned,inventory:[],equipment:{},lootPouch:{},potions:3,rejuvenationPotions:0,scrolls:0};
 Object.assign(player,globalThis.NoctarisStats.calculateStats(player));
 globalThis.NoctarisStats.restoreCombatResources(player);
 const next=recordDailyKills({...campaignState,version:2,completed:[...done],stars:normalizeCampaignStars(done,campaignState?.stars),player},questKills);
 try{campaignStorage.setItem(campaignKey,JSON.stringify(next));}catch{
  campaignState=next;level=player.level;
  endCampaignBattle();updateHeroHeader();render();
  openPages('Ошибка сохранения',[{text:'Опыт и золото остались в текущем окне. При обновлении страницы они могут пропасть.'}]);return true;
 }
 campaignState=next;level=player.level;
 endCampaignBattle();updateHeroHeader();render();
 return true;
}
let trialCasemates=false,trialSwamp=false,trialRidge=false,casDialog=null;
// Gate closed by default in this staged overlay. Remove query gate only when
// the production combat adapter and authored map/arenas/actors are verified.
const ridgeEnabled=campaignMode;
function ridgeGrant(player,reward){
 const stats=globalThis.NoctarisStats,cls=stats.CLASSES[player.class];
 if(reward){
  const {after,gained}=xpProgress(player,reward.xp);
  player.level=after.level;player.xp=after.xp;player.xpToNext=after.next;
  player.gold=(Number(player.gold)||0)+reward.gold;
  if(gained){player.baseHp=(player.baseHp||cls.baseHp)+10*gained;player.baseAtk=(player.baseAtk||cls.baseAtk)+2*gained;player.talentPoints=(Number(player.talentPoints)||0)+gained;}
 }
 Object.assign(player,stats.calculateStats(player));stats.restoreCombatResources(player);
}
const ridge=createRidgeCampaign({
 state:()=>campaignState,raw:()=>campaignStorage.getItem(campaignKey),valid:validPlayer,grant:ridgeGrant,
 frameWindow:()=>$('campaign-frame').contentWindow,origin:()=>location.origin,busy:()=>!!trialToken||!!hubSession,
 visitHub:continuousRoutes?openHub:null,
 pages:openPages,openDetail:openLocation,closeDetail:closeLocation,region:setRidgeRegion,merchant:()=>openMerchant('ridge'),
 persist(next,expected){
   if(expected!==campaignStorage.getItem(campaignKey))throw Error('Сохранение изменилось в другой вкладке.');
   if(expected!==null&&JSON.stringify(loadCampaign())!==JSON.stringify(campaignState))throw Error('Обнови карту: кампания уже изменилась в другой вкладке.');
   const raw=JSON.stringify(next);campaignStorage.setItem(campaignKey,raw);
   campaignState=next;level=next.player.level;
   if(!trialToken){updateHeroHeader();render();}
   return raw;
 },
 start({token,nodeId,stars,title}){
   closeLocation(false);trialRidge=true;trialNode=3;trialGrind=null;trialDifficulty=stars;trialToken=token;
   $('campaign-battle-title').textContent=title+' · '+stars+' ★';$('campaign-frame').title='Сражение · '+title;
   $('campaign-battle').hidden=false;setInert(true);
   loadCampaignFrame('../index.html?'+new URLSearchParams({greenwoodTrial:token,greenwoodNode:'3',greenwoodStars:String(stars),ridgeChapter:'1',ridgeNode:nodeId,v:'raven-bridge-1',...(nodeId.startsWith('raven-')?{noctarisRouteStage:'1'}:{})})+'&art=pixel&warriorSkin=pixel'+inspectionQuery);
 },
 end(){endCampaignBattle();updateHeroHeader();render();}
});
const swamp=createSwampCampaign({
 state:()=>campaignState,raw:()=>campaignStorage.getItem(campaignKey),valid:validPlayer,
 busy:()=>!!trialToken||!!hubSession,visitHub:continuousRoutes?openHub:null,backButton:()=>document.querySelector('[data-extra="next"]'),
 region:setMapRegion,update:()=>render(),openDetail:()=>openLocation(),closeDetail:restore=>closeLocation(restore),
 pages:(title,entries,after,button)=>openPages(title,entries,after,button),
 dismissPages:()=>{onClose=null;closePages();},
 replacePages:(title,entries,after)=>{onClose=null;closePages();openPages(title,entries,after);},
 merchant:()=>openMerchant('swamp'),quests:(mode,giver)=>openDailyQuests(mode,'swamp',giver),
 persist(next){
   const raw=JSON.stringify(next);
   campaignStorage.setItem(campaignKey,raw);campaignState=next;level=next.player.level;
   if(!trialToken){updateHeroHeader();render();}
   return raw;
 },
 notice:(title,message,after)=>openPages(title,Array.isArray(message)?message:[{text:message}],after),
 start({token,nodeId,title,stars}){
   closeLocation(false);trialSwamp=true;trialNode=3;trialGrind=null;trialDifficulty=stars;trialToken=token;
   $('campaign-battle-title').textContent=title+' · '+stars+' ★';
   $('campaign-frame').title='Сражение · '+title;
   $('campaign-battle').hidden=false;setInert(true);
   loadCampaignFrame('../index.html?'+new URLSearchParams({greenwoodTrial:token,greenwoodNode:'3',greenwoodStars:String(stars),swampChapter:'1',swampNode:nodeId,v:'swamp-lantern-use-1'})+warriorPixelQuery+inspectionQuery);
 },
 end(){endCampaignBattle();updateHeroHeader();render();}
});
const Cas=globalThis.NoctarisCasemates;
const caseAccess=()=>Cas.access({level,ruinsCleared:done.includes(Cas.RUINS_NODE)});
const casState=()=>campaignState?.casemates||{};
function closeCasemates(){
 if(casDialog){casDialog.close();casDialog.remove();casDialog=null;}
}
function launchCasemates(stars){
 if(trialToken||!campaignState||!caseAccess().ok)return;
 const previous=casState(), resumed=Cas.readRun(previous.run);
 if(!resumed&&!canPlayCampaignDifficulty(previous.best||0,stars))return;
 const n=crypto.getRandomValues(new Uint32Array(5));
 const hex=a=>Array.from(a,x=>x.toString(16).padStart(8,'0')).join('');
 const run=resumed||Cas.createRun({stars,level:Math.floor(level),seed:n[4],id:hex(n.slice(0,4)),shortened:!previous.best});
 const saved={...previous,run,serial:resumed?(Number(previous.serial)||0):0,checkpoint:resumed?previous.checkpoint:null,quest:previous.quest==='completed'?'completed':'accepted'};
 const next={...campaignState,casemates:saved};
 try{const backup=campaignStorage.getItem(campaignKey);if(JSON.stringify(loadCampaign())!==JSON.stringify(campaignState)&&backup){closeCasemates();openPages('Сохранение изменилось',[{text:'Открой казематы заново после обновления карты.'}]);return;}
  trialSave=JSON.stringify(next);campaignStorage.setItem(campaignKey,trialSave);
 }catch{closeCasemates();openPages('Хранилище недоступно',[{text:'Казематы требуют сохранения, чтобы не потерять добычу.'}]);return;}
 campaignState=next;closeCasemates();closeLocation(false);
 trialCasemates=true;trialNode=Cas.RUINS_NODE;trialGrind=null;trialDifficulty=run.stars;
 trialToken=hex(crypto.getRandomValues(new Uint32Array(4)));
 $('campaign-battle-title').textContent=Cas.NAME+' · '+run.stars+' ★';
 $('campaign-abort').textContent='↩ На карту';
 $('campaign-frame').title='Сражение · '+Cas.NAME;
 $('campaign-battle').hidden=false;setInert(true);
 loadCampaignFrame('../index.html?greenwoodTrial='+trialToken+'&greenwoodNode='+trialNode+'&greenwoodStars='+trialDifficulty+'&greenwoodCasemates=1&casVersion=cas-short-1'+warriorPixelQuery+inspectionQuery);
}
function openCasemates(){
 if(trialToken||!campaignMode)return;
 closeCasemates();
 const selected=document.activeElement, access=caseAccess(),d=casState(),run=Cas.readRun(d.run),step=Cas.current(run);
 const panel=document.createElement('dialog');panel.id='casemates-dialog';panel.setAttribute('aria-labelledby','casemates-dialog-title');casDialog=panel;
 const node=(tag,value='')=>{const n=document.createElement(tag);n.textContent=value;return n;};
 const title=node('h2',Cas.NAME);title.id='casemates-dialog-title';
 const header=node('div');header.className='cas-header';
 const back=node('button','Закрыть');back.onclick=()=>{closeCasemates();if(selected?.isConnected)selected.focus();};header.append(title,back);
 panel.addEventListener('cancel',e=>{e.preventDefault();back.click();});
 const content=node('div');content.className='cas-content';
 const meta=node('div','Одиночное подземелье · ур. 5–10 · вход бесплатный');meta.className='cas-meta';
 content.append(meta,node('h3',Cas.QUEST.title),node('p',d.clears?'Пленники спасены. Повторные походы доступны без лимита.':Cas.QUEST.intro));
 content.append(node('p','Девять волн, три босса и два привала. Добыча побеждённых боссов сохраняется, финальный сундук выдаётся только после освобождения пленников.'));
 if((campaignState?.player?.lootPouch?.valor_token||0)>0)content.append(node('p','Знаки доблести: '+campaignState.player.lootPouch.valor_token));
 if(d.best)content.append(node('p','Лучший результат: '+starsText(d.best)));
 if(run&&step)content.append(node('p','Сохранение: '+step.title+' · '+run.stars+' ★'));
 const journal=node('details');journal.append(node('summary','Журнал добычи'));
 for(const stage of Cas.ROUTE.filter(x=>x.type==='boss')){
  const ul=node('ul');for(const item of Cas.LOOT[stage.id])ul.append(node('li',item.name+' ('+(item.rarity==='epic'?'эпический':'редкий')+')'));
  journal.append(node('h3',stage.title),ul);
 }
 if(Cas.firstCommandantEligible(d,run||{claimed:[]}))journal.append(node('p',Cas.COMMANDANT_FIRST_NOTICE));
 journal.append(node('p','Финальный сундук: редкая или эпическая экипировка, золото, тюремные жетоны и знаки доблести.'));
 content.append(journal);
 const actions=node('div');actions.className='cas-actions';
 if(access.ok){
  const start=node('button',run?'Продолжить':'Войти');start.id='casemates-start';start.className='cas-primary';
  const stars=node('select');stars.id='casemates-stars';stars.setAttribute('aria-label','Сложность казематов');
  for(let i=1;i<=nextCampaignDifficulty(d.best||0);i++){
    const option=node('option',starsText(i));option.value=String(i);stars.append(option);
  }
  if(run)stars.hidden=true;
  start.onclick=()=>launchCasemates(run?.stars||Number(stars.value));actions.append(stars,start);
  if(run){
   const drop=node('button','Завершить попытку');drop.className='cas-secondary';
   drop.onclick=()=>{
    if(!confirm('Сбросить эту попытку? Уже записанная добыча останется в сумке.'))return;
    const next={...campaignState,casemates:{...d,run:null,checkpoint:null,serial:0}};
    try{campaignStorage.setItem(campaignKey,JSON.stringify(next));campaignState=next;openCasemates();}catch{}
   };actions.append(drop);
  }
 }else content.append(node('p',access.reason));
 content.append(actions);panel.append(header,content);document.body.append(panel);panel.showModal();back.focus();
}
function receiveCasemates(event,result){
  if(result.type==='noctaris:greenwood-ready'){
    event.source.postMessage({type:'noctaris:greenwood-start',token:trialToken,node:trialNode,difficulty:trialDifficulty,earnedStars:0,player:campaignState.player,casemates:casState()},location.origin);return;
  }
  if(result.type!=='noctaris:casemates-progress')return;
  let stale=false;
  try{stale=trialSave!==campaignStorage.getItem(campaignKey);}catch{stale=true;}
  if(stale){endCampaignBattle();campaignState=loadCampaign();done=campaignState?.completed||[];level=campaignState?.player.level||1;updateHeroHeader();render();
    openPages('Сохранение изменилось',[{text:'Другая вкладка изменила кампанию. Её сохранение не перезаписано.'}]);return;}
  const old=casState(),run=Cas.readRun(result.run),prior=Cas.readRun(old.run);
  if(!run||!prior||run.id!==prior.id||run.seed!==prior.seed||run.stars!==trialDifficulty||run.level!==prior.level||run.pace!==prior.pace||
     !Number.isSafeInteger(result.serial)||result.serial<=(old.serial||0)||run.stepIndex<prior.stepIndex||run.stepIndex>prior.stepIndex+1||
     prior.claimed.some(x=>!run.claimed.includes(x))||prior.rests.some(x=>!run.rests.includes(x))||
     !['checkpoint','victory','defeat'].includes(result.outcome)||!validPlayer(result.player)||result.player.class!==campaignState.player.class)return;
  const won=result.outcome==='victory',ended=result.outcome!=='checkpoint';
  if(won&&(run.stepIndex!==Cas.ROUTE.length||!run.claimed.includes('chest')))return;
  if(!won&&run.stepIndex===Cas.ROUTE.length)return;
  const player=structuredClone(result.player);globalThis.NoctarisStats.restoreCombatResources(player);
  // Persist the campaign receipt with the inventory and the encounter checkpoint,
  // so exiting before the rescue/chest or resetting an attempt cannot regrant it.
  const firstCommandant=Cas.firstCommandantEligible(old,prior)&&run.claimed.includes('commandant');
  if(firstCommandant){
    const expected=Cas.rewardFor(run,'commandant',{firstCommandant:true,heroClass:player.class}).item;
    if(!player.inventory.some(item=>item.id===expected.id))return;
  }
  const next={...campaignState,player,casemates:{...old,...(firstCommandant?{commandantFirstReward:true}:{}),run:ended?null:run,serial:result.serial,checkpoint:ended?null:result.checkpoint,
    best:won?Math.max(old.best||0,run.stars):(old.best||0),clears:(old.clears||0)+(won?1:0),quest:won?'completed':old.quest}};
  try{const serialized=JSON.stringify(next);campaignStorage.setItem(campaignKey,serialized);trialSave=serialized;}
  catch{endCampaignBattle();openPages('Не удалось сохранить казематы',[{text:'Предыдущая контрольная точка не изменена.'}]);return;}
  campaignState=next;level=player.level;
  if(!ended)return;
  endCampaignBattle();updateHeroHeader();render();
  if(won){
    const reward=Cas.rewardFor(run,'chest');
    openPages('Казематы пройдены',[{speaker:'Гаррет',text:Cas.QUEST.report},
      {text:'Сундук: '+reward.item.name+', '+reward.gold+' золота, знаков доблести: '+reward.valor+'. Лучший результат: '+starsText(next.casemates.best)+'.'}]);
  }else openPages('Попытка завершена',[{text:'Добыча побеждённых боссов, золото и опыт этой попытки сохранены. Сундук остался закрытым.'}]);
}
function endCampaignBattle(){trialPrologue=false;trialToken=null;trialSave=null;trialQuestSaved={};trialQuestKeys=new Set();trialNode=null;trialReplay=false;trialDifficulty=1;trialGrind=null;trialCasemates=false;trialSwamp=false;trialRidge=false;ridge.abort();clearCampaignFrame();$('campaign-abort').textContent='↩ На карту';$('campaign-battle').hidden=true;setInert(false);$('open-location').focus();}
$('campaign-abort').onclick=()=>{
 if(hubSession){closeHub();return;}
 if(pendingCampaignFrame){endCampaignBattle();updateHeroHeader();render();return;}
 if(trialCasemates||trialSwamp||trialRidge){
  if(confirm('Вернуться на карту? Продолжить можно с последней сохранённой контрольной точки.')){
    endCampaignBattle();updateHeroHeader();render();
  }
 }else if(confirm('Прервать сражение? Добыча и опыт этой попытки не сохранятся.'))endCampaignBattle();
};
window.addEventListener('message',event=>{
 if(!campaignMode||!trialToken||event.origin!==location.origin||event.source!==$('campaign-frame').contentWindow)return;
 if(trialRidge){ridge.receive(event);return;}
 const result=event.data;if(result?.token!==trialToken||result.node!==trialNode||(result.grind??null)!==trialGrind)return;
 if(trialCasemates){receiveCasemates(event,result);return;}
 if(trialSwamp){swamp.receive(event,result);return;}
 if(trialPrologue){
  if(result.type!=='noctaris:greenwood-result'||(result.difficulty??1)!==1)return;
  if(trialSave!==undefined&&trialSave!==campaignStorage.getItem(campaignKey)){
   endCampaignBattle();campaignState=loadCampaign();done=campaignState?.completed||[];level=campaignState?.player.level||1;selected=nextCampaignNode();updateHeroHeader();render();
   openPages('Сохранение изменилось',[{text:'Прогресс в другой вкладке не был перезаписан.'}]);return;
  }
  if(result.outcome==='defeat'){
   endCampaignBattle();
   openPages('Дорога к лагерю',[{text:'Разбойники преградили путь. Попробуй добраться до лагеря снова.'}],beginPrologue);
   return;
  }
  if(result.outcome!=='victory'||!validPlayer(result.player))return;
  const next={version:2,completed:[],stars:{},prologue:true,player:result.player};
  let saved=true;try{campaignStorage.setItem(campaignKey,JSON.stringify(next));}catch{saved=false;}
  campaignState=next;selected=1;level=result.player.level;briefed=false;
  endCampaignBattle();updateHeroHeader();render();
  openGarrettBriefing(!saved);
  return;
 }
 if(result.type==='noctaris:greenwood-ready'){
  if(campaignState&&(trialGrind||(trialReplay?campaignCanReplay(trialNode):campaignCanFight(trialNode)))){
   const daily=dailyTasks(campaignState).filter(q=>q.accepted&&!q.claimed);
   trialQuestKeys=new Set(daily.filter(q=>q.type==='hunt').map(q=>q.key));
   event.source.postMessage({type:'noctaris:greenwood-start',token:trialToken,node:trialNode,grind:trialGrind,difficulty:trialDifficulty,earnedStars:trialGrind?0:earnedStars(trialNode),player:campaignState.player,daily,recoverSupplies:trialNode===1&&!trialReplay&&!trialGrind&&garrettGuideActive(),dialogue:trialNode>=6?nodes[trialNode-1].dialogue.slice(0,3):[]},location.origin);
  }
  return;
 }
 if(result.type!=='noctaris:greenwood-result')return;
 let stale=false;
 try{stale=trialSave!==undefined&&trialSave!==campaignStorage.getItem(campaignKey);}catch{}
 if(stale){
  endCampaignBattle();campaignState=loadCampaign();done=campaignState?[...campaignState.completed]:[];
  selected=nextCampaignNode();level=campaignState?.player.level||1;briefed=false;
  updateHeroHeader();render();
  openPages('Сохранение изменилось',[{text:'Кампания была изменена в другой вкладке. Этот забег не перезаписал сохранение.'}]);return;
 }
 // A cached 1-star battle may omit the field; never credit it with a higher tier.
 if((result.difficulty??1)!==trialDifficulty)return;
 const questKills=outstandingQuestKills(result.questKills);
 if(result.outcome==='defeat'){
  if(!saveCampaignDefeat(result.player,questKills)){endCampaignBattle();openPages('Поражение',[{text:'Не удалось получить прогресс этой попытки. Предыдущее сохранение не изменено.'}]);}
  return;
 }
 if(trialGrind){
  if(result.outcome!=='victory'||!campaignState||!validPlayer(result.player)||result.player.class!==campaignState.player.class)return;
  const next=recordDailyKills({...campaignState,player:result.player},questKills);
  try{campaignStorage.setItem(campaignKey,JSON.stringify(next));}catch{endCampaignBattle();openPages('Ошибка сохранения',[{text:'Не удалось сохранить награды вылазки. Предыдущее сохранение не изменено.'}]);return;}
  activeGrind=replaceGrindSite(activeGrind,trialGrind);campaignState=next;level=next.player.level;
  endCampaignBattle();updateHeroHeader();render();
  openPages('Вылазка завершена',[{text:(persistCampaign?'Опыт, золото и добыча сохранены.':'Опыт, золото и добыча доступны до обновления страницы.')+' Сюжетный прогресс не изменился. На карте появилась другая точка гринда.'}]);return;
 }
 const id=trialNode,n=nodes[id-1],difficulty=trialDifficulty;
 const playNext=result.nextDifficulty===true&&difficulty<CAMPAIGN_MAX_STARS?()=>beginCampaignBattle(id,true,difficulty+1):null;
 if(trialReplay){
  if(!campaignCanReplay(id))return;
  if(result.outcome!=='victory'||!validPlayer(result.player)||result.player.class!==campaignState.player.class)return;
  const next=recordDailyKills({...campaignState,stars:recordCampaignStars(done,campaignState?.stars,id,difficulty),player:result.player},questKills);
  try{campaignStorage.setItem(campaignKey,JSON.stringify(next));}catch{endCampaignBattle();openPages('Ошибка сохранения',[{text:'Не удалось сохранить награды. Предыдущее сохранение не изменено.'}]);return;}
  campaignState=next;level=next.player.level;selected=id;endCampaignBattle();updateHeroHeader();render();
  openPages('Повторное прохождение завершено',[{text:n.name+(persistCampaign?'. Опыт, золото и добыча сохранены.':'. Опыт, золото и добыча доступны до обновления страницы.')+' Результат: '+starsText(earnedStars(id))+'.'}],playNext);return;
 }
 if(result.outcome!=='victory'||!validPlayer(result.player)||!campaignCanFight(id)||campaignState&&result.player.class!==campaignState.player.class)return;
 if(id===1&&garrettGuideActive()&&result.suppliesRecovered!==true)return;
 const recovered=id===1&&result.suppliesRecovered===true;
 if(id===3&&!inspectionMode&&result.ruinsSuppliesRecovered!==true)return;
 const ruinsRecovered=id===3&&result.ruinsSuppliesRecovered===true;
 if(id===4&&!inspectionMode&&result.groveTrailMarked!==true)return;
 const groveMarked=id===4&&result.groveTrailMarked===true;
 const next=recordDailyKills({...campaignState,...(recovered?{garrettSupplies:true,garrettTurnInPending:false}:{}),...(ruinsRecovered?{ruinsSupplies:true}:{}),...(groveMarked?{groveTrail:true}:{}),version:2,completed:complete(id,done),stars:recordCampaignStars(done,campaignState?.stars,id,difficulty),player:result.player},greenwoodBoardOpen(campaignState)?questKills:null);let stored=true;
 try{campaignStorage.setItem(campaignKey,JSON.stringify(next));}catch{stored=false;}
 campaignState=next;done=[...next.completed];level=result.player.level;selected=nextCampaignNode();endCampaignBattle();updateHeroHeader();render();

 openPages(n.quest,[...(recovered?[{speaker:'Герой',text:'Нашёл обоз. Ящики с оружием и доспехами целы.'}]:[]),...(id===7?greenwoodFinalPages():id===5?n.dialogue.slice(1):id>1&&id!==6&&!ruinsRecovered&&!groveMarked?n.dialogue:[]),{speaker:recovered||ruinsRecovered||groveMarked?'Гаррет':'Итог',text:groveMarked?'Наш дозор пойдёт по твоим меткам. Тропа выводит за посты Изгоев прямо к Подгорью.':ruinsRecovered?'Это мешки из наших деревень. Провиант вернём жителям, а людям Рейнара в Подгорье больше нечего ждать с этого склада.':recovered?'Отлично. Теперь есть чем вооружить дозор. Проверь Старую переправу — без неё нам к Подгорью не пройти.':n.after},{text:(id===1?'Старая переправа открыта. ':id===2?'Забытые каменные руины и Роща старых корней открыты. ':id===5?'Северная застава открыта. ':id===6?'Крепость Рейнара открыта. ':id===7?'Глава I завершена. Туманные топи открыты: Гаррет просит помочь жителям Топей. ':unlocked(5,done)?'Подгорье открыто. ':'Для открытия деревни пройди вторую ветвь. ')+(stored?(persistCampaign?'Прогресс, опыт и добыча сохранены в этом браузере.':'Прогресс, опыт и добыча доступны только до обновления страницы.'):'Хранилище недоступно: прогресс сохранён только в текущем окне.')+' Открыта сложность 2 ★.'}],playNext);
});

const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const position=storyPositions;
const art=$('map-art'), swampArt=$('swamp-map-art'), main=document.querySelector('main');
if(fullPixel){
 const menu=document.querySelector('#game-menu-link');
 if(menu){const target=new URL(menu.href);target.searchParams.set('art','pixel');menu.href=target.href;}
}
// Only request the selected map. HD remains an error fallback for old browsers
// or stale caches, rather than a second download on every Pixel Art visit.
const legacyGreenwoodMap=art.dataset.legacySrc;
if(fullPixel)art.addEventListener('error',()=>{art.src=legacyGreenwoodMap;},{once:true});
art.src=fullPixel?'../assets/pixel/maps/greenwood.webp':legacyGreenwoodMap;
const ridgeArt=$('ridge-map-art');
ridgeArt.addEventListener('load',artReady);
function artReady(){
 const pic=main.dataset.region==='ridge'?ridgeArt:main.dataset.region==='swamp'?swampArt:art;
 const loaded=pic.complete&&pic.naturalWidth>0;
 for(const i of [art,swampArt,ridgeArt])i.hidden=i!==pic||!loaded;
 $('map').classList.toggle('art-ready',loaded);
}
function setRidgeRegion(on,where='ridge'){
 if(on){
  const raven=where==='raven';
  main.dataset.region='ridge';main.dataset.raven=String(raven);
  $('region-title').textContent=raven?'Вороний Холм':'Грозовой Кряж';
  main.setAttribute('aria-label',raven?'Карта Вороньего Холма':'Карта Грозового Кряжа');
  const target=raven?'../assets/pixel/maps/raven-hill.webp':ridgeArt.dataset.src;
  if(ridgeArt.getAttribute('src')!==target)ridgeArt.src=target;
  const n=main.querySelector('[data-extra="next"]');n.setAttribute('aria-label',raven?'Вернуться на Грозовой Кряж':'Вернуться в Туманные топи');n.querySelector('.label').textContent=raven?'Кряж':'Топи';n.querySelector('.symbol').classList.add('swamp-back-arrow');
  const g=main.querySelector('[data-extra="garrett"]'),m=main.querySelector('[data-extra="merchant"]');
  g.setAttribute('aria-label','Местные задания Кряжа');g.querySelector('.label').textContent='Задания';
  m.setAttribute('aria-label','Кузня Угольного Очага');m.querySelector('.label').textContent='Кузня';
  const board=main.querySelector('[data-extra="quests"]');board.setAttribute('aria-label',raven?'Поручения Чернохвоя':'Доска поручений Кряжа');board.querySelector('.label').textContent='Поручения';
  $('open-location').onclick=()=>ridge.detail();
  history.replaceState(history.state,'',raven?'#raven-hill':'#storm-ridge');
 }else{
  history.replaceState(history.state,'',location.pathname+location.search);
  const m=main.querySelector('[data-extra="merchant"]'),board=main.querySelector('[data-extra="quests"]');
  m.querySelector('.label').textContent='Торговец';board.setAttribute('aria-label','Журнал заданий');board.querySelector('.label').textContent='Журнал заданий';
  swamp.open({focus:false});
 }
 document.title='NOCTARIS — '+$('region-title').textContent;artReady();render();
}
art.addEventListener('load',artReady);swampArt.addEventListener('load',artReady);if(art.complete)artReady();
installAtmosphere($('map'),{enabled:new URLSearchParams(location.search).get('atmosphere')!=='0'});
function setMapRegion(on,{newRoute=false}={}){
 main.dataset.region=on?'swamp':'greenwood';
 main.setAttribute('aria-label',on?'Карта Туманных топей':'Карта Зеленолесья');
 $('region-title').textContent=on?'Туманные топи':'Зеленолесье';
 document.title='NOCTARIS — '+$('region-title').textContent;
 if(on){
  art.hidden=true;
  const src=newRoute?'../assets/pixel/maps/swamp-blackwater-route.webp?v=1':
   fullPixel?'../assets/pixel/maps/swamp.webp':swampArt.dataset.src;
  if(swampArt.getAttribute('src')!==src)swampArt.src=src;
 }
 else swampArt.hidden=true;
 artReady();
 const g=main.querySelector('[data-extra="garrett"]'),m=main.querySelector('[data-extra="merchant"]'),n=main.querySelector('[data-extra="next"]');
 g.setAttribute('aria-label',on?'Поручения Топей':'Гаррет');g.querySelector('.label').textContent=on?'Поручения':'Гаррет';
 g.querySelector('.symbol').toggleAttribute('data-swamp-giver',on);
 const merchant=SWAMP_NPCS.find(x=>x.role==='merchant');
 m.setAttribute('aria-label',on?merchant?.name||'Торговец':'Эдмунд');m.querySelector('.symbol').toggleAttribute('data-swamp-shop',on);
 n.id=on?'swamp-close':'';n.setAttribute('aria-label',on?'Вернуться в Зеленолесье':'Туманные топи');
 n.querySelector('.label').textContent=on?'Зеленолесье':'Топи';n.querySelector('.symbol').classList.toggle('swamp-back-arrow',on);
 $('open-location').onclick=on?()=>swamp.selectedDetail():openLocation;
 render();
}
let activeGrind=rollGrindSites(),grindTarget=null;
const mapArt=key=>'<span class="classic-map-art" data-map-art="'+key+'" aria-hidden="true"></span>';
const mapMark=status=>'<span class="mark" aria-hidden="true"><span class="classic-map-status" data-map-status="'+status+'"></span></span>';
const grindIcon=mapArt('ambush');
for(const [key,portrait] of Object.entries({garrett:'garrett',merchant:'edmund'})){
 const slot=document.querySelector('.rail [data-extra="'+key+'"] .symbol');
 slot.dataset.mapPortrait=portrait;if(key!=='garrett')slot.replaceChildren();slot.setAttribute('aria-hidden','true');
}
document.querySelector('.rail [data-extra="next"] .symbol').innerHTML=pixelIcon('arrow');
let locationFocus=null;
function setInert(value){document.querySelector('main').inert=value;document.querySelector('header').inert=value;}
/* Same native fullscreen/orientation mechanism as the main game.
   A real tap is required; never request fullscreen on page load. */
const fullscreenToggle=$('fullscreen-toggle'),fullscreenLaunch=$('fullscreen-launch'),fullscreenStatus=$('fullscreen-status');
let fullscreenBusy=false,fullscreenNoticeTimer;
function isFullscreen(){return !!(document.fullscreenElement||document.webkitFullscreenElement);}
function syncFullscreen(){const on=isFullscreen();fullscreenToggle.setAttribute('aria-pressed',String(on));fullscreenToggle.setAttribute('aria-label',on?'Выйти из полноэкранного режима':'На весь экран');fullscreenToggle.title=fullscreenToggle.getAttribute('aria-label');}
function fullscreenNotice(message){clearTimeout(fullscreenNoticeTimer);fullscreenStatus.textContent=message;fullscreenStatus.hidden=false;fullscreenNoticeTimer=setTimeout(()=>{fullscreenStatus.hidden=true;},4500);}
function closeFullscreenLaunch(){if(fullscreenLaunch.hidden)return;fullscreenLaunch.hidden=true;setInert(false);fullscreenToggle.focus();}
async function toggleFullscreen(){
 if(fullscreenBusy)return;
 fullscreenBusy=true;
 try{
  if(isFullscreen()){
   const exit=document.exitFullscreen||document.webkitExitFullscreen;
   if(exit)await exit.call(document);
  }else{
   const root=document.documentElement,enter=root.requestFullscreen||root.webkitRequestFullscreen;
   if(!enter)throw Error('Fullscreen unavailable');
   await enter.call(root);
   if(isFullscreen()&&screen.orientation&&typeof screen.orientation.lock==='function'){try{await screen.orientation.lock('landscape');}catch{}}
   if(!isFullscreen()&&root.requestFullscreen)throw Error('Fullscreen not entered');
  }
 }catch{fullscreenNotice('Браузер не разрешил полный экран. Можно продолжить в обычном режиме.');}
 finally{fullscreenBusy=false;closeFullscreenLaunch();syncFullscreen();}
}
fullscreenToggle.onclick=toggleFullscreen;
$('fullscreen-start').onclick=toggleFullscreen;
$('fullscreen-skip').onclick=closeFullscreenLaunch;
document.addEventListener('fullscreenchange',syncFullscreen);
document.addEventListener('webkitfullscreenchange',syncFullscreen);
syncFullscreen();
// Defer the arena only before a portrait touch launch. A running arena is
// never replaced on rotation; the battle document owns its pause/rotate UI.
const battlePortrait=matchMedia('(orientation:portrait) and (pointer:coarse)');
const campaignFrame=$('campaign-frame'),campaignOrientation=$('campaign-orientation');
let pendingCampaignFrame='',hubSession=null;
function openHub(id,title,back){
 if(!campaignMode||!validPlayer(campaignState?.player)||trialToken||hubSession||!['ember-hold','reed-base'].includes(id))return;
 const token=Array.from(crypto.getRandomValues(new Uint32Array(4)),x=>x.toString(16).padStart(8,'0')).join('');
 hubSession={id,token,back};
 closeLocation(false);setInert(true);
 $('campaign-battle-title').textContent=title;
 $('campaign-battle').hidden=false;campaignFrame.title=title;
 loadCampaignFrame('../index.html?'+new URLSearchParams({locationHub:id,hubToken:token,art:'pixel',v:'world-routes-1'}));
}
function closeHub(){
 if(!hubSession)return;
 const {back}=hubSession;hubSession=null;clearCampaignFrame();
 $('campaign-battle').hidden=true;setInert(false);
 if(back)back();else $('open-location').focus();
}
window.addEventListener('message',e=>{
 const h=hubSession,v=e.data;
 if(!h||e.origin!==location.origin||e.source!==campaignFrame.contentWindow||v?.token!==h.token||v.id!==h.id)return;
 if(v.type==='noctaris:hub-ready')e.source.postMessage({type:'noctaris:hub-start',id:h.id,token:h.token,player:campaignState.player},location.origin);
 if(v.type==='noctaris:hub-exit')closeHub();
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&hubSession){e.preventDefault();e.stopImmediatePropagation();closeHub();}},true);
function loadCampaignFrame(src){
 if(continuousRoutes){const target=new URL(src,location.href);target.searchParams.set('noctarisRouteStage','1');target.searchParams.set('noctarisRichDepth','all');src=target.href;}
 pendingCampaignFrame=src;
 if(battlePortrait.matches){
  campaignFrame.hidden=true;campaignOrientation.hidden=false;
  $('campaign-orientation-heading').focus();
 }else resumeCampaignFrame();
}
function resumeCampaignFrame(){
 if(!pendingCampaignFrame||battlePortrait.matches)return;
 const src=pendingCampaignFrame;
 pendingCampaignFrame='';campaignOrientation.hidden=true;
 campaignFrame.hidden=false;campaignFrame.src=src;
}
function clearCampaignFrame(){
 pendingCampaignFrame='';campaignOrientation.hidden=true;
 campaignFrame.hidden=true;campaignFrame.src='about:blank';
}
if(battlePortrait.addEventListener)battlePortrait.addEventListener('change',resumeCampaignFrame);
else battlePortrait.addListener?.(resumeCampaignFrame);
$('campaign-fullscreen').onclick=toggleFullscreen;

function openLocation(){locationFocus=document.activeElement;$('location-overlay').hidden=false;setInert(true);$('location-close').focus();}
function closeLocation(restore=true){$('location-overlay').hidden=true;setInert(false);if(restore&&locationFocus?.isConnected)locationFocus.focus();}
function mapDialog(title,entries){closeLocation(false);openPages(title,entries,()=>{$('open-location').focus();openLocation();});}
$('open-location').onclick=openLocation;
// Atomic activation: do not show a half-loaded reference skin.
const referenceTextures=['frame','button','red','slot','close','helmet','bag','icons'];
Promise.all(referenceTextures.map(name=>new Promise(resolve=>{const img=new Image();img.onload=()=>resolve(true);img.onerror=()=>resolve(false);img.src='../ui_v15_'+name+'.png';}))).then(ok=>{if(ok.every(Boolean))document.documentElement.classList.add('ref-skin');});
let heroData=null,category='all',selectedItem=null,compareItem=false,characterTab='gear',returnHeroFocus=null,returnItemFocus=null;
const glyphs={helmet:'⛑',neck:'◈',shoulders:'◒',back:'◧',armor:'🛡',hands:'✊',waist:'▰',legs:'▥',boots:'♟',weapon:'⚔',offhand:'🛡',ring:'◉',material:'◆',potions:'🧪',rejuvenationPotions:'🧪',scrolls:'📜'};
const rarities={poor:'Мусор',common:'Обычный',uncommon:'Необычный',rare:'Редкий',epic:'Эпический',legendary:'Легендарный'};
const rarityOrder=['poor','common','uncommon','rare','epic','legendary'];
const itemStats=[['atk','Атака',''],['def','Защита',''],['hp','Макс. здоровье',''],['crit','Крит','%'],['dodge','Уклонение','%'],['str','Сила',''],['agi','Ловкость',''],['sta','Выносливость',''],['int','Интеллект',''],['critDmg','Крит. урон','%'],['lifesteal','Вампиризм','%'],['hpRegen','Регенерация','']];
function meter(id,value,max,prefix=''){
  const valid=Number.isFinite(value)&&Number.isFinite(max)&&max>0;
  $(id+'-value').textContent=prefix+(valid?Math.floor(value)+' / '+Math.floor(max):'—');
  $(id+'-fill').style.width=(valid?Math.max(0,Math.min(100,value/max*100)):0)+'%';
}
// Before class selection, show the illustrated warrior as an emblem, not a saved hero.
function mapHeroPortraitClass(){return campaignMode&&!campaignState?'warrior':heroData?.classId||'demo';}
function updateHeroHeader(){
  try{heroData=readHero(campaignMode?{getItem:()=>campaignState?JSON.stringify({version:1,run:{player:campaignState.player}}):null}:window.localStorage);}catch{heroData=readHero({getItem:()=>null});}
  $('hero-level').textContent='Ур. '+heroData.level;
  setHeroPortrait($('hero-portrait'),mapHeroPortraitClass(),{compact:true});
  dailyRewardFx.setGold(heroData.gold);
  $('hero-open').title=campaignMode&&!campaignState?'Герой ещё не выбран':heroData.name+' · '+(heroData.source==='checkpoint'?(campaignMode?'сохранение кампании':'сохранение у костра'):'демо');
  $('hero-gold').title=heroData.source==='checkpoint'?(campaignMode?'Золото кампании':'Золото из сохранения у костра'):'Демонстрационное золото';
  const s=heroData.stats;
  meter('xp',s.xp,s.xpToNext);
}

function switchCharacterTab(tab){characterTab=tab;$('character-columns').dataset.tab=tab;document.querySelectorAll('[data-character-tab]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.characterTab===tab)));}
function makeCell(row,kind){
 const b=document.createElement('button');b.type='button';b.className='slot-cell'+(row.value==='—'?' empty':'');if(row.rarity)b.dataset.rarity=row.rarity;
 if(row.restriction)b.style.opacity='.55';if(row.rarity==='poor')b.style.borderColor='#888888';
 b.title=row.label+' · '+(kind==='gear'&&row.value==='—'?'пустой слот':row.value);b.setAttribute('aria-label',b.title);b.setAttribute('aria-pressed',String(selectedItem?.row===row));
 const g=document.createElement('span');g.className='slot-glyph';g.textContent=glyphs[row.key]||'◆';b.append(g);
 if(row.value!=='—')addItemIcon(g,row.iconItem||{key:row.materialKey||row.key,rarity:row.rarity},{fallback:g.textContent});
 else if(kind==='gear'){const icon=emptyEquipmentIcon(row.key);if(icon)g.innerHTML=icon;}

 if(row.count>0||row.value.startsWith('× ')){const q=document.createElement('small');q.textContent=row.count>0?'× '+row.count:row.value;b.append(q);}
 const raw=kind==='gear'?campaignState?.player.equipment?.[row.key]:campaignState?.player.inventory?.[row.inventoryIndex];
 if(row.value!=='—'&&(raw||row.kind==='item'||row.kind==='gear'||row.kind==='junk'))bindItemTooltip(b,raw||{name:row.value,slot:row.key,rarity:row.rarity,level:row.itemLevel,count:row.count,...row.bonuses},{player:campaignState?.player,compare:kind==='bag',price:row.salePrice});
 b.onclick=()=>{selectedItem={row,kind};compareItem=false;document.querySelectorAll('#hero-dock .slot-cell[aria-pressed]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));openItem(b);};return b;
}
function openItem(button){returnItemFocus=button;renderItem();$('item-popup').hidden=false;for(const id of ['character-head','character-nav','character-columns'])$(id).inert=true;$('item-close').focus();}
function closeItem(restore=true){$('item-popup').hidden=true;for(const id of ['character-head','character-nav','character-columns'])$(id).inert=false;if(restore&&returnItemFocus?.isConnected)returnItemFocus.focus();returnItemFocus=null;}
$('item-close').onclick=()=>closeItem();$('item-popup').onclick=e=>{if(e.target===$('item-popup'))closeItem();};
function appendLine(host,label,val,cls=''){const line=document.createElement('div');line.className='item-line';const a=document.createElement('span'),b=document.createElement('b');a.textContent=label;b.textContent=val;if(cls)b.className=cls;line.append(a,b);host.append(line);}
let equipmentSnapshot=null;
const totalLabels={atk:'Атака',def:'Защита',maxHp:'Макс. здоровье',str:'Сила',agi:'Ловкость',sta:'Выносливость',int:'Интеллект',critChance:'Крит',dodgeChance:'Уклонение',critDmg:'Крит. урон',hpRegen:'Регенерация',lifesteal:'Вампиризм'};
function itemReference(row){return {index:row.inventoryIndex,id:row.itemId,slot:row.key,name:row.value};}
function editableItem(row){return campaignMode&&!!campaignState&&!trialToken&&row&&row.value!=='—'&&(row.kind==='item'||row.kind==='gear');}
function renderItem(){
 const host=$('item-body');host.replaceChildren();host.scrollTop=0;
 const row=selectedItem?.row,canCompare=selectedItem?.kind==='bag'&&row?.kind==='item'&&heroData.gear.some(x=>x.key===row.key);
 $('item-compare').disabled=!canCompare;$('item-compare').setAttribute('aria-pressed',String(compareItem&&canCompare));$('item-compare').textContent=compareItem&&canCompare?'Свойства':'Сравнить';
 $('item-action').textContent=selectedItem?.kind==='gear'?'Снять':row?.kind==='supply'?'Использовать':row?.kind==='material'?'Материал':row?.kind==='junk'?'Мусор':'Надеть';
 $('item-action').disabled=true;markEquipUnavailable($('item-action'),null);$('item-action-status').textContent=campaignMode&&campaignState?'':'Только просмотр';
 if(editableItem(row)){$('item-action').disabled=false;try{equipmentPreview(campaignState,row.kind==='gear'?'unequip':'equip',itemReference(row));}catch(e){markEquipUnavailable($('item-action'),e.message);$('item-action-status').textContent=e.message;}}
 const p=document.createElement('p');p.className='item-empty';
 if(!row){p.textContent='Выбери предмет в рюкзаке или слот экипировки.';host.append(p);return;}
 const title=document.createElement('h3');title.textContent=row.value==='—'?row.label:row.value.startsWith('× ')?row.label:row.value;if(row.rarity)title.dataset.rarity=row.rarity;host.append(title);
 const art=document.createElement('div');art.className='slot-cell';art.style.cssText='width:48px;height:48px;float:left;margin:3px 8px 4px 0';art.textContent=glyphs[row.key]||'◆';if(row.value!=='—')addItemIcon(art,row.iconItem||{key:row.materialKey||row.key,rarity:row.rarity},{fallback:art.textContent});else if(selectedItem.kind==='gear'){const icon=emptyEquipmentIcon(row.key);if(icon)art.innerHTML=icon;}if(row.rarity)art.dataset.rarity=row.rarity;host.append(art);
 const meta=document.createElement('p');meta.className='item-meta';meta.textContent=[row.label,rarities[row.rarity],Number.isFinite(row.itemLevel)?'Ур. предмета '+row.itemLevel:null,selectedItem.kind==='gear'?(row.value==='—'?'Пустой слот':'Надето'):null].filter(Boolean).join(' · ');host.append(meta);const clear=document.createElement('div');clear.style.clear='both';host.append(clear);
 const raw=selectedItem.kind==='gear'?campaignState?.player.equipment?.[row.key]:campaignState?.player.inventory?.[row.inventoryIndex];
 if(raw&&raw.kind!=='junk'){const data=itemTooltipData(raw,{player:campaignState?.player,compare:false});for(const line of data.lines.filter(x=>/^(Классы:|Требуется уровень)/.test(x.text)||x.text.includes(' · ')&&/Ткань|Кожа|Латы|Одноручное|Двуручное/.test(x.text))){const extra=document.createElement('p');extra.textContent=line.text;if(line.tone==='bad')extra.style.color='#ff7777';host.append(extra);}}
 if(row.count>0)appendLine(host,'Количество',row.count);
 if(Number.isFinite(row.salePrice))appendLine(host,'Цена продажи',row.salePrice+' ◉');
 if(row.restriction){const reasons={level:'Недостаточный уровень',class:'Недоступно классу',armor_type:'Недоступный класс брони',weapon_type:'Недоступное оружие',offhand_type:'Недоступная вторая рука',two_handed:'Заняты обе руки'};appendLine(host,'Ограничение',reasons[row.restriction]||'Нельзя надеть','negative');}
 if(row.value==='—'){p.textContent='Ячейка пуста.';host.append(p);return;}
 if(row.value.startsWith('× ')){appendLine(host,'Количество',row.value.slice(2));return;}
 const current=canCompare?heroData.gear.find(x=>x.key===row.key):null;
 if(compareItem&&canCompare){appendLine(host,'Сейчас надето',current.value==='—'?'Пусто':current.value);for(const [key,label,unit] of itemStats){const a=current.bonuses?.[key]||0,b=row.bonuses?.[key]||0;if(a||b){const delta=b-a;appendLine(host,label,a+unit+' → '+b+unit+' ('+(delta>0?'+':'')+delta+unit+')',delta>0?'positive':delta<0?'negative':'');}}}
 else for(const [key,label,unit] of itemStats){const v=row.bonuses?.[key];if(v)appendLine(host,label,(v>0?'+':'')+v+unit);}
 if(compareItem&&canCompare&&editableItem(row)){try{const heading=document.createElement('h3');heading.textContent='Итоговые характеристики героя';host.append(heading);for(const d of equipmentPreview(campaignState,'equip',itemReference(row)).filter(x=>x.delta!==0)){const unit=['critChance','dodgeChance','critDmg','lifesteal'].includes(d.key)?'%':'';appendLine(host,totalLabels[d.key],d.before+unit+' → '+d.after+unit+' ('+(d.delta>0?'+':'')+Number(d.delta.toFixed(2))+unit+')',d.delta>0?'positive':'negative');}}catch(e){$('item-action-status').textContent=e.message;}}
 if(host.children.length===4){p.textContent='Дополнительные свойства не указаны в сохранении.';host.append(p);}
}
function categoryMatches(row){if(category==='all')return true;if(category==='junk')return row.kind==='junk';if(category==='materials')return row.kind==='material';if(category==='supplies')return row.kind==='supply';if(row.kind!=='item')return false;if(category==='weapon')return ['weapon','offhand'].includes(row.key);if(category==='accessory')return ['neck','ring'].includes(row.key);return ['helmet','shoulders','back','armor','hands','waist','legs','boots'].includes(row.key);}
function renderBag(){
 const query=$('bag-search').value.trim().toLocaleLowerCase('ru'),sort=$('bag-sort').value;
 const rows=heroData.bag.filter(x=>categoryMatches(x)&&(!query||(x.label+' '+x.value).toLocaleLowerCase('ru').includes(query)));
 if(sort==='level')rows.sort((a,b)=>(b.itemLevel||0)-(a.itemLevel||0));if(sort==='rarity')rows.sort((a,b)=>rarityOrder.indexOf(b.rarity)-rarityOrder.indexOf(a.rarity));if(sort==='name')rows.sort((a,b)=>a.label.localeCompare(b.label,'ru')||a.value.localeCompare(b.value,'ru'));
 const target=$('hero-rows');target.replaceChildren();for(const row of rows)target.append(makeCell(row,'bag'));
 const size=Math.max(30,Math.ceil(rows.length/5)*5);for(let i=rows.length;i<size;i++){const cell=document.createElement('div');cell.className='slot-cell empty';cell.setAttribute('aria-hidden','true');target.append(cell);}
 target.scrollTop=0;$('bag-count').textContent=rows.length+' / '+heroData.bag.length;$('character-gold').textContent='◉ '+heroData.gold.toLocaleString('ru-RU')+' золота';
 document.querySelectorAll('[data-category]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.category===category)));
}
function demoCharacter(data){
 if(data.source!=='demo')return data;
 const example={key:'ring',label:'Кольцо',value:'Учебное кольцо',rarity:'common',kind:'gear',bonuses:{str:2}};
 return {...data,gear:data.gear.map(x=>x.key==='ring'?example:x),bag:[
 {key:'ring',label:'Кольцо',value:'Кольцо (пример)',rarity:'rare',kind:'item',bonuses:{str:5,hp:10}},
 {key:'weapon',label:'Правая рука',value:'Меч (пример)',rarity:'common',kind:'item',bonuses:{atk:4}},
 {key:'potions',label:'Зелье лечения (пример)',value:'× 3',kind:'supply'},
 {key:'material',label:'Серая шкура (пример)',value:'× 2',kind:'material'}
 ]};
}
function renderHero(){
 $('hero-identity').textContent=heroData.name+' · ур. '+heroData.level;$('hero-source').textContent=heroData.source==='checkpoint'?(campaignMode?'Кампания':'Костёр'):'Демо · примеры';
 $('hero-source').title=heroData.source==='checkpoint'?(campaignMode?(persistCampaign?'Кампания · изменения сохраняются':'Тестовая сессия · сброс при обновлении'):'Последний костёр · только просмотр'):'Демо · нет сохранения';
 const s=heroData.stats,stats=$('hero-stats');stats.replaceChildren();const pair=(a,b)=>Number.isFinite(s[a])&&Number.isFinite(s[b])?Math.floor(s[a])+' / '+Math.floor(s[b]):'—';
 for(const [k,label,v] of [['hp','Здоровье',pair('hp','maxHp')],['mana',globalThis.NoctarisStats?.resourceLabel?.(heroData.classId)??(heroData.classId==='warrior'?'Ярость':heroData.classId==='rogue'?'Энергия':'Мана'),pair('mana','maxMana')],['atk','Атака',s.atk??'—'],['def','Защита',s.def??'—'],['str','Сила',s.str??'—'],['agi','Ловкость',s.agi??'—'],['sta','Выносливость',s.sta??'—'],['int','Интеллект',s.int??'—'],['critChance','Крит',s.critChance==null?'—':s.critChance+'%'],['dodgeChance','Уклонение',s.dodgeChance==null?'—':s.dodgeChance+'%'],['critDmg','Крит. урон',s.critDmg==null?'—':s.critDmg+'%'],['hpRegen','Регенерация',s.hpRegen??'—'],['lifesteal','Вампиризм',s.lifesteal==null?'—':s.lifesteal+'%'],['xp','Опыт',pair('xp','xpToNext')]]){if(['hp','atk','str','dodgeChance','xp'].includes(k)){const group=document.createElement('div');group.className='stat-group';group.textContent={hp:'Ресурсы',atk:'Бой',str:'Основные',dodgeChance:'Дополнительные',xp:'Прогресс'}[k];stats.append(group);}const span=document.createElement('span'),value=document.createElement('b');span.dataset.stat=k;span.append(document.createTextNode(label));value.textContent=v;span.append(value);stats.append(span);}
 const gear=$('gear-grid');gear.replaceChildren();const doll=document.createElement('div');doll.className='paperdoll';doll.setAttribute('aria-hidden','true');doll.innerHTML='<svg viewBox="0 0 40 100"><path d="M15 4h10l4 7-3 14 9 5 3 20-6 3-4-16-2 24 7 32-8 3-5-29-5 29-8-3 7-32-2-24-4 16-6-3 3-20 9-5-3-14z"/></svg>';gear.append(doll);const caption=document.createElement('small');caption.textContent='Модель героя';doll.append(caption);
 const left=['helmet','shoulders','armor','hands','boots','weapon'],right=['neck','back','ring','waist','legs','offhand'];heroData.gear.forEach(row=>{const cell=makeCell(row,'gear');const side=left.includes(row.key)?left:right;cell.style.gridColumn=side===left?1:3;cell.style.gridRow=1+side.indexOf(row.key);gear.append(cell);});
 $('character-level').textContent='Ур. '+heroData.level;meter('character-xp',s.xp,s.xpToNext);
 renderBag();renderItem();
}
// Keep the legacy panel as a fallback if the shared battle view cannot load.
function openHeroFallback(tab='gear'){returnHeroFocus=document.activeElement;if(campaignMode){try{equipmentSnapshot=campaignStorage.getItem(campaignKey);const current=loadCampaign();if(current)campaignState=current;}catch{equipmentSnapshot=null;}}updateHeroHeader();heroData=demoCharacter(heroData);category='all';selectedItem=null;compareItem=false;$('bag-search').value='';$('bag-sort').value='default';switchCharacterTab(tab);renderHero();$('hero-overlay').hidden=false;setInert(true);$('hero-close').focus();}
function closeHero(){hideItemTooltip();closeItem(false);$('hero-overlay').hidden=true;setInert(false);(returnHeroFocus?.isConnected?returnHeroFocus:$('hero-open')).focus();}
const sharedInventory=$('shared-inventory'),sharedLoading=$('shared-inventory-loading');
let sharedInventorySession=null;
function closeSharedInventory(){
 const session=sharedInventorySession;if(!session)return;
 sharedInventorySession=null;clearTimeout(session.timeout);session.frame.remove();
 sharedInventory.hidden=true;setInert(false);
 (session.focus?.isConnected?session.focus:$('hero-open')).focus({preventScroll:true});
}
function changeSharedInventory(session,action,reference){
 if(sharedInventorySession!==session||!campaignMode||!campaignState||trialToken)throw Error('Только просмотр.');
 if(campaignStorage.getItem(campaignKey)!==session.snapshot)throw Error('Сохранение изменилось. Закрой и заново открой инвентарь.');
 const next=equipmentChange(campaignState,action,reference),raw=JSON.stringify(next);
 campaignStorage.setItem(campaignKey,raw);
 session.snapshot=raw;campaignState=next;updateHeroHeader();
 return {player:campaignState.player};
}
function openHero(tab='gear'){
 if(sharedInventorySession||trialToken)return;
 let player=null,snapshot=null;
 if(campaignMode){
  try{const current=loadCampaign();if(current)campaignState=current;snapshot=campaignStorage.getItem(campaignKey);player=current?.player??null;}catch{}
 }else{
  try{const saved=JSON.parse(window.localStorage.getItem(checkpointKey)||'null');if(saved?.version===1&&validPlayer(saved.run?.player))player=saved.run.player;}catch{}
 }
 updateHeroHeader();
 const frame=document.createElement('iframe');frame.title='Снаряжение и рюкзак';frame.hidden=true;
 const focus=document.activeElement,session={snapshot,focus,frame,tab,player};
 sharedInventorySession=session;
 function fallback(){if(sharedInventorySession!==session)return;closeSharedInventory();openHeroFallback(tab);}
 session.timeout=setTimeout(fallback,10000);
 frame.onerror=fallback;frame.src='../index.html?mapInventory=1&v=inventory-visible-1'+warriorPixelQuery;
 sharedInventory.append(frame);sharedInventory.hidden=false;sharedLoading.hidden=false;setInert(true);
 $('shared-inventory-close').focus({preventScroll:true});
}
window.addEventListener('message',event=>{
 const session=sharedInventorySession;
 if(!session||session.ready||event.origin!==location.origin||event.source!==session.frame.contentWindow||event.data?.type!=='noctaris:map-inventory-ready')return;
 session.frame.hidden=false;
 try{
  const mounted=event.source.noctarisMountMapInventory({player:session.player,canEdit:campaignMode&&!!session.player,panel:session.tab,
   change:(action,reference)=>changeSharedInventory(session,action,reference),close:()=>{if(sharedInventorySession===session)closeSharedInventory();}});
  if(mounted){session.ready=true;sharedLoading.hidden=true;clearTimeout(session.timeout);}
  else session.frame.hidden=true;
 }catch{session.frame.hidden=true;}
});
$('shared-inventory-close').onclick=closeSharedInventory;
document.addEventListener('keydown',event=>{
 if(event.key!=='Escape'||!sharedInventorySession)return;
 event.preventDefault();event.stopImmediatePropagation();closeSharedInventory();
},{capture:true});
$('hero-open').onclick=()=>openHero();$('bag-open').onclick=()=>openHero('bag');$('hero-close').onclick=closeHero;
const levelSort=document.createElement('option');levelSort.value='level';levelSort.textContent='По уровню';$('bag-sort').append(levelSort);
const categoryAnchor=document.querySelector('[data-category="materials"]');
if(categoryAnchor){const junkFilter=categoryAnchor.cloneNode(false);junkFilter.dataset.category='junk';junkFilter.textContent='Мусор';junkFilter.setAttribute('aria-pressed','false');categoryAnchor.after(junkFilter);}
$('bag-search').oninput=$('bag-sort').onchange=()=>{renderBag();};
document.querySelectorAll('[data-category]').forEach(b=>b.onclick=()=>{category=b.dataset.category;renderBag();});
document.querySelectorAll('[data-character-tab]').forEach(b=>b.onclick=()=>switchCharacterTab(b.dataset.characterTab));
$('item-compare').onclick=()=>{compareItem=!compareItem;renderItem();};
$('item-action').onclick=()=>{const row=selectedItem?.row;if(!editableItem(row)||$('item-action').disabled)return;try{if(campaignStorage.getItem(campaignKey)!==equipmentSnapshot)throw Error('Сохранение изменилось. Закрой и снова открой инвентарь.');const next=equipmentChange(campaignState,row.kind==='gear'?'unequip':'equip',itemReference(row));const raw=JSON.stringify(next);campaignStorage.setItem(campaignKey,raw);equipmentSnapshot=raw;campaignState=next;closeItem(false);selectedItem=null;compareItem=false;updateHeroHeader();renderHero();$('hero-source').textContent=row.kind==='gear'?'Предмет снят':'Предмет надет';$('hero-close').focus();}catch(e){$('item-action-status').textContent=e.message;showEquipmentError(e.message);}};
$('hero-overlay').onclick=e=>{if(e.target===$('hero-overlay'))closeHero();};
window.addEventListener('storage',e=>{if(e.key===checkpointKey||e.key===null){updateHeroHeader();if(!$('hero-overlay').hidden){closeItem(false);heroData=demoCharacter(heroData);selectedItem=null;compareItem=false;renderHero();$('hero-close').focus();}}});
window.addEventListener('pageshow',()=>{updateHeroHeader();if(!$('hero-overlay').hidden){closeItem(false);heroData=demoCharacter(heroData);selectedItem=null;compareItem=false;renderHero();}});updateHeroHeader();
$('location-overlay').onclick=e=>{if(e.target===$('location-overlay'))closeLocation();};
let pageFinish=null;
function openPages(title,entries,afterClose=null,action=null,finish=null){
  if(!entries.length)return;
  const modalAction=document.querySelector('[data-region-action]');
  modalAction.hidden=!action;modalAction.id=action?.id||'modal-region-action';modalAction.dataset.regionAction='';
  modalAction.dataset.regionLast=action?.lastPage?'yes':'';modalAction.dataset.regionActive=action?'yes':'';modalAction.textContent=action?.label||'';modalAction.onclick=action?.click||null;
  returnFocus=document.activeElement;pages=entries.map(e=>({...e,title}));page=0;onClose=afterClose;pageFinish=finish;
  const panel=$('modal-panel'),field=pages.some(p=>!!p.speaker);
  panel.toggleAttribute('data-field-dialogue',field);
  panel.classList.toggle('classic-dialogue',!field);
  panel.classList.toggle('classic-dialogue-layout',!field);
  setDialogueScene($('modal-panel'),pages);
  $('overlay').hidden=false;setInert(true);
  drawPage();$('modal-next').focus();
}
function drawPage(){
  const p=pages[page],action=document.querySelector('[data-region-action]');
  action.hidden=action.dataset.regionActive!=='yes'||(action.dataset.regionLast==='yes'&&page!==pages.length-1);
  $('modal-grind').hidden=grindTarget===null||(campaignMode&&(!campaignState||!done.length));$('modal-grind').textContent=campaignMode?'В бой':'Имитировать победу';$('modal-reset').hidden=campaignMode||p.title!==helpTitle||page!==pages.length-1;$('modal-saves').hidden=!campaignMode||p.title!==helpTitle;$('modal-title').textContent=p.title;$('modal-speaker').textContent=dialogueSpeakerName(p.speaker,mapHeroPortraitClass());
  $('modal-speaker-row').hidden=!p.speaker;
  setDialoguePortrait($('modal-portrait'),p.speaker,mapHeroPortraitClass());$('modal-text').textContent=p.text;$('modal-scroll').scrollTop=0;
  if(p.speaker&&typeof $('modal-text').animate==='function'&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches){
   $('modal-text').getAnimations().forEach(animation=>animation.cancel());
   $('modal-text').animate([{opacity:0.25,transform:'translateY(3px)'},{opacity:1,transform:'translateY(0)'}],{duration:180,easing:'ease-out'});
  }
  $('modal-count').textContent=(page+1)+' / '+pages.length;$('modal-prev').disabled=page===0;$('modal-next').textContent=page===pages.length-1?(pageFinish?.label||'Готово'):'Далее →';
}
function closePages(){
  if($('overlay').hidden)return;
  $('overlay').hidden=true;setDialoguePortrait($('modal-portrait'));setInert(false);grindTarget=null;
  const callback=onClose;onClose=null;pageFinish=null;
  if(callback)callback();else if(returnFocus?.isConnected)returnFocus.focus();
}
$('modal-close').onclick=closePages;$('modal-grind').onclick=()=>{if(grindTarget===null)return;const id=grindTarget;closePages();if(campaignMode){const site=grindSites.find(s=>s.id===id);if(site)beginCampaignBattle(1,false,1,site);return;}activeGrind=replaceGrindSite(activeGrind,id);render();openPages('Тренировочная сессия',[{text:'Победа в демо. Точка переместилась в другое разрешённое место. Сюжетный прогресс, опыт и добыча основной игры не изменились.'}]);};$('modal-reset').onclick=()=>reset();
$('modal-prev').onclick=()=>{if(page>0){page--;drawPage();}};
$('modal-next').onclick=()=>{if(page+1<pages.length){page++;drawPage();}else{const finish=pageFinish;closePages();finish?.run();}};
document.addEventListener('keydown',e=>{if(e.key!=='Escape'||trialToken)return;if(!fullscreenLaunch.hidden){e.preventDefault();closeFullscreenLaunch();}else if(!$('campaign-save-overlay').hidden){e.preventDefault();closeCampaignSaves();}else if(!$('daily-quests-overlay').hidden){e.preventDefault();if(dailyRewardOpen())closeDailyReward();else if(dailyDetailId)closeDailyQuestDetail();else closeDailyQuests();}else if(!$('merchant-overlay').hidden){e.preventDefault();closeMerchant();}else if(!$('overlay').hidden){e.preventDefault();closePages();}else if(!$('hero-overlay').hidden){e.preventDefault();if(!$('item-popup').hidden)closeItem();else closeHero();}else if(!$('location-overlay').hidden){e.preventDefault();closeLocation();}else if(ridge.visible()){e.preventDefault();ridge.close();}else if(swamp.visible()){e.preventDefault();swamp.close();}});
// The map can visit any unlocked chapter without mutating the campaign save.
const regionSwitcher=document.createElement('button');
regionSwitcher.type='button';regionSwitcher.id='region-switcher';regionSwitcher.hidden=true;
regionSwitcher.textContent='Области';regionSwitcher.setAttribute('aria-haspopup','dialog');
Object.assign(regionSwitcher.style,{pointerEvents:'auto',font:'12px system-ui',minHeight:'32px',padding:'4px 10px',background:'#1a1813',borderColor:'#92774b'});
document.querySelector('.map-caption').insertBefore(regionSwitcher,$('progress'));
const swampRegionAccess=()=>globalThis.NoctarisSwamp.access({
 level:campaignState?.player?.level,greenwoodCleared:done.includes(7)
});
const activeRegion=()=>ridge.visible()?'ridge':swamp.visible()?'swamp':'greenwood';
function travelToRegion(target){
 const from=activeRegion();
 if(!campaignMode||trialToken||from===target)return;
 if(target==='swamp'&&!swampRegionAccess().ok)return;
 if(target==='ridge'){
  if(!ridgeEnabled||!ridgeAccess(campaignState).ok)return;
  if(swamp.visible())swamp.close();
  if(!ridge.open()&&from==='swamp')swamp.open({focus:false});
 }else{
  if(ridge.visible())ridge.close(); // returns to the Swamp map as before
  if(target==='greenwood'&&swamp.visible())swamp.close();
  if(target==='swamp'&&!swamp.visible())swamp.open();
 }
 if($('overlay').hidden&&$('location-overlay').hidden)regionSwitcher.focus({preventScroll:true});
}
regionSwitcher.onclick=()=>{
 if(trialToken)return;
 const dialog=document.createElement('dialog');
 dialog.className='detail';dialog.setAttribute('aria-labelledby','region-switch-title');
 dialog.innerHTML='<div class="dialog-top"><h2 id="region-switch-title">Области</h2><button type="button" aria-label="Закрыть" autofocus>×</button></div><div class="info-body"></div>';
 dialog.querySelector('.dialog-top button').onclick=()=>dialog.close();
 // Let the browser cancel this dialog, not the chapter below it.
 dialog.addEventListener('keydown',event=>{if(event.key==='Escape')event.stopPropagation();});
 dialog.addEventListener('close',()=>dialog.remove(),{once:true});
 const current=activeRegion();
 const choices=[
  ['greenwood','Зеленолесье',{ok:true}],
  ['swamp','Туманные топи',swampRegionAccess()],
  ['ridge','Грозовой Кряж',ridgeAccess(campaignState)]
 ];
 for(const [id,title,access] of choices){
  const button=document.createElement('button');
  button.type='button';button.dataset.regionDestination=id;
  button.textContent=title+(id===current?' · вы здесь':access.ok?'':' · закрыто');
  button.disabled=id===current||!access.ok;
  if(id===current)button.setAttribute('aria-current','location');
  if(!access.ok)button.title=access.reason||'Сначала пройди предыдущую область.';
  button.style.minHeight='44px';
  button.onclick=()=>{dialog.close();travelToRegion(id);};
  dialog.querySelector('.info-body').append(button);
 }
 document.body.append(dialog);dialog.showModal();
};
function render(){
  regionSwitcher.hidden=!campaignMode||!swampRegionAccess().ok;
  const gate=$('ridge-gate');
  gate.hidden=!ridgeEnabled||!swamp.visible()||!ridgeAccess(campaignState).ok;
  if(ridge.visible()){ridge.draw();updateMapQuestMarks();return;}
  if(swamp.visible()){swamp.draw();updateMapQuestMarks();return;}
  updateMapQuestMarks();
  $('progress').textContent=(campaignMode?(persistCampaign?'':'Тест · '):'Демо · ')+'Глава I · '+done.length+'/7';
  const guide=garrettGuideActive();
  const liberatedVillage=campaignMode?podgoryeAfterLiberation(done):null;
  $('roads').replaceChildren();
  if(guide){
    const from=GARRETT_CAMP_POSITION,to=storyPositions[0],route='M'+from.join(' ')+' Q22 74 '+to.join(' ');
    for(const style of ['outline','line']){
      const path=document.createElementNS('http://www.w3.org/2000/svg','path');
      path.setAttribute('d',route);path.setAttribute('class','garrett-quest-route '+style);path.setAttribute('aria-hidden','true');
      $('roads').append(path);
    }
  }
  for(const [a,b] of links){
    const path=routePaths[a+'-'+b];if(!path)throw Error('Missing route '+a+'-'+b);
    const accessible=storyUnlocked(b);
    const scouted=campaignMode&&a===4&&b===5&&done.includes(4)&&campaignState?.groveTrail===true;
    for(const [color,width] of [['#171911',3.5],[scouted?'#b8d18a':accessible?'#f1cb78':'#a19a79',1.8]]){
      const line=document.createElementNS('http://www.w3.org/2000/svg','path');
      for(const [k,v] of Object.entries({d:path,fill:'none',stroke:color,'stroke-width':width,'stroke-dasharray':'5 5','stroke-linecap':'round','vector-effect':'non-scaling-stroke',opacity:accessible?1:.75}))line.setAttribute(k,v);
      if(scouted&&width===1.8)line.setAttribute('data-grove-route','');
      $('roads').append(line);
    }
  }
  $('map').querySelectorAll('button').forEach(b=>b.remove());
  for(const n of nodes){const b=document.createElement('button'),cleared=done.includes(n.id),open=storyUnlocked(n.id);b.className='node '+(cleared?'done':open?'open':'locked')+(n.id===7?' boss':'');b.style.left=position[n.id-1][0]+'%';b.style.top=position[n.id-1][1]+'%';b.dataset.node=String(n.id);b.setAttribute('aria-pressed',selected===n.id);const earned=earnedStars(n.id);b.setAttribute('aria-label',n.name+', '+(cleared?'пройдено':open?'доступно':'закрыто')+(campaignMode&&earned?', звёзд '+earned+' из '+CAMPAIGN_MAX_STARS:''));b.innerHTML='<span class="disc">'+mapMark(cleared?'check':open?'open':'lock')+'</span>'+(campaignMode&&earned?'<span class="campaign-pin-stars" aria-hidden="true">'+starsText(earned)+'</span>':'');b.title=n.name;
  if(guide&&n.id===1){
    b.dataset.garrettObjective='true';b.setAttribute('aria-label',n.name+' · Пропавший обоз. Верни оружие и доспехи.');
    const flag=document.createElement('span');flag.className='garrett-objective-label';flag.textContent='Пропавший обоз';flag.setAttribute('aria-hidden','true');b.append(flag);
  }
  if(campaignMode&&n.id===3&&cleared&&campaignState?.ruinsSupplies===true){
    b.dataset.worldConsequence='ruins-provisions-recovered';
    b.title='Провиант возвращён';
    b.setAttribute('aria-label',b.getAttribute('aria-label')+' · '+b.title);
    const flag=document.createElement('span');flag.className='garrett-objective-label';flag.textContent=b.title;
    flag.setAttribute('aria-hidden','true');b.append(flag);
  }
  if(campaignMode&&n.id===4&&cleared&&campaignState?.groveTrail===true){
    b.dataset.worldConsequence='grove-trail-marked';
    b.title='Обход отмечен';
    b.setAttribute('aria-label',b.getAttribute('aria-label')+' · '+b.title);
    const flag=document.createElement('span');flag.className='garrett-objective-label';flag.textContent=b.title;
    flag.setAttribute('aria-hidden','true');b.append(flag);
  }
  if(n.id===5&&liberatedVillage){
    b.dataset.worldConsequence='podgorye-liberated';
    b.title=liberatedVillage.label;
    b.setAttribute('aria-label',b.getAttribute('aria-label')+' · '+liberatedVillage.label);
    const flag=document.createElement('span');flag.className='garrett-objective-label';flag.textContent=liberatedVillage.label;
    flag.setAttribute('aria-hidden','true');b.append(flag);
  }
  setMissionNumber(b,n.id);
  b.onclick=()=>{selected=n.id;render();$('map').querySelector('[data-node="'+n.id+'"]')?.focus();openLocation();};$('map').append(b);}
  function mapExtra(key,name,xy,symbol,locked=false){
    const b=document.createElement('button');b.type='button';b.className='node '+key+(locked?' special-locked':'');b.dataset.extra=key;if(key==='dungeon')b.id='casemates-entry';b.style.left=xy[0]+'%';b.style.top=xy[1]+'%';b.title=name;b.setAttribute('aria-label',name+(locked?' — закрыто':''));b.innerHTML='<span class="disc">'+symbol+(locked?mapMark('lock'):'')+'</span>';$('map').append(b);
  }
  mapExtra('dungeon','Казематы Веридана',specialPositions.dungeon,mapArt('dungeon'),!dungeonUnlocked(done,level));
  if(campaignState?.prologue===true){
    const base=document.createElement('button');base.type='button';base.className='node open greenwood-base';
    base.style.left=GARRETT_CAMP_POSITION[0]+'%';base.style.top=GARRETT_CAMP_POSITION[1]+'%';base.dataset.greenwoodBase='';
    base.innerHTML='<span class="disc">'+mapArt('camp')+'</span><span class="greenwood-base-label">Лагерь Гаррета</span>';
    base.title='Лагерь Гаррета';base.onclick=openPrologueBase;$('map').append(base);
  }
  if(!campaignMode)mapExtra('worldboss','Грантор — Пробуждённый колосс',specialPositions.worldboss,mapArt('golem'));
  for(const site of grindSites.filter(s=>activeGrind.includes(s.id))){
    const b=document.createElement('button');b.type='button';b.className='node grind';b.dataset.grind=site.id;b.style.left=site.x+'%';b.style.top=site.y+'%';b.title=site.name;b.setAttribute('aria-label','Гринд: '+site.name);b.innerHTML='<span class="disc">'+grindIcon+'</span>';b.onclick=()=>{grindTarget=site.id;openPages(site.name,[{speaker:'Необязательное сражение',text:campaignMode?(done.length?'Две волны и случайное событие между ними. Опыт начисляется в конце забега; без сюжетного прогресса.':'Сначала победи в первой сюжетной локации. Потом сможешь отправлять героя на вылазки за опытом и добычей.'):'В демо бой имитируется. В кампании это две волны и случайное событие.'}]);};$('map').append(b);
  }
  const n=nodes[selected-1],open=storyUnlocked(n.id),cleared=done.includes(n.id);
  const locked=n.requires.filter(id=>!done.includes(id)).map(id=>nodes[id-1].name).join(' и ');
  const pre=[1,5,6,7].includes(n.id),earned=earnedStars(n.id),canReplay=campaignCanReplay(n.id);
  const maxDifficulty=nextCampaignDifficulty(earned);
  const starProgress=campaignMode?'<div class="campaign-stars" aria-label="Получено звёзд: '+earned+' из '+CAMPAIGN_MAX_STARS+'">'+starsText(earned)+'</div>':'';
  const difficultyPicker=canReplay?'<label class="campaign-difficulty" for="campaign-difficulty">Сложность <select id="campaign-difficulty">'+Array.from({length:maxDifficulty},(_,i)=>'<option value="'+(i+1)+'"'+(i+1===maxDifficulty?' selected':'')+'>'+(i+1)+' ★'+(i+1>earned?' · новая':'')+'</option>').join('')+'</select></label>':'';
  $('open-location').textContent=guide&&n.id===1?'К заданию':'Открыть';
  $('selected-name').textContent=n.name;$('selected-meta').textContent=guide&&n.id===1?'Вернуть оружие и доспехи':'Ур. '+n.level+' · '+(cleared?'Пройдено'+(campaignMode?' · '+earned+'/'+CAMPAIGN_MAX_STARS+' ★':''):open?'Доступно':'Закрыто');document.querySelector('[data-extra="next"]').classList.toggle('ready',finished(done));
  $('detail').innerHTML='<div class="dialog-top"><span>Локация · '+n.id+'/7</span><button id="location-close">Закрыть ×</button></div><div class="info-head"><div class="eyebrow">'+(cleared?'Пройдено':open?'Сюжетное задание':'Закрыто')+'</div><h2>'+esc(n.name)+'</h2><h3>'+esc(n.quest)+'</h3></div><div class="info-body"><div class="facts">Ур. '+esc(n.level)+' · Волны: '+n.waves+'</div>'+starProgress+difficultyPicker+(!open?'<p>Сначала пройди: '+esc(locked)+'.</p>':'<p class="muted">'+(cleared?(campaignMode?(campaignCanReplay(n.id)?'Задание выполнено. На старших сложностях враги сильнее. За повтор можно получить опыт, золото и добычу.':'Задание выполнено. Повторное прохождение пока не подключено.'):'Задание выполнено. Доступно повторное прохождение.'):campaignMode&&!campaignCanFight(n.id)?'Локация открыта. Реальные бои готовятся.':'Доступна сюжетная сессия.')+'</p>')+'</div><div class="actions"><button id="enemies">Противники</button>'+(open?'<button id="talk">'+(pre?'Диалог':'Задание')+'</button>'+(campaignMode?(campaignCanFight(n.id)&&!cleared?'<button id="win" class="primary">В бой</button>':campaignCanReplay(n.id)?'<button id="replay" class="primary">Пройти повторно</button>':'<button class="primary" disabled>'+(cleared?'Пройдено':'Бои готовятся')+'</button>'):'<button id="win" class="primary">Имитировать победу</button>')+'':'')+'</div>';
  const trial=manualTrialURL({enabled:artParams.get('manualCombat')==='1',inspection:inspectionMode,campaign:campaignMode,region:activeRegion(),node:n.id});
  if(trial){
    const button=document.createElement('button');button.type='button';
    button.id='greenwood-manual-pilot';button.textContent='Попробовать ручной бой';
    button.title='Отдельный тест без опыта, добычи и изменений сохранения. Откроется в новой вкладке.';
    button.onclick=()=>window.open(trial,'_blank','noopener,noreferrer');
    $('detail').querySelector('.actions').append(button);
    const notice=document.createElement('p');notice.className='muted';
    notice.textContent='Ручной бой открывается отдельно и не меняет прогресс кампании.';
    $('detail').querySelector('.info-body').append(notice);
  }
  $('location-close').onclick=()=>closeLocation();
  if(campaignMode&&n.id===3&&(open&&!cleared||cleared&&campaignState?.ruinsSupplies===true)){
    const status=document.createElement('p');status.dataset.ruinsProvisions='';
    status.textContent=cleared?'Провиант со склада Изгоев возвращён жителям.':'После последнего боя забери провиант со склада.';
    $('detail').querySelector('.info-body').append(status);
  }
  if(campaignMode&&n.id===4&&(open&&!cleared||cleared&&campaignState?.groveTrail===true)){
    const status=document.createElement('p');status.dataset.groveTrail='';
    status.textContent=cleared?'Охотничья тропа отмечена на карте. По ней дозор обойдёт посты у Подгорья.':'После последнего боя отыщи метку у старых корней и обозначь обход.';
    $('detail').querySelector('.info-body').append(status);
  }
  if(campaignMode&&!inspectionMode&&open&&!cleared&&n.id===7){
    const named=reynarRewardName(campaignState?.player?.class);
    if(named){
      const hint=document.createElement('p');hint.dataset.reynarReward='';
      hint.textContent='Добыча за первую победу: '+named+'.';
      $('detail').querySelector('.info-body').append(hint);
    }
  }
  const villageVisit=n.id===5?liberatedVillage:null;
  if(villageVisit){
    const consequence=document.createElement('p');consequence.dataset.locationConsequence='podgorye-liberated';
    consequence.textContent=villageVisit.visible;$('detail').querySelector('.info-body').prepend(consequence);
  }
  $('enemies').onclick=()=>mapDialog('Противники · '+n.name,[{text:n.enemies+(campaignMode&&n.id===1?' · Старший налётчик парирует в стойке. Прибереги сильный удар до надписи «УЯЗВИМ».':'')+(campaignMode&&n.id===7?' · Фиолетовую шкалу «Разлом печати» элитного отступника можно прервать. Когда Рейнар начинает «Разрушение души», приготовься к сильному дальнему удару.':campaignMode&&n.id===6?' · Элитный маг применяет «Разлом печати»: сломай стойкость или используй «Удар щитом» во время каста.':campaignMode&&[4,5].includes(n.id)?' · Элитный мечник Изгоев парирует удары в стойке. Прибереги способность до надписи «УЯЗВИМ».':'')}]);
  if(villageVisit){
    $('talk').textContent='Поговорить с Мартой';
    $('talk').onclick=()=>mapDialog(villageVisit.label,[{speaker:'Марта',text:villageVisit.dialogue}]);
  }else if($('talk'))$('talk').onclick=()=>mapDialog(n.quest,campaignMode&&n.id>=6&&!cleared?[{text:(n.id===7?'Рейнар':'Варрен')+' встретит героя перед финальной волной.'}]:campaignMode&&n.id===7&&cleared?greenwoodFinalPages():pre?(n.id===7?n.dialogue.slice(0,3):n.id===5&&!cleared?n.dialogue.slice(0,1):n.dialogue):cleared?n.dialogue:[{text:'Пройди локацию, чтобы узнать новые сведения. Диалог откроется после победы.'}]);
  if($('replay'))$('replay').onclick=()=>beginCampaignBattle(n.id,true,Number($('campaign-difficulty').value));
  if($('win'))$('win').onclick=()=>{if(campaignMode){if(needsPrologue()){beginPrologue();return;}if(n.id===5&&!cleared){closeLocation(false);openPages(n.quest,n.dialogue.slice(0,1),null,{label:'Отбить Подгорье',lastPage:true,click:()=>{closePages();beginCampaignBattle(5);}});return;}if(n.id===1&&garrettNeedsBriefing()){openGarrettBriefing();return;}if(n.id===1&&!briefed&&!garrettGuideActive()){briefed=true;mapDialog(n.quest,n.dialogue);return;}beginCampaignBattle(n.id);return;}closeLocation(false);const was=done.includes(n.id);done=complete(n.id,done);if(!was)level=Math.min(10,1+done.length);render();if(!was){const after=n.id===7?n.dialogue.slice(3):pre?[]:n.dialogue;openPages(n.quest,[...after,{speaker:'Итог',text:n.after}],()=>{selected=(nodes.find(x=>unlocked(x.id,done)&&!done.includes(x.id))||nodes[6]).id;render();$('map').querySelector('[data-node="'+selected+'"]')?.focus();});}};
}
function reset(){if(campaignMode)return;closePages();closeLocation(false);done=[];level=1;selected=1;activeGrind=rollGrindSites();render();$('open-location').focus();}
let merchantTab='buy',merchantSnapshot=null,merchantRegion='greenwood',merchantFocus=null;
function closeMerchant(){ hideItemTooltip();$('merchant-overlay').hidden=true;setInert(false);(merchantFocus?.isConnected?merchantFocus:document.querySelector('[data-extra="merchant"]'))?.focus();merchantFocus=null;}
function merchantSave(next){
 if(campaignStorage.getItem(campaignKey)!==merchantSnapshot)throw Error('Сохранение изменилось. Закрой и снова открой магазин.');
 const raw=JSON.stringify(next);campaignStorage.setItem(campaignKey,raw);merchantSnapshot=raw;campaignState=next;updateHeroHeader();
}
function openMerchant(region='greenwood'){
 if(trialToken)return;
 merchantFocus=document.activeElement;merchantRegion=region;
 const inSwamp=region==='swamp';
 const title=region==='ridge'?'Кузня Угольного Очага':inSwamp?(SWAMP_NPCS.find(x=>x.role==='merchant')?.name||'Лавка топей'):'Эдмунд';
 $('merchant-title').textContent=title+' · Торговец';
 if(!campaignState){openPages('Эдмунд',[{speaker:'Эдмунд',text:'Сначала заверши Лесную опушку, чтобы получить сохранённого героя. Тогда откроются реальные покупки и продажи.'}]);return;}
 try{
  merchantSnapshot=campaignStorage.getItem(campaignKey);const current=loadCampaign();if(!current)throw Error('Сохранение не найдено');
  const initialized=region==='ridge'?ensureRidgeMerchant(current):inSwamp?ensureSwampMerchant(current):ensureMerchant(current);
  if(initialized!==current)merchantSave(initialized);else campaignState=current;
  done=[...campaignState.completed];level=campaignState.player.level;render();updateHeroHeader();
  merchantTab='buy';$('merchant-status').textContent='';$('merchant-overlay').hidden=false;setInert(true);drawMerchant();$('merchant-close').focus();
 }catch(e){openPages(title,[{text:'Магазин недоступен: '+e.message}]);}
}
function drawMerchant(){
 hideItemTooltip();const s=campaignState; $('merchant-gold').textContent='◉ '+s.player.gold+' золота';
 const inSwamp=merchantRegion==='swamp';
 $('merchant-refresh').textContent=merchantRegion==='ridge'?'Грозовой Кряж':inSwamp?'Лавка Туманных топей':'Обновление: '+Math.max(0,5-(s.completed.length-s.merchant.since))+' успешных сессий';
 for(const button of $('merchant-tabs').querySelectorAll('button'))button.setAttribute('aria-pressed',String(button.dataset.trade===merchantTab));
 const rows=merchantRegion==='ridge'?(merchantTab==='buy'?ridgeMerchantOffers(s):merchantTab==='sell'?ridgeMerchantSales(s):ridgeMerchantBuyback(s)):inSwamp?(merchantTab==='buy'?swampMerchantOffers(s):merchantTab==='sell'?swampMerchantSales(s):swampMerchantBuyback(s)):(merchantTab==='buy'?merchantOffers(s):merchantTab==='sell'?merchantSales(s):s.merchant.buyback);
 const list=$('merchant-list');list.replaceChildren();
 $('merchant-bulk').hidden=merchantTab!=='sell';$('merchant-bulk').textContent='Продать весь мусор';$('merchant-bulk').disabled=!rows.some(r=>r.kind==='junk');
 for(const row of rows){
  const line=document.createElement('article'),description=document.createElement('div'),name=document.createElement('strong'),details=document.createElement('small'),btn=document.createElement('button');
  line.className='merchant-row';name.textContent=row.item?.name||row.name;
  if(row.kind==='junk'){name.style.color='#888888';details.textContent='Количество: '+row.item.count;}else if(row.item){name.className='trade-rarity-'+row.item.rarity;const stats=itemStats.filter(([k])=>Number(row.item[k])>0).map(([k,label,unit])=>label+' +'+row.item[k]+unit);details.textContent=[rarityLabels[row.item.rarity],row.item.level?'Ур. '+row.item.level:'Уровень не указан',...stats].join(' · ');}
  else details.textContent=row.qty?'В сумке: '+row.qty:row.permanent?'Постоянный товар':'Обратный выкуп';
  description.append(name,details);const art=document.createElement('span');art.style.cssText='float:left;width:42px;height:42px;margin-right:8px';if(addItemIcon(art,row.item||{key:row.key,rarity:'common'},{fallback:''}))description.prepend(art);if(row.item){description.tabIndex=0;description.setAttribute('role','button');description.setAttribute('aria-label','Свойства: '+row.item.name);description.style.cursor='pointer';bindItemTooltip(description,row.item,{player:s.player,tap:true,price:merchantTab==='sell'?row.price:undefined});description.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();description.click();}});}btn.type='button';btn.textContent=(merchantTab==='sell'?'Продать +':merchantTab==='back'?'Выкупить ':'Купить ')+row.price+' ◉';btn.dataset.tradeId=row.id;btn.disabled=merchantTab!=='sell'&&s.player.gold<row.price;
  btn.onclick=()=>{if(row.confirm&&!confirm('Продать редкий или более ценный предмет: '+row.item.name+'?'))return;doMerchant(merchantTab,row.id,!!row.confirm);};line.append(description,btn);list.append(line);
 }
 if(!rows.length){const e=document.createElement('p');e.textContent='Нет доступных товаров.';list.append(e);}
}
function doMerchant(action,id,confirmed=false){
 try{const next=(merchantRegion==='ridge'?ridgeMerchantTrade:merchantRegion==='swamp'?swampMerchantTrade:merchantTrade)(campaignState,action,id,confirmed);merchantSave(next);$('merchant-status').textContent='Сделка завершена.';drawMerchant();}
 catch(e){$('merchant-status').textContent=e.message;}
}
$('merchant-close').onclick=closeMerchant;
$('merchant-overlay').onclick=e=>{if(e.target===$('merchant-overlay'))closeMerchant();};
$('merchant-tabs').onclick=e=>{const button=e.target.closest('button[data-trade]');if(button){merchantTab=button.dataset.trade;drawMerchant();}};
$('merchant-bulk').onclick=()=>{if(confirm('Продать весь мусор из сумки?'))doMerchant('bulkJunk');};

function updateMapQuestMarks(){
 const rail=$('map-left-actions');
 const giver=rail.querySelector('[data-extra="garrett"]');
 const journal=rail.querySelector('[data-extra="quests"]');
 const here=swamp.visible(),ridgeHere=ridge.visible();
 if(ridgeHere){
  const marks=ridge.questMarks();
  setMapQuestMarks(giver,{regular:marks.regular},'Местные задания Кряжа');
  setMapQuestMarks(journal,{daily:marks.daily},main.dataset.raven==='true'?'Поручения Чернохвоя':'Доска поручений Кряжа');
 }else if(here){
  setMapQuestMarks(giver,{daily:questMarkState(swampTasks(campaignState))},'Ежедневные поручения Топей');
  setMapQuestMarks(journal,{regular:swamp.regularQuestMark()},'Журнал заданий Топей');
 }else{
  const opening=campaignMode&&garrettNeedsBriefing();
  setMapQuestMarks(giver,{regular:opening?'available':null,daily:campaignMode&&!garrettNeedsBriefing()?questMarkState(dailyTasks(campaignState)):null},'Гаррет');
  setMapQuestMarks(journal,{},'Журнал заданий');
 }
}
let dailyFocus=null,dailyMarkerFocus=null,dailyViewDay=null,dailyMode='journal',dailyRegion='greenwood',dailyGiverId=null,dailyDetailId=null,dailyListScroll=0;
const dailySwamp=()=>dailyRegion==='swamp';
const dailyReadBoard=(state,now)=>dailySwamp()?swampBoard(state,now):dailyBoard(state,now);
const dailyReadTasks=(state,now)=>dailySwamp()?swampTasks(state,now):dailyTasks(state,now);
const dailyName=(q)=>dailySwamp()?SWAMP_NPCS.find(n=>n.id===(q?.npc||dailyGiverId))?.name||'Дозор топей':'Гаррет';
const dailyVisit=()=>openDailyQuests('garrett',dailyRegion);
function sharedStoryRows(host){
 if(!dailySwamp()||(dailyMode!=='journal'&&!dailyGiverId))return;
 const giver=dailyGiverId;
 const entries=swamp.storyEntries().filter(q=>!giver||q.giver===giver&&q.status!=='locked');

 const groups=[['Сюжет главы II',entries.filter(q=>q.story)],['Дополнительные задания',entries.filter(q=>!q.story)]];
 const labels={available:'Доступно',accepted:'В процессе',ready:'Можно сдать',claimed:'Выполнено',locked:'Откроется позже'};
 for(const [title,rows] of groups){
  if(!rows.length)continue;
  const h=document.createElement('h3');h.className='daily-quest-group-heading';h.textContent=title;host.append(h);
  for(const q of rows){
   const row=document.createElement('button'),info=document.createElement('span'),name=document.createElement('strong'),goal=document.createElement('span'),status=document.createElement('span');
   row.type='button';row.className='daily-quest-row swamp-journal-entry';row.dataset.storyQuest=q.id;
   row.dataset.ready=String(q.status==='ready');row.dataset.questState=q.status;
   name.textContent=q.name;goal.className='daily-quest-goal';goal.textContent=[q.objective?.text,(!giver&&q.giver)?dailyName({npc:q.giver}):null].filter(Boolean).join(' · ');
   status.className='daily-quest-row-status';status.textContent=labels[q.status];
   info.append(name,goal);row.append(info,status);row.onclick=()=>{closeDailyQuests(false);if(giver)swamp.openStory(q.id,()=>openDailyQuests('garrett','swamp',giver));else swamp.openStory(q.id);};host.append(row);
  }
 }
 const h=document.createElement('h3');h.className='daily-quest-group-heading';h.textContent=dailyMode==='journal'?'Принятые ежедневные поручения':'Ежедневные поручения';host.append(h);
}
function drawDailyQuests(){
 const host=$('daily-quests-list'),source=campaignMode?campaignState:null,now=new Date(),board=dailyReadBoard(source,now);
 const giver=dailyMode==='garrett';
 dailyViewDay=board?.day??null;
 $('daily-quest-slots').textContent='';
 $('daily-quests-panel').dataset.mode=dailyMode;
 const name=dailyName(),portrait=$('daily-garrett-portrait');
 $('daily-quests-title').textContent=giver?(dailyGiverId?name+' · задания':name+' · поручения'):'Журнал заданий';
 if(dailySwamp()){
  portrait.removeAttribute('data-map-portrait');
  setDialoguePortrait(portrait,giver?SWAMP_NPCS.find(n=>n.id===(dailyGiverId||'ostap'))?.portrait:null,mapHeroPortraitClass());
  portrait.hidden=!giver||!portrait.firstChild;
 }else{
  portrait.replaceChildren();portrait.dataset.mapPortrait='garrett';portrait.hidden=!giver;
 }
 const visit=$('daily-visit-garrett');
 visit.textContent=dailySwamp()?'Открыть поручения Дозора':'Поговорить с Гарретом';
 visit.hidden=giver||!board;
 host.replaceChildren();
 const reset=dailyResetAt(now);
 const time=new Intl.DateTimeFormat('ru',{hour:'2-digit',minute:'2-digit'}).format(reset);
 $('daily-quests-timer').textContent=board?'Новые поручения '+(reset.getDate()===now.getDate()?'сегодня':'завтра')+' в '+time+' по местному времени.':'';
 if(!board){
  host.textContent=!campaignMode?'Ежедневные поручения доступны в сюжетной кампании.':dailySwamp()?'Поручения Туманных топей откроются после победы над Рейнаром.':giver?'Я Гаррет, дозорный королевской стражи. Возвращайся после первой победы в Лесной опушке: тогда у меня будет работа для тебя.':'Поручения Гаррета откроются после первой победы в Лесной опушке.';
  return;
 }
 const all=dailyReadTasks(source,now),active=all.filter(q=>q.accepted&&!q.claimed);
 const todayTaken=board.offers.filter(id=>board.accepted.includes(id)).length;
 $('daily-quest-slots').textContent=(giver?'Взято сегодня: '+todayTaken+'/6 · ':'')+'В журнале: '+active.length+'/3';
 const tasks=(giver?[...active,...all.filter(q=>q.available)]:active).filter(q=>!dailyGiverId||q.npc===dailyGiverId);
 sharedStoryRows(host);
 if(!tasks.length){
  const empty=document.createElement('p');empty.textContent=giver?'На сегодня новых поручений нет.':'Нет принятых поручений. '+(dailySwamp()?'Новые поручения открываются через иконку «Поручения» слева.':'Гаррет выдаёт новые поручения слева от карты.');
  if(dailySwamp())host.append(empty);else host.textContent=empty.textContent;return;
 }
 for(const q of tasks){
  const row=document.createElement(giver?'button':'article'),info=document.createElement(giver?'span':'div'),title=document.createElement('strong');
  const goal=document.createElement(giver?'span':'div'),place=document.createElement('small'),pay=document.createElement('small');
  row.className='daily-quest-row';row.dataset.quest=q.id;row.dataset.ready=String(q.ready);
  goal.className='daily-quest-goal';goal.textContent=q.target+' · '+q.count+' / '+q.need;
  if(giver){
   const mark=document.createElement('span'),status=document.createElement('span');
   row.type='button';row.dataset.openDaily=q.id;row.setAttribute('aria-haspopup','dialog');
   title.className='daily-quest-name';mark.className='daily-quest-mark';mark.setAttribute('aria-hidden','true');
   mark.textContent=q.ready?'?':q.accepted?'·':'!';
   status.className='daily-quest-row-status';status.textContent=q.ready?'Можно сдать':q.accepted?'В процессе':'Доступно';
   title.append(mark,document.createTextNode(q.title));info.append(title,goal);row.append(info,status);
  }else{
   title.textContent=q.title;place.textContent=q.place;
   pay.textContent=q.gold+' золота · '+q.xp+' XP · случайная вещь'+(q.type==='collect'?' · трофеи сдаём':'');
   info.append(title,goal,place,pay);row.append(info);
   const status=document.createElement('span');status.textContent=q.ready?(dailySwamp()?'Сдать: '+dailyName(q):'Сдать Гаррету'):'В процессе';row.append(status);
  }
  host.append(row);
 }
}
function openDailyQuestDetail(id){
 if(dailyMode!=='garrett'||trialToken)return;
 const q=dailyReadTasks(campaignState).find(item=>item.id===id);if(!q||dailyGiverId&&q.npc!==dailyGiverId||q.claimed||!q.accepted&&!q.available)return;
 const name=dailyName(q);$('daily-quest-detail').querySelector('.daily-detail-giver').textContent=name;
 const speaker=dailySwamp()?SWAMP_NPCS.find(n=>n.id===q.npc)?.portrait:'Гаррет';
 setDialoguePortrait($('daily-detail-portrait'),speaker,mapHeroPortraitClass());
 dailyDetailId=id;dailyListScroll=$('daily-quests-list').scrollTop;
 $('daily-detail-title').textContent=q.title;
 $('daily-detail-story').textContent=q.description;
 const thanks=$('daily-detail-thanks');
 thanks.hidden=!q.ready||!q.thanks;
 thanks.textContent=thanks.hidden?'':name+': «'+q.thanks+'»';
 $('daily-detail-goal').textContent=q.target+' · '+q.count+' / '+q.need+(q.type==='collect'?(dailySwamp()?' · сдать: '+name:' · принести Гаррету'):'');
 $('daily-detail-place').textContent=q.place;
 $('daily-detail-gold').textContent=q.gold+' золота';
 $('daily-detail-xp').textContent='Опыт: '+q.xp;
 const action=$('daily-detail-accept');
 action.hidden=q.accepted&&!q.ready;action.dataset.action=q.ready?'turn-in':'accept';action.textContent=q.ready?'Сдать':'Принять';
 $('daily-detail-cancel').textContent=q.accepted&&!q.ready?'Назад':'Отмена';
 $('daily-detail-status').textContent='';
 $('daily-quests-panel').hidden=true;$('daily-quest-detail').hidden=false;
 $('daily-quest-detail').querySelector('.daily-detail-scroll').scrollTop=0;
 $('daily-detail-title').focus();
}
function closeDailyQuestDetail(refocus=true){
 const id=dailyDetailId;
 dailyDetailId=null;
 $('daily-quest-detail').hidden=true;$('daily-quests-panel').hidden=false;
 if(id)$('daily-quests-list').scrollTop=dailyListScroll;
 if(refocus)([...$('daily-quests-list').querySelectorAll('[data-open-daily]')].find(el=>el.dataset.openDaily===id)||$('daily-quests-close')).focus();
}
function openDailyQuests(mode='journal',region=swamp.visible()?'swamp':'greenwood',giverId=null){
 if(trialToken)return;
 if(dailyRewardOpen())closeDailyReward(false);
 if($('daily-quests-overlay').hidden){dailyFocus=document.activeElement;dailyMarkerFocus=dailyFocus?.dataset?.swampMarker||null;}
 dailyRegion=region;dailyMode=mode==='journal'?'journal':'garrett';
 dailyGiverId=dailyRegion==='swamp'&&dailyMode==='garrett'&&SWAMP_NPCS.some(n=>n.id===giverId&&n.role==='quest')?giverId:null;
 closeDailyQuestDetail(false);
 if(campaignMode){const current=loadCampaign();if(current)campaignState=current;}
 $('daily-quests-status').textContent='';drawDailyQuests();updateMapQuestMarks();
 $('daily-quests-overlay').hidden=false;setInert(true);$('daily-quests-close').focus();
}
function closeDailyQuests(refocus=true){
 if(dailyRewardOpen())closeDailyReward(false);
 closeDailyQuestDetail(false);
 $('daily-quests-overlay').hidden=true;setInert(false);
 if(refocus!==false)(dailyFocus?.isConnected?dailyFocus:dailyMarkerFocus?document.querySelector('#map [data-swamp-marker='+CSS.escape(dailyMarkerFocus)+']'):null)?.focus();
}
if(campaignMode){
 const refreshDaily=()=>{
  updateMapQuestMarks();
  if(!$('daily-quests-overlay').hidden&&dailyReadBoard(campaignState)?.day!==dailyViewDay){
   $('daily-quests-status').textContent='Поручения обновились.';drawDailyQuests();if(dailyDetailId)closeDailyQuestDetail();
  }
 };
 setInterval(refreshDaily,30000);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshDaily();});
}
$('daily-visit-garrett').onclick=dailyVisit;
$('daily-quests-close').onclick=closeDailyQuests;
$('daily-quests-overlay').onclick=e=>{if(e.target===$('daily-quests-overlay')){if(dailyRewardOpen())closeDailyReward();else if(dailyDetailId)closeDailyQuestDetail();else closeDailyQuests();}};
$('daily-quest-detail').addEventListener('keydown',e=>{
 if(e.key!=='Tab')return;
 const [first, ...rest]=$('daily-quest-detail').querySelectorAll('button:not([hidden]):not(:disabled)');
 const last=rest.at(-1)||first;
 if(e.shiftKey&&(document.activeElement===first||document.activeElement===$('daily-detail-title'))){e.preventDefault();last.focus();}
 else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
});
function dailyRewardOpen(){return !$('daily-quest-reward').hidden;}
function closeDailyReward(refocus=true){
 dailyRewardFx.finish();hideItemTooltip();
 $('daily-quest-reward').hidden=true;$('daily-quests-panel').hidden=false;
 if(refocus){drawDailyQuests();$('daily-quests-close').focus();}
}
function openDailyReward({state,reward,task,progress},before){
 closeDailyQuestDetail(false);
 $('daily-quests-panel').hidden=true;$('daily-quest-reward').hidden=false;
 $('daily-reward-quest-name').textContent=task.title;
 const oldItem=$('daily-reward-item'),item=oldItem.cloneNode(false);oldItem.replaceWith(item);
 const art=document.createElement('span');art.className='daily-earned-item-art';
 const fallback=()=>{const pouch=document.createElement('img');pouch.src='../assets/ui/loot-pouch.webp';pouch.alt='';art.replaceChildren(pouch);};
 if(!addItemIcon(art,reward,{replace:false,onMissing:fallback}))fallback();
 const title=document.createElement('strong');title.textContent=reward.name;
 title.style.color=itemTooltipData(reward).color;
 item.append(art,title);bindItemTooltip(item,reward,{player:state.player,tap:true});
 $('daily-reward-gold').textContent='+'+task.gold;
 $('daily-reward-earned-xp').textContent='Опыт: +'+task.xp;
 $('daily-reward-close').focus();
 dailyRewardFx.start({progress,before:before.gold||0,after:state.player.gold,source:$('daily-reward-gold')});
}
$('daily-reward-close').onclick=()=>closeDailyReward();
$('daily-quest-reward').addEventListener('keydown',e=>{
 if(e.key!=='Tab')return;
 const first=$('daily-reward-item'),last=$('daily-reward-close');
 if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}
 else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
});
$('daily-detail-close').onclick=()=>closeDailyQuestDetail();
$('daily-detail-cancel').onclick=()=>closeDailyQuestDetail();
$('daily-detail-accept').onclick=e=>{if(dailyDetailId&&!e.currentTarget.hidden)resolveDailyQuest(dailyDetailId,e.currentTarget.dataset.action==='accept');};
$('daily-quests-list').onclick=e=>{
 const row=e.target.closest('button[data-open-daily]');
 if(row&&!row.disabled)openDailyQuestDetail(row.dataset.openDaily);
};
function resolveDailyQuest(id,taking){
 if(trialToken||dailyRewardOpen()||dailyMode!=='garrett')return;
 const status=$('daily-quests-status');
 try{
  const fresh=loadCampaign()??campaignState,now=new Date();
  if(dailyReadBoard(fresh,now)?.day!==dailyViewDay){
   campaignState=fresh;drawDailyQuests();updateMapQuestMarks();
   if(dailyDetailId)closeDailyQuestDetail();
   status.textContent='Поручения обновились.';return;
  }
  const task=dailyReadTasks(fresh,now).find(q=>q.id===id);
  if(!task||dailyGiverId&&task.npc!==dailyGiverId)throw Error('Это поручение сейчас недоступно.');
  const outcome=dailySwamp()?(taking?{state:acceptSwampQuest(fresh,id,now)}:(()=>{
   const result=claimSwampQuest(fresh,id,now);
   return {...result,reward:result.reward.items[0]};
  })()):(taking?{state:acceptDailyQuest(fresh,id,now)}:claimDailyQuest(fresh,id,{now}));
  const {state}=outcome;
  campaignStorage.setItem(campaignKey,JSON.stringify(state));
  campaignState=state;level=state.player.level;updateHeroHeader();render();drawDailyQuests();
  status.textContent=taking?dailyName(task)+': «Удачи на тропе. Жду тебя с вестями».':'';
  if(!taking){openDailyReward(outcome,fresh.player);return;}
  if(dailyDetailId)closeDailyQuestDetail();else $('daily-quests-close').focus();
 }catch(error){(dailyDetailId?$('daily-detail-status'):status).textContent=error.message||'Не удалось сохранить поручение.';}
}

let campaignSaveFocus=null;
function refreshCampaignSaves(){
 const status=$('campaign-save-status'),restart=$('campaign-save-reset'),restore=$('campaign-save-restore');
 restart.hidden=true;restore.hidden=true;
 try{
  const current=campaignStorage.getItem(campaignKey),previous=latestCampaignBackup(campaignStorage,campaignKey);
  restart.hidden=current===null;restore.hidden=!previous;
  status.textContent=previous?'Резервная копия: '+new Date(previous.at).toLocaleString('ru')+'.':current===null?'Новая кампания ещё не начата.':'Текущее сохранение доступно.';
 }catch(error){status.textContent=error.message||'Не удалось открыть хранилище.';}
}
function openCampaignSaves(){
 if(!campaignMode||trialToken)return;
 campaignSaveFocus=returnFocus;
 closePages();
 refreshCampaignSaves();
 $('campaign-save-overlay').hidden=false;setInert(true);
 $('campaign-save-close').focus();
}
function closeCampaignSaves(){
 $('campaign-save-overlay').hidden=true;setInert(false);
 campaignSaveFocus?.focus();
}
function changeCampaignSave(restore=false){
 if(!campaignMode||trialToken)return;
 const prompt=restore?'Восстановить предыдущую кампанию? Текущий прогресс тоже будет сохранён в копии.':'Начать с первой локации и выбрать героя заново? Текущее сохранение останется в резервной копии.';
 if(!confirm(prompt))return;
 try{
  const changed=restore?restoreCampaignSave(campaignStorage,campaignKey):resetCampaignSave(campaignStorage,campaignKey);
  if(!changed){refreshCampaignSaves();return;}
  if(persistCampaign){location.reload();return;}
  // In a temporary test session the adapter only exists in this document.
  campaignState=loadCampaign();done=campaignState?[...campaignState.completed]:[];
  selected=nextCampaignNode();level=campaignState?.player.level||1;briefed=false;activeGrind=rollGrindSites();
  closeCampaignSaves();updateHeroHeader();render();
 }catch(error){$('campaign-save-status').textContent=error.message||'Не удалось изменить сохранение.';}
}
$('modal-saves').onclick=openCampaignSaves;
$('campaign-save-close').onclick=closeCampaignSaves;
$('campaign-save-restore').onclick=()=>changeCampaignSave(true);
$('campaign-save-reset').onclick=()=>changeCampaignSave(false);
$('campaign-save-overlay').onclick=e=>{if(e.target===$('campaign-save-overlay'))closeCampaignSaves();};
function renderExtra(mode){
 if(mode==='ridge'&&ridgeEnabled&&swamp.visible()&&ridgeAccess(campaignState).ok){swamp.close();ridge.open();return;}
 if(ridge.visible()&&['next','garrett','merchant','quests'].includes(mode)){ridge.rail(mode);return;}
 if(swamp.visible()&&['next','garrett','merchant','quests'].includes(mode)){swamp.rail(mode);return;}if(mode==='next'&&campaignMode){swamp.open();return;}if(mode==='dungeon'&&campaignMode){openCasemates();return;}if(mode==='quests'){openDailyQuests();return;}if(mode==='garrett'&&campaignMode){if(garrettNeedsBriefing()||garrettGuideActive())openGarrettBriefing();else if(campaignState?.prologue===true)openPrologueBase();else openDailyQuests('garrett');return;}if(mode==='merchant'&&campaignMode){openMerchant();return;}if(mode==='help'){openPages(helpTitle,[{text:'Слева «!» означает, что можно взять задание, «?» — сдать. На карте римские цифры обозначают сюжетные миссии. Золотые знаки относятся к квестам, голубые — к ежедневным поручениям. Галочка отмечает пройденную локацию, замок — закрытую. Фиолетовые ворота — Казематы, бирюзовые мечи — вылазки. Нажми на маркер, чтобы открыть локацию.'},{text:campaignMode?'В Зеленолесье семь сюжетных локаций. Эдмунд и необязательные вылазки доступны после первой сохранённой победы. Между волнами может встретиться случайное событие. После победы над Рейнаром открываются Туманные топи. Казематы остаются необязательным подземельем. '+(persistCampaign?'Кампания автоматически сохраняется в этом браузере.':'Прогресс сбрасывается при обновлении страницы.'):'Бои только имитируются. Сохранения основной игры не затрагиваются. Художественный фон V6 проверяется отдельно; при отсутствии файла показана схема.'},{text:campaignMode?'Все завершённые боевые локации можно проходить повторно с сохранением опыта, золота и добычи. Сюжетные награды выдаются один раз.':'Для повторной проверки можно сбросить демонстрационный прогресс.'}],null);return;}const info={
garrett:['Гаррет','Представитель королевской стражи. Сюжетные задания и диалоги доступны на карте.'],
merchant:['Эдмунд','Торговец доступен постоянно, без отдельной мирной зоны. Покупка и продажа за золото, зелья и экипировка. Магазин пока не подключён.'],
dungeon:['Казематы Веридана',dungeonUnlocked(done,level)?'Условия демо выполнены.':'Условия: пройти Забытые каменные руины и достичь 5 уровня.'],
worldboss:['Грантор — Пробуждённый колосс','Необязательный мировой босс, уровни 5–10. Серверная система общего здоровья и вкладов ещё не подключена.'],
next:['Туманные топи',finished(done)?'Глава II «Затопленная часовня» открыта. Новый регион пока не реализован.':'Заверши все семь сюжетных локаций, чтобы открыть главу II.']
}[mode];if(!info)return;openPages(info[0],[{speaker:mode==='garrett'||mode==='merchant'?info[0]:undefined,text:info[1]},...(mode==='dungeon'?[{text:'Три босса: Надзиратель, Палач, Комендант. Уровни 5–10. Вход пока не подключён.'}]:[])]);}
document.addEventListener('click',e=>{const b=e.target.closest('button[data-extra]');if(b)renderExtra(b.dataset.extra);});
render();
if(!location.hash){if(needsPrologue())beginPrologue();else if(garrettNeedsBriefing())openGarrettBriefing();}

if(ridgeEnabled&&['#storm-ridge','#raven-hill'].includes(location.hash)&&ridgeAccess(campaignState).ok)ridge.open(location.hash==='#raven-hill'?'raven':'ridge');
