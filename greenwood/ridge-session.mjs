/** Additive campaign state. No ridge write may mutate prior chapters or replace the hero independently. */
import * as C from '../js/ridge-rules.mjs?v=raven-bridge-1';
import {advanceRidgeJobs} from './ridge-jobs.mjs?v=raven-bridge-1';
import {RIDGE_FORGE_NODE,ridgeTrophyCount,exchangeRidgeForgeTrophy} from './ridge-rewards.mjs?v=1';
export const READY='noctaris:ridge-ready', START='noctaris:ridge-start', RECEIPT='noctaris:ridge-progress';
const rule=id=>C.CAMPAIGN_NODES.find(n=>n.id===id);
const int=(n,min=0,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
const key=id=>typeof id==='string'&&/^[a-f0-9]{32}$/.test(id);
const plain=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
const equal=(a,b)=>a.id===b.id&&a.nodeId===b.nodeId&&a.stars===b.stars&&a.seed===b.seed&&a.level===b.level;
export const ridgeAccess=s=>C.access(s?.swamp?.progress);
export function createRidge(){return {version:1,progress:C.createProgress(),run:null,revision:0};}
export function readRun(raw,{allowTerminal=false}={}){
 if(!plain(raw)||!key(raw.id)||!int(raw.stars,1,5)||!int(raw.seed,0,0xffffffff)||!int(raw.level,1))return null;
 const n=rule(raw.nodeId);
 if(!n||n.hub||!int(raw.wave,0,n.waves.length))return null;
 if(raw.wave===n.waves.length?(!allowTerminal||raw.enemy!==0):!int(raw.enemy,0,n.waves[raw.wave].enemies.length))return null;
 const {id,nodeId,stars,seed,level,wave,enemy,signal,field}=raw;
 if(signal!==undefined&&(nodeId!==C.SIGNAL_NODE||![0,1].includes(signal)||
   signal===1&&wave!==n.waves.length&&!C.signalReady(raw,wave,enemy)))return null;
 if(field!==undefined&&(!C.fieldObjective(nodeId)||![0,1].includes(field)||
   field===1&&wave!==n.waves.length&&!C.fieldReady(raw,wave,enemy)))return null;
 return {id,nodeId,stars,seed,level,wave,enemy,...(signal===undefined?{}:{signal}),...(field===undefined?{}:{field})};
}
export function readRidge(raw){
 if(raw===undefined)return createRidge();
 if(!plain(raw)||raw.version!==1||!int(raw.revision)||!C.readProgress(raw.progress))return null;
 const run=raw.run===null?null:readRun(raw.run);
 if(raw.run!==null&&(!run||!C.mayResume(raw.progress,run.nodeId,run.stars)))return null;
 const forgeBaseline=run?.nodeId===RIDGE_FORGE_NODE&&!raw.progress.completed.includes(RIDGE_FORGE_NODE)&&int(raw.forgeBaseline)?raw.forgeBaseline:null;
 return {version:1,progress:C.readProgress(raw.progress),run,revision:raw.revision,
  ...(forgeBaseline===null?{}:{forgeBaseline}),...(plain(raw.merchant)?{merchant:raw.merchant}:{}),...(plain(raw.jobs)?{jobs:raw.jobs}:{})};
}
export function ridgeForgeAvailable(ridge){
 if(!ridge||ridge.progress.completed.includes(RIDGE_FORGE_NODE))return false;
 const run=ridge.run;
 if(!run)return true;
 if(run.nodeId!==RIDGE_FORGE_NODE)return false;
 if(ridge.forgeBaseline!==undefined)return true;
 // Legacy runs can opt in only before the final (Ragar) kill receipt.
 const waves=rule(RIDGE_FORGE_NODE).waves;
 const ragarsIndex=waves[run.wave]?.enemies.indexOf('orcCommander')??-1;
 return run.wave<waves.length-1||ragarsIndex>=0&&run.enemy<=ragarsIndex;
}
export function beginRidge(state,nodeId,stars,{id,seed}={}){
 if(!ridgeAccess(state).ok)return null;
 const ridge=readRidge(state?.ridge);
 if(!ridge)return null;
 if(ridge.run){
  const run=ridge.run;
  if(run.nodeId!==nodeId||run.stars!==stars)return null;
  if(nodeId===RIDGE_FORGE_NODE&&ridge.forgeBaseline===undefined&&ridgeForgeAvailable(ridge)){
   return {...state,ridge:{...ridge,forgeBaseline:ridgeTrophyCount(state.player)}};
  }
  return state;
 }
 if(!C.canEnter(ridge.progress,nodeId,stars))return null;
 const run=readRun({id,nodeId,stars,seed,level:Math.floor(state?.player?.level),wave:0,enemy:0,...(nodeId===C.SIGNAL_NODE?{signal:0}:C.fieldObjective(nodeId)?{field:0}:{})});
 const firstForge=nodeId===RIDGE_FORGE_NODE&&ridgeForgeAvailable(ridge);
 return run?{...state,ridge:{...ridge,run,revision:0,...(firstForge?{forgeBaseline:ridgeTrophyCount(state.player)}:{})}}:null;
}
export function currentRidgeWave(run){return rule(run?.nodeId)?.waves[run?.wave]||null;}
/** Resolve one transport event. Sender window, origin and per-iframe nonce are independent of run id. */
export function trustedRidgeEvent(event,{source,origin,token}={}){
 return !!source&&typeof origin==='string'&&key(token)&&event?.source===source&&event.origin===origin&&plain(event.data)&&
  event.data.token===token&&[READY,RECEIPT].includes(event.data.type);
}
function advance(r,outcome,n){
 if(outcome==='defeat'||outcome==='snapshot')return {next:r,killed:null};
 const wave=n.waves[r.wave];
 if(r.enemy<wave.enemies.length)return outcome==='checkpoint'?{next:{...r,enemy:r.enemy+1},killed:wave.enemies[r.enemy]}:null;
 if(r.signal===0&&C.signalReady(r,r.wave,r.enemy)||r.field===0&&C.fieldReady(r,r.wave,r.enemy))return null;
 const next={...r,wave:r.wave+1,enemy:0};
 return outcome===(next.wave===n.waves.length?'victory':'checkpoint')?{next,killed:null}:null;
}
/** Applying a receipt does not trust reported enemies/rewards. One exact cursor edge generates one kill receipt. */
export function applyRidgeReceipt(state,data,{validPlayer,grant}={}){
 const ridge=readRidge(state?.ridge),r=ridge?.run;
 if(!r||!ridgeAccess(state).ok||data?.type!==RECEIPT||data.serial!==ridge.revision+1||
   !['checkpoint','snapshot','defeat','victory'].includes(data.outcome)||!validPlayer?.(data.player)||data.player.class!==state?.player?.class)return null;
 const n=rule(r.nodeId),reported=readRun(data.run,{allowTerminal:data.outcome==='victory'});
 const edge=advance(r,data.outcome,n);
 if(!reported||!edge||!equal(r,reported)||reported.wave!==edge.next.wave||reported.enemy!==edge.next.enemy)return null;
 // Lighting the signal is a single non-reward snapshot at the exact end of the last wave.
 const lit=data.outcome==='snapshot'&&r.signal===0&&C.signalReady(r,r.wave,r.enemy)&&reported.signal===1;
 const acted=data.outcome==='snapshot'&&r.field===0&&C.fieldReady(r,r.wave,r.enemy)&&reported.field===1;
 if((!lit&&reported.signal!==edge.next.signal)||(!acted&&reported.field!==edge.next.field))return null;
 let progress=edge.killed?C.recordKills(ridge.progress,{[edge.killed]:1},r.nodeId):ridge.progress;
 if(data.outcome==='victory')progress=C.complete(progress,r.nodeId,r.stars,{resume:true});
 if(!progress)return null;
 const player=structuredClone(data.player);
 const ended=data.outcome==='defeat'||data.outcome==='victory';
 if(ended)grant?.(player,data.outcome==='victory'?{xp:115+n.level*8,gold:18+n.level*2}:null);
 const {forgeBaseline,...persisted}=ridge;
 if(data.outcome==='victory')exchangeRidgeForgeTrophy(player,r,forgeBaseline);
 let next={...state,player,ridge:{...persisted,...(!ended&&forgeBaseline!==undefined?{forgeBaseline}:{}),
   revision:data.serial,progress,run:ended?null:reported}};
 if(edge.killed)next=advanceRidgeJobs(next,{kind:'kill',target:edge.killed,nodeId:r.nodeId,receipt:r.id+':'+data.serial})||next;
 if(data.outcome==='victory')next=advanceRidgeJobs(next,{kind:'clear',nodeId:r.nodeId,receipt:r.id+':'+data.serial})||next;
 return next;
}
export function ridgeQuest(state,id,claim,{grant}={}){
 const ridge=readRidge(state?.ridge);
 if(!ridge||ridge.run||!ridgeAccess(state).ok)return null;
 if(!claim){
  const progress=C.acceptQuest(ridge.progress,id);
  return progress?{...state,ridge:{...ridge,progress}}:null;
 }
 const result=C.claimQuest(ridge.progress,id);
 if(!result||!grant)return null;
 const player=structuredClone(state.player);
 grant(player,result.reward);
 return {...state,player,ridge:{...ridge,progress:result.progress}};
}
/** The safe settlement advances the story by visiting, never by fabricating combat. */
export function visitRidgeHub(state,nodeId){
 if(!ridgeAccess(state).ok)return null;
 const ridge=readRidge(state?.ridge);
 if(!ridge||ridge.run||!rule(nodeId)?.hub)return null;
 const progress=C.visitHub(ridge.progress,nodeId);
 return progress?{...state,ridge:{...ridge,progress}}:null;
}
