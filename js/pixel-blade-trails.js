/* Blade sweeps registered to approved pixel cels. These are paint-only, not hitboxes. */
(function(root){
 'use strict';
 const sword={
  attack:{hit:4,lead:40,tail:105,width:1.04,edge:'#382015',color:['#e8a957','#fff1c5'],arc:[[215,89,0],[248,99,5],[283,124,9],[307,155,12],[320,193,10]]},
  heavy_attack:{hit:4,lead:64,tail:140,width:1.02,edge:'#432319',color:['#f3a849','#fff0ad'],arc:[[153,63,0],[204,47,5],[262,66,14],[303,106,21],[325,160,25],[317,213,23],[293,261,12]]}
 };
 const dagger={
  rogue_attack:{hit:2,lead:45,tail:96,width:1.40,edge:'#172c3a',color:['#8fc5d7','#ecfff6'],arc:[[117,38,0],[132,42,3],[150,48,6],[160,63,5]]},
  rogue_cut:{hit:2,lead:45,tail:102,width:1.34,edge:'#173542',color:['#80c3d6','#e6fff7'],arc:[[113,24,0],[134,28,4],[155,36,7],[176,50,5]]},
  rogue_venom:{hit:2,lead:47,tail:100,width:1.25,edge:'#2e361b',color:['#accc64','#f0ffc1'],arc:[[94,68,0],[112,61,3],[133,45,6],[153,24,4]]},
  rogue_finish:{hit:4,lead:56,tail:126,width:1.30,edge:'#352341',color:['#c09bdc','#f5e1ff'],arc:[[120,24,0],[141,25,5],[164,33,8],[182,49,10],[191,49,5]]}
 };
 function profile(cfg,key){
  if(cfg?.warriorPixel&&cfg.fw===384&&cfg.fh===304)return cfg.referenceTrail||sword[cfg.warriorState]||null;
  if(cfg?.pixelRogue&&cfg.rogueTrail&&/^rogue_(?:attack_(?:left|right)|finish|cut|venom)$/.test(key))return cfg.rogueTrail;
  if(cfg?.pixelRogue&&cfg.scale>.9&&cfg.scale<1.1)return dagger[/^rogue_attack[123]$/.test(key)?'rogue_attack':key]||null;
  return null;
 }
 function state(cfg,key,frame,time,finished=false,alternate=null){
  const p=alternate||profile(cfg,key);
  if(!p||finished||cfg.hitFrame!==p.hit)return null;
  let age=time;
  if(frame===p.hit-1)age-=cfg.frameDurations?.[frame]??1000/cfg.fps;
  else if(frame===p.hit+1)age+=cfg.frameDurations?.[p.hit]??1000/cfg.fps;
  else if(frame!==p.hit)return null;
  if(age< -p.lead||age>=p.tail)return null;
  const progress=age<0?Math.max(0,1+age/p.lead):1;
  return {p,progress,fade:age<0?.43+.57*progress:Math.pow(1-age/p.tail,1.05),frame};
 }
 function drawOne(c,cfg,key,frame,time,scale,finished,alternate=null){
  const s=state(cfg,key,frame,time,finished,alternate);
  if(!s||s.progress<.14)return false;
  // Every profile uses the contact cel as its common origin, even across trimmed dagger frames.
  const rect=cfg.casRects?.[s.p.hit]??cfg;
  const ox=Math.round(-rect.pivotX*scale),oy=Math.round(-rect.pivotY*scale);
  const sx=Math.round((rect.w??cfg.fw)*scale)/(rect.w??cfg.fw);
  const sy=Math.round((rect.h??cfg.fh)*scale)/(rect.h??cfg.fh);
  const arc=s.p.arc,last=arc.length-1,grid=2,visible=s.progress*last;
  const snap=v=>Math.round(v/grid)*grid;
  const chain=arc.slice(0,Math.floor(visible)+1);
  if(visible<last){
   const [x,y,w]=chain[chain.length-1],next=arc[chain.length],t=visible%1;
   if(t)chain.push([x+(next[0]-x)*t,y+(next[1]-y)*t,w+(next[2]-w)*t]);
  }
  if(chain.length<2)return false;
  const ring=chain.map(([x,y,w],i)=>{
   const previous=chain[Math.max(0,i-1)],next=chain[Math.min(chain.length-1,i+1)];
   const dx=next[0]-previous[0],dy=next[1]-previous[1],length=Math.hypot(dx,dy)||1;
   return [x,y,-dy/length*w*s.p.width,dx/length*w*s.p.width];
  });
  const point=([x,y,nx,ny],width)=>[snap(ox+(x+nx*width)*sx),snap(oy+(y+ny*width)*sy)];
  function path(width){
   c.beginPath();c.moveTo(...point(ring[0],0));
   for(let i=1;i<ring.length;i++)c.lineTo(...point(ring[i],0));
   for(let i=ring.length-1;i>=0;i--)c.lineTo(...point(ring[i],width));
   c.closePath();
  }
  c.save();
  // One continuous rim (not per-segment strokes) keeps the cut readable on both
  // sunlit scenery and dark stone without bloom, extra particles or sprite changes.
  c.lineJoin='bevel';c.lineWidth=2;c.strokeStyle=s.p.edge;
  c.globalAlpha=.78*s.fade;path(1);c.stroke();
  c.fillStyle=s.p.color[0];c.globalAlpha=.79*s.fade;c.fill();
  c.fillStyle=s.p.color[1];c.globalAlpha=.95*s.fade;path(.37);c.fill();
  c.restore();return true;
 }
 // Use the approved reference curves, rasterized on the screen pixel grid.
 // No extra arc, weapon extension, or body transform is introduced.
 function rasterReferenceLayer(c,points,unit=2){
  const [a,b,d,e,f]=points,poly=[a];
  const sample=(p,q,r,t)=>[(1-t)**2*p[0]+2*(1-t)*t*q[0]+t*t*r[0],(1-t)**2*p[1]+2*(1-t)*t*q[1]+t*t*r[1]];
  for(let i=1;i<=16;i++)poly.push(sample(a,b,d,i/16));
  for(let i=1;i<=16;i++)poly.push(sample(d,e,f,i/16));
  const ys=poly.map(p=>p[1]),min=Math.floor(Math.min(...ys)/unit)*unit,max=Math.ceil(Math.max(...ys)/unit)*unit;
  for(let y=min;y<max;y+=unit){
   const cy=y+unit/2,xs=[];
   for(let i=0,j=poly.length-1;i<poly.length;j=i++){
    const [x0,y0]=poly[j],[x1,y1]=poly[i];
    if((y0>cy)!==(y1>cy))xs.push(x0+(x1-x0)*(cy-y0)/(y1-y0));
   }
   xs.sort((a,b)=>a-b);
   for(let i=1;i<xs.length;i+=2){
    const l=Math.floor(xs[i-1]/unit)*unit,r=Math.ceil(xs[i]/unit)*unit;
    if(r>l)c.fillRect(l,y,r-l,unit);
   }
  }
 }
 function drawReference(c,cfg,frame,time,scale,finished,impactV2=false){
  if(finished||frame<cfg.hitFrame||frame>cfg.hitFrame+1)return false;
  const fx=cfg.referenceTrail, age=Math.max(0,time)+(frame===cfg.hitFrame+1?
    (cfg.frameDurations?.[cfg.hitFrame]??1000/cfg.fps):0);
  if(age>=fx.duration)return false;
  const sx=Math.round(cfg.fw*scale)/cfg.fw,sy=Math.round(cfg.fh*scale)/cfg.fh;
  const ox=Math.round(-cfg.pivotX*scale),oy=Math.round(-cfg.pivotY*scale);
  const at=([x,y])=>[Math.round(ox+x*sx),Math.round(oy+y*sy)];
  const base=c.globalAlpha, fade=age<52?1:1-(age-52)/(fx.duration-52);
  c.save();
  if(impactV2){
   const heavy=cfg.warriorState==='heavy_attack',t=age/fx.duration;
   // Strongest on contact; the thin inner edge disappears before the tail.
   for(const [i,p] of fx.layers.entries()){
    c.globalAlpha=base*Math.max(0,1-t)**(i===0?1.15:1.75)*[.9,.8,.55][i];
    c.fillStyle=(heavy?['#a7a4a1','#f0dfc0','#fff3d4']:['#8fa2a8','#d9d8ca','#fff1d2'])[i];
    rasterReferenceLayer(c,p.map(at),2);
   }
   c.restore();return true;
  }
  for(const [i,p] of fx.layers.entries()){
   c.globalAlpha=base*fade*[.83,.62,.35][i];c.fillStyle=['#faf2da','#f7eacb','#fff9e6'][i];
   c.beginPath();c.moveTo(...at(p[0]));c.quadraticCurveTo(...at(p[1]),...at(p[2]));
   c.quadraticCurveTo(...at(p[3]),...at(p[4]));c.closePath();c.fill();
  }
  c.restore();return true;
 }
 function draw(c,cfg,key,frame,time,scale,finished,impactV2=false){
  const first=profile(cfg,key);
  if(first&&first===cfg.referenceTrail)return drawReference(c,cfg,frame,time,scale,finished,impactV2);
  const a=drawOne(c,cfg,key,frame,time,scale,finished);
  if(!first?.secondArc)return a;
  const second={...first,arc:first.secondArc,color:['#b8abc9','#f8efff'],edge:'#332737'};
  const b=drawOne(c,cfg,key,frame,time,scale,finished,second);
  return a||b;
 }
 function contactOnSweep(cfg,frame,scale,origin,body){
  if(!cfg?.warriorPixel||frame!==cfg.hitFrame||!(scale>0)||!cfg.referenceTrail?.layers?.[0]||
     ![origin?.x,origin?.y,body?.left,body?.right,body?.top,body?.bottom].every(Number.isFinite)||
     body.left>body.right||body.top>body.bottom)return null;
  const [a,b,d,e,f]=cfg.referenceTrail.layers[0];
  const sx=Math.round(cfg.fw*scale)/cfg.fw,sy=Math.round(cfg.fh*scale)/cfg.fh;
  const ox=Math.round(origin.x)+Math.round(-cfg.pivotX*scale),oy=Math.round(origin.y)+Math.round(-cfg.pivotY*scale);
  let best=null,score=Infinity;
  for(const [p,q,r] of [[a,b,d],[d,e,f]])for(let i=0;i<=32;i++){
   const t=i/32,u=1-t,x=ox+(u*u*p[0]+2*u*t*q[0]+t*t*r[0])*sx,y=oy+(u*u*p[1]+2*u*t*q[1]+t*t*r[1])*sy;
   const bx=Math.max(body.left,Math.min(body.right,x)),by=Math.max(body.top,Math.min(body.bottom,y));
   const distance=Math.hypot(x-bx,y-by);
   if(distance>12)continue; // No fake contact with a distant target.
   const rank=distance*4+Math.abs(bx-body.left)*.15+Math.abs(by-(body.top+body.bottom)/2)*.025;
   if(rank<score){score=rank;best={x:Math.round(bx),y:Math.round(by)};}
  }
  return best;
 }
 const api={profile,state,draw,contactOnSweep};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.NoctarisBladeTrails=api;
})(typeof window!=='undefined'?window:globalThis);
