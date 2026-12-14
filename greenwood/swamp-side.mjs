/* Chapter II side jobs, roaming sites and the permanent market.
 * Uses the same campaign inventory, XP and trade engine as Greenwood; all
 * chapter-specific ledgers live in state.swamp.side. */
import '../js/swamp-side-combat.js?v=swamp-story-3';
import {dailyKey,dailyResetAt,dailyBoard,dailyTasks,acceptDailyQuest,recordDailyProgress,claimDailyQuest} from './daily-quests.mjs?v=rc3';
import {equipmentPrice,merchantOffers,merchantSales,merchantTrade} from './merchant.mjs';
import {generateEquipment} from './item-generator.mjs';
import {CLASSES,equipRestriction} from './item-rules.mjs';

export const SWAMP_ACTIVE_LIMIT=3,SWAMP_DAILY_OFFERS=6,SWAMP_RESTOCK_INTERVAL=5;
export {dailyKey as swampDayKey,dailyResetAt as swampResetAt};
const whole=n=>Number.isSafeInteger(n)&&n>=0?n:0;
const record=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
const unique=v=>[...new Set(v)];
const clone=x=>structuredClone(x);
const route=()=>globalThis.NoctarisSwamp;
const validId=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,80}$/.test(x);
const town=s=>Array.isArray(s?.completed)&&s.completed.includes(7)&&CLASSES[s?.player?.class];
const chapter=s=>s?.swamp?.progress;
const side=s=>s?.swamp?.side?.version===1?s.swamp.side:{version:1};
const update=(s,change)=>({...s,swamp:{...s.swamp,side:{...side(s),...change}}});
function hash(key){let h=2166136261;for(const c of key)h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;return h||1;}
function rngOf(key){
 let h=hash(key);
 return ()=>{h^=h<<13;h^=h>>>17;h^=h<<5;return (h>>>0)/4294967296;};
}
function shuffle(seq,rng){
 const a=[...seq];for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;
}
const R=Object.freeze;
export const SWAMP_NPCS=R([
 R({id:'milena',name:'Милена Тростниковая',role:'quest',x:27,y:83,portrait:'Милена',greeting:'Я держу спасательную лодку у гати. Хочешь помочь вернуть людей по одному, пока вода не забрала остальных?'}),
 R({id:'ostap',name:'Дозорный Остап',role:'quest',x:58,y:77,portrait:'Остап',greeting:'На этих картах половина дорог нарисована летом. Зимой здесь ходят по крышам. Возьмёшь поручение — расскажу, куда ставить ногу.'}),
 R({id:'mara',name:'Мара, лодочная торговка',role:'merchant',x:48,y:87,portrait:'Мара',greeting:'Броня в промасленных мешках, зелья в запечатанных ящиках. Покупаю болотные находки, а продавцам верну вещь, пока она не ушла с лодки.'})
]);
const combat=globalThis.NoctarisSwampSideCombat;
export const {SWAMP_TROPHIES,SWAMP_OUTINGS}=combat;
const findSite=combat.findSite;
export const swampOutingNode=combat.outingNode;
export const SWAMP_MATERIALS=R({
 ...Object.fromEntries(Object.values(SWAMP_TROPHIES).map(x=>[x.key,x])),
 'swamp-reed':R({key:'swamp-reed',name:'Крепкий болотный тростник',price:2})
});
const job=(npc,title,description,thanks,type,key,target,place,need,gold,xp,after)=>R({
 npc,title,description,thanks,type,key,target,place,need,gold,xp,...(after?{after}:{})
});
export const SWAMP_JOBS=R({
 leeches:job('milena','Пиявки под настилом','Пиявки тянутся к доскам, как только я подвожу лодку. Расчисти ей путь.','Теперь я могу взять на борт тех, кто не доплыл бы сам.','hunt','swampLeech','Пиявки','Старая гать и болотные вылазки.',4,44,62),
 sacs:job('milena','Лекарство от вязкой воды','Приготовлю мазь для лодочников, если принесёшь мешочки болотных пиявок.','Запах неприятный, зато укусы больше не воспалятся.','collect','swamp-leech-sac','Мешочки пиявки','Обыщи пиявок после боя.',2,40,56),
 rags:job('milena','Метки возвращённых','По ткани с утопленников попробую узнать знаки пропавших лодочных артелей.','Здесь нашивка семьи с восточной стороны. Я передам им весть.','collect','swamp-drowned-rag','Вымокшие перевязи','Обыщи утопленников после боя.',2,46,65),
 reeds:job('milena','Сухая связка','Нужны стебли тростника, чтобы поднять груз над водой и не намочить лекарства.','Этой связки хватит на две перевозки. Оставшуюся смолу я заберу с собой.','collect','swamp-reed','Крепкий тростник','Из сундуков Старинной гати, плёса или посёлка и запасов вылазки.',3,49,67),
 ferry:job('milena','Окно для парома','Открой хотя бы один обходной путь на случай, если гать поднимет вода.','Паром уйдёт по твоему следу. Я отметила безопасный обход.','outing',null,'Болотная вылазка','Любая зелёная точка обхода на карте Топей.',1,71,92,'causeway'),
 drowned:job('ostap','Гать без засады','Утопленники не дают пройти носильщикам. Сними их засаду у настилов.','Носильщики уже тронулись. Сегодня они донесут пайки до домов.','hunt','swampDrowned','Утопленники','Настилы, низины и рыбацкие дворы.',4,48,70),
 witches:job('ostap','По следу огней','Фонари зажигаются сами? Нет, ведьмы приманивают людей к глубокой воде. Устрани двух.','Огни больше не меняют берега. Запишу, где их можно оставить.','hunt','swampBogWitch','Болотные ведьмы','Тихий плёс, посёлок или болотные вылазки.',2,55,78),
 threads:job('ostap','Узлы на воде','Принеси ведьмины нити. По способу перевязи узнаю, какие печати здесь вскрывали.','Смотри: две петли на одном узле. Так помечали вещи, предназначенные для перевозки.','collect','swamp-witch-thread','Ведьмины нити','Обыщи ведьм после боя.',2,51,74),
 guardians:job('ostap','Не оставлять караул','Сломай двух стражей трясины, чтобы прикрыть путь разведчикам.','Караул ослаблен. Теперь разведчики успеют заглянуть в боковые ходы.','hunt','swampGuardian','Стражи трясины','Каменные проходы или болотные вылазки.',2,60,83,'causeway'),
 seals:job('ostap','Каменные свидетельства','У стражей в броне остались осколки старых печатей. Нужны два неповреждённых.','Эти печати намного старше часовни. Я сохраню их до приезда архивиста.','collect','swamp-seal-fragment','Осколки печатей','Обыщи стражей или забери сундук часовни.',2,57,82,'causeway'),
 archerheads:job('milena','Наконечники над тростником','После обстрела нам надо понять, где лучники добирают стрелы. Принеси два их наконечника.','Эти стрелы наточены о камень с насыпи. Теперь знаю, где ждать следующую засаду.','collect','swamp-reed-arrowhead','Тростниковые наконечники','С тростниковых стрелков после боя.',2,55,74,'causeway'),
 herbs:job('milena','Связка топяных трав','Мне не хватает лекарственных трав, а ведьмы забрали последний запас. Верни один пучок.','Корни ещё свежие. Этого хватит, чтобы снять жар у переправившихся.','collect','swamp-herb-bundle','Пучок болотных трав','Обыщи болотную травницу.',1,50,68,'causeway'),
 shells:job('ostap','Чешуя на переправе','Панцирники укрывают лучников у проходов. Повреди их строй, прежде чем дозор выйдет на настил.','Лучникам больше не за кем укрыться. Носильщики смогут пройти низом.','hunt','swampShellguard','Панцирники','Проходы к утонувшему посёлку и обходные тропы.',2,64,88,'causeway'),
 stalkers:job('ostap','След в осоке','Ловчие исчезают между шагами. Устрани двух, прежде чем они заметят наш обход.','Нашим больше не нужно пробираться по одному. Спасибо, что снял засаду.','hunt','swampReedStalker','Тростниковые ловчие','Тихий плёс и обходные болотные тропы.',2,67,90,'causeway'),
 patrol:job('ostap','Обход Вельморы','Пройди дозорную вылазку в стороне от большой дороги. Запасные тропы нужны на случай подмытой гати.','Пройденный обход нанёс на карту. Основной дозор прошлю по нему.','outing',null,'Дозорная вылазка','Любая активная болотная вылазка.',1,73,97,'causeway')
});
const QUESTS_V3=R({
 ...SWAMP_JOBS,
 reeds:{...SWAMP_JOBS.reeds,place:'Сундуки у дамбы, на гати и Ведьмином острове; запасы вылазки.'},
 leeches:job('milena','Клешни под настилом','Панцирные крабы подплывают к доскам, как только я подвожу лодку. Отгони их.','Лодка опять проходит под настилами.','hunt','swampArmoredCrab','Панцирные крабы','Дамба у деревни, Гать погасших огней и вылазки.',4,44,62),
 sacs:job('milena','Крепкая насадка','Принеси осколки клешней. Они пригодятся для ремонта лодочных крюков.','Насадки не разогнутся в сырости.','collect','swamp-crab-shell','Осколки клешней','Обыщи Панцирных крабов после боя.',2,40,56),
 rags:job('milena','Вымокшие перевязи','На перевязях утопленников могли сохраниться рыбацкие нашивки. Принеси их семьям.','Я передам нашивки тем, кто их узнает.','collect','swamp-drowned-rag','Вымокшие перевязи','Обыщи Утопленников после боя.',2,46,65),
 drowned:job('ostap','Гать без засады','Утопленники не дают пройти носильщикам. Сними их засаду у настилов.','Носильщики уже тронулись.','hunt','swampDrownedV3','Утопленники','Гать, низины и рыбацкие дворы.',4,48,70),
 witches:job('ostap','Не пускать к домам','Камышовые чучела подошли к домам. Устрани двух.','Теперь к домам можно подойти с дороги.','hunt','swampReedEffigy','Камышовые чучела','Гать погасших огней, Ведьмин остров и вылазки.',2,55,78),
 threads:job('ostap','Ремонт сетей','На чучелах остались мотки прочной бечёвки. Принеси два рыбакам.','Рыбаки смогут залатать сети.','collect','swamp-effigy-twine','Бечёвка чучела','Обыщи Камышовых чучел после боя.',2,51,74),
 guardians:job('ostap','Не дать обвалить мостки','Два голема топчутся возле дороги. Сгони их, пока они не переломали опоры.','Дорога выдержит ещё один обоз.','hunt','swampMudGolem','Болотные големы','Гать погасших огней, часовня и вылазки.',2,60,83,'causeway'),
 seals:job('ostap','Глина для ремонтников','Твёрдая глина с големов годится для ремонта печей. Принеси два комка.','Ремонтники просили передать спасибо.','collect','swamp-golem-clay','Комки зачарованной глины','Обыщи Болотных големов после боя.',2,57,82,'causeway'),
 archerheads:job('milena','Клыки для сапожника','Корневые клыки не ломаются в воде. Принеси пару для подошв болотных сапог.','С ними сапоги не будут скользить по настилу.','collect','swamp-root-tooth','Корневые клыки','Обыщи Корневых гончих после боя.',2,55,74,'causeway'),
 herbs:job('milena','Связка топяных трав','Знахарь у ведьмы забрал наш последний запас. Верни пучок лечебных трав.','Корни ещё свежие. Можно снять жар.','collect','swamp-herb-bundle','Пучок болотных трав','Обыщи Околдованного знахаря.',1,50,68,'causeway'),
 shells:job('ostap','Шипы на переправе','Крабы разогнали дозорных у настилов. Отгони хотя бы двух.','Носильщики пройдут низом.','hunt','swampArmoredCrab','Панцирные крабы','Дамба у деревни, гать и вылазки.',2,64,88,'causeway'),
 stalkers:job('ostap','След в осоке','Гончие выскакивают из камыша. Устрани двух, пока они не нашли нашу тропу.','Теперь дозор сможет ходить вдвоём, а не всей сменой.','hunt','swampRootHound','Корневые гончие','Гать погасших огней, Ведьмин остров и вылазки.',2,67,90,'causeway')
});
const story3=s=>route()?.storyVersion(chapter(s)||route().createProgress())===3;
const catalog=s=>story3(s)?QUESTS_V3:SWAMP_JOBS;
const jobIds=Object.keys(SWAMP_JOBS);
const eligible=(s,id)=>!catalog(s)[id].after||chapter(s)?.completed?.includes(catalog(s)[id].after);
function offers(s,day,excluded=[]){
 const live=jobIds.filter(id=>eligible(s,id)&&!excluded.includes(id));
 const order=shuffle(live,rngOf('noctaris:swamp-jobs:'+day));
 const c=catalog(s),a=order.filter(id=>c[id].npc==='milena'),b=order.filter(id=>c[id].npc==='ostap');
 return unique([a[0],b[0],a[1],b[1],...order].filter(Boolean));
}
// Reader/writer adapt the RC2 save's counts field without migrating or
// duplicating the progression engine. All operation checks are Greenwood's.
const swampDailyContext=s=>({
 catalog:catalog(s),enabled:town,eligible,offers,giver:'дозорный Топей',
 read:s=>{const b=side(s).board;return b?{...b,huntCounts:b.counts}:null;},
 write:(s,{huntCounts,...b})=>update(s,{board:{...b,counts:huntCounts}})
});
export function swampBoard(s,now=new Date()){
 const b=dailyBoard(s,now,swampDailyContext(s));
 if(!b)return null;
 const {huntCounts,...rest}=b;return {...rest,counts:huntCounts};
}
export const swampTasks=(s,now=new Date())=>dailyTasks(s,now,swampDailyContext(s));
export const acceptSwampQuest=(s,id,now=new Date())=>acceptDailyQuest(s,id,now,swampDailyContext(s));
function remember(s,type,key,match,now){
 const board=swampBoard(s,now);
 if(!board)return s;
 const old=side(s).receipts;
 const receipts=Array.isArray(old)?old.filter(x=>typeof x==='string'&&x.length<108):[];
 if(receipts.includes(key))return s;
 const credited=recordDailyProgress(s,type,key=>match({key})?1:0,now,swampDailyContext(s));
 // A full fight's 7–8 transitions fit well within this recent receipt window.
 // The parent additionally checks the authoritative run cursor and serial before forwarding.
 return update(credited,{receipts:[...receipts,key].slice(-160)});
}
export function recordSwampKill(s,{runId,waveIndex,enemyIndex,kind}={},now=new Date()){
 if(!validId(runId)||!Number.isInteger(waveIndex)||waveIndex<0||waveIndex>=3||
  !Number.isInteger(enemyIndex)||enemyIndex<0||enemyIndex>=4||!Object.hasOwn(SWAMP_TROPHIES,kind))return s;
 return remember(s,'hunt','kill-'+runId+'-'+waveIndex+'-'+enemyIndex,q=>q.key===kind,now);
}

