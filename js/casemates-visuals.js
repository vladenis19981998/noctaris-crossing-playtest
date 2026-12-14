/* Casemates contact lighting. Presentation only: no modifications to actor
   cels, combat clocks, collision, RNG, or color palettes. */
(function(root,make){
  'use strict';
  const api=make();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.NoctarisCasematesVisuals=api;
})(typeof globalThis==='undefined'?window:globalThis,function(){
  'use strict';
  const HEAVY=new Set(['brute','casWarden','casExecutioner','casCommandant']);
  const MAX=14, MIN_STEP=.0045, STEP_COOLDOWN=150;
  const bounded=(n,min,max)=>Math.max(min,Math.min(max,n));
  const range=(n,fallback)=>Number.isFinite(n)?n:fallback;

  function create(getCanvas){
    let shadow=null,dustSprite=null,elapsed=0,serial=0;
    let trails=new WeakMap();
    const dust=[];
    function reset(){
      dust.length=0;trails=new WeakMap();elapsed=0;serial=0;
    }
    function disableMotion(){
      dust.length=0;trails=new WeakMap();
    }
    function update(ms,enabled){
      if(!enabled){disableMotion();return;}
      const dt=bounded(range(ms,0),0,80);elapsed+=dt;
      for(let i=dust.length-1;i>=0;i--){
        dust[i].age+=dt;
        if(dust[i].age>=dust[i].life)dust.splice(i,1);
      }
    }
    function emit(x,impact,kind){
      if(!HEAVY.has(kind)||!Number.isFinite(x))return false;
      const count=impact?5:3;
      while(dust.length>MAX-count)dust.shift();
      const offset=(serial++%3)-1;
      for(let i=0;i<count;i++){
        const direction=(i+offset)%2===0?-1:1;
        dust.push({x,age:0,life:(impact?370:285)+i*17,
          dx:direction*(8+i*(impact?6:4)),height:4+(i%3)*(impact?2.8:2),
          radius:(impact?7:5)+(i%3)*1.6,opacity:impact ? .30 : .24});
      }
      return true;
    }
    // Footfall comes from a grounded walk cel crossing, not from elapsed time.
    // A new enemy entering or restarting a clip does not create a phantom step.
    function observeStep(actor,{x,kind,key,frame,count,contactFrames,visible=true,dead=false,lift=0}){
      if(!actor||!visible||dead||!HEAVY.has(kind)||!Number.isFinite(x)||!Number.isInteger(frame))return false;
      const previous=trails.get(actor);
      if(previous?.key===key&&previous.frame===frame)return false;
      const next={x,key,frame,last:previous?.last??-Infinity};
      trails.set(actor,next);
      if(!previous||previous.key!==key||!/(?:_run|_walk)$/.test(key)||lift>1||
         previous.frame===frame||Math.abs(x-previous.x)<MIN_STEP||
         elapsed-previous.last<STEP_COOLDOWN)return false;
      const contacts=Array.isArray(contactFrames)?contactFrames:[0,Math.floor(count/2)];
      if(!contacts.includes(frame))return false;
      next.last=elapsed;
      return emit(x,false,kind);
    }
    function makeShadow(){
      const canvas=getCanvas(96,32);if(!canvas)return null;
      const c=canvas.getContext('2d');if(!c)return null;
      c.setTransform(48,0,0,12,48,16);
      const g=c.createRadialGradient(0,0,0,0,0,1);
      g.addColorStop(0,'rgba(9,8,11,.67)');g.addColorStop(.35,'rgba(9,8,11,.50)');
      g.addColorStop(.72,'rgba(9,8,11,.17)');g.addColorStop(1,'rgba(9,8,11,0)');
      c.fillStyle=g;c.fillRect(-1,-1,2,2);
      return canvas;
    }
    function makeDust(){
      const canvas=getCanvas(32,24);if(!canvas)return null;
      const c=canvas.getContext('2d');if(!c)return null;
      const blobs=[[16,13,10,.46],[9,13,5,.28],[22,10,6,.30],[15,8,5,.23]];
      for(const [x,y,r,a] of blobs){
        const g=c.createRadialGradient(x,y,0,x,y,r);
        g.addColorStop(0,'rgba(176,156,139,'+a+')');
        g.addColorStop(.62,'rgba(151,137,125,'+(a*.4)+')');
        g.addColorStop(1,'rgba(151,137,125,0)');
        c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
      }
      return canvas;
    }
    function drawShadow(c,body,W,ground){
      if(!body?.visible||!Number.isFinite(body.x))return;
      const height=bounded(range(body.height,165),92,250);
      const lift=Math.max(0,range(body.lift,0));
      const landed=body.dead&&body.landed;
      const width=height*(landed ? .59 : body.heavy ? .43 : .36);
      const spread=1+Math.min(.23,lift/200);
      const x=body.x*W+(landed?(body.faceLeft?1:-1)*width*.07:0);
      c.globalAlpha=bounded(.94-lift*.022,.18,.94);
      c.drawImage(shadow,x-width*spread/2,ground-height*.067+2,width*spread,height*.134);
    }
    function draw(c,W,ground,actors,motion=true){
      if(!(W>0)||!Number.isFinite(ground))return;
      shadow=shadow||makeShadow();
      c.save();
      if(shadow)for(const body of actors)drawShadow(c,body,W,ground);
      if(motion&&dust.length){
        dustSprite=dustSprite||makeDust();
        if(dustSprite)for(const p of dust){
          const k=p.age/p.life;
          const grow=1+k*.45;
          c.globalAlpha=p.opacity*(1-k)*(1-k);
          const x=p.x*W+p.dx*k,y=ground+2-p.height*(1-(1-k)**2);
          c.drawImage(dustSprite,x-p.radius*grow,y-p.radius*.64*grow,p.radius*2*grow,p.radius*1.28*grow);
        }
      }
      c.restore();
    }
    return Object.freeze({reset,update,observeStep,impact:(x,kind)=>emit(x,true,kind),draw,get particleCount(){return dust.length;}});
  }
  function hudPlacement({width,ground,solidHeight,mage=false,boss=false,enemyX}){
    const zoom=width<=700?.76:boss?.86:.91;
    // On compact displays even a perfectly raised bar is not enough for a
    // raised mace. The fixed central gap is between the two sets of controls.
    const dockY=mage?47:35;
    if(width<=700)return {x:width*.46,y:dockY,zoom};
    const head=ground-solidHeight;
    const y=head-(mage?25:44)*zoom;
    if(y<dockY)return {x:width*.46,y:dockY,zoom};
    return {x:Math.min(enemyX-12,width*.65),y,zoom};
  }
  return Object.freeze({create,hudPlacement,isHeavy:kind=>HEAVY.has(kind),maxParticles:MAX});
});
