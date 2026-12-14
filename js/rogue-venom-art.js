/* A contact-only authored pixel splash. Coordinates are CSS pixels on the battle canvas. */
(function(root,factory){
 'use strict';
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.NoctarisRogueVenomArt=api;
})(globalThis,function(){
 'use strict';
 const DURATION=458;
 const INK=Object.freeze({'.':null,'1':'#303a1b','2':'#52692c','3':'#83aa40','4':'#bfd36a','5':'#e3e5a0'});
 const main=[
  {from:0,to:61,x:-7,y:-4,p:[
   '.....1.......','...1221......','111344211....','1224554321...',
   '.123443321..1','...124332211.','.....122221..','.......11....']},
  {from:49,to:132,x:-7,y:-6,p:[
   '.......1.........','....1121.....1...','...12321....1231.',
   '...124321..1241..','11123443211331...','12444555444321...',
   '.122344444321....','....12334433211..','.....12432..1221.',
   '......1221...11..','.......11........']},
  {from:118,to:220,x:-6,y:-6,p:[
   '.......1..........','......121.....11..','..11..131....1231.',
   '.1321..1....1231..','..124211..12321...','...12343213321....',
   '...1124454421..11.','.....122332...1231','......1231.....11.',
   '.......131........','.......11.........']},
  {from:201,to:299,x:-4,y:-5,p:[
   '............11','....11.....121','..11131...131.','..123321.11...',
   '..12344321....','...112321.11..','....121..1221.','....11....11..']},
  {from:281,to:382,x:-2,y:-3,p:[
   '.......1','...1..121','..123211','..13221..','...221...','....1....']}
 ];
 const droplets=[
  {born:37,life:242,x:6,y:-7,vx:23,vy:-32,g:30,w:4,p:['.21','143','132','.1.']},
  {born:50,life:286,x:10,y:2,vx:31,vy:-10,g:44,w:3,p:['.21','143','.2.']},
  {born:65,life:306,x:12,y:-2,vx:36,vy:-20,g:44,w:2,p:['.2','13','.1']},
  {born:58,life:300,x:-2,y:4,vx:-11,vy:-3,g:21,w:4,p:['12.','143','131','.1.']},
  {born:105,life:264,x:0,y:-11,vx:5,vy:-27,g:42,w:3,p:['.1.','13.','.1.']},
  {born:104,life:284,x:14,y:8,vx:16,vy:-6,g:28,w:3,p:['.1.','123','.2.']},
  {born:117,life:315,x:5,y:5,vx:6,vy:1,g:32,w:3,p:['.2.','133','.1.']},
  {born:154,life:295,x:12,y:-4,vx:15,vy:0,g:24,w:2,p:['12','.1']},
  {born:117,life:331,x:2,y:10,vx:4,vy:8,g:35,w:2,p:['12','.1']}
 ];
 const beads=[{life:323,x:-2,y:-1,p:['1221','12432','1321','.11']},{life:349,x:5,y:3,p:['.1.','122','131','.1.']}];
 const clamp=n=>Math.min(1,Math.max(0,n));
 function pigment(ctx,x,y,art,size,a){
  if(!(a>0))return false;
  ctx.globalAlpha=a;
  art.forEach((row,v)=>{
   for(let u=0;u<row.length;){
    const c=row[u];let to=u+1;
    while(row[to]===c)to++;
    if(INK[c]){ctx.fillStyle=INK[c];ctx.fillRect((x+u)*size,(y+v)*size,(to-u)*size,size);}
    u=to;
   }
  });
  return true;
 }
 function draw(ctx,{x,y,dir=1,elapsed=0,reduced=false,scale=1}={}){
  if(!ctx||![x,y,elapsed].every(Number.isFinite)||elapsed<0||elapsed>=DURATION)return false;
  const px=scale>=1.55?3:scale<.76?1:2;
  const rawAlpha=Number.isFinite(ctx.globalAlpha)?ctx.globalAlpha:1;
  let did=false;
  ctx.save();
  try{
   ctx.translate(Math.round(x),Math.round(y));
   // Mirroring is on an integer pixel lattice, every cel registers to the contact point.
   ctx.scale(dir<0?-1:1,1);
   if(reduced){
    for(const b of beads) if(elapsed<b.life)
     did=pigment(ctx,b.x,b.y,b.p,px,rawAlpha*.67*clamp((elapsed+25)/80)*(1-elapsed/b.life))||did;
    return did;
   }
   const v=main.findLast(c=>c.from<=elapsed&&elapsed<c.to);
   if(v) did=pigment(ctx,v.x,v.y,v.p,px,rawAlpha*Math.min(.92,clamp((elapsed+28)/48))*(elapsed<197?1:clamp((382-elapsed)/185)))||did;
   for(const d of droplets){
    const step=elapsed-d.born;
    if(step<0||step>=d.life)continue;
    const t=step/d.life,q=step/1000;
    const ax=d.x+Math.round((d.vx/px)*q*1.68);
    const ay=d.y+Math.round((d.vy/px)*q*1.68+(d.g/px)*q*q*2.55);
    const pig=t<.69?d.p:t<.86?['.3','12']:['3'];
    did=pigment(ctx,ax,ay,pig,px,rawAlpha*.92*clamp((step+15)/44)*clamp((1-t)*2.65))||did;
   }
   return did;
  }finally{ctx.restore();}
 }
 return Object.freeze({DURATION,draw});
});
