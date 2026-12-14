/* Private campaign pilot: four independently repeatable pixel layers. */
(function(root){
 'use strict';
 const width=960,height=400,groundY=311,asset='assets/backgrounds/greenwood-edge-parallax/forest-edge-';
 const specs=Object.freeze([['sky',.17],['mountains',.32],['pines',.57],['ground',1]]);
 let layers=null,promise=null;
 function warm(){
  if(!promise){
   // A bad opt-in art asset falls back to the existing arena; never partially paint.
   const item=Promise.all(specs.map(async ([name,rate])=>{
    const im=new Image();im.src=asset+name+'.webp';await im.decode();
    if(im.naturalWidth!==width||im.naturalHeight!==height)throw Error('Incorrect Forest Edge tile');
    return {im,rate};
   })).catch(()=>null);
   let timeout;const deadline=new Promise(resolve=>{timeout=setTimeout(()=>resolve(null),2400);});
   promise=Promise.race([item,deadline]).then(result=>{clearTimeout(timeout);layers=result;return !!layers;});
  }
  return promise;
 }
 const modulo=(value,period)=>((value%period)+period)%period;
 function draw(c,W,H,ground,walk,motion=true){
  if(!layers||!(W>0&&H>0&&ground>0))return false;
  const scale=H/height;
  const tileW=Math.max(1,Math.round(width*scale)),tileH=Math.round(height*scale);
  const y=Math.round(ground-groundY*scale);
  c.save();
  c.imageSmoothingEnabled=false;
  c.fillStyle='#25211d';
  c.fillRect(-24,0,W+48,H);
  for(const [index,{im,rate}] of layers.entries()){
   const scroll=motion&&Number.isFinite(walk)?walk:0;
   let x=-modulo(Math.round(scroll*rate),tileW);
   while(x>-24)x-=tileW;
   for(;x<W+24;x+=tileW){
    c.drawImage(im,x,y,tileW,tileH);
    // Keep the hoof baseline exact even on short landscape screens; extend only
    // the outer sky/soil edge, never stretch the scene or introduce a clear band.
    if(index===0&&y>0)c.drawImage(im,0,0,width,1,x,0,tileW,y);
    if(index===layers.length-1&&y+tileH<H)c.drawImage(im,0,height-1,width,1,x,y+tileH,tileW,H-y-tileH);
   }
  }
  c.restore();
  return true;
 }
 root.NoctarisForestEdgeParallax={warm,draw,ready:()=>!!layers};
})(globalThis);
