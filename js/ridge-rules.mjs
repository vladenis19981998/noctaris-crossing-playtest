import {RAVEN_REGION,RAVEN_ROAD,RAVEN_VILLAGE,RAVEN_CEMETERY,RAVEN_CHAPEL,RAVEN_HOSPITAL,RAVEN_WARDS,RAVEN_BRIDGE,RAVEN_NODES,RAVEN_ENEMIES,isRavenNode,ravenSide} from './raven-content.mjs?v=bridge-1';
export {RAVEN_REGION,RAVEN_ROAD,RAVEN_VILLAGE,RAVEN_CEMETERY,RAVEN_CHAPEL,RAVEN_HOSPITAL,RAVEN_WARDS,RAVEN_BRIDGE,RAVEN_NODES,isRavenNode,ravenSide};
/** Chapter III campaign and Chapter IV Raven Hills continuation. */
export const REGION='Грозовой Кряж';
export const CHAPTER='Дорога до зимы';
const freeze=o=>{for(const x of Object.values(o||{}))if(x&&typeof x==='object'&&!Object.isFrozen(x))freeze(x);return Object.freeze(o);};
const beat=(title,enemies,intro)=>({title,enemies,...intro&&{intro}});
const node=(id,name,level,point,after,intro,outro,waves,hub=false)=>({id,name,level,point,after,arena:id,intro,outro,waves,hub});
const speech=(who,text)=>({who,text});
export const FIELD_OBJECTIVES=freeze({
 [RAVEN_CEMETERY]:{kind:'raven-ledger',verb:'Осмотреть книгу',working:'Читаю записи',done:'Записи могильщика найдены',goal:'Кладбище · доберись до склепа',hint:'За сторожем склепа осталась книга. Осмотри её после боя.',mapDone:'В книге нашли записи о докторе Северине.',before:'raven-ledger-closed',after:'raven-ledger-open'},
 'ice-lake':{kind:'convoy',verb:'Закрепить груз',working:'Закрепляю груз',done:'Зерно собрано для посёлка',goal:'Обоз · отбей сани',hint:'После боя закрепи мешки с зерном на санях.',mapDone:'Обоз доставлен: у Угольного Очага снова есть зерно.',before:'convoy-loose',after:'convoy-tied'},
 'old-mine':{kind:'mine-exit',verb:'Открыть штольню',working:'Поднимаю решётку',done:'Выход для рудокопов открыт',goal:'Штольня · расчисти проход',hint:'После боя подними решётку: рудокопы ждут за ней.',mapDone:'Рудокопы вернулись в посёлок и показали дозору путь к башне.',before:'gate-fixed',after:'gate-open'}
});
export const fieldObjective=id=>Object.hasOwn(FIELD_OBJECTIVES,id)?FIELD_OBJECTIVES[id]:null;
export function fieldReady(run,wave,enemy){
 if(!fieldObjective(run?.nodeId))return false;
 const waves=CAMPAIGN_NODES.find(n=>n.id===run.nodeId).waves;
 return wave===waves.length-1&&enemy===waves[wave].enemies.length;
}
export const SIGNAL_NODE='watchtower';
// World action lives on the last already-existing wave (no extra fight or reward).
export const signalReady=(run,wave,enemy)=>run?.nodeId===SIGNAL_NODE&&
  wave===NODES.find(n=>n.id===SIGNAL_NODE).waves.length-1&&
  enemy===NODES.find(n=>n.id===SIGNAL_NODE).waves[wave].enemies.length;
