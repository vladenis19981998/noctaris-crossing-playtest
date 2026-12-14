import {bodyBounds} from './crossing-contact.mjs';

const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
async function image(src){
 const img=new Image();
 img.src=src;
 await img.decode();
 return img;
}
async function actor(kind){
 const base='assets/pixel/actors/'+kind+'/';
 const {states}=await (await fetch(base+'manifest.json')).json();
 await Promise.all(['idle','run','attack','hurt','dead'].map(async k=>{
  const a=states[k]; if(!a)return;
  const src=await image(base+a.image),sheet=document.createElement('canvas');
  sheet.width=src.width;sheet.height=src.height;
  const ctx=sheet.getContext('2d');
  ctx.drawImage(src,0,0);ctx.globalCompositeOperation='source-in';
  ctx.fillStyle='#100d18';ctx.fillRect(0,0,sheet.width,sheet.height);a.sheet=sheet;
 }));
 return states;
}
// duration, multiplier, blade angles by pose, reach, impulse
const moves={
 light:[.34,1,[-2,-1.3,-.6,.1,.76,1,1],81,5],
 second:[.31,1.15,[1,.85,.42,-.08,-.6,-1,-1],86,6],
 third:[.43,1.6,[-1,-1.7,-.85,.05,.6,.94,.8],94,25],
 heavy:[.73,3,[-2,-2.5,-2,-1.15,-.4,.28,.87,1.4,1],109,98],
 lift:[.46,1.25,[1.5,1.2,.7,.25,-.25,-.85,-1.7,-2],86,2],
 air:[.32,1.3,[-2,-1.2,-.48,.2,.75,1.45,1.7],88,5],
 reverse:[.32,1.4,[1.7,1,.5,0,-.55,-1.3,-2],91,5],
 slam:[.52,2.7,[-1.5,-.4,.28,.72,1,1.2,1.25],95,57],
 shadow:[.42,2.4,[-1,-.7,-.25,.04,.22,.35,.55],130,15],
 venom:[.38,1.5,[1,.55,.3,.2,.15,0,-.2],100,4],
 death:[.94,1.8,[-1,-.5,0,.7,1,.52,0,-.6,-1,-.4,.1,.65,1],108,5]
};
const skills=['shadow','venom','veil','death'],cost=[20,25,30,50];
const enemyRhythm={
 wolf:{wind:.63,recover:.24},boar:{wind:.79,recover:.31},spider:{wind:.68,recover:.26},
 swordsman:{wind:.63,recover:.34},brute:{wind:1.22,recover:.63},
 ranger:{wind:.96,recover:.41},boss:{wind:1.57,recover:.71}
};
const buttons=[['attack','⚔',89,80,40],['jump','↑',32,137,24],['dash','»',35,32,24],
 ['roll','↻',151,33,23],['heavy','◆',152,103,23],
 ['shadow','✧',203,70,21],['venom','ϟ',204,122,21],['veil','☾',168,163,21],['death','✵',113,178,21]];
