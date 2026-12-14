(function(root,factory){
 'use strict';
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.NoctarisRegionalAudio=api;
})(globalThis,function(){
 'use strict';
 const clamp=(n,d=0)=>Number.isFinite(Number(n))?Math.max(0,Math.min(100,Number(n))):d;
 const themes=Object.freeze({
  greenwood:{notes:[130.8128,196,261.6256],call:[783.99,880,698.46],wind:.16,shape:.021},
  swamp:{notes:[98,146.8324,207.6523],call:[196,233.08,174.61],wind:.29,shape:.009},
  ridge:{notes:[73.4162,110,164.8138],call:[293.66,220,329.63],wind:.34,shape:.036},
  dungeon:{notes:[65.4064,98,138.5913],call:[130.81,146.83,110],wind:.19,shape:.013}
 });
 function region(params,inGame){
  if(!inGame||params.has('combatLab')||params.has('modelLab')||params.has('mapInventory'))return null;
  if(params.get('greenwoodCasemates')==='1'||(params.get('swampChapter')==='1'&&['sunken-mill','black-alder-manor'].includes(params.get('swampNode'))))return 'dungeon';
  if(params.get('ridgeChapter')==='1')return 'ridge';
  if(params.get('swampChapter')==='1')return 'swamp';
  return 'greenwood';
 }
 function renderBed(id,sampleRate=16000){
  const theme=themes[id];
  if(!theme)return null;
  const seconds=12,size=sampleRate*seconds,out=new Float32Array(size),TAU=Math.PI*2;
  const hz=f=>Math.round(f*seconds)*TAU/size;
  const angular=theme.notes.map(hz),call=theme.call.map(hz);
  let seed=18237,wind=0,drift=0;
  for(let i=0;i<size;i++){
   seed=(Math.imul(seed,1664525)+1013904223)|0;
   const rand=seed/2147483648;
   wind+=(rand-wind)*theme.shape;drift+=(wind-drift)*.0015;
   const phase=i/size,tide=(1+Math.cos(TAU*phase))*.5;
   const phrase=Math.min(2,Math.floor(phase*3));
   const phaseNote=phase*3-phrase,accent=Math.pow(Math.sin(Math.PI*phaseNote),12);
   const chord=(Math.sin(angular[0]*i)*.16+Math.sin(angular[1]*i)*.09+Math.sin(angular[2]*i)*.041)*(.51+.49*tide);
   const edge=Math.min(1,phase*250,(1-phase)*250);
   out[i]=(chord+Math.sin(call[phrase]*i)*accent*.032+(wind-drift)*theme.wind*(.66+.34*Math.cos(4*Math.PI*phase)))*edge;
  }
  return out;
 }
 function create(getContext){
  let context=null,sfx=null,ambience=null,track=null,tail=null,current=null,hidden=false,unlocked=false,sound=true,effects=true,music=false,volume=65,musicVolume=30;
  const buffers=new Map(),voices=new Set(),voiceLimit=16;
  const detach=node=>{try{node?.disconnect();}catch{}};
  function clearVoice(voice,stop=false){
   voices.delete(voice);
   if(stop)try{voice.source.stop();}catch{}
   detach(voice.source);detach(voice.filter);detach(voice.gain);
  }
  function stopBed(bed,fade=false){
   if(!bed)return;
   if(fade){
    const t=context.currentTime,gain=bed.gain.gain;
    if(gain.cancelAndHoldAtTime)gain.cancelAndHoldAtTime(t);
    else gain.cancelScheduledValues(t);
    gain.linearRampToValueAtTime(0,t+.21);
    try{bed.source.stop(t+.22);}catch{}
    tail=bed;
   }else{
    try{bed.source.stop();}catch{}
    detach(bed.source);detach(bed.gain);
   }
  }
  function level(bus,value){
   const t=context.currentTime;
   bus.gain.cancelScheduledValues(t);
   bus.gain.setValueAtTime(value,t);
  }
  function sync(){
   if(!context)return;
   const audible=unlocked&&!hidden&&sound;
   level(sfx,audible&&effects&&volume>0?1:0);
   level(ambience,(audible&&music) ? .16*musicVolume/100 : 0);
   if(!audible||!effects||volume<=0)for(const voice of [...voices])clearVoice(voice,true);
   const next=audible&&music&&musicVolume>0&&context.state==='running'&&themes[current]?current:null;
   if(!next&&!track&&!tail)return;
   if(next&&track?.id===next)return;
   if(tail){stopBed(tail);tail=null;}
   if(track){stopBed(track,!!next);track=null;}
   if(!next)return;
   try{
    if(!buffers.has(next)){
     const samples=renderBed(next);
     const buffer=context.createBuffer(1,samples.length,16000);
     buffer.getChannelData(0).set(samples);
     buffers.set(next,buffer);
    }
    const source=context.createBufferSource(),gain=context.createGain(),t=context.currentTime;
    source.buffer=buffers.get(next);source.loop=true;source.connect(gain);gain.connect(ambience);
    gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(1,t+.32);
    const bed={id:next,source,gain};
    source.onended=()=>{detach(source);detach(gain);if(tail===bed)tail=null;if(track===bed)track=null;};
    source.start(t);track=bed;
   }catch{}
  }
  function resume(force=false){
   if(!context||hidden||!unlocked||!sound)return;
   try{
    if(context.state==='running'){sync();if(!force)return;}
    context.resume()?.then(sync,()=>{});
   }catch{}
  }
  return Object.freeze({
   configure(settings){
    sound=settings.sound!==false;effects=settings.sfx!==false;music=settings.ambience===true;
    volume=clamp(settings.volume,65);musicVolume=clamp(settings.ambienceVolume,30);
    sync();
   },
   setRegion(id){current=Object.hasOwn(themes,id)?id:null;sync();},
   gesture(event){
    if(!event?.isTrusted||hidden||!sound||(!effects&&!music))return;
    if(!context){
     try{
      const ctx=getContext();if(!ctx)return;
      const effectsBus=ctx.createGain(),musicBus=ctx.createGain();
      effectsBus.connect(ctx.destination);musicBus.connect(ctx.destination);
      sfx=effectsBus;ambience=musicBus;context=ctx;
     }catch{return;}
    }
    unlocked=true;resume();
   },
   setHidden(value){
    hidden=Boolean(value);sync();
    if(hidden){try{context?.suspend()?.catch(()=>{});}catch{}}
    else resume(true);
   },
   acceptsSfx(){return context?.state==='running'&&unlocked&&!hidden&&sound&&effects&&volume>0;},
   connectVoice(source,gain,filter){
    if(!this.acceptsSfx())return false;
    if(voices.size>=voiceLimit)clearVoice(voices.values().next().value,true);
    const voice={source,gain,filter};
    if(filter){source.connect(filter);filter.connect(gain);}else source.connect(gain);
    gain.connect(sfx);voices.add(voice);
    source.onended=()=>clearVoice(voice);
    return true;
   },
   status(){return {unlocked,hidden,state:context?.state||'uninitialised',region:current,playing:track?.id||null,voices:voices.size,cached:buffers.size};}
  });
 }
 return Object.freeze({create,region,renderBed});
});
