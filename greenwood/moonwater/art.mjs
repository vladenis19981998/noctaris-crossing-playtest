// Path coordinates are in world pixels. Every rig faces right at rest.
export function brushes(c){
 const paths=new Map();
 function path(d){
  if(typeof d!=='string')return d;
  if(!paths.has(d))paths.set(d,new Path2D(d));
  return paths.get(d);
 }
 function fill(color,d){ c.fillStyle=color;c.fill(path(d)) }
 function line(color,width,...p){
  let d=p[0];
  if(typeof d==='number'){
   d=new Path2D();d.moveTo(p[0],p[1]);
   for(let i=2;i<p.length;i+=2)d.lineTo(p[i],p[i+1]);
  }
  c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.lineJoin='round';c.stroke(path(d));
 }
 function oval(color,x,y,rx,ry=rx,rot=0){
  c.beginPath();c.ellipse(x,y,rx,ry,rot,0,Math.PI*2);c.fillStyle=color;c.fill();
 }
 function glow(x,y,r,color,alpha=1,aspect=1){
  c.save();c.translate(x,y);c.scale(1,aspect);
  c.globalAlpha*=alpha;
  const g=c.createRadialGradient(0,0,0,0,0,r);
  g.addColorStop(0,color);g.addColorStop(1,color+'00');
  c.fillStyle=g;c.fillRect(-r,-r,r*2,r*2);c.restore();
 }
 function at(x,y,angle=0,sx=1,sy=sx){
  c.save();c.translate(x,y);c.rotate(angle);c.scale(sx,sy);
 }
 function end(){c.restore()}
 function mark(color,x,y,w=6,angle=0){
  at(x,y,angle);glow(0,0,w*1.95,color,.85,.66);
  oval(color,0,0,w,.29*w);oval('#fffde5',1,0,w*.68,.13*w);end();
 }
 return {c,fill,line,oval,glow,mark,at,end};
}