const weaponFor=R({warrior:'sword',mage:'staff',rogue:'dagger',paladin:'hammer',berserker:'axe',hunter:'bow',priest:'staff',necromancer:'staff'});
const gearNames=R({weapon:'Оружие лодочной стражи',armor:'Куртка болотного дозора',boots:'Сапоги сухой тропы',back:'Плащ лодочника',hands:'Рукавицы гатника',neck:'Амулет тихого плёса',ring:'Кольцо Вельморы',offhand:'Щит дощатой гати'});
function newGear(p,{id,level,quality,slot,rng}){
 const cls=CLASSES[p.class],template={name:gearNames[slot],slot};
 if(slot==='weapon'){template.weaponType=weaponFor[p.class];template.hands=['staff','bow'].includes(template.weaponType)?2:1;}
 if(slot==='offhand')template.weaponType='shield';
 if(['armor','boots','hands'].includes(slot))template.armorType=cls.armor;
 return {...generateEquipment(template,{id,level,quality,rng}),kind:'equipment'};
}
function questAward(p,task,day){
 const id='swamp-job-'+day+'-'+task.id, rng=rngOf(id),quality=rng()<.20?'rare':'uncommon';
 const available=['weapon','armor','boots','neck','ring','back'];
 const it=newGear(p,{id:id+'-gear',level:clamp(whole(p.level),1,20),quality,slot:available[Math.floor(rng()*available.length)],rng});
 if(equipRestriction(it,{classId:p.class,level:p.level}))throw Error('Не удалось подготовить подходящую награду.');
 return {id,gold:task.gold,xp:task.xp,items:[it],materials:[]};
}
export function claimSwampQuest(s,id,now=new Date()){
 const result=claimDailyQuest(s,id,{now,ctx:swampDailyContext(s),createReward:(p,_,task,board)=>questAward(p,task,board.day).items[0]});
 const reward={id:result.reward.id.replace(/-gear$/, ''),gold:result.task.gold,xp:result.task.xp,items:[result.reward],materials:[]};
 return {...result,reward};
}

