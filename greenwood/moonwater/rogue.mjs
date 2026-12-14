// The first 16 drawings cover movement and reactions, the last 16 are cuts.
// Pivots are measured horizontally from the left edge of the individual cel.
const hips=[130,130,131,129,119,122,165,123,128,126,126,140,164,119,115,153,
 109,123,136,115,119,119,124,111,126,148,132,129,132,161,136,127];
const size=[.421,.424,.428,.431,.41,.408,.419,.406,.42,.424,.435,.41,.415,.426,.42,.406,
 .424,.43,.424,.427,.43,.434,.435,.422,.429,.435,.427,.422,.423,.419,.42,.427];
// Each entry: normalized time, drawing, tip (x,height), grip (x,height).
// The in-between blade path is continuous even at a slow rendering rate.
const guard=[0,2,52,53,31,62];
const high=[16,43,123,21,121],over=[17,63,110,39,120],forward=[18,90,74,63,75],
 low=[19,76,6,56,22],back=[20,-42,31,-22,38],scoop=[21,75,27,51,36],
 rising=[22,77,80,54,78],peak=[23,40,130,54,118],dive=[27,82,6,63,23],
 turn=[29,74,82,51,92],thrust=[30,92,61,65,66],land=[31,29,3,28,21];
const key=(t,cel)=>[t,...cel];
function move(duration,power,push,color,keys){return {duration,power,push,color,keys}}
export const moves={
 light:move(.36,1,5,'#30eaff',[guard,[.13,28,20,98,6,88],key(.27,over),key(.47,forward),[.58,18,96,47,63,58],key(.73,low),[.96,3,57,45,38,47]]),
 second:move(.35,1.15,6,'#51ffe7',[key(0,low),[.16,20,18,6,-5,19],key(.35,scoop),[.5,21,95,46,57,46],key(.66,rising),key(.82,peak),[1,2,52,53,31,62]]),
 third:move(.48,1.6,25,'#54afff',[key(0,peak),[.18,28,16,101,5,85],key(.32,turn),[.48,30,102,55,62,68],key(.64,scoop),key(.82,low),[1,3,56,42,38,45]]),
 heavy:move(.78,3,98,'#ffb033',[[0,3,49,42,35,48],[.14,28,17,104,4,91],key(.28,high),key(.44,high),key(.53,over),[.63,18,106,65,63,76],[.71,19,100,21,56,33],key(.78,low),key(.89,land),[1,3,56,42,38,45]]),
 lift:move(.49,1.25,2,'#60ffe8',[[0,3,58,40,37,48],key(.16,back),[.24,20,18,8,-4,20],key(.36,scoop),[.5,22,93,62,57,65],key(.62,rising),key(.78,peak),[1,9,13,116,22,105]]),
 air:move(.36,1.3,5,'#7d9aff',[key(0,peak),[.2,25,66,61,46,63],[.38,26,93,48,55,61],[.57,24,76,31,47,48],[.74,24,54,34,41,49],[1,10,26,58,18,48]]),
 reverse:move(.35,1.4,5,'#35f5ff',[[0,10,30,37,18,40],[.21,24,54,34,41,49],[.43,25,91,58,46,62],[.65,26,78,66,51,68],key(.81,peak),[1,9,21,93,23,80]]),
 slam:move(.56,2.7,57,'#ffae46',[[0,10,18,90,20,69],[.13,24,63,54,42,60],[.24,27,91,26,62,39],key(.43,dive),key(.6,land),key(.78,land),[1,3,56,42,38,45]]),
 shadow:move(.46,2.4,15,'#af72ff',[[0,2,52,53,31,62],[.19,15,12,22,9,32],[.36,21,67,26,47,33],[.54,30,119,52,62,62],[.72,30,107,65,64,68],key(.86,turn),[1,2,52,53,31,62]]),
 venom:move(.43,1.5,4,'#aaff27',[guard,[.19,28,16,101,6,89],[.34,3,44,47,28,48],[.51,30,105,42,64,61],key(.72,thrust),[.94,3,53,38,38,45]]),
 death:move(1.09,1.8,5,'#ff3c72',[[0,28,21,107,7,90],key(.11,over),key(.18,forward),key(.26,low),[.36,20,9,9,0,14],key(.44,scoop),key(.53,rising),key(.61,peak),key(.7,turn),[.79,30,101,53,64,61],key(.88,dive),key(1,land)])
};
const sat=n=>Math.max(0,Math.min(1,n));
function stroke(keys,t){
 let i=1;
 while(i<keys.length-1&&t>keys[i][0])i++;
 const a=keys[i-1],b=keys[i],u=sat((t-a[0])/(b[0]-a[0]));
 const result=[t,u<.5?a[1]:b[1]];
 for(let j=2;j<6;j++){
  const p=keys[Math.max(0,i-2)][j],q=keys[Math.min(i+1,keys.length-1)][j];
  const s=a[j],v=b[j];
  result[j]=s+.5*u*(v-p+u*(2*p-5*s+4*v-q+u*(3*s-3*v+q-p)));
 }
 return result;
}
export function pose(h,a,clock){
 const k=a?.k,move=moves[k],t=a?a.t/move.duration:0;
 const frame=a?stroke(move.keys,t):guard.slice();
 if(a?.from&&t<.12){
  for(let i=2;i<6;i++)frame[i]+=(a.from[i]-frame[i])*(1-t/.12);
  if(t<.06)frame[1]=a.from[1];
 }
 const [_,cel,x,y,hx,hy]=frame;
 return {cel,t,frame,k,angle:Math.atan2(hy-y,x-hx),color:move?.color||'#61fff3',
  handX:h.x+h.face*hx,handY:h.y+hy,x:h.x+h.face*x,y:h.y+y};
}
export function dancer(brush,art){
 const {at,end,c,glow,line}=brush;
 return function rogue(h,b,clock,floor,ghost=false){
  let id=b.cel,angle=0,dx=0,dy=0;
  if(!ghost)art.shadow(h.x,floor,h.y,38);
  if(!b.k){
   if(h.fall>0){id=h.y>0?12:h.fall>.27?11:13;angle=h.y>0?-.3:0}
   else if(h.roll>0){
    const u=1-h.roll/.42;
    id=u<.16?8:u<.8?14:11;
    if(id===14){angle=(u-.51)*5.9;dy=-6*Math.sin(Math.PI*u)}
   }else if(h.hit>0){id=h.hit>.09?12:13;dx=-h.hit*28}
   else if(h.y>0){
    id=h.vy>165?9:h.vy< -260?11:10;
    angle=Math.max(-.22,Math.min(.22,-h.vy*.00067));
   }else if(h.land>0)id=h.land>.065?11:8;
   else if(Math.abs(h.speed)>490)id=15;
   else if(Math.abs(h.speed)>10){
    const phase=Math.abs(h.pace)*.49;
    id=[4,5,7,6][Math.floor(phase*4)%4];
    dy=-Math.max(0,-Math.cos(phase*Math.PI*2))*5;
   }else{
    id=h.guardTime>0?2:Math.sin(clock*2.35)>.27?1:0;
    angle=.013*Math.sin(clock*2.35);
   }
  }else if(b.k==='death'||b.k==='third'){
   dx=Math.sin(b.t*Math.PI)*6;
  }
  at(h.x+dx*h.face,floor-h.y+dy,0,h.face,1);
  if(id===14){c.translate(0,-48);c.rotate(angle);c.translate(0,48);angle=0}
  if(!ghost)glow(0,-66,78,'#86fff3',.095);
  art.draw(id<16?'rogue':'cuts',id%16,0,0,hips[id],size[id],angle);
  if(b.k&&!ghost&&b.t>.09&&b.t<.86){
   const [,,,y,hx,hy]=b.frame,tx=b.frame[2];
   glow(tx,-y,19,b.color,.54);
   if(Math.hypot(tx-hx,y-hy)>32){
    line(b.color+'a6',3,hx,-hy,tx,-y);line('#ebffff',.9,hx,-hy,tx,-y);
   }
  }
  end();
 }
}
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
