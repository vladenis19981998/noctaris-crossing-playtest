import {chapterChain,acceptChapterTask,existingReward} from './swamp-story-chain.mjs?v=swamp-pilot-1';
import {setDialoguePortrait,dialogueSpeakerName} from './dialogue-portraits.mjs?v=ridge-1';
import {questMarkState,setMissionNumber} from './quest-map-markers.mjs?v=quest-rail-2';
import '../js/swamp-objectives.js?v=1';
import '../js/swamp-mill-rules.js?v=1';
import '../js/swamp-manor-rules.js?v=1';
import '../js/swamp-dungeons.js?v=1';
import {SWAMP_NPCS,swampTasks,swampOutings,createSwampOuting,finishSwampOuting,recordSwampKill,swampOutingNode} from './swamp-side.mjs?v=marsh-route-1';
import {xpProgress} from './run-results.mjs';
const el=(tag,txt)=>{const e=document.createElement(tag);if(txt!=null)e.textContent=txt;return e;};
const special={
 lookout:{name:'Топяной дозор',pos:[11,51],art:'tower'},
 fisher:{name:'Рыбачка',pos:[55,79],art:'village'},
 market:{name:'Лавка Эдмунда',pos:[27,84],art:'camp'},
 quests:{name:'Поручения топей',pos:[47.9,30.7],art:'castle'},
 tide:{name:'Третья волна тумана',pos:[44,36],art:'ambush'},
 bell:{name:'Колокол без эха',pos:[76,66],art:'ambush'}
};
const stagePositions=[[16.5,72.4],[33.1,54.7],[51.5,71.0],[70.6,40.1],[87.1,23.4]];
const markerPositions={mara:[13.1,43.5],ostap:[63,84],milena:[26,80]};
const routes=['M16.5 72.4 Q24 70 25 63 T33.1 54.7','M33.1 54.7 Q40 69 45 67 T51.5 71','M51.5 71 Q61 66 65 52 T70.6 40.1','M70.6 40.1 Q78 32 81 32 T87.1 23.4'];
const BASE={id:'reed-base',name:'Камышовая деревня',point:[15,78]};
const newPositions=[[24,65],[35,54],[55,74],[72,49],[89,23]];
const newRoutes=['M15 78 Q19 76 24 65','M24 65 Q31 59 32 54 T35 54','M35 54 Q38 56 41 63 T55 74','M55 74 Q59 63 65 60 T72 49','M72 49 Q80 41 84 36 T89 23'];
const newOutingPositions={'eel-bank':[13,35],'reed-bend':[34,84],'bell-reach':[38,24],'lantern-rack':[62,15],'rope-sheds':[68,79],'ferry-ruins':[79,61],'sunken-rafts':[89,80]};
// Existing quest IDs and objectives remain stable; only their town giver changes.
const storyGiver=Object.freeze({letter:'ostap',lamps:'ostap',survivors:'milena',tide:'ostap',bell:'milena'});
const villageQuestGivers=new Set(['milena','ostap']);
const questStatus={available:'Доступно',ready:'Можно забрать награду',claimed:'Выполнено',accepted:'Принято',locked:'Откроется позже'};
const speakers={letter:'Остап',lamps:'Рыбачка',survivors:'Рыбачка',tide:'Проводник',bell:'Рыбачка'};
const swArt=(key)=>'<span class="classic-map-art" data-map-art="'+key+'" aria-hidden="true"></span>';
const swMark=(key)=>'<span class="mark" aria-hidden="true"><span class="classic-map-status" data-map-status="'+key+'"></span></span>';
const action=(label,fn,id)=>{const b=el('button',label);b.type='button';if(id)b.id=id;b.onclick=fn;return b;};
const whole=v=>Number.isSafeInteger(v)&&v>=0?v:0;
const dice=()=>Array.from(crypto.getRandomValues(new Uint32Array(4)),n=>n.toString(16).padStart(8,'0')).join('');
function withReward(source,r){
 const p=structuredClone(source); const stats=globalThis.NoctarisStats,cls=stats.CLASSES[p.class];
 const {after,gained}=xpProgress(p,whole(r.xp));p.level=after.level;p.xp=after.xp;p.xpToNext=after.next;
 p.gold=whole(p.gold)+whole(r.gold);
 if(gained){p.baseHp=(p.baseHp||cls.baseHp)+10*gained;p.baseAtk=(p.baseAtk||cls.baseAtk)+2*gained;p.talentPoints=whole(p.talentPoints)+gained;}
 Object.assign(p,stats.calculateStats(p));stats.restoreCombatResources(p);
 p.lootPouch??={};p.inventory??=[];
 for(const m of r.materials||[])p.lootPouch[m.key]=whole(p.lootPouch[m.key])+whole(m.amount);
 for(const it of r.items||[])if(it.id&&!p.inventory.some(i=>i.id===it.id))p.inventory.push({...it,kind:'equipment'});
 return p;
}
function rewardText(r){
 const parts=[r.gold?''+r.gold+' зол.':null,r.xp?''+r.xp+' опыта':null];
 for(const m of r.materials||[])parts.push(m.name+' ×'+m.amount);
 for(const it of r.items||[])parts.push(it.name);
 return parts.filter(Boolean).join(' · ');
}
export function createSwampCampaign(host){
 const objectives=globalThis.NoctarisSwampObjectives;
 const api=globalThis.NoctarisSwamp, mill=globalThis.NoctarisSwampMill, manor=globalThis.NoctarisSwampManor, dungeons=globalThis.NoctarisSwampDungeons;
 let manorReady=false,checkingManor=false;
 let visible=false,selected=null,active=null;
 const nodes=(s=host.state())=>api.storyNodes(snow(s));
 const quests=(s=host.state())=>api.storyQuests(snow(s));
 function regularQuestMark(giver=null){
  return questMarkState(storyEntries().filter(q=>!giver||q.giver===giver));
 }

 const nodeBy=id=>nodes().find(n=>n.id===id);
 const newRoute=(s=host.state())=>api.storyVersion(snow(s))===3;
 const savedDungeon=s=>dungeons.get(s?.swamp?.outing);
 const ledger=(s,d)=>s?.swamp?.[dungeons.specs[d.ID].key];
 const savedRun=s=>{const route=savedDungeon(s);return (route||api).readRun(s?.swamp?.run);};
 const dungeonOnMap=(s,d)=>d===manor&&manorReady;
 const dungeonInJournal=(s,d)=>d===manor&&manorReady;
 const canLaunch=(s,d)=>d===manor&&manorReady;
 async function checkDungeonArt(d){
  try{
   const marker=dungeons.specs[d.ID].art;
   const response=await fetch('../assets/enemies/swamp/'+marker,{cache:'no-store'});
   return response.ok&&dungeons.validArt(d,await response.json());
  }catch{return false;}
 }
 async function refreshManor(){
  if(checkingManor||manorReady)return;
  checkingManor=true;
  try{if(await checkDungeonArt(manor)){manorReady=true;if(visible)host.update();}}
  finally{checkingManor=false;}
 }
 const npcBy=id=>SWAMP_NPCS.find(n=>n.id===id);
 const questSpeaker=id=>(newRoute()?npcBy(storyGiver[id])?.portrait:null)||speakers[id]||'Дозор у дамбы';
 function visitQuestGiver(id){
  if(!newRoute()||!villageQuestGivers.has(id))return;
  host.closeDetail(false);
  host.quests('garrett',id);
 }
 const mapPin=(kind,id)=>document.querySelector('#map [data-'+kind+'="'+id+'"]');
 const snow=s=>api.readProgress(s?.swamp?.progress)||api.createProgress();
 const access=s=>api.access({level:s?.player?.level,greenwoodCleared:(s?.completed||[]).includes(7)});
 function close(){visible=false;host.closeDetail(false);host.region(false);host.backButton()?.focus();}
 function error(message){host.notice('Туманные топи',message);}
 function commit(next){return host.persist(next);}
 function qChange(quest,claim){
  const s=host.state(),p=snow(s);
  try{
   if(claim){
    const result=api.claimQuest(p,quest.id,s.player.level);
    if(!result)throw Error('Условия награды пока не выполнены.');
    commit({...s,swamp:{...s.swamp,progress:result.progress},player:withReward(s.player,result.reward)});
    return [{text:'Награда: '+rewardText(result.reward)}];
   }
   const progress=api.acceptQuest(p,quest.id);if(!progress)throw Error('Задание уже принято или закрыто.');
   commit({...s,swamp:{...s.swamp,progress}});
   return [{text:'Задание принято. Цель отмечена в журнале.'}];
  }catch(e){return [{text:e.message}];}
 }
 function board(ids=quests().map(q=>q.id),giver=null){
  const p=snow(host.state());
  const go=()=>host.quests('journal');
  const d=sheet(giver?giver.name:'Журнал заданий','Туманные топи',giver?'Поручения':'Поручения региона');
  for(const q of quests().filter(q=>ids.includes(q.id))){
   const st=api.questState(p,q.id);
   const b=action(q.name,()=>questDialog(q,go)); b.className='swamp-journal-entry';
   b.append(el('small',questStatus[st]||questStatus.locked));d.body.append(b);
  }
  if(!d.body.childElementCount)d.body.append(el('p','Новых поручений пока нет.'));
  host.openDetail();
 }
 function storyEntries(){
  const p=snow(host.state());
  const s=host.state();
  const fresh=newRoute(s);
  const related=new Set(Object.values(existingReward));
  const chain=fresh?chapterChain(s.swamp,p).entries.filter(t=>t.status!=='locked').map(t=>({
   id:'chapter-'+t.id,name:t.name,status:t.status==='complete'?'claimed':t.status,story:true,giver:t.giver!=='direct'?t.giver:null,objective:{text:t.goal}
  })):[];
  const regular=quests(s).filter(q=>!fresh||!related.has(q.id)||['accepted','claimed'].includes(p.quests[q.id])).map(q=>({
   ...q,status:api.questState(p,q.id),...(fresh?{giver:storyGiver[q.id]}:{}),
   ...(fresh&&related.has(q.id)?{story:false,name:'Награда: '+q.name}:{}),
  }));
  return [...chain,...regular,
   ...[manor].filter(d=>d.open(p)&&dungeonInJournal(s,d)).map(d=>({...d.quest,status:d.status(p,ledger(s,d))}))];
 }
 function openStory(id,after=()=>host.quests('journal')){
  if(newRoute()&&id.startsWith('chapter-')){showChainTask(id.slice(8),after);return;}
  const dungeon=[manor].find(d=>d.QUEST_ID===id);if(dungeon){showDungeon(dungeon);return;}
  const q=quests().find(x=>x.id===id);if(q)questDialog(q,after);
 }
 function questDialog(q,after){
  const st=api.questState(snow(host.state()),q.id);
  host.closeDetail(false);
  host.pages(q.name,[{speaker:questSpeaker(q.id),text:q.summary},{text:q.objective?.text||''}],after,
   st==='available'||st==='ready'?{id:(st==='ready'?'swamp-claim-':'swamp-accept-')+q.id,label:st==='ready'?'Забрать награду':'Принять',lastPage:true,click:()=>{
    const feedback=qChange(q,st==='ready');host.replacePages(q.name,feedback,after);
   }}:null);
 }
 function npc(id){
  const n=npcBy(id);
  const speaker=n?.portrait||(id==='lookout'?'Остап':'Рыбачка');
  const newGreeting={milena:'Ведьма забрала души у отца и соседей. Они живы, но не просыпаются. Если ведьма успеет открыть портал, мы их не вернём.',
   ostap:'Ты на сухом берегу. Сперва расчисти дамбу, чтобы твари не дошли до домов. Потом иди по гати на Ведьмин остров.',
   lookout:'Посёлок просит помощи. Старая ведьма забрала души жителей. Найди Милену в Камышовой деревне.'};
  const text=(api.storyVersion(snow(host.state()))===3?newGreeting[id]:null)||n?.greeting||(id==='lookout'?'Два моих дозорных не вернулись с гати. Спроси у рыбачки, где она их видела.':'В низине стоят мои дома. Вода поднялась за ночь, а огни на плёсе гаснут один за другим.');
  const merchant=n?.role==='merchant';
  host.pages(n?.name||special[id].name,[{speaker,text},{speaker:'Герой',text:merchant?'Расскажи, чем помочь.':'За поручениями загляну к Дозору. Он слева от карты.'}],null,
   merchant?{label:'Торговать',lastPage:true,click:()=>{host.dismissPages();host.merchant();}}:
    newRoute()&&villageQuestGivers.has(id)?{label:'Задания',lastPage:true,click:()=>{host.dismissPages();visitQuestGiver(id);}}:null);
 }
 function outingDetail(site){
  const r=savedRun(host.state()),pending=host.state()?.swamp?.outing;
  const d=sheet(site.name,'Необязательная вылазка','Туманные топи');
  const preview=swampOutingNode(site.id,{rosterVersion:api.storyVersion(snow(host.state())),nodeId:site.nodeId});
  d.body.append(el('p',preview?.intro||site.description),el('p','Три волны. Опыт и добыча сохраняются. Сюжетный прогресс не меняется.'));
  if(!r||pending===site.id){const b=action(r?'Продолжить':'В бой',()=>launch(nodeBy(site.nodeId),r?.stars||1,site),'swamp-enter');b.className='primary';d.actions.append(b);}
  else d.body.append(el('p','Сначала закончи открытую вылазку.'));
  host.openDetail();
 }
 function sheet(title,context,eyebrow){
  const detail=document.getElementById('detail');const top=el('div');top.className='dialog-top';
  top.append(el('span',context),action('Закрыть ×',()=>host.closeDetail(),'location-close'));
  const heading=el('div');heading.className='info-head';
  const eyebrowEl=el('div',eyebrow);eyebrowEl.className='eyebrow';heading.append(eyebrowEl,el('h2',title));
  const body=el('div');body.className='info-body swamp-sheet-body';
  const actions=el('div');actions.className='actions';
  detail.replaceChildren(top,heading,body,actions);
  return {body,actions};
 }
 function acceptStoryTask(id){
  const s=host.state(),p=snow(s);
  if(!newRoute(s)||host.busy())return false;
  const accepted=acceptChapterTask(s.swamp,p,id);
  if(!accepted)return false;
  const reward=Object.hasOwn(existingReward,id)?existingReward[id]:null;
  try{
   commit({...s,swamp:{...accepted,progress:reward?api.acceptQuest(p,reward)||p:p}});
   return true;
  }catch(e){error(e.message);return false;}
 }
 function storyVoice(task,heroClass){
  const hero=task.giver==='direct',npc=npcBy(task.giver),speaker=hero?'Герой':npc?.portrait;
  const card=el('div');card.className='quest-voice';
  const picture=el('span');picture.className='dialogue-portrait quest-voice-portrait';picture.setAttribute('aria-hidden','true');
  setDialoguePortrait(picture,speaker,heroClass);
  const text=el('div');text.className='quest-voice-text';
  const name=el('strong',hero?dialogueSpeakerName(speaker,heroClass):npc?.name||speaker);
  name.className='quest-voice-name';
  const line=hero&&heroClass==='rogue'?task.brief.replace('Я одолел','Я одолела'):task.brief;
  text.append(name,el('p',line));card.append(picture,text);return card;
 }
 function showChainTask(id,back=showBase){
  const s=host.state(),p=snow(s);
  const task=chapterChain(s.swamp,p).entries.find(t=>t.id===id);
  if(!task)return;
  const rank=nodes(s).findIndex(n=>n.id===id)+1;
  const d=sheet(task.name,'Сюжет Топей · '+rank+'/'+nodes(s).length,
   task.status==='complete'?'Выполнено':task.status==='accepted'?'В процессе':'Сюжетное задание');
  d.body.append(storyVoice(task,s.player?.class),el('p',task.goal));
  d.actions.append(action('Назад',()=>{host.closeDetail(false);back();}));
  const enter=()=>showNode(nodeBy(id));
  if(task.status==='available'){
   const b=action('К месту задания',()=>enter(),'swamp-chain-accept');b.className='primary';d.actions.append(b);
  }else if(task.status==='accepted'){
   const b=action('К месту задания',enter,'swamp-chain-location');b.className='primary';d.actions.append(b);
  }
  host.openDetail();
 }
 function showBase(){
  if(!newRoute())return;
  selected=BASE.id;host.update();mapPin('swamp-base',BASE.id)?.focus();
  const s=host.state(),p=snow(s),pending=savedRun(s);
  const completed=p.completed.includes('heart');
  const d=sheet(BASE.name,'Безопасное место · Туманные топи','База героя');
  d.body.append(el('p',completed?'Люди очнулись и вернулись к своим делам. Милена, Остап и Мара ещё в деревне.':
   'Милена привела тебя в деревню: ведьма украла души жителей. Поговори с ней, собери припасы у Мары и помоги Остапу расчистить путь.'));
  if(host.visitHub)d.actions.append(action('Войти в деревню',()=>host.visitHub(BASE.id,BASE.name,showBase),'swamp-visit-base'));
  const fromBase=fn=>()=>{host.closeDetail(false);fn();};
  d.actions.append(action('Поговорить с Миленой',fromBase(()=>npc('milena'))),
   action('Поговорить с Остапом',fromBase(()=>npc('ostap'))),
   action('Лавка Мары',fromBase(()=>host.merchant())),
   action('Поручения',fromBase(()=>host.quests('journal'))));
  const next=nodes(s).find(n=>n.id===pending?.nodeId)||nodes(s).find(n=>!p.completed.includes(n.id));
  const b=pending&&savedDungeon(s)
   ?action('Продолжить подземелье',()=>showDungeon(savedDungeon(s)))
   :next?action(pending?'Продолжить вылазку':'Сюжет Топей',()=>pending?showNode(next):showNode(next)):null;
  if(b){b.className='primary';d.actions.append(b);}
  host.openDetail();
 }
 function showDungeon(dungeon){
  const s=host.state(),p=snow(s),data=ledger(s,dungeon),status=dungeon.status(p,data),run=savedRun(s);
  if(!dungeon.open(p)||!dungeonInJournal(s,dungeon))return;
  const descriptor=dungeons.specs[dungeon.ID],key=descriptor.key;
  const d=sheet(dungeon.TITLE,'Подземелье · '+dungeon.node.waves.length+' зала','Туманные топи · необязательно');
  d.body.append(el('p',dungeon.quest.summary),el('p',dungeon.quest.objective.text));
  const jobs=el('h3',dungeon.quest.name);d.body.append(jobs,el('p',questStatus[status]||'Доступно'));
  const rooms=el('ol');
  for(const w of dungeon.node.waves)rooms.append(el('li',w.title+' · '+w.enemies.map(enemy=>enemy.name).join(', ')));
  d.body.append(rooms);
  const mutate=(mode)=>{
   const fresh=host.state(),progress=snow(fresh);
   try{
    if(host.busy())return;
    if(mode==='accept'){
     if(!canLaunch(fresh,dungeon))return;
     const change=dungeon.accept(progress,ledger(fresh,dungeon));if(!change)return;
     commit({...fresh,swamp:{...fresh.swamp,[key]:change}});
    }else{
     const result=dungeon.claim(progress,ledger(fresh,dungeon),fresh.player.level);if(!result)return;
     commit({...fresh,swamp:{...fresh.swamp,[key]:result.ledger},player:withReward(fresh.player,result.reward)});
     host.closeDetail(false);host.notice(descriptor.reward,rewardText(result.reward),()=>showDungeon(dungeon));return;
    }
    showDungeon(dungeon);
   }catch(e){error(e.message);}
  };
  if(status==='available'&&canLaunch(s,dungeon))d.actions.append(action('Принять поручение',()=>mutate('accept'),'swamp-'+key+'-accept'));
  if(status==='ready')d.actions.append(action('Забрать награду',()=>mutate('claim'),'swamp-'+key+'-claim'));
  if(status!=='available'&&status!=='locked'&&canLaunch(s,dungeon)){
   if(run&&savedDungeon(s)!==dungeon)d.body.append(el('p','Сначала закончи текущую вылазку Топей.'));
   else{
    const b=action(run?'Продолжить':status==='ready'||status==='claimed'?'Пройти повторно':descriptor.button,()=>launchDungeon(dungeon,b),'swamp-'+key+'-enter');
    b.className='primary';d.actions.append(b);
   }
  }
  if(dungeon===mill&&manorReady&&status==='claimed'&&!canLaunch(s,mill))
   d.body.append(el('p','Прежнее подземелье. Поручение и выданная награда сохранены в журнале.'));
  host.openDetail();
 }
 async function launchDungeon(dungeon,button){
  const before=host.state(),snapshot=host.raw(),prior=savedRun(before),p=snow(before),data=ledger(before,dungeon);
  if(!dungeon.open(p)||!data?.quest||!canLaunch(before,dungeon)||host.busy()||(prior&&savedDungeon(before)!==dungeon))return;
  button.disabled=true;
  const old=button.textContent;button.textContent='Подготовка…';
  try{
   if(!await checkDungeonArt(dungeon))throw Error(dungeon===mill?
    'Мельница появится, когда будут готовы её арены и спрайты двух боссов.':
    'Усадьба откроется, когда будут готовы её арены и спрайты.');
   if(host.raw()!==snapshot||host.busy()||!button.isConnected)return;
   const previous=before.swamp||{},r=prior||dungeon.createRun({progress:p,ledger:data,level:before.player.level,seed:crypto.getRandomValues(new Uint32Array(1))[0],id:dice()});
   const saved=commit({...before,swamp:{...previous,run:r,outing:dungeon.ID,serial:prior?whole(previous.serial):0,checkpoint:prior?previous.checkpoint:null}});
   host.closeDetail(false);active={token:dice(),snapshot:saved};
   host.start({token:active.token,nodeId:r.nodeId,title:dungeon.TITLE,stars:r.stars});
  }catch(e){error(e.message);}
  finally{button.disabled=false;button.textContent=old;}
 }
 function messageFromDetail(title,pages,back){
  host.closeDetail(false);host.pages(title,pages,back);
 }
 function drawDetail(){
  const s=host.state(),p=snow(s),n=nodeBy(selected);
  if(!n)return;
  const a=api.nodeAccess(p,n.id,1),cleared=p.completed.includes(n.id);
  const current=newRoute(s)?chapterChain(s.swamp,p):null;
  const needTask=false;
  const d=sheet(n.name,'Локация · '+(nodes(s).indexOf(n)+1)+'/'+nodes(s).length,cleared?'Пройдено':a.ok?'Сюжетное задание':'Закрыто');
  const facts=el('div','Ур. '+n.level+' · Волны: '+n.waves.length);facts.className='facts';
  const rating=el('div','★'.repeat(p.stars[n.id]||0)+'☆'.repeat(5-(p.stars[n.id]||0)));rating.className='campaign-stars';
  const task=current?.active?.id===n.id?current.active:null;
  const legacy=savedRun(s);
  const oldTask=legacy?.nodeId===n.id&&!s.swamp?.outing&&!objectives.kind(legacy,s.swamp?.pilotRun)&&['causeway','fen'].includes(n.id);
  d.body.append(facts,rating);
  if(task&&a.ok&&!oldTask)d.body.append(storyVoice(task,s.player?.class),el('p',task.goal));
  else d.body.append(el('p',a.ok?(cleared?'Задание выполнено. Повторная вылазка приносит опыт, золото и добычу.':n.intro):a.reason));
  const pending=savedRun(s);
  if(pending){
   const rnode=nodeBy(pending.nodeId), outing=swampOutings(s).find(site=>site.id===s.swamp?.outing);d.body.append(el('p','Незавершённая вылазка: '+(savedDungeon(s)?.TITLE||outing?.name||rnode.name)+'.'));
   d.actions.append(action('Завершить вылазку',()=>{
    if(!confirm('Завершить вылазку? Уже сохранённые опыт и золото останутся.'))return;
    try{commit({...s,swamp:{...s.swamp,run:null,checkpoint:null,serial:0,outing:null,pilotRun:null}});drawDetail();}catch(e){error(e.message);}
   }));
   const resume=action('Продолжить',()=>savedDungeon(s)?showDungeon(savedDungeon(s)):launch(rnode,pending.stars,outing),'swamp-enter');resume.className='primary';d.actions.append(resume);
  }else if(a.ok){
   const sel=el('select');sel.id='swamp-stars';sel.setAttribute('aria-label','Сложность');
   for(let i=1;i<=5&&api.nodeAccess(p,n.id,i).ok;i++){const opt=el('option',i+' ★');opt.value=i;sel.append(opt);}
   if(cleared)sel.value=String(sel.options.length);
   const diff=el('label','Сложность ');diff.className='campaign-difficulty';diff.append(sel);d.body.append(diff);
  }
  const back=()=>showNode(n);
  const names=[...new Set(n.waves.flatMap(w=>w.enemies).map(e=>e.title||e.name||e.kind))];
  d.actions.prepend(action('Противники',()=>messageFromDetail('Противники · '+n.name,[{text:names.join(' · ')}],back)),
   action('Диалог',()=>messageFromDetail(n.name,[{speaker:n.speaker||(n.id==='settlement'?'Рыбачка':n.id==='altar'?'Старая ведьма':'Остап'),text:cleared?n.outro:n.intro}],back)));
  if(!pending&&a.ok&&needTask){
   const b=action('Получить сюжетное задание',()=>showChainTask(n.id,()=>showNode(n)),'swamp-chain-task');
   b.className='primary';d.actions.append(b);
  }
  if(!pending&&a.ok&&!needTask){const b=action(cleared?'Пройти повторно':'В бой',()=>launch(n,Number(document.getElementById('swamp-stars').value)),'swamp-enter');b.className='primary';d.actions.append(b);}
 }
 function showNode(n){if(!n)return;selected=n.id;host.update();mapPin('swamp-node',n.id)?.focus();drawDetail();host.openDetail();}
 function draw(){
  if(!visible)return;
  const s=host.state(),p=snow(s),pending=savedRun(s);
  const fresh=newRoute(s),baseSelected=fresh&&selected===BASE.id;
  selected=(baseSelected?BASE.id:nodeBy(selected)?.id)||pending?.nodeId||(fresh&&!p.completed.length?BASE.id:null)||nodes(s).find(n=>!p.completed.includes(n.id))?.id||nodes(s)[0].id;
  const map=document.getElementById('map'), roads=document.getElementById('roads');
  map.querySelectorAll('button.node').forEach(x=>x.remove());roads.replaceChildren();
  const pin=(pos,cls,label,contents,click)=>{
   const b=action('',click);b.className='node swamp-map-pin '+cls;b.style.left=pos[0]+'%';b.style.top=pos[1]+'%';b.title=label;
   b.setAttribute('aria-label',label);b.innerHTML='<span class="disc">'+contents+'</span>';
   const cap=el('span',label.split(' · ')[0]);cap.className='swamp-pin-caption';cap.setAttribute('aria-hidden','true');b.append(cap);map.append(b);return b;
  };
  const roadNodes=fresh?nodes(s):nodes(s).slice(1);
  roadNodes.forEach((n,i)=>{
   const open=api.nodeAccess(p,n.id,1).ok;
   for(const [col,w] of [['#13180f',4],[open?'#f1cb78':'#a19a79',1.9]]){
    const line=document.createElementNS('http://www.w3.org/2000/svg','path');
    for(const [k,v] of Object.entries({d:(fresh?newRoutes:routes)[i],fill:'none',stroke:col,'stroke-width':w,'stroke-dasharray':'5 5','stroke-linecap':'round','vector-effect':'non-scaling-stroke',opacity:open?1:.7}))line.setAttribute(k,v);
    roads.append(line);
   }
  });
  if(fresh){
   const b=pin(BASE.point,'open swamp-base-pin',BASE.name+' · безопасная база',swArt('village'),showBase);
   b.dataset.swampBase=BASE.id;b.setAttribute('aria-pressed',String(selected===BASE.id));
  }
  nodes(s).forEach((n,i)=>{
   const open=api.nodeAccess(p,n.id,1).ok,done=p.completed.includes(n.id);
   const b=pin((fresh?newPositions:stagePositions)[i]||[n.x,n.y],(done?'done':open?'open':'locked')+(n.bossKind?' boss':''),n.name+' · '+(done?'пройдено':open?'доступно':'закрыто'),swMark(done?'check':open?'open':'lock'),()=>showNode(n));
   b.dataset.node=n.id;b.dataset.swampNode=n.id;b.setAttribute('aria-pressed',String(n.id===selected));setMissionNumber(b,i+1);
  });
  for(const dungeon of [manor]){
   if(!dungeon.open(p)||!dungeonOnMap(s,dungeon))continue;
   const key=dungeons.specs[dungeon.ID].key;
   const legacy=dungeon===mill&&manorReady;
   const position=fresh?(dungeon===manor?[55,24]:[78,84]):legacy?[82.6,79.7]:dungeon.POSITION;
   const road=fresh?(dungeon===manor?'M55 74 Q42 69 47 57 Q52 49 51 39 T55 24':'M55 74 Q64 78 78 84'):
    legacy?'M51.5 71 Q61 77 70 76 T82.6 79.7':'M51.5 71 Q56 68 57 62 T61.5 53.8';
   for(const [color,width] of [['#13180f',4],[legacy?'#9c8bab':'#bc9cde',1.8]]){
    const path=document.createElementNS('http://www.w3.org/2000/svg','path');
    for(const [k,v] of Object.entries({d:road,fill:'none',stroke:color,'stroke-width':width,'stroke-dasharray':'3 4','vector-effect':'non-scaling-stroke'}))path.setAttribute(k,v);
    roads.append(path);
   }
   const done=(ledger(s,dungeon)?.clears||0)>0,pending=savedDungeon(s)===dungeon&&!!savedRun(s);
   const b=pin(position,'dungeon open',dungeon.TITLE+' · '+(pending?'продолжить':done?'пройдено':'подземелье'),swArt('castle')+swMark(done?'check':'open'),()=>showDungeon(dungeon));
   b.dataset.swampMarker=dungeon.ID;b.dataset.markerType='dungeon';b.id='swamp-'+key+'-pin';
  }
  for(const n of fresh?[]:SWAMP_NPCS){
   const b=pin(markerPositions[n.id]||[n.x,n.y],n.role==='merchant'?'swamp-merchant':'swamp-npc',n.name,
    swArt(n.role==='merchant'?'camp':'village')+'<span class="swamp-map-portrait" data-swamp-portrait="'+n.id+'" aria-hidden="true"></span>',()=>{b.focus();npc(n.id);});
   b.dataset.swampMarker=n.id;b.dataset.markerType=n.role==='merchant'?'merchant':'npc';
  }
  for(const site of swampOutings(s)){
   const b=pin((fresh&&newOutingPositions[site.id])||[site.x,site.y],'grind',site.name,swArt('ambush'),()=>outingDetail(site));
   b.dataset.swampMarker=site.id;b.dataset.markerType='event';
  }
  const n=nodeBy(selected);document.getElementById('selected-name').textContent=n?.name||BASE.name;
  document.getElementById('selected-meta').textContent=n?'Ур. '+n.level+' · '+(p.completed.includes(n.id)?(p.stars[n.id]||1)+'/5 ★':api.nodeAccess(p,n.id,1).ok?'Доступно':'Закрыто'):'Безопасная база · Припасы и поручения';
  document.getElementById('progress').textContent='Глава II · '+p.completed.length+'/'+nodes(s).length;
 }
 function open({focus=true}={}){
  const a=access(host.state());
  if(!a.ok&&!visible){error(a.reason||'Заверши Зеленолесье, чтобы открыть Топи.');return;}
  let s=host.state();
  if(s?.swamp?.outing===mill.ID){
   try{commit({...s,swamp:{...s.swamp,run:null,outing:null,checkpoint:null,pilotRun:null,serial:0}});s=host.state();}
   catch(e){error(e.message);return;}
  }
  const p=snow(s),fresh=newRoute(s),arrival=fresh&&!selected&&!p.completed.length&&!savedRun(s)&&focus;
  visible=true;host.region(true,{newRoute:fresh});
  if(manor.open(p))void refreshManor();
  if(arrival)showBase();
  else if(focus)(selected===BASE.id?mapPin('swamp-base',BASE.id):mapPin('swamp-node',selected))?.focus();
 }
 function selectedDetail(){if(selected===BASE.id)showBase();else showNode(nodeBy(selected));}
 function rail(id){if(id==='next')close();else if(id==='merchant')host.merchant();else if(id==='quests')host.quests('journal');else if(id==='garrett')host.quests('garrett');}
 function launch(node,stars,site=null){
  let s=host.state();if(!s||!access(s).ok||host.busy())return;
  if(savedDungeon(s)){showDungeon(savedDungeon(s));return;}
  const initial=chapterChain(s.swamp,snow(s));
  if(newRoute(s)&&!savedRun(s)&&!site&&initial.active?.id===node.id&&!initial.accepted){if(!acceptStoryTask(node.id))return;s=host.state();}
  const p=snow(s),previous=s.swamp||{},prior=api.readRun(previous.run);
  const seed=crypto.getRandomValues(new Uint32Array(1))[0], id=dice();
  let r=prior,outing=prior?previous.outing||null:site?.id||null;
  try{if(!r)r=outing?createSwampOuting(s,outing,{id,seed}).run:api.createRun({progress:p,nodeId:node.id,stars,level:s.player.level,seed,id});}
  catch(e){error(e.message);return;}
  if(!r)return;
  let snapshot;
  // Do not change the rules of an existing checkpoint, replay, or outing.
  const pilotRun=null;
  try{snapshot=commit({...s,swamp:{...previous,progress:p,run:r,outing,pilotRun,serial:prior?whole(previous.serial):0,checkpoint:prior?previous.checkpoint:null}});}
  catch(e){error(e.message);return;}
  host.closeDetail(false);active={token:dice(),snapshot};
  host.start({token:active.token,nodeId:r.nodeId,title:site?.name||node.name,stars:r.stars});
 }
 function receive(event,data){
  const s=host.state(),prior=savedRun(s);
  if(!active||active.token!==data.token||!prior)return;
  if(data.type==='noctaris:greenwood-ready'){
   event.source.postMessage({type:'noctaris:greenwood-start',token:active.token,node:data.node,difficulty:prior.stars,earnedStars:0,player:s.player,swamp:s.swamp,daily:swampTasks(s).filter(q=>q.accepted&&!q.claimed)},location.origin);
   return;
  }
  if(data.type!=='noctaris:swamp-progress')return;
  if(active.snapshot!==host.raw()){host.end();error('Другая вкладка изменила кампанию. Её сохранение не перезаписано.');return;}
  if(savedDungeon(s)){receiveDungeon(s,prior,data,savedDungeon(s));return;}
  const run=api.readRun(data.run), node=api.encounterNode(prior), outing=s.swamp.outing, outingNode=outing?swampOutingNode(outing,prior):null;
  const currentWave=outingNode?.waves[prior.waveIndex]||api.current(prior);
  if(!run||run.id!==prior.id||run.seed!==prior.seed||run.rosterVersion!==prior.rosterVersion||run.stars!==prior.stars||run.level!==prior.level||run.nodeId!==prior.nodeId||
   !['checkpoint','defeat','victory'].includes(data.outcome)||!Number.isSafeInteger(data.serial)||data.serial<=whole(s.swamp.serial)||
   run.waveIndex<prior.waveIndex||run.waveIndex>prior.waveIndex+1||
   (run.waveIndex===prior.waveIndex&&(run.enemyIndex<prior.enemyIndex||run.enemyIndex>prior.enemyIndex+1))||
   (run.waveIndex>prior.waveIndex&&(prior.enemyIndex!==currentWave?.enemies.length||run.enemyIndex!==0))||
   !objectives.permitsAdvance(prior,run,outing?null:objectives.kind(prior,s.swamp.pilotRun),data.checkpoint?.swampObjective?.stamp)||
   !host.valid(data.player)||data.player.class!==s.player.class)return;
  const ended=data.outcome!=='checkpoint', won=data.outcome==='victory';
  let next={...s,player:structuredClone(data.player)},progress=snow(s),result;
  if(run.waveIndex===prior.waveIndex&&run.enemyIndex===prior.enemyIndex+1){
   const kind=currentWave?.enemies[prior.enemyIndex]?.kind;
   if(kind)next=recordSwampKill(next,{runId:prior.id,waveIndex:prior.waveIndex,enemyIndex:prior.enemyIndex,kind});
  }
  if(won){
   if(outing){
    result=finishSwampOuting(next,run,outing);
    if(!result?.reward)return;
    next=result.state;
   }else{
    result=api.complete(progress,run);if(!result?.reward)return;progress=result.progress;
    // The portal is already opening: the hero receives the final objective on the spot.
    if(newRoute(s)&&result.first&&run.nodeId==='altar')progress=api.acceptQuest(progress,'survivors')||progress;
   }
   next={...next,player:withReward(next.player,result.reward)};
  }else{
   if(!api.current(run))return;
   globalThis.NoctarisStats.restoreCombatResources(next.player);
  }
  try{active.snapshot=commit({...next,swamp:{...next.swamp,progress,run:ended?null:run,outing:ended?null:outing,pilotRun:ended?null:s.swamp.pilotRun,serial:data.serial,checkpoint:ended?null:data.checkpoint}});}
  catch(e){host.end();error(e.message);return;}
  if(!ended)return;
  host.end();active=null;
  if(won){
   const follow=!outing&&newRoute(s)&&result.first?chapterChain(next.swamp,progress).active:null;
   const body=(outing?'Вылазка завершена. ':node.outro+' ')+'Награда: '+rewardText(result.reward);
   const continueStory=follow?()=>{open({focus:false});showNode(nodeBy(follow.id));}:open;
   const conversations={
    causeway:[{speaker:'Остап',text:'Твари отступили. Деревня пока в безопасности.'},{speaker:'Герой',text:'Пора искать ведьму. Как попасть на остров?'},{speaker:'Милена',text:'Иди по гати. Я видела, как ведьма ушла на остров.'}],
    fen:[{speaker:'Герой',text:'Слуги ведьмы повержены. Путь на остров открыт.'},{speaker:'Остап',text:'За двором знахаря есть мост к часовне. Ищи его.'}],
    settlement:[{speaker:'Герой',text:'Двор очищен. Путь к часовне свободен.'},{speaker:'Остап',text:'Не медли. Ведьма уже у алтаря.'}],
    altar:[{speaker:'Герой',text:'Ведьма повержена, но портал уже открыт. Нужно остановить Глухомора.'}],
    heart:[{speaker:'Милена',text:'Отец очнулся! И соседи тоже. Ты вернул их домой.'},{speaker:'Герой',text:'Берегите друг друга. Теперь деревня в безопасности.'}]
   };
   const dialogue=!outing&&newRoute(s)&&result.first?conversations[run.nodeId]:null;
   if(dialogue)host.pages(node.name,[...dialogue,{text:'Награда: '+rewardText(result.reward)}],continueStory);
   else host.notice(outing?(result.site?.name||'Вылазка завершена'):node.name,body,continueStory);
  }
  else host.notice('Вылазка завершена','Опыт и золото за побеждённых врагов сохранены. Сюжетная награда не выдана.',open);
 }
 function receiveDungeon(s,prior,data,dungeon){
  const run=dungeon.readRun(data.run),key=dungeons.specs[dungeon.ID].key;
  if(!run||!dungeon.transition(prior,run,data.outcome)||!Number.isSafeInteger(data.serial)||data.serial<=whole(s.swamp.serial)||
     !host.valid(data.player)||data.player.class!==s.player.class)return;
  const ended=data.outcome!=='checkpoint',won=data.outcome==='victory';
  let player=structuredClone(data.player),record=ledger(s,dungeon),reward;
  const firstClear=!record?.clears;
  if(won){
   const result=dungeon.complete(snow(s),record,run);if(!result)return;
   record=result.ledger;reward=result.reward;player=withReward(player,reward);
  }else if(ended)globalThis.NoctarisStats.restoreCombatResources(player);
  try{active.snapshot=commit({...s,player,swamp:{...s.swamp,[key]:record,run:ended?null:run,
   outing:ended?null:dungeon.ID,serial:data.serial,checkpoint:ended?null:data.checkpoint}});}
  catch(e){host.end();error(e.message);return;}
  if(ended){
   host.end();active=null;
   if(won){
    const dialogue=[{speaker:'Герой',text:'Проклятие усадьбы снято. Посыльный вышел живым.'},{speaker:'Милена',text:'Мы уже потеряли надежду его увидеть. Хорошо, что ты вернулся.'}];
    const rewardPage={text:'Награда за прохождение: '+rewardText(reward)};
    if(firstClear)host.pages(dungeon.TITLE,[...dialogue,rewardPage],()=>showDungeon(dungeon));
    else host.pages(dungeon.TITLE,[rewardPage],()=>showDungeon(dungeon));
   }
   else host.notice(dungeon.TITLE,'Бой завершён. Уже сохранённый опыт остаётся, награда за подземелье не выдана.',()=>showDungeon(dungeon));
  }
 }
 return {open,close,draw,rail,selectedDetail,receive,visit:npc,storyEntries,openStory,regularQuestMark,visible:()=>visible};
}
