// Time, wrist angle, shoulder advance, crouch, off-hand sweep and extension.
// A snapshot drives both hit detection and the rendered hand, edge and trail.
export const moves={
 light:{duration:.35,power:1,push:5,color:'#30eaff',
  keys:[[0,-.8,4,0,0,.4],[.22,-1.92,-3,7,-.5,.74],[.42,-.8,12,4,.34,.98],[.57,.14,18,8,.6,1],[.77,1.14,15,14,1,.85],[1,1.25,8,7,.5,.5]]},
 second:{duration:.33,power:1.15,push:6,color:'#51ffe7',
  keys:[[0,1.18,7,9,1,.45],[.22,.96,8,12,.54,.67],[.51,.1,17,5,-.35,1],[.78,-1.1,13,-4,-1,1],[1,-1.6,6,-3,-1,.5]]},
 third:{duration:.48,power:1.6,push:25,color:'#3dc1ff',
  keys:[[0,-1.6,6,-3,-1,.65],[.23,-2.61,-6,9,1.6,.65],[.43,-1,16,5,2,.94],[.56,.04,24,14,.62,1],[.76,1.2,17,16,-.6,.9],[1,1.4,6,6,-.46,.53]]},
 heavy:{duration:.74,power:3,push:98,color:'#ff9c2a',
  keys:[[0,-.3,4,0,0,.6],[.26,-2.54,-8,15,-2,.78],[.42,-2.42,-10,13,-2,.86],[.53,-1.44,6,-4,-1.1,1],[.66,.08,25,11,1,1],[.8,1.22,23,22,1.8,.94],[1,1.45,10,7,1,.48]]},
 lift:{duration:.47,power:1.25,push:2,color:'#5afff2',
  keys:[[0,1.38,4,10,0,.52],[.19,1.41,12,21,.27,.68],[.37,.54,19,17,.4,.91],[.54,-.27,18,0,-.7,1],[.77,-1.64,4,-8,-1.7,.98],[1,-2.2,-4,-6,-2,.62]]},
 air:{duration:.33,power:1.3,push:5,color:'#7d9aff',
  keys:[[0,-2.3,-4,-6,-1,.6],[.23,-1.76,3,0,-.5,.88],[.48,0,15,0,.56,1],[.78,1.57,21,5,1.45,.99],[1,1.6,14,6,1,.45]]},
 reverse:{duration:.33,power:1.4,push:5,color:'#35f5ff',
  keys:[[0,1.4,12,3,1,.6],[.2,1.13,13,7,.5,.86],[.45,0,17,0,-.26,1],[.73,-1.5,3,-4,-1,1],[1,-2,-2,-4,-2,.54]]},
 slam:{duration:.53,power:2.7,push:57,color:'#ffaf43',
  keys:[[0,-1.9,-4,0,-2,.66],[.12,-.94,15,6,-.6,.99],[.3,.44,22,10,.4,1],[.52,1,24,23,1,.84],[.75,1.32,19,18,.5,.67],[1,1.6,6,1,.3,.44]]},
 shadow:{duration:.45,power:2.4,push:15,color:'#ad70ff',
  keys:[[0,-2.6,-7,14,.6,.35],[.24,-1.8,2,22,-.46,.47],[.42,-.44,19,15,-1,.85],[.55,.09,27,19,-1.5,1],[.75,.41,28,21,-1.6,1],[1,.54,11,12,-.5,.6]]},
 venom:{duration:.4,power:1.5,push:4,color:'#aaff27',
  keys:[[0,.96,0,0,.4,.23],[.25,.78,-8,10,.7,.33],[.4,.31,5,10,.56,.52],[.56,.18,25,14,-.2,1],[.78,.08,20,11,-.5,.91],[1,-.34,6,4,-.23,.29]]},
 death:{duration:1,power:1.8,push:5,color:'#ff3c72',
  keys:[[0,-2.5,-4,8,-.4,.5],[.12,-1.1,9,5,.3,.87],[.2,.03,16,8,1,1],[.32,1.18,14,16,1.4,.77],[.4,1.3,6,14,.56,.7],[.49,0,18,4,-.5,1],[.63,-1.7,-2,-6,-1.36,.98],[.7,-2.14,-4,6,-1.5,.93],[.8,.06,22,16,-.1,1],[.94,1.46,19,22,1.2,.94],[1,1.53,7,6,.45,.6]]}
};
const sat=n=>Math.max(0,Math.min(1,n));
function sample(keys,t){
 let i=1;
 while(i<keys.length-1&&t>keys[i][0])i++;
 const a=keys[i-1],b=keys[i],u=sat((t-a[0])/(b[0]-a[0]));
 return a.map((v,j)=>v+(b[j]-v)*u);
}
export function pose(h,a,clock){
 const k=a?.k,move=moves[k],t=a?a.t/move.duration:0;
 const run=Math.min(1,Math.abs(h.speed||0)/135),wave=clock*4;
 const ready=[0,.68,5+run*13,1.6*Math.sin(wave)+run*8,-.27+run*.7,.18];
 let frame=a?sample(move.keys,t):ready;
 if(a?.from&&t<.18)frame=frame.map((v,i)=>v+(a.from[i]-v)*(1-t/.18));
 if(a&&t>.84)frame=frame.map((v,i)=>v+(ready[i]-v)*sat((t-.84)/.16));
 let [,angle,lean,sit,off,u]=frame;
 if(h.hit>0){lean=-12;sit=8;angle=1.38}
 const shoulderY=h.y+67-sit;
 const root=h.x+h.face*lean,base=shoulderY-7;
 const dx=Math.cos(angle)*h.face,dy=-Math.sin(angle);
 const reach=12+27*u,handX=root+dx*reach,handY=base+dy*reach;
 const length=36+({shadow:39,death:12,heavy:12,venom:9}[k]||0)*u;
 return {root,base,handX,handY,x:handX+dx*length,y:handY+dy*length,angle,lean,sit,off,run,
         color:move?.color||'#42f7ea',t,frame};
}
// Segment against a local hurt rectangle. Glow, smoke and impact art never deal damage.
export function contact(b,e,box){
 let lo=0,hi=1;
 for(const [a,d,min,max] of [[b.handX,b.x-b.handX,e.x-box.half,e.x+box.half],
                              [b.handY,b.y-b.handY,e.y,e.y+box.body]]){
  if(Math.abs(d)<1e-6){if(a<min||a>max)return null;continue}
  const i=(min-a)/d,j=(max-a)/d;
  lo=Math.max(lo,Math.min(i,j));hi=Math.min(hi,Math.max(i,j));
  if(lo>hi)return null;
 }
 return {x:b.handX+(b.x-b.handX)*hi,y:b.handY+(b.y-b.handY)*hi};
}
export function dancer(brush){
 const {at,end,c,fill,line,oval,mark,glow}=brush;
 const ink='#060913',armor='#24223b',steel='#5e6483',silk='#144455';
 function scarf(x,y,length,t,phase,width,color){
  const d=new Path2D();d.moveTo(x,y);
  for(const s of [-1,1])for(let i=0;i<17;i++){
   const u=s<0?i/16:1-i/16;
   d.lineTo(x-u*length,y+Math.sin(7*u-t*9+phase)*7*u+15*u+s*width*(1-u*.68));
  }
  fill(color,d);
 }
 function edge(x,y,angle,length,color){
  at(x,y,angle);
  line('#ae937a',3,-7,0,5,0);
  fill('#383146','M-6 -12L4 0L-5 10L0 0Z');
  line('#ffdd9e',1.8,-5,-9,2,0,-4,7);
  c.scale(length/36,1);
  glow(18,-1,28,color,.59,.36);
  fill(color,'M2 -3L19 -3Q32 -3 38 -10Q30 4 2 4L8 0Z');
  fill('#f1ffff','M2 3Q27 4 37 -9Q29 0 3 0Z');
  end();
 }
 return function rogue(h,b,clock,floor,ghost=false){
  const {sit,lean,angle,off,color,run}=b;
  at(h.x,floor-h.y,0,h.face,1);
  if(h.roll>0||h.fall>0){c.translate(0,-25);c.rotate(h.roll>0?-6.28*h.roll/.42:-1.35);c.translate(0,44)}
  const hip=lean*.36-3,waist=-44+sit*.7,air=h.y>1;
  for(const s of [-1,1]){
   const toe=s*(air?21:17+run*18*Math.sin(h.pace)+sit*.42);
   const y=air?(s>0?-23:-8):-Math.max(0,s*run*19*Math.cos(h.pace));
   const knee=toe*.76+8+sit*.4+(air?12:0);
   line(ink,12,hip,waist,knee,y-20);
   line(ink,9,knee,y-20,toe,y-5);
   at(toe,y);
   fill(ink,'M-5 -12L5 -12L6 -6L16 -2L14 0L-6 0Z');
   line(steel,1,-4,-10,5,-8);end();
   line(armor,3,knee-5,y-22,knee+5,y-19,knee+4,y-15);
  }
  const sy=-67+sit;
  const rx=lean-30*Math.cos(off),ry=sy+13-22*Math.sin(off);
  line(ink,8,lean,sy,lean-19,sy+6,rx,ry);
  edge(rx,ry,Math.PI+off*.9-.32,31,color);
  at(hip,waist,Math.atan2(lean-hip,waist-sy));
  fill(ink,'M-10 -25L3 -33L10 -27L15 -17L7 -10L8 4L20 21L2 12L-7 11L-26 24L-16 12L-40 20L-9 0L-6 -11Z');
  fill(armor,'M-7 -16L-12 -26L-4 -31L7 -23L6 -12L-3 -19Z');
  line(steel,1,'M-11 -25L-5 -29L6 -24M-10 -21L-4 -25');
  line('#9e614b',3,-9,-3,9,-7);
  line('#ffdc94',1,-2,-7,3,-3,7,-8,2,-10,-2,-7);
  end();
  scarf(lean,sy-7,57+run*20,clock,0,5,silk);
  scarf(lean,sy-7,76+run*17,clock,1.26,2.4,'#16818c');
  at(lean,sy,-.04+lean*.009);
  fill(ink,'M-16 -6L-23 -4Q-13 -13 -14 -24L-5 -22Q10 -38 23 -18L17 -18L15 -6L8 0L-6 0Z');
  fill(armor,'M-16 -10Q2 -37 18 -22Q4 -26 -4 -16L9 -21Z');
  line('#637688',1.3,'M-5 -15Q5 -24 20 -19');
  fill(silk,'M-13 -10L15 -9L10 1L-10 -2Z');
  line('#2fa2a0',1,-9,-8,13,-6);
  mark(color,12,-14,4,-.19);end();
  const x=(b.handX-h.x)*h.face,y=h.y-b.handY;
  line(ink,9,lean-2,sy,(x+lean)*.5-4,(y+sy)*.5+9,x,y);
  line(steel,1,x-5*Math.cos(angle),y-5*Math.sin(angle),x-8*Math.cos(angle)-1,y-8*Math.sin(angle)+4);
  edge(x,y,angle,Math.hypot(b.x-b.handX,b.y-b.handY),color);
  if(ghost)glow(0,-45,60,color,.23);
  end();
 }
}
