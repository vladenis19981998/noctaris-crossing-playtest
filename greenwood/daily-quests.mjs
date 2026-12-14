import {generateCurrentEquipment} from './current-items.mjs';
import {equipRestriction} from './item-rules.mjs';
import {xpProgress} from './run-results.mjs';

export const DAILY_OFFER_COUNT=6;
export const DAILY_ACTIVE_LIMIT=3;
const whole=v=>Number.isSafeInteger(v)&&v>=0?v:0;
const quest=(title,description,thanks,type,key,target,place,need,gold,xp,source)=>
 Object.freeze({title,description,thanks,type,key,target,place,need,gold,xp,...(source?{source}:{})});

const glade='В Лесной опушке и лесных вылазках.';
const bridge='На Старой переправе и в лесных вылазках.';
export const DAILY_CATALOG=Object.freeze({
 pelts:quest('Запас для дозора','Ночи стали холоднее. Принеси две целые волчьи шкуры: дозорным нужны тёплые плащи.','Спасибо. Теперь мои дозорные не будут мёрзнуть на ночных постах.','collect','wolf_pelt','Серые волчьи шкуры','С лесных волков. '+glade,2,25,35,'pouch'),
 tusk:quest('Клык для оружейника','Наш оружейник ищет прочный клык вепря для рукояти нового ножа. Принеси один целый клык.','Отличный клык! Передам оружейнику. Теперь у него есть из чего вырезать рукоять.','collect','boar_tusk','Клык вепря','С диких кабанов. '+glade,1,25,35,'pouch'),
 wolves:quest('Волчья тропа','Волки подходят к дороге всё ближе. Убей четырёх, пока стая не добралась до повозок.','Спасибо. Возчики уже собирают обоз: сегодня впервые за неделю поедут без охраны.','hunt','wolf','Волки',glade,4,30,40),
 boars:quest('Кабаны у дороги','Кабаны разрыли тропу и бросаются на обозы. Убей троих, чтобы дорога снова стала безопасной.','Наконец-то можно отправить рабочих засыпать колеи. Благодарю, что расчистил им дорогу.','hunt','boar','Кабаны',glade,3,30,40),
 bandits:quest('Засада на тракте','Разбойники обложили дорогу поборами. Расправься с тремя из тех, кто нападает в ближнем бою.','Сборщики поборов разбежались. Торговцы просили поблагодарить тебя от их имени.','hunt','bandit','Разбойники',glade+' Лучники не засчитываются.',3,30,40),
 archers:quest('Стрелы над переправой','Двое лучников держат переправу под обстрелом. Устрани их, прежде чем паромщик снова выйдет на воду.','Паромщик отвязал лодку. Ты вернул людям переправу, спасибо.','hunt','archer','Лучники-разбойники',bridge,2,32,42),
 fur:quest('Сухие подстилки','После ливней собаки дозора спят на голых досках. Собери три обрывка волчьей шкуры для подстилок.','Гляди, псы уже обнюхивают шкуры. Спасибо, теперь будут спать в тепле.','collect','junk_wolf_fur','Обрывки волчьей шкуры','При обыске лесных волков. '+glade,3,24,32,'inventory'),
 splinters:quest('Костяные крючки','Рыбак с переправы просит два обломанных кабаньих клыка. Для рыболовных крючков целые ему и не нужны.','Вот и заготовки для крючков. Рыбак передаст дозору первый улов. Спасибо за помощь.','collect','junk_broken_boar_tusk','Обломанные клыки кабана','При обыске диких кабанов. '+glade,2,24,32,'inventory'),
 cloth:quest('Перевязь для лекаря','У лекаря кончились перевязки. Принеси два обрывка ткани: он прокипятит их и нарежет на полосы.','Спасибо. Лекарь уже поставил воду. К вечеру у дозора снова будут чистые бинты.','collect','junk_torn_cloth','Обрывки ткани','При обыске лесных разбойников. '+glade,2,26,34,'inventory'),
 pouches:quest('Вести о пропавших','Купцы помечают дорожные кошели своими знаками. Принеси два рваных кошеля разбойников, попробуем найти владельцев.','На этом кошеле клеймо знакомого купца. Спасибо, теперь мы знаем, кого искать.','collect','junk_torn_pouch','Рваные кошели','При обыске лесных разбойников. '+glade,2,26,34,'inventory')
});

const ids=Object.keys(DAILY_CATALOG);
const oldCollect=['pelts','tusk'],oldHunt=['wolves','boars','bandits'];
const validDay=day=>typeof day==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(day)&&Number.isFinite(Date.parse(day+'T00:00:00Z'));

const defaultContext=Object.freeze({
 catalog:DAILY_CATALOG, enabled:s=>s?.prologue===true||s?.completed?.includes(1),
 read:s=>s.dailyQuests, write:(s,board)=>({...s,dailyQuests:board}),
 eligible:()=>true, legacy:true, giver:'Гаррет'
});
const taskIds=(ctx,items)=>Array.isArray(items)?[...new Set(items.filter(id=>typeof id==='string'&&Object.hasOwn(ctx.catalog,id)))]:[];
function dayOffers(ctx,state,day,excluded){
 return ctx.offers?ctx.offers(state,day,excluded):shuffled(day,excluded);
}