export function crossingStage(brush,bg,floor){
 const {c,at,end,line,fill,oval,glow}=brush;
 const iron='#0c1521',gold='#ffd585',moss='#182d34';
 const boundary=[36,881,1800,2510,3090,3730];
 // Render the irregular deck, joints, broken voussoirs and trailing ivy once.
 const deck=document.createElement('canvas');
 deck.width=3800;deck.height=176;
 const surface=deck.getContext('2d');
 const b=brushes(surface);
 let seed=105;
 const rand=()=>((seed=seed*16807%2147483647)/2147483647);
 surface.translate(10,38);
 for(let x=-60;x<3800;x+=304){
  b.at(x,0);
  b.fill('#0b1521','M0 0H305V158H279Q277 53 153 38Q28 52 24 158H0Z');
  b.line('#24313b',4,'M21 148Q25 51 153 34Q281 51 284 148');
  b.line('#121f2b',7,'M21 148Q25 60 153 40Q281 60 284 148');
  b.fill('#0e1821','M130 9H175L166 49L152 58L138 49Z');
  b.line('#30424d',1,'M139 19L153 45L165 19M148 19L152 29L156 19');
  for(let i=0;i<36;i++){
   const off=rand()*304,len=12+rand()**3*78;
   b.line('#0a1922',.6+rand(),off,14,off+2,len+9);
   for(let y=19;y<len;y+=6)b.oval('#12232b',off+rand()*5-1,y,2,5,rand()-.5);
  }
  b.end();
 }
 for(let x=-15;x<3800;){
  const w=30+rand()*50,top=rand()*3-1;
  b.at(x,top);
  surface.fillStyle='#080e18';surface.fillRect(0,-1,w+1,19);
  b.line('#36414b',1.8,1,1,w-5,1,w-2,4);
  b.line('#161f2b',2,1,4,4,14,w-4,14);
  for(let j=0;j<14;j++)b.oval('#1c2a34',rand()*w,rand()*13,rand()*3,.6);
  b.end();
  if(x<810||x>2170||rand()>.72){
   for(let i=0;i<28;i++){
    const u=x+rand()*w,h=rand()**3*16;
    surface.beginPath();surface.moveTo(u-2,2);
    surface.quadraticCurveTo(u,-h*.6,u+rand()*12-9,-h);
    surface.lineTo(u+1,2);surface.fillStyle=rand()>.5?moss:iron;surface.fill();
   }
  }
  x+=w;
 }
 function lantern(x,y,t,k){
  at(x,y);c.rotate(.06*Math.sin(t*2+k));
  line(iron,1.7,0,0,0,31);
  fill(iron,'M-12 38L-3 31L0 25L3 31L12 38L8 38L7 57L1 64L0 76L-2 64L-8 57L-9 38Z');
  glow(0,48,59,'#ffb541',.5+.09*Math.sin(t*6+k));
  fill('#ff9f3c','M-6 39H6L4 55H-4Z');
  glow(0,47,19,'#ffdf78');
  oval('#fff9b7',0,48,3,7);line(iron,1,-7,44,7,44);end();
 }
 function gate(x,t,i){
  at(x,floor,0,i%2?-1:1,1);
  fill(iron,'M-19 0L-17 -34L-11 -41L-8 -156L-15 -158L-6 -164L-5 -188L0 -211L6 -187L8 -165L18 -160L9 -153L11 -38L19 -27L23 0Z');
  fill('#21313a','M-7 -153L-2 -155L-3 -65L-7 -42Z');
  line(iron,5,-27,-145,72,-145,82,-141);
  line(iron,2,'M2 -87Q10 -132 65 -145 M7 -108L41 -145M-3 -180L55 -145');
  line('#475050',1,-10,-155,5,-155,8,-146,67,-146);
  line('#967852',1,'M-5 -126L1 -116L6 -126L1 -136Z M1 -113V-93');
  lantern(64,-144,t,i);
  at(20,-143,.08*Math.sin(2*t+i));
  fill('#652434','M0 0H26L24 45L27 57L17 51L14 71L8 55L0 62Z');
  line('#f4b770',1.2,'M3 0L4 40L14 49L22 38L23 0M6 17L13 34L20 17L13 24ZM13 11V22');
  end();end();
 }
 function cache(x,t){
  at(x,floor);
  glow(0,-22,65,'#ffbd50',.58);
  fill('#1a1721','M-24 0V-26L-18 -34H18L24 -26V0Z');
  line(gold,2,'M-21 -20H21M-16 -32V-3M16 -32V-3M-22 -3H22');
  fill('#ffe799','M0 -26L6 -20L0 -12L-6 -20Z');
  for(let i=0;i<8;i++)oval(gold,17*Math.cos(i*17+t),-30-(i*17+t*21)%53,1.2);
  end();
 }
 return function world(cam,w,t,found,rage){
  // Far shore tracks slowly while bridge supports and posts scroll at player speed.
  const width=Math.max(1280,w+172);
  c.drawImage(bg,cam-9-(width-w-18)*cam/Math.max(1,3776-w),-15,width,427);
  c.fillStyle='rgba(16,35,60,'+(.17+rage*.06)+')';c.fillRect(cam-8,-10,w+16,420);
  if(rage){c.fillStyle='rgba(142,23,51,'+rage*.23+')';c.fillRect(cam-8,-10,w+16,420)}
  for(let i=0;i<12;i++){
   const x=cam+((i*179+4200+t*11-cam*.37)%(w+430))-215;
   glow(x,171+(i*29)%109,226,'#c4fff2',.32,.15);
  }
  // The farther row of stone markers and the looping chains behind the arena.
  for(let i=0;i<15;i++){
   const x=cam*.21+i*229-115;
   if(x<cam-250||x>cam+w+25)continue;
   at(x,floor);
   c.globalAlpha=.54;
   line('#203240',2,'M0 -58Q115 19 229 -58M0 -54Q116 -4 229 -54');
   fill('#162c32','M-10 0L-8 -54L-13 -60L-7 -65L0 -83L8 -65L14 -60L8 -53L11 0Z');
   end();
  }
  for(const [i,x] of boundary.entries())if(x>cam-100&&x<cam+w+100)gate(x,t,i);
  for(let i=0;i<75;i++){
   const x=cam+(i*199+5000-cam*.63+t*(15+i%13))%(w+100)-50;
   const y=138+128*Math.sin(i*12.23+t*.49);
   if(i%5===0)oval('#ba692a',x,y,3.8,1.2,t*2+i);
   else oval('#ffea9f',x,y,(i%3+1)*.52);
  }
  c.drawImage(deck,-10,floor-38);
  const shade=c.createLinearGradient(0,floor,0,400);
  shade.addColorStop(0,'#06132300');shade.addColorStop(1,'#050a16ef');
  c.fillStyle=shade;c.fillRect(cam-10,floor,w+20,150);
  if(!found&&Math.abs(1660-cam-w/2)<w/2+68)cache(1660,t);
 }
}
