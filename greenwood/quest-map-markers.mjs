/** Passive badges on the left quest rail; the existing buttons open their boards. */
export function questMarkState(tasks=[]){
 let offer=false;
 for(const task of tasks){
  if(task?.claimed||task?.status==='claimed')continue;
  if(task?.ready||task?.status==='ready')return 'ready';
  if(task?.available||task?.status==='available')offer=true;
 }
 return offer?'available':null;
}

const labels={
 regular:{available:'Можно взять квест',ready:'Можно сдать квест'},
 daily:{available:'Можно взять ежедневное поручение',ready:'Можно сдать ежедневное поручение'}
};
const defaults=new WeakMap();
export function setMapQuestMarks(button,{regular=null,daily=null}={},baseLabel){
 if(!button?.closest('#map-left-actions'))return;
 const prior=defaults.get(button)??{label:button.getAttribute('aria-label'),title:button.getAttribute('title')};
 defaults.set(button,prior);
 const labelChanged=baseLabel&&(prior.label!==baseLabel||prior.title!==baseLabel);
 if(baseLabel)Object.assign(prior,{label:baseLabel,title:baseLabel});
 const entries=Object.entries({regular,daily}).filter(([type,state])=>Object.hasOwn(labels[type],state));
 const signature=entries.map(e=>e.join(':')).join('|');
 if(!labelChanged&&button.dataset.mapQuestSignature===signature)return;
 button.dataset.mapQuestSignature=signature;
 button.querySelector(':scope > .map-quest-badges')?.remove();
 const copy=(attr,initial,suffix)=>{
  if(initial!==null)button.setAttribute(attr,suffix?initial+' · '+suffix:initial);
  else if(suffix)button.setAttribute(attr,suffix);
  else button.removeAttribute(attr);
 };
 copy('aria-label',prior.label,entries.map(([type,state])=>labels[type][state]).join('; '));
 copy('title',prior.title,entries.map(([type,state])=>labels[type][state]).join('; '));
 if(!entries.length)return;
 const badges=button.ownerDocument.createElement('span');badges.className='map-quest-badges';badges.setAttribute('aria-hidden','true');
 for(const [type,state] of entries){
  const badge=button.ownerDocument.createElement('span');badge.className='map-quest-badge';
  badge.dataset.questType=type;badge.dataset.questStatus=state;
  badge.textContent=state==='ready'?'?':'!';
  badges.append(badge);
 }
 button.append(badges);
}

export function romanMission(index){
 const digits=['','I','II','III','IV','V','VI','VII','VIII','IX'];
 return Number.isSafeInteger(index)&&index>0&&index<40?'X'.repeat(Math.floor(index/10))+digits[index%10]:'';
}
export function setMissionNumber(button,index){
 const label=romanMission(index);
 const disc=button?.querySelector('.disc');
 if(!disc||!label)return;
 const number=button.ownerDocument.createElement('span');
 number.className='mission-ordinal';number.setAttribute('aria-hidden','true');
 number.textContent=label;disc.prepend(number);
 button.dataset.storyOrdinal=label;
 button.setAttribute('aria-label','Миссия '+label+': '+(button.getAttribute('aria-label')||button.title));
}
