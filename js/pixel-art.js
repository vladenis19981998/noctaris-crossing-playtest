/* Visual migration only. The combat director keeps every clock, contact, stat
   and save key. The stage report distinguishes authored art from legacy art. */
(function(root){
 'use strict';
 const page=new URL(location.href);
 const mode=page.searchParams.get('art')==='pixel';
 document.documentElement.dataset.noctarisArt=mode?'pixel':'hd';
 const files=new Map(), sheets=new Map(), drawn=new Set(), missing=new Set();
 const url=(path, base=document.baseURI)=>new URL(path,base).href;
 let config={actors:{},backgrounds:{}};
 let indexRequest;
 function loadIndex(){return indexRequest??=fetch(url('assets/pixel/coverage.json?v=forest-fugitives-1')).then(r=>{
  if(!r.ok)throw Error('No pixel art index');
  return r.json();
 }).then(v=>{config=v;return v;}).catch(e=>{missing.add('index');console.warn(e);return config;});}
 const ready=mode?loadIndex():Promise.resolve(config);

 function image(src,serialLoad=false) {
  if(!sheets.has(src)){
   const i=new Image();
   let readyImage;
   if(serialLoad){
    // Use load as the authoritative signal; asynchronous pre-decode is
    // best effort on memory-constrained browsers.
    readyImage=new Promise((resolve,reject)=>{
     i.onload=()=>resolve(i);
     i.onerror=()=>reject(Error('Pixel sheet unavailable: '+src));
     i.src=src;
    }).then(async img=>{try{await img.decode();}catch(e){if(!img.naturalWidth)throw e;}return img;});
   }else{
    i.src=src;readyImage=i.decode().then(()=>i);
   }
   sheets.set(src,readyImage.catch(e=>{sheets.delete(src);throw e;}));
  }
  return sheets.get(src);
 }
 function pack(id,eliteSwordsman=false){
  const forced=['spider','wolf','blackWolf','bear','boar','brute','warren'].includes(id)||(eliteSwordsman&&['prison_sword','watch_captain'].includes(id));
  if(!id||(!mode&&!forced))return;
  if(!files.has(id)){
   const item={pending:true};
   item.promise=(id==='brute'?loadIndex():ready).then(async c=>{
    const p=c.actors[id]||(forced?'assets/pixel/actors/'+id+'/manifest.json':null); if(!p){item.pending=false;return;}
    const loadPack=async path=>{
    const src=url(id==='renegadeMage'?path+'?v=renegade-seal-body-2':id==='warren'?path+'?v=warren-heavy-maul-1':id==='prison_bow'?path+'?v=prison-bow-lastfaith-1':id==='ranger'?path+'?v=greenwood-bow-lastfaith-1':id==='watch_captain'?path+'?v=watch-captain-spin-1':id==='reserve_guard'?path+'?v=reserve-guard-spin-1':id==='wolf'?path+'?v=forest-wolf-pounce-1':id==='commandant_bodyguard'?path+'?v=bodyguard-shield-charge-1':id==='spider'?path+'?v=greenwood-spider-fang-1':
     /\/forest_fugitive_(?:man|woman)\/manifest\.json$/.test(path)?path+'?v=forest-leap-1':path);
    const response=await fetch(src);
    if(!response.ok)throw Error('Pixel manifest unavailable: '+id);
    const manifest=await response.json();
    if(!['left','right'].includes(manifest.facing)||!(manifest.nominalHeight>0)||!manifest.states)throw Error('Pixel manifest format: '+id);
    const isSentrySpin=key=>key==='spin_slash'&&['reserve_guard','watch_captain'].includes(id);
    const entries=Object.entries(manifest.states),serialLoad=['brute','spider','bear','boar'].includes(id);
    const loadClip=async ([key,s])=>{
     if(!/^[-_\w]+\.webp$/i.test(s.image)||!s.frames?.length)throw Error('Pixel sheet format: '+id+'/'+key);
     const img=await image(url(s.image+(manifest.sharedBowShot?'?v=shared-bow-shot-1':''),src),serialLoad);
     if(img.naturalWidth>3072||img.naturalHeight>3072)throw Error('Pixel sheet too large: '+id+'/'+key);
     const fs=s.frames.map(f=>{
      const r={...f,pivotX:f.pivotX??manifest.pivot?.[0],pivotY:f.pivotY??manifest.pivot?.[1]};
      const {x,y,w,h,pivotX,pivotY}=r;
      if(![x,y,w,h,pivotX,pivotY].every(Number.isFinite)||x<0||y<0||w<=0||h<=0||
        x+w>img.naturalWidth||y+h>img.naturalHeight||pivotX< -32||pivotX>w+32||pivotY< -32||pivotY>h+32)throw Error('Invalid pixel cel: '+id+'/'+key);
      return r;
     });
     if(isSentrySpin(key)&&(s.hitFrame!==4||fs.length!==8))throw Error('Invalid sentry spin clip');
     const alternate=(id==='watch_captain'&&key==='guarded_heavy')||(id==='wolf'&&key==='pounce');
     const bodyguardCharge=id==='commandant_bodyguard'&&key==='shield_charge';
     const localBowFX=id==='prison_bow'&&manifest.variant==='prison-bow-lastfaith-1'&&['attack','heavy_attack'].includes(key);
     const fugitiveLeap=/^bandit_(?:man|woman)$/.test(id)&&manifest.variant==='forest-fugitive-sword'&&
      ['leap_windup','leap_strike','leap_attack'].includes(key);
     const fxOffset=(alternate||localBowFX||bodyguardCharge||fugitiveLeap)&&Number.isInteger(s.fxOffsetY)&&
      s.fxOffsetY>=Math.max(...fs.map(f=>f.y+f.h))&&fs.every(f=>f.y+s.fxOffsetY+f.h<=img.naturalHeight)?s.fxOffsetY:0;
     if(fugitiveLeap&&(!fxOffset||key==='leap_strike'&&(s.hitFrame!==4||fs.length!==6)||
       key==='leap_attack'&&(s.hitFrame!==5||fs.length!==8)))throw Error('Invalid fugitive leap layout');
     if(alternate&&(!fxOffset||s.hitFrame!==5||fs.length!==8))throw Error('Invalid optional attack layout: '+id+'/'+key);
     if(bodyguardCharge&&(!fxOffset||s.hitFrame!==4||fs.length!==8))throw Error('Invalid shield charge layout');
     if(localBowFX&&(!fxOffset||s.hitFrame!==7||fs.length!==11))throw Error('Invalid prison bow shot layout');
     if(id==='spider'&&key==='fang_lunge'&&(s.hitFrame!==4||fs.length!==8))throw Error('Invalid spider fang lunge');
     return [key,{img,frames:fs,hit:s.hitFrame,fxOffset}];
    };
    let clips;
    if(serialLoad){
     clips=[];
     for(const entry of entries){
      const optional=id==='spider'&&entry[0]==='fang_lunge';
      const clip=optional?await loadClip(entry).catch(()=>null):await loadClip(entry);
      if(clip)clips.push(clip);
     }
    }else clips=(await Promise.all(entries.map(e=>isSentrySpin(e[0])||(id==='reserve_guard'&&e[0]==='short_cleave')||(id==='watch_captain'&&e[0]==='guarded_heavy')||
      (/^bandit_(?:man|woman)$/.test(id)&&['leap_windup','leap_strike','leap_attack'].includes(e[0]))||
      (id==='renegadeMage'&&e[0]==='seal_cast_body_v2')||(id==='ranger'&&e[0]==='greenwood_heavy')||(id==='wolf'&&e[0]==='pounce')||(id==='commandant_bodyguard'&&e[0]==='shield_charge')||(id==='prison_sword'&&['gart_first','gart_second','bran_cut'].includes(e[0]))?loadClip(e).catch(()=>null):loadClip(e)))).filter(Boolean);
    const anchors={};
    for(const [clip,r] of Object.entries(manifest.trailAnchors||{})){
     const rect=manifest.states[clip]?.frames?.[r?.frame];
     const contactType=r?.style==='bow'?'release':'contact';
     if(rect&&Number.isInteger(r.frame)&&[r.dx,r.dy].every(Number.isFinite)&&
      (['sword','swordDown','swordUp','bow'].includes(r.style)||id==='spider'&&clip==='fang_lunge'&&r.style==='spiderJaw')){
      const x=(rect.pivotX??manifest.pivot?.[0])+r.dx,y=(rect.pivotY??manifest.pivot?.[1])+r.dy;
      if(x>=0&&x<rect.w&&y>=0&&y<rect.h)anchors[clip]=Object.freeze({...r,facing:manifest.facing,contactType});
     }
    }
    // The tight atlas cels share a ground anchor. Reserve the tallest cel
    // once, so the HUD can stay above the pose rather than jump up on every hit.
    const head=Number(manifest.hudHeadUnits);
    const overheadUnits=['bandit_man','bandit_woman','ranger'].includes(id)?(
     Number.isFinite(head)&&head>=manifest.nominalHeight*.5&&head<=manifest.nominalHeight*1.35?head:
      Math.max(0,...clips.flatMap(([,clip])=>clip.frames.map(f=>f.pivotY)))):0;
    return {clips:Object.fromEntries(clips),height:manifest.nominalHeight,facing:manifest.facing,anchors,overheadUnits,variant:manifest.variant??null,sharedBowShot:manifest.sharedBowShot===true};
    };
    const revision=(mode||id==='brute')&&c.visualRevisions?.[id];
    let art=null;
    if(revision){
     try{art=await loadPack(revision);item.revised=true;}
     catch(e){console.warn('New visual unavailable, retaining original art: '+id,e);}
    }
    Object.assign(item,art||await loadPack(p),{pending:false});
   }).catch(e=>{item.error=String(e);item.pending=false;console.warn(e);});
   files.set(id,item);
  }
  return files.get(id);
 }
 function swampKey(enemy){
  if(enemy?.isBoss&&enemy.kind==='swampBogWitch')return 'old_witch';
  if(enemy?.isBoss&&enemy.kind==='swampGuardian')return 'swamp_keeper';
  return enemy?.kind;
 }
 async function preload(id,eliteSwordsman=false){
  const p=pack(id,eliteSwordsman);
  if(p)await p.promise;
  return !!p?.clips?.idle;
 }
 function stateFor(item,state){
  if(item?.clips?.[state])return item.clips[state];
  const other={dead:'death',death:'dead',run:'walk',walk:'run',attack1:'attack'}[state];
  return other?item?.clips?.[other]:null;
 }
 function poseIndex(frame,n,oldHit,clip){
  const lim=clip.frames.length-1, last=Math.max(1,n-1), f=Math.min(last,Math.max(frame||0,0));
  if(Number.isInteger(oldHit)&&oldHit>0&&oldHit<last&&Number.isInteger(clip.hit)&&clip.hit>0&&clip.hit<lim){
   if(f<=oldHit)return Math.round(f*clip.hit/oldHit);
   return Math.round(clip.hit+(f-oldHit)*(lim-clip.hit)/(last-oldHit));
  }
  return Math.round(f*lim/last);
 }
 // Per-cel colour calibration from the six Brute Idle poses in palette v2.
 // Bands are skin, burgundy cloth and steel. Keep model contours/alpha,
 // other materials and gameplay flashes outside this art-only pass.
 const bruteIdleRamps={"run":[[[-4,-6,-4],[4,6,3],[16,10,13]],[[-1,-3,-2],[11,8,7],[16,11,13]],[[-2,-6,-4],[-14,5,2],[12,6,9]],[[-3,-3,-3],[-1,7,5],[15,9,11]]],"attack":[[[-3,1,7],[4,14,10],[0,-1,2]],[[-4,-1,5],[16,15,10],[-3,-1,2]],[[-4,2,8],[2,11,5],[11,10,14]],[[3,9,15],[0,16,16],[14,11,13]],[[-5,-1,5],[11,15,11],[-10,-8,-4]],[[-8,-4,2],[4,9,4],[15,15,16]],[[-5,-3,2],[7,13,7],[-6,-6,-3]],[[-1,3,8],[-8,13,8],[9,7,10]]],"heavy_attack":[[[2,-1,1],[-2,12,12],[-4,-9,-8]],[[-3,-5,-3],[16,16,16],[-2,-8,-6]],[[-3,-6,-4],[-7,10,8],[5,-2,0]],[[2,0,2],[0,15,16],[-8,-14,-12]],[[-5,-1,5],[11,15,11],[-10,-8,-4]],[[-7,-9,-8],[16,15,16],[-4,-10,-7]],[[-4,-6,-5],[16,16,16],[-6,-12,-10]],[[1,-2,-2],[10,11,10],[3,-3,-1]]],"hurt":[[[-4,-2,-2],[3,5,2],[-16,-16,-16]],[[-1,-1,-1],[6,4,2],[-16,-16,-16]],[[2,2,2],[16,5,2],[-16,-16,-16]],[[-3,-2,-2],[-5,4,1],[-15,-16,-13]],[[-4,-3,-4],[3,3,1],[-16,-16,-16]],[[-4,-3,-2],[0,4,1],[-16,-16,-16]]],"stun":[[[5,3,4],[16,9,14],[-4,-7,-9]],[[-1,-2,0],[16,9,15],[-9,-12,-15]],[[4,3,4],[16,9,14],[-9,-12,-14]],[[1,0,2],[16,8,13],[-2,-5,-8]],[[3,2,3],[16,8,13],[-7,-10,-11]],[[-1,0,1],[16,8,11],[-10,-13,-16]]],"dead":[[[5,2,2],[4,6,4],[-5,-7,-5]],[[5,2,3],[16,7,9],[-5,-6,-4]],[[9,4,4],[16,9,10],[-16,-16,-16]],[[-3,-6,-6],[16,8,13],[-14,-12,-11]],[[-2,-5,-5],[16,8,11],[-9,-10,-8]],[[-4,-7,-7],[16,10,11],[-14,-15,-14]]]};
 const brutePaletteCache=new Map();
 const slope=(value,lo,hi)=>Math.max(0,Math.min(1,(value-lo)/(hi-lo)));
 function bruteTonedCel(clip,frame,img,f){
  const alias=clip==='walk'?'run':clip==='death'?'dead':clip;
  const correction=bruteIdleRamps[alias]?.[frame];
  if(!correction)return null; // Idle is the reference, not a target.
  const key=alias+':'+frame;
  if(brutePaletteCache.has(key)){
   const canvas=brutePaletteCache.get(key);
   brutePaletteCache.delete(key);brutePaletteCache.set(key,canvas);
   return canvas;
  }
  const canvas=document.createElement('canvas');canvas.width=f.w;canvas.height=f.h;
  const art=canvas.getContext('2d',{willReadFrequently:true});
  if(!art)return null;
  try{
   art.drawImage(img,f.x,f.y,f.w,f.h,0,0,f.w,f.h);
   const pixels=art.getImageData(0,0,f.w,f.h),p=pixels.data;
   const [skin,cloth,steel]=correction;
   for(let i=0;i<p.length;i+=4){
    if(!p[i+3])continue;
    const r=p[i],g=p[i+1],b=p[i+2],rg=r-g,gb=g-b;
    const s=slope(r,133,173)*slope(rg,20,35)*slope(gb,9,23);
    const c=slope(r,60,98)*slope(rg,19,38)*(1-slope(gb,9,21))*slope(gb,-6,2)*(1-slope(r,184,218));
    const a=slope(r,65,112)*(1-slope(rg,19,33))*slope(rg,-10,0)*(1-slope(Math.abs(gb),5,14));
    p[i]=r+s*skin[0]+c*cloth[0]+a*steel[0];
    p[i+1]=g+s*skin[1]+c*cloth[1]+a*steel[1];
    p[i+2]=b+s*skin[2]+c*cloth[2]+a*steel[2];
   }
   art.putImageData(pixels,0,0);
  }catch{return null;}
  brutePaletteCache.set(key,canvas);
  while(brutePaletteCache.size>12)brutePaletteCache.delete(brutePaletteCache.keys().next().value);
  return canvas;
 }
 function draw(ctx,id,state,frame,count,hit,x,y,height,contour=false,eliteSwordsman=false,effects=true){
  const p=pack(id,eliteSwordsman);
  if(!p)return false;
  // These optional visual aliases follow the existing windup, rush, strike and recovery clocks.
  const leap=p.variant==='forest-fugitive-sword'&&p.clips?.leap_strike&&p.clips?.leap_windup&&p.clips?.leap_attack
    ?({heavy:'leap_windup',heavy_strike:'leap_strike',heavy_attack:'leap_attack'}[state]):null;
  const source=leap||(eliteSwordsman?({ability_1:'heavy_attack',block:'attack'}[state]||state):state);
  const s=stateFor(p,source);
  if(!s){if(!p.pending)missing.add('actor/'+id+'/'+state);return false;}
  // Use attack preparation for sword parry, and keep the last authored fallen pose.
  const cel=(eliteSwordsman||id==='spider')&&state==='dead'?s.frames.length-1:
    eliteSwordsman&&state==='block'?[1,2,2,1][Math.min(3,Math.max(0,frame))]:
    poseIndex(frame,count,hit,s);
  const f=s.frames[cel];
  if(contour==='only')return true;
  const n=height/p.height;
  if(!Number.isFinite(n)||!(n>0))return false;
  ctx.save();ctx.imageSmoothingEnabled=false;
  const toned=id==='brute'&&p.revised?bruteTonedCel(source,cel,s.img,f):null;
  const dx=Math.round(x-f.pivotX*n),dy=Math.round(y-f.pivotY*n),dw=Math.max(1,Math.round(f.w*n)),dh=Math.max(1,Math.round(f.h*n));
  ctx.drawImage(toned||s.img,toned?0:f.x,toned?0:f.y,f.w,f.h,dx,dy,dw,dh);
  if(effects&&s.fxOffset&&(id!=='wolf'||source!=='pounce'||cel===5||cel===6)&&(id!=='prison_bow'||cel===s.hit)&&(state!=='shield_charge'||f.dust===true))ctx.drawImage(s.img,f.x,f.y+s.fxOffset,f.w,f.h,dx,dy,dw,dh);
  if(p.sharedBowShot&&Array.isArray(f.bowArrow)&&f.bowArrow.length===4&&f.bowArrow.every(Number.isFinite)){
   const [tx,ty,hx,hy]=f.bowArrow.map((v,i)=>Math.round(v*n+(i%2?y:x)));
   ctx.lineCap='butt';
   ctx.beginPath();ctx.moveTo(tx,ty);ctx.lineTo(hx,hy);ctx.lineWidth=Math.max(2,3*n);ctx.strokeStyle='#211917';ctx.stroke();
   ctx.lineWidth=Math.max(1,1.35*n);ctx.strokeStyle='#ccb18a';ctx.stroke();
   ctx.fillStyle='#ded1ba';ctx.beginPath();ctx.moveTo(hx-4*n,hy);ctx.lineTo(hx+5*n,hy-3*n);ctx.lineTo(hx+5*n,hy+3*n);ctx.fill();
  }
  ctx.restore();drawn.add('actor/'+id+'/'+state);missing.delete('actor/'+id+'/'+state);
  const canvas=ctx.canvas;if(canvas instanceof HTMLCanvasElement)canvas.dataset.pixelCel=id+'/'+(leap??state);
  return true;
 }
 function noteRect(type,id,loaded){
  const key=type+'/'+id; if(loaded){drawn.add(key);missing.delete(key);}else missing.add(key);
 }
 function registered(area,key){return mode?config.backgrounds?.[area]?.[key]:null;}
 function audit(){return {mode,authored:[...drawn].sort(),unreplaced:[...missing].sort(),
   loading:[...files].filter(([,v])=>v.pending).map(([k])=>k),
   errors:[...files].filter(([,v])=>v.error).map(([k,v])=>[k,v.error]),
   registeredActors:Object.keys(config.actors),registeredBackgrounds:config.backgrounds};}
 root.NoctarisPixelArt=Object.freeze({mode,ready,pack,preload,swampKey,draw,registered,noteRect,audit});
})(window);
