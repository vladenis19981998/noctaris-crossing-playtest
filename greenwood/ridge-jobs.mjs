/** Optional, repeatable Storm Ridge commissions. Uses only verified combat edges; no plot gates. */
import {ENEMIES,CAMPAIGN_NODES,readProgress,unlocked,RAVEN_VILLAGE,RAVEN_ROAD,RAVEN_CEMETERY,RAVEN_CHAPEL,RAVEN_BRIDGE,RAVEN_WARDS} from '../js/ridge-rules.mjs?v=raven-bridge-1';

const VERSION=1, DAY=86_400_000, RECEIPT_LIMIT=96;
const plain=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
const int=v=>Number.isSafeInteger(v)&&v>=0;
const day=now=>Number.isSafeInteger(now)&&now>=0?Math.floor(now/DAY):null;
const jobs=Object.freeze([
 {id:'road-patrol',name:'Следы у вех',text:'Победи 4 кряжевых волков на Морозном тракте.',kind:'kill',target:'wolf',nodeId:'frost-entry',need:4,reward:{xp:175,gold:44}},
 {id:'grain-escort',name:'Хлеб для дозора',text:'Отбей зимний обоз на Замёрзшем озере.',kind:'clear',nodeId:'ice-lake',need:1,reward:{xp:220,gold:53}},
 {id:'ice-sentries',name:'Стража на льду',text:'Победи 3 орков-налётчиков на Замёрзшем озере.',kind:'kill',target:'orcSkirmisher',nodeId:'ice-lake',need:3,reward:{xp:205,gold:50}},
 {id:'safe-shift',name:'Рудокопы идут домой',text:'Обеспечь смене безопасный выход из Старой штольни.',kind:'clear',nodeId:'old-mine',need:1,reward:{xp:240,gold:56}},
 {id:'clear-shafts',name:'Тяжёлые шаги в штольне',text:'Победи 3 огров в Старой штольне.',kind:'kill',target:'ogreMiner',nodeId:'old-mine',need:3,reward:{xp:230,gold:55}},
 {id:'warm-watch',name:'Огонь на башне',text:'Пройди Сторожевую башню, чтобы дозор снова мог зажечь огонь.',kind:'clear',nodeId:'watchtower',need:1,reward:{xp:260,gold:60}},
 {id:'raven-bridge-watch',region:'raven',name:'Дорога для обоза',text:'Заверши вылазку у Старого моста.',kind:'clear',nodeId:RAVEN_BRIDGE,need:1,reward:{xp:245,gold:56}},
 {id:'raven-road-watch',region:'raven',name:'Тропа к дозору',text:'Пройди Лесной тракт и освободи дорогу к Чернохвою.',kind:'clear',nodeId:RAVEN_ROAD,need:1,reward:{xp:230,gold:51}},
 {id:'raven-graves-watch',region:'raven',name:'Стрела из тумана',text:'Победи костяного лучника в Братских могилах.',kind:'kill',target:'ravenBoneArcher',nodeId:RAVEN_CEMETERY,need:1,reward:{xp:180,gold:42}},
 {id:'raven-village-watch',region:'raven',name:'Дозор у колодца',text:'Зачисти Чернохвой, чтобы дозор снова мог пользоваться колодцем.',kind:'clear',nodeId:RAVEN_VILLAGE,need:1,reward:{xp:220,gold:53}},
 {id:'raven-chapel-watch',region:'raven',name:'Свет в часовне',text:'Победи Хранителя ризницы и освободи Заброшенную часовню.',kind:'clear',nodeId:RAVEN_CHAPEL,need:1,reward:{xp:260,gold:60}},
 {id:'raven-ward-watch',region:'raven',name:'Тишина под землёй',text:'Пройди все залы Нижних палат и вернись к дозору.',kind:'clear',nodeId:RAVEN_WARDS,need:1,reward:{xp:290,gold:67}}
]);
const indexed=new Map(jobs.map(q=>[q.id,q]));
const battles=new Set(CAMPAIGN_NODES.filter(n=>!n.hub).map(n=>n.id));
const receiptKey=/^([\da-f]{32}):([1-9]\d{0,14})$/;
function parseReceipt(value){
 if(typeof value!=='string')return null;
 const match=receiptKey.exec(value);
 return match?{run:match[1],serial:Number(match[2])}:null;
}
function readBoard(raw,stamp){
 if(raw===undefined)return {version:VERSION,cycle:stamp,rows:{},receipts:[]};
 // Fail closed on damaged or future records; don't erase claims on a corrupt save.
 if(!plain(raw)||raw.version!==VERSION||!int(raw.cycle)||!plain(raw.rows)||
    !Array.isArray(raw.receipts)||raw.receipts.length>RECEIPT_LIMIT)return null;
 const rows={};
 for(const [id,entry] of Object.entries(raw.rows)){
  const q=indexed.get(id);
  if(!q||!plain(entry)||!int(entry.progress)||entry.progress>q.need||
     !int(entry.accepted)||entry.accepted>raw.cycle||
     !(entry.claimed===null||int(entry.claimed)&&entry.claimed>=entry.accepted&&entry.claimed<=raw.cycle&&entry.progress===q.need))
   return null;
  rows[id]={progress:entry.progress,accepted:entry.accepted,claimed:entry.claimed};
 }
 const seen=new Set(),receipts=[];
 for(const rawReceipt of raw.receipts){
  const key=parseReceipt(rawReceipt);
  if(!key||seen.has(key.run))return null;
  seen.add(key.run);receipts.push(rawReceipt);
 }
 // Keeping the saved day on clock rollback prevents a second same-cycle claim.
 return {version:VERSION,cycle:Math.max(raw.cycle,stamp),rows,receipts};
}
function session(state,now){
 const progress=readProgress(state?.ridge?.progress),stamp=day(now);
 if(stamp===null||!progress?.completed.includes('ember-hold'))return null;
 const board=readBoard(state.ridge.jobs,stamp);
 return board?{progress,board}:null;
}
const current=(entry,board)=>entry&&(entry.claimed===null||entry.claimed===board.cycle);
const withBoard=(state,board)=>({...state,ridge:{...state.ridge,jobs:board}});

