(() => {
 const q=new URLSearchParams(location.search); if(q.get('greenwoodPrologue')!=='1'||(q.get('prologuePanoramaPreview')!=='1'&&q.get('noctarisRouteStage')!=='1'))return;
 const image=new Image();image.src='assets/location-routes/prologue.webp';
 let enriched=null;
 const ready= ['all','prologue'].includes(q.get('noctarisRichDepth'))? (async()=>{
  const hills=new Image();hills.src='assets/location-routes/prologue-valley-detail-v4.webp';
  await Promise.all([image.decode(),hills.decode()]);
  const w=image.naturalWidth,h=image.naturalHeight,base=document.createElement('canvas'),layer=document.createElement('canvas');
  base.width=layer.width=w;base.height=layer.height=h;
  const c=base.getContext('2d',{willReadFrequently:true}),z=layer.getContext('2d',{willReadFrequently:true});
  c.drawImage(image,0,0);z.imageSmoothingEnabled=false;z.drawImage(hills,0,Math.round(hills.naturalHeight*.277),hills.naturalWidth,Math.round(hills.naturalHeight*.565),0,8,w,268);
  const old=c.getImageData(0,0,w,h),src=z.getImageData(0,0,w,h),b=old.data,v=src.data,clamp=x=>Math.max(0,Math.min(x,1));
  for(let py=64;py<285;py++)for(let px=0;px<w;px++){
   const j=(py*w+px)*4,r=b[j],g=b[j+1],bl=b[j+2];
   const ground=clamp((285-py)/42),away=clamp((px-160)/180)*clamp((w-170-px)/180);
   const calm=clamp((g-35)/36)*clamp((bl-r+5)/25);
   const landmarks=[[210,230],[760,220],[1050,215],[2260,300]];
   let preserve=1;for(const [x,radius] of landmarks)preserve*=1-.88*clamp((radius-Math.abs(x-px))/85);
   const a=.87*ground*away*calm*preserve*clamp((py-64)/35)*v[j+3]/255;
   if(a<.025)continue;
   for(let k=0;k<3;k++)b[j+k]=Math.round(b[j+k]*(1-a)+v[j+k]*a);
  }
  c.putImageData(old,0,0);enriched=base;
 })().catch(()=>{}):Promise.resolve();
 let cam=0,ride=null;const traversals=[];
 window.NoctarisRoadSurfaces?.warm('prologue');
 function draw(ctx,w,h,foot){
   if(!image.complete||!image.naturalWidth)return false;
   const sf=h/400,x=-Math.round(cam*sf),ww=Math.round(image.naturalWidth*sf);
   const ground=Math.max(1,Math.min(h-1,Math.round(foot)));
   ctx.save();ctx.imageSmoothingEnabled=false;
   ctx.drawImage(enriched||image,0,0,image.naturalWidth,311,x,0,ww,ground);
   ctx.drawImage(image,0,311,image.naturalWidth,89,x,ground,ww,h-ground);
   window.NoctarisRoadSurfaces?.draw(ctx,'prologue',w,h,ground,-x);
   ctx.restore();return true;
 }
 function begin(stage,w,h,p,advance,objects=[]){
   if(ride||!image.naturalWidth||!w||!['camp','road','road-duel'].includes(stage))return false;
   const view=w/(h/400),duel=stage==='road-duel';
   const dest=Math.min(image.naturalWidth-view,stage==='camp'?743:duel?cam+405:1575);
   ride={stage,p,from:p.x,to:stage==='camp'?.30:duel?p.x:.25,objects:objects.filter(o=>Number.isFinite(o?.x)).map(o=>[o,o.x]),view,fromCam:cam,toCam:Math.max(cam,dest),t:0,ms:stage==='camp'?2750:duel?2830:3200,lead:duel?320:0,settle:duel?200:0,advance};
   return true;
 }
 function tick(dt,valid,step=()=>{}){
   if(!ride)return false;
   if(!valid){ride=null;return false;}
   const o=ride;o.t=Math.min(o.ms,o.t+Math.min(dt,40));
   const u=Math.max(0,Math.min(1,(o.t-o.lead)/(o.ms-o.lead-o.settle))),e=u*u*(3-2*u);
   cam=o.fromCam+(o.toCam-o.fromCam)*e;
   for(const [object,x] of o.objects)object.x=x-(cam-o.fromCam)/o.view;
   o.p.x=o.p.targetX=o.from+(o.to-o.from)*e;
   if(o.t>=o.ms){ride=null;traversals.push({stage:o.stage,from:o.fromCam,to:cam});o.advance();}
   else step(o.t>=o.lead&&u<1);
   return true;
 }
 window.NoctarisPrologueRoute={begin,tick,draw,ready,busy:()=>!!ride,inspect:()=>({cam,walking:!!ride,traversals,background:image.currentSrc,depth:!!enriched})};
})();
