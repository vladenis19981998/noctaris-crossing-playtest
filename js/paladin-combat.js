(function(root){
 'use strict';
 const skills=Object.freeze({
  swing:Object.freeze({name:'Удар молотом',icon:'🔨',cost:0,cooldown:3800,desc:'120% атаки тяжёлым молотом. Неблокированное попадание даёт 1 Свет.'}),
  interrupt:Object.freeze({name:'Срыв замаха',icon:'💢',cost:0,cooldown:11500,desc:'Быстрый удар на 70% атаки. Прерывает начатую опасную атаку, если попадёт до её завершения.'}),
  resolve:Object.freeze({name:'Несгибаемая воля',icon:'◇',cost:0,cooldown:18500,desc:'Снимает кровотечение и уменьшает получаемый урон на 25% на 3 сек. С защитой молотом не складывается.'}),
  guard:Object.freeze({name:'Стойка Рассвета',icon:'⚒️',cost:0,cooldown:8000,desc:'Встречает следующий удар древком: −70% урона в течение 1,15 сек. За попадание даёт 1 Свет, за точный приём (первые 0,45 сек.) — 2.'}),
  judgment:Object.freeze({name:'Молот воздаяния',icon:'☀️',cost:1,cooldown:4000,desc:'Удар в ближнем бою: 215% атаки, игнорирует 25% защиты и сбивает стойкость.'}),
  heal:Object.freeze({name:'Свет исцеления',icon:'✦',cost:2,cooldown:9000,desc:'Возвращает 24% максимального здоровья. При полном здоровье Свет не расходуется.'})
 });
 const max=3, initial=1, guardMs=1150, perfectMs=450;
 function create(){return {light:initial,guard:0,resolve:0,pending:null};}
 function activate(state){state.guard=guardMs;}
 function tick(state,dt){state.guard=Math.max(0,state.guard-Math.max(0,Number(dt)||0));state.resolve=Math.max(0,state.resolve-Math.max(0,Number(dt)||0));}
 function absorb(state,damage){
  if(!(state?.guard>0&&damage>0))return null;
  const perfect=state.guard>=guardMs-perfectMs,before=state.light;
  state.guard=0;state.light=Math.min(max,state.light+(perfect?2:1));
  return {damage:Math.max(1,Math.ceil(damage*.3)),earned:state.light-before,perfect};
 }
 function spend(state,key){
  const skill=skills[key];if(!state||!skill||state.light<skill.cost)return false;
  state.light-=skill.cost;return true;
 }
 function addLight(state,count=1){const before=state.light;state.light=Math.min(max,state.light+count);return state.light-before;}
 function harm(attack,defense,key='judgment'){const multipliers={judgment:[2.15,.75],swing:[1.2,1],interrupt:[.7,1]};const [ratio,armour]=multipliers[key]||multipliers.judgment;return Math.max(1,Math.floor(Math.max(0,attack)*ratio-Math.max(0,defense)*armour));}
 function recover(hp,maxHp){return Math.min(maxHp,Math.max(0,hp)+Math.max(1,Math.floor(maxHp*.24)));}
 const api=Object.freeze({skills,max,initial,create,activate,tick,absorb,spend,addLight,harm,recover});
 root.NoctarisPaladinCombat=api;if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof globalThis==='undefined'?window:globalThis);
