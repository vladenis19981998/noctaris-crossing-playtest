/* Judgment-only paint. The existing animator still owns contact and recovery. */
(function(root){
 'use strict';
 const durations=Object.freeze([54,36,46,54,32,30,27,16,89,33,45,54,39]);
 const start=durations.map((_,i)=>durations.slice(0,i).reduce((a,b)=>a+b,0));
 const HIT_FRAME=8, contact=start[HIT_FRAME], takeoff=74;
 const PIVOT_X=192,PIVOT_Y=272,HEAD=100,TRAIL_START=start[5],TAIL=68;
 // Grip/pitch of the same rigid hammer already baked into each authored cel.
 const grips=[
  [160,189,-.36],[231,148,-1.462],[174,173,-2.20503844],[219,82,-2.91981168],
  [231,148,-1.462],[226,157,-.678],[224,183,-.06241881],[228,205,.23281381],
  [230,201,.39000741],[228,205,.23281381],[207,184,-.22],[157,179,-.016],[151,199.28,-.02816]
 ];
 const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
 function elapsed(frame,inFrame=0){return start[frame]+clamp(inFrame,0,durations[frame]);}
 function fit(groundY,scale){
  // On shallow phones the taller chamber would leave the canvas. Use the
  // existing lower airborne wind-up cel and leave the scale and floor alone.
  const room=(groundY-9)/scale-PIVOT_Y;
  const compact=room+26<44;
  return {compact,height:clamp(room+(compact?61:26),0,62)};
 }
 function cell(frame,compact=false){return compact&&(frame===3||frame===4)?2:frame;}
 function offset(t,height=62){
  // The leap uses the last part of the approach visually; its landing is at
  // the existing melee anchor, never past the opponent and never gameplay movement.
  if(t<takeoff){const f=clamp(t/takeoff,0,1);return [-62*f*f,0];}
  if(t>=contact)return [0,0];
  const f=(t-takeoff)/(contact-takeoff);
  return [-62*(1-f),-height*4*f*(1-f)];
 }
 function position(t,frame,length=HEAD,layout={height:62,compact:false}){
  const [dx,dy]=offset(t,layout.height),[x,y,angle]=grips[cell(frame,layout.compact)];
  return [x+dx+length*Math.cos(angle)-PIVOT_X,y+dy+length*Math.sin(angle)-PIVOT_Y];
 }
 function impact(frame){return frame===HIT_FRAME?[position(contact,frame,119)[0]+PIVOT_X,PIVOT_Y]:null;}
 function drawTrail(ctx,frame,inFrame,scale,finished,layout,groundPass=false){
  if(finished||frame<5||!scale)return;
  const t=elapsed(frame,inFrame), hit=contact, life=t-hit;
  if(t<TRAIL_START||life>254)return;
  const p=layout,base=ctx.globalAlpha;
  ctx.save();
  ctx.beginPath();ctx.rect(-512,-400,1024,401);ctx.clip();
  const px=(x,y)=>[Math.round(x*scale),Math.round(y*scale)];
  function poly(points,fill,alpha){
   ctx.globalAlpha=base*alpha;ctx.fillStyle=fill;ctx.beginPath();
   for(let i=0;i<points.length;i++){const [x,y]=px(...points[i]);if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y);}
   ctx.closePath();ctx.fill();
  }
  if(!groundPass&&life<47){
   const f=Math.min(frame,HIT_FRAME),tip=position(Math.min(t,hit),f,HEAD,p);
   const from=Math.max(5,f-2),pts=[];
   for(let k=from;k<f;k++)pts.push(position(start[k],k,HEAD,p));
   pts.push(tip);
   if(pts.length>1){
    const norm=(a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.max(1,Math.hypot(dx,dy));return [-dy/l,dx/l];};
    const edge=(side,r)=>pts.map(([x,y],i)=>{
     const [a,b]=norm(pts[Math.max(0,i-1)],pts[Math.min(pts.length-1,i+1)]);
     const w=i===pts.length-1?0:r*(i+1)/pts.length;
     return [x+a*w*side,y+b*w*side];
    });
    const f0=life<=0?1:1-life/47;
    const ribbon=(width,col,a)=>poly([...edge(1,width),...edge(-1,width).reverse()],col,a*f0);
    ribbon(26,'#956346',.48);ribbon(17,'#c7a46d',.72);ribbon(8,'#f2dfb6',.81);
   }
  }
  if(groundPass&&life>=0){
   const x=impact(HIT_FRAME)[0]-PIVOT_X;
   if(life<=72){
    const q=life/72,s=.90+.46*q;
    const shard=pts=>pts.map(([a,b])=>[x+a*s,b*s]);
    poly(shard([[-31,-2],[-9,-9],[-18,-20],[-4,-13],[0,-34],[5,-12],[24,-24],[13,-7],[34,-3],[9,-1],[-13,-1]]),'#dca465',(1-q)*.94);
    poly(shard([[-14,-3],[-4,-7],[0,-22],[3,-7],[13,-12],[7,-5],[18,-3],[7,0],[-7,0]]),'#fff2cb',(1-q)*.97);
   }
   for(let i=0;i<10;i++){
    const side=i%2===0?-1:1,n=((i*5)%9)/9,q=Math.max(0,life-i*6)/246;
    if(life<i*6||q>=1)continue;
    const dx=side*(8+n*16+q*(33+n*36)),dy=-(2+n*9+Math.sin(Math.PI*q)*(5+n*10)),d=2+((i*3)%5);
    poly([[x+dx-d,dy+1],[x+dx-d*.5,dy-2],[x+dx+d*.5,dy-2],[x+dx+d,dy+1],[x+dx+d*.4,dy+3],[x+dx-d*.45,dy+3]],i%4===0?'#d1b28b':'#8e775e',.63*(1-q));
   }
  }
  ctx.restore();
 }
 const api=Object.freeze({durations,HIT_FRAME,elapsed,fit,cell,offset,impact,drawTrail});
 root.NoctarisPaladinJump=api;if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof globalThis==='undefined'?window:globalThis);
