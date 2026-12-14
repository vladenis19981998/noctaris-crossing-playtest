/* Small, class-specific impacts for auto-attacks. No combat state or RNG. */
(function(root){
 const inks=Object.freeze({
  warrior:['#fff1c9','#d3e2f6','#b9833c','#97703822'],
  rogue:['#f5d9ff','#ba83f3','#7029a9','#601c722a'],
  mage:['#e4faff','#7de0ff','#676aff','#363fc333'],
  paladin:['#fffce0','#ffd767','#e9982e','#bf7c282e'],
  berserker:['#fff5b0','#ff9c43','#e73832','#942d222c'],
  hunter:['#f8ffbd','#c7e871','#779c2e','#557e2226'],
  priest:['#fffbee','#ffdea9','#e9a1de','#8059a82a'],
  necromancer:['#e9ffce','#a7f176','#7752c9','#522a7d34'],
  claws:['#fff0c7','#ffb76b','#ba493e','#8d403128'],
  tusks:['#fff3c9','#ffc982','#ad622e','#90583931'],
  venom:['#eeffc3','#a8e162','#59783a','#527e2530'],
  steel:['#fff3d3','#e0a482','#924b46','#73373434'],
  crushing:['#fff0bd','#ff9850','#cf3c30','#912a2238'],
  bone:['#efffff','#9cced9','#557f9d','#47597435'],
  enemyArrow:['#fff5b4','#d8b15c','#a26a38','#7153272d'],
  enemyMagic:['#fff1ff','#d79bff','#8d53ca','#55328037'],
  enemyHex:['#eaffca','#a2e47e','#6b7cd4','#52718c35'],
  bossMagic:['#ffe9e8','#ff8fb7','#c74c91','#82225239']
 });
 // Only measured source sockets can produce a swing. For actors without a
 // socket, the canvas's local damage-contact layer remains the sole physical cue.
 const physical=new Set(['warrior','rogue','paladin','berserker','steel','crushing','claws','tusks','venom','bone']);
 const compactFallback=kind=>physical.has(kind);
 const clamp=t=>Math.max(0,Math.min(1,t));
 const ease=t=>1-(1-clamp(t))**3, TAU=2*Math.PI;
 function create(kind,x,dir,crit=false,reduced=false){
  if(!Object.hasOwn(inks,kind)||!Number.isFinite(x))return null;
  return {type:'autoAttack',kind,x,dir:dir<0?-1:1,crit,reduced,age:0,life:1,duration:reduced?150:crit?365:285};
 }
 // Match the actual sprite kind first (archer templates can also be named bandit).
 function enemyFamily(kind){
  const k=String(kind??'').toLowerCase();
  if(/wolf|bear|cat|beast/.test(k))return 'claws';
  if(/boar|razorback/.test(k))return 'tusks';
  if(/spider|scorpion|venom/.test(k))return 'venom';
  if(/ranger|archer|hunter/.test(k))return 'enemyArrow';
  if(/reynard/.test(k))return 'bossMagic';
  if(/shaman|necromancer|witch/.test(k))return 'enemyHex';
  if(/mage|caster|warlock/.test(k))return 'enemyMagic';
  if(/skeleton|undead/.test(k))return 'bone';
  if(/orc|ogre|brute|golem|goblin|boss/.test(k))return 'crushing';
  return 'steel';
 }
 function createEnemy(kind,x,dir,strong=false,reduced=false){
  const family=enemyFamily(kind),f=create(family,x,dir,strong,reduced);
  if(!f)return null;
  f.offset=['enemyArrow','enemyMagic','enemyHex','bossMagic'].includes(family)?72:49;
  return f;
 }
 function advance(f,dt){
  if(Number.isFinite(dt)&&dt>0)f.age=Math.min(f.duration,f.age+dt);
  return f.age<f.duration;
 }
 function poly(c,...v){
  c.beginPath();c.moveTo(v[0],v[1]);
  for(let i=2;i<v.length;i+=2)c.lineTo(v[i],v[i+1]);c.closePath();c.fill();
 }
 function glow(c,p,a,r){
  const g=c.createRadialGradient(0,0,0,0,0,r);
  g.addColorStop(0,p[0]);g.addColorStop(.21,p[1]);g.addColorStop(.64,p[3]);g.addColorStop(1,p[3].slice(0,7)+'00');
  c.globalAlpha=a;c.fillStyle=g;c.fillRect(-r,-r,r*2,r*2);
 }
 function edge(c,p,t,angle,alpha){
  c.save();c.translate(.14*ease(t),.06*ease(t));c.rotate(angle);
  const g=c.createLinearGradient(-1.06,0,.74,.1);
  g.addColorStop(0,p[3]);g.addColorStop(.34,p[2]);g.addColorStop(.71,p[1]);
  g.addColorStop(.88,p[0]);g.addColorStop(1,p[3].slice(0,7)+'00');
  c.globalAlpha=alpha;c.fillStyle=g;
  c.beginPath();c.moveTo(-1.05,.08);c.bezierCurveTo(-.64,-.39,.14,-.38,.75,.19);
  c.bezierCurveTo(.12,-.06,-.55,-.16,-1.05,.08);c.closePath();c.fill();
  c.strokeStyle=p[0];c.lineWidth=.014;c.beginPath();c.moveTo(-.20,-.26);c.quadraticCurveTo(.39,-.23,.68,.13);c.stroke();
  c.restore();
 }
 function halo(c,r,flat,angle,color,alpha,line){
  c.globalAlpha=alpha;c.strokeStyle=color;c.lineWidth=line;
  c.beginPath();c.ellipse(0,0,r,r*flat,angle,0,TAU);c.stroke();
 }
 function star(c,r,s,angle,color,alpha){
  c.save();c.rotate(angle);c.globalAlpha=alpha;c.fillStyle=color;
  poly(c,0,-r,s,-s,r,0,s,s,0,r,-s,s,-r,0,-s,-s);
  c.restore();
 }
 function shards(c,p,t,n,pattern='radial'){
  const q=ease(t),a=(1-t)**1.55;
  for(let i=0;i<n;i++){
   const k=(i*17%19)/19,l=(i*13%17)/17,angle=pattern==='arrow'?(i%2?1:-1)*(.33+k*1.1):i*2.39996;
   const d=(.14+l*.82)*q,x=Math.cos(angle)*d,y=Math.sin(angle)*d*.78+.10*t*t;
   const blade=.047+(i%4)*.021;
   c.save();c.translate(x,y);c.rotate(angle);
   c.globalAlpha=a*(.7+k*.25);c.fillStyle=i%4===0?p[0]:i%3===0?p[2]:p[1];
   poly(c,blade,0,-blade*.6,.019,-blade*1.2,0,-blade*.47,-.025);
   c.restore();
  }
 }
 function draw(c,f,w,h,ground){
  if(!(w>0&&h>0)||f.age>=f.duration)return;
  const p=inks[f.kind],t=clamp(f.age/f.duration),q=ease(t),a=(1-t)**1.4;
  const size=Math.max(42,Math.min(94,h*.208,w*.185))*(f.reduced?.56:f.crit?1.18:1);
  c.save();c.translate(f.x*w,ground-(f.offset??76));c.scale(f.dir*size,size);
  glow(c,p,(f.reduced?.45:.60)*(1-ease(t*1.2)),f.reduced?.58:.76);
  if(f.reduced){star(c,.21,.045,0,p[0],a*.71);c.restore();return;}
  switch(f.kind){
   case 'warrior':edge(c,p,t,.52,a);break;
   case 'claws':
    for(let i=0;i<3;i++){c.save();c.translate(i*.11,(i-1)*.20);c.scale(.74,.67);edge(c,p,t,-.53,a*(.92-i*.11));c.restore();}
    break;
   case 'tusks':
    edge(c,p,t,-.20,a);edge(c,p,t,.26,a*.77);halo(c,.22+.38*q,.42,.18,p[1],a*.78,.024);break;
   case 'venom':
    halo(c,.16+.55*q,.66,-.28,p[2],a*.87,.036);
    c.fillStyle=p[1];c.globalAlpha=a*.78;
    for(let i=0;i<6;i++){const angle=i*TAU/6,r=.17+.49*q,x=Math.cos(angle)*r,y=Math.sin(angle)*r*.77;
     poly(c,x,y-.060,x+.042,y,x,y+.057,x-.043,y);}
    break;
   case 'steel':edge(c,p,t,.44,a);break;
   case 'crushing':
    star(c,.44+.29*q,.09,.43,p[0],a*.84);halo(c,.22+.65*q,.53,-.14,p[1],a*.88,.036);break;
   case 'bone':
    edge(c,p,t,-.40,a*.81);star(c,.29+.22*q,.06,.64,p[0],a*.71);break;
   case 'bossMagic':case 'enemyMagic':case 'enemyHex':
    halo(c,.26+.61*q,.57,-.44,p[1],a*.88,.026);
    halo(c,.15+.46*q,.69,.66,p[2],a*.68,.032);
    star(c,.28+.26*q,.065,.37+t,p[0],a*.86);break;
   case 'rogue':edge(c,p,t,-.63,a*.87);edge(c,p,t,.61,a*.77);break;
   case 'berserker':edge(c,p,t,.63,a);edge(c,p,t,.92,a*.57);break;
   case 'mage':halo(c,.25+.54*q,.65,-.50,p[1],a*.83,.023);star(c,.28+.16*q,.075,.22+t,p[0],a*.89);break;
   case 'paladin':star(c,.46+.32*q,.074,0,p[0],a*.89);star(c,.31+.29*q,.046,Math.PI/4,p[1],a*.78);break;
   case 'hunter':case 'enemyArrow':
    c.globalAlpha=a;c.fillStyle=p[0];poly(c,-.98,0,-.12,-.045,.54,0,-.16,.045);
    halo(c,.16+.52*q,.58,.21,p[1],a*.66,.019);break;
   case 'priest':halo(c,.27+.58*q,.60,0,p[0],a*.91,.025);halo(c,.20+.39*q,.70,.65,p[2],a*.69,.019);star(c,.28,.05,0,p[0],a*.83);break;
   case 'necromancer':
    c.globalAlpha=a*.91;c.strokeStyle=p[2];c.lineWidth=.055;c.beginPath();
    for(let i=0;i<3;i++){const angle=i*TAU/3+.51;
     c.moveTo(.13*Math.cos(angle),.13*Math.sin(angle));
     c.quadraticCurveTo(.58*Math.cos(angle+.85),.56*Math.sin(angle+.85),(.44+.30*q)*Math.cos(angle),(.44+.30*q)*Math.sin(angle));
    }
    c.stroke();star(c,.25,.07,.37,p[1],a*.85);break;
  }
  shards(c,p,t,f.crit?15:9,['hunter','enemyArrow'].includes(f.kind)?'arrow':'radial');
  c.restore();
 }
 const api=Object.freeze({create,createEnemy,enemyFamily,compactFallback,advance,draw});
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.NoctarisAutoAttackFX=api;
})(globalThis);

