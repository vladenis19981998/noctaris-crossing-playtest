import {sheets} from './sheets.mjs';
export const bodies={
 wolf:{half:44,height:86,body:68},boar:{half:47,height:95,body:75},
 spider:{half:39,height:84,body:60},swordsman:{half:24,height:136,body:117},
 brute:{half:36,height:158,body:132},ranger:{half:23,height:132,body:118},
 boss:{half:34,height:173,body:145}
};
export const form=e=>e.boss?'boss':e.role;
const motions={
 wolf:{color:'#ff4744',run:[3,4,7,5,6],wind:[2,1,8,9,10],out:[10,11,2,1],cycle:77},
 boar:{color:'#ff9737',run:[3,4,5,6,7],wind:[1,2,8,9,10],out:[10,11,2,1],cycle:62},
 spider:{color:'#a9f63e',run:[3,4,5,6,7,2],wind:[2,8,9,10,11],out:[11,2,1],cycle:54},
 swordsman:{color:'#ff563b',run:[3,4,5,6,7],wind:[1,2,8,9,10],out:[10,11,2,1],cycle:77},
 brute:{color:'#ff9d38',run:[3,4,5,6,7],wind:[2,8,9,10,11],out:[11,11,2,1],cycle:78},
 ranger:{color:'#fce578',run:[3,4,5,6,7],wind:[2,8,9,10,10],out:[11,11,1],cycle:72},
 boss:{color:'#ffb32a',run:[3,4,5,6,7],wind:[2,8,9,10,11],out:[11,10,2,1],cycle:85}
};
// Horizontal registration is at the pelvis, shoulder girdle for the spider.
// Sizes are uniform within a cel, calibrated against head and shoulder width.
const registration={
 ranger:[.446,[150,150,158,168,173,164,159,175,157,133,141,143,136,135,156,169]],
 swordsman:[.454,[106,104,121,139,145,111,118,144,122,128,150,122,133,145,123,168]],
 boar:[.432,[108,111,118,129,135,125,124,134,116,112,147,138,121,133,145,155]],
 boss:[.567,[168,169,159,165,171,172,164,162,165,163,162,162,137,153,181,160],[1,1,1.05,1.03,1.06,1.06,1.05,1.04,.97,.99,.99,1,1,1,1,1]],
 brute:[.513,[85,89,132,142,163,135,125,140,111,135,121,118,123,137,156,159],[1,1,1.02,1.04,1.04,1.04,1.04,1.04,1.04,1,1.02,1.07,1,1,1,1]],
 wolf:[.406,[159,164,168,174,168,171,166,172,140,130,148,174,125,124,145,175]],
 spider:[.366,[130,134,139,126,150,117,120,146,127,116,146,142,122,105,143,156]]
};
const sat01=x=>Math.max(0,Math.min(1,x));
function timed(seq,t){return seq[Math.min(seq.length-1,Math.floor(sat01(t)*seq.length))]}