export function ridgeJobs(state,now=Date.now(),region='ridge'){
 const context=session(state,now);if(!context)return [];
 const {progress,board}=context;
 if(region==='raven'&&!progress.completed.includes(RAVEN_VILLAGE))return [];
 return jobs.filter(q=>(q.region||'ridge')===region&&(region==='raven'||unlocked(progress,q.nodeId)||current(board.rows[q.id],board))).map(q=>{
  const past=board.rows[q.id],row=current(past,board)?past:null;
  return {id:q.id,name:q.name,text:q.text,need:q.need,progress:row?.progress??0,
   status:!row?(unlocked(progress,q.nodeId)?'available':'locked'):row.claimed!==null?'claimed':row.progress===q.need?'ready':'active'};
 });
}
export function acceptRidgeJob(state,id,now=Date.now()){
 const context=session(state,now),q=indexed.get(id);
 if(!context||!q||state.ridge.run)return null;
 const {progress,board}=context;
 if(q.region==='raven'&&!progress.completed.includes(RAVEN_VILLAGE)||!unlocked(progress,q.nodeId)||current(board.rows[id],board))return null;
 board.rows[id]={progress:0,accepted:board.cycle,claimed:null};
 return withBoard(state,board);
}
export function advanceRidgeJobs(state,event,now=Date.now()){
 const context=session(state,now);
 if(!context||!plain(event)||!battles.has(event.nodeId)||!(event.kind==='clear'||event.kind==='kill'&&Object.hasOwn(ENEMIES,event.target)))return state;
 const {progress,board}=context;
 if(!unlocked(progress,event.nodeId))return state;
 // The chapter verifies run ID + exact cursor + serial before sending this event.
 // A bounded second guard protects against duplicate edges translated by callers.
 let changed=false;
 if(event.receipt!==undefined){
  const incoming=parseReceipt(event.receipt);if(!incoming)return state;
  const prior=board.receipts.findIndex(value=>parseReceipt(value).run===incoming.run);
  if(prior>=0){
   if(parseReceipt(board.receipts[prior]).serial>=incoming.serial)return state;
   board.receipts.splice(prior,1);
  }
  board.receipts.push(event.receipt);
  if(board.receipts.length>RECEIPT_LIMIT)board.receipts.shift();
  changed=true;
 }
 for(const q of jobs){
  const e=board.rows[q.id];
  if(e?.claimed!==null||e.progress>=q.need||q.kind!==event.kind||q.nodeId!==event.nodeId||
     (q.kind==='kill'&&q.target!==event.target))continue;
  e.progress++;changed=true;
 }
 return changed?withBoard(state,board):state;
}
export function claimRidgeJob(state,id,now=Date.now()){
 const context=session(state,now),q=indexed.get(id);
 if(!context||!q||state.ridge.run)return null;
 const {board}=context,row=board.rows[id];
 if(!row||row.claimed!==null||row.progress!==q.need)return null;
 // A carried task counts as today's reward, not two on the same dawn.
 row.claimed=board.cycle;
 return {state:withBoard(state,board),reward:{...q.reward}};
}
