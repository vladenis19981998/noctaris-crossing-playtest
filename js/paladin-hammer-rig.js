/* One rigid prop for Paladin cels. Authored body pixels and timing remain independent. */
(function(root){
 'use strict';
 // from = grip end, to = old head centre, old = oriented erase extent, fingers = occlusion sockets.
 const poses={
  idle:[[129,194,255,213,19,32,[[147,197,11,12],[223,200,9,10]]]],
  swing:[
   [205,190,111,208,19,31,[[143,190,10,12],[180,192,11,11]]],
   [220,189,120,204,21,32,[[179,191,12,10],[207,187,10,10]]],
   [214,155,303,154,21,31,[[227,155,11,10],[253,157,11,10]]],
   [159,194,271,211,24,35,[[169,195,11,11],[234,197,11,11]]]],
  judgment:[
   [174,173,110,86,20,34,[[132,122,10,10],[152,151,11,10]]],
   [220,86,160,32,22,34,[[160,69,11,11],[207,78,11,10]],[219,82,117,59,-91,8]],
   [224,183,320,177,24,39,[[245,183,11,10],[269,180,11,12]]],
   [228,205,325,228,24,37,[[246,206,11,11],[267,215,12,11]]]],
  interrupt:[
   [161,211,234,116,26,34,[[184,174,11,11],[209,149,10,12]]],
   [151,164,265,162,20,31,[[163,164,11,11],[211,164,11,11]]],
   [300,154,150,160,19,30,[[253,154,12,11],[265,154,10,9]]],
   [264,178,132,174,21,30,[[178,178,12,11],[230,178,11,12]]]],
  guard:[
   [148,199,269,223,21,34,[[164,198,12,11],[232,205,11,13]]],
   [146,201,280,139,26,34,[[160,193,10,11],[237,163,11,12]]],
   [143,164,251,127,23,33,[[157,163,11,10],[222,143,12,11]]],
   [137,195,270,209,25,36,[[155,195,10,11],[231,201,11,11]]]],
  heal:[
   [209,223,233,126,21,28,[[216,176,11,10],[223,153,11,9]]],
   [230,149,230,254,21,30,[[228,144,13,12]]],
   [233,149,233,254,21,30,[[234,145,13,11]]],
   [195,214,238,128,22,30,[[201,183,12,10],[224,164,10,11]]]],
  resolve:[
   [148,205,262,216,21,33,[[165,206,11,12],[230,205,10,11]]],
   [137,204,256,217,22,34,[[157,202,12,12],[222,208,10,11]]],
   [145,157,259,146,21,31,[[173,153,12,12],[230,150,11,12]]],
   [140,193,255,201,21,34,[[156,193,12,12],[224,201,10,12]]]],
  run:[
   [147,194,262,198,20,33,[[160,197,11,12],[233,192,10,12]]],
   [152,185,256,188,20,32,[[165,187,11,12],[229,186,10,12]]],
   [151,190,257,194,20,33,[[163,190,11,11],[225,191,10,12]]],
   [154,188,256,191,20,32,[[171,185,11,11],[229,187,10,12]]]],
  hurt:[
   [149,209,257,215,21,34,[[165,209,11,12],[226,212,11,12]]],
   [149,183,232,144,23,35,[[170,175,10,10],[207,158,11,10]]],
   [141,196,258,205,21,33,[[162,196,12,12],[224,204,10,10]]],
   [137,197,256,214,21,32,[[156,197,11,13],[230,205,10,12]]]],
  dead:[
   [154,203,246,162,24,34,[[185,187,11,11],[219,171,10,10]]],
   [121,215,215,197,25,32,[[130,214,12,12]]],
   [75,246,170,253,18,24,[[106,249,13,10]]],
   [108,249,188,252,18,23,[[128,249,12,9]]]],
 };
 const FW=384,FH=304, HEAD=101, TIP=119;
 const atlasCache=new WeakMap(),propCache=new WeakMap();
 function rigidProp(doc){
  let p=propCache.get(doc);
  if(!p){
   p=doc.createElement('canvas');p.width=62;p.height=32;
   const pc=p.getContext('2d');pc.scale(.5,.5);pc.translate(2,32);weapon(pc);
   propCache.set(doc,p);
  }
  return p;
 }
 function point(t,x,y){const co=Math.cos(t.angle),si=Math.sin(t.angle);return [t.x+x*co-y*si,t.y+x*si+y*co];}
 // Gameplay pose overrides are independent of the old stamped-art removal masks.
 // Every interrupt pose keeps the head on the leading end: the same tool thrusts forward.
 // Heal approaches and leaves the planted stance head-down, with a fixed base at contact.
 const grips={
  interrupt:[[161,211,234,116],[151,164,265,162],[193,154,300,154],[145,174,264,178]],
  heal:[[222,145,225,249],[232,153,232,272],[232,153,232,272],[220,147,229,254]],
 };
 function transform(clip,index){
  const r=poses[clip]?.[index];if(!r)return null;
  const [tx,ty,hx,hy,,,,custom]=r;
  let x=tx,y=ty,angle=Math.atan2(hy-ty,hx-tx);
  const pose=grips[clip]?.[index]||custom;
  if(pose){[x,y]=pose;angle=Math.atan2(pose[3]-y,pose[2]-x);}
  const slide=clip==='guard'?[8,17,6,16][index]:clip==='swing'&&index===3?10:0;
  x+=slide*Math.cos(angle);y+=slide*Math.sin(angle);
  // Grounded props keep their legal slope and pivot; raise the rigid whole if its head would sink.
  if(clip==='dead'||clip==='heal'){
   const max=Math.max(...[[TIP,26],[TIP,-26],[HEAD-17,26],[HEAD-17,-26]].map(p=>point({x,y,angle},...p)[1]));
   if(max>272)y-=max-272;
  }
  return {x,y,angle};
 }
 function impact(clip,index){const t=transform(clip,index);if(!t)return null;return point(t,TIP,0);}
 function poly(c,fill,coords){c.fillStyle=fill;c.beginPath();c.moveTo(...coords[0]);for(const q of coords.slice(1))c.lineTo(...q);c.closePath();c.fill();}
 function weapon(c){
  poly(c,'#211819',[[0,-6],[4,-8],[82,-8],[82,-25],[87,-30],[115,-30],[120,-24],[120,24],[115,30],[87,30],[82,25],[82,8],[4,8],[0,6]]);
  poly(c,'#5e3a2a',[[4,-5],[83,-5],[83,5],[4,5]]);
  poly(c,'#895c3d',[[5,-4],[82,-4],[82,-1],[5,-1]]);
  poly(c,'#a58155',[[4,-5],[8,-5],[8,5],[4,5]]);
  poly(c,'#c89d60',[[72,-6],[79,-6],[79,6],[72,6]]);
  poly(c,'#4e494a',[[85,-22],[88,-27],[113,-27],[117,-22],[117,22],[113,27],[88,27],[85,22]]);
  poly(c,'#716768',[[87,-19],[114,-19],[114,18],[89,20],[87,16]]);
  poly(c,'#b5864e',[[86,-22],[88,-27],[114,-27],[117,-22],[116,-19],[86,-19]]);
  poly(c,'#d7ad72',[[88,-25],[113,-25],[114,-23],[88,-23]]);
  poly(c,'#9b6b40',[[86,20],[117,20],[116,24],[113,27],[88,27],[86,24]]);
  poly(c,'#cba366',[[88,20],[115,20],[115,22],[88,22]]);
  poly(c,'#45332c',[[98,-13],[105,-13],[105,-5],[111,-5],[111,2],[105,2],[105,13],[98,13],[98,2],[92,2],[92,-5],[98,-5]]);
  poly(c,'#ddb77b',[[99,-12],[103,-12],[103,-4],[110,-4],[110,0],[103,0],[103,11],[99,11],[99,0],[93,0],[93,-4],[99,-4]]);
 }
 function clearOrphans(c){
  // The cut may leave a 1px contour shard; discard only small disconnected
  // islands before painting the rigid prop. Keeps the authored body untouched.
  const bits=c.getImageData(0,0,FW,FH),a=bits.data,seen=new Uint8Array(FW*FH),q=[];
  for(let n=0;n<seen.length;n++){
   if(seen[n]||a[n*4+3]<36)continue;
   seen[n]=1;q.length=0;q.push(n);
   for(let j=0;j<q.length;j++){
    const t=q[j],x=t%FW;
    for(const k of [x?t-1:-1,x<FW-1?t+1:-1,t-FW,t+FW]){
     if(k<0||k>=seen.length||seen[k]||a[k*4+3]<36)continue;
     seen[k]=1;q.push(k);
    }
   }
   if(q.length<150)for(const k of q)a[k*4+3]=0;
  }
  c.putImageData(bits,0,0);
 }
 function bodyCel(c,img,i){c.drawImage(img,i*FW,0,FW,FH,0,0,FW,FH);}
 function makeCel(img,clip,i,doc){
  const r=poses[clip]?.[i],t=transform(clip,i);
  if(!r||!t)return null;
  const o=doc.createElement('canvas');o.width=FW;o.height=FH;
  const c=o.getContext('2d');c.imageSmoothingEnabled=false;bodyCel(c,img,i);
  if(clip==='idle-breath'&&i>0){
   // Share the grounded boot/shin artwork; only the authored upper poses breathe.
   c.clearRect(0,242,FW,FH-242);c.drawImage(img,0,242,FW,FH-242,0,242,FW,FH-242);
  }
  const [ax,ay,bx,by,h,w,fingers,custom]=r;
  if(h&&w){
   c.save();c.globalCompositeOperation='destination-out';c.translate(bx,by);
   const oldAngle=custom&&custom.length>4?Math.PI/2:Math.atan2(by-ay,bx-ax);
   c.rotate(oldAngle);c.fillRect(-h,-w,h*2,w*2);c.restore();
   if(custom?.length>5){
    c.save();c.globalCompositeOperation='destination-out';c.beginPath();c.moveTo(159,47);c.lineTo(170,47);c.lineTo(170,68);c.lineTo(156,68);c.closePath();c.fill();c.restore();
   }
   const scrap=clip==='interrupt'&&i===0?[237,88,31,25]:
    clip==='heal'&&i===0?[222,95,34,15]:clip==='heal'&&i===3?[232,96,39,19]:
    clip==='dead'&&i===0?[258,127,25,29]:null;
   if(scrap){
    c.save();c.globalCompositeOperation='destination-out';c.fillRect(...scrap);c.restore();
   }
   clearOrphans(c);
  }
  c.save();c.translate(t.x,t.y);c.rotate(t.angle);c.drawImage(rigidProp(doc),-2,-32,124,64);c.restore();
  for(const [x,y,rx,ry] of fingers){
   c.save();c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.clip();bodyCel(c,img,i);c.restore();
  }
  return o;
 }
 function draw(c,img,clip,i,dx,dy,w,h){
  if(!poses[clip]?.[i])return false;
  let cache=atlasCache.get(img);if(!cache){cache=new Map();atlasCache.set(img,cache);}
  const k=clip+':'+i;let cel=cache.get(k);
  if(!cel){cel=makeCel(img,clip,i,c.canvas.ownerDocument||root.document);if(!cel)return false;cache.set(k,cel);}
  c.drawImage(cel,dx,dy,w,h);return true;
 }
 function defineUnarmed(clip,rows){
  poses[clip]=rows.map(([x,y,a,fingers=[]])=>[x,y,x+Math.cos(a)*HEAD,y+Math.sin(a)*HEAD,0,0,fingers]);
 }
 // Authored unarmed grip sockets; a shared prop is mounted without scaling.
 defineUnarmed("idle-breath",[[151.0,199.28,-0.02816,[[161,199,11,12],[232,197,10,10]]],[152.0,197.29,-0.02856,[[162,197,11,12],[232,195,10,10]]],[153.0,196.0,0.0,[[163,196,11,12],[229,196,10,10]]],[152.0,199.0,0.0,[[162,199,11,12],[230,199,10,10]]]]);
 defineUnarmed("victory",[[160.26,201.75,0.22689,[[170,204,11,12]]],[158.26,201.75,0.22689,[[168,204,11,12]]],[160.26,201.75,0.22689,[[170,204,11,12]]],[158.26,202.75,0.22689,[[168,205,11,12]]]]);
 defineUnarmed("loot",[[163.17,217.18,0.18284,[[173,219,11,12]]],[157.04,228.09,0.09103,[[167,229,11,12]]],[161.46,203.0,0.30469,[[171,206,11,12]]],[148.0,198.27,-0.02702,[[158,198,11,12],[232,196,10,10]]]]);
 defineUnarmed("walk",[[179.09,189.3,-0.13083,[[189,188,11,12],[227,183,10,10]]],[182.06,188.07,-0.10769,[[192,187,11,12],[229,183,10,10]]],[180.05,190.02,-0.10221,[[190,189,11,12],[229,185,10,10]]],[184.09,191.3,-0.13083,[[194,190,11,12],[232,185,10,10]]]]);
 defineUnarmed("stun",[[149.0,204.73,0.02702,[[159,205,11,12],[233,207,10,10]]],[140.03,204.2,0.07983,[[150,205,11,12],[225,211,10,10]]],[149.0,207.25,-0.02531,[[159,207,11,12],[238,205,10,10]]],[147.0,206.0,0.0,[[157,206,11,12],[234,206,10,10]]]]);
 defineUnarmed("potion",[[148.52,200.82,0.32381,[[158,204,11,12]]],[148.52,200.82,0.32381,[[158,204,11,12]]],[149.55,199.73,0.33342,[[159,203,11,12]]],[148.55,199.73,0.33342,[[158,203,11,12]]]]);
 // Dedicated basic combo: idle, compact raise, forward strike, downward
 // follow-through and recovery. Cels are native body drawings, not warped.
 poses.basic=[poses['idle-breath'][0],poses.guard[1],poses.swing[2],poses.judgment[3],poses.swing[3]];
 grips.basic=[[151,199,266,196],[164,194,284,138],[214,155,303,154],[232,202,320,229],[159,194,271,211]];
 // Overhead follow into a separately authored forward-high braced pose,
 // then into the unchanged contact and follow-through. No weapon morphing.
 poses['judgment-arc']=[poses.judgment[0],poses.judgment[1],poses.guard[2],poses.judgment[2],poses.judgment[3]];
 grips['judgment-arc']=[null,null,[149,162,257,125],null,null];
 defineUnarmed("swing-arc",[[176.61,178.85,-0.41888,[[183,176,11,12],[246,148,10,10]]],[175.36,177.15,-0.61087,[[177,176,11,12],[240,125,10,10]]],[192.95,162.75,0.2618,[[220,170,11,12],[276,191,10,10]]],[188.15,169.77,0.24784,[[193,171,11,12],[268,190,10,10]]]]);
 // The overhead in-between is a new body drawing; each visible glove has
 // its own depth mask. The same rigid hammer passes through both grip points.
 defineUnarmed('judgment-crest',[[231.0,148.0,-1.462,[[238,86,10,10],[233,130,10,10]]]]);
 poses['judgment-flow']=[poses['judgment-arc'][0],poses['judgment-arc'][1],poses['judgment-crest'][0],
   poses['judgment-arc'][2],poses['judgment-arc'][3],poses['judgment-arc'][4]];
 grips['judgment-flow']=[null,null,null,grips['judgment-arc'][2],null,null];
 // The shortest readable overhead arc: from the real stance, lift in
 // front of the shoulder, then follow all the way through to ready.
 defineUnarmed('smooth-grips',[
  [160,189,-.36,[[175,183,11,11],[233,161,10,10]]],
  [226,157,-.678,[[244,142,10,10],[269,122,10,10]]],
  [207,184,-.22,[[229,179,11,11],[256,173,10,10]]],
  [157,179,-.016,[[170,179,11,11],[230,178,10,10]]],
 ]);
 poses['judgment-smooth']=[poses['idle-breath'][0],poses['smooth-grips'][0],poses['judgment-crest'][0],
    poses['smooth-grips'][1],poses.judgment[2],poses.judgment[3],poses['smooth-grips'][2],poses['smooth-grips'][3]];
 const api=Object.freeze({draw,transform,impact,LENGTH:TIP,clips:()=>Object.keys(poses),frames:clip=>poses[clip]?.length||0});
 root.NoctarisPaladinHammerRig=api;if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof globalThis==='undefined'?window:globalThis);