export function adversaries(brush,art){
 const {at,end,c,glow,line,fill,oval}=brush;
 function swipe(color,angle,extension,scale=1){
  at(0,-62,angle,scale);
  c.globalAlpha*=extension;
  fill(color+'79','M-18 -89 Q128 -100 74 66 Q95 -60 -18 -89Z');
  fill(color,'M12 -86 Q128 -64 74 66 Q108 -51 12 -86Z');
  line('#ffeabc',1.8,'M25 -84Q115 -54 83 39');
  end();
 }
 function rumble(x,u,color){
  at(x,0);
  glow(0,-6,111,color,(1-u)*.85,.35);
  for(let i=0;i<18;i++){
   const off=i%2?1:-1,r=off*(12+u*(37+54*Math.sin(i*15)**2));
   at(r,-(16+42*Math.sin(i*36)**2)*Math.sin(Math.PI*u),i+u*5,1-u*.89);
   fill(i%3?'#1a1725':color,'M-4 0L-1 -5L6 -3L3 3L-2 2Z');
   end();
  }
  end();
 }
 function special(role,color,wind,follow,e,phase,t){
  const u=wind>0?sat01((wind-.78)/.22):1;
  const force=wind>0?u:1-sat01(follow*2.7);
  if(wind>.05){
   const h=bodies[role].height*.48;
   for(let i=0;i<15;i++){
    const a=2.4*i-t*2,r=(104-66*wind)*(1+.3*Math.cos(i));
    oval(color,Math.cos(a)*r,Math.sin(a)*r-h,1.8,wind*5,a+1.57);
   }
  }
  if(role==='boss'&&(wind||e.armor>t)){
   at(0,-78,0,1.05);
   c.globalAlpha*=.8;
   for(let i=0;i<9;i++){
    at(0,0,i*Math.PI*2/9+t*.52);
    line(color,1.2,'M-31 -81L0 -92L31 -81M-9 -82L0 -96L9 -82L0 -72Z');
    if(phase===3)line(color,2,0,-94,0,-123);
    end();
   }
   end();
  }
  if(follow>0&&follow<.75&&(role==='brute'||role==='boar'||role==='boss'&&!e.shooting)){
   rumble(role==='brute'?92:69,follow/.75,color);
  }
  if(force<=0)return;
  if(role==='swordsman'||role==='brute'||role==='boss'){
   const sweep=(1-u)*-1.6+follow*.8;
   swipe(color,sweep,force,role==='swordsman'?1:1.26);
   if(role==='boss')swipe('#fff4ab',sweep-.43,force*.91,1.06);
  }else if(role==='wolf'){
   at(40,-51,.27);
   c.globalAlpha*=force;
   for(let i=0;i<3;i++){
    c.translate(-3,9);
    fill('#ff523d','M-28 11Q12 -14 70 -1Q10 -7 -28 15Z');
    line('#fff0cb',1,'M-14 6Q15 -8 53 -3');
   }
   end();
  }else if(role==='spider'){
   glow(41,-9,80,color,force*.86,.35);
   for(let i=0;i<16;i++){
    const arc=.1+follow*2;
    oval(color,19+i*7*arc,-(12+60*Math.sin(i*23)**2)*Math.sin(arc*3),2,3.8,arc);
   }
  }else if(role==='boar'){
   at(12,-39,-.74+1.2*(1-u));c.globalAlpha*=force;
   fill(color,'M-34 40Q56 60 79 -40Q74 66 -34 40Z');end();
  }else if(role==='ranger')glow(51,-83,42,color,force);
 }
 return function foe(e,clock,floor,phase){
  const role=form(e),m=motions[role];
  const color=e.boss?['','#ffbf48','#ff6e19','#ff2654'][phase]:m.color;
  const wind=e.wind>0?sat01(1-e.wind/e.total):0;
  const follow=e.recover>0?1-e.recover/e.recovery:1;
  const cycle=(e.distance||0)/m.cycle;
  let index=0,angle=0,x=0,y=0;
  const life=e.dead>0?sat01(1-(e.dead-.42)*2.3):1;
  c.save();
  c.globalAlpha*=life;
  art.shadow(e.x,floor,e.y,bodies[role].half*1.25);
  at(e.x,floor-e.y,0,e.face,1);
  if(!e.hp){
   index=timed([12,13,14,15,15],e.dead/.49);
   x=-Math.min(1,e.dead*3)*13;
   y=-17*Math.sin(Math.PI*sat01(e.dead*3));
  }else if(e.launched){
   index=e.vy>175?12:13;
   angle=-.23*sat01(e.y/67);
  }else if(e.fallen>0){
   index=timed([15,15,14,14,1],1-e.fallen/.51);
  }else if(e.hit>.02){
   index=12;x=-Math.sin(Math.PI*e.hit/.17)*6;
  }else if(wind>0){
   index=timed(m.wind,wind<.72?wind*.78:.56+(wind-.72)*1.57);
   x=-7*Math.sin(wind*Math.PI)+sat01((wind-.74)/.26)*13;
   glow(3,-bodies[role].height*.44,110,color,.44*wind);
  }else if(follow<1){
   index=timed(m.out,follow);x=13*(1-follow)**2;
  }else if(e.walk){
   index=timed(m.run,cycle%1);
   y=-4*Math.sin(cycle*Math.PI*2)**2;
  }else{
   index=e.active?1:0;
   angle=.016*Math.sin(clock*3.2+e.x*.04);
  }
  if(e.poison>0){
   glow(-4,-43,60,'#a4ff28',.48);
   for(let i=0;i<10;i++)oval('#c2ff50',Math.cos(i*13+clock)*28,-(i*53+clock*50)%97,1.5);
  }
  const [size,anchors,factors]=registration[role];
  const scale=size*(factors?.[index]||1);
  const height=sheets[role][index][3]*scale;
  art.draw(role,index,x,y,anchors[index],scale,angle);
  if(e.hp&&e.hit<=0&&!e.launched&&e.fallen<=0)special(role,color,wind,follow,e,phase,clock);
  if(e.dead){
   for(let i=0;i<29;i++){
    oval(i%3?'#141222':color,(i%7-3)*13-e.dead*i*.8,-(i*113%65)-e.dead*(83+i*3),1.6,3.7,e.dead*5);
   }
  }
  end();c.restore();
  return height-y;
 }
}