export function swampOutings(s){
 if(!town(s)||!chapter(s)?.completed?.includes('causeway'))return [];
 const saved=side(s).outings;
 const kept=Array.isArray(saved)?unique(saved.filter(id=>findSite(id))).slice(0,3):[];
 const salt=chapter(s)?.claimedRuns?.[0]||s.player.class;
 return unique([...kept,...shuffle(SWAMP_OUTINGS.map(x=>x.id),rngOf('swamp-outings:'+salt))]).slice(0,3).map(findSite);
}
export function createSwampOuting(s,id,{id:runId,seed}={}){
 const site=swampOutings(s).find(x=>x.id===id),api=route();
 if(!site||!api||!validId(runId)||(side(s).outingRuns||[]).includes(runId)||chapter(s)?.claimedRuns?.includes(runId))throw Error('Этот обход недоступен.');
 const run=api.readRun({version:api.VERSION,rosterVersion:api.storyVersion(chapter(s)),id:runId,nodeId:site.nodeId,stars:1,
  level:clamp(whole(s.player.level),1,20),seed,waveIndex:0,enemyIndex:0});
 if(!run)throw Error('Не удалось начать вылазку.');
 return {run,site};
}
export function recordSwampOuting(s,{runId,siteId}={},now=new Date()){
 if(!validId(runId)||!findSite(siteId)||swampOutings(s).every(x=>x.id!==siteId)||(side(s).outingRuns||[]).includes(runId))return s;
 const current=swampOutings(s).map(x=>x.id),unused=SWAMP_OUTINGS.filter(x=>!current.includes(x.id)),replacement=unused[hash('swamp-next:'+runId)%unused.length];
 const marked=remember(s,'outing','outing-'+runId,()=>true,now);
 return update(marked,{outings:current.map(id=>id===siteId?replacement.id:id),outingRuns:[...(side(marked).outingRuns||[]),runId]});
}
export function finishSwampOuting(s,run,id,now=new Date()){
 const api=route(),site=findSite(id),n=swampOutingNode(id,run);
 if(!n||!api?.readRun(run)||!api.isSuccessful(run)||run.stars!==1)return null;
 const next=recordSwampOuting(s,{runId:run.id,siteId:id},now);
 if(next===s)return null;
 return {state:next,site,reward:{id:'swamp-outing-'+run.id,gold:53,xp:74,items:[],
  materials:[{key:'swamp-reed',name:SWAMP_MATERIALS['swamp-reed'].name,amount:2}]}};
}

