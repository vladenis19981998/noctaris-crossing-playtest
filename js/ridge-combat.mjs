/** Ridge-specific profiles, using shared authored wave renderer and timing. */
import * as C from './ridge-rules.mjs?v=raven-bridge-1';
import {readRun as validRun} from '../greenwood/ridge-session.mjs?v=raven-bridge-1';
export {ridgeSnowAtlas} from './ridge-snow-coat.mjs?v=1';
export const NAME=C.REGION;
const cap=s=>s[0].toUpperCase()+s.slice(1);
export const kinds=Object.fromEntries(Object.keys(C.ENEMIES).map(id=>['ridge'+cap(id),'ridge'+cap(id)]));
for(const [id,p] of Object.entries(C.ENEMIES))if(p.art)kinds['ridge'+cap(id)]=p.art;
export const heights={ridgeWolf:106,ridgeBear:149,ridgeOrcSkirmisher:159,ridgeOrcCommander:173,ridgeOgreMiner:250,ridgeOgreChief:280};
export function ogreViewportMultiplier(bounds,scale,ground,width){
 if(!bounds||!(scale>0&&ground>0&&width>0))return 1;
 // Reserve room for the highest and widest authored pose, not just Idle.
 return Math.min(1,Math.max(1,ground-8)/(bounds.above*scale),
  Math.max(1,width*.28-8)/(bounds.right*scale),
  Math.max(1,width*.58-8)/(bounds.left*scale));
}
const bases={wolf:[201,33,5,52,10],bear:[258,35,8,66,12],orcSkirmisher:[247,38,10,75,25],orcCommander:[505,43,14,147,55],ogreMiner:[325,44,12,93,30],ogreChief:[940,51,16,254,95]};
for(const [id,p] of Object.entries(C.ENEMIES))if(p.height)heights['ridge'+cap(id)]=p.height;
const specs=Object.fromEntries(Object.entries(C.ENEMIES).map(([id,e])=>{
 const [hp,atk,def,xp,gold]=e.stats||bases[id],kind='ridge'+cap(id);
 return [id,{...e,kind,sprite:kind,hp,maxHp:hp,atk,def,xp,gold,color:'#5b6764',isElite:e.role==='elite'||id==='orcCommander',isBoss:e.role==='boss'}];
}));
const nodes=new Map(C.CAMPAIGN_NODES.filter(n=>!n.hub).map(n=>[n.id,({...n,section:n.arena,dialogueIntro:n.intro,intro:n.intro[0].text,speaker:n.intro[0].who,waves:n.waves.map((w,i)=>{
 const enemies=w.enemies.map((id,index)=>{
  const e=specs[id],mini=index===w.enemies.length-1?w.miniBoss:null;
  if(!mini)return e;
  const hp=Math.round(e.hp*1.35);
  return {...e,name:mini.name,hp,maxHp:hp,atk:Math.round(e.atk*1.07),def:e.def+2,xp:e.xp+38,gold:e.gold+15,
   isBoss:true,isElite:true,ravenMini:mini.style};
 });
 return {...w,id:n.id+'-'+i,enemies,bossKind:enemies.find(e=>e.isBoss)?.kind};
})})]));
export function readRun(raw){
 const b=validRun(raw,{allowTerminal:true});
 return b?{...b,waveIndex:b.wave,enemyIndex:b.enemy}:null;
}
export function transportRun({id,nodeId,stars,seed,level,waveIndex,enemyIndex,signal,field}){
 return {id,nodeId,stars,seed,level,wave:waveIndex,enemy:enemyIndex,...(signal===undefined?{}:{signal}),...(field===undefined?{}:{field})};
}
export function ridgeSignalWave(run){
 return run?.signal!==undefined&&run.nodeId===C.SIGNAL_NODE&&run.waveIndex===encounterNode(run).waves.length-1;
}
export function lightRidgeSignal(run){
 return run?.signal===0&&C.signalReady(run,run.waveIndex,run.enemyIndex)?{...run,signal:1}:null;
}
export function ridgeFieldWave(run){
 if(run?.field===undefined||run.waveIndex!==encounterNode(run)?.waves.length-1)return null;
 return C.fieldObjective(run.nodeId);
}
export function finishRidgeField(run){
 return run?.field===0&&C.fieldReady(run,run.waveIndex,run.enemyIndex)?{...run,field:1}:null;
}
export function encounterNode(run){return nodes.get(run?.nodeId)||null;}
export function finishEnemy(r,i){
 const w=encounterNode(r)?.waves[r.waveIndex];
 return w&&i===r.enemyIndex&&i<w.enemies.length?{...r,enemyIndex:i+1}:null;
}
export function finishWave(r){
 const n=encounterNode(r),w=n?.waves[r.waveIndex];
 if(ridgeSignalWave(r)&&r.signal===0||ridgeFieldWave(r)&&r.field===0)return null;
 return w&&r.enemyIndex===w.enemies.length?{...r,waveIndex:r.waveIndex+1,enemyIndex:0}:null;
}
// Area completion, not a level gate, unlocks Ridge. Keep first-clear levels 20–29 as recommendations;
// veterans can replay; a low-level fresh Swamp survivor does not face a sudden impossible stat wall.
export function scaleEnemy(e,r){
 const relative=Math.max(-7,Math.min(9,r.level-19)),tier=[1,1.14,1.30,1.48,1.72][r.stars-1];
 const depth=encounterNode(r).level-20;
 const hp=Math.round(e.hp*Math.max(.62,1+.048*relative)*tier);
 const level=Math.max(1,r.level+Math.floor(depth*.34)+(e.isBoss?2:0));
 return {...e,hp,maxHp:hp,level,atk:Math.max(1,Math.round(e.atk*(1+.029*relative))),def:Math.max(0,e.def+Math.floor(relative/3)),gold:e.gold,xp:e.xp};
}
const move=(id,label,power,windup,verb,cue,extra={})=>({id,label,power,windup,verb,cue,animation:'heavy_attack',interruptible:true,...extra});
const fang=move('frost-fang','Рывок из сугроба',1.22,1020,'припадает к снегу','ЗАЩИТИСЬ ОТ УКУСА');
const ravenBite=move('raven-wolf-lunge','Прыжок из тумана',1.22,970,'прижимается к земле','ЗАЩИТИСЬ ОТ УКУСА');
const infantry=move('raven-rust','Ржавый замах',1.27,1150,'заносит меч','ПРЕРВИ ЗАМАХ');
const ghoul=move('raven-claws','Бросок когтями',1.26,1030,'припадает к земле','ЗАЩИТИСЬ ОТ БРОСКА');
const arrow=move('raven-aim','Выстрел в упор',1.28,1150,'натягивает тетиву','ПРЕРВИ ВЫСТРЕЛ',{noRush:true});
const cold=move('raven-cold','Могильный холод',1.25,1210,'собирает холод в ладони','ПРЕРВИ ЗАКЛИНАНИЕ',{noRush:true});
const mass=move('raven-mass','Удар обеими руками',1.39,1380,'поднимает кулаки','ПРЕРВИ ТЯЖЁЛЫЙ УДАР',{stunMs:440});
const stitch=move('raven-stitch','Тесак Сшивня',1.48,1350,'поднимает тесак','ПРЕРВИ ЗАМАХ');
const reanimate=move('raven-raise','Подъём мертвеца',1.20,1490,'зовёт павшего','ПРЕРВИ ВОСКРЕШЕНИЕ',
 {noRush:true,ravenRaise:true,manorHoundCall:true});
