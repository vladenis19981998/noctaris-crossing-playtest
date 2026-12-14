/* Painted on the actual contact event. Native offsets are measured in the authored, left-facing hit cels relative to their pivot. */
(function(root){
 'use strict';
 const profiles={
  crab:      {life:155,colors:['#1b2c2d','#62a8a2','#f6f1c2'],normal:[-329,-84,'pincer'],heavy:[-267,-50,'clamp']},
  hound:     {life:145,colors:['#302015','#c28752','#fff1c1'],normal:[-194,-88,'bite'],heavy:[-194,-151,'pounce']},
  drowned:   {life:155,colors:['#172926','#578d80','#cee2bb'],normal:[-155,-151,'hand'],heavy:[-138,-68,'twoHands']},
  effigy:    {life:174,colors:['#232615','#9da85b','#e6e3a8'],normal:[-172,-96,'reedTips'],heavy:[-146,-65,'reedDown']},
  healer:    {life:154,colors:['#243229','#70a580','#d6eed0'],normal:[-145,-207,'palm'],heavy:[-145,-207,'palm']},
  golem:     {life:193,colors:['#30251e','#9d7960','#edc591'],normal:[-151,-170,'fist'],heavy:[-130,-15,'mudDrop']},
  glukhomor: {life:215,colors:['#172824','#658f84','#e2dfb6'],normal:[-190,-103,'palmSweep'],heavy:[-194,-13,'tideSlam']},
  sluice:    {life:175,colors:['#1b2938','#55a4be','#e0f3db'],normal:[-247,-90,'pincer'],heavy:[-259,-50,'clamp']},
  millstone: {life:205,colors:['#2e2924','#9d957d','#e9dcb6'],normal:[-190,-111,'stoneHand'],heavy:[-183,-10,'stoneDrop']},
  witch:     {life:155,colors:['#2d1f39','#a177b6','#f5dfff'],normal:[-267,-160,'staff'],heavy:[-300,-160,'staff']}
 };
 const actors={
  swampArmoredCrab:'crab',swampMillCrab:'crab',swampRootHound:'hound',swampMillHound:'hound',
  swampDrownedV3:'drowned',swampMillDrowned:'drowned',swampReedEffigy:'effigy',swampMillEffigy:'effigy',
  swampOccultHealer:'healer',swampMillHealer:'healer',swampMudGolem:'golem',swampMillGolem:'golem',
  swampGlukhomor:'glukhomor',swampSluiceKeeper:'sluice',swampMillstoneWarden:'millstone',swampBogWitch:'witch'
 };
 // Felt motion (fox-like jaws, fingertips, hard fists and planted impact), rather than a weapon crescent.
 // Relative x is forward, y is screen-relative. Each pair is material silhouette then bright inner chips.
 const shapes={
  bite:[
   [[[0,-7],[9,-7],[15,-4],[7,-3],[3,0],[-2,0]],[[1,4],[8,2],[13,-1],[16,1],[9,6],[1,8]]],
   [[[4,-6],[10,-5],[6,-4],[2,-3]],[[4,4],[10,1],[12,2],[8,5],[4,6]]]],
  pounce:[
   [[[-12,-7],[2,-7],[17,-3],[25,0],[12,1],[0,-2],[-7,-1]],[[-7,6],[8,5],[18,1],[22,3],[13,7],[3,9],[-6,10]]],
   [[[3,-5],[13,-5],[20,-2],[12,0],[5,-2]],[[1,7],[9,5],[18,2],[18,4],[10,7]]]],
  hand:[
   [[[-9,1],[-3,-7],[7,-9],[13,-12],[10,-6],[2,-2],[-2,4]],[[-3,5],[6,0],[15,-1],[9,3],[1,7]],[[0,9],[6,6],[11,7],[4,10]]],
   [[[0,-5],[8,-8],[11,-8],[6,-5],[1,-3]],[[5,1],[12,0],[8,3],[3,4]]]],
  twoHands:[
   [[[-15,-16],[-6,-15],[3,-12],[12,-2],[15,5],[9,6],[6,0],[-1,-6],[-9,-10]],[[-7,-9],[2,-7],[10,0],[12,9],[7,10],[3,5],[-5,0]]],
   [[[1,-10],[9,-6],[13,0],[9,2],[5,-4]],[[6,0],[10,4],[11,8],[7,7]]]],
  reedTips:[
   [[[-19,-2],[-9,-5],[3,-7],[17,-14],[21,-16],[18,-9],[9,-5],[-2,-1]],[[-9,2],[5,0],[15,-4],[19,-4],[16,0],[7,3]]],
   [[[2,-6],[13,-11],[18,-12],[12,-7],[6,-5]],[[4,0],[12,-3],[14,-3],[10,0]]]],
  reedDown:[
   [[[-12,-19],[-6,-16],[0,-11],[10,-4],[16,7],[12,7],[5,1],[-1,-5],[-7,-7]],[[-7,-7],[2,-4],[10,4],[9,10],[4,6],[-1,0]]],
   [[[0,-9],[7,-5],[12,0],[10,2],[4,-2]],[[3,-1],[9,6],[7,7],[4,3]]]],
  pincer:[
   [[[-7,-8],[2,-10],[10,-8],[17,-2],[10,-3],[5,-5],[-2,-4]],[[-7,7],[3,8],[13,5],[18,0],[12,1],[6,4],[-1,4]],[[18,-2],[21,-2],[21,2],[18,2]]],
   [[[5,-7],[11,-6],[15,-3],[10,-4],[7,-5]],[[6,5],[12,3],[16,1],[14,4],[9,6]]]],
  clamp:[
   [[[-9,-11],[3,-13],[14,-10],[21,-4],[14,-5],[8,-8],[1,-7]],[[-8,10],[3,12],[14,8],[22,2],[15,3],[7,7],[1,6]],[[21,-3],[24,-3],[24,3],[20,3]]],
   [[[6,-9],[15,-8],[19,-4],[13,-5]],[[8,7],[15,5],[19,3],[16,6],[11,8]]]],
  fist:[
   [[[-18,-9],[-5,-12],[9,-9],[17,-4],[20,1],[12,5],[0,6],[-14,4],[-4,3],[6,1],[9,-2],[5,-4],[-8,-5]]],
   [[[0,-7],[11,-6],[16,-3],[12,0],[8,2],[5,-1]],[[15,3],[20,2],[18,5],[15,6]]]],
  palmSweep:[
   [[[-15,-8],[-1,-9],[11,-7],[23,-2],[24,2],[15,3],[8,2],[-9,0]],[[-6,6],[4,4],[15,5],[19,8],[9,8],[3,7]]],
   [[[2,-6],[13,-4],[20,-1],[16,1],[8,-2]],[[6,6],[15,5],[17,7],[10,7]]]],
  stoneHand:[
   [[[-15,-6],[-3,-9],[7,-8],[16,-4],[20,0],[17,4],[7,5],[-7,3],[2,1],[10,0],[8,-2],[-5,-3]],[[15,7],[19,5],[22,6],[20,9]]],
   [[[1,-5],[11,-6],[16,-3],[13,0],[9,2],[8,-1]]]],
  mudDrop:[
   [[[-32,1],[-22,-3],[-16,-3],[-11,-8],[-3,-9],[2,-15],[9,-9],[14,-6],[22,-7],[29,-2],[39,1],[25,2],[17,0],[8,4],[-1,3],[-12,0],[-23,3]],[[-17,-10],[-12,-12],[-7,-10],[-8,-6],[-15,-6]]],
   [[[-12,-5],[-4,-6],[2,-11],[5,-9],[2,-4],[-5,-2]],[[8,-3],[15,-5],[23,-4],[22,-2],[14,0]]]],
  tideSlam:[
   [[[-29,3],[-20,0],[-14,-9],[-7,-12],[0,-13],[8,-10],[13,-6],[25,-7],[33,-5],[42,0],[41,2],[27,1],[15,5],[3,1],[-9,6],[-19,4]],[[-21,-9],[-16,-14],[-11,-13],[-12,-9]]],
   [[[-16,-4],[-9,-8],[-1,-10],[7,-7],[1,-6],[-8,-5]],[[9,-3],[19,-4],[29,-3],[36,0],[23,1],[17,-1],[12,1]]]],
  stoneDrop:[
   [[[-37,0],[-24,-4],[-14,-2],[-7,-8],[-2,-8],[3,-14],[7,-8],[17,-3],[23,-7],[36,-2],[41,1],[26,1],[16,4],[5,2],[-7,4],[-15,0],[-24,2]],[[3,-19],[9,-18],[11,-13],[7,-11],[3,-14]],[[-15,-13],[-10,-16],[-6,-13],[-11,-9]]],
   [[[-9,-4],[-1,-6],[2,-9],[5,-7],[9,-3],[3,-3],[-2,-1]],[[11,-1],[22,-4],[29,-4],[26,-2],[19,0]]]],
  palm:[
   [[[-9,0],[-5,-5],[0,-6],[5,-3],[8,-1],[4,3],[0,5],[-5,4]],[[-2,-10],[1,-11],[3,-9],[1,-7]],[[10,1],[13,1],[13,3],[10,3]]],
   [[[-3,-2],[1,-4],[4,-1],[3,2],[-1,3],[-3,1]]]],
  staff:[
   [[[-5,-5],[0,-10],[5,-7],[6,-3],[10,1],[6,3],[3,7],[-2,5],[-5,2]],[[-8,-7],[-5,-9],[-4,-5],[-7,-4]]],
   [[[-2,-4],[1,-6],[3,-3],[3,1],[1,3],[-1,1]]]],
  arrival:[
   [[[-8,-2],[-6,-7],[-2,-8],[0,-6],[-5,-3],[-6,0]],[[-7,4],[-3,4],[0,7],[-3,9],[-6,7]],[[2,-7],[6,-5],[8,-1],[5,0],[3,-4]],[[5,3],[9,2],[8,6],[4,8]]],
   [[[-4,-5],[0,-8],[2,-7],[-1,-5]],[[5,-3],[8,-1],[6,2],[5,0]],[[1,5],[4,4],[5,6],[2,8]]]]
 };
 function scan(points){
  const spans=[],ys=points.map(p=>p[1]);for(let y=Math.min(...ys);y<Math.max(...ys);y++){
   const sy=y+.5,hits=[];
   for(let i=0,j=points.length-1;i<points.length;j=i++){
    const [xa,ya]=points[j],[xb,yb]=points[i];
    if((ya>sy)!==(yb>sy))hits.push(xa+(xb-xa)*(sy-ya)/(yb-ya));
   }
   hits.sort((a,b)=>a-b);
   for(let i=0;i+1<hits.length;i+=2){const l=Math.ceil(hits[i]-.5),r=Math.ceil(hits[i+1]-.5);if(r>l)spans.push([l,r,y]);}
  }
  return spans;
 }
 const sprites=Object.fromEntries(Object.entries(shapes).map(([key,layers])=>[key,layers.map(polys=>polys.flatMap(scan))]));
 // Each style breaks at its own points, not into a recycled slash. [x,y,dx,dy,w,h].
 // Ground chips spread sideways and settle; quick body strikes leave only a few flecks.
 const scatter={
  bite:[[6,-3,6,-3,2,2],[9,1,9,0,2,1],[5,4,5,3,2,1]],
  pounce:[[7,-4,9,-4,3,1],[13,0,13,-1,2,2],[3,6,6,3,2,1],[18,4,11,3,3,1]],
  hand:[[3,-7,7,-5,2,2],[8,0,9,-3,3,1],[2,5,8,1,2,1]],
  twoHands:[[3,-8,7,-2,3,2],[8,-1,12,4,3,2],[3,6,8,6,2,2],[12,7,10,6,3,1]],
  reedTips:[[4,-5,10,-4,3,1],[8,-8,14,-4,2,2],[10,1,10,1,3,1]],
  reedDown:[[1,-9,4,-2,2,2],[6,-4,12,5,3,1],[10,6,11,7,2,2]],
  pincer:[[5,-4,7,-5,2,2],[13,-1,10,0,2,2],[5,4,9,4,2,2]],
  clamp:[[6,-7,10,-5,3,2],[15,-2,10,-2,2,2],[13,3,12,1,2,2],[6,6,7,5,3,2]],
  fist:[[3,-4,8,-4,3,2],[13,-2,13,-2,3,1],[9,4,8,3,2,2],[17,3,9,3,2,1]],
  palmSweep:[[4,-5,11,-4,3,2],[10,-2,14,-2,2,2],[15,5,16,2,3,2],[3,6,9,4,2,2]],
  stoneHand:[[2,-5,9,-4,3,2],[12,-2,13,-2,2,2],[9,5,12,3,3,2],[15,3,11,1,3,1]],
  mudDrop:[[-19,-1,-16,-2,4,2],[-9,-5,-11,-7,3,2],[-3,1,-7,-1,5,2],[7,-7,13,-8,3,2],[13,-4,15,-5,4,2],[22,2,18,-2,5,2],[28,-4,20,-7,3,2]],
  tideSlam:[[-18,1,-23,-1,5,2],[-7,-6,-12,-12,3,2],[-1,-2,-4,-7,4,2],[10,1,11,1,6,2],[14,-5,14,-10,3,3],[24,-3,19,-7,4,2],[30,1,21,0,6,2]],
  stoneDrop:[[-23,0,-18,-2,5,2],[-12,-5,-14,-8,3,3],[-1,-2,-5,-3,4,2],[7,-10,8,-12,3,3],[13,-2,12,-2,4,3],[22,0,17,-1,6,2],[30,-5,19,-4,3,3]],
  palm:[[2,-4,5,-4,2,2],[6,3,7,3,2,2],[0,-9,2,-5,1,2]],
  staff:[[0,-5,4,-5,2,2],[4,-1,7,-2,2,2],[3,3,5,4,2,2]],
  arrival:[[-2,-3,-5,-5,2,2],[4,-2,6,-3,1,2],[-4,3,-4,3,2,2],[3,5,4,5,2,2]]
 };
 const groundStyle=new Set(['mudDrop','tideSlam','stoneDrop']);
 function profile(kind,move){return move&&(move.healFraction||move.guardMs||move.power===0)?null:profiles[actors[kind]]||null;}
 function anchor(kind,heavy,baseX,ground,scale,direction=-1,point=null){
  const p=profile(kind);if(!p)return null;
  if(point&&Number.isFinite(point.x)&&Number.isFinite(point.y))return {x:point.x,y:point.y,style:'arrival'};
  const [dx,dy,style]=heavy?p.heavy:p.normal;
  return {x:Math.round(baseX)+Math.round(Math.abs(dx)*scale)*(direction<0?-1:1),y:Math.round(ground)+Math.round(dy*scale),style};
 }
 function create(){
  let list=[];
  function hit(owner,kind,{x,y,ground,direction=-1,height=150,heavy=false,reduced=false,projectile=false,move=null,clip=null,frame=null}={}){
   const p=profile(kind,move);
   if(!owner||!p||!Number.isFinite(x)||!Number.isFinite(y))return false;
   list.push({owner,kind,x,y,ground,direction:direction<0?-1:1,height,heavy,reduced,projectile,clip,frame,
    style:projectile?'arrival':(heavy?p.heavy:p.normal)[2],age:0,
    cap:reduced?(projectile||actors[kind]==='witch'?72:65):projectile||actors[kind]==='witch'?p.life+(heavy?18:0):heavy?116:90});
   if(list.length>10)list.shift();return true;
  }
  function tick(owner,ms){const dt=Math.max(0,Number(ms)||0);list=list.filter(e=>e.owner===owner&&(e.age+=dt)<e.cap);}
  function draw(c,owner){
   for(const e of list){
    if(e.owner!==owner)continue;
    const p=profiles[actors[e.kind]],progress=e.age/e.cap,
     classic=e.projectile||e.style==='staff',
     size=e.projectile?.85:classic?Math.max(.83,Math.min(1.19,e.height/155))*(e.heavy?1.12:1):
      Math.max(.80,Math.min(1.08,e.height/155))*(e.heavy?1.06:.92),
     plateau=classic?.36:.27,a=progress<plateau?1:Math.max(0,1-(progress-plateau)/(1-plateau)),
     [outer,inner]=sprites[e.style],
     ox=Math.round(e.x),oy=Math.round(e.y);
    c.save();c.imageSmoothingEnabled=false;
    const layer=(mask,dx,dy,color,opacity)=>{
     c.fillStyle=color;c.globalAlpha=a*opacity;
     const sx=ox+dx*e.direction,sy=oy+dy;
     for(const [l,r,y] of mask){
      const left=Math.round(l*size),right=Math.round(r*size),top=Math.round(y*size),bottom=Math.round((y+1)*size);
      if(right<=left||bottom<=top)continue;
      c.fillRect(sx+(e.direction>0?left:-right),sy+top,right-left,bottom-top);
     }
    };
    if(e.reduced){
     c.globalAlpha=1-progress*.7;c.fillStyle=p.colors[0];c.fillRect(ox-4,oy-2,8,4);
     c.fillStyle=p.colors[2];c.fillRect(ox-3,oy-1,6,2);
    }else{
     // Clear compact contact silhouette, then separate pixels instead of stretching
     // or fading a whole sticker. The short transition keeps heavy hits from blinking out.
     const solid=progress<(classic?.34:.24)?1:Math.max(0,1-(progress-(classic?.34:.24))/(classic?.20:.36));
     if(solid>0){
      layer(outer,0,1,p.colors[0],.92*solid);layer(outer,1,0,p.colors[1],.94*solid);layer(inner,1,0,p.colors[2],.99*solid);
     }
     const scatterAt=classic?.29:.44;
     if(progress>scatterAt){
      const p2=Math.min(1,(progress-scatterAt)/(1-scatterAt)),q=1-Math.pow(1-p2,1.8),grounded=groundStyle.has(e.style);
      scatter[e.style].slice(0,classic?Infinity:grounded?4:e.heavy?3:2).forEach(([x,y,dx,dy,w,h],i)=>{
       const xx=ox+Math.round((x+dx*q)*size)*e.direction,yy=oy+Math.round((y+dy*q+(grounded?11*p2*p2:0))*size);
       const sx=Math.max(1,Math.round(w*size)),sy=Math.max(1,Math.round(h*size));
       c.globalAlpha=(.73+.27*Math.min(1,p2*6))*(1-p2)*(.95-(i%3)*.10);
       c.fillStyle=p.colors[0];c.fillRect(xx-1,yy+1,sx+2,sy+1);
       c.fillStyle=p.colors[1+(i%3!==1?1:0)];c.fillRect(xx,yy,sx,sy);
      });
     }
    }
    c.restore();
   }
  }
  return {hit,tick,draw,inspect:()=>list.map(({owner,...e})=>({...e}))};
 }
 const api={profile,anchor,create,actors:Object.freeze(actors)};
 if(typeof module==='object'&&module.exports)module.exports=api;else root.NoctarisSwampImpactTrails=api;
})(globalThis);

