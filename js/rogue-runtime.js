(function(root){
'use strict';
const skills=Object.freeze({
 cut:Object.freeze({name:'Теневой надрез',icon:'🗡',cost:23,level:1,desc:'Быстрый удар. При попадании даёт 1 приём, после Завесы — 2.'}),
 venom:Object.freeze({name:'Ядовитое жало',icon:'☠',cost:33,level:2,desc:'При попадании даёт 1 приём и накладывает яд. До 3 зарядов яда.'}),
 finish:Object.freeze({name:'Смертельная связка',icon:'✦',cost:28,level:3,desc:'Тратит от 1 до 5 приёмов. Чем их больше, тем сильнее удар. От 3 приёмов прерывает подготовку опасной атаки при попадании.'}),
 veil:Object.freeze({name:'Завеса',icon:'◈',cost:24,level:4,cooldown:7500,desc:'Все прямые атаки противника промахиваются в течение 1,9 с. Следующий Надрез по этой цели даёт 2 приёма.'})
});
const clampCombo=n=>Math.min(5,Math.max(0,Math.floor(n)||0));
function create(){
 let encounter=null,combo=0,stacks=[],time=0,evadeUntil=0,focus=false,cooldown=0;
 function target(enemy){
  if(enemy!==encounter){encounter=enemy;combo=0;stacks=[];evadeUntil=0;focus=false;}
  return snapshot();
 }
 function snapshot(){return {combo,poison:stacks.length,veiled:time<evadeUntil,focus,cooldown:Math.max(0,cooldown-time)};}
 function gate(key,energy,level,cost=skills[key]?.cost){
  if(!encounter||!skills[key]||level<skills[key].level||energy<cost)return false;
  return key==='finish'?combo>0:key==='veil'?time>=cooldown:true;
 }
 function veil(extra=0){
  evadeUntil=time+Math.max(600,1900+extra);focus=true;cooldown=time+skills.veil.cooldown;
 }
 function dodge(){return time<evadeUntil;}
 function contact(key,options={}){
  let spent=0;
  if(key==='finish'){spent=combo;combo=0;}
  if(options.landed===false)return {spent,combo,poison:stacks.length};
  if(key==='cut'){combo=clampCombo(combo+(focus?2:1)+(options.extraCombo||0));focus=false;}
  if(key==='venom'){
   combo=clampCombo(combo+1);
   const duration=Math.max(1200,5000+(options.durationBonus||0));
   const stack={left:duration,next:1000,damage:Math.max(1,Math.round(options.poisonDamage||1))};
   if(stacks.length===3){let pick=0;for(let i=1;i<3;i++)if(stacks[i].left<stacks[pick].left)pick=i;stacks[pick]=stack;}
   else stacks.push(stack);
  }
  return {spent,combo,poison:stacks.length};
 }
 function tick(ms){
  const step=Math.max(0,Number(ms)||0);let damage=0;
  time+=step;
  for(const stack of stacks){
   const active=Math.min(step,stack.left);
   stack.left-=step;stack.next-=active;
   while(stack.next<=0){damage+=stack.damage;stack.next+=1000;}
  }
  stacks=stacks.filter(s=>s.left>0);
  return damage;
 }
 return {target,snapshot,gate,contact,veil,dodge,tick};
}
function power(key,combo){return key==='cut'?1.32:key==='venom'?1.10:key==='finish'?1.05+.47*clampCombo(combo):0;}
const api=Object.freeze({skills,create,power,energyRegen:11});
if(typeof module==='object'&&module.exports)module.exports=api;
else root.NoctarisRogue=api;
})(globalThis);
