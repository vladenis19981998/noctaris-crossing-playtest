(() => {
 'use strict';
 const params=new URLSearchParams(location.search);
 const testMode=params.get('mageLab')==='1'&&params.get('combatLab')==='1';
 const root=new URL('../assets/mage-effects/',document.currentScript.src);
 const fireBodyPath=new URL('../assets/heroes/archmage-v13-pixel/fireball-lastfaith-v1.webp',document.currentScript.src);
 const requested={},status=window.noctarisMageV13={status:'idle',body:'waiting',optionalMissing:[]};
 const idleDefaults={file:'idle.webp',width:2048,height:1088,frames:8,cols:4,fw:512,fh:544,pivotX:200,pivotY:498,
  frameDurations:[333,334,333,333,333,333,334,333],fps:2.9996250468691414,loop:true,scale:.329525,smooth:true,authoredContour:true};
 const bodyKeys={idle:'mage_idle',walk:'mage_walk',attack:'mage_attack1',hit:'mage_hurt',death:'mage_dead',cast:'mage_cast',fireball:'mage_fire_cast',frost_ring:'mage_frost_ring',sky_lightning:'mage_sky_lightning',arcane_shield:'mage_arcane_shield'};
 const extraBody=['loot','stun','potion'];
 const clamp01=v=>Math.max(0,Math.min(1,v));
 let frostRoot=null,frostBreak=[],frostIdle=null;
 const manaSurge={durationMs:3000,cooldownMs:MAGE_BALANCE.surgeCooldownMs,manaPerSecond:MAGE_BALANCE.surgeFractionPerSecond,pulseMs:500};
 const manaReducedMotion=window.matchMedia?.('(prefers-reduced-motion: reduce)');
 let channel=null,channelFade=null;
 const sealRules={mana:26,cooldownMs:11000,placeMs:360,armMs:650,lifetimeMs:6000,power:1.55};
 let fireSeal=null,sealBurst=null;
 let m,activeGame=null,pendingGame=null,images={},spell=null,barrier=null,events=[],nextPuff=0,installed=false;
 const mode=()=>!!m&&activeGame===game&&game?.player?.class==='mage';
 const playing=()=>mode()&&game.inCombat&&!isGameplayPaused()&&game.player.hp>0&&!playerVisual.dead&&game.enemyHp>0;
 const goodTarget=o=>playing()&&o.game===game&&game.enemies[game.currentEnemyIndex]===o.enemy;
 const get=key=>m.clips[key];
 const cursor=(dur,t)=>{let k=0;while(k<dur.length-1&&t>=dur[k])t-=dur[k++];return k;};
 const sum=dur=>dur.reduce((a,b)=>a+b,0);
 const rankValue=(key,ctx)=>window.NoctarisMageRanks?.value(game?.player,key,ctx)??0;
 const rankCost=(p,key,cost)=>window.NoctarisMageRanks?.cost(p,key,cost)??cost;
 const rankCooldown=(p,key,cd)=>window.NoctarisMageRanks?.cooldown(p,key,cd)??cd;
 const rankEvent=(p,key)=>window.NoctarisMageRanks?.event(p,key);
 const rankDamage=(p,key,raw)=>window.NoctarisMageRanks?.damage(p,key,raw,mageRankContext())??raw;
 const owner=()=>Boolean(mode()&&(barrier||spell||channel||fireSeal?.placing||mageFireball.active));
 const frame=(name,t)=>cursor(get(name).frameDurations,t);
 const floor=H=>getCharacterGroundY(H*.68);
 const hero=(W,H)=>({x:playerVisual.x*W,y:floor(H)});
 const castHand=(W,H,fi)=>{const a=hero(W,H),q=get('fireball'),[x,y]=q.right_hand_socket_xy[Math.min(3,fi)];
  return {x:a.x+(x-q.pivotX)*q.scale,y:a.y+(y-q.pivotY)*q.scale};};
 const target=(W,H)=>typeof mageEnemyHitAnchor==='function'?mageEnemyHitAnchor(currentEnemyVisual,W,H*.68):{x:(currentEnemyVisual?.x??.72)*W,y:floor(H)-76};
 function pose(key,i,t){
  const a=playerVisual.anim;if(!a||!SPRITE_CFG[key])return;
  if(a.key!==key)a.play(key,true);
  a.frame=i;a.time=t;a.finished=false;
 }
 function loadImage(name){
  if(images[name])return Promise.resolve([name,images[name]]);
  if(requested[name])return requested[name];
  requested[name]=new Promise((ok,fail)=>{
   const img=new Image(),url=new URL(name,root);url.searchParams.set('v','13.1');
   img.decoding='async';img.onload=()=>{images[name]=img;ok([name,img]);};
   img.onerror=()=>fail(Error('Не открывается '+name));img.src=url;
  }).finally(()=>{delete requested[name];});
  return requested[name];
 }
 function installIdle(){
  const im=window.NoctarisMagePixel?.image('idle');if(!im)return false;
  SPRITES.mage_idle=im;SPRITE_CFG.mage_idle={...(m?get('idle'):idleDefaults),magePixelClip:'idle'};status.body='v13';
  return true;
 }
 function preloadIdle(){
  return window.NoctarisMagePixel.preload().then(ok=>ok&&installIdle());
 }
 function drawFallback(c,x,y,flip,contour){
  if(!window.NoctarisMagePixel?.status.ready)return false;
  const k=idleDefaults.scale;
  c.save();c.translate(Math.round(x),Math.round(y));if(flip)c.scale(-1,1);
  const drew=window.NoctarisMagePixel.draw(c,'idle',0,k,{scale:k,magePixelClip:'idle'},contour);
  c.restore();return drew;
 }
 function useKey(k,key,sequence=null){
  const q=get(k);
  SPRITES[key]=window.NoctarisMagePixel.image(k);
  SPRITE_CFG[key]={...q,magePixelClip:k,sequence,frameDurations:sequence?sequence.map(i=>q.frameDurations[i]):q.frameDurations};
 }
 function install(idleOnly=false){
  if(!m||idleOnly)return installIdle();
  installIdle();
  if(idleOnly)return true;
  for(const [k,key] of Object.entries(bodyKeys))useKey(k,key);
  for(const k of extraBody)installExtraArt(k);
  for(const st of get('arcane_shield').states){
   const key='mage_shield_'+st.id;
   useKey('arcane_shield',key,st.frames);SPRITE_CFG[key].loop=st.loop;
  }
  for(const [a,b] of [['mage_run','mage_walk'],['mage_attack','mage_attack1'],['mage_attack2','mage_attack1'],['mage_attack3','mage_attack1']]){
   SPRITES[a]=SPRITES[b];SPRITE_CFG[a]=SPRITE_CFG[b];
  }
  // Existing context-specific actions stay available when the new pack has no replacement.
  for(const [key,base,seq] of [['mage_start_walk','walk',[0,1,2]],['mage_stop_walk','walk',[6,7,0]]]){
   useKey(base,key,seq);SPRITE_CFG[key].loop=false;
  }
  for(let i=0;i<3;i++){
   const key='mage_shield_cancel_'+i;useKey('arcane_shield',key,Array.from({length:i+1},(_,j)=>i-j));SPRITE_CFG[key].loop=false;
  }
  return true;
 }
 function activate(candidate){
  pendingGame=candidate;
  preloadIdle();
  return wake().then(()=>{commitIfReady();return mode();}).catch(error=>{console.warn('Mage V13: using original assets',error);return false;});
 }
 function commitIfReady(){
  if(!m||!pendingGame||pendingGame!==game||game.player?.class!=='mage'||mageFireball.active)return;
  if(game.inCombat&&playerVisual.anim&&!playerVisual.anim.finished&&!['mage_idle','mage_walk','mage_run'].includes(playerVisual.anim.key))return;
  activeGame=game;pendingGame=null;spell=null;barrier=null;channel=null;channelFade=null;fireSeal=null;sealBurst=null;events=[];install(false);
  if(!playerVisual.dead&&playerVisual.anim?.key==='mage_idle')playerVisual.anim.play('mage_idle',true);
  status.status='ready';updateUI();
 }
 function installExtraArt(k){
  const q=m?.clips[k];
  if(!q||!window.NoctarisMagePixel.image(k))return false;
  if(k==='potion'){useKey(k,'mage_use_potion');return true;}
  for(const st of q.phases){
   useKey(k,st.key,st.sequence);Object.assign(SPRITE_CFG[st.key],{frameDurations:st.frameDurations,loop:st.loop});
   if(k==='loot')Object.assign(SPRITE_CFG[st.key],{lootContactX:q.contactSocket[0],lootSearchMs:q.searchMs,authoredMageLoot:true});
  }
  if(k==='stun'){SPRITES.mage_stun=SPRITES.mage_stun_sustain;SPRITE_CFG.mage_stun=SPRITE_CFG.mage_stun_sustain;}
  return true;
 }
 function enterStun(){
  if(!mode())return false;
  interruptManaSurge();
  if(fireSeal?.placing)fireSeal=null;
  // Stop combat actions even while the authored stun sprite is still loading.
  spell=null;barrier=null;mageFireball.cancel();
  if(!SPRITE_CFG.mage_stun_entry)return false;
  pose('mage_stun_entry',0,0);
  return true;
 }
 function stunPose(remaining,elapsed){
  const q=m?.clips.stun;
  if(!mode()||!q||!SPRITE_CFG.mage_stun_entry)return false;
  const [entry,hold,recover]=q.phases;
  const st=remaining<=recover.durationMs?recover:elapsed<entry.durationMs?entry:hold;
  const t=st===recover?recover.durationMs-remaining:st===entry?elapsed:(elapsed-entry.durationMs)%hold.durationMs;
  pose(st.key,cursor(st.frameDurations,Math.max(0,t)),0);
  return true;
 }
 function wake(){
  if(requested.ready)return requested.ready;
  status.status='loading';
  requested.ready=(async()=>{
   if(!await preloadIdle())throw Error('Не загружены пиксельные кадры мага');
   let data;
   const descriptor=document.getElementById('noctaris-mage-v13-manifest');
   if(descriptor?.textContent)data=JSON.parse(descriptor.textContent);
   else{const r=await fetch(new URL('timing.json',root));if(!r.ok)throw Error('Не загружен манифест мага');data=await r.json();}
   if(data.source_atlas_version!==13)throw Error('Ожидался маг V13');
   const vfx=data.effects_files.map(q=>q.file);
   // No missing particle texture may prevent the hero from appearing or casting.
   (async()=>{for(let i=0;i<vfx.length;i+=2){
    const names=vfx.slice(i,i+2),results=await Promise.allSettled(names.map(loadImage));
    results.forEach((v,j)=>{if(v.status==='rejected')status.optionalMissing.push(names[j]);});
   }})();
   m=data;
   status.actions=Object.fromEntries(extraBody.map(key=>[key,data.clips[key]?'ready':'fallback']));
   Object.assign(CLASS_EXTRA_SKILLS.mage[0],{name:'Кольцо льда',desc:'Примораживает врага с любой дистанции (базово 2,4 с). Повторное нажатие раскалывает лёд'});
   Object.assign(CLASS_EXTRA_SKILLS.mage[1],{name:'Небесная молния',desc:'Прерывает атаку и оглушает. Базово 1,2 с (босса на 0,7 с)'});
   preloadFireBody();
   if(!installed){hookFireball();installed=true;}
   return true;
  })().catch(error=>{requested.ready=null;status.status='fallback';status.error=error.message;throw error;});
  return requested.ready;
 }
 function effect(type,x,y){
  if(gameSettings.effects)events.push({type,x,y,age:0,game});
 }
 function sprite(c,file,rect,x,y,px,py,scale,opacity=1,blend='source-over'){
  if(!images[file]||opacity<=0)return;
  const [sx,sy,sw,sh]=rect;
  c.save();c.globalAlpha=clamp01(opacity);c.globalCompositeOperation=blend;
  c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
  c.drawImage(images[file],sx,sy,sw,sh,x-px*scale,y-py*scale,sw*scale,sh*scale);c.restore();
 }
 const strip=(c,file,i,cw,ch,p,x,y,scale,opacity,blend)=>sprite(c,file,[i*cw,0,cw,ch],x,y,...p,scale,opacity,blend);
 const fireFlight=460; // Visual travel window, separate from the cast-bar time.
 const fireCastTotal=()=>(get('fireball').casting?.duration_ms??2000)-rankValue('cast:fire');
 const firePrep=()=>fireCastTotal()-get('fireball').event.time_ms;
 let fireOrigin=null,fireOwner=null,fireBody=null,fireAuthored=false;
 const firePoseStarts=[0,160,355,630,995,1610,2000,2060,2130,2235,2410,2580];
 const fireHooks=[[38,-125],[53,-125],[56,-107],[45,-117],[47,-115],[65,-107],[109,-98],[101,-98],[89,-93],[55,-123],[43,-128],[38,-124]];
 function preloadFireBody(){
  if(fireBody)return;
  fireBody=new Image();fireBody.decoding='async';fireBody.src=fireBodyPath.href;
 }
 function firePoseCel(t){
  const release=fireCastTotal(),v=t<release?2000*t/Math.max(1,release):2000+t-release;
  let i=0;
  while(i<firePoseStarts.length-1&&v>=firePoseStarts[i+1])i++;
  return i;
 }
 function drawFireBody(c,anim,scale,contour){
  if(!fireAuthored||!mode()||!mageFireball.active||fireOwner!==game||(!(playerVisual.anim===anim||anim.contactVisual===playerVisual))||
     !['mage_cast','mage_fire_cast'].includes(anim.key))return false;
  if(contour==='only')return true;
  const i=firePoseCel(mageFireball.time),k=scale/idleDefaults.scale;
  c.save();c.imageSmoothingEnabled=false;
  c.drawImage(fireBody,(i%4)*220,Math.floor(i/4)*180,220,180,
   Math.round(-110*k),Math.round(-168*k),Math.round(220*k),Math.round(180*k));
  c.restore();return true;
 }
 function fireHook(W,H,i){
  const a=hero(W,H),q=get('fireball'),k=(SPRITE_CFG[playerVisual.anim?.key]?.scale??q.scale)/idleDefaults.scale,[x,y]=fireHooks[i];
  return {x:a.x+x*k,y:a.y+y*k};
 }
 const fireColors=['#663925','#9b572f','#d18843','#f2bf75','#fff0c8'];
 function firePoly(c,points,color,alpha){
  c.globalAlpha=alpha;c.fillStyle=fireColors[color];c.beginPath();
  points.forEach(([x,y],i)=>{const a=2*Math.round(x/2),b=2*Math.round(y/2);if(i)c.lineTo(a,b);else c.moveTo(a,b);});
  c.closePath();c.fill();
 }
 function fireSpark(c,x,y,age,alpha){
  const n=1+age*.5,at=arr=>arr.map(([i,j])=>[x+i*n,y+j*n]);
  firePoly(c,at([[-15,-1],[-4,-3],[-13,-11],[-3,-7],[2,-16],[5,-5],[22,-4],[7,2],[13,10],[2,5],[-5,13],[-5,5],[-15,6]]),2,.76*alpha);
  firePoly(c,at([[-8,1],[-2,-3],[2,-11],[4,-3],[13,-4],[6,1],[9,4],[2,2],[-3,7],[-2,2]]),4,alpha);
 }
 function paintFireCharge(c,x,y,progress,time,reduced){
  c.save();
  const r=(3+progress*7)*(reduced?1:.88+.12*Math.sin(time*.022));
  const at=arr=>arr.map(([i,j])=>[x+i*r,y+j*r]);
  if(progress>.29){
   firePoly(c,at([[-1,0],[-.6,-.6],[.2,-1],[1,-.3],[1,.3],[.2,1],[-.6,.7]]),2,progress*.90);
   firePoly(c,at([[-.55,0],[0,-.63],[.62,0],[.1,.5]]),4,progress*.91);
  }
  if(!reduced)for(let j=0;j<20;j++){
   const seed=i=>((i*i*149+i*312+31)%997)/997;
   const s=(time*.0011+seed(j*11))%1,a=j*2.39+time*.006,d=(1-s)*(10+30*progress);
   if(seed(j*5+5)>=progress*.86+.15)continue;
   c.globalAlpha=progress*(.37+s*.55);c.fillStyle=fireColors[1+j%3];
   const q=j%4===0&&progress>.72?4:2;
   c.fillRect(Math.floor((x+Math.cos(a)*d)/2)*2,Math.floor((y+Math.sin(a)*d)/2)*2,q,q);
  }
  c.restore();
 }
 function paintFireMissile(c,x,y){
  c.save();const at=arr=>arr.map(([i,j])=>[x+i,y+j]);
  firePoly(c,at([[14,0],[5,-7],[-8,-7],[-31,-4],[-21,1],[-45,3],[-13,8],[5,7]]),1,.86);
  firePoly(c,at([[14,0],[5,-6],[-10,-4],[-27,0],[-8,5],[5,6]]),2,.94);
  firePoly(c,at([[14,0],[7,-4],[0,-4],[-11,0],[0,4],[7,3]]),4,1);
  c.restore();
 }
 const firePath=(W,H,t)=>{
  const a=fireOrigin?{x:fireOrigin.xFraction*W,y:floor(H)+fireOrigin.groundOffset}:castHand(W,H,3);
  const b=target(W,H),u=clamp01(t/fireFlight);
  return {x:a.x+(b.x-a.x)*u,y:a.y+(b.y-a.y)*u-15*Math.sin(Math.PI*u)};
 };
 const prepSockets=[[134,274],[149,254],[169,249],[185,215],[191,198],[199,187],[200,187],[201,187]];
 function prepHand(W,H,i){
  const a=hero(W,H),q=get('cast'),[x,y]=prepSockets[i];
  return {x:a.x+(x-q.pivotX)*q.scale,y:a.y+(y-q.pivotY)*q.scale};
 }
 const castBar=document.getElementById('mage-cast-bar');
 function updateCastBar(W,H,progress){
  if(!castBar)return;
  if(progress==null){castBar.hidden=true;return;}
  const plate=typeof mageHeroOverheadLayout==='function'?mageHeroOverheadLayout(W,H):null;
  const a=hero(W,H),width=plate?.castW??Math.min(146,W*.39);
  const x=Math.round(plate?plate.x-width/2:Math.max(8,Math.min(W-width-8,a.x-width/2)));
  const y=Math.round(plate?.castY??Math.max(15,a.y-181));
  castBar.style.left=x+'px';castBar.style.top=y+'px';castBar.style.width=width+'px';
  castBar.style.setProperty('--cast-progress',clamp01(progress).toFixed(3));
  castBar.hidden=false;
 }
 // Keep hand light local and use ordinary alpha blending on mobile canvases.
 function drawChargeLight(c,x,y,progress){
  const radius=14+22*progress;
  c.save();
  c.globalAlpha=1;c.globalCompositeOperation='source-over';
  const g=c.createRadialGradient(x,y,0,x,y,radius);
  g.addColorStop(0,'rgba(255,217,150,'+(.15+.40*progress)+')');
  g.addColorStop(.52,'rgba(255,139,58,'+(.12+.18*progress)+')');
  g.addColorStop(1,'rgba(255,139,58,0)');
  c.fillStyle=g;c.fillRect(x-radius,y-radius,2*radius,2*radius);
  c.restore();
 }
 function hookFireball(){
  const old={start:mageFireball.start,update:mageFireball.update,draw:mageFireball.draw,frameAt:mageFireball.frameAt,inspect:mageFireball.inspect,impact:mageFireImpact.begin,cancel:mageFireball.cancel};
  mageFireball.frameAt=function(t){
   if(!mode())return old.frameAt.call(this,t);
   return t<firePrep()?frame('cast',t):frame('fireball',t-firePrep());
  };
  mageFireball.inspect=function(){
   const data=old.inspect.call(this);if(!mode())return data;
   return {...data,casting:!!(this.active&&!this.released),castProgress:this.active?clamp01(this.time/fireCastTotal()):0,castDurationMs:fireCastTotal()};
  };
  mageFireball.start=function(opts){
   if(mode()&&(barrier||spell||channel||fireSeal?.placing))return false;
   const ok=old.start.call(this,opts);
   if(ok&&mode()){
    nextPuff=54;fireOrigin=null;fireOwner=game;
    fireAuthored=fireBody?.complete&&fireBody.naturalWidth===880&&fireBody.naturalHeight===540;
    pose('mage_cast',0,0);
   }
   return ok;
  };
  mageFireball.cancel=function(){
   const owns=mode()&&this.active&&['mage_cast','mage_fire_cast'].includes(playerVisual.anim?.key);
   old.cancel.call(this);fireAuthored=false;updateCastBar(0,0,null);
   if(owns&&!playerVisual.dead&&game.player.hp>0)playerVisual.anim.play('mage_idle',true);
  };
  mageFireImpact.begin=function(x,y,crit,impact){
   if(!mode())return old.impact.call(this,x,y,crit,impact);
   if(fireAuthored){const q=target(canvas.clientWidth,canvas.clientHeight);effect('fire_authored_hit',q.x,q.y);}
   else{effect('fire_hit',x+19,y);effect('fire_smoke',x+19,y-5);}
   if(gameSettings.effects&&get('fireball').vfx.targetBurn&&impact?.damage>0&&!impact.blocked&&currentEnemyVisual){
    const victim=currentEnemyVisual;
    events=events.filter(e=>!(e.type==='fire_burn'&&e.victim===victim));
    events.push({type:'fire_burn',victim,age:0,game});
   }
  };
  mageFireball.update=function(dt){
   if(!mode())return old.update.call(this,dt);
   if(!this.active)return;
   if(fireOwner!==game||(!this.stillValid()&&!(this.hit&&!playerVisual.dead&&game.player.hp>0))){this.cancel();return;}
   if(isGameplayPaused())return;
   const past=this.time;this.time+=Math.max(0,Number(dt)||0);
   const release=fireCastTotal(),hit=release+fireFlight;
   if(past<release&&this.time>=release){
    const W=canvas.clientWidth,H=canvas.clientHeight,q=fireAuthored?fireHook(W,H,6):castHand(W,H,3);
    fireOrigin={xFraction:q.x/Math.max(1,W),groundOffset:q.y-floor(H)};
    this.released=true;playSound('swing');
   }
   while(!fireAuthored&&nextPuff<fireFlight&&this.time-release>=nextPuff){
    const q=firePath(canvas.clientWidth,canvas.clientHeight,nextPuff);
    effect('fire_smoke',q.x-14,q.y);nextPuff+=54;
   }
   if(past<hit&&this.time>=hit)this.resolveHit();
   if(this.time>=Math.max(hit,firePrep()+sum(get('fireball').frameDurations))){
    this.active=false;this.enemy=null;fireAuthored=false;
    if(!playerVisual.dead&&['mage_cast','mage_fire_cast'].includes(playerVisual.anim?.key))playerVisual.anim.play('mage_idle',true);
   } else if(!playerVisual.dead){
    const name=this.time<firePrep()?'cast':'fireball';
    pose(bodyKeys[name],this.frameAt(this.time),0);
   }
  };
  mageFireball.draw=function(c,W,H){
   if(!mode()){updateCastBar(0,0,null);return old.draw.call(this,c,W,H);}
   if(!this.active||!this.stillValid()){updateCastBar(0,0,null);return;}
   const t=this.time-fireCastTotal(),q=get('fireball').vfx;
   updateCastBar(W,H,t<0?this.time/fireCastTotal():null);
   if(fireAuthored){
    if(!gameSettings.effects)return;
    const reduced=!!manaReducedMotion?.matches;
    if(t<0){
     const u=clamp01(this.time/fireCastTotal()),hand=fireHook(W,H,firePoseCel(this.time));
     if(u>.185)paintFireCharge(c,hand.x,hand.y,clamp01((u-.185)/.815),u*2000,reduced);
    }else if(t<fireFlight){
     const p=firePath(W,H,t);paintFireMissile(c,p.x,p.y);
     if(!reduced&&t<90&&fireOrigin){
      c.save();fireSpark(c,fireOrigin.xFraction*W,floor(H)+fireOrigin.groundOffset,t/90,1-t/90);c.restore();
     }
    }
    return;
   }
   if(t<0){
    const i=this.frameAt(this.time),hand=this.time<firePrep()?prepHand(W,H,i):castHand(W,H,i);
    const progress=clamp01(this.time/fireCastTotal());
    if(gameSettings.effects&&progress>.04){
     drawChargeLight(c,hand.x,hand.y,progress);
     strip(c,q.file,Math.min(2,Math.floor(progress*3)),128,128,[78,62],hand.x,hand.y,.32+.33*progress,.42+.48*progress);
    }
   }else if(gameSettings.effects&&t<fireFlight){
    const p=firePath(W,H,t);glow(c,p.x,p.y,.74,.34);
    strip(c,q.file,3+Math.floor(t/50)%3,128,128,[78,62],p.x,p.y,.87,1);
   }
  };
 }
 function autoProjectile(c,x,y,age,angle,critical){
  const v=m?.autoProjectile?.projectile;
  if(!v||!images[v.file])return false;
  const ms=v.frames.map(f=>f.duration_ms),f=v.frames[cursor(ms,age%sum(ms))];
  c.save();c.translate(x,y);c.rotate(angle);
  sprite(c,v.file,f.rect,0,0,...v.pivot_xy,critical?.79:.69);
  c.restore();return true;
 }
 function autoImpact(x,y){if(m?.autoProjectile?.impact&&images[m.autoProjectile.impact.file])effect('auto_hit',x,y);}
 function continueWalk(a){
  if(!mode()||a.key!=='mage_start_walk'||!a.finished)return false;
  a.play('mage_walk',true);a.frame=3;return true;
 }
 function stopWalk(a){
  if(!mode()||!['mage_walk','mage_start_walk','mage_run'].includes(a.key))return false;
  const current=SPRITE_CFG[a.key].sequence?.[a.frame]??a.frame;
  const seq=[];for(let i=0;i<4;i++){const f=(current+i)%8;seq.push(f);if(f===0||f===4)break;}
  useKey('walk','mage_stop_walk',seq);SPRITE_CFG.mage_stop_walk.loop=false;
  a.play('mage_stop_walk',true);return true;
 }
 function glow(c,x,y,sc,opacity){
  const f=get('fireball').vfx.local_light;
  strip(c,f.file,0,128,128,f.pivot_xy,x,y,sc,opacity,'lighter');
 }
 function useExtra(slot,allowRecast=true){
  if(allowRecast&&slot===0&&canShatterFrost())return shatterFrost();
  if(!playing()||owner()||!combatGcdReady()||isWarriorStunned())return false;
  const key=slot===0?'frost_ring':slot===1?'sky_lightning':null;if(!key)return false;
  const p=game.player,base=CLASS_EXTRA_SKILLS.mage[slot],tag=slot===0?'frost':'lightning',now=Date.now();
  const cost=rankCost(p,tag,Math.ceil(base.cost*(1+Math.max(0,p.level-1)*.07)));
  p.extraSkillCooldowns??=[0,0];
  if(now<p.extraSkillCooldowns[slot]||p.mana<cost)return false;
  p.mana-=cost;p.extraSkillCooldowns[slot]=now+rankCooldown(p,tag,base.cooldown);startCombatGcd();
  spell={key,t:0,hit:false,enemy:game.enemies[game.currentEnemyIndex],game,base};
  pose(bodyKeys[key],0,0);updateUI();return true;
 }
 const frostConfig=()=>m?.clips?.frost_ring?.root;
 function rooted(visual){
  return !!(visual&&frostRoot&&frostRoot.visual===visual&&frostRoot.game===game&&game?.inCombat&&
    frostRoot.remaining>0&&game.enemyHp>0&&!visual.dead&&frostRoot.enemy===game.enemies[game.currentEnemyIndex]);
 }
 function canShatterFrost(){
  const cfg=frostConfig();
  return !!(cfg&&playing()&&rooted(currentEnemyVisual)&&frostRoot.age>=sum(cfg.formation.frame_ms)&&
    !isWarriorStunned()&&!healthPotionAction&&!mageFireball.active&&!barrier&&!channel&&!fireSeal?.placing&&
    (!spell||(spell.key==='frost_ring'&&spell.hit)));
 }
 function paintFrostRecast(button){
  if(!canShatterFrost()){button.removeAttribute('data-frost-shatter');return false;}
  button.setAttribute('data-frost-shatter','1');button.disabled=false;
  paintCombatSkillButton(button,'mage:shatter','✷');
  const label='Ледяной раскол';
  const desc='Нажмите ещё раз: разбивает лёд на ногах врага и наносит урон. Без дополнительной маны.';
  if(button.dataset.skillName!==label){button.dataset.skillName=label;button.dataset.skillDesc=desc;}
  const title=label+': '+desc;
  if((button.dataset.tooltipText||button.title)!==title){button.title=title;button.setAttribute('aria-label',title);}
  return true;
 }
 function shatterFrost(){
  // Linked recast bypasses the shared timer; it never resets it or the original cooldown.
  const f=frostRoot,p=game.player;
  const direct=Math.max(1,Math.floor(rankDamage(p,'shatter',p.atk*MAGE_BALANCE.shatterPower*mageSpellLevelScale(p.level)*tacticalBonusDamage())));
  const damage=window.NoctarisMageOpenings?.apply(f.enemy,direct)??direct;
  releaseFrost(true);rankEvent(p,'shatterHit');
  game.enemyHp=Math.max(0,game.enemyHp-damage);noteDamageFlash(currentEnemyVisual,damage,'arcane',{x:f.visual.x*canvas.clientWidth,y:floor(canvas.clientHeight)-16},true,{style:'frost'});f.enemy.hp=game.enemyHp;
  f.visual.hurtAnim=1;f.visual.flash=1;f.visual.shake=1;
  veteranHitPose(f.visual,{blocked:false});
  addFloatingText(f.visual.x*canvas.clientWidth,floor(canvas.clientHeight)-45,'−'+damage,'#c7f5ff',26);
  playSound('crit');log('❄ Ледяной раскол: '+damage+' урона.','crit');
  if(game.enemyHp<=0)killEnemy();
  updateUI();return true;
 }
 const frostMovement=(key)=>/_(run|walk|dash)$/.test(key??'');
 const frostStandstill=(key)=>frostMovement(key)||/_idle$/.test(key??'');
 const usePixelFrost=(anim)=>!!(window.NoctarisPixelArt?.mode||anim?.greenwoodEliteSwordsman);
 function snapshotFrostPose(visual){
  const a=visual.anim;
  // Keep the live actor's registered art/variants and exact displayed cel.
  // This is a draw-only snapshot; the enemy director retains its own animator.
  return {...a,blend:null,frostVisual:visual,spiderStrikeTail:a.spiderStrikeTail?{...a.spiderStrikeTail}:null};
 }
 function applyFrostRoot(enemy,visual){
  const cfg=frostConfig();if(!cfg||!enemy||!visual||visual.dead||game.enemyHp<=0)return;
  const rootMs=cfg.duration_ms+rankValue('root');
  if(rooted(visual)){frostRoot.remaining=rootMs;return;}
  frostRoot={game,enemy,visual,age:0,remaining:rootMs,resumeTarget:Number.isFinite(visual.targetX)?visual.targetX:visual.x};
  if(usePixelFrost(visual.anim)&&frostStandstill(visual.anim?.key))frostRoot.pixelPose=snapshotFrostPose(visual);
  frostIdle=null;visual.targetX=visual.x;
 }
 function tickFrost(dt){
  if(isGameplayPaused())return;
  const step=Math.max(0,Number(dt)||0),cfg=frostConfig();
  if(!cfg)return;
  for(const p of frostBreak)p.age+=step;
  const thawMs=sum(cfg.shatter.frame_ms),burstMs=sum(cfg.active_burst?.frame_ms??[]);
  frostBreak=frostBreak.filter(p=>p.game===game&&p.age<(p.burst?Math.max(thawMs,burstMs):thawMs));
  if(!frostRoot)return;
  const f=frostRoot,formed=f.age>=sum(cfg.formation.frame_ms);
  f.age+=step;f.remaining-=step;
  if(rooted(f.visual)){
   f.visual.targetX=f.visual.x;
   if(!formed&&f.age>=sum(cfg.formation.frame_ms))updateUI();
   return;
  }
  releaseFrost(false);
  if(f.game===game&&currentEnemyVisual===f.visual)updateUI();
 }
 function releaseFrost(burst){
  const f=frostRoot;frostRoot=null;frostIdle=null;
  if(f.game!==game||currentEnemyVisual!==f.visual)return;
  if(!f.visual.dead)f.visual.targetX=f.resumeTarget;
  if(gameSettings.effects)frostBreak.push({game,x:f.visual.x,age:0,scale:f.visual.isBoss?.98:.78,burst});
 }
 function frozenPose(visual){
  if(!rooted(visual))return null;
  const a=visual.anim;
  if(usePixelFrost(a)){
    // Root stops locomotion, not attacks or hit reactions. Lock the exact
    // pixel cel again when the animation returns to a stationary pose.
    if(!frostStandstill(a?.key)){
      // Frost Ring itself can trigger Hurt. On recovery, keep the same cel
      // unless this enemy actually started a new action while rooted.
      if(!/_hurt$/.test(a?.key??''))frostRoot.pixelPose=null;
      return null;
    }
    return frostRoot.pixelPose??=snapshotFrostPose(visual);
  }
  if(!frostMovement(a?.key))return null;
  if(!frostIdle){
    frostIdle=createAnimator(visual.kind,visual.anim.banditVariant??null);
    frostIdle.play(visual.kind+'_idle',true);
  }
  return frostIdle;
 }
 function paintFrostIce(c,visual,x,y){
  if(!rooted(visual)||!gameSettings.effects)return;
  const cfg=frostConfig(),v=cfg.formation;
  const i=frostRoot.age>=sum(v.frame_ms)?v.hold_frame:cursor(v.frame_ms,frostRoot.age);
  strip(c,v.file,i,...cfg.cell_size,cfg.pivot_px,x,y,visual.isBoss?.98:.78);
 }
 function spellEvent(s){
  const W=canvas.clientWidth,H=canvas.clientHeight,b=target(W,H);
  const frost=s.key==='frost_ring';
  effect(s.key,b.x,frost?floor(H):b.y);
  const p=game.player,tag=frost?'frost':'lightning';
  let damage=Math.max(1,Math.floor(rankDamage(p,tag,p.atk*s.base.power*mageSpellLevelScale(p.level)*tacticalBonusDamage())));
  const reaction=veteranIncomingReaction(s.enemy,damage,'skill');
  damage=window.NoctarisMageOpenings?.apply(s.enemy,reaction.damage,reaction.blocked)??reaction.damage;
  // A direct hit can also break poise, so capture the enemy's telegraph before
  // poise processing wipes it; the interrupting bolt never takes its new bonus.
  const interruptedAttack=!frost&&!!window.NoctarisMageOpenings?.canInterrupt(s.enemy);
  game.enemyHp-=damage;noteDamageFlash(currentEnemyVisual,damage,reaction.blocked?null:'arcane',{x:b.x,y:frost?floor(H)-5:b.y},true,{style:frost?'frost':'lightning'});s.enemy.hp=game.enemyHp;
  if(s.key==='frost_ring'&&!reaction.blocked&&game.enemyHp>0)applyFrostRoot(s.enemy,currentEnemyVisual);
  if(currentEnemyVisual){
   currentEnemyVisual.hurtAnim=1;currentEnemyVisual.flash=1;currentEnemyVisual.shake=1;
   veteranHitPose(currentEnemyVisual,reaction);
  }
  tacticalPoiseDamage(19+damage*.07);
  if(s.key==='sky_lightning'&&!reaction.blocked&&game.enemyHp>0)stunEnemyWithLightning(s.enemy,interruptedAttack);
  addFloatingText(b.x,b.y-8,'−'+damage,'#c7eafa',24);
  playSound('crit');log((s.key==='frost_ring'?'❄ Кольцо льда':'⚡ Небесная молния')+': '+damage+' урона.','crit');
  if(game.enemyHp<=0)killEnemy();updateUI();
 }
 function canBeginShield(){
  return playing()&&combatGcdReady()&&!owner()&&!isWarriorStunned()&&!healthPotionAction&&game.player.mana>0;
 }
 function shieldReadyForCue(){return !barrier&&canBeginShield();}
 function shieldButton(){
  const b=document.getElementById('defense-core-btn');if(!b)return;
  b.classList.remove('radial-empty');b.removeAttribute('data-warrior-gcd');
  b.disabled=!barrier&&!canBeginShield();
  paintCombatSkillButton(b,'mage:shield','🛡');
  if(b.dataset.blockLabel!=='mage'){
   b.dataset.blockLabel='mage';b.title='Магический щит: удерживать';
   b.setAttribute('aria-label',b.title);b.style.touchAction='none';
   b.onclick=e=>e.preventDefault();
  }
  if(b.dataset.mageLab==='1')return;
  b.dataset.mageLab='1';
  b.addEventListener('pointerdown',e=>{if(beginShield()){e.preventDefault();b.setPointerCapture?.(e.pointerId);}});
  for(const n of ['pointerup','pointercancel','lostpointercapture','blur'])b.addEventListener(n,endShield);
  b.addEventListener('keydown',e=>{if(mode()&&[' ','Enter'].includes(e.key)){e.preventDefault();if(!e.repeat)beginShield();}});
  b.addEventListener('keyup',e=>{if(mode()&&[' ','Enter'].includes(e.key)){e.preventDefault();endShield();}});
  window.addEventListener('blur',endShield);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)endShield();});
 }
 function beginShield(){
  if(!canBeginShield())return false;
  barrier={phase:'raise',age:0,t:0,cost:0,game};pose('mage_shield_raise',0,0);
  return true;
 }
 function endShield(){
  if(!barrier||barrier.phase==='lower')return;
  barrier.fadeIn=clamp01(barrier.age/get('arcane_shield').vfx.barrier.fade_in_ms);
  if(barrier.phase==='raise'){
   const q=get('arcane_shield'),raise=q.states.find(s=>s.id==='raise');
   barrier.cancelFrame=cursor(raise.frames.map(i=>q.frameDurations[i]),barrier.t);
  }
  barrier.phase='lower';barrier.t=0;
  if(mode()&&!playerVisual.dead)pose(barrier.cancelFrame==null?'mage_shield_lower':'mage_shield_cancel_'+barrier.cancelFrame,0,0);
 }
 function shieldContact(dmg){
  // Protection begins on an accepted input; the barrier fade only controls its artwork.
  if(!barrier||barrier.game!==game||!playing()||barrier.phase==='lower'||game.player.mana<=0)return null;
  const W=canvas.clientWidth,H=canvas.clientHeight,a=hero(W,H),q=get('arcane_shield');
  effect('shield_hit',a.x+q.barrier_anchor_offset_px[0]*q.scale+17,a.y+q.barrier_anchor_offset_px[1]*q.scale-37);
  barrier.phase='contact_recoil';barrier.t=0;pose('mage_shield_contact_recoil',0,0);
  const bonus=Math.min(.18,rankValue('shieldAbsorb',window.NoctarisMageRanks?mageRankContext():null));
  const kept=Math.max(0,Math.ceil(dmg*(.35-bonus)));
  if(kept<dmg)rankEvent(game.player,'shieldBlock');
  return kept;
 }
 function canBeginManaSurge(){
  return playing()&&!owner()&&combatGcdReady()&&!isWarriorStunned()&&!healthPotionAction&&
    game.player.mana<game.player.maxMana&&Date.now()>=(game.player.manaSurgeUntil||0);
 }
 function beginManaSurge(){
  if(!canBeginManaSurge())return false;
  const p=game.player;
  channel={p,game,enemy:game.enemies[game.currentEnemyIndex],age:0,restored:0,reported:0,nextPulse:manaSurge.pulseMs,lastPulse:-Infinity};
  channelFade=null;
  p.manaSurgeUntil=Date.now()+rankCooldown(p,'surge',manaSurge.cooldownMs);
  // Drop only the unreleased staff preparation (or completed follow-through),
  // never launch a second charge when the existing auto-attack resumes.
  if(noctarisTurns.valid()&&['mage_windup','mage_followthrough'].includes(noctarisTurns.phase))noctarisTurns.finishTurn();
  playerVisual.targetX=playerVisual.x;
  if(playerVisual.anim?.key!=='mage_idle')playerVisual.anim?.play('mage_idle',true);
  startCombatGcd();updateUI();
  return true;
 }
 function manaPulse(q){
  const total=Math.floor(q.restored+1e-8),delta=total-q.reported;
  if(delta<=0||!gameSettings.effects)return;
  q.reported=total;q.lastPulse=q.age;
  const a=hero(canvas.clientWidth,canvas.clientHeight);
  addFloatingText(a.x+13,a.y-142,'+'+delta+' маны','#9edaff',16,'heal');
 }
 function endManaSurge(fade=true){
  if(!channel)return false;
  if(fade&&gameSettings.effects&&channel.age>0&&mode()&&!playerVisual.dead&&game.player.hp>0){
   manaPulse(channel);
   channelFade={game,age:channel.age,lastPulse:channel.lastPulse,left:180};
  }
  channel=null;
  return true;
 }
 function interruptManaSurge(){
  if(endManaSurge())log('Прилив маны прерван.','dmg');
 }
 function tickManaSurge(dt,realDt){
  if(channelFade){
   channelFade.left-=dt;
   if(channelFade.left<=0||channelFade.game!==game||!game.inCombat)channelFade=null;
  }
  if(!channel)return;
  if(!goodTarget(channel)||isWarriorStunned()){endManaSurge(false);return;}
  const ms=Math.min(Math.max(0,realDt),manaSurge.durationMs-channel.age);
  const p=channel.p;
  channel.age+=ms;
  const before=p.mana;
  p.mana=Math.min(p.maxMana,before+p.maxMana*(manaSurge.manaPerSecond+rankValue('surgeRate'))*ms/1000);
  channel.restored+=p.mana-before;
  if(channel.age>=channel.nextPulse){
   manaPulse(channel);
   channel.nextPulse=(Math.floor(channel.age/manaSurge.pulseMs)+1)*manaSurge.pulseMs;
  }
  // Advance the already-approved idle, never a new body animation.
  playerVisual.anim?.update?.(Math.max(0,dt));
  if(channel.age>=manaSurge.durationMs){rankEvent(p,'surgeComplete');endManaSurge();}
  else if(p.mana>=p.maxMana)endManaSurge();
 }
 function manaSurgeButton(){
  const b=document.getElementById('defense-skill-1-btn');if(!b)return;
  if(!mode()){
   if(b.dataset.manaSurge){
    delete b.dataset.manaSurge;b.removeAttribute('aria-pressed');b.disabled=true;
    b.title='Защитная способность I — скоро';b.setAttribute('aria-label',b.title);paintCombatSkillButton(b,null,'🛡️');
   }
   return;
  }
  const left=Math.max(0,Math.ceil(((game.player.manaSurgeUntil||0)-Date.now())/1000));
  if(!b.dataset.manaSurge){
   b.dataset.manaSurge='1';
   b.title='Прилив маны: удерживайте до '+(manaSurge.durationMs/1000)+' с. Базово восстанавливает '+Math.round(manaSurge.manaPerSecond*100)+'% маны в секунду; удар прерывает. Базовая перезарядка '+(manaSurge.cooldownMs/1000)+' с.';
   b.setAttribute('aria-label','Прилив маны');
  }
  b.disabled=!channel&&!canBeginManaSurge();
  const pressed=String(!!channel);
  if(b.getAttribute?.('aria-pressed')!==pressed)b.setAttribute('aria-pressed',pressed);
  const cd=!channel&&left?left+'с':'';
  paintCombatSkillButton(b,'mage:surge','💠',cd,cd?'skill-cd':'skill-cost');
  if(b.dataset.manaSurgeBound)return;
  b.dataset.manaSurgeBound='1';
  let input=null;
  const finish=()=>{input=null;endManaSurge();};
  b.addEventListener('pointerdown',e=>{
   if(e.button!==0||input!==null||!beginManaSurge())return;
   input=e.pointerId;b.setPointerCapture?.(input);e.preventDefault();
  });
  const release=e=>{if(input===e.pointerId)finish();};
  for(const name of ['pointerup','pointercancel']){
   b.addEventListener(name,release);window.addEventListener(name,release,true);
  }
  b.addEventListener('lostpointercapture',release);
  b.addEventListener('keydown',e=>{
   if(![' ','Enter'].includes(e.key))return;e.preventDefault();
   if(!e.repeat&&input===null&&beginManaSurge())input=e.key;
  });
  b.addEventListener('keyup',e=>{if(input===e.key){e.preventDefault();finish();}});
  b.addEventListener('blur',finish);window.addEventListener('blur',finish);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)finish();});
 }
 function paintManaSurge(c,W,H,behind){
  const q=channel??channelFade;if(!q||q.game!==game||!game.inCombat)return;
  const a=hero(W,H),t=q.age,fade=Math.min(1,(t+30)/150)*(channel?1:clamp01(q.left/180));
  const v=m?.manaSurgeFx,im=v&&images[v.file];
  if(v&&im?.naturalWidth===v.cell_size[0]*v.frame_count&&im.naturalHeight===v.cell_size[1]*2){
   const [cw,ch]=v.cell_size;
   const i=manaReducedMotion?.matches?2:Math.floor(t/v.frame_ms)%v.frame_count;
   sprite(c,v.file,[i*cw,behind?0:ch,cw,ch],a.x,a.y,...v.pivot_xy,v.scale,fade);
   const p=(t-q.lastPulse)/210;
   if(!behind&&!manaReducedMotion?.matches&&p>=0&&p<1){
    c.save();c.globalCompositeOperation='source-over';c.globalAlpha=.72*fade*(1-p);
    c.strokeStyle='#c1edff';c.lineWidth=2;c.beginPath();c.ellipse(a.x,a.y-2,41+24*p,8+5*p,0,0,Math.PI*2);c.stroke();c.restore();
   }
   return;
  }
  c.save();
  c.globalCompositeOperation='source-over';c.lineCap='round';
  // Keep the old local helix as a fallback if the optional PNG is unavailable.
  for(let strand=0;strand<3;strand++){
   c.beginPath();
   let joined=false;
   for(let i=0;i<38;i++){
    const u=i/38,v=(i+1)/38;
    const theta=u*9.1+t*.006+strand*2.094,theta2=v*9.1+t*.006+strand*2.094;
    if((Math.sin(theta)<0)!==behind){joined=false;continue;}
    const r=43-27*u,r2=43-27*v;
    const x=a.x+Math.cos(theta)*r,y=a.y-6-139*u+4*Math.sin(theta);
    const x2=a.x+Math.cos(theta2)*r2,y2=a.y-6-139*v+4*Math.sin(theta2);
    if(!joined)c.moveTo(x,y);
    c.lineTo(x2,y2);joined=true;
   }
   const opacity=fade*(behind?.46:.76);
   c.globalAlpha=opacity*.22;c.strokeStyle='#7761fa';c.lineWidth=6;c.stroke();
   c.globalAlpha=opacity;c.strokeStyle=strand===1?'#a2deff':'#c6a9ff';c.lineWidth=1.65;c.stroke();
  }
  if(!behind)for(let i=0;i<12;i++){
   const h=(t*.00081+i*.173)%1,theta=t*.004+i*2.399;
   const r=42-26*h,x=a.x+Math.cos(theta)*r,y=a.y-9-147*h;
   c.globalAlpha=fade*Math.sin(h*Math.PI)*.82;c.fillStyle=i%3?'#ae9bff':'#cbf0ff';
   c.fillRect(x,y,1.5+(i%3)*.65,1.5+(i%3)*.65);
  }
  c.restore();
 }
 const sealCost=p=>rankCost(p,'seal',Math.ceil(sealRules.mana*(1+Math.max(0,(p.level||1)-1)*.07)));
 const sealRadius=(W,bonus=0)=>Math.min(32,Math.max(12,W*.07))*(1+bonus);
 function canPlaceFireSeal(){
  return playing()&&!owner()&&!fireSeal&&combatGcdReady()&&!isWarriorStunned()&&!healthPotionAction&&
   !!currentEnemyVisual&&!currentEnemyVisual.dead&&game.player.mana>=sealCost(game.player)&&Date.now()>=(game.player.fireSealUntil||0);
 }
 function placeFireSeal(){
  if(!canPlaceFireSeal())return false;
  const p=game.player,px=playerVisual.x,v=currentEnemyVisual,gap=Math.abs(v.x-px);
  const x=Math.max(.04,Math.min(.96,px+(Math.sign(v.x-px)||1)*Math.min(.215,gap*(gap<.27?.9:.55))));
  p.mana-=sealCost(p);p.fireSealUntil=Date.now()+rankCooldown(p,'seal',sealRules.cooldownMs);
  fireSeal={game,enemy:game.enemies[game.currentEnemyIndex],visual:v,x,lastX:v.x,age:0,placing:true,
   armMs:sealRules.armMs-rankValue('sealArm'),lifeMs:sealRules.lifetimeMs+rankValue('sealLife'),radius:rankValue('sealRadius')};
  if(noctarisTurns.valid()&&['mage_windup','mage_followthrough'].includes(noctarisTurns.phase))noctarisTurns.finishTurn();
  playerVisual.targetX=playerVisual.x;
  pose('mage_cast',0,0);startCombatGcd();playSound('swing');updateUI();return true;
 }
 function paintFireSealButton(b){
  if(!mode()){
   if(b.hasAttribute('data-fire-seal')){
    b.removeAttribute('data-fire-seal');b.removeAttribute('data-seal-armed');delete b.dataset.bashLabel;
   }
   return false;
  }
  const p=game.player,seconds=Math.max(0,Math.ceil(((p.fireSealUntil||0)-Date.now())/1000));
  b.setAttribute('data-fire-seal','1');b.toggleAttribute('data-seal-armed',!!fireSeal&&fireSeal.age>=fireSeal.armMs);
  b.classList.remove('radial-empty','shield-interrupt-ready');b.removeAttribute('data-warrior-gcd');
  paintCombatSkillButton(b,'mage:seal','☀',seconds?seconds+'с':sealCost(p),seconds?'skill-cd':'skill-cost');
  const label='Огненная печать',desc='Ставит огненную руну на пути врага. Срабатывает при наступании. Стоимость: '+sealCost(p)+' маны.';
  if(b.dataset.skillDesc!==desc||b.dataset.skillName!==label){b.dataset.skillName=label;b.dataset.skillDesc=desc;b.title=label+': '+desc;b.setAttribute('aria-label',b.title);}
  b.disabled=!spellInputState('seal');return true;
 }
 function igniteFireSeal(s){
  const p=game.player;
  const base=Math.max(1,Math.floor(rankDamage(p,'seal',p.atk*sealRules.power*mageSpellLevelScale(p.level)*tacticalBonusDamage())));
  const reaction=veteranIncomingReaction(s.enemy,base,'skill'),damage=reaction.damage;
  if(gameSettings.effects)sealBurst={game,x:s.x,age:0,radius:s.radius};
  fireSeal=null;
  game.enemyHp=Math.max(0,game.enemyHp-damage);noteDamageFlash(currentEnemyVisual,damage,reaction.blocked?null:'arcane',{x:s.x*canvas.clientWidth,y:floor(canvas.clientHeight)-5},true,{style:'fire'});s.enemy.hp=game.enemyHp;
  s.visual.hurtAnim=1;s.visual.flash=1;s.visual.shake=.7;
  veteranHitPose(s.visual,reaction);
  if(!reaction.blocked)tacticalPoiseDamage(9);
  addFloatingText(s.x*canvas.clientWidth,floor(canvas.clientHeight)-50,'−'+damage,'#ffb75a',24);
  playSound('crit');log('☀ Огненная печать: '+damage+' урона.','crit');
  if(game.enemyHp<=0)killEnemy();
  updateUI();
 }
 function tickFireSeal(dt){
  const step=Math.max(0,Number(dt)||0),s=fireSeal;
  if(sealBurst){
   sealBurst.age+=step;
   const duration=Math.max(590,sum(m?.fireSealFx?.burst_frame_ms??[]));
   if(sealBurst.game!==game||sealBurst.age>=duration)sealBurst=null;
  }
  if(!s)return;
  if(!goodTarget(s)||s.visual!==currentEnemyVisual||s.visual.dead){
   if(s.placing&&!playerVisual.dead&&playerVisual.anim?.key==='mage_cast')playerVisual.anim.play('mage_idle',true);
   fireSeal=null;return;
  }
  const before=s.age;s.age+=step;
  if(s.placing){
   if(s.age<sealRules.placeMs)pose('mage_cast',frame('cast',s.age),0);
   else{s.placing=false;if(playerVisual.anim?.key==='mage_cast')playerVisual.anim.play('mage_idle',true);}
  }
  const x=s.visual.x;
  if(s.age>=s.armMs&&before<s.lifeMs){
   // Test the swept path only while the seal was armed, even on a long frame.
   const fraction=t=>step?clamp01((t-before)/step):0;
   const mix=t=>s.lastX+(x-s.lastX)*fraction(t);
   const from=mix(Math.max(before,s.armMs)),to=mix(Math.min(s.age,s.lifeMs));
   const width=Math.max(1,canvas.clientWidth),r=sealRadius(width,s.radius)/width;
   if(Math.min(from,to)<=s.x+r&&Math.max(from,to)>=s.x-r){igniteFireSeal(s);return;}
  }
  s.lastX=x;
  if(s.age>=s.lifeMs){fireSeal=null;rankEvent(game.player,'sealExpire');updateUI();}
 }
 function paintFireSeal(c,W,H,behind){
  const s=fireSeal,b=sealBurst;if(!s&&!b)return;
  const y=floor(H)+1,r=sealRadius(W,(s??b).radius),v=m?.fireSealFx,im=v&&images[v.file];
  if(v&&im?.naturalWidth===v.cell_size[0]*v.frame_count&&im.naturalHeight===v.cell_size[1]*2){
   const [cw,ch]=v.cell_size,scale=r/37;
   if(behind&&s&&s.game===game){
    const armed=s.age>=s.armMs,fade=clamp01((s.lifeMs-s.age)/550);
    const i=manaReducedMotion?.matches?0:Math.floor(s.age/v.rune_frame_ms)%v.frame_count;
    sprite(c,v.file,[i*cw,0,cw,ch],s.x*W,y,...v.pivot_xy,scale,fade*(armed?1:.45));
   }
   if(!behind&&b&&b.game===game&&b.age<sum(v.burst_frame_ms)){
    const i=cursor(v.burst_frame_ms,b.age);
    sprite(c,v.file,[i*cw,ch,cw,ch],b.x*W,y,...v.pivot_xy,scale);
   }
   return;
  }
  // Existing local rim and fire particles remain if the cosmetic PNG is unavailable.
  if(behind&&s&&s.game===game){
   const x=s.x*W,armed=s.age>=s.armMs;
   const a=clamp01((s.lifeMs-s.age)/550)*(armed?.82:.33);
   c.save();c.globalAlpha=a;c.globalCompositeOperation='source-over';
   const g=c.createRadialGradient(x,y,1,x,y,r+3);
   g.addColorStop(0,'rgba(255,118,36,.40)');g.addColorStop(.58,'rgba(227,74,16,.22)');g.addColorStop(1,'rgba(166,49,10,0)');
   c.fillStyle=g;c.beginPath();c.ellipse(x,y,r+3,11,0,0,Math.PI*2);c.fill();
   c.strokeStyle=armed?'#ffbf68':'#c97544';c.lineWidth=1.5;
   c.beginPath();c.ellipse(x,y,r,9,0,0,Math.PI*2);c.stroke();
   c.beginPath();c.ellipse(x,y,r*.79,6,0,0,Math.PI*2);c.stroke();
   for(let i=0;i<8;i++){
    const th=i*Math.PI/4,y0=y+Math.sin(th)*8;
    c.beginPath();c.moveTo(x+Math.cos(th)*r*.77,y0);c.lineTo(x+Math.cos(th)*r*.98,y0);c.stroke();
   }
   c.fillStyle='#ffdd94';c.font='bold 14px Georgia';c.textAlign='center';c.textBaseline='middle';c.fillText('✦',x,y-1);
   c.restore();
  }
  if(!b||b.game!==game)return;
  const x=b.x*W,t=b.age,p=clamp01(t/590),fx=get('fireball').vfx;
  if(behind){
   c.save();c.globalCompositeOperation='source-over';c.globalAlpha=.72*(1-p);
   c.strokeStyle='#ffb05e';c.lineWidth=2;c.beginPath();c.ellipse(x,y,r*(.75+p),8+9*p,0,0,Math.PI*2);c.stroke();c.restore();
   return;
  }
  if(t<310)strip(c,fx.file,6+Math.min(3,Math.floor(t/65)),128,128,[64,80],x,y-14,.96,clamp01((320-t)/135));
  c.save();c.globalCompositeOperation='source-over';c.fillStyle='#ffd07e';
  for(let i=0;i<14;i++){
   const k=i*2.399,dx=Math.cos(k)*(9+p*(22+(i%5)*6));
   const dy=-(8+(25+(i%6)*7)*Math.sin(Math.PI*(.11+p*.82)))+5*p;
   c.globalAlpha=(1-p)*(.84+(i%3)*.06);c.fillRect(x+dx,y+dy,1.3+(i%3),2+(i%2));
  }
  c.restore();
 }
 // Hold one deliberate tap, scoped to this encounter, not to the next target.
 const spellButtons={fire:'class-skill-btn',frost:'class-skill-2-btn',lightning:'class-skill-3-btn',seal:'attack-skill-4-btn'};
 const spellQueueMs=900,spellButtonEntries=Object.entries(spellButtons);
 let queuedSpell=null,paintedQueue=null;
 function spellSceneClear(){
  return playing()&&!isWarriorStunned()&&!!playerVisual.anim&&!!currentEnemyVisual&&!currentEnemyVisual.dead&&
   !!game.enemies[game.currentEnemyIndex]&&!document.hidden&&
   (typeof travelActive==='undefined'||!travelActive)&&(typeof sceneFade==='undefined'||!sceneFade)&&
   (typeof sceneExit==='undefined'||!sceneExit)&&(typeof peaceScene==='undefined'||!peaceScene)&&
   (typeof lootInspectState==='undefined'||!lootInspectState)&&(typeof worldMapOpen==='undefined'||!worldMapOpen)&&
   (typeof rankChoiceOpen==='undefined'||!rankChoiceOpen());
 }
 function spellAvailable(kind){
  const p=game.player,now=Date.now();
  if(kind==='fire')return p.mana>=getClassSkillStats(p).cost&&now>=(p.skillCooldownUntil||0);
  if(kind==='seal')return !fireSeal&&p.mana>=sealCost(p)&&now>=(p.fireSealUntil||0);
  const slot=kind==='frost'?0:kind==='lightning'?1:-1;
  if(slot<0)return false;
  const base=CLASS_EXTRA_SKILLS.mage[slot];
  const cost=rankCost(p,kind,Math.ceil(base.cost*(1+Math.max(0,p.level-1)*.07)));
  return p.mana>=cost&&now>=(p.extraSkillCooldowns?.[slot]||0);
 }
 function spellInputState(kind,allowRecast=true,sceneReady=spellSceneClear()){
  if(!sceneReady||barrier||channel)return null;
  if(allowRecast&&kind==='frost'&&canShatterFrost())return 'cast';
  if(!spellAvailable(kind))return null;
  if(mageFireball.active){
   const tail=Math.max(fireCastTotal()+fireFlight,firePrep()+sum(get('fireball').frameDurations))-mageFireball.time;
   return tail<=spellQueueMs?'wait':null;
  }
  if(spell&&sum(get(spell.key).frameDurations)-spell.t>spellQueueMs)return null;
  if(healthPotionAction&&healthPotionAction.duration-healthPotionAction.elapsed>spellQueueMs)return null;
  if(spell||fireSeal?.placing||healthPotionAction||!combatGcdReady())return 'wait';
  if(noctarisTurns.valid()){
   if(['mage_windup','mage_followthrough','windup','projectile'].includes(noctarisTurns.phase))return 'wait';
   if(!['idle','ready','recover'].includes(noctarisTurns.phase))return null;
  }
  return 'cast';
 }
 function refreshSpellButtons(){
  if(!mode()){
   if(paintedQueue){document.getElementById(spellButtons[paintedQueue])?.removeAttribute('data-mage-queued');paintedQueue=null;}
   return;
  }
  const states={},sceneReady=spellSceneClear();
  for(const [kind,id] of spellButtonEntries){
   const b=document.getElementById(id);if(!b)continue;
   states[kind]=spellInputState(kind,true,sceneReady);
   const enabled=!!states[kind],pending=queuedSpell?.kind===kind;
   if(b.disabled===enabled)b.disabled=!enabled;
   if(b.hasAttribute('data-mage-queued')!==pending)b.toggleAttribute('data-mage-queued',pending);
  }
  paintedQueue=queuedSpell?.kind??null;
  return states;
 }
 function clearSpellQueue(){
  if(!queuedSpell)return;
  queuedSpell=null;refreshSpellButtons();
 }
 function executeSpellInput(kind){
  if(kind==='fire')return useClassSkill()===true;
  if(kind==='seal')return placeFireSeal();
  return useExtra(kind==='frost'?0:1,false);
 }
 function requestSpell(kind){
  if(!Object.hasOwn(spellButtons,kind))return false;
  const state=spellInputState(kind);
  if(!state)return false;
  if(state==='cast'){
   clearSpellQueue();
   if(kind==='frost'&&canShatterFrost())return shatterFrost();
   return executeSpellInput(kind);
  }
  if(queuedSpell?.kind!==kind)queuedSpell={kind,game,player:game.player,enemy:game.enemies[game.currentEnemyIndex],visual:currentEnemyVisual,remaining:spellQueueMs};
  refreshSpellButtons();return true;
 }
 function advanceSpellQueue(realDt){
  const q=queuedSpell;if(!q)return false;
  const state=spellInputState(q.kind,false);
  if(!state||q.game!==game||q.player!==game.player||q.enemy!==game.enemies[game.currentEnemyIndex]||q.visual!==currentEnemyVisual||(q.remaining-=Math.max(0,realDt))<=0){
   clearSpellQueue();return false;
  }
  if(state!=='cast')return false;
  clearSpellQueue();return executeSpellInput(q.kind);
 }
 function tick(dt,realDt=dt){
  commitIfReady();
  if(!mode()){spell=null;barrier=null;channel=null;channelFade=null;fireSeal=null;sealBurst=null;events=[];return;}
  if(isGameplayPaused()){endManaSurge(false);channelFade=null;return;}
  tickManaSurge(dt,realDt);
  tickFireSeal(dt);
  for(const e of events)e.age+=dt;
  events=events.filter(e=>e.game===game&&(e.type==='fire_burn'?e.victim===currentEnemyVisual&&e.age<(get('fireball').vfx.targetBurn?.duration_ms??1300):e.age<545));
  if(spell){
   const s=spell,q=get(s.key);
   if(!goodTarget(s)&&!(s.hit&&s.game===game&&!playerVisual.dead&&game.player.hp>0)){spell=null;if(!playerVisual.dead&&playerVisual.anim?.key===bodyKeys[s.key])playerVisual.anim.play('mage_idle',true);}
   else{
    s.t+=dt;
    if(!s.hit&&s.t>=q.event.time_ms){s.hit=true;spellEvent(s);}
    if(s.t>=sum(q.frameDurations)||playerVisual.dead){
     spell=null;if(!playerVisual.dead)playerVisual.anim?.play('mage_idle',true);
    }else pose(bodyKeys[s.key],frame(s.key,s.t),0);
   }
  }
  if(barrier){
   if(barrier.game!==game||!game.inCombat||playerVisual.dead||game.player.hp<=0){barrier=null;return;}
   const q=get('arcane_shield');barrier.age+=dt;barrier.t+=dt;
   if(barrier.phase!=='lower'){
    barrier.cost+=8*(1-rankValue('shieldDrain'))*realDt/1000;const due=Math.floor(barrier.cost);
    if(due){game.player.mana=Math.max(0,game.player.mana-due);barrier.cost-=due;updateUI();}
    if(game.player.mana<=0)endShield();
   }
   if(barrier.phase==='lower'&&barrier.cancelFrame!=null){
    const ms=SPRITE_CFG['mage_shield_cancel_'+barrier.cancelFrame].frameDurations;
    if(barrier.t>=sum(ms)){barrier=null;playerVisual.anim?.play('mage_idle',true);}
    else pose('mage_shield_cancel_'+barrier.cancelFrame,cursor(ms,barrier.t),0);
    return;
   }
   let st=q.states.find(s=>s.id===barrier.phase);
   if(!st.loop&&barrier.t>=st.cycle_duration_ms){
    if(st.id==='lower'){barrier=null;playerVisual.anim?.play('mage_idle',true);return;}
    barrier.phase='hold';barrier.t=0;st=q.states.find(s=>s.id==='hold');
   }
   pose('mage_shield_'+st.id,cursor(st.frames.map(j=>q.frameDurations[j]),barrier.t),0);
  }
 }
 function paintFrostBurst(c,x,y,age,scale){
  const p=clamp01(age/365),fade=1-p;
  const a=12+54*p,b=3+12*p;
  c.save();
  c.globalCompositeOperation='source-over';c.globalAlpha=.78*fade;
  c.strokeStyle='#c9f3ff';c.lineWidth=2*fade+.5;
  c.beginPath();c.ellipse(x,y-2,a*scale,b*scale,0,0,Math.PI*2);c.stroke();
  c.fillStyle='#b8eaff';
  for(let i=0;i<9;i++){
   const spread=(i-4)/4,h=.68+(i%3)*.16;
   const sx=x+(spread*(12+64*p)+(i%2?.8:-.8))*scale;
   const sy=y-(9+4*p+63*Math.sin(Math.PI*p*.92)*h)*scale;
   const w=(2+i%3)*scale*(1-.55*p);
   c.beginPath();c.moveTo(sx-w,sy+3*w);c.lineTo(sx+w*.15,sy-w*2.3);
   c.lineTo(sx+w,sy+w);c.closePath();c.fill();
  }
  c.restore();
 }
 function paint(c,W,H,behind=false){
  if(!mode()||!gameSettings.effects)return;
  paintManaSurge(c,W,H,behind);
  paintFireSeal(c,W,H,behind);
  if(barrier&&!behind){
   const a=hero(W,H),q=get('arcane_shield'),v=q.vfx.barrier,[x,y]=q.barrier_anchor_offset_px;
   const fadeMs=barrier.cancelFrame==null?v.fade_out_ms:Math.min(v.fade_out_ms,sum(SPRITE_CFG['mage_shield_cancel_'+barrier.cancelFrame].frameDurations));
   const alpha=barrier.phase==='lower'?(barrier.fadeIn??1)*(1-clamp01(barrier.t/fadeMs)):clamp01(barrier.age/v.fade_in_ms);
   strip(c,v.texture,Math.floor(barrier.age/v.frame_ms)%v.frame_count,...v.cell_size,v.pivot_px,a.x+x*q.scale,a.y+y*q.scale,q.scale*v.scale_relative_to_body,alpha);
  }
  if(!behind){
   const cfg=frostConfig();
   if(cfg)for(const e of frostBreak){
    if(e.game!==game)continue;
    const x=e.x*W,y=floor(H),scale=e.scale??.78;
    const thaw=cfg.shatter,b=cfg.active_burst;
    if(e.age<sum(thaw.frame_ms))
     strip(c,thaw.file,cursor(thaw.frame_ms,e.age),...cfg.cell_size,cfg.pivot_px,x,y,scale);
    if(e.burst){
     const im=b&&images[b.file];
     if(b&&im?.naturalWidth===b.cell_size[0]*b.frame_ms.length&&im.naturalHeight===b.cell_size[1]){
      if(e.age<sum(b.frame_ms))
       strip(c,b.file,cursor(b.frame_ms,e.age),...b.cell_size,b.pivot_xy,x,y,scale);
     }else paintFrostBurst(c,x,y,e.age,scale);
    }
   }
  }
  for(const e of events){
   if((e.type==='frost_ring')!==behind)continue;
   if(e.type==='frost_ring'||e.type==='sky_lightning'){
    const v=get(e.type).vfx,ms=v.frames.map(f=>f.duration_ms);
    if(e.age<sum(ms))sprite(c,v.file,v.frames[cursor(ms,e.age)].rect,e.x,e.y,...v.anchor_xy,e.type==='frost_ring'?.57:.70);
   }
   if(e.type==='shield_hit'){
    const v=get('arcane_shield').vfx.impact,i=Math.floor(e.age/v.frame_ms);
    if(i<v.frame_count)strip(c,v.texture,i,...v.cell_size,v.pivot_px,e.x,e.y,get('arcane_shield').scale*v.scale_relative_to_body,1);
   }
   if(e.type==='auto_hit'){
    const v=m.autoProjectile.impact,ms=v.frames.map(f=>f.duration_ms);
    if(e.age<sum(ms))sprite(c,v.file,v.frames[cursor(ms,e.age)].rect,e.x,e.y,...v.pivot_xy,.86);
   }
   if(e.type==='fire_authored_hit'&&e.age<194){
    c.save();
    if(e.age<90)fireSpark(c,e.x,e.y,e.age/90,1-e.age/90);
    if(!manaReducedMotion?.matches)for(let j=0;j<9;j++){
     const a=j*2.39,d=e.age*(.07+j*.009);
     c.globalAlpha=.78*(1-e.age/194);c.fillStyle=fireColors[1+j%3];
     c.fillRect(Math.floor(e.x+Math.cos(a)*d),Math.floor(e.y+Math.sin(a)*d-e.age*.021),j%4===0?3:2,2);
    }
    c.restore();
   }
   if(e.type==='fire_hit'){
    const v=get('fireball').vfx,i=cursor(v.modes.impact.frame_ms,e.age);
    if(e.age<210){glow(c,e.x,e.y,1.08,.88*(1-e.age/210));strip(c,v.file,6+i,128,128,[64,64],e.x,e.y,1.06,1);}
   }
   if(e.type==='fire_burn'){
    const v=get('fireball').vfx.targetBurn;
    if(!v||e.victim!==currentEnemyVisual)continue;
    const fallen=e.victim.dead,age=e.age;
    const x=e.victim.x*W,y=floor(H)-(fallen?24:72);
    const alpha=clamp01((age+30)/100)*clamp01((v.duration_ms-age)/460);
    const i=Math.floor(age/v.frame_ms)%v.frame_count;
    glow(c,x,y,.75,alpha*.29);
    strip(c,v.file,i,...v.cell_size,v.pivot_xy??v.pivot_px??[64,96],x,y,fallen?.58:.70,alpha);
   }
   if(e.type==='fire_smoke'){
    const v=get('fireball').vfx.world_smoke,i=Math.floor(e.age/72);
    if(i<4)strip(c,v.file,i,128,128,[64,64],e.x-e.age*.018,e.y-e.age*.04,.57+e.age*.001,1);
   }
  }
 }
 window.NoctarisMageLab={wake,preloadIdle,drawFallback,drawFireBody,activate,testMode,mode,install,owner,useExtra,requestSpell,spellInputState,advanceSpellQueue,refreshSpellButtons,clearSpellQueue,paintFrostRecast,placeFireSeal,paintFireSealButton,shieldButton,shieldReadyForCue,shieldContact,tick,paint,autoProjectile,autoImpact,continueWalk,stopWalk,enterStun,stunPose,manaSurgeButton,interruptManaSurge,rooted,tickFrost,frozenPose,paintFrostIce,inspect:()=>({ready:!!m,spell:spell?.key??null,shield:barrier?.phase??null,manaSurgeMs:channel?.age??null,fireSeal:fireSeal?{x:fireSeal.x,armed:fireSeal.age>=fireSeal.armMs}:null,sealDetonating:!!sealBurst,frostRootMs:frostRoot?.remaining??0,frostShards:frostBreak.length,effects:events.map(e=>e.type)})};
})();