export function dailyResetAt(now=new Date()){
 const reset=new Date(now);reset.setHours(4,0,0,0);
 if(reset<=now)reset.setDate(reset.getDate()+1);
 return reset;
}

export function dailyKey(now=new Date()){
 const local=new Date(now);
 if(local.getHours()<4)local.setDate(local.getDate()-1);
 return local.getFullYear()+'-'+String(local.getMonth()+1).padStart(2,'0')+'-'+String(local.getDate()).padStart(2,'0');
}

// A day-seeded shuffle is stable on refresh and in separate tabs. Fixing the
// resulting offer IDs on the first write also protects saves from catalog order changes.
function shuffled(day,excluded){
 let seed=2166136261;
 for(const char of 'noctaris:garrett:'+day)seed=Math.imul(seed^char.charCodeAt(0),16777619)>>>0;
 if(!seed)seed=1;
 const pool=ids.filter(id=>!excluded.includes(id));
 for(let i=pool.length-1;i>0;i--){
  seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;
  const j=(seed>>>0)%(i+1);
  [pool[i],pool[j]]=[pool[j],pool[i]];
 }
 return pool;
}

function readBoard(old,ctx,state){
 const legacy=ctx.legacy&&!Array.isArray(old.offers)&&oldCollect.includes(old.collect)&&oldHunt.includes(old.hunt);
 const offered=legacy?[old.collect,old.hunt]:taskIds(ctx,old.offers).filter(id=>ctx.eligible(state,id)).slice(0,DAILY_OFFER_COUNT);
 const claimed=taskIds(ctx,old.claimed);
 const accepted=taskIds(ctx,old.accepted).filter(id=>ctx.eligible(state,id));
 // Old implicit boards had no explicit acceptance marker for started hunts.
 if(legacy&&!Array.isArray(old.accepted)&&whole(old.huntCount)>0&&!claimed.includes(old.hunt))accepted.push(old.hunt);
 const active=accepted.filter(id=>!claimed.includes(id)).slice(0,DAILY_ACTIVE_LIMIT);
 const huntCounts={};
 for(const id of active){
  const task=ctx.catalog[id];if(task.type==='collect')continue;
  const n=legacy&&id===old.hunt?old.huntCount:old.huntCounts?.[id];
  huntCounts[id]=Math.min(task.need,whole(n));
 }
 return {offered,active,claimed,huntCounts};
}

export function dailyBoard(state,now=new Date(),ctx=defaultContext){
 if(!ctx.enabled(state))return null;
 const today=dailyKey(now),old=ctx.read(state);
 const normalized=validDay(old?.day)?readBoard(old,ctx,state):null;
 if(normalized&&old.day>=today){
  // A backward adjustment of the offline device clock cannot reopen claims.
  const day=old.day,{offered,active,claimed,huntCounts}=normalized;
  const carry=active.filter(id=>!offered.includes(id));
  const offers=[...offered,...dayOffers(ctx,state,day,[...offered,...carry,...claimed])].slice(0,DAILY_OFFER_COUNT);
  return {day,offers,accepted:[...active,...claimed],claimed,huntCounts};
 }
 const active=normalized?.active??[],huntCounts=normalized?.huntCounts??{};
 // Unclaimed quests keep their slots and progress over reset. They are never
 // drawn again on the same board, including after the carried quest is turned in.
 return {day:today,offers:dayOffers(ctx,state,today,active).slice(0,DAILY_OFFER_COUNT),accepted:active,claimed:[],huntCounts};
}

export function dailyEnemyQuestKey(enemy){
 const kind=enemy?.kind;
 if(kind==='blackWolf'||kind==='wolf')return 'wolf';
 if(kind==='boar')return 'boar';
 if(kind==='archer'||(kind==='bandit'&&enemy.sprite==='ranger'))return 'archer';
 if(kind==='bandit')return 'bandit';
 return null;
}

// Collect objectives reuse the existing campaign trophies and junk stacks;
// no quest-only loot, changed drop rates, or alternate inventory needed.
export function dailyCollectionCount(player,task){
 if(task?.type!=='collect')return 0;
 if(task.source!=='inventory')return whole(player?.lootPouch?.[task.key]);
 if(!Array.isArray(player?.inventory))return 0;
 return player.inventory.reduce((sum,item)=>item?.kind==='junk'&&item.id===task.key?Math.min(Number.MAX_SAFE_INTEGER,sum+whole(item.count)):sum,0);
}
export function isDailyBattleTask(task){
 const definition=typeof task?.id==='string'&&Object.hasOwn(DAILY_CATALOG,task.id)?DAILY_CATALOG[task.id]:null;
 return !!definition&&task.type===definition.type&&task.key===definition.key&&task.target===definition.target&&task.need===definition.need&&
  task.source===definition.source&&Number.isInteger(task.count)&&task.count>=0&&task.count<=definition.need;
}