export async function playCrossing(player,roster,finish){
 if(!roster.length)throw Error('Пустой отряд Переправы');
 const roles=roster.map((e,i)=>e.kind==='bandit'?(roster[i-1]?.kind==='bandit'?'brute':'swordsman'):e.kind);
 const art={};
 const [bg,cache,portrait,forest]=await Promise.all([image('assets/location-routes/detailed/crossing.webp'),
  image('noctaris_event_sprite_cache.png'),image('assets/heroes/pixel-rogue-native/portrait.webp'),image('forest_bg_03_bridge.png'),
  ...[...new Set(roles)].map(async k=>art[k]=await actor(k))]);
 const canvas=document.createElement('canvas');
 canvas.id='old-crossing';
 canvas.style.cssText='position:fixed;inset:0;width:100%;height:100%;z-index:2147483646;touch-action:none;background:#171d1f;user-select:none';
 document.body.append(canvas);
 const c=canvas.getContext('2d');
 let w=400*canvas.clientWidth/canvas.clientHeight,clock=0,cam=0,freeze=0,wait=0,found=false,ending=0,won=false,voice;
 const hero={x:148,y:0,vy:0,face:1,pace:0,guard:false,roll:0,inv:0,hit:0,cd:0,mark:0};
 let action=null,queued=false,stick=null,axis=0,down=false,up=false;
 const enemies=roster.map((src,i)=>{
  const role=roles[i],boss=i===roster.length-1;
  const x=({wolf:660,boar:786,spider:1250,swordsman:2080,brute:2240,ranger:2730})[role]+(roles[i-1]===role?112:0);
  const max=Math.round(src.maxHp*(boss?10:role==='brute'?6:4.3));
  return {y:0,vy:0,x:boss?3430:x,role,src,boss,max,hp:max,face:-1,cd:0,wind:0,hit:0,dead:0,walk:0,turn:0,stun:0};
 });
 const particles=[],arrows=[];
 function sound(block,hard,miss){
  if(!voice)return;
  const o=voice.createOscillator(),g=voice.createGain(),t=voice.currentTime;
  o.type=miss?'sine':block?'triangle':'sawtooth';
  o.frequency.setValueAtTime(miss?710:block?1380:hard?165:290,t);
  o.frequency.exponentialRampToValueAtTime(block?550:40,t+.095);
  g.gain.setValueAtTime(.09,t);g.gain.exponentialRampToValueAtTime(.001,t+.16);
  o.connect(g).connect(voice.destination);o.start();o.stop(t+.17);
 }
 function burst(x,y,block=false,hard=false,stop=hard?.084:.042){
  sound(block,hard);
  freeze=Math.max(freeze,stop);
  for(let i=0;i<(hard?28:15);i++){
   const a=Math.random()*6.28,s=60+Math.random()*200;
   particles.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-60,t:.24,color:!block&&i%3===0?'#ab2420':i%2?'#ffcd68':'#fffbe1'});
  }
 }
 function event(type,detail){canvas.dispatchEvent(new CustomEvent(type,{detail}));}
 function receive(e,side,mark){
  if(hero.inv>0||player.hp<=0)return;
  const blocked=(veil>0||hero.guard)&&side===hero.face,hard=e.role==='brute'||e.boss;
  burst(hero.x+side*(blocked?30:12),60,blocked,hard);
  event('crossing-defense',{blocked});
  if(blocked){hero.brace=.24;return;}
  player.hp=Math.max(0,player.hp-Math.max(2,Math.round((e.src.atk*.56-player.def*.28)*(hard?1.5:1)*(hero.mark>0?1.35:1))));
  action=null;queued=false;combo=0;hero.mark=mark?4.2:0;hero.inv=.65;hero.hit=hard?.37:.2;
  hero.recoil=-side*(hard?284:115);
  hero.hardHit=hard;
  if(e.role==='brute'){
   hero.fall=.83;hero.vy=220;hero.inv=1.03;
   action=null;queued=false;hero.guard=false;
  }else if(action?.key==='heavy'){
   action=null;queued=false;
  }
 }
 function enemy(e,dt){
  if(e.recoil){
   e.x=clamp(e.x+e.recoil*dt,42,3720);
   e.recoil*=Math.exp(-12*dt);
   if(Math.abs(e.recoil)<1)e.recoil=0;
  }
  if(!e.hp){e.dead+=dt;return;}
  e.hit-=dt;e.stun-=dt;e.cd-=dt;e.walk=0;e.recover=(e.recover||0)-dt;
  if(e.launched||e.stun>0||e.recover>0)return;
  const dx=hero.x-e.x,d=Math.abs(dx),bow=e.role==='ranger'&&(!e.boss||phase(e)===1||phase(e)===3&&e.turn%2===0),slow=e.role==='brute';
  const rhythm=enemyRhythm[e.boss?'boss':e.role]||enemyRhythm.swordsman;
  if(e.wind>0){
   e.wind-=dt; if(e.role==='spider'){e.x+=e.face*dt*160;e.y=58*Math.sin(Math.PI*clamp(e.wind/e.total,0,1));}
   if(e.wind<=0){
    if(bow){
     for(const delay of e.volley?[0,.34,.68]:[0])arrows.push({x:e.x,dir:e.face,delay,e,mark:e.boss&&!e.volley});
    }else if(d<(slow?130:90)&&dx*e.face>=(e.role==='spider'?-70:-8)&&hero.y<58)receive(e,-e.face);
    e.recover=rhythm.recover;
    e.cd=e.boss?2.3/phase(e):slow?2.6:1.44;
   }
   return;
  }
  e.face=Math.sign(dx)||e.face;
  if(!e.active&&d>(bow?415:slow?485:275))return;
  e.active=true;if(d>(bow?348:slow?89:e.role==='spider'?150:63)){
   e.walk=1;e.x+=e.face*dt*(slow?52:e.boss?156:83);return;
  }
  if(e.cd<=0&&wait<=0){
   e.volley=e.boss&&phase(e)===3;e.turn++;
   e.wind=e.total=rhythm.wind/(e.boss?phase(e):1);
   wait=e.wind+.42;
  }
 }
 function circle(x,y,r,fill,edge){
  c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=fill;c.fill();
  if(edge){c.strokeStyle=edge;c.lineWidth=1.6;c.stroke();}
 }
 function label(s,x,y,size=14,color='#fff0c8'){
  c.font='bold '+size+'px Georgia';c.textAlign='center';c.lineWidth=3;c.strokeStyle='#151519';c.strokeText(s,x,y);c.fillStyle=color;c.fillText(s,x,y);
 }
 function bar(x,y,width,f,color){
  c.fillStyle='#1f181b';c.fillRect(x-2,y-2,width+4,9);
  c.fillStyle=color;c.fillRect(x,y,width*f,5);
 }
 const h=hero,phase=e=>1+Number(e.hp<e.max*.68)+Number(e.hp<e.max*.32);
 let airHits=0,paused=false,energy=100,veil=0,combo=0,expiry=0,dash=0,held=null,chain=0,lastCut=-1;
 const numbers=[],ghosts=[],cool={},floor=273;
 function press(k){
  if(h.fall>0||h.hit>0||h.roll>0||dash>0)return;
  if(k==='dash'||k==='roll'){
   if(h.cd>0)return;
   action=null;queued=false;h.cd=.73;
   if(k==='dash')dash=.16;else{h.roll=.42;h.inv=.36}
   return;
  }
  if(action){queued=k;return}
  if(k==='jump'){if(!h.y)h.vy=511;return}
  if(k==='attack'){
   if(clock-lastCut>.68)chain=0;
   k=h.y>0?(down?'slam':chain%2?'reverse':'air'):up?'lift':['light','second','third'][chain%3];
   chain++;lastCut=clock;
  }
  const i=skills.indexOf(k);
  if(i>=0){
   if(energy<cost[i]||cool[k]>clock)return;
   energy-=cost[i];cool[k]=clock+[3,5,9,12][i];
   if(k==='veil'){veil=2;return}
  }
  if(k==='slam')h.vy=-795;
  if(k==='shadow')h.inv=.32;
  action={k,t:0,hits:new Map(),trail:[]};
 }
 function steer(e){
  const x=e.offsetX*w/canvas.clientWidth-90,y=e.offsetY*400/canvas.clientHeight-316;
  axis=clamp(x/38,-1,1);up=y< -24;down=y>24;
 }
 canvas.onpointerdown=e=>{
  canvas.setPointerCapture(e.pointerId);
  voice??=new AudioContext();voice.resume();
  const x=e.offsetX*w/canvas.clientWidth,y=e.offsetY*400/canvas.clientHeight;
  if(paused||x>w-60&&y<60){paused=!paused;held=stick=null;axis=0;up=down=false;return}
  if(x<190&&y>195){stick=e.pointerId;steer(e);return}
  for(const [k,,dx,dy,r] of buttons)if(Math.hypot(w-x-dx,400-y-dy)<=r+4){
   if(k==='attack')held=e.pointerId;
   press(k);break;
  }
 };
 canvas.onpointermove=e=>{if(e.pointerId===stick)steer(e)};
 canvas.onlostpointercapture=canvas.onpointerup=canvas.onpointercancel=e=>{
  if(e.pointerId===stick){axis=0;stick=null;up=down=false}
  if(e.pointerId===held)held=null;
 };
 function blade(a){
  const [duration,,angles,length]=moves[a.k];
  const p=clamp(a.t/duration,0,1)*(angles.length-1),i=Math.floor(p);
  const angle=angles[i]+((angles[i+1]??angles[i])-angles[i])*(p-i);
  const root=h.x+h.face*13,base=h.y+55;
  return {root,base,x:root+h.face*length*Math.cos(angle),y:base-length*Math.sin(angle),angle};
 }
 function swing(a,dt){
  a.t+=dt;
  const [duration,power,,reach,push]=moves[a.k],t=a.t/duration;
  const b=blade(a);
  a.trail.push(b);if(a.trail.length>24)a.trail.shift();
  if(t>.12&&t<.84){
   for(const e of enemies){
    const pass=a.k==='death'?Math.floor(t*3):0;
    if(!e.hp||a.hits.get(e)===pass)continue;
    const {half,body}=bodyBounds[e.role];
    for(let i=0;i<=16;i++){
     const f=1-i*34/(16*reach),x=b.root+(b.x-b.root)*f,y=b.base+(b.y-b.base)*f;
     if(Math.abs(x-e.x)>half||y<e.y||y>e.y+body)continue;
     a.hits.set(e,pass);
     const damage=Math.max(3,Math.round((player.atk-e.src.def*.45)*power));
     const before=phase(e);
     e.hp=Math.max(0,e.hp-damage);
     if(e.boss&&phase(e)!==before){
      e.armor=clock+2.6;e.cd=0;e.stun=0;e.recover=0;wait=0;
      e.launched=false;e.y=e.vy=0;e.face=-h.face;
     }
     if(!(e.armor>clock)){e.wind=0;e.hit=.16;e.stun=e.boss?.105:.29;}
     e.recoil=h.face*push*(e.boss?4:11);
     if(a.k==='venom')e.poison=3;
     if(e.armor>clock){e.recoil=0}
     else if(a.k==='lift'){
      e.launched=true;e.vy=450;h.vy=405;
     }else if(a.k==='slam'){e.launched=true;e.vy=-780;h.vy=-780}
     else if(e.y>0){e.launched=true;if(airHits<3)e.vy=165;if(h.y&&airHits<3&&!a.extend){h.vy=151;airHits++;a.extend=true}}
     combo++;expiry=clock+1.6;
     numbers.push({x,y:y+22,t:.68,damage});
     burst(x,y,false,push>20);
     event('crossing-hit',{key:a.k,damage,hp:e.hp});
     break;
    }
   }
  }
  if(t>.82&&(queued||held!==null)||t>=1){
   if(!a.hits.size)sound(false,false,true);
   const next=queued||(held!==null?'attack':null);
   queued=false;action=null;if(next)press(next);
  }
 }
 function step(dt){
  clock+=dt;wait-=dt;veil-=dt;dash-=dt;
  energy=Math.min(100,energy+dt*6);
  if(clock>expiry)combo=0;
  for(const k of ['fall','hit','roll','inv','cd','mark'])h[k]=(h[k]||0)-dt;
  if(!action&&held!==null)press('attack');
  if(!action&&dash<=0&&h.roll<=0&&Math.abs(axis)>.1)h.face=Math.sign(axis);
  let speed=h.fall>0?0:dash>0?780*h.face:h.roll>0?277*h.face:action?.k==='shadow'?230*h.face:axis*(action?61:174);
  if(dash>0||action?.k==='shadow'||veil>0)ghosts.push({x:h.x,y:h.y,t:.17});
  h.pace+=speed*dt/19;
  if(h.roll<=0&&dash<=0&&h.y<42&&enemies.some(e=>e.hp&&e.y<42&&(e.x-h.x)*Math.sign(speed)>0&&Math.abs(e.x-h.x)<54))speed=0;
  h.x=clamp(h.x+(speed+(h.recoil||0))*dt,42,3730);
  h.recoil=(h.recoil||0)*Math.exp(-10*dt);
  h.y=Math.max(0,h.y+(h.vy-=1040*dt)*dt);if(!h.y){h.vy=0;airHits=0}
  if(action)swing(action,dt);
  for(const e of enemies){
   if(e.poison>0){e.poison-=dt;e.hp=Math.max(0,e.hp-10*dt)}
   if(e.launched){
    e.y=Math.max(0,e.y+(e.vy-=1040*dt)*dt);
    if(!e.y){e.launched=false;e.stun=.51;e.fallen=.51}
   }
   e.fallen=(e.fallen||0)-dt;
   enemy(e,dt);
  }
  for(const list of [numbers,ghosts])for(let i=list.length-1;i>=0;i--)if((list[i].t-=dt)<=0)list.splice(i,1);
  for(let i=arrows.length-1;i>=0;i--){
   const a=arrows[i];
   if((a.delay-=dt)>0)continue;
   a.x+=a.dir*dt*345;
   if(Math.abs(hero.x-a.x)<19&&hero.y<55&&!down){
    receive(a.e,-a.dir,a.mark);arrows.splice(i,1);
   }else if(a.x<0||a.x>3776)arrows.splice(i,1);
  }
  for(let i=particles.length-1;i>=0;i--){
   const p=particles[i];p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=480*dt;
   if((p.t-=dt)<0)particles.splice(i,1);
  }
  if(!found&&Math.abs(hero.x-1660)<38&&down){
   found=true;player.hp=Math.min(player.maxHp,player.hp+Math.ceil(player.maxHp*.32));player.gold+=8;
  }
  cam+=(clamp(hero.x-w*.43,0,3776-w)-cam)*(1-Math.exp(-dt*6));
  if(player.hp<=0||enemies.every(e=>!e.hp)){ending=.001;won=player.hp>0;}
 }
 const ink='#070815',ice='#7bfff6',gold='#ffd392';
 function line(color,width,...points){
  c.beginPath();c.moveTo(points[0],points[1]);
  for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
  c.lineCap='round';c.lineJoin='round';c.strokeStyle=color;c.lineWidth=width;c.stroke();
 }
 function shape(color,path){c.fillStyle=color;c.fill(new Path2D(path))}
 function rogue(x,y){
  c.save();c.translate(x,floor-y);c.scale(h.face,1);
  if(h.roll>0||h.fall>0){c.translate(0,-26);c.rotate(h.roll>0?-6.28*h.roll/.42:-1.35);c.translate(0,39)}
  const stride=h.y?14:axis?17*Math.sin(h.pace):0;
  for(const s of [-1,1]){
   const toe=s*(20+stride),lift=h.y?(s>0?19:7):Math.max(0,s*stride*.74);
   line(ink,12,-4,-43,6+toe*.64,-24-lift,toe,-6-lift);
   line(ink,7,toe-2,-4-lift,toe+9,-3-lift);
   line('#494262',2,toe,-13-lift,toe+5,-15-lift);
  }
  const bob=h.hit>0?-13:action?6:2*Math.sin(clock*4);
  c.translate(bob,0);
  shape(ink,'M-13 -39L-7 -54L-9 -69L9 -77L18 -61L7 -55L6 -39L-14 -34L-39 -16Z');
  shape('#312748','M-5 -58L-42 -47L-27 -46L-61 -25L-14 -39L-26 -34L3 -45Z');
  line('#785d91',3,-10,-48,5,-45);
  line(ice,1.3,-4,-49,0,-43,3,-49,-4,-49);
  line(ink,9,3,-68,-17,-61,-30,-49);
  shape('#c1fefa','M-30 -52L-36 -53L-62 -40L-34 -46Z');
  c.save();c.translate(4,-72);c.rotate(.14*Math.sin(clock*5));
  shape(ink,'M0 0Q-27 -22 -42 1L-56 5L-43 5L-49 14Q-22 -8 -9 8Z');
  shape('#51416b','M-6 2Q-22 -13 -41 0Q-25 -7 -12 6Z');c.restore();
  shape(ink,'M-14 -68Q-4 -99 14 -94L26 -82L20 -82L16 -69L7 -64Z');
  line('#665281',1.5,-8,-76,10,-87,23,-83);
  shape('#563063','M-9 -72L18 -75L13 -67L-10 -64L-49 -76Z');
  c.shadowBlur=9;c.shadowColor=ice;line(ice,2,12,-79,18,-80);
  c.shadowBlur=0;
  const b=action?blade(action):{angle:.48,x:x+h.face*59,y:y+27};
  const tx=(b.x-x)*h.face-bob,ty=y-b.y,dx=Math.cos(b.angle),dy=Math.sin(b.angle);
  const ax=tx-34*dx,ay=ty-34*dy;
  line(ink,10,6,-65,(ax+4)/2,-54+(ay+55)*.32,ax,ay);
  line('#998365',4,ax-6*dy,ay+6*dx,ax+6*dy,ay-6*dx);
  c.translate(ax,ay);c.rotate(b.angle);
  c.shadowColor=action?.k==='venom'?'lime':ice;c.shadowBlur=9;
  shape(c.shadowColor,'M0 -3L19 -3L34 0L10 4L0 2Z');line('white',1,1,1,33,0);
  c.restore();
 }
 function foe(e){
  const a=art[e.role],height=bodyBounds[e.role].height;
  const clip=(!e.hp?a.dead:e.hit>0?a.hurt:e.wind>0||e.recover>0?a.attack:e.walk?a.run:a.idle)||a.idle;
  const n=clip.frames.length;
  const t=!e.hp?e.dead*1.8:e.wind>0?.6*(1-e.wind/e.total):e.recover>0?.75:(clock*(e.walk?1.5:.85))%1;
  const f=clip.frames[clamp(Math.floor(n*t),0,n-1)],scale=height/a.idle.frames[0].h;
  c.save();c.translate(e.x,floor-e.y);c.scale(-e.face,1);
  if(e.fallen>0||e.launched){c.translate(0,-20);c.rotate(e.launched?.55:1.42*Math.min(1,e.fallen*5));c.translate(0,25)}
  c.globalAlpha=clamp(1-e.dead*1.6,0,1);
  if(e.armor>clock){circle(0,-54,65,'#fe6a1723',gold)}
  if(e.poison>0||e.wind>0){c.shadowColor=e.poison>0?'lime':'#ff412c';c.shadowBlur=12}
  c.drawImage(clip.sheet,f.x,f.y,f.w,f.h,-f.pivotX*scale,-f.pivotY*scale,f.w*scale,f.h*scale);
  if(e.hp){
   const [ex,ey]=({wolf:[-30,-42],boar:[-28,-38],spider:[-16,-27],brute:[-6,-105]})[e.role]||[-6,-90];
   c.shadowColor='#ff522c';c.shadowBlur=8;line('#ff865d',2,ex,ey,ex+5,ey+1);
   if(e.role==='brute'||e.role==='swordsman'||e.boss){
    line('#654250',4,-12,-73,8,-61,18,-79);
    line('#ff9067',1,-10,-73,0,-66,4,-72,0,-78,-4,-72,0,-66);
   }
   if(e.role==='wolf'||e.role==='boar'){
    shape(ink,'M-24 -39L-15 -69L-8 -57L8 -63L6 -54L20 -59L16 -42Z');
    line('#a44853',1,-12,-57,-16,-45,-6,-53,-9,-41);
   }
   if(e.boss){
    shape('#241528','M-15 -92L-21 -121L-8 -110L0 -133L9 -108L22 -120L14 -90Z');
    line(gold,2,-9,-101,1,-108,10,-101,1,-96,-9,-101);
   }
  }
  c.restore();
  if(!e.hp)return;
  const top=floor-e.y-height-13;
  bar(e.x-26,top,52,e.hp/e.max,'#ec5650');
  if(e.wind>0)bar(e.x-26,top+7,52,1-e.wind/e.total,gold);
  if(e.boss)label('КЛЕМ  '+['','I','II','III'][phase(e)],e.x,top-8,13);
 }
 const backdrop=document.createElement('canvas');
 backdrop.width=3776;backdrop.height=400;
 const layer=backdrop.getContext('2d');
 layer.filter='grayscale(80%) contrast(85%)';layer.drawImage(bg,0,-34,3776,400);
 layer.filter='none';layer.fillStyle='#15364b69';layer.fillRect(0,0,3776,400);
 const mist=layer.createLinearGradient(0,0,0,305);
 ['#081429eb','#36607644','#e1efda80','#12213700'].forEach((v,i)=>mist.addColorStop(i/3,v));
 layer.fillStyle=mist;layer.fillRect(0,0,3776,305);
 function paint(){
  w=400*canvas.clientWidth/canvas.clientHeight;
  const dpr=Math.min(devicePixelRatio,2);
  if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(400*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(400*dpr)}
  c.setTransform(dpr,0,0,dpr,0,0);c.save();
  c.translate(-cam+freeze*55*Math.sin(freeze*314),freeze*39*Math.cos(freeze*310));
  c.drawImage(backdrop,0,0);
  c.globalAlpha=.17;c.drawImage(forest,cam*.77-100,-185,1920,670);c.globalAlpha=1;
  for(let i=0;i<34;i++){
   const x=i*93+cam*.43;
   c.fillStyle='#14253548';c.fillRect(x,0,4+i%8,206-i%5*11);
   line('#15253544',4,x+3,119,x-32,68,x-75,44);
  }
  for(let i=0;i<5;i++){
   const x=cam+((clock*17+i*291-cam*.25+3000)%(w+490))-245;
   c.save();c.translate(x,174+18*i);c.scale(1,.17);
   const fog=c.createRadialGradient(0,0,0,0,0,275);
   fog.addColorStop(0,'#defaff46');fog.addColorStop(1,'#cfffff00');
   circle(0,0,275,fog);c.restore();
  }
  for(let i=0;i<125;i++)circle(cam+(i*137+clock*12-cam*.38+5000)%w,142+114*Math.sin(i+clock*.45),i%3*.65,'#ffe9a988');
  c.fillStyle='#070916cc';c.fillRect(cam-6,floor,w+12,135);
  line('#101322',8,cam,floor+3,cam+w,floor+3);
  for(let i=0;i<390;i++){
   const x=i*10;
   if(x<cam-10||x>cam+w||x>910&&x<1950)continue;
   line('#101322',2,x,floor,x-5,floor-4-i%9,x+3,floor,x+7,floor-i%6);
  }
  if(!found){c.drawImage(cache,1628,floor-56,64,60);if(Math.abs(h.x-1660)<100)label('↓ Тайник',1660,202)}
  for(const e of enemies)if(Math.abs(e.x-cam-w/2)<w/2+120&&e.dead<.6)foe(e);
  for(const g of ghosts){c.globalAlpha=g.t*.72;rogue(g.x,g.y)}
  c.globalAlpha=1;
  if(action){
   const trail=action.trail;
   for(let i=1;i<trail.length;i++){
    const a=trail[i-1],b=trail[i];c.globalAlpha=i/trail.length;
    line('#70ffed42',10,a.x,floor-a.y,b.x,floor-b.y);
    line('#deffff',2,a.x,floor-a.y,b.x,floor-b.y);
   }
  }
  c.globalAlpha=h.inv>0?.72:1;rogue(h.x,h.y);c.globalAlpha=1;
  for(const a of arrows)if(a.delay<=0)line('#ff9c6e',3,a.x,floor-44,a.x-a.dir*37,floor-44);
  for(const p of particles){
   const y=floor-p.y;
   if(p.t>.195)circle(p.x,y,8,'#fffadaaf');
   else if(p.vx>117)circle(p.x,y,11,'#21152f31');
   line(p.color,2,p.x,y,p.x+p.vx*.04,y-p.vy*.04);
  }
  for(const n of numbers)label('−'+n.damage,n.x,floor-n.y-106+80*n.t,21);
  c.restore();
  hud();
 }
 function hud(){
  c.fillStyle='#0a1120b0';c.fillRect(0,0,234,64);c.fillRect(w-218,0,218,59);
  c.drawImage(portrait,8,7,49,49);c.strokeStyle=gold;c.strokeRect(8,7,49,49);
  label('Разбойница   •   Ур. '+player.level,140,18,14,gold);
  bar(66,28,155,player.hp/player.maxHp,'#f14357');bar(66,44,155,energy/100,ice);
  const two=x=>String(Math.floor(x)).padStart(2,'0');
  label(two(clock/60)+':'+two(clock%60)+'    Старая переправа',w-131,21,14);
  label('Победить врагов   '+enemies.filter(e=>!e.hp).length+' / '+enemies.length,w-130,43,14,gold);
  label('Ⅱ',w-25,37,26);
  if(combo>1)label('× '+combo,73,109,33,ice);
  circle(90,316,61,'#10142585','#bbcad563');
  for(const s of [-1,1]){
   label(s<0?'‹':'›',90+48*s,323,25);label(s<0?'⌃':'⌄',90,322+46*s,17);
  }
  circle(90+axis*37,316+(down?32:up?-32:0),25,'#b1b8c155','#d4e4ee88');
  for(const [k,s,dx,dy,r] of buttons){
   const x=w-dx,y=400-dy,i=skills.indexOf(k),color=[ice,'#b0f480','#c5a6ff','#ff966f'][i]||gold;
   c.globalAlpha=energy<cost[i]||cool[k]>clock?.48:.93;
   circle(x,y,r,'#0e1221cd',color);circle(x,y,r-4,k==='attack'?'#84402d99':'#23233899',color+'55');
   label(cool[k]>clock?Math.ceil(cool[k]-clock):s,x,y+r*.34,r*1.1,color);
  }
  c.globalAlpha=1;
  if(clock<7)label('Вправо →     ↑ + ⚔  подброс     ↓ + ⚔  удар вниз',w/2,376,13);
  if(paused||ending){
   c.fillStyle='#050818df';c.fillRect(0,0,w,400);
   label(paused?'ПАУЗА':won?'ПЕРЕПРАВА СВОБОДНА':'ПОРАЖЕНИЕ',w/2,117,26,gold);
   if(paused)['Удерживайте ⚔ для серии   •   ↑ + ⚔ подброс   •   ↓ + ⚔ в воздухе для удара вниз','◆ Тяжёлый удар     ↻ Кувырок     » Рывок     ↑ Прыжок','✧ Теневой надрез    ϟ Ядовитое жало    ☾ Завеса    ✵ Смертельная связка','Коснитесь экрана, чтобы продолжить'].forEach((s,i)=>label(s,w/2,172+i*39,15));
  }
 }
 let last=performance.now();
 function loop(now){
  const dt=clamp((now-last)/1000,0,.08);last=now;
  if(paused){paint();requestAnimationFrame(loop);return}
  if(ending){
   ending+=dt;for(const e of enemies)if(!e.hp)e.dead+=dt;
   if(ending>1.55){canvas.remove();voice?.close();finish(won);return;}
  }else if(freeze>0)freeze-=dt;
  else for(let i=0;i<4&&freeze<=0&&!ending;i++)step(dt/4);
  paint();requestAnimationFrame(loop);
 }
 requestAnimationFrame(loop);
}
