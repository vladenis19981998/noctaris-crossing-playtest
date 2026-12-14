import {bodyBounds,crossingContact} from './crossing-contact.mjs';

const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
const heroPath='assets/heroes/starter-warrior-pixel/';
async function image(src){
 const img=new Image();
 img.src=src;
 await img.decode();
 return img;
}
async function actor(kind){
 const base=kind==='hero'?heroPath:'assets/pixel/actors/'+kind+'/';
 const m=await (await fetch(base+'manifest.json')).json();
 const clips={};
 const names=m.clips?'idle':'idle run attack hurt dead heavy_attack';
 await Promise.all(names.split(' ').map(async name=>{
  if(m.clips){
   const spec=m.clips[name];
   const frames=await Promise.all(Array.from({length:spec.frames},(_,i)=>image(base+'crossing/'+name+'-'+i+'.png')));
   clips[name]={frames,px:spec.pivotX??m.pivotX,py:spec.pivotY??m.pivotY};
  }else{
   const spec=m.states[name];
   if(spec?.image)clips[name]={...spec,sheet:await image(base+spec.image)};
  }
 }));
 if(kind==='hero'){
  await Promise.all(['combo','actions','reactions','movement'].map(async pack=>{
   const frames=await Promise.all(Array.from({length:12},(_,i)=>image(base+'crossing-'+pack+'/pose-'+i+'.png')));
   clips['crossing_'+pack]={frames,px:192,py:272};
  }));
 }
 return clips;
}
// Each move owns the timing of its poses, contact, and recovery.
const moves={
 light:{clip:'crossing_combo',poses:[0,1,2,3,4],hitPose:3,hit:.38,end:.58,queue:.27,chain:.51,next:'second',
  power:1,step:12,stop:.045,push:7,arc:[[28,148],[128,132],[107,45],[100,91]]},
 second:{clip:'crossing_combo',poses:[4,5,6,7],hitPose:2,hit:.25,end:.46,queue:.14,chain:.36,next:'third',
  power:1,step:15,stop:.049,push:8,arc:[[21,83],[94,108],[121,62],[92,73]]},
 third:{clip:'crossing_combo',poses:[7,8,9,10,11],hitPose:2,hit:.30,end:.62,
  power:1.35,step:22,stop:.082,push:32,arc:[[15,48],[99,-12],[132,31],[86,13]],ground:true},
 heavy:{clip:'crossing_actions',poses:[0,1,2,3,7],hitPose:2,hit:.64,end:1.06,
  power:2.7,step:33,stop:.092,push:44,arc:[[35,153],[145,132],[137,21],[114,73]]},
 air:{clip:'crossing_actions',poses:[4,5,5,7],hitPose:1,hit:.21,end:.46,
  power:1.45,step:0,stop:.052,push:14,arc:[[22,109],[111,111],[114,26],[88,65]]},
 slam:{clip:'crossing_actions',poses:[5,6,6,7],hitPose:1,hit:.01,end:.48,
  power:2.2,step:0,stop:.09,push:43,ground:true},
 skill:{clip:'crossing_actions',poses:[8,9,10,7],hitPose:2,hit:.29,end:.66,
  power:2,step:17,stop:.058,push:24}
};
const enemyRhythm={
 wolf:{wind:.63,recover:.24},boar:{wind:.79,recover:.31},spider:{wind:.68,recover:.26},
 swordsman:{wind:.63,recover:.34},brute:{wind:1.22,recover:.63},
 ranger:{wind:.96,recover:.41},boss:{wind:1.57,recover:.71}
};
const buttons=[
 ['light','⚔',61,67,31],['heavy','◆',63,137,24],['block','◈',132,55,26],
 ['roll','↷',128,117,23],['skill','✦',191,78,22]
];
export async function playCrossing(player,roster,finish){
 if(!roster.length)throw Error('Пустой отряд Переправы');
 const roles=roster.map((e,i)=>e.kind==='bandit'?(roster[i-1]?.kind==='bandit'?'brute':'swordsman'):e.kind);
 const art={};
 const [bg,cache]=await Promise.all([image('assets/location-routes/detailed/crossing.webp'),
  image('noctaris_event_sprite_cache.png'),
  ...[...new Set(['hero',...roles])].map(async k=>art[k]=await actor(k))]);
 const canvas=document.createElement('canvas');
 canvas.id='old-crossing';
 canvas.style.cssText='position:fixed;inset:0;width:100%;height:100%;z-index:2147483646;touch-action:none;background:#171d1f;user-select:none';
 document.body.append(canvas);
 const c=canvas.getContext('2d');
 let w=400*canvas.clientWidth/canvas.clientHeight,clock=0,cam=0,freeze=0,wait=0,found=false,ending=0,won=false,voice;
 const hero={x:148,y:0,vy:0,face:1,pace:0,guard:false,roll:0,inv:0,hit:0,cd:0,mark:0};
 let action=null,queued=false,stick=null,shield=null,axis=0,down=false,up=false;
 const enemies=roster.map((src,i)=>{
  const role=roles[i],boss=i===roster.length-1;
  const x=({wolf:660,boar:786,spider:1250,swordsman:2080,brute:2240,ranger:2730})[role]+(roles[i-1]===role?112:0);
  const max=Math.round(src.maxHp*(boss?4:role==='brute'?2.4:1.55));
  return {x:boss?3430:x,role,src,boss,max,hp:max,face:-1,cd:0,wind:0,hit:0,dead:0,walk:0,turn:0,stun:0};
 });
 const particles=[],arrows=[];
 function sound(block,hard){
  if(!voice)return;
  const o=voice.createOscillator(),g=voice.createGain(),t=voice.currentTime;
  o.type=block?'triangle':'sawtooth';
  o.frequency.setValueAtTime(block?1380:hard?165:290,t);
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
 function begin(key){
  action={key,t:0,done:false,advance:0};queued=false;
 }
 function press(key){
  if(ending||hero.roll>0||hero.fall>0||(hero.hit>0&&!action&&key!=='light'))return;
  if(key==='block'){if(!action&&!hero.y)hero.guard=true;return;}
  if(hero.guard)return;
  if(action){
   const move=moves[action.key];
   if(move.next&&key==='light'&&action.t>=move.queue)queued=true;
   return;
  }
  if(key==='roll'){if(!hero.y){hero.roll=.48;hero.inv=.39;}return;}
  if(key==='skill'){if(hero.cd>0||hero.y)return;hero.cd=6;}
  if(hero.y&&key==='heavy'){hero.vy=-790;begin('slam');return;}
  begin(hero.y?'air':key);
 }
 function steer(e){
  const x=e.offsetX*400/canvas.clientHeight-85,y=e.offsetY*400/canvas.clientHeight-312;
  axis=clamp(x/50,-1,1);down=y>29;
  if(y< -30&&!up&&!hero.y&&!action&&!hero.guard&&hero.roll<=0&&!(hero.fall>0)&&hero.hit<=0)hero.vy=470;
  up=y< -30;
 }
 canvas.onpointerdown=e=>{
  if(!voice&&window.AudioContext)voice=new AudioContext();
  canvas.setPointerCapture(e.pointerId);
  const x=e.offsetX*400/canvas.clientHeight,y=e.offsetY*400/canvas.clientHeight;
  if(x<176&&y>209&&stick===null){stick=e.pointerId;steer(e);return;}
  const b=buttons.find(([,label,a,d,r])=>Math.hypot(w-a-x,400-d-y)<r+7);
  if(b){if(b[0]==='block')shield=e.pointerId;press(b[0]);}
 };
 canvas.onpointermove=e=>{if(stick===e.pointerId)steer(e);};
 canvas.onlostpointercapture=canvas.onpointerup=canvas.onpointercancel=e=>{
  if(stick===e.pointerId){stick=null;axis=0;down=up=false;}
  if(shield===e.pointerId){shield=null;hero.guard=false;}
 };
 function event(type,detail){canvas.dispatchEvent(new CustomEvent(type,{detail}));}
 function strike(key){
  const {power,push,stop}=moves[key],hard=push>=30;
  for(const e of enemies){
   if(!e.hp)continue;
   const contact=crossingContact(key,hero,e);
   if(!contact)continue;
   const damage=Math.max(3,Math.round((player.atk-e.src.def*.45)*power));
   e.hp=Math.max(0,e.hp-damage);
   const shieldBreak=key==='skill';
   e.hit=hard?.28:.15;
   if(shieldBreak)e.open=clock+(e.boss?.48:1.04);
   e.recoil=(Math.sign(e.x-hero.x)||hero.face)*push*(e.boss?.35:1)*12;
   if(hard||key==='skill'){
    e.recover=0;
    e.stun=shieldBreak?(e.boss?.48:1.04):(e.boss?.18:.52);e.wind=0;

   }
   burst(contact.x,contact.y,false,hard,stop);
   event('crossing-hit',{key,damage,hp:e.hp});
  }
 }
 function receive(e,side,mark){
  if(hero.inv>0||player.hp<=0)return;
  const blocked=hero.guard&&side===hero.face,hard=e.role==='brute'||e.boss;
  burst(hero.x+side*(blocked?30:12),60,blocked,hard);
  event('crossing-defense',{blocked});
  if(blocked){hero.brace=.24;return;}
  player.hp=Math.max(0,player.hp-Math.max(2,Math.round((e.src.atk*.56-player.def*.28)*(hard?1.5:1)*(hero.mark>0?1.35:1))));
  hero.mark=mark?4.2:0;hero.inv=.65;hero.hit=hard?.37:.2;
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
  if(e.stun>0||e.recover>0)return;
  const dx=hero.x-e.x,d=Math.abs(dx),bow=e.role==='ranger',slow=e.role==='brute';
  const rhythm=enemyRhythm[e.boss?'boss':e.role]||enemyRhythm.swordsman;
  if(e.wind>0){
   e.wind-=dt;
   if(e.wind<=0){
    if(bow){
     for(const delay of e.volley?[0,.34,.68]:[0])arrows.push({x:e.x,dir:e.face,delay,e,mark:e.boss&&!e.volley});
    }else if(d<(slow?130:90)&&dx*e.face>=-8&&hero.y<58)receive(e,-e.face);
    e.recover=rhythm.recover;
    e.cd=e.boss?2.3:slow?2.6:1.44;
   }
   return;
  }
  e.face=Math.sign(dx)||e.face;
  if(d>(bow?415:slow?485:275))return;
  if(d>(bow?348:slow?89:63)){
   e.walk=1;e.x+=e.face*dt*(slow?52:83);return;
  }
  if(e.cd<=0&&wait<=0){
   e.volley=e.boss&&e.turn++%2===1;
   e.wind=e.total=rhythm.wind;
   wait=e.wind+.42;
  }
 }
 function step(dt){
  clock+=dt;wait-=dt;
  for(const k of ['inv','hit','roll','cd','mark','brace','fall','land','brake'])hero[k]=(hero[k]||0)-dt;
  const old=hero.x;
  if(hero.roll>0)hero.x+=hero.face*313*dt;
  else if(Math.abs(axis)>.16&&!down&&!hero.guard&&hero.hit<=0&&hero.fall<=0){
   if(!action)hero.face=Math.sign(axis);
   hero.x+=Math.sign(axis)*(Math.abs(axis)>.68?137:66)*dt*(action?.key==='heavy'?.12:action?.48:1);
  }
  hero.x=clamp(hero.x,46,3730);
  const wasMoving=hero.moving;
  hero.moving=hero.x!==old;
  if(hero.moving&&hero.roll<=0){
   const running=Math.abs(axis)>.68;
   hero.pace=(hero.pace+Math.abs(hero.x-old)/(running?84:57))%1;
  }
  if(wasMoving&&!hero.moving&&!hero.y&&!action)hero.brake=.12;
  if(hero.recoil){
   hero.x=clamp(hero.x+hero.recoil*dt,46,3730);
   hero.recoil*=Math.exp(-10*dt);
   if(Math.abs(hero.recoil)<1)hero.recoil=0;
  }
  const wasAirborne=hero.y>0;
  hero.vy-=1140*dt;
  hero.y=Math.max(0,hero.y+hero.vy*dt);
  if(!hero.y){
   if(wasAirborne&&!action)hero.land=.15;
   hero.vy=0;
  }
  if(action&&!(hero.y&&action.key==='slam')){
   const a=action,move=moves[a.key];
   a.t+=dt;
   if(!a.done&&move.step){
    const progress=clamp((a.t-move.hit+.11)/.11,0,1);
    const advance=move.step*progress*progress;
    hero.x=clamp(hero.x+hero.face*(advance-a.advance),46,3730);
    a.advance=advance;
   }
   if(!a.done&&a.t>=move.hit){
    a.done=true;
    strike(a.key);
   }
   if(queued&&a.t>=move.chain)begin(move.next);
   else if(a.t>=move.end)action=null;
  }
  for(const e of enemies)enemy(e,dt);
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
 function drawActor(k,x,y,dir,state,index,height){
  const a=art[k],clip=a[state]||a.idle;
  const f=clip.frames[clamp(Math.floor(index),0,clip.frames.length-1)];
  c.save();c.translate(x,307-y);
  if(k==='hero'){
   c.scale(dir*.58,.58);c.drawImage(f,-clip.px,-clip.py);
  }else{
   const scale=height/a.idle.frames[0].h;
   c.scale(-dir*scale,scale);c.drawImage(clip.sheet,f.x,f.y,f.w,f.h,-f.pivotX,-f.pivotY,f.w,f.h);
  }
  c.restore();
 }
 function drawHero(){
  let state='idle',i=Math.floor(clock*6)%6;
  if(!player.hp){state='crossing_reactions';i=ending<.18?7:ending<.38?10:11;}
  else if(hero.fall>0){
   state='crossing_reactions';
   i=hero.y?6:hero.fall>.43?7:hero.fall>.19?8:9;
  }
  else if(hero.hit>0&&!action){state='crossing_reactions';i=hero.hardHit?5:4;}
  else if(action){
   const {t}=action;
   const move=moves[action.key],{hit,hitPose,poses}=move;
   state=move.clip;
   const phase=queued?move.chain:move.end;
   const cel=t<hit?hitPose*t/hit:hitPose+(poses.length-hitPose)*(t-hit)/(phase-hit);
   i=action.key==='slam'&&hero.y?5:poses[clamp(Math.floor(cel),0,poses.length-1)];
   if(move.arc&&t>hit-.035&&t<hit+.14){
    const [[ax,ay],[bx,by],[cx,cy],[ix,iy]]=move.arc;
    const age=clamp((t-hit+.035)/.175,0,1);
    c.save();c.translate(hero.x,307-hero.y);c.scale(hero.face,1);
    c.globalAlpha=(1-age)*.95;
    const light=c.createLinearGradient(0,-ay,0,-cy);
    light.addColorStop(0,'#e1f8ff');
    light.addColorStop(.58,'#b4d7e9');
    light.addColorStop(1,'#6c9ebf');
    c.fillStyle=light;
    c.beginPath();c.moveTo(ax,-ay);c.quadraticCurveTo(bx,-by,cx,-cy);
    c.quadraticCurveTo(ix,-iy,ax,-ay);c.fill();
    c.strokeStyle='#fff9e2';c.lineWidth=1.6;
    c.beginPath();c.moveTo(ax,-ay);c.quadraticCurveTo(bx,-by,cx,-cy);c.stroke();
    c.restore();
   }
   if(move.ground&&t>hit&&t<hit+.20){
    const age=(t-hit)/.20,x=hero.x+hero.face*60;
    c.save();c.globalAlpha=(1-age)*.64;
    c.fillStyle='#ffdc9f';c.beginPath();
    c.ellipse(x,307,28+age*62,2+age*3,0,0,Math.PI*2);c.fill();
    c.restore();
   }
  }else if(hero.roll>0){state='crossing_reactions';i=hero.roll>.36?0:hero.roll>.15?1:2;}
  else if(hero.guard||down){state='crossing_actions';i=hero.brace>0?9:hero.guard?8:11;}
  else if(hero.y){state='crossing_actions';i=hero.vy>0?4:5;}
  else if(hero.land>0){state='crossing_actions';i=7;}
  else if(hero.brake>0&&!hero.moving){state='crossing_movement';i=hero.brake>.053?10:11;}
  else if(hero.moving){state='crossing_movement';i=(Math.abs(axis)>.68?4:0)+Math.floor(hero.pace*4);}
  drawActor('hero',hero.x,hero.y,hero.face,state,i);
 }
 function paint(){
  w=400*canvas.clientWidth/canvas.clientHeight;
  const dpr=Math.min(devicePixelRatio,2);
  if(canvas.width!==Math.round(w*dpr)||canvas.height!==400*dpr){canvas.width=Math.round(w*dpr);canvas.height=400*dpr;}
  c.setTransform(dpr,0,0,dpr,0,0);c.save();c.translate(-cam,0);
  c.drawImage(bg,0,0);
  if(!found){
   c.drawImage(cache,1628,251,64,60);
   if(Math.abs(hero.x-1660)<100)label('↓ Тайник',1660,243);
  }
  for(const e of enemies){
   if(e.x<cam-140||e.x>cam+w+140)continue;
   const h=(bodyBounds[e.role]||bodyBounds.swordsman).height;
   const open=e.hp&&e.open>clock;
   const attacking=e.wind>0||e.recover>0;
   const attackClip=e.role==='brute'&&art[e.role].heavy_attack?'heavy_attack':'attack';
   const state=!e.hp?'dead':open||e.hit>0?'hurt':attacking?attackClip:e.walk?'run':'idle';
   const clip=art[e.role][state]||art[e.role].idle;
   const count=clip.frames.length;
   let frame=Math.floor(clock*(e.walk?11:6))%count;
   if(!e.hp)frame=e.dead*10;
   else if(open)frame=count-1;
   else if(attacking&&state===attackClip){
    const contact=clip.hitFrame??Math.floor(count*.56);
    const recovery=(enemyRhythm[e.boss?'boss':e.role]||enemyRhythm.swordsman).recover;
    frame=e.wind>0?contact*(1-e.wind/e.total):contact+(count-contact)*(1-e.recover/recovery);
   }
   drawActor(e.role,e.x,0,e.face,state,frame,h);
   if(!e.hp)continue;
   if(open){
    label('Открыт',e.x,272-h,13,'#fff0bb');
    c.strokeStyle='#ffe397';c.lineWidth=2;c.beginPath();
    c.ellipse(e.x,306,25,5,0,0,Math.PI*2);c.stroke();
   }
   bar(e.x-30,292-h,60,e.hp/e.max,'#e4483c');
   if(e.boss)label('Клем • сборщик пошлин',e.x,265-h);
   if(e.wind>0){
    bar(e.x-30,282-h,60,1-e.wind/e.total,'#ffb341');
    label(e.boss?e.volley?'Залп':'Метка':e.role==='brute'?'Замах':'!',e.x,249-h,16,'#ffcb70');
   }
  }
  drawHero();
  for(const a of arrows)if(a.delay<=0){
   c.fillStyle=a.mark?'#f43621':'#ffedab';c.fillRect(a.x-15,242,30,3);
  }
  for(const p of particles){
   if(p.t>.213)circle(p.x,307-p.y,8,'#ffffe4');
   c.fillStyle=p.color;c.fillRect(p.x,307-p.y,4,4);
  }
  c.restore();
  bar(24,28,155,player.hp/player.maxHp,'#cf453c');
  label(player.hp+' / '+player.maxHp,101,21);
  label(hero.mark>0?'Метка Клема':found?'Тайник найден • +8 золотых':'Старая переправа',w/2,29,16);
  const target=enemies.find(e=>e.hp);
  if(target)label((target.x<hero.x?'← ':'')+enemies.filter(e=>!e.hp).length+' / '+enemies.length+(target.x>hero.x?' →':''),w-64,28);
  circle(85,312,59,'#111a22aa','#ead5a491');
  circle(85+axis*36,312+(down?32:up?-32:0),22,'#ac946bbb','#ffe8b5');
  for(const [key,s,x,y,r] of buttons){
   circle(w-x,400-y,r,hero.guard&&key==='block'?'#757e89':'#161d27d9','#d5b376');
   label(key==='skill'&&hero.cd>0?Math.ceil(hero.cd):s,w-x,400-y+6,21);
   label(({light:'Удар',heavy:'Тяжёлый',skill:'Щит',block:'Блок',roll:'Уход'})[key],w-x,400-y+r+11,11);
  }
  if(ending)label(won?'Переправа свободна':'Воин пал',w/2,103,27);
  canvas.dataset.x=Math.round(hero.x);canvas.dataset.foes=JSON.stringify(enemies.filter(e=>e.hp).map(e=>[Math.round(e.x),e.hp,e.wind>0]));
 }
 window.addEventListener('blur',()=>{
  axis=0;stick=shield=null;hero.guard=up=down=false;
 },{once:false});
 let last=performance.now();
 function loop(now){
  const dt=clamp((now-last)/1000,0,.08);last=now;
  if(ending){
   ending+=dt;for(const e of enemies)if(!e.hp)e.dead+=dt;
   if(ending>1.55){canvas.remove();voice?.close();finish(won);return;}
  }else if(freeze>0)freeze-=dt;
  else for(let i=0;i<4&&freeze<=0&&!ending;i++)step(dt/4);
  paint();requestAnimationFrame(loop);
 }
 requestAnimationFrame(loop);
}