export function dailyTasks(state,now=new Date(),ctx=defaultContext){
 const board=dailyBoard(state,now,ctx);if(!board)return [];
 const active=board.accepted.filter(id=>!board.claimed.includes(id));
 const offers=board.offers.filter(id=>!board.accepted.includes(id)&&!board.claimed.includes(id));
 const shown=offers.slice(0,DAILY_ACTIVE_LIMIT-active.length);
 return taskIds(ctx,[...board.offers,...active,...board.claimed]).map(id=>{
  const task=ctx.catalog[id],claimed=board.claimed.includes(id),accepted=board.accepted.includes(id);
  const count=claimed?task.need:!accepted?0:task.type==='collect'?dailyCollectionCount(state.player,task):whole(board.huntCounts[id]);
  const available=shown.includes(id);
  return {...task,id,claimed,accepted,available,offerable:available,count:Math.min(count,task.need),ready:accepted&&!claimed&&count>=task.need};
 });
}

export function acceptDailyQuest(state,id,now=new Date(),ctx=defaultContext){
 const board=dailyBoard(state,now,ctx);
 if(!board||!board.offers.includes(id))throw Error('Это поручение сейчас недоступно.');
 if(board.claimed.includes(id))throw Error('Награда уже получена.');
 if(board.accepted.includes(id))throw Error('Это поручение уже принято.');
 if(board.accepted.filter(key=>!board.claimed.includes(key)).length>=DAILY_ACTIVE_LIMIT)throw Error('В журнале уже три поручения. Сначала сдай одно из них Гаррету.');
 if(!dailyTasks(state,now,ctx).find(q=>q.id===id)?.available)throw Error(ctx.giver+' предложит это поручение позже.');
 return ctx.write(state,{...board,accepted:[...board.accepted,id]});
}

export function recordDailyKills(state,kills,now=new Date(),ctx=defaultContext){
 return recordDailyProgress(state,'hunt',key=>whole(kills?.[key]),now,ctx);
}
export function recordDailyProgress(state,type,count,now=new Date(),ctx=defaultContext){
 const board=dailyBoard(state,now,ctx);if(!board)return state;
 const huntCounts={...board.huntCounts};
 for(const id of board.accepted){
  const goal=ctx.catalog[id];
  if(goal.type===type&&!board.claimed.includes(id))huntCounts[id]=Math.min(goal.need,whole(huntCounts[id])+whole(count(goal.key)));
 }
 return ctx.write(state,{...board,huntCounts});
}

function rollEquipment(player,rng){
 const quality=rng()<.2?'rare':'uncommon',options={level:Math.max(1,whole(player.level)),quality,rng};
 for(let attempt=0;attempt<12;attempt++){
  const item=generateCurrentEquipment(options);
  if(!equipRestriction(item,{classId:player.class,level:options.level}))return item;
 }
 return generateCurrentEquipment({...options,slot:'ring'});
}

function turnInCollect(player,task){
 if(task.source!=='inventory'){
  player.lootPouch[task.key]-=task.need;
  return;
 }
 let remaining=task.need;
 player.inventory=player.inventory.flatMap(item=>{
  if(!remaining||item?.kind!=='junk'||item.id!==task.key||!whole(item.count))return [item];
  const used=Math.min(remaining,item.count);remaining-=used;
  return used===item.count?[]:[{...item,count:item.count-used}];
 });
}

// Balance and the claim marker move together in one returned snapshot.
export function claimDailyQuest(state,id,{now=new Date(),rng=Math.random,createReward=rollEquipment,ctx=defaultContext}={}){
 const board=dailyBoard(state,now,ctx),task=dailyTasks(state,now,ctx).find(q=>q.id===id);
 if(!task?.ready)throw Error(task?.claimed?'Награда уже получена.':task?.accepted?'Условия поручения ещё не выполнены.':'Сначала прими поручение. Его выдаёт '+ctx.giver+'.');
 const source=state.player,player=structuredClone(source);
 const reward=createReward(player,rng,task,board);
 if(!reward?.id||!reward?.name)throw Error('Не удалось подготовить предмет награды.');
 const progress=xpProgress(player,task.xp),{after,gained}=progress;
 player.level=after.level;player.xp=after.xp;player.xpToNext=after.next;
 if(gained){
  const stats=globalThis.NoctarisStats,cls=stats.CLASSES[player.class];
  player.baseHp=(Number.isFinite(player.baseHp)?player.baseHp:cls.baseHp)+10*gained;
  player.baseAtk=(Number.isFinite(player.baseAtk)?player.baseAtk:cls.baseAtk)+2*gained;
  player.talentPoints=whole(player.talentPoints)+gained;
  Object.assign(player,stats.calculateStats(player));
  player.hp=Math.min(player.maxHp,source.hp+20*gained);
 }
 if(task.type==='collect')turnInCollect(player,task);
 player.gold=whole(player.gold)+task.gold;
 if(!(player.inventory??=[]).some(item=>item.id===reward.id))player.inventory.push(reward);
 return {state:ctx.write({...state,player},{...board,claimed:[...board.claimed,id]}),reward,task,progress};
}
