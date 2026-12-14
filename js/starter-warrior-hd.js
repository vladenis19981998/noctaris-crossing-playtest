/* Approved starter Warrior artwork. Animation and effect timings are visual only. */
(function(root){
  'use strict';
  const base=new URL('../assets/heroes/starter-warrior-pixel/',document.currentScript.src);
  const effectsBase=new URL('../assets/warrior-effects/',document.currentScript.src);
  const pixel=true;
  const groups={loot:'Loot',use_potion:'Potion',battle_cry:'BattleCry',stun:'Stun',shield_bash:'ShieldBash',shield_wave:'ShieldWave'};
  const images=new Map(), readyEffects=new Map();
  let manifestPromise,manifest,fxManifest,allPromise,idlePromise,liveWaveSheet;
  function readManifest(){
    return manifestPromise ||= fetch(new URL('manifest.json?v=lion-block-reference-v1',base)).then(response=>{
      if(!response.ok)throw Error('Warrior manifest: HTTP '+response.status);
      return response.json();
    }).then(async data=>{
      if(data.style!=='starter-warrior-hd'||data.version!==1||(pixel&&data.appearance!=='pixel'))throw Error('Unsupported Warrior manifest');
      try{const r=await fetch(new URL('layout.json',effectsBase));if(r.ok)fxManifest=await r.json();}
      catch(error){console.warn('Optional warrior effects unavailable',error.message);}
      return manifest=data;
    }).catch(error=>{manifestPromise=null;throw error;});
  }
  function loadSheet(spec,folder=base){
    const url=new URL(spec.file,folder).href;
    if(!images.has(url)){
      const image=new Image();image.decoding='async';
      const load=new Promise((resolve,reject)=>{
        image.onload=resolve;image.onerror=()=>reject(Error('Could not read '+spec.file));image.src=url;
      });
      images.set(url,load.then(async ()=>{
        await image.decode().catch(()=>{if(!image.complete||!image.naturalWidth)throw Error('Could not decode '+spec.file);});
        if(image.naturalWidth!==spec.width||image.naturalHeight!==spec.height)
          throw Error('Invalid dimensions for '+spec.file);
        return image;
      }).catch(error=>{images.delete(url);throw error;}));
    }
    return images.get(url);
  }
  async function loadIdle(){
    const m=await readManifest();
    return loadSheet(m.clips.idle);
  }
  async function loadFull(){
    const m=await readManifest();
    const [clips]=await Promise.all([
      pixel?(async()=>{
        const list=[];
        for(const [state,spec] of Object.entries(m.clips))list.push([state,await loadSheet(spec)]);
        return list;
      })():Promise.all(Object.entries(m.clips).map(async ([state,spec])=>[state,await loadSheet(spec)])),
      Promise.all(Object.entries(fxManifest?.effects||{}).map(async ([state,spec])=>{
        // An optional or failed effect must not disable the hero or block play.
        try{readyEffects.set(state,await loadSheet(spec,effectsBase));}catch(error){console.warn('Warrior effect:',spec.file,error.message);}
      })),
    ]);
    return clips;
  }
  // Experimental combat rhythm. Preserve both the authored contact boundary
  // and clip length; the existing directors still own damage and transitions.
  const impactParams=new URLSearchParams(location.search);
  const impactRhythm=impactParams.get('impactV2')!=='0'&&(impactParams.get('combatLab')!=='1'||impactParams.get('impactV2')==='1');
  const rhythmWeights=Object.freeze({
    // Less time on the ready/last idle-like cels, more on actual recovery.
    // The heavy clip visibly braces at its highest sword pose before release.
    attack:Object.freeze([36,72,132,46,52,94,100,40]),
    heavy_attack:Object.freeze([42,88,138,162,58,182,174,76])
  });
  function combatRhythm(spec,state,enabled=impactRhythm){
    const original=spec.frameDurations,weights=rhythmWeights[state];
    if(!enabled||!weights||spec.hitFrame!==4||spec.frames!==8||
       original?.length!==8||original.some(ms=>!Number.isFinite(ms)||ms<=0))return original;
    const result=[];
    for(const [start,end] of [[0,spec.hitFrame],[spec.hitFrame,spec.frames]]){
      const total=original.slice(start,end).reduce((a,b)=>a+b,0);
      const weight=weights.slice(start,end).reduce((a,b)=>a+b,0);
      let used=0;
      for(let i=start;i<end;i++){
        const ms=i===end-1?total-used:weights[i]*total/weight;
        result.push(ms);used+=ms;
      }
    }
    return result;
  }
  function config(spec,state){
    const {scale}=manifest;
    const {fw=manifest.fw,fh=manifest.fh,pivotX=manifest.pivotX,pivotY=manifest.pivotY}=spec;
    const {frames,cols,fps,loop,frameDurations,hitFrame,holdLastFrame,collectFrame,healFrame,activationFrame}=spec;
    const contactFrames=spec.contactFrames;
    return {fw,fh,pivotX,pivotY,scale:scale*spec.relScale,relScale:spec.relScale,
      frames,cols,fps,loop,frameDurations:combatRhythm(spec,state),hitFrame,contactFrames,holdLastFrame,collectFrame,healFrame,activationFrame,referenceTrail:spec.referenceTrail,warriorFxRow:spec.fxRowOffset||0,
      smooth:false,warriorV2:true,warriorHD:true,starterWarriorHD:true,warriorPixel:pixel,authoredContour:pixel,warriorState:state};
  }
  let fullStatus;
  function install(sprites,configs,idleOnly=false){
    // Full loads supersede inventory-only loads; they always share the same idle asset.
    if(fullStatus?.status==='ready'){
      fullStatus.register();
      return fullStatus.promise;
    }
    if(idleOnly&&fullStatus?.status==='loading')return fullStatus.idle;
    if(!idleOnly&&fullStatus?.status==='loading')return fullStatus.promise;
    const status={status:'loading',variant:pixel?'pixel':'hd',style:'starter-warrior-hd'};
    root.noctarisWarriorV2=status;
    const register=(state,image)=>{
      const key='warrior_'+state;
      if(state==='shield_wave')liveWaveSheet=image;
      sprites[key]=image;
      configs[key]=config(manifest.clips[state],state);
    };
    idlePromise ||= loadIdle().catch(error=>{idlePromise=null;throw error;});
    status.idle=idlePromise.then(image=>{register('idle',image);return true;},()=>false);
    if(idleOnly){
      status.promise=idlePromise.then(()=>{
        Object.assign(status,{status:'ready',frameCount:manifest.clips.idle.frames});
        return true;
      },error=>{Object.assign(status,{status:'failed',error:error.message});return false;});
      return status.promise;
    }
    fullStatus=status;
    for(const [state,suffix] of Object.entries(groups))root['noctarisWarrior'+suffix]={status:'loading',state};
    allPromise ||= loadFull().catch(error=>{allPromise=null;throw error;});
    status.promise=allPromise.then(clips=>{
      status.register=()=>{
        for(const [state,image] of clips)register(state,image);
        for(const [alias,spec] of Object.entries(manifest.aliases)){
          const from=typeof spec==='string'?spec:spec.from;
          const key='warrior_'+alias,source='warrior_'+from;
          sprites[key]=sprites[source];
          configs[key]={...configs[source],...(spec.sequence?{sequence:spec.sequence,loop:false}:{})};
        }
      };
      status.register();
      Object.assign(status,{status:'ready',frameCount:manifest.frameCount});
      document.documentElement.dataset.warriorArt=status.variant;
      document.documentElement.dataset.warriorFrames=String(status.frameCount);
      for(const suffix of Object.values(groups))root['noctarisWarrior'+suffix].status='ready';
      return true;
    },error=>{
      Object.assign(status,{status:'failed',error:error.message});
      for(const suffix of Object.values(groups))Object.assign(root['noctarisWarrior'+suffix],{status:'failed',error:error.message});
      return false;
    });
    return status.promise;
  }
  function elapsed(anim,cfg){
    let ms=anim.time;
    for(let i=0;i<anim.frame;i++)ms+=cfg.frameDurations?.[i]??1000/cfg.fps;
    return ms;
  }
  function drawLayer(c,state,frame,time,scale,x=0){
    const image=readyEffects.get(state),spec=fxManifest?.effects?.[state];
    if(!image||!spec)return false;
    const i=spec.intervals.findIndex(([start,end])=>time>=start&&time<end);
    if(i<0)return false;
    const [ox,oy]=fxManifest.clips[state].offsets[frame];
    c.drawImage(image,(i%spec.cols)*spec.fw,Math.floor(i/spec.cols)*spec.fh,spec.fw,spec.fh,
      Math.round(x+(ox-fxManifest.pivotX)*scale),Math.round((oy-fxManifest.pivotY)*scale),
      Math.round(spec.fw*scale),Math.round(spec.fh*scale));
    return true;
  }
  function drawPoseFX(c,anim,cfg,frame,scale){
    if(!cfg.starterWarriorHD||anim.finished)return false;
    return drawLayer(c,cfg.warriorState,frame,elapsed(anim,cfg),pixel?fxManifest?.scale*fxManifest?.clips[cfg.warriorState]?.relScale:scale);
  }
  function drawGoldShieldWave(c,width,groundY,action){
    const spec=manifest?.clips.shield_wave,fx=spec?.liveWave;
    if(!liveWaveSheet||!fx||!action)return false;
    const {fw,fh,pivotX,pivotY,scale:baseScale}=manifest;
    const scale=baseScale*spec.relScale;
    const from=action.start*width,to=action.end*width,flip=to<from?-1:1;
    const dist=Math.abs(to-from),age=action.elapsed-470;
    const launchDist=Math.min(dist,(fx.shieldTipX-pivotX)*scale);
    const travel=Math.max(1,action.travel);
    const progress=Math.max(0,Math.min(1,age/travel));
    const tail=action.hit?Math.max(0,action.elapsed-action.impact):0;
    const cell=(i,at,opacity=1)=>{
      c.save();c.translate(Math.round(at),Math.round(groundY));c.scale(flip,1);
      c.imageSmoothingEnabled=false;c.globalAlpha*=opacity;
      c.drawImage(liveWaveSheet,(i%spec.cols)*fw,fx.offsetY+Math.floor(i/spec.cols)*fh,fw,fh,
        Math.round(-pivotX*scale),Math.round(-pivotY*scale),Math.round(fw*scale),Math.round(fh*scale));
      c.restore();
    };
    if(!action.released){if(age>=-35)cell(0,from);return true;}
    if(age<175)cell(age<90?1:2,from);
    if(!action.hit){
      const center=from+flip*(launchDist+(dist-launchDist)*progress);
      cell(progress<.23?3:progress<.58?4:5,center);
    }else if(tail<250)cell(tail<95?6:7,to,tail<120?1:Math.max(0,(250-tail)/130));
    return true;
  }
  function drawLiveWave(c,width,groundY,action){
    if(drawGoldShieldWave(c,width,groundY,action))return true;
    const state='shield_wave',spec=fxManifest?.effects?.[state],clip=fxManifest?.clips[state];
    if(!readyEffects.has(state)||!action?.released||!clip)return false;
    const age=action.elapsed-470;
    const tail=action.hit?action.elapsed-action.impact:0;
    // Use the charged pose only to anchor release; follow actual game travel and
    // duration, including screen-size differences and existing hit timing.
    const progress=action.hit?1:Math.max(0,Math.min(1,age/action.travel));
    const time=action.hit?800+tail*.5:470+progress*330;
    const layer=spec.intervals.findIndex(([start,end])=>time>=start&&time<end);
    if(layer<0||!spec.bounds[layer])return true;
    const from=action.start*width,to=action.end*width,flip=to<from?-1:1;
    const scale=fxManifest.scale*clip.relScale;
    const frame=Math.min(clip.frames-1,action.a.frame);
    const origin=(clip.offsets[frame][0]-fxManifest.pivotX)*scale;
    const bounds=spec.bounds[layer],first=spec.bounds[0];
    const center=origin+(bounds[0]+bounds[2])*.5*scale;
    const startCenter=origin+(first[0]+first[2])*.5*scale;
    const targetDistance=Math.max(startCenter,Math.abs(to-from));
    const x=startCenter+(targetDistance-startCenter)*progress-center;
    c.save();c.translate(Math.round(from),Math.round(groundY));c.scale(flip,1);
    drawLayer(c,state,frame,time,scale,x);
    c.restore();
    return true;
  }
  root.NoctarisStarterWarriorHD={install,drawPoseFX,drawLiveWave,combatRhythm,hasEffect:state=>readyEffects.has(state)};
})(window);
