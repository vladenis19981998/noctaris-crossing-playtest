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