const rod=move('raven-rod','Удар жезлом',1.21,1050,'заносит жезл','ЗАЩИТИСЬ ОТ УДАРА');
const severin=move('raven-severin','Зов из книги',1.52,1450,'открывает книгу','ПРЕРВИ ЗАКЛИНАНИЕ',{noRush:true});
const severinLast=move('raven-black','Мёртвые не спят',1.68,1580,'читает последнее слово','ПРЕРВИ ЗАКЛИНАНИЕ',
 {noRush:true,stunMs:400});
const shroud=move('raven-shroud','Удар саванного стража',1.37,1290,'перехватывает булаву','ПРЕРВИ ЗАМАХ',{stunMs:390});
const srostok=move('raven-srostok','Взмах третьей руки',1.58,1430,'разворачивает плечо','ПРЕРВИ ВЗМАХ');
const pounce=move('bear-swing','Удар лапой',1.39,1390,'поднимается на задние лапы','ПРЕРВИ УДАР ЛАПОЙ',{stunMs:420});
const cleave=move('orc-cleave','Рубящий удар',1.28,1190,'заносит топор','ПРЕРВИ ЗАМАХ ТОПОРА',{bleedTurns:2,bleedPower:.2});
const split=move('orc-split','Двойной замах',1.21,1320,'готовится ударить дважды','ДВА УДАРА',{hits:2,hitGapMs:510});
const crush=move('ogre-ore','Удар киркой',1.52,1500,'поднимает кирку','ПРЕРВИ УДАР КИРКОЙ',{stunMs:550});
const quake=move('chief-quake','Удар в землю',1.59,1480,'заносит молот','ПРЕРВИ УДАР В ЗЕМЛЮ',{stunMs:620});
const sweep=move('chief-sweep','Размах Камнелома',1.48,1320,'перехватывает молот','ДВА УДАРА МОЛОТОМ',{hits:2,hitGapMs:580,beatCue:true});
const smash=move('chief-smash','Последний обвал',1.81,1590,'заносит молот для обвала','ПРЕРВИ ОБВАЛ',{stunMs:760});
export function roleMove(kind,{hp,maxHp}={}){
 if(!(hp>0)||!(maxHp>0))return null;
 return ({ridgeRavenWolf:ravenBite,ridgeRavenInfantry:infantry,ridgeRavenGhoul:ghoul,ridgeRavenBoneArcher:arrow,
  ridgeRavenBoneCaster:cold,ridgeRavenGreyHealer:reanimate,ridgeRavenFleshGolem:mass,ridgeWolf:fang,ridgeBear:pounce,ridgeOrcSkirmisher:cleave,ridgeOrcCommander:hp<maxHp*.60?split:cleave,ridgeOgreMiner:crush})[kind]||null;
}
export function bossMove(kind,{hp,maxHp,sequence=0,opening=false,mini=null}={}){
 if(!(hp>0)||!(maxHp>0)||!Number.isInteger(sequence)||sequence<0)return null;
 const last=hp<=maxHp*.35;
 const local={
  road:[reanimate,rod],
  well:[ghoul,mass],
  vestry:[rod,reanimate,cold],
  bridge:[infantry,shroud]
 }[mini];
 const variants=local||{
  ridgeRavenStitch:last?[stitch,mass]:[stitch],ridgeRavenNecromancer:last?[severinLast,severin]:[severin,cold],
  ridgeRavenShroud:[shroud,stitch],ridgeRavenAgna:[reanimate,rod],ridgeRavenSrostok:last?[srostok,mass]:[mass,srostok]
 }[kind];
 if(variants){
  const m=variants[sequence%variants.length];
  return {...m,phase:last?'last':'opening',windup:m.windup+(opening?90:0)};
 }
 if(kind!=='ridgeOgreChief')return null;
 const phase=hp<=maxHp*.3?'last':hp<=maxHp*.65?'pressed':'opening';
 const rot={opening:[quake,sweep],pressed:[sweep,quake],last:[smash,quake]}[phase];
 const m=rot[sequence%rot.length];
 return {...m,phase,windup:m.windup+(opening?100:0)};
}
export const trophies=Object.freeze({
 ...Object.fromEntries(Object.entries(C.ENEMIES).filter(([,e])=>e.trophy).map(([id,e])=>['ridge'+cap(id),e.trophy])),
 ridgeWolf:'Шкура кряжевого волка',ridgeBear:'Медвежий клык',ridgeOrcSkirmisher:'Пряжка налётчика',
 ridgeOrcCommander:'Знак орочьего отряда',ridgeOgreMiner:'Обломок кирки',ridgeOgreChief:'Каменная пряжка Урграма'
});
export function corpse(enemy,run){
 const name=trophies[enemy?.kind];
 if(!name)return null;
 return {enemyName:enemy.name,entries:[{id:'ridge-trophy-'+run.id+'-'+run.waveIndex+'-'+run.enemyIndex,key:'trophy:'+enemy.kind,name,amount:1,type:'material',icon:'✦',tag:'Трофей',desc:C.isRavenNode(run.nodeId)?'Добыча Вороньего Холма.':'Добыча Грозового Кряжа. Можно продать кузнецу.',claimed:false}]};
}
