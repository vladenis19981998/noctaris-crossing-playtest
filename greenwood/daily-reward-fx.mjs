import {LEVEL_UP_CHIME,renderRunResults,stopRunResults} from './run-results.mjs?v=1';

const reduceMotion=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const goldText=n=>n.toLocaleString('ru-RU');
const center=el=>{
 const box=el.getBoundingClientRect();
 return box.width&&box.height?{x:box.left+box.width/2,y:box.top+box.height/2}:null;
};
function settings(){
 let saved;
 try{saved=JSON.parse(localStorage.getItem('noctaris_game_settings_v1')||'null');}catch{}
 const volume=Number(saved?.volume??65);
 return {effects:saved?.effects!==false,sound:saved?.sound!==false,
  volume:Number.isFinite(volume)?Math.max(0,Math.min(100,volume)):65};
}
let audio;
function prepareLevelChime(options,levelUps){
 if(!levelUps||!options.sound||!options.volume)return ()=>{};
 const API=window.AudioContext||window.webkitAudioContext;if(!API)return ()=>{};
 try{
  audio??=new API();if(audio.state==='suspended')audio.resume().catch(()=>{});
 }catch{return ()=>{};}
 return ()=>{
  if(audio.state!=='running')return;
  try{
   const start=audio.currentTime;
   LEVEL_UP_CHIME.forEach((f,i)=>{
    const o=audio.createOscillator(),g=audio.createGain(),t=start+i*.13;
    o.type='triangle';o.frequency.value=f;
    o.connect(g);g.connect(audio.destination);
    g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(.07*options.volume/100+.001,t+.014);
    g.gain.exponentialRampToValueAtTime(.001,t+.18);o.start(t);o.stop(t+.19);
    o.onended=()=>{o.disconnect();g.disconnect();};
   });
  }catch{}
 };
}
export function createDailyRewardFx(xpHost,wallet){
 const countLabel=wallet.querySelector('#hero-gold-value'),icon=wallet.querySelector('.map-gold-art');
 let burst=null,frame=0,visualCount=null,credit=null,creditTimer=0;
 function setGold(value){countLabel.textContent=goldText(visualCount??value);}
 function clearCoins(){
  if(frame)cancelAnimationFrame(frame);
  frame=0;burst?.layer.remove();burst=null;credit?.remove();credit=null;clearTimeout(creditTimer);
 }
 function finish(){
  const target=burst?.after;
  visualCount=null;clearCoins();if(target!==undefined)setGold(target);
  stopRunResults(xpHost);
 }
 function start({progress,before,after,source}){
  finish();
  const options=settings(),amount=after-before,from=center(source),to=center(icon);
  const animate=amount>0&&options.effects&&!reduceMotion()&&from&&to;
  renderRunResults(xpHost,{progress,gold:amount,kills:0,seconds:0},{
   effects:options.effects,onLevel:prepareLevelChime(options,progress.gained)
  });
  setGold(after);
  if(!animate)return;
  visualCount=before;setGold(before);
  const layer=document.createElement('div');layer.className='map-gold-pickup-fx';layer.setAttribute('aria-hidden','true');document.body.append(layer);
  const size=Math.min(10,5+Math.floor(Math.log2(amount)));
  const coins=Array.from({length:size},(_,i)=>{
   const el=document.createElement('span');el.className='map-gold-pickup-coin';layer.append(el);
   return {el,delay:i*43,duration:540+(i%3)*36,scatter:(i-(size-1)/2)*8,hop:25+(i%3)*7,turn:i*1.1,landed:false};
  });
  burst={layer,coins,before,after,amount,from,now:performance.now(),landed:0};
  frame=requestAnimationFrame(step);
 }
 function step(now){
  frame=0;
  if(!burst)return;
  const target=center(icon);
  if(!target||reduceMotion()){const {after}=burst;visualCount=null;clearCoins();setGold(after);return;}
  const b=burst,{x,y}=b.from,landedBefore=b.landed;
  for(const c of b.coins){
   if(c.landed)continue;
   const t=(now-b.now-c.delay)/c.duration;
   if(t<0)continue;
   if(t>=1){c.landed=true;c.el.remove();b.landed++;continue;}
   let px,py;
   if(t<.25){
    const lift=1-(1-t/.25)**2;px=x+c.scatter*lift;py=y-c.hop*lift;
   }else{
    const u=((t-.25)/.75)**1.35,v=1-u,sx=x+c.scatter,sy=y-c.hop;
    const cx=sx+(target.x-sx)*.37+c.scatter*.45,cy=Math.min(sy,target.y)-34;
    px=v*v*sx+2*v*u*cx+u*u*target.x;py=v*v*sy+2*v*u*cy+u*u*target.y;
   }
   const flip=.42+.58*Math.abs(Math.cos(t*10+c.turn)),size=1.05-.35*t;
   c.el.style.transform=`translate3d(${px.toFixed(1)}px,${py.toFixed(1)}px,0) translate(-50%,-50%) scale(${(size*flip).toFixed(2)},${size.toFixed(2)}) rotate(${(c.scatter*(1-t)).toFixed(1)}deg)`;
   c.el.style.opacity=String(Math.min(1,.4+t*6));
  }
  if(b.landed!==landedBefore){
   visualCount=b.before+Math.floor(b.amount*b.landed/b.coins.length);setGold(b.after);
   if(!landedBefore){
    icon.animate?.([{transform:'scale(1)'},{transform:'scale(1.3)',offset:.38},{transform:'scale(1)'}],{duration:280,easing:'ease-out'});
    icon.animate?.([{filter:'drop-shadow(0 1px 2px #000b)'},{filter:'drop-shadow(0 0 7px #f7bd65)',offset:.38},{filter:'drop-shadow(0 1px 2px #000b)'}],{duration:430,easing:'ease-out'});
   }
  }
  if(b.landed===b.coins.length){
   b.layer.remove();burst=null;visualCount=null;setGold(b.after);
   credit=document.createElement('span');credit.className='map-gold-pickup-credit';credit.setAttribute('aria-hidden','true');
   credit.textContent='+'+goldText(b.amount);credit.style.left=target.x+'px';credit.style.top=(target.y+12)+'px';
   document.body.append(credit);creditTimer=setTimeout(()=>{credit?.remove();credit=null;},800);
  }else frame=requestAnimationFrame(step);
 }
 return {start,finish,setGold};
}
