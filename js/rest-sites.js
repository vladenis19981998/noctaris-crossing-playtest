/* NOCTARIS rest-site animation. Use only the approved pixel artwork; gameplay and frame timing are unchanged. */
(function(root){
'use strict';
const specs=Object.freeze({
 camp:Object.freeze({id:'campfire_pixel_v2',w:64,h:64,px:32,py:56,visibleH:48,ratio:.425,loop:[120,135,125,140]}),
 health:Object.freeze({id:'health_fountain_pixel_v2',w:120,h:96,px:60,py:88,visibleH:84,ratio:.44,loop:[120,140,120,140]}),
 mana:Object.freeze({id:'energy_fountain_pixel_v2',w:120,h:96,px:60,py:88,visibleH:84,ratio:.44,loop:[120,140,120,140]})
});
const scriptURL=typeof document==='undefined'?null:document.currentScript?.src;
const pixelRoot=scriptURL?new URL('../assets/pixel/rest-sites/',scriptURL):null;
const activation=[140,150,120,190],drain=[150,220,280,350];
const images=new Map();
// A short synthesized sound cue, using the game's own AudioContext and volume.
// No external sample, autoplay, timer, or permanent audio node.
let noiseBuffer=null,noiseContext=null;
function playCue(ctx,kind,volume,connectVoice){
 if(!ctx||ctx.state!=='running'||!isRest(kind)||!(volume>0))return false;
 try{
  if(noiseContext!==ctx){noiseBuffer=ctx.createBuffer(1,Math.floor(ctx.sampleRate*1.6),ctx.sampleRate);const a=noiseBuffer.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;noiseContext=ctx;}
  const t=ctx.currentTime,src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain(),v=Math.min(1,volume/100);
  src.buffer=noiseBuffer;filter.type='bandpass';filter.frequency.value=kind==='camp'?850:1650;filter.Q.value=kind==='camp'?.8:.45;
  if(connectVoice){if(!connectVoice(src,gain,filter))return false;}
  else{src.connect(filter);filter.connect(gain);gain.connect(ctx.destination);
   src.onended=()=>{src.disconnect();filter.disconnect();gain.disconnect();};}
  gain.gain.setValueAtTime(.0001,t);
  if(kind==='camp'){for(let i=0;i<8;i++){const start=t+.03+i*.16;gain.gain.setValueAtTime(.003*v+.0001,start);gain.gain.linearRampToValueAtTime(.13*v+.0001,start+.012);gain.gain.exponentialRampToValueAtTime(.003*v+.0001,start+.085);}}
  else{gain.gain.linearRampToValueAtTime(.13*v+.0001,t+.16);gain.gain.setValueAtTime(.095*v+.0001,t+.85);}
  gain.gain.linearRampToValueAtTime(.0001,t+1.55);
  src.start(t);src.stop(t+1.6);return true;
 }catch{return false;}
}
const isRest=kind=>Object.hasOwn(specs,kind);
function chooseRestSite(stars=1,rng=Math.random){
 // Initial candidate multipliers; only stars 1–2 are the approved exact base rate.
 const factor=[1,1,.75,.5,.25][Math.max(0,Math.min(4,Math.floor(Number(stars)||1)-1))];
 const r=rng()*100;
 return r<12*factor?'camp':r<18*factor?'health':r<24*factor?'mana':null;
}
function restore(player,kind){
 if(!isRest(kind)||!player||!(player.hp>0))return {hp:0,mana:0};
 const beforeHp=player.hp,beforeMana=player.mana;
 if(kind==='camp'||kind==='health')player.hp=Math.min(player.maxHp,player.hp+(kind==='camp'?Math.floor(player.maxHp*.25):player.maxHp));
 if(kind==='camp'||kind==='mana')player.mana=Math.min(player.maxMana,player.mana+(kind==='camp'?Math.floor(player.maxMana*.25):player.maxMana));
 return {hp:player.hp-beforeHp,mana:player.mana-beforeMana};
}
// A checkpoint belongs to a single live campaign run, not the legacy global save.
// Keep defeated enemies and earned player state intact; restart only the current fight.
function setCheckpoint(run){
 if(!run||!Number.isInteger(run.currentEnemyIndex)||run.currentEnemyIndex<0||run.currentEnemyIndex>=run.enemies?.length)return false;
 run.restCheckpoint={index:run.currentEnemyIndex,used:false};return true;
}
function canRevive(run){
 const s=run?.restCheckpoint;
 return !!(s&&!s.used&&run.player?.hp<=0&&Number.isInteger(run.currentEnemyIndex)&&run.currentEnemyIndex>=s.index&&run.currentEnemyIndex<run.enemies?.length&&run.enemies[run.currentEnemyIndex]?.maxHp>0);
}
// Full restoration is specific to resurrection, not a regular camp rest.
function restoreRevivalResources(player){
 player.hp=player.maxHp;
 player.mana=player.maxMana;
 if(player.class==='warrior')player.ragePeaceMs=0;
}
function consumeRevival(run){
 if(!canRevive(run))return false;
 // Consume before changing HP; repeated taps cannot revive again.
 run.restCheckpoint.used=true;
 const p=run.player,e=run.enemies[run.currentEnemyIndex];
 restoreRevivalResources(p);
 e.hp=e.maxHp;delete e.warriorBleed;
 return true;
}
function at(durations,elapsed,loop){
 const total=durations.reduce((a,b)=>a+b,0);
 let t=Math.max(0,Number(elapsed)||0);
 t=loop?t%total:Math.min(t,total-1);
 for(let i=0;i<durations.length;i++){if(t<durations[i])return i;t-=durations[i];}
 return durations.length-1;
}
function frame(kind,state,elapsed){
 const s=specs[kind];if(!s)return null;
 if(state==='spent'||state==='empty')return 11;
 if(state==='using')return 4+at(activation,elapsed,false);
 if(state==='extinguishing'||state==='draining')return 8+at(drain,elapsed,false);
 return at(s.loop,elapsed,true);
}
function advance(scene,dt){
 if(!isRest(scene.kind))return false;
 scene.assetElapsed=(scene.assetElapsed||0)+Math.max(0,Number(dt)||0);
 if(scene.assetState==='using'&&scene.assetElapsed>=600){
  scene.assetElapsed-=600;scene.assetState=scene.kind==='camp'?'extinguishing':'draining';
 }
 if((scene.assetState==='extinguishing'||scene.assetState==='draining')&&scene.assetElapsed>=1000){
  scene.assetState=scene.kind==='camp'?'spent':'empty';scene.assetElapsed=1000;return true;
 }
 return false;
}
function artwork(kind){
 if(!isRest(kind)||!pixelRoot||typeof Image==='undefined')return null;
 const older=images.get(kind);
 if(older)return older;
 // A peaceful scene uses one prop at a time; don't retain other decoded textures.
 images.clear();
 const spec=specs[kind],img=new Image(),entry={spec,img};
 images.set(kind,entry);
 img.src=new URL(spec.id+'_atlas.webp',pixelRoot).href;
 return entry;
}
function load(kind){return artwork(kind)?.img??null;}
function draw(ctx,kind,state,elapsed,x,y,heroHeight,maxWidth){
 const entry=artwork(kind);
 if(!entry)return false;
 const {spec:s,img}=entry;
 if(!img.complete||img.naturalWidth!==s.w*4||img.naturalHeight!==s.h*3)return false;
 const n=frame(kind,state,elapsed),scale=Math.min(heroHeight*s.ratio/s.visibleH,maxWidth/s.w);
 if(!(scale>0))return false;
 ctx.save();ctx.imageSmoothingEnabled=false;
 const left=Math.round(x-s.px*scale),top=Math.round(y-s.py*scale);
 ctx.drawImage(img,n%4*s.w,Math.floor(n/4)*s.h,s.w,s.h,left,top,s.w*scale,s.h*scale);
 ctx.restore();return true;
}
root.NoctarisRestSites=Object.freeze({specs,isRest,chooseRestSite,restore,setCheckpoint,canRevive,consumeRevival,restoreRevivalResources,playCue,frame,advance,load,draw});
})(globalThis);
