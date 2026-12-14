/* Grounded pixel FX for enemy motion. No actor, turn clock or damage edits. */
(() => {
 'use strict';
 const CELL_W=48,CELL_H=25,FRAMES=6,CAP=22;
 const modes={walk:0,run:1,attack:2};
 const rows={woodland:0,settlement:0,ruins:1,fortress:1,marsh:2,snow:3,boardwalk:4};
 const atlas=new Image();
 atlas.src='assets/fx/enemy-dust-v2.png';
 const heavy=/brute|ogre|golem|bear|troll|boar|crab|jailer|executioner|guardian|bodyguard|commandant|overseer|gargar/i;
 const light=/wolf|spider|hound|rat|crawler|insect|fugitive|archer|ranger|bow/i;
 const low=/wolf|hound|boar|spider|bear|crab|crawler/i;
 const aerial=/^(?:bat|wisp|ghost|specter|spectre|swampWisp|graveWisp|ridgeWisp)$/i;
 const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
 let owner,token,clock=0,enabled=false,width=0,height=0,tracks=new WeakMap(),puffs=[];
 function reset(next,serial){
  owner=next;token=serial;tracks=new WeakMap();puffs=[];
 }
 function profile(actor){
  const kinds=(actor.kind||'')+' '+(actor.anim?.pixelId||'');
  return {weight:heavy.test(kinds)?1.25:light.test(kinds)?.74:1,low:low.test(kinds)};
 }
 function emit(actor,mode,x,camera,material,height,direction,strong=false){
  if(!actor?.visible||actor.dead||!(height>0)||![x,camera].every(Number.isFinite)||aerial.test(actor.kind))return;
  const {weight}=profile(actor);
  // Minimum visual footprint at phone scale; heavy contact stays low but spreads further.
  const unit=clamp(height/141,.90,1.28);
  const dur=[355,470,510][mode]+(strong?80:0);
  const size=unit*weight*[1.16,1.57,1.65][mode]*(strong?1.33:1);
  while(puffs.length>=CAP)puffs.shift();
  puffs.push({x:x+camera,mode,row:(rows[material]??0)*3+mode,dir:direction>=0?1:-1,
   start:clock,dur,size,opacity:mode===modes.walk?.94:1});
 }
 function begin(game,serial,on,now,w,h){
  if(owner!==game||token!==serial||on!==enabled||w!==width||h!==height)reset(game,serial);
  clock=now;enabled=on;width=w;height=h;
 }
 function move(actor,{pose,x,travelX=x,y,ground,camera,material,height,active,phase}){
  if(!enabled)return;
  if(!actor?.visible||actor.dead||!active||!pose||Math.abs(y-ground)>3||aerial.test(actor.kind)){
   if(actor)tracks.delete(actor);
   return;
  }
  const pos=travelX+camera,key=pose.key||'',frame=pose.frame;
  const run=phase==='rush'||(phase!=='approach'&&phase!=='retreat'&&/(?:^|_)(?:run|dash|rush|charge_run|sprint)(?:_|$)/.test(key));
  const walk=phase==='approach'||phase==='retreat'||/(?:^|_)(?:walk|approach|retreat)(?:_|$)/.test(key);
  if(!run&&!walk){tracks.delete(actor);return;}
  const t=tracks.get(actor),mode=run?modes.run:modes.walk;
  if(!t||clock-t.at>95||Math.abs(pos-t.pos)>Math.max(64,height*.40)){
   tracks.set(actor,{key,mode,frame,pos,at:clock,last:-Infinity,distance:0,side:false});
   return;
  }
  const dx=pos-t.pos;
  t.pos=pos;t.at=clock;
  const changed=t.frame!==frame||t.key!==key||t.mode!==mode;
  t.frame=frame;t.key=key;t.mode=mode;
  const {weight,low:quadruped}=profile(actor);
  const threshold=clamp(height*(run?.052:.071)*weight,5,17);
  if(Math.abs(dx)<.15)return;
  t.distance+=Math.abs(dx);
  const minMs=(run?117:182)*clamp(weight,.78,1.15);
  if(t.distance<threshold||clock-t.last<minMs||(!changed&&t.distance<threshold*1.65))return;
  t.last=clock;t.distance=0;t.side=!t.side;
  const direction=Math.sign(dx),foot=(t.side?-1:1)*height*(quadruped?.15:.057);
  emit(actor,mode,x+foot,camera,material,height,direction);
 }
 function attack(actor,{x,y,ground,camera,material,height,direction,strong,time}){
  if(!enabled||Math.abs(y-ground)>3)return;
  clock=time;
  const lead=height*(profile(actor).low?.15:.09);
  emit(actor,modes.attack,x+direction*lead,camera,material,height,direction,strong);
 }
 function draw(c,camera,ground){
  for(let i=puffs.length-1;i>=0;i--)if(clock-puffs[i].start>=puffs[i].dur)puffs.splice(i,1);
  if(atlas.naturalWidth!==CELL_W*FRAMES||atlas.naturalHeight!==15*CELL_H||!puffs.length)return;
  c.save();
  c.imageSmoothingEnabled=false;
  for(const p of puffs){
   const age=clamp((clock-p.start)/p.dur,0,.999);
   const f=Math.floor(age*FRAMES);
   const w=Math.round(CELL_W*p.size),h=Math.round(CELL_H*p.size*.80);
   const origin=p.mode===2?.35:.25;
   c.save();c.translate(Math.round(p.x-camera),Math.round(ground)+1);
   c.scale(-p.dir,1);
   c.globalAlpha*=p.opacity*(1-Math.pow(age,1.7));
   c.drawImage(atlas,f*CELL_W,p.row*CELL_H,CELL_W,CELL_H,-Math.round(w*origin),-h,w,h);
   c.restore();
  }
  c.restore();
 }
 window.NoctarisEnemyDust=Object.freeze({begin,move,attack,draw});
})();
