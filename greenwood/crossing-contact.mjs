// Anchors in world pixels relative to the warrior's grounded origin.
// Each row holds the guard, an intermediate tip, and the final tip of the cut.
const swings={
 light:[[11,34],[77,65],[57,1]],
 second:[[21,64],[62,84],[75,63]],
 third:[[37,13],[71,24],[85,9]],
 heavy:[[19,33],[85,63],[60,0]],
 air:[[40,43],[85,47],[79,1]],
 skill:[[36,63],[55,76],[58,55]],
};

export const bodyBounds={
 wolf:{half:39,height:75,body:62},
 boar:{half:43,height:77,body:66},
 spider:{half:29,height:63,body:54},
 swordsman:{half:23,height:112,body:103},
 brute:{half:33,height:132,body:121},
 ranger:{half:24,height:112,body:103},
};

function segmentEntry(a,b,minX,maxX,minY,maxY){
 let enter=0,exit=1;
 for(const [axis,min,max] of [[0,minX,maxX],[1,minY,maxY]]){
  const delta=b[axis]-a[axis];
  if(!delta){
   if(a[axis]<min||a[axis]>max)return null;
   continue;
  }
  const near=(min-a[axis])/delta,far=(max-a[axis])/delta;
  enter=Math.max(enter,Math.min(near,far));
  exit=Math.min(exit,Math.max(near,far));
  if(enter>exit)return null;
 }
 return [a[0]+(b[0]-a[0])*enter,a[1]+(b[1]-a[1])*enter];
}

export function crossingContact(key,hero,enemy){
 const {half,body}=bodyBounds[enemy.role]||bodyBounds.swordsman;
 const distance=(enemy.x-hero.x)*hero.face;
 if(key==='slam'){
  if(hero.y>0||Math.abs(distance)>119+half)return null;
  return {x:enemy.x,y:9};
 }
 if(distance< -18)return null;
 const [guard,mid,tip]=swings[key];
 // The cut passes through the intermediate tip between two independently drawn cels.
 const padding=key==='skill'?9:12;
 const edges=[distance-half-padding,distance+half+padding,-hero.y-padding,body-hero.y+padding];
 for(const start of [mid,guard]){
  const end=start===mid?tip:mid;
  const hit=segmentEntry(start,end,...edges);
  if(hit){
   const x=Math.max(distance-half,Math.min(distance+half,hit[0]));
   return {x:hero.x+x*hero.face,y:Math.max(5,Math.min(body,hit[1]+hero.y))};
  }
 }
 return null;
}
