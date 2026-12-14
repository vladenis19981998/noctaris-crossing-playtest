/* Original, small Canvas overlays for the rogue. Cosmetic: no scene hooks, hit logic or timers. */
(function(root){
 'use strict';
 const TAU=Math.PI*2;
 const clamp=t=>Math.max(0,Math.min(1,t));
 const s=t=>{t=clamp(t);return t*t*(3-2*t);};
 const fall=t=>(1-clamp(t))**1.45;
 const tones=Object.freeze({
  cut:{life:282,light:'#fff2cd',mid:'#f0b467',edge:'#9b461f',clear:'#9b461f00'},
  venom:{life:410,light:'#eefabe',mid:'#b3d769',edge:'#668827',clear:'#66882700'},
  finish:{life:386,light:'#fff1d6',mid:'#f3ad6d',edge:'#a44d36',clear:'#a44d3600'},
  veil:{life:474,light:'#dfedf6',mid:'#95b6c7',edge:'#466475',clear:'#46647500'}
 });
 const silver=Object.freeze({light:'#f1eafa',mid:'#bd9bcf',edge:'#73538d',clear:'#73538d00'});
 const own=(obj,k)=>typeof k==='string'&&Object.hasOwn(obj,k);
 function create(kind,x,dir,reduced=false,accent=false){
  if(!own(tones,kind)||!Number.isFinite(x))return null;
  return {type:'rogueAbility',kind,x,dir:Number.isFinite(dir)&&dir<0?-1:1,age:0,duration:reduced?178:tones[kind].life,
   reduced:!!reduced,accent:!!accent};
 }
 function advance(f,dt){
  if(!f||!own(tones,f.kind)||!Number.isFinite(f.age)||!Number.isFinite(f.duration)||f.duration<=0)return false;
  if(Number.isFinite(dt)&&dt>0)f.age=Math.min(f.duration,f.age+dt);
  return f.age<f.duration;
 }
 function withState(c,fn){c.save();try{return fn();}finally{c.restore();}}
 function alpha(c,n){c.globalAlpha*=clamp(n);}
 function gradient(c,p,x,y,rx,ry,strength){
  if(strength<=0)return;
  withState(c,()=>{
   c.translate(x,y);c.scale(rx,ry);
   const g=c.createRadialGradient(0,0,0,0,0,1);
   g.addColorStop(0,p.light);g.addColorStop(.25,p.mid);g.addColorStop(.7,p.edge+'46');g.addColorStop(1,p.clear);
   c.fillStyle=g;alpha(c,strength);c.fillRect(-1,-1,2,2);
  });
 }
 function nick(c,p,t,rot,x=0,y=0,scale=1,opacity=1){
  const fade=fall(t)*opacity;
  if(fade<=0)return;
  withState(c,()=>{
   c.translate(x+.10*s(t),y-.032*s(t));c.rotate(rot);c.scale(scale,scale);
   const g=c.createLinearGradient(-.7,.21,.75,-.27);
   g.addColorStop(0,p.clear);g.addColorStop(.33,p.edge+'59');g.addColorStop(.67,p.mid);g.addColorStop(.86,p.light);g.addColorStop(1,p.clear);
   c.fillStyle=g;alpha(c,.72*fade);
   c.beginPath();c.moveTo(-.76,.255);c.bezierCurveTo(-.31,.05,.15,-.284,.71,-.265);
   c.bezierCurveTo(.30,-.205,-.11,.028,-.76,.255);c.closePath();c.fill();
   c.strokeStyle=p.light;c.lineWidth=.013;c.lineCap='round';
   c.beginPath();c.moveTo(-.16,.015);c.quadraticCurveTo(.23,-.205,.61,-.255);c.stroke();
  });
 }
 function marks(c,p,t,n,poison=false){
  const fade=fall(t);
  if(fade<=0)return;
  for(let i=0;i<n;i++){
   const k=(i*37%13)/13,v=(i*17%11)/11;
   const x=.12+k*.36+s(t)*(.10+v*.22);
   const y=(i%2?1:-1)*(.04+v*.15+s(t)*(.06+.10*k))+(poison?.27*t*t:0);
   withState(c,()=>{
    alpha(c,fade*(.45+v*.22));c.fillStyle=i%3?p.mid:p.light;c.strokeStyle=c.fillStyle;
    c.beginPath();
    if(poison){
     c.ellipse(x,y,.012+k*.014,.017+k*.024,-.25,0,TAU);c.fill();
    }else{
     c.lineWidth=.012+k*.004;c.lineCap='round';c.moveTo(x,y);c.lineTo(x-.036-v*.021,y+.026*(i%2?1:-1));c.stroke();
    }
   });
  }
 }
 function smoky(c,p,t){
  const drift=s(t);
  const fade=(1-t)**1.5;
  gradient(c,p,-.28-drift*.15,.20-drift*.18,.38+drift*.19,.10+drift*.085,.23*fade);
  gradient(c,p,.19+drift*.15,.14-drift*.25,.31+drift*.12,.17+drift*.13,.38*fade);
  gradient(c,p,.02,.04-drift*.28,.44+drift*.15,.22+drift*.10,.16*fade);
  for(let i=0;i<3;i++){
   withState(c,()=>{
    c.translate((i-1)*.19, .23-i*.14-drift*(.14+i*.035));
    c.scale(.92+drift*.32,.91+drift*.19);alpha(c,fade*(i===1?.31:.18));
    const line=c.createLinearGradient(-.39,0,.44,-.04);
    line.addColorStop(0,p.clear);line.addColorStop(.48,p.mid);line.addColorStop(.72,p.light);line.addColorStop(1,p.clear);
    c.strokeStyle=line;c.lineWidth=i===1?.025:.016;c.lineCap='round';
    c.beginPath();c.moveTo(-.42,.04);c.bezierCurveTo(-.21,.15,.04,-.19,.41,-.017);c.stroke();
   });
  }
 }
 function draw(c,f,w,h,ground){
  if(!c||!f||!own(tones,f.kind)||!Number.isFinite(f.age)||!Number.isFinite(f.duration)||f.duration<=0||
     f.age>=f.duration||!Number.isFinite(w)||!Number.isFinite(h)||!Number.isFinite(ground)||w<=0||h<=0)return;
  const pos=Number.isFinite(f.anchor?.x)?f.anchor.x:f.x;
  if(!Number.isFinite(pos)||pos<-.18||pos>1.18)return;
  const p=tones[f.kind],t=clamp(f.age/f.duration),mist=f.kind==='veil';
  const size=Math.max(20,Math.min(102,h*.205,w*.145));
  const y=Number.isFinite(f.originY)?f.originY:ground-size*(mist?.68:1.03);
  withState(c,()=>{
   c.translate(pos*w,y);c.scale(size*(f.dir<0?-1:1),size);
   if(f.reduced){
    gradient(c,p,0,mist?.13:0,mist?.48:.35,mist?.17:.23,(mist?.27:.34)*fall(t));
    return;
   }
   if(mist){smoky(c,p,t);return;}
   if(f.kind==='finish'){
    if(!f.bladeOwned){
     nick(c,p,clamp(t*1.17),-.13,-.07,.12,1.15,.9);
     if(t>=.085)nick(c,silver,clamp((t-.085)/.915),.82,.04,-.092,.89,.89);
    }
    gradient(c,p,.19,-.02,.37,.26,.25*fall(t*2.45));
    marks(c,p,t,f.accent?9:6);
   }else if(f.kind==='venom'){
    if(!f.bladeOwned)nick(c,p,clamp(t*1.5),.17,0,-.038,.88,.9);
    gradient(c,p,.21,-.036,.33,.24,.29*fall(t*1.85));
    marks(c,p,t,f.accent?7:4,true);
   }else{
    if(!f.bladeOwned)nick(c,p,t,-.13,0,.06,1,1);
    gradient(c,p,.19,-.011,.29,.21,.20*fall(t*2.45));
    marks(c,p,t,f.accent?7:4);
   }
  });
 }
 const api=Object.freeze({create,advance,draw});
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.NoctarisRogueAbilityFX=api;
})(globalThis);
