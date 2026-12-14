import {setDialoguePortrait} from './dialogue-portraits.mjs?v=ridge-1';
import {questMarkState,setMissionNumber} from './quest-map-markers.mjs?v=quest-rail-2';
import {CHAPTER,CAMPAIGN_NODES as NODES,NPCS,QUESTS,ENEMIES,REGION,RAVEN_REGION,RAVEN_ROAD,RAVEN_VILLAGE,RAVEN_HOSPITAL,RAVEN_WARDS,isRavenNode,ravenSide,unlocked,canEnter,fieldObjective} from '../js/ridge-rules.mjs?v=raven-bridge-1';
import {ridgeAccess,readRidge,beginRidge,visitRidgeHub,trustedRidgeEvent,applyRidgeReceipt,ridgeQuest,ridgeForgeAvailable,READY,START} from './ridge-session.mjs?v=raven-bridge-1';
import {RIDGE_FORGE_NODE,ridgeForgeItem} from './ridge-rewards.mjs?v=1';
import {ridgeJobs,acceptRidgeJob,claimRidgeJob} from './ridge-jobs.mjs?v=raven-bridge-1';
const $=id=>document.getElementById(id);
const el=(tag,text)=>{const a=document.createElement(tag);if(text!=null)a.textContent=text;return a;};
const btn=(text,click)=>{const b=el('button',text);b.type='button';b.onclick=click;return b;};
const node=id=>NODES.find(n=>n.id===id);
const nonce=()=>Array.from(crypto.getRandomValues(new Uint32Array(4)),x=>x.toString(16).padStart(8,'0')).join('');
const pages=entries=>entries.map(({who,text})=>({speaker:who,text}));
const ridgeVoices=Object.freeze({
 'wolf-road':'Я не могу отправить обоз на тракт, пока там волки. Расчистишь дорогу?',
 'winter-grain':'У меня люди на зимних постах, а мука застряла на озере. Верни обоз, пока его не разграбили.',
 'mine-rescue':'Я знаю ребят из этой смены. Они так и не вернулись из штольни. Найди их и открой им дорогу домой.',
 'ogre-warning':'Я слышал, как огры ломают крепи. Если они ещё раз доберутся до опор, штольню завалит. Останови их.',
 'tower-watch':'Мне надо снова выставить дозор у башни. Сначала верни обоз с озера и выведи рудокопов из штольни.',
 'road-patrol':'Мои дозорные снова нашли волчьи следы у вех. Пройди по тракту и отгони стаю.',
 'grain-escort':'Я жду обоз с хлебом. Его всё ещё держат на льду. Помоги возчикам проехать.',
 'ice-sentries':'Мои дозорные видели орков на озере. Убери их, пока они не перекрыли весь проход.',
 'safe-shift':'Мне обещали, что смена вернётся до темноты. Расчисти выход из Старой штольни.',
 'clear-shafts':'Я не отправлю новую смену, пока в штольне топчутся огры. Прогони их.',
 'warm-watch':'Мои люди ждут огня у башни. Открой им дорогу, чтобы дозор снова увидел сигнал.'
});
const forgeJobs=new Set(['safe-shift','clear-shafts']);
function questVoice(npc,id){
 const card=el('div');card.className='quest-voice';
 const portrait=el('span');portrait.className='dialogue-portrait quest-voice-portrait';portrait.setAttribute('aria-hidden','true');
 setDialoguePortrait(portrait,npc?.id==='torvin'?'Торвин':'Дорна');
 const text=el('div');text.className='quest-voice-text';
 const name=el('strong',npc?.name||'Дорна');name.className='quest-voice-name';
 text.append(name,el('p',ridgeVoices[id]));card.append(portrait,text);return card;
}
export function createRidgeCampaign(host){
 let shown=false,raven=false,selected=null,active=null;
 const error=message=>host.pages(REGION,[{text:message}]);
 function open(where='ridge'){
  const s=host.state(),a=ridgeAccess(s);
  if(!a.ok){error(a.reason);return false;}
  if(!readRidge(s?.ridge)){error('Не удалось прочитать сохранение Грозового Кряжа. Другие главы не изменены.');return false;}
  if(host.busy())return false;
  const current=readRidge(s.ridge);
  raven=(where==='raven'||isRavenNode(current.run?.nodeId))&&current.progress.completed.includes('storm-gate');
  selected=raven?(isRavenNode(current.run?.nodeId)?current.run.nodeId:null):null;
  shown=true;host.region(true,raven?'raven':'ridge');return true;
 }
 function close(){
  if(!shown||host.busy())return;
  if(raven){raven=false;selected='storm-gate';host.closeDetail(false);host.region(true,'ridge');return;}
  shown=false;host.closeDetail(false);host.region(false);
 }
 function sheet(title,eyebrow,region=REGION){
  const detail=$('detail'),top=el('div'),heading=el('div'),body=el('div'),actions=el('div');
  top.className='dialog-top';top.append(el('span',region),btn('Закрыть ×',()=>host.closeDetail()));
  top.lastChild.id='location-close';
  heading.className='info-head';const label=el('div',eyebrow);label.className='eyebrow';heading.append(label,el('h2',title));
  body.className='info-body swamp-sheet-body';actions.className='actions';detail.replaceChildren(top,heading,body,actions);
  return {body,actions};
 }
 function launch(n,stars){
  if(host.busy())return;
  const s=host.state(),next=beginRidge(s,n.id,stars,{id:nonce(),seed:crypto.getRandomValues(new Uint32Array(1))[0]});
  if(!next){error('Этот путь пока закрыт.');return;}
  try{
   const snapshot=host.persist(next,host.raw());
   if(typeof snapshot!=='string')throw Error('Не удалось сохранить контрольную точку.');
   active={token:nonce(),snapshot,started:false};
   host.start({token:active.token,nodeId:n.id,stars,title:n.name});
  }catch(e){active=null;error(e.message);}
 }
 function detail(n=node(selected)){
  if(!n)return;
  selected=n.id;draw();
  const c=readRidge(host.state()?.ridge),p=c.progress,r=c.run,done=p.completed.includes(n.id),open=unlocked(p,n.id);
  const atRaven=isRavenNode(n.id);
  const d=sheet(n.name,done?'Пройдено':open?atRaven?(n.side==='dungeon'?'Глава IV · Подземелье':n.side==='outing'?'Глава IV · Вылазка':'Глава IV · История Северина'):CHAPTER:'Закрыто',atRaven?RAVEN_REGION:REGION);
  d.body.append(el('p',n.hub?'Безопасное поселение':'Враги подстраиваются под уровень героя · Волн: '+n.waves.length));
  if(n.goal)d.body.append(el('p',n.goal));
  if(!n.hub)d.body.append(el('p','★'.repeat(p.stars[n.id]||0)+'☆'.repeat(5-(p.stars[n.id]||0))));
  if(!open)d.body.append(el('p','Заверши: '+n.after.filter(id=>!p.completed.includes(id)).map(id=>node(id).name).join(' и ')+'.'));
  else{
   d.body.append(el('p',n.hub?(p.completed.includes('storm-gate')?'Дорога открыта. Утром придёт новый обоз.':n.intro[0].text):
    done?'Сложность можно повысить при повторном прохождении.':n.intro[0].text));
   if(n.id===RIDGE_FORGE_NODE&&ridgeForgeAvailable(c)){
    d.body.append(el('p','За первое возвращение обоза Торвин выкует оружие для твоего класса вместо трофея Рагара.'));
   }
   if(n.id==='watchtower'&&(done||!r||r.nodeId===n.id&&r.signal!==undefined)){
    const signal=el('p',done?'Дозор снова держит башню.':r?.signal===1?'Сигнальный огонь зажжён. Осталось завершить вылазку.':'После последней волны зажги сигнальный огонь на площадке.');
    signal.dataset.ridgeSignal='';d.body.append(signal);
   }
   const field=fieldObjective(n.id);
   if(field&&(done||!r||r.nodeId===n.id&&r.field!==undefined)){
    const status=el('p',done?field.mapDone:r?.field===1?field.done+'. Осталось завершить вылазку.':field.hint);
    status.dataset.ridgeField='';d.body.append(status);
   }
   if(n.hub){
    const art=el('img');art.id='ridge-hub-art';art.alt='';art.loading='lazy';art.decoding='async';
    art.style.cssText='display:block;width:100%;height:clamp(72px,23vh,132px);object-fit:cover;object-position:center 63%;image-rendering:pixelated;border-radius:6px';
    art.addEventListener('error',()=>art.remove(),{once:true});art.src='../assets/backgrounds/ridge/ember-hold.webp';d.body.append(art);
   }
   if(!n.hub)d.body.append(el('p','Противники: '+[...new Set(n.waves.flatMap(w=>w.enemies))].map(id=>ENEMIES[id].name).join(', ')+'.'));
   d.actions.append(btn('Диалог',()=>{host.closeDetail(false);host.pages(n.name,pages(done?n.outro:n.intro),()=>detail(n));}));
  }
  if(n.hub&&open&&!r){
   if(!done){
    const enter=btn('Войти в посёлок',()=>{
      try{
       const next=visitRidgeHub(host.state(),n.id);
       if(!next)throw Error('Не удалось открыть посёлок.');
       host.persist(next,host.raw());
       if(host.visitHub)host.visitHub(n.id,n.name,()=>detail(n));
       else{host.closeDetail(false);host.pages(n.name,pages(n.intro),()=>detail(n));}
      }catch(e){host.closeDetail(false);error(e.message);}
    });enter.className='primary';enter.id='ridge-visit-hub';d.actions.append(enter);
   }else{
    if(host.visitHub)d.actions.append(btn('Войти в посёлок',()=>host.visitHub(n.id,n.name,()=>detail(n))));
    d.actions.append(btn('Кузня',()=>host.merchant()),btn('Задания',()=>qboard()),btn('Поручения',()=>jobboard()));
   }
  }else if(r){
   d.body.append(el('p','Сохранённая попытка: '+node(r.nodeId).name+', волна '+(r.wave+1)+'.'));
   d.actions.append(btn('Продолжить',()=>launch(node(r.nodeId),r.stars)));
  }else if(open){
   const select=el('select');select.id='ridge-stars';select.setAttribute('aria-label','Сложность');
   for(let i=1;i<=5&&canEnter(p,n.id,i);i++){const o=el('option',i+' ★');o.value=i;select.append(o);}
   select.value=String(select.options.length);d.body.append(select);
   const start=btn(done?'Пройти повторно':'В бой',()=>launch(n,Number(select.value)));start.className='primary';start.id='ridge-enter';d.actions.append(start);
  }
  host.openDetail();
 }
 function qboard(npc=null){
  const c=readRidge(host.state()?.ridge),p=c.progress;
  const d=sheet(npc?npc.name:'Сюжетные и местные задания',CHAPTER);
  for(const q of QUESTS.filter(q=>!npc||npc.quests?.includes(q.id))){
   const st=p.quests[q.id],open=p.completed.includes(q.after),ready=st&&!st.claimed&&st.count===q.need;
   const box=el('section');box.append(el('h3',q.name),questVoice(NPCS.find(n=>n.quests?.includes(q.id)),q.id),el('p',q.text),el('small',st?.claimed?'Выполнено':st?st.count+' / '+q.need:open?'Доступно':'Откроется после «'+node(q.after).name+'»'));
   if(!c.run&&(ready||open&&!st))box.append(btn(ready?'Забрать награду':'Принять',()=>{
    try{
     const s=host.state(),next=ridgeQuest(s,q.id,!!ready,{grant:host.grant});
     if(!next)throw Error('Задание ещё не готово.');
     host.persist(next,host.raw());qboard(npc);
    }catch(e){host.closeDetail(false);error(e.message);}
   }));
   d.body.append(box);
  }
  host.openDetail();
 }
 function jobboard(){
  const s=host.state(),c=readRidge(s?.ridge),d=raven?sheet('Поручения Чернохвоя','Доска дозора',RAVEN_REGION):sheet('Доска поручений',CHAPTER);
  if(!c?.progress.completed.includes(raven?RAVEN_VILLAGE:'ember-hold'))
   d.body.append(el('p',raven?'Доска откроется после того, как дозор вернёт улицу Чернохвоя.':'Сначала доберись до Угольного Очага.'));
  else for(const job of ridgeJobs(s,Date.now(),raven?'raven':'ridge')){
   const box=el('section');box.append(el('h3',job.name));
   if(!raven)box.append(questVoice(NPCS.find(n=>n.id===(forgeJobs.has(job.id)?'torvin':'dorna')),job.id));
   box.append(el('p',job.text),el('small',job.status==='locked'?'Локация пока закрыта':job.status==='claimed'?'Выполнено':job.status==='ready'?'Награда ждёт':job.status==='active'?job.progress+' / '+job.need:'Доступно'));
   if(!c.run&&['available','ready'].includes(job.status))box.append(btn(job.status==='ready'?'Забрать награду':'Принять',()=>{
    try{
     const s=host.state(),raw=host.raw(),result=job.status==='ready'?claimRidgeJob(s,job.id):null;
     let next=job.status==='available'?acceptRidgeJob(s,job.id):result?.state;
     if(!next)throw Error('Доступные поручения изменились. Открой доску заново.');
     if(result){const player=structuredClone(next.player);host.grant(player,result.reward);next={...next,player};}
     host.persist(next,raw);jobboard();
    }catch(e){host.closeDetail(false);error(e.message);}
   }));
   d.body.append(box);
  }
  host.openDetail();
 }
 function rail(action){
  if(action==='next')close();
  else if(raven){if(action==='quests')jobboard();}
  else if(action==='garrett')qboard();
  else if(action==='quests')jobboard();
  else if(action==='merchant'&&host.merchant)host.merchant();
 }
 function questMarks(){
  const s=host.state(),c=readRidge(s?.ridge);
  if(!c||c.run)return {};
  if(raven)return {daily:questMarkState(ridgeJobs(s,Date.now(),'raven'))};
  const p=c.progress;
  const tasks=QUESTS.map(q=>{
   const row=p.quests[q.id];
   return {ready:row&&!row.claimed&&row.count===q.need,available:!row&&p.completed.includes(q.after)};
  });
  return {regular:questMarkState(tasks),daily:p.completed.includes('ember-hold')?questMarkState(ridgeJobs(s)):null};
 }
 function draw(){
  if(!shown)return;
  const c=readRidge(host.state()?.ridge);
  if(!c)return;
  const p=c.progress,m=$('map'),roads=$('roads');
  const shownNodes=NODES.filter(n=>isRavenNode(n.id)===raven);
  selected=shownNodes.some(n=>n.id===selected)?selected:
   shownNodes.find(n=>unlocked(p,n.id)&&!p.completed.includes(n.id))?.id||shownNodes[0].id;
  m.querySelectorAll('button.node').forEach(x=>x.remove());roads.replaceChildren();
  function mark(point,text,id,cls,body,click){
   const b=btn('',click);b.className='node swamp-map-pin '+cls;b.style.left=point[0]+'%';b.style.top=point[1]+'%';
   b.setAttribute('aria-label',text);b.title=text;
   const disc=el('span',body);disc.className='disc';disc.setAttribute('aria-hidden','true');
   const cap=el('span',text.split(' · ')[0]);cap.className='swamp-pin-caption';cap.setAttribute('aria-hidden','true');b.append(disc,cap);m.append(b);
   b.dataset.ridgeMarker=id;return b;
  }
  let mission=0;
  for(const n of shownNodes){
   const open=unlocked(p,n.id),done=p.completed.includes(n.id);
   // Only draw the actual route branch, not every transitive unlock condition.
   for(const id of raven?n.after.slice(-1):n.after){
    if(!shownNodes.some(n=>n.id===id))continue;
    const from=node(id),path=document.createElementNS('http://www.w3.org/2000/svg','path');
    for(const [k,v] of Object.entries({d:'M'+from.point.join(' ')+' L'+n.point.join(' '),fill:'none',stroke:open?(n.side?'#b9d1c7':'#efd08a'):'#a79a7f','stroke-width':'2','stroke-dasharray':n.side?'2 5':'5 5','vector-effect':'non-scaling-stroke'}))path.setAttribute(k,v);
    roads.append(path);
   }
   const label=n.side==='dungeon'?'Вход: '+n.name:n.name;
   const b=mark(n.point,label+' · '+(done?'пройдено':open?'доступно':'закрыто'),n.id,
    (done?'done':open?'open':'locked')+(n.side?' raven-'+n.side:''),
    n.hub?'⌂':n.side==='dungeon'?'⌑':n.side==='outing'?'◇':'',()=>detail(n));
   if(!n.hub){
    if(done||!open){
     const status=el('span',done?'✓':'×');status.className='mark';b.querySelector('.disc').append(status);
    }
    if(!ravenSide(n.id))setMissionNumber(b,++mission);
   }
   b.setAttribute('aria-pressed',String(n.id===selected));
  }
  if(!raven&&p.completed.includes('storm-gate'))mark([90,9],RAVEN_REGION+' · Глава IV','raven-gate','open','➜',()=>{
   raven=true;selected=RAVEN_ROAD;host.closeDetail(false);host.region(true,'raven');
  });
  if(!raven&&p.completed.includes('ember-hold')&&host.merchant){
   for(const n of NPCS.filter(n=>n.trade))mark(n.point,n.name,n.id,'swamp-merchant','¤',()=>host.merchant());
  }
  $('selected-name').textContent=node(selected).name;
  $('selected-meta').textContent=node(selected).hub?'Безопасное поселение':'Уровень врагов зависит от героя';
  const story=shownNodes.filter(n=>!ravenSide(n.id));
  $('progress').textContent=(raven?'Глава IV':'Глава III')+' · '+story.filter(n=>p.completed.includes(n.id)).length+'/'+story.length+
   (raven&&p.completed.includes(RAVEN_HOSPITAL)?' · История завершена':!raven&&p.completed.includes('storm-gate')?' · Вороний Холм открыт':'');
 }
 function abort(){active=null;}
 function receive(event){
  const a=active,source=host.frameWindow(),origin=host.origin();
  if(!a||!trustedRidgeEvent(event,{source,origin,token:a.token}))return false;
  const s=host.state(),c=readRidge(s?.ridge),d=event.data;
  if(!c?.run||d.nodeId!==c.run.nodeId||d.runId!==undefined&&d.runId!==c.run.id)return true;
  if(a.snapshot!==host.raw()){abort();host.end();error('Кампания была изменена в другой вкладке. Попытка не перезаписала сохранение.');return true;}
  if(d.type===READY){
   source.postMessage({type:START,token:a.token,nodeId:c.run.nodeId,player:s.player,run:c.run,serial:c.revision,storyReplay:isRavenNode(c.run.nodeId)&&c.progress.completed.includes(c.run.nodeId)},origin);
   a.started=true;
   return true;
  }
  if(!a.started)return true;
  try{
   const next=applyRidgeReceipt(s,d,{validPlayer:host.valid,grant:host.grant});
   if(!next)return true;
   a.snapshot=host.persist(next,a.snapshot);
   if(d.outcome==='checkpoint'||d.outcome==='snapshot')return true;
   const n=node(c.run.nodeId);abort();host.end();
   if(d.outcome==='victory'){
    const first=!c.progress.completed.includes(n.id);
    const result=first?pages(n.outro):[{text:'Повторное прохождение завершено. Опыт и добыча сохранены.'}],item=c.forgeBaseline===undefined?null:ridgeForgeItem(c.run,s.player.class);
    if(item&&next.player.inventory?.some(x=>x.id===item.id))result.push({text:'Получено оружие из кузни: '+item.name+'.'});
    if(!isRavenNode(n.id))host.pages(n.name,result);
   }
   else error('Попытка завершена. Сохранены опыт и золото за побеждённых противников.');
  }catch(e){abort();host.end();error(e.message);}
  return true;
 }
 return {open,close,draw,visible:()=>shown,detail,rail,receive,abort,questMarks};
}
