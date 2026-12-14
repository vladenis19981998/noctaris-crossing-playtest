export const LEVEL_UP_CHIME=Object.freeze([392,493.88,587.33,783.99,987.77]);
const whole=(value,fallback=0)=>Number.isSafeInteger(value)&&value>=0?value:fallback;

// Each level retains the existing +50% cost curve. Build explicit segments so a
// large reward reaches 100%, resets at the new level, then continues with leftover XP.
export function xpProgress(player,earned){
 const before={level:Math.max(1,whole(player.level,1)),xp:whole(player.xp),next:Math.max(1,whole(player.xpToNext,100))};
 let {level,xp,next}=before;
 let pending=whole(earned),gained=0;const segments=[];
 while(xp+pending>=next){
  const toFull=Math.max(0,next-xp);
  segments.push({level,from:Math.min(xp,next),to:next,next,levelUp:true});
  if(xp>next)pending+=xp-next;else pending-=toFull;
  xp=0;level++;gained++;next=Math.min(Number.MAX_SAFE_INTEGER,Math.max(next+1,Math.floor(next*1.5)));
 }
 segments.push({level,from:xp,to:xp+pending,next,levelUp:false});
 return {before,after:{level,xp:xp+pending,next},earned:whole(earned),gained,segments};
}

export function settleRun(run,player,now=Date.now()){
 if(run.result)return run.result;
 const progress=xpProgress(player,whole(run.pendingXp));
 run.pendingXp=0;
 const gold=Math.round((Number(player.gold)||0)-(Number(run.goldStart)||0));
 const elapsed=Math.max(0,(run.ended??now)-(run.started??now)-(run.restMs||0));
 return run.result={progress,gold,kills:whole(run.kills),seconds:Math.floor(elapsed/1000)};
}

export function resumeRun(run,now=Date.now()){
 if(!run?.result)return;
 if(Number.isFinite(run.ended))run.restMs=(run.restMs||0)+Math.max(0,now-run.ended);
 delete run.ended;
 delete run.result;
}

const signed=n=>n<0?'−'+Math.abs(n):'+'+n;
export function renderRunResults(host,result,{effects=true,onLevel=()=>{},announced=false}={}){
 const {progress,gold,kills,seconds}=result;
 host._runResultsAbort?.abort();
 const control=new AbortController();host._runResultsAbort=control;
 const stats=document.createElement('dl');stats.className='run-result-stats';
 for(const [label,value] of [
  ['Золото за забег',signed(gold)+' ◉'],['Время',Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')],
  ['Повержено',String(kills)],['Опыт героя',signed(progress.earned)+' XP']
 ]){
  const cell=document.createElement('div'),term=document.createElement('dt'),data=document.createElement('dd');
  term.textContent=label;data.textContent=value;cell.append(term,data);stats.append(cell);
 }
 const xp=document.createElement('section');xp.className='run-xp';
 xp.innerHTML='<div class="run-xp-label"><strong></strong><span></span></div><div class="run-xp-track" role="progressbar" aria-label="Опыт до следующего уровня"><i></i></div><div class="run-xp-caption" aria-live="polite"></div>';
 const [level,amount,track,fill,caption]=xp.querySelectorAll('strong,.run-xp-label span,.run-xp-track,i,.run-xp-caption');
 const reduced=!effects||matchMedia('(prefers-reduced-motion: reduce)').matches;
 const set=(lv,value,next)=>{
  level.textContent='Уровень '+lv;
  amount.textContent=value+' / '+next+' XP';
  track.setAttribute('aria-valuenow',value);track.setAttribute('aria-valuemax',next);track.setAttribute('aria-valuetext',value+' / '+next+' XP');
  fill.style.transform='scaleX('+Math.min(1,value/next)+')';
 };
 const finale=()=>{
  const {level,xp:xpValue,next}=progress.after;
  set(level,xpValue,next);
  caption.textContent=progress.gained?'Новый уровень: '+level+'  ·  До следующего: '+(next-xpValue)+' XP':'До следующего уровня: '+(next-xpValue)+' XP';
  xp.classList.toggle('run-xp-leveled',progress.gained>0);
 };
 const celebrate=lv=>{
  xp.classList.add('run-xp-leveled');
  if(!reduced){xp.classList.remove('run-xp-flare');void xp.offsetWidth;xp.classList.add('run-xp-flare');}
  caption.textContent='Новый уровень: '+lv;
  onLevel(lv);
 };
 host.replaceChildren(stats,xp);
 if(reduced||announced||!progress.earned){
  finale();if(progress.gained&&!announced)celebrate(progress.after.level);finale();return;
 }
 set(progress.before.level,Math.min(progress.before.xp,progress.before.next),progress.before.next);
 caption.textContent='Начисление опыта…';
 let index=0,fromTime=null,holdUntil=0;
 const duration=Math.max(180,Math.min(760,2300/progress.segments.length));
 const step=now=>{
  if(control.signal.aborted||!host.isConnected)return;
  if(now<holdUntil){requestAnimationFrame(step);return;}
  if(index>=progress.segments.length){finale();return;}
  const seg=progress.segments[index];fromTime??=now;
  const fraction=Math.min(1,(now-fromTime)/(seg.to===seg.from?1:duration));
  const eased=1-Math.pow(1-fraction,2);
  set(seg.level,Math.floor(seg.from+(seg.to-seg.from)*eased),seg.next);
  if(fraction>=1){
   if(seg.levelUp){celebrate(seg.level+1);holdUntil=now+Math.max(90,Math.min(340,900/progress.segments.length));}
   index++;fromTime=null;
  }
  requestAnimationFrame(step);
 };
 requestAnimationFrame(step);
}
export function stopRunResults(host){host?._runResultsAbort?.abort();}

// Defeat banks permanent progression without overwriting existing equipment or
// storing zero HP. Stats are rebuilt against the destination's equipment.
export function copyHeroProgress(target,source){
 for(const key of ['level','xp','xpToNext','baseHp','baseAtk','talentPoints','gold']){
  if(Number.isFinite(source[key]))target[key]=source[key];
 }
 return target;
}
