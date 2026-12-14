import {playerFrames,loadFrames} from './moonwater/frames.mjs';
import {medallions} from './moonwater/hud.mjs';
import {cue} from './moonwater/audio.mjs';
import {brushes,crossingStage} from './moonwater/art.mjs';
import {bodies,form,adversaries} from './moonwater/beasts.mjs';
import {dancer,moves,pose,contact} from './moonwater/rogue.mjs';
import {effects} from './moonwater/effects.mjs';

const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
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
 const bg=new Image();
 bg.src=new URL('./moonwater/valley.png',import.meta.url);
 const loading=document.createElement('div');
 loading.style.cssText='position:fixed;inset:0;display:grid;place-content:center;background:#090e1b;color:#ffde9f;font:16px Georgia;z-index:2147483645';
 loading.textContent='Старая переправа · Подготовка боя…';
 document.body.append(loading);
 const [images]=await Promise.all([loadFrames(),bg.decode()]).finally(()=>loading.remove());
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
  return {y:0,vy:0,x:boss?3430:x,role,src,boss,max,hp:max,face:-1,cd:0,wind:0,hit:0,dead:0,distance:0,fallen:0,walk:0,turn:0,stun:0};
 });
 const arrows=[];
 function sound(block,hard,miss){
  if(!voice)return;
  cue(voice,voice.currentTime,miss?'miss':block?'block':hard?'heavy':'hit');
 }
 function burst(x,y,block,hard,color,side,angle,k){
  sound(block,hard);
  freeze=Math.max(freeze,hard?.082:.045);
  fx.hit(x,y,color,hard,side,angle,k);
 }
 function event(type,detail){canvas.dispatchEvent(new CustomEvent(type,{detail}));}
 function receive(e,side,mark){
  if(hero.inv>0||player.hp<=0)return;
  const blocked=(veil>0||hero.guard)&&side===hero.face,hard=e.role==='brute'||e.boss;
  burst(hero.x+side*(blocked?30:12),60,blocked,hard,blocked?'#c06cff':'#ff343c',-side,-.5,'hurt');
  event('crossing-defense',{blocked});
  if(blocked){hero.brace=.24;return;}
  player.hp=Math.max(0,player.hp-Math.max(2,Math.round((e.src.atk*.56-player.def*.28)*(hard?1.5:1)*(hero.mark>0?1.35:1))));
  action=null;queued=false;combo=0;hero.mark=mark?4.2:0;hero.inv=.74;hero.hit=hard?.37:.2;
  hero.recoil=-side*(hard?284:115);
  hero.hardHit=hard;
  if(e.role==='brute'||e.boss&&!mark){
   hero.fall=.83;hero.vy=220;hero.inv=1.03;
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
   e.wind-=dt;
   const progress=clamp(1-e.wind/e.total,0,1);
   // Late acceleration leaves a window to dodge. Launch distance is fixed at wind-up.
   const fraction=clamp((progress-e.start)/(1-e.start),0,1);
   const advance=e.lunge*(.5-.5*Math.cos(Math.PI*fraction));
   e.x=clamp(e.x+e.face*(advance-e.advanced),42,3730);e.advanced=advance;
   if(e.role==='spider'||e.role==='wolf'){
    e.y=(e.role==='spider'?78:29)*Math.sin(Math.PI*fraction);
   }
   if(e.wind<=0){
    if(e.shooting){
     const height=e.boss?68:76;
     for(const delay of e.volley?[0,.27,.54]:[0]){
      arrows.push({x:e.x+e.face*Math.min(d*.5,42),dir:e.face,delay,e,height,mark:e.boss&&!e.volley});
     }
    }else{
     const front=(hero.x-e.x)*e.face;
     const reach=slow?123:e.boss?118:e.role==='swordsman'?101:85;
     if(front<reach&&front>=-36&&hero.y<(slow?46:68))receive(e,-e.face);
     else sound(false,false,true);
    }
    if(['boar','brute','spider'].includes(e.role))fx.dust(e.x+e.face*49,e.face,16);
    event('crossing-strike',{role:form(e),ranged:e.shooting});
    e.recovery=e.recover=rhythm.recover;
    e.cd=e.boss?2.3/phase(e):slow?2.6:1.44;
   }
   return;
  }
  e.face=Math.sign(dx)||e.face;
  if(!e.active&&d>(bow?415:slow?485:275))return;
  e.active=true;
  const startDistance={spider:169,boar:149,wolf:136,brute:124,swordsman:119};
  if(d>(bow?333:startDistance[e.role]||140)||(e.cd>0&&!bow&&d>75)){
   const stride=dt*(slow?63:e.boss?167:e.role==='wolf'?151:108);
   e.walk=1;e.x+=e.face*stride;e.distance+=stride;return;
  }
  if(e.cd<=0&&wait<=0){
   e.shooting=bow;e.volley=e.boss&&phase(e)===3;e.turn++;
   e.wind=e.total=rhythm.wind/(e.boss?phase(e):1);
   e.lunge=bow?0:Math.max(0,d-(slow?86:66));
   e.start=e.role==='spider'?.27:e.role==='boar'?.51:.63;
   e.advanced=0;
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
 const numbers=[],cool={},floor=284;
 let focus=0;
 const pen=brushes(c),stage=crossingStage(pen,bg,floor),art=playerFrames(pen,images);
 const foe=adversaries(pen,art);
 const rogue=dancer(pen,art),fx=effects(pen,floor);
 const {line,fill,glow,at,end,mark}=pen;
 const medallion=medallions(pen);
 function press(k,from){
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
  h.guardTime=1.1;action={k,t:0,hits:new Map(),from};
 }
 function steer(e){
  const x=e.offsetX*w/canvas.clientWidth-90,y=e.offsetY*400/canvas.clientHeight-316;
  axis=clamp(x/38,-1,1);up=y< -24;down=y>24;
 }
 const keys=new Set();
 const bindings={KeyJ:'attack',KeyK:'heavy',KeyL:'roll',Space:'jump',ShiftLeft:'dash',
  Digit1:'shadow',Digit2:'venom',Digit3:'veil',Digit4:'death'};
 function pause(){
  keys.clear();held=stick=null;axis=0;up=down=false;queued=false;paused=!paused;
 }
 function keyboard(e){
  if(e.ctrlKey||e.altKey||e.metaKey||e.repeat)return;
  const code=e.code,active=e.type==='keydown';
  if(code==='Escape'&&active){pause();return}
  if(paused||ending||!(code in bindings||/^(Arrow(Left|Right|Down|Up)|Key[WASD])$/.test(code)))return;
  e.preventDefault();
  if(active)keys.add(code);else keys.delete(code);
  if(stick===null){
   axis=Number(keys.has('ArrowRight')||keys.has('KeyD'))-Number(keys.has('ArrowLeft')||keys.has('KeyA'));
   up=keys.has('ArrowUp')||keys.has('KeyW');down=keys.has('ArrowDown')||keys.has('KeyS');
  }
  const k=bindings[code];
  if(k==='attack')held=active?'keyboard':null;
  if(active&&k){voice??=new AudioContext();voice.resume();press(k)}
 }
 window.addEventListener('keydown',keyboard);
 window.addEventListener('keyup',keyboard);
 canvas.onpointerdown=e=>{
  canvas.setPointerCapture(e.pointerId);
  voice??=new AudioContext();voice.resume();
  const x=e.offsetX*w/canvas.clientWidth,y=e.offsetY*400/canvas.clientHeight;
  if(paused||x>w-60&&y<60){pause();return}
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
 function swing(a,dt){
  a.t+=dt;
  const {duration,power,push,color}=moves[a.k],t=a.t/duration;
  const b=pose(h,a,clock);
  fx.trace(a,b);
  if(t>.12&&t<.84){
   for(const e of enemies){
     const pass=a.k==='death'?Math.floor(t*3):0;
     if(!e.hp||a.hits.get(e)===pass)continue;
     const point=contact(b,e,bodies[form(e)]);
     if(!point)continue;
     const {x,y}=point;
     a.hits.set(e,pass);
     const damage=Math.max(3,Math.round((player.atk-e.src.def*.45)*power));
     const before=phase(e);
     e.hp=Math.max(0,e.hp-damage);
     if(e.boss&&phase(e)!==before){
      e.armor=clock+2.6;e.cd=0;e.stun=0;e.recover=0;wait=0;
      e.launched=false;e.y=e.vy=0;e.face=-h.face;
     }
     if(!(e.armor>clock)){
      e.wind=0;e.recover=0;e.hit=.16;e.stun=e.boss?.105:.29;
     }
     e.recoil=h.face*push*(e.boss?4:11);
     if(a.k==='venom')e.poison=3;
     if(e.armor>clock){e.recoil=0}
     else if(a.k==='lift'){
      e.launched=true;e.vy=450;h.vy=405;
     }else if(a.k==='slam'){e.launched=true;e.vy=-780;h.vy=-780}
     else if(e.y>0){e.launched=true;if(airHits<3)e.vy=165;if(h.y&&airHits<3&&!a.extend){h.vy=151;airHits++;a.extend=true}}
     combo++;expiry=clock+1.6;
     numbers.push({x,y:y+22,t:.68,damage});
     burst(x,y,false,push>20||a.k==='death'&&pass===2,color,h.face,b.angle,a.k);
     event('crossing-hit',{key:a.k,damage,hp:e.hp});
   }
  }
  if(t>.82&&(queued||held!==null)||t>=1){
   if(!a.hits.size)sound(false,false,true);
   const next=queued||(held!==null?'attack':null);
   queued=false;action=null;if(next)press(next,b.frame);
  }
 }
 function step(dt){
  fx.update(dt);clock+=dt;wait-=dt;veil-=dt;dash-=dt;
  energy=Math.min(100,energy+dt*6);
  if(clock>expiry)combo=0;
  for(const k of ['fall','hit','roll','inv','cd','mark','land','guardTime'])h[k]=(h[k]||0)-dt;
  if(!action&&held!==null)press('attack');
  if(!action&&dash<=0&&h.roll<=0&&Math.abs(axis)>.1)h.face=Math.sign(axis);
  let speed=h.fall>0?0:dash>0?780*h.face:h.roll>0?277*h.face:action?.k==='shadow'?230*h.face:axis*(action?61:174);
  if(dash>0||['shadow','death','third'].includes(action?.k))fx.echo(h,pose(h,action,clock),clock);
  if(h.roll<=0&&dash<=0&&h.y<42&&enemies.some(e=>e.hp&&e.y<42&&(e.x-h.x)*Math.sign(speed)>0&&Math.abs(e.x-h.x)<54))speed=0;
  h.speed=speed;
  const previousStep=Math.floor(h.pace);
  h.pace+=Math.abs(speed)*dt/41;
  if(!h.y&&previousStep!==Math.floor(h.pace))fx.dust(h.x,h.face,dash>0?9:3);
  h.x=clamp(h.x+(speed+(h.recoil||0))*dt,42,3730);
  h.recoil=(h.recoil||0)*Math.exp(-10*dt);
  const airborne=h.y>0;
  h.y=Math.max(0,h.y+(h.vy-=1040*dt)*dt);
  if(!h.y){
   if(airborne){h.land=.14;fx.dust(h.x,h.face,action?.k==='slam'?18:7)}
   h.vy=0;airHits=0;
  }else if(h.vy>0)h.land=0;
  if(action)swing(action,dt);
  for(const e of enemies){
   if(e.poison>0){e.poison-=dt;e.hp=Math.max(0,e.hp-10*dt)}
   if(e.launched){
    e.y=Math.max(0,e.y+(e.vy-=1040*dt)*dt);
    if(!e.y){e.launched=false;e.stun=.51;e.fallen=.51;fx.dust(e.x,e.face,10)}
   }
   e.fallen=(e.fallen||0)-dt;
   enemy(e,dt);
  }
  for(let i=numbers.length-1;i>=0;i--)if((numbers[i].t-=dt)<=0)numbers.splice(i,1);
  for(let i=arrows.length-1;i>=0;i--){
   const a=arrows[i];
   if((a.delay-=dt)>0)continue;
   a.x+=a.dir*dt*345;
   if(Math.abs(hero.x-a.x)<19&&hero.y<a.height+4&&(!down||hero.y)){
    receive(a.e,-a.dir,a.mark);arrows.splice(i,1);
   }else if(a.x<0||a.x>3776)arrows.splice(i,1);
  }
  const target=enemies.find(e=>e.hp&&Math.abs(e.x-h.x)<199);
  focus+=((target?1:0)-focus)*(1-Math.exp(-4.5*dt));
  if(!found&&Math.abs(hero.x-1660)<38&&down){
   found=true;player.hp=Math.min(player.maxHp,player.hp+Math.ceil(player.maxHp*.32));player.gold+=8;
  }
  cam+=(clamp(hero.x-w*.43,0,3776-w)-cam)*(1-Math.exp(-dt*6));
  if(player.hp<=0||enemies.every(e=>!e.hp)){ending=.001;won=player.hp>0;}
 }
 const ice='#7bfff6',gold='#ffd392';
 function enemyBar(e){
  const height=bodies[form(e)].height+((e.wind>0||e.recover>0)&&e.role==='boar'?20:0);
  const top=Math.max(32,floor-e.y-height-13);
  const x=e.x,width=e.boss?112:53;
  bar(x-width/2,top,width,e.hp/e.max,'#ec5650');
  if(e.wind>0)bar(x-width/2,top+7,width,1-e.wind/e.total,gold);
  if(e.boss)label('КЛЕМ   '+['','I','II','III'][phase(e)],x,top-8,14);
 }
 function paint(){
  w=400*canvas.clientWidth/canvas.clientHeight;
  const dpr=Math.min(Math.max(1.5,devicePixelRatio),2);
  if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(400*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(400*dpr)}
  c.setTransform(dpr,0,0,dpr,0,0);c.save();
  const zoom=1+.145*focus+Math.min(.045,Math.max(0,freeze)*.55);
  c.translate((h.x-cam)*(1-zoom),(floor-h.y-52)*(1-zoom));
  c.scale(zoom,zoom);
  c.translate(-cam+freeze*55*Math.sin(freeze*314),freeze*39*Math.cos(freeze*310));
  const boss=enemies[enemies.length-1];
  stage(cam,w,clock,found,boss.active?phase(boss)-1:0);
  if(!found&&Math.abs(h.x-1660)<100)label('↓ Тайник',1660,209);
  const visible=enemies.filter(e=>Math.abs(e.x-cam-w/2)<w/2+170&&e.dead<.85);
  for(const e of visible)foe(e,clock,floor,phase(e));
  for(const a of arrows)if(a.delay<=0){
   at(a.x,floor-a.height,0,a.dir,1);
   if(a.e.boss){
    glow(-12,0,72,'#ff4324',.92,.56);
    fill('#ff9922','M-16 -46Q24 0 -16 46Q-3 0 -16 -46Z');
    line('#fff0b8',2,'M-13 -37Q15 0 -13 37');
   }else{
    glow(-10,0,42,'#ffe673',.85,.19);line('#ffe599',2,-43,0,0,0);
    fill('#fffded','M-12 -4L5 0L-12 4L-8 0Z');
   }
   end();
  }
  for(const g of fx.echoes){
   c.globalAlpha=g.time<.001?0:(1-g.time/g.life)*.39;rogue(g.h,g.b,g.t,floor,true);
  }
  c.globalAlpha=1;
  if(veil>0)fx.wards(h.x,h.y,clock,veil);
  const b=pose(h,action,clock);
  fx.spells(h,b,action);
  c.globalAlpha=h.inv>0?.87:1;
  rogue(h,b,clock,floor);
  c.globalAlpha=1;
  fx.show();
  visible.filter(e=>e.hp).forEach(enemyBar);
  for(let i=0;i<numbers.length;i++){
   const n=numbers[i];
   c.globalAlpha=Math.min(1,n.t*5);
   label('−'+n.damage,n.x+(i%2?25:-20),Math.max(31,floor-n.y-106+80*n.t),21);
  }
  c.globalAlpha=1;
  c.restore();
  hud();
 }
 function hud(){
  const shade=c.createLinearGradient(0,0,0,87);
  shade.addColorStop(0,'#030815d9');shade.addColorStop(1,'#03081500');
  c.fillStyle=shade;c.fillRect(0,0,w,88);
  line('#ae9155',1,'M0 64H211L219 58H236');
  line('#ae9155',1,w,60,w-199,60,w-205,54,w-225,54);

  art.portrait();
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
   const x=w-dx,y=400-dy,i=skills.indexOf(k),color=['#bc95ff','#b0f480','#e6ceff','#ff678e'][i]||gold;
   const ready=!(energy<cost[i]||cool[k]>clock);
   const occupied=y<floor+5&&enemies.some(e=>e.hp&&Math.abs(e.x-cam-x)<75);
   medallion(k,x,y,r,color,k==='attack'?held!==null:k===action?.k,ready,cool[k]-clock,occupied);
  }
  if(clock<5&&!paused){
   label('↑ + атака   •   подброс',w/2-13,350,13);
   label('↓ + атака в воздухе   •   удар вниз',w/2-13,371,13);
  }
  if(paused||ending){
   c.fillStyle='#050818df';c.fillRect(0,0,w,400);
   label(paused?'ПАУЗА':won?'ПЕРЕПРАВА СВОБОДНА':'ПОРАЖЕНИЕ',w/2,117,26,gold);
   if(paused)[
    'Движение — стрелки или A / D     •     Удерживайте атаку (J) для серии',
    '↑ + атака — подброс     •     ↓ + атака в воздухе — удар вниз',
    'K — тяжёлый удар     L — кувырок     Shift — рывок     Пробел — прыжок',
    '1 — надрез      2 — жало      3 — завеса      4 — смертельная связка',
    'Коснитесь экрана или нажмите Esc, чтобы продолжить'
   ].forEach((s,i)=>label(s,w/2,162+i*37,14));
  }
 }
 let last=performance.now();
 function loop(now){
  const dt=clamp((now-last)/1000,0,.08);last=now;
  if(paused){paint();requestAnimationFrame(loop);return}
  if(ending){
   ending+=dt;for(const e of enemies)if(!e.hp)e.dead+=dt;
   if(ending>1.55){window.removeEventListener('keydown',keyboard);window.removeEventListener('keyup',keyboard);
    canvas.remove();voice?.close();finish(won);return;}
  }else if(freeze>0)freeze-=dt;
  else for(let i=0;i<4&&freeze<=0&&!ending;i++)step(dt/4);
  paint();requestAnimationFrame(loop);
 }
 requestAnimationFrame(loop);
}
