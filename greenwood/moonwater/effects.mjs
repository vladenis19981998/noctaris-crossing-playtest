// Time-based trails survive hit stop and transitions between combo steps.
export function effects(brush,floor){
 const {at,end,c,fill,line,oval,glow,mark}=brush;
 const beats=[],shards=[],swaths=[],echoes=[];
 let stream=null;
 function hit(x,y,tint,hard,dir,angle,k){
  const size=hard?1.08:.79;
  beats.push({x,y,tint,dir,angle,k,size,time:0});
  for(let i=0;i<24*size;i++){
   const a=angle+(Math.random()-.5)*(i%2?6.28:1.55);
   const v=(75+Math.random()*396)*size;
   shards.push({x,y,vx:Math.cos(a)*dir*v,vy:-Math.sin(a)*v,
    life:.18+.38*Math.random(),time:0,color:[tint,'#ffb74e','#fffaaf','#ffffff','#a11438'][i%5],kind:i%7});
  }
 }
 function dust(x,dir,count){
  for(let i=0;i<count;i++){
   const k=i/(count+1);
   shards.push({x:x-5*dir,y:3,vx:-dir*(24+156*Math.random()),vy:44+104*k,
    life:.15+.21*k,time:0,color:i%4?'#746256':'#ffe99a',kind:i%2?0:1});
  }
 }
 function update(dt){
  for(const list of [swaths,beats,shards,echoes]){
   for(let i=list.length-1;i>=0;i--){
    const p=list[i];p.time+=dt;
    if(p.time>(p.life||.37)){list.splice(i,1);continue}
    if(list===shards){p.x+=dt*p.vx;p.y+=dt*p.vy;p.vy-=dt*660;p.vx*=Math.exp(-dt*3.4)}
   }
  }
 }
 function trace(a,b){
  if(b.t<.09||b.t>.89)return;
  if(stream?.owner!==a){
   stream={owner:a,points:[],time:0,life:.17,k:a.k,color:b.color};
   swaths.push(stream);
  }
  stream.time=0;
  stream.points.push({x:b.x,y:floor-b.y,hx:b.handX,hy:floor-b.handY,t:a.t});
  while(a.t-stream.points[0].t>(a.k==='death'?.21:.145))stream.points.shift();
 }
 function echo(h,b,t){
  if(echoes.length&&echoes[echoes.length-1].time<.031)return;
  echoes.push({h:{...h},b,t,life:.21,time:0});
 }
 function arc(points,color,k){
  const n=points.length;
  if(n<2)return;
  function ribbon(start,end,paint){
   const path=new Path2D();
   for(let s=0;s<2;s++)for(let j=0;j<n;j++){
    const i=s?n-j-1:j,p=points[i],u=i/(n-1);
    const f=start+(s?end-start:0)*Math.sin(u*2.7)*(.48+u);
    const x=p.x+(p.hx-p.x)*f,y=p.y+(p.hy-p.y)*f;
    if(j===0||j===n-1)path.lineTo(x,y);
    else{
     const q=points[s?i-1:i+1];
     path.quadraticCurveTo(x,y,(x+q.x+(q.hx-q.x)*f)/2,(y+q.y+(q.hy-q.y)*f)/2);
    }
   }
   fill(paint,path);
  }
  const last=points[n-1];
  glow(last.x,last.y,39,color,.66);
  ribbon(-.08,1.05,color+'4b');
  ribbon(.06,.68,color+'97');
  ribbon(-.04,.2,color);
  ribbon(0,.086,'#ffffff');
  ribbon(.53,.58,'#dcffff');
  ribbon(-.17,-.135,color);
  if(k==='death'||k==='heavy')ribbon(-.32,-.27,'#fff6b8');
 }
 function wards(x,y,clock,veil){
  at(x,floor-y-50,clock*2);
  glow(0,0,90,'#ac63ff',.32);
  for(let i=0;i<6;i++){
   c.rotate(Math.PI/3);
   line('#cd9dff',1.6,'M-23 -52L0 -66L23 -52M-15 -54Q0 -58 15 -54');
   fill('#ebdeff','M0 -71L3 -65L0 -60L-3 -65Z');
  }
  end();
 }
 function slash(x,y,r,angle,col){
  at(x,y,angle);
  const blade=new Path2D();
  blade.moveTo(-r,0);blade.lineTo(-2,-r*.054);blade.lineTo(r,0);blade.lineTo(1,r*.054);
  fill(col,blade);end();
 }
 function spells(h,b,a){
  if(!a)return;
  const u=b.t,k=a.k,color=b.color;
  at(h.x,floor-h.y,0,h.face,1);
  c.globalAlpha*=Math.sin(Math.PI*Math.min(1,u));
  if(k==='shadow'){
   for(let i=0;i<7;i++)slash(41-17*i,-46+9*Math.sin(i*12+u*5),86,.012,i%2?color:'#50378c');
   glow(45,-42,132,color,.7,.21);
  }
  if(k==='venom'){
   for(let i=0;i<3;i++){
    const x=27+74*u;
    slash(x,-40+Math.sin(9*u+i*2.1)*12,40,.16,color);
    mark('#92ff18',x+28,-38+Math.sin(9*u+i*2.1)*13,6);
   }
  }
  if(k==='death'){
   for(let i=0;i<3;i++){
    at(0,-54,u*7+i*2.094);line('#fc3b62',2,'M-71 -56Q1 -126 72 -55L51 -65');
    mark('#ff316c',-64,-61,7,-.85);end();
   }
   if(u>.16)slash(70,-48,102,.72,color);
   if(u>.46)slash(70,-48,108,-.72,color);
  }
  if(k==='lift'||k==='slam'){
   for(let i=0;i<6;i++)slash(14+13*i,-24,36+u*70,1.67+i*.046,color+'98');
  }
  if(k==='heavy'&&u<.52){
   glow(-10,-50,125,color,u*1.1);
   for(let i=0;i<9;i++){
    at(-20,-49,7*i+u*3);
    slash((1-u*1.7)*128,0,20,0,color);end();
   }
  }
  end();
 }
 function show(){
  for(const a of swaths){
   c.save();c.globalAlpha=1-a.time/a.life;arc(a.points,a.color,a.k);c.restore();
  }
  for(const p of beats){
   const {x,y,tint,dir,angle,k,size,time}=p,u=time/.37;
   at(x,floor-y,0,dir*size,size);
   c.globalAlpha=(1-u)**2;
   glow(0,0,89,tint,.86);
   glow(0,0,44,'#ffd772',.88);
   const r=19+u*46;
   c.beginPath();c.arc(0,0,r,-2.5-u*4,2.4-u*4);c.lineWidth=(1-u)*2;c.strokeStyle='#ffedb9';c.stroke();
   if(u<.55){
    for(let i=0;i<6;i++)slash(0,0,(i%2?46:32)*(1-u),angle+i*1.44,'#ffeeb1');
    slash(0,0,98,angle+.18,'#fffde6');
    slash(0,0,74,angle-1.42,'#fff');
    oval('#fff',0,0,13*(1-u));
   }
   if((k==='slam'||k==='heavy'||k==='third')&&u>.025){
    at(0,y/size);
    glow(0,0,144,tint,.96,.31);
    for(let i=-4;i<=4;i++){
     at(i*(8+u*25),0,i*.16,1,(1-u)*(.7+.4*Math.sin(i*15)));
     fill(tint,'M-10 1L0 -61L3 -27L9 -30L6 0Z');
     fill('#fffbd2','M-6 0L0 -39L4 0Z');end();
    }
    slash(0,0,105+u*75,0,'white');end();
   }
   end();
  }
  for(const p of shards){
   const u=p.time/p.life;
   c.globalAlpha=(1-u)**.75;
   if(p.y<0)continue;
   if(p.kind===0)oval('#170d2588',p.x,floor-p.y,2+12*u);
   else slash(p.x,floor-p.y,(p.kind===2?18:8)*(1-u)+2,Math.atan2(-p.vy,p.vx),p.color);
  }
  c.globalAlpha=1;
 }
 return {dust,hit,update,trace,echo,echoes,wards,spells,show};
}