export const ENEMIES=freeze({
 wolf:{name:'Кряжевый волк',folk:'wolf',role:'quick',level:20},
 bear:{name:'Горный медведь',folk:'bear',role:'heavy',level:21},
 orcSkirmisher:{name:'Орк-налётчик',folk:'orc',role:'flurry',level:22},
 orcCommander:{name:'Рагар, орочий командир',folk:'orc',role:'elite',level:24},
 ogreMiner:{name:'Огр из каменоломни',folk:'ogre',role:'stagger',level:25},
 ogreChief:{name:'Урграм Камнелом',folk:'ogre',role:'boss',level:29},
 ...RAVEN_ENEMIES
});
export const NODES=freeze([
 node('frost-entry','Морозный тракт',20,[17.4,84.6],[],
  [speech('Дорна','В Топях осталась сырая осень, а у нас уже первый снег. Волки гонят путников с тракта. Доберись до Угольного Очага: там и отогреешься, и узнаешь, кому помочь.')],
  [speech('Герой','На тракте были не только волки. Я встретил орка.'),speech('Дорна','Значит, налётчики уже добрались до перевала. Иди в Угольный Очаг. Нам нужна помощь.')],
  [beat('Подъём из долины',['wolf','wolf']),beat('Следы у ели',['bear','wolf']),beat('Последний подъём',['wolf','orcSkirmisher'])]),
 node('ember-hold','Угольный Очаг',21,[35.3,65.7],['frost-entry'],
  [speech('Дорна','Орки перехватывают обозы на озере, огры заняли выработки. Их кланы действуют вместе: без тракта и руды мы зиму не переживём.'),speech('Торвин','Я держу кузню для дозора. Припасы тащили через озеро, а рудокопы остались в штольне. Помоги и тем, и другим: без их рук башню не вернуть.')],
  [speech('Герой','Сначала вернём обоз и выведем людей из шахты.')],[],true),
 node('ice-lake','Замёрзшее озеро',23,[74.1,73.7],['ember-hold'],
  [speech('Дорна','Наш последний обоз стоит у озера. Рагар ждал, пока мы бросим припасы и уйдём обратно к кузне. Верни возниц и мешки с зерном.')],
  [speech('Герой','Рагар повержен. Возницы живы, зерно у нас.'),speech('Дорна','Хорошая весть. Теперь посёлок переживёт зиму. Осталось вернуть башню.')],
  [beat('Заснеженный берег',['wolf','orcSkirmisher']),beat('Брошенные сани',['orcSkirmisher','orcSkirmisher']),beat('Командир у обоза',['orcCommander'])]),
 node('old-mine','Старая штольня',24,[24.4,37.4],['ember-hold'],
  [speech('Торвин','Огры считают выработки своими. Но внутри остались наши рудокопы. Выведи их, а спор о руде пусть решают те, кто останется жив.')],
  [speech('Герой','Рудокопы свободны. Огры больше не держат выход.'),speech('Торвин','Слава предкам! Ребята знают старую тропу к башне. Покажут её дозору.')],
  [beat('Старый подъёмник',['ogreMiner','orcSkirmisher']),beat('Тёмная выработка',['ogreMiner','ogreMiner']),beat('Каменная клеть',['ogreMiner','orcSkirmisher'])]),
 node('watchtower','Сторожевая башня',27,[63.1,37.7],['ice-lake','old-mine'],
  [speech('Дорна','Проводник из штольни довёл дозор до башни. Припасов хватит, чтобы она снова работала. Но на лестнице ещё люди Рагара, а у сигнального огня сидит огр.')],
  [speech('Герой','Башня снова наша. Что дальше?'),speech('Дорна','Урграм держит Грозовые ворота. Пока он там, дорога на юг закрыта.')],
  [beat('Служебная тропа',['orcSkirmisher','ogreMiner']),beat('Каменный двор',['ogreMiner','orcSkirmisher']),beat('Сигнальная площадка',['ogreMiner'])]),
 node('storm-gate','Грозовые ворота',29,[82.9,18.9],['watchtower'],
  [speech('Дорна','Сними заставу Урграма, и первый обоз сможет пройти до оттепели.')],
  [speech('Герой','Урграм пал. Перевал свободен.'),speech('Дорна','Утром отправим первый обоз. Ты спас наш посёлок.'),speech('Торвин','Если держишь путь на юг, за перевалом лежит Вороний холм. Пусть дорога будет лёгкой.')],
  [beat('Замёрзшие ворота',['orcSkirmisher','ogreMiner']),beat('Ступени перевала',['ogreMiner','orcSkirmisher']),beat('Урграм на перевале',['ogreChief'],'Камнелом встал поперёк ворот. Следи за замахом: ударом по земле он оглушает на близкой дистанции.')])
]);
export const CAMPAIGN_NODES=freeze([...NODES,...RAVEN_NODES]);
export const NPCS=freeze([
 {id:'dorna',name:'Дорна, начальница дозора',point:[33,57],quests:['wolf-road','winter-grain','tower-watch']},
 {id:'torvin',name:'Торвин, кузнец',point:[46,60],quests:['mine-rescue','ogre-warning']},
 {id:'ember-forge',name:'Кузня Угольного Очага',point:[43,77],trade:true}
]);
export const QUESTS=freeze([
 {id:'wolf-road',name:'Волки у тракта',after:'ember-hold',type:'hunt',target:'wolf',nodes:['frost-entry'],need:4,reward:{xp:250,gold:55},text:'Очисти Морозный тракт от четырёх волков, чтобы дорога к посёлку стала безопаснее.'},
 {id:'winter-grain',name:'Последний обоз',after:'ember-hold',type:'completion',targets:['ice-lake'],need:1,reward:{xp:470,gold:95},text:'Отбей зимний обоз на Замёрзшем озере.'},
 {id:'mine-rescue',name:'Дорога из шахты',after:'ember-hold',type:'completion',targets:['old-mine'],need:1,reward:{xp:470,gold:95},text:'Выведи рудокопов из Старой штольни.'},
 {id:'ogre-warning',name:'Тяжёлые шаги',after:'old-mine',type:'hunt',target:'ogreMiner',nodes:['old-mine','watchtower','storm-gate'],need:3,reward:{xp:500,gold:105},text:'Победи трёх огров на тропах между карьером и перевалом.'},
 {id:'tower-watch',name:'Два пути к башне',after:'ember-hold',type:'completion',targets:['ice-lake','old-mine'],need:2,reward:{xp:560,gold:120},text:'Верни обоз и выведи рудокопов, чтобы дозор смог занять башню.'}
]);
const nodeBy=new Map(CAMPAIGN_NODES.map(n=>[n.id,n]));
const questBy=new Map(QUESTS.map(q=>[q.id,q]));
const stars=v=>Number.isInteger(v)&&v>=1&&v<=5;
const count=v=>Number.isSafeInteger(v)&&v>=0;
const plain=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
export function createProgress(){return {version:1,completed:[],stars:{},quests:{}};}
export function readProgress(value){
 if(!plain(value)||value.version!==1||!Array.isArray(value.completed)||!plain(value.stars)||!plain(value.quests))return null;
 const completed=[...value.completed];
 if(new Set(completed).size!==completed.length||!completed.every(id=>nodeBy.has(id)))return null;
 if(!completed.every(id=>nodeBy.get(id).after.every(k=>completed.includes(k))||
   id===RAVEN_CEMETERY&&completed.includes('storm-gate')))return null;
 const battles=completed.filter(id=>!nodeBy.get(id).hub);
 if(Object.keys(value.stars).length!==battles.length||!battles.every(id=>stars(value.stars[id])))return null;
 const quests={};
 for(const [id,q] of Object.entries(value.quests)){
  const def=questBy.get(id);
  if(!def||!completed.includes(def.after)||!plain(q)||!count(q.count)||q.count>def.need||typeof q.claimed!=='boolean'||q.claimed&&q.count!==def.need)return null;
  quests[id]={count:q.count,claimed:q.claimed};
 }
 return {version:1,completed,stars:Object.fromEntries(battles.map(id=>[id,value.stars[id]])),quests};
}
export function access(swampProgress){
 return Array.isArray(swampProgress?.completed)&&swampProgress.completed.includes('heart')
   ?{ok:true,reason:''}:{ok:false,reason:swampProgress&&swampProgress.storyVersion!==3?'Сначала заверши «Сердце топей».':'Сначала заверши локацию «Чёрный провал».'};
}
export function unlocked(raw,id){
 const p=readProgress(raw),n=nodeBy.get(id);
 return !!(p&&n&&n.after.every(key=>p.completed.includes(key)));
}
export function canEnter(raw,id,difficulty=1){
 const p=readProgress(raw),n=nodeBy.get(id);
 return !!(p&&n&&!n.hub&&unlocked(p,id)&&stars(difficulty)&&difficulty<=((p.stars[id]||0)+1));
}
export function mayResume(raw,id,difficulty=1){
 const p=readProgress(raw);
 return canEnter(raw,id,difficulty)||!!(p&&id===RAVEN_CEMETERY&&p.completed.includes('storm-gate')&&
   !unlocked(p,id)&&stars(difficulty)&&difficulty<=((p.stars[id]||0)+1));
}
function completionCount(p,q){return q.type==='completion'?q.targets.filter(id=>p.completed.includes(id)).length:0;}
export function visitHub(raw,id){
 const p=readProgress(raw),n=nodeBy.get(id);
 if(!p||!n?.hub||!unlocked(p,id)||p.completed.includes(id))return null;
 p.completed.push(id);return p;
}
export function complete(raw,id,difficulty,{resume=false}={}){
 if(!(resume?mayResume(raw,id,difficulty):canEnter(raw,id,difficulty)))return null;
 const p=readProgress(raw);
 if(!p.completed.includes(id))p.completed.push(id);
 p.stars[id]=Math.max(p.stars[id]||0,difficulty);
 for(const q of QUESTS)if(q.type==='completion'&&p.quests[q.id]&&!p.quests[q.id].claimed)p.quests[q.id].count=completionCount(p,q);
 return p;
}
export function acceptQuest(raw,id){
 const p=readProgress(raw),q=questBy.get(id);
 if(!p||!q||!p.completed.includes(q.after)||p.quests[id])return null;
 p.quests[id]={count:completionCount(p,q),claimed:false};
 return p;
}
export function recordKills(raw,kills,nodeId){
 const p=readProgress(raw);
 if(!p||!plain(kills))return null;
 for(const q of QUESTS){
  const progress=p.quests[q.id],n=kills[q.target];
  if(q.type==='hunt'&&q.nodes.includes(nodeId)&&progress&&!progress.claimed&&count(n))progress.count=Math.min(q.need,progress.count+n);
 }
 return p;
}
export function claimQuest(raw,id){
 const p=readProgress(raw),q=questBy.get(id),progress=p?.quests[id];
 if(!p||!q||!progress||progress.claimed||progress.count!==q.need)return null;
 progress.claimed=true;
 return {progress:p,reward:{...q.reward}};
}
export function storyFinished(raw){return readProgress(raw)?.completed.includes('storm-gate')===true;}
