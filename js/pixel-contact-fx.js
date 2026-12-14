(function(root){
'use strict';
// Pixel contact punctuation: deterministic, anchored to the resolved hit, never a screen flash.
const profiles=Object.freeze({
 light:{ms:88,count:4,scale:1,colors:['#fff0c7','#e8a455','#a56639']},
 heavy:{ms:128,count:6,scale:1.35,colors:['#fff5b8','#ffc260','#e37835']},
 incoming:{ms:92,count:4,scale:1.05,colors:['#ffe9d0','#efa37c','#b65246']},
 impact:{ms:122,count:6,scale:1.30,colors:['#fff0ca','#eb9870','#b75542']},
 arcane:{ms:105,count:5,scale:1.12,colors:['#f4f4ff','#c6bdff','#8973b3']},
 block:{ms:108,count:6,scale:1,colors:['#f1ffff','#a9ddf5','#678dab']},
 parry:{ms:120,count:7,scale:1.2,colors:['#fff7dd','#ecd995','#9e8860']}
});
const styles=Object.freeze({
 cut:{colors:['#fff2dc','#d0b38b','#81645e'],length:12,y:-.54},
 claw:{colors:['#ffe0d3','#bc7867','#633741'],length:8,y:.58},
 blunt:{colors:['#fff0ce','#dca773','#805e4a'],length:7,y:-.34,ground:true},
 arrow:{colors:['#fff0c9','#ccb072','#73604a'],length:14,y:0},
 fire:{colors:['#ffefc9','#f59659','#a54c46'],length:8,y:-.50,ground:true},
 frost:{colors:['#effcff','#9ad6df','#5a8bb5'],length:8,y:-.29},
 lightning:{colors:['#fff3ff','#ceadee','#8d65a7'],length:10,y:-.46},
 holy:{colors:['#fff4d2','#e1bf6d','#987044'],length:8,y:-.48},
 shadow:{colors:['#fad2e8','#b977a3','#705286'],length:8,y:.22},
 venom:{colors:['#eff4c0','#9cb567','#607349'],length:7,y:.40},
 arcane:{colors:['#f0e2ff','#bb9bdc','#735a96'],length:9,y:-.52}
});
const deflect=[[12,-3],[7,-12],[4,10],[14,6],[1,-10],[10,-7],[-5,9]];
const splinters=[[6,-3],[3,4],[12,0],[1,-6],[8,5],[14,-3]];
const physical=Object.freeze({
 steel:{style:'cut',cap:106,colors:['#fff0cf','#b9ced2','#8d969b'],pieces:[[7,-5],[12,-12],[18,-3],[1,8],[-6,-6]]},
 beast:{style:'claw',cap:92,colors:['#f3ded0','#c4927e','#916c58'],pieces:[[5,0],[9,6],[12,-4],[-4,3]]},
 arrow:{style:'arrow',cap:99,colors:['#f6ead0','#c3ab80','#80694f'],pieces:[[20,-3],[15,1],[8,4],[-5,-2]]}
});
function drawPhysical(ctx,e){
 const q=physical[e.family],t=e.age/e.cap,fade=Math.max(0,1-t);
 const dot=(x,y,w,h,ink,a)=>{
  ctx.globalAlpha=fade*a;ctx.fillStyle=q.colors[ink];
  ctx.fillRect(Math.round(e.x+x*e.side),Math.round(e.y+y),w,h);
 };
 if(e.reduced){
  if(t<.68){dot(-1,-1,3,2,0,.92);dot(0,-2,1,4,0,.83);}
  return;
 }
 // Each material owns one compact silhouette, not variations of a white ring.
 if(t<.38){
  if(e.family==='steel'){
   dot(-2,-1,4,2,0,1);dot(0,-4,1,8,0,.92);
   for(let j=1;j<=5;j++)dot(j*1.4,-j*.84,2,1,j<3?0:1,1-t);
  }else if(e.family==='beast'){
   dot(-2,1,3,2,1,.85);dot(2,-2,3,1,0,.93);dot(4,-4,2,1,1,.8);
  }else{
   dot(0,-1,3,2,0,.98);
   for(let j=2;j<13;j+=3)dot(j,-1,3,1,j<5?0:1,.88);
   dot(2,2,4,1,1,.66);
  }
 }
 for(const [i,[x,y]] of q.pieces.entries()){
  const travel=.23+.90*t;
  dot(x*travel,y*travel+3*t*t,(e.family==='arrow'&&i<2)?2:1,1,i%3,.64+.16*(i%2));
 }
}

function material(klass='',enemy='',move='',ranged=false){
 const key=String(enemy||'').toLowerCase(),label=String(move||'').toLowerCase();
 if(klass)return ({mage:'arcane',hunter:'arrow',paladin:'blunt',priest:'holy',necromancer:'shadow'})[klass]||'cut';
 if(/стрел|болт|arrow|bolt|crossbow|ranger|archer|hunter/.test(label)||/ranger|archer|hunter|arbalest|xbow/.test(key))return 'arrow';
 if(/frost|ice|лед|лёд|льд|мороз/.test(label))return 'frost';
 if(/lightning|молни|громовой/.test(label))return 'lightning';
 if(/fire|flame|burn|огнен|пламен/.test(label))return 'fire';
 if(/venom|poison|яд/.test(label))return 'venom';
 if(/dark|shadow|rupture|разрушение души|тёмн|темн/.test(label)||/necromancer|reynard|witch|doctor|severin/.test(key))return 'shadow';
 if(/mage|shaman|caster|spirit/.test(key)||ranged)return 'arcane';
 if(/wolf|bear|spider|leech|drowned|hound|crab|ghoul|boar|worm/.test(key)||/claw|bite|укус/.test(label))return 'claw';
 if(/brute|ogre|jailer|golem|cook/.test(key)||/shield.?bash|удар щитом|топот|slam/.test(label))return 'blunt';
 return 'cut';
}
// Contact punctuation is distinct from a blade sweep: narrow directional
// chips and a brief cross-edge flash; never an additional weapon crescent.
function drawImpactV2(c,e){
 const t=e.age/e.cap,heavy=e.kind==='heavy'||e.kind==='impact',defense=e.kind==='block'||e.kind==='parry';
 const side=e.side,fade=1-t,colors=defense?['#fff5dc','#c0d0d5','#737e87']:['#fff0d3','#bc9e83','#795b53'];
 const dot=(x,y,w,h,ink,a)=>{
  c.globalAlpha=fade*a;c.fillStyle=colors[ink];
  c.fillRect(Math.round(e.x+side*x-(side<0?w-1:0)),Math.round(e.y+y),w,h);
 };
 if(e.reduced){if(t<.30){dot(0,-2,2,4,0,.85);dot(-2,0,6,2,0,.8);}return;}
 if(t<.27){
  const half=heavy?7:4;
  dot(-half,-1,half*2+2,3,1,.95);
  dot(0,-half,3,half*2+1,1,.9);
  dot(-half+2,0,half*2-2,2,0,1);
  dot(0,-half+2,2,half*2-3,0,1);
 }
 if(t<.44){
  const reach=heavy?20:12;
  for(let i=2;i<reach;i+=2)dot(i,-Math.round(i*.60),3,2,i<6?0:1,.94);
 }
 const n=heavy?12:defense?8:7;
 for(let i=0;i<n;i++){
  const vx=(i%3===0?-1:1)*(8+(i*7%17))*(heavy?1.48:1);
  const vy=(-12+(i*11%25))*(heavy?1.2:1),q=.22+t*.94;
  dot(vx*q,vy*q+9*t*t,i%3===0&&t<.55?3:2,t<.55?2:1,i%3,.94);
 }
}
function create(){
 let effects=[];
 function burst(owner,x,y,kind,side=1,reduced=false,foot=null,style=null,family=null,impactV2=false){
  const profile=Object.hasOwn(profiles,kind)&&profiles[kind];
  if(!owner||!profile||!Number.isFinite(x)||!Number.isFinite(y))return false;
  const defense=kind==='block'||kind==='parry';
  const skin=defense?null:(Object.hasOwn(styles,style)?style:kind==='arcane'?'arcane':'cut');
  const use=!defense&&Object.hasOwn(physical,family)&&physical[family].style===skin?family:null;
  const v2=!!impactV2&&(defense||skin==='cut');
  const ms=v2?(kind==='heavy'||kind==='impact'?185:defense?135:135):use?physical[use].cap:profile.ms;
  effects.push({owner,x,y,kind,style:skin,...(use?{family:use}:{}),...(v2?{impactV2:true}:{}),side:side<0?-1:1,foot:Number.isFinite(foot)?foot:null,age:0,cap:reduced?Math.min(ms,75):ms,reduced:!!reduced});
  if(effects.length>12)effects.shift();
  return true;
 }
 function tick(owner,ms){
  const dt=Math.max(0,Number(ms)||0);
  effects=effects.filter(e=>e.owner===owner&&(e.age+=dt)<e.cap);
 }
 function draw(ctx,owner){
  for(const e of effects){
   if(e.owner!==owner)continue;
   const p=profiles[e.kind],s=styles[e.style],t=e.age/e.cap,side=e.side,scale=e.reduced?.8:p.scale;
   const colors=s?.colors||p.colors;
   const rect=(dx,dy,w,h)=>ctx.fillRect(Math.round(e.x+dx),Math.round(e.y+dy),w,h);
   ctx.save();ctx.globalAlpha=(1-t)*.88;
   if(e.impactV2){drawImpactV2(ctx,e);}
   else if(e.family){drawPhysical(ctx,e);}
   else if(!s){
     if(t<.34){
       ctx.fillStyle=colors[0];rect(-2,-1,4,2);rect(-1,-3,2,6);
       if(!e.reduced){ctx.fillStyle=colors[1];rect(-10,-5,7,2);rect(4,-8,6,2);}
     }
     for(let i=0;i<(e.reduced?3:p.count);i++){
      const [x,y]=deflect[i],travel=.3+t*.9;ctx.fillStyle=colors[i%3];
      rect(x*travel*scale*side,y*travel*scale,2,2);
     }
   }else{
     if(t<.32){
      ctx.fillStyle=colors[0];rect(-2,-1,4,2);rect(-1,-2,2,4);
      if(!e.reduced){
       // A little stepped chip, directed with the blow; its highlight collapses quickly.
       const len=Math.round(s.length*scale*(1-t*1.35));
       for(let n=0;n<Math.max(1,len);n+=2){
        ctx.fillStyle=colors[n<4?0:n<len*.72?1:2];
        rect(n*side-(side<0?2:0),Math.round(n*s.y),2,n<4?2:1);
       }
       ctx.fillStyle=colors[1];rect(-3*side-(side>0?1:0),1,2,1);
      }
     }
     for(let i=0;i<(e.reduced?2:p.count);i++){
      const [x,y]=splinters[i],travel=.27+t*.86;
      ctx.fillStyle=colors[i%3];
      const unit=i===0&&t<.45&&!e.reduced?2:1;
      rect(x*travel*side*scale,(y+x*s.y*.46)*travel*scale+t*t*4,unit,unit);
     }
     if(s.ground&&e.foot!==null&&Math.abs(e.foot-e.y)<=15&&!e.reduced){
      ctx.globalAlpha=(1-t)*.33;ctx.fillStyle='#aa8565';
      for(let i=0;i<3;i++)rect((i%2?1:-1)*(2+i+t*6),e.foot-e.y-2-i-t*3,2,1);
     }
   }
   ctx.restore();
  }
 }
 return Object.freeze({burst,tick,draw,inspect:()=>effects.map(({owner,...e})=>({...e}))});
}
const api=Object.freeze({create,profiles,material});
if(typeof module==='object'&&module.exports)module.exports=api;else root.NoctarisContactFX=api;
})(globalThis);