const slots=['weapon','armor','ring','boots','back','hands','neck'];
const restockMatch=s=>whole(chapter(s)?.claimedRuns?.length)+whole(side(s).outingRuns?.length);
const vendorState=s=>side(s).merchant;
const asGreenwood=s=>({...s,merchant:vendorState(s)});
const marketReady=s=>!!vendorState(s);
function offer(p,count,slot,level,quality,rng,permanent=false){
 const id=(permanent?'swamp-basic-':'swamp-stock-'+count+'-')+slot;
 const item=newGear(p,{id:'offer',slot,level,quality,rng});delete item.id;
 return {id,kind:'item',item,price:equipmentPrice(item),permanent};
}
export function ensureSwampMerchant(s,rng){
 if(!town(s))throw Error('Мара торгует только в открытых Туманных топях.');
 const old=vendorState(s),count=restockMatch(s),p=s.player;
 const level=clamp(whole(p.level),1,20);
 const common=['weapon','armor',...(['warrior','paladin'].includes(p.class)?['offhand']:[])];
 const basic=()=>common.map(slot=>offer(p,count,slot,level,'common',()=>.13,true));
 if(old?.version===2&&Number.isSafeInteger(old.since)&&old.since<=count&&count-old.since<SWAMP_RESTOCK_INTERVAL&&
    Array.isArray(old.stock)&&Array.isArray(old.buyback)){
  // Permanent, class-appropriate essentials follow the hero, independently
  // of the rotating market. Never restore purchased rotating items.
  const current=old.stock.filter(row=>row.id?.startsWith('swamp-basic-'));
  if(current.length===common.length&&common.every(slot=>current.some(row=>
    row.id==='swamp-basic-'+slot&&row.item?.level===level&&row.permanent&&
    !equipRestriction(row.item,{classId:p.class,level:p.level}))))return s;
  return update(s,{merchant:{...old,stock:[...old.stock.filter(row=>!row.id?.startsWith('swamp-basic-')),...basic()]}});
 }
 const random=rng||rngOf('swamp-market:'+p.class+':'+count),available=shuffle(slots,random);
 const stock=available.slice(0,6).map(slot=>{
  const roll=random(),quality=roll<.61?'common':roll<.88?'uncommon':'rare';
  const lvl=clamp(level+Math.floor(random()*3)-1,1,20);
  return offer(p,count,slot,lvl,quality,random);
 });
 // These offers are passed through Greenwood merchantTrade, including its
 // permanent and buyback handling. Stock remains in the Swamp save scope.
 stock.push(...basic());
 return update(s,{merchant:{version:2,since:count,stock,buyback:Array.isArray(old?.buyback)?clone(old.buyback):[]}});
}
export function swampMerchantOffers(s){
 return marketReady(s)?merchantOffers(asGreenwood(s)).filter(x=>x.kind==='supply'||x.id.startsWith('swamp-')):[];
}
export function swampMerchantSales(s){
 if(!marketReady(s))return [];
 const available=merchantSales(asGreenwood(s));
 for(const m of Object.values(SWAMP_MATERIALS)){
  const qty=whole(s.player.lootPouch?.[m.key]);
  if(qty>0)available.push({id:'material-'+m.key,kind:'material',key:m.key,name:m.name,price:m.price,qty});
 }
 return available;
}
export function swampMerchantBuyback(s){return Array.isArray(vendorState(s)?.buyback)?clone(vendorState(s).buyback):[];}
export function swampMerchantTrade(s,action,id,confirmed=false,idFactory){
 if(!marketReady(s))throw Error('Открой товары Мары.');
 if(action==='buy'&&!swampMerchantOffers(s).some(x=>x.id===id))throw Error('Товар недоступен.');
 if(action==='sell'&&typeof id==='string'&&id.startsWith('material-swamp-')){
  const row=swampMerchantSales(s).find(x=>x.id===id);
  if(!row)throw Error('Такого трофея нет в сумке.');
  const player=clone(s.player),m=clone(vendorState(s));
  const makeId=idFactory||(()=>globalThis.crypto.randomUUID());
  player.lootPouch[row.key]--;player.gold=whole(player.gold)+row.price;
  const buyback={id:'back-'+makeId(),kind:'material',key:row.key,name:row.name,price:row.price};
  m.buyback=[...m.buyback,buyback].slice(-20);
  return update({...s,player},{merchant:m});
 }
 const result=merchantTrade(asGreenwood(s),action,id,confirmed,idFactory);
 return update({...s,player:result.player},{merchant:result.merchant});
}
