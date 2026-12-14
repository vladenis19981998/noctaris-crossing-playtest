/* Lightweight world-space lighting. No gameplay, randomness or asset downloads. */
(function(root){
 'use strict';
 const themes={
  forest:{light:'247,211,124',fog:'125,169,137',particle:'#e3ec8e',count:10,opacity:.09,drift:.10,height:.12},
  casemates:{light:'250,173,88',fog:'130,112,96',particle:'#deac72',count:12,opacity:.04,drift:.17,height:.09},
  swamp:{light:'179,205,127',fog:'137,180,158',particle:'#cada8b',count:8,opacity:.16,drift:.25,height:.19},
  mountain:{light:'188,219,249',fog:'178,213,234',particle:'#deedf6',count:14,opacity:.12,drift:.31,height:.13}
 };
 const mod=value=>value-Math.floor(value);
 const seed=(i,m)=>mod(Math.sin(i*12.9898+m*78.233)*43758.5453);
 const lights=new Map();
 function theme({casemates=false,swamp=false,ridge=false,fallback='' }={}){
  return ridge?'mountain':swamp?'swamp':casemates?'casemates':fallback==='mountain'?'mountain':fallback==='forest'?'forest':null;
 }
 function makeLight(kind,width,height){
  const area=document.createElement('canvas');
  area.width=Math.max(16,Math.round(width/4));area.height=Math.max(16,Math.round(height/4));
  const c=area.getContext('2d'),w=area.width,h=area.height,t=themes[kind];
  const positions=kind==='casemates'?[[.18,.34,.23],[.83,.32,.20]]:kind==='forest'?[[.24,.04,.16],[.73,.02,.10]]:[[.22,.12,.12],[.72,.23,.09]];
  for(const [x,y,a] of positions){
   const g=c.createRadialGradient(w*x,h*y,0,w*x,h*y,Math.min(w*.44,h*.63));
   g.addColorStop(0,'rgba('+t.light+','+a+')');g.addColorStop(1,'rgba('+t.light+',0)');
   c.fillStyle=g;c.fillRect(0,0,w,h);
  }
  return area;
 }
 function fog(c,t,w,h,ground,time,motion){
  const y=ground-h*.09,spread=Math.min(h*.22,Math.max(14,h*t.height));
  const floor=c.createLinearGradient(0,y-spread,0,y+spread);
  floor.addColorStop(0,'rgba('+t.fog+',0)');floor.addColorStop(.52,'rgba('+t.fog+','+(t.opacity*.35)+')');floor.addColorStop(1,'rgba('+t.fog+',0)');
  c.fillStyle=floor;c.fillRect(0,y-spread,w,spread*2);
  if(!motion)return;
  // Only the two edge banks drift; never send a high-contrast alpha band through the actors.
  for(const side of [-1,1]){
   const x=w*(side<0?.12:.87)+Math.sin(time*.00029+side)*w*.046;
   const bank=c.createRadialGradient(0,0,0,0,0,1);
   bank.addColorStop(0,'rgba('+t.fog+','+t.opacity+')');bank.addColorStop(1,'rgba('+t.fog+',0)');
   c.save();c.translate(x,y+3);c.scale(w*.26,spread);c.fillStyle=bank;c.fillRect(-1,-1,2,2);c.restore();
  }
 }
 // Cached masks are reused at any viewport size; only position and alpha move.
 const masks=new Map();
 function mask(key,color,type){
  if(masks.has(key))return masks.get(key);
  const a=document.createElement('canvas');a.width=a.height=96;
  const c=a.getContext('2d');
  if(type==='shaft'){
   const g=c.createLinearGradient(0,0,96,0);
   [0,.16,.50,.84,1].forEach((stop,i)=>g.addColorStop(stop,'rgba('+color+','+[0,.24,.68,.24,0][i]+')'));
   c.fillStyle=g;c.fillRect(0,0,96,96);
   c.globalCompositeOperation='destination-in';
   const fall=c.createLinearGradient(0,0,0,96);
   [[0,.82],[.36,1],[.78,.44],[1,0]].forEach(([stop,alpha])=>fall.addColorStop(stop,'rgba(255,255,255,'+alpha+')'));
   c.fillStyle=fall;c.fillRect(0,0,96,96);
  }else{
   const g=c.createRadialGradient(48,48,0,48,48,48);
   [[0,1],[.38,.67],[1,0]].forEach(([stop,alpha])=>g.addColorStop(stop,'rgba('+color+','+alpha+')'));
   c.fillStyle=g;c.fillRect(0,0,96,96);
  }
  masks.set(key,a);return a;
 }
 const oscillate=(ms,period,phase=0)=>(1+Math.sin(ms*Math.PI*2/period+phase))*.5;
 function stamp(c,key,color,where,alpha,type='pool'){
  c.globalAlpha=alpha;c.drawImage(mask(key,color,type),...where);
 }
 function livingBackdrop(c,kind,w,h,ground,time){
  if(kind==='forest'){
   for(let i=0;i<3;i++){
    const x=w*([.11,.25,.74][i]+.027*(oscillate(time,5800+i*700,i)-.5));
    const a=.12+.14*oscillate(time,4100+i*820,i*1.6);
    c.save();c.transform(1,0,.37,1,x,-h*.08);
    stamp(c,'sun','251,222,144',[0,0,w*(i===1?.055:.073),h*(i===1?.44:.59)],a,'shaft');
    c.restore();
   }
   for(let i=0;i<3;i++){
    const p=mod(time/(4800+i*600)+.33*i),phase=p*6.28;
    const x=(i===1?.79:.085+i*.04)*w+Math.sin(phase*1.8+i)*w*.027;
    const y=h*(.18+p*.40);
    c.globalAlpha=.76*Math.sin(Math.PI*p);
    c.fillStyle='#443d18';c.fillRect(Math.round(x)-2,Math.round(y),5,3);
    c.fillStyle=i===1?'#bdad59':'#a9ad5b';c.fillRect(Math.round(x)-1,Math.round(y)-1,3,2);
   }
  }else if(kind==='casemates'){
   for(let i=0;i<2;i++){
    // Out-of-shot sconces: light washes the stone without adding a fake torch to the artwork.
    const x=w*(i?.84:.16),y=h*(.34+i*.07);
    const flicker=.65*oscillate(time,1760,i*1.9)+.35*oscillate(time,720,1+i*.7);
    stamp(c,'fire','255,157,63',[x-w*.23,y-h*.33,w*.46,h*.64],.10+.26*flicker);
   }
  }else if(kind==='swamp'){
   for(let i=0;i<3;i++){
    const x=w*([.09,.5,.89][i]+(oscillate(time,9600+i*1600,i*2.7)-.5)*.24);
    const y=ground-h*(.17-i*.056);
    stamp(c,'mist','161,194,163',[x-w*.27,y-h*.075,w*.54,h*.15],i===1?.11:.22);
   }
  }else if(kind==='mountain'){
   for(let i=0;i<2;i++){
    const p=oscillate(time,6500+i*1300,i*2.5);
    stamp(c,'spindrift','193,224,246',[w*(i?.66:-.20)+(p-.5)*w*.25,ground-h*(i?.13:.10),w*.54,h*.14],.09+.18*p);
   }
   // Short horizontal streaks near the ground read as wind, not falling dust.
   const gust=Math.pow(oscillate(time,7100),3);
   for(let i=0;i<7;i++){
    const p=mod(time*(.00019+seed(i,7)*.00008)+seed(i,8));
    const x=w*((i%2?.76:.02)+p*.21),y=ground-(.023+seed(i,9)*.067)*h;
    c.globalAlpha=gust*Math.sin(Math.PI*p)*.42;c.fillStyle='#c9e6f4';
    c.fillRect(Math.round(x),Math.round(y),Math.max(3,Math.round(w*.009)),1);
   }
  }
  c.globalAlpha=1;
 }
 function particles(kind,w,h,ground,ms){
  const t=themes[kind],count=Math.min(t.count,Math.round(w/36));
  const result=[];
  for(let i=0;i<count;i++){
   const h1=seed(i,1),h2=seed(i,2),h3=seed(i,3);
   const p=mod(h1+ms*.000018*t.drift*(.5+h3)),pulse=Math.sin(ms*(.0011+h2*.0004)+h1*6.28);
   const left=i%2===0;
   const x=w*(left?.04+p*.22:.73+p*.23);
   const y=kind==='mountain'?
      h*(.11+.53*mod(h2+ms*.000027)):
      ground*(.34+.48*h2)+pulse*6;
   const alpha=(kind==='forest'||kind==='swamp')?.12+.35*Math.pow(Math.max(0,pulse),2):.16+.22*h3;
   result.push({x:Math.round(x),y:Math.round(y),size:i%5===0?2:1,alpha});
  }
  return result;
 }
 function draw(c,kind,w,h,ground,time=0,motion=true){
  const t=themes[kind];if(!t||w<=0||h<=0)return false;
  const key=kind+':'+w+'x'+h;
  let light=lights.get(key);
  if(!light){if(lights.size>=5)lights.clear();light=makeLight(kind,w,h);lights.set(key,light);}
  c.save();
  c.imageSmoothingEnabled=true;c.drawImage(light,0,0,w,h);
  fog(c,t,w,h,ground,time,motion);
  if(motion){
   livingBackdrop(c,kind,w,h,ground,time);
   c.fillStyle=t.particle;
   for(const p of particles(kind,w,h,ground,time)){c.globalAlpha=p.alpha;c.fillRect(p.x,p.y,p.size,p.size);}
  }
  c.restore();return true;
 }
 const api={theme,particles,draw};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.NoctarisArenaAtmosphere=api;
})(typeof window!=='undefined'?window:globalThis);
