import assert from 'node:assert/strict';
import {test} from 'node:test';
import {bodies,form} from '../greenwood/moonwater/beasts.mjs';
import {moves,contact,pose} from '../greenwood/moonwater/rogue.mjs';

function intersects(k,role,face,distance,enemyAltitude=0){
 const h={x:248,y:0,face},e={x:h.x+face*distance,y:enemyAltitude};
 // Four simulation steps per frame, even on a 20 fps display.
 for(let i=0;i<80*moves[k].duration;i++){
  const b=pose(h,{k,t:i/80},1);
  if(b.t<=.12||b.t>=.84)continue;
  const point=contact(b,e,bodies[role]);
  if(point){
   assert(Math.abs(point.x-e.x)<=bodies[role].half+1e-6);
   assert(point.y>=e.y-1e-6&&point.y<=e.y+bodies[role].body+1e-6);
   return true;
  }
 }
 return false;
}
test('seven independent forms including Klem',()=>{
 assert.equal(Object.keys(bodies).length,7);
 assert.equal(form({role:'ranger',boss:true}),'boss');
});
for(const role of Object.keys(bodies)){
 test('shadow slash connects at point-blank and normal range in both directions — '+role,()=>{
  for(const d of [35,45,54,62,70,80,87])for(const dir of [-1,1]){
   assert(intersects('shadow',role,dir,d),role+' '+dir+' '+d);
  }
 });
}
test('particles and extended trails never count as a distant hit',()=>{
 for(const k in moves)for(const role in bodies){
  assert(!intersects(k,role,1,210));
  assert(!intersects(k,role,-1,50,210));
 }
});
test('a contact can begin between the grip and tip',()=>{
 const box={half:5,body:40},e={x:0,y:0};
 assert.deepEqual(contact({handX:-20,handY:12,x:20,y:12},e,box),{x:5,y:12});
 assert.equal(contact({handX:8,handY:0,x:8,y:25},e,box),null);
});

import {sheets} from '../greenwood/moonwater/sheets.mjs';
import {adversaries} from '../greenwood/moonwater/beasts.mjs';
import {dancer} from '../greenwood/moonwater/rogue.mjs';
import {readFileSync} from 'node:fs';

test('each of the nine sheets has 16 registered cels inside the source WebP',()=>{
 assert.deepEqual(Object.keys(sheets).sort(),['rogue','cuts',...Object.keys(bodies)].sort());
 for(const [name,frames] of Object.entries(sheets)){
  const file=readFileSync(new URL('../greenwood/moonwater/actors/'+name+'.webp',import.meta.url));
  assert.equal(file.toString('ascii',8,16),'WEBPVP8X');
  const w=file.readUIntLE(24,3)+1,h=file.readUIntLE(27,3)+1;
  assert.equal(frames.length,16);
  for(const [x,y,width,height] of frames){
   assert(x>=0&&y>=0&&width>0&&height>0&&x+width<=w&&y+height<=h);
  }
 }
});

function track(){
 const ids=new Set(),noop=()=>{};
 const brush={at:noop,end:noop,line:noop,fill:noop,oval:noop,glow:noop,c:{translate:noop,save:noop,restore:noop,globalAlpha:1}};
 const art={shadow:noop,draw:(name,index,x,y,pivot,scale,angle)=>{
  assert(sheets[name][index]);
  assert([x,y,pivot,scale,angle].every(Number.isFinite));
  assert(pivot>0&&pivot<sheets[name][index][2]);
  assert(scale>0);
  ids.add(index);
 }};
 return {brush,art,ids};
}
test('all 16 combat drawings occur during playable attack sequences',()=>{
 const {brush,art,ids}=track();
 const draw=dancer(brush,art),h={x:100,y:0,face:1};
 for(const [k,m] of Object.entries(moves)){
  for(let i=0;i<60;i++){
   const t=m.duration*i/60,b=pose(h,{k,t},t);
   if(b.cel>=16)draw(h,b,t,284);
  }
 }
 assert.equal(ids.size,16);
});
for(const role of Object.keys(bodies)){
 test('all states draw valid frames for '+role,()=>{
  const {brush,art,ids}=track(),draw=adversaries(brush,art);
  const base={role,boss:role==='boss',x:200,y:0,face:-1,hp:1,wind:0,dead:0,hit:0,fallen:0,total:1,recovery:1};
  draw(base,0,284,1);
  for(let i=1;i<=180;i++){
   const t=i/180;
   for(const state of [{active:true},{walk:1,distance:i},{wind:t},{recover:t},{dead:t,hp:0},{fallen:t},{launched:true,vy:200},{hit:t}]){
    draw({...base,...state},t,284,1);
   }
  }
  assert.equal(ids.size,16);
 });
}
test('the 16 motion drawings are reachable including the two recovery poses',()=>{
 const {brush,art,ids}=track();
 const draw=dancer(brush,art);
 for(let i=0;i<80;i++){
  const t=i/40;
  for(const state of [{},{guardTime:1},{land:t*.1},{vy:350,y:44},{vy:0,y:78},{hit:t*.12},{speed:770},{speed:150,pace:t*4}]){
   const h={x:120,y:0,face:1,...state};
   draw(h,pose(h,null,t),t,284);
  }
  const h={x:120,y:0,face:1,roll:.27};
  const b=pose(h,null,t);
  // The roll rotates the entire tucked drawing around its center.
  brush.c.translate=brush.c.rotate=()=>{};
  draw(h,b,t,284);
  draw({...h,roll:0},pose(h,{k:'heavy',t:.78*.98},t),t,284);
 }
 assert.equal(ids.size,16);
});
