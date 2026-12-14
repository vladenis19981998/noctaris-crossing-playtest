/* Independent detailed road materials; all camera coordinates stay in the route. */
(() => {
 'use strict';
 const groups={
  woodland:['raven-road','raven-village','forest-edge','grove','g1','g2','g4','g6','prologue'],
  settlement:['crossing','village','outpost','settlement','g5','ember-hold'],
  ruins:['ruins','keep','causeway','g3','g7','watchtower','storm-gate','altar','raven-cemetery','raven-hospital','raven-wards','raven-chapel','raven-bridge'],
  marsh:['fen','heart','eel-bank','reed-bend','bell-reach'],
  boardwalk:['lantern-rack','rope-sheds','ferry-ruins','sunken-rafts','reed-base'],
  snow:['frost-entry','ice-lake'],
  fortress:['casemates','black-alder-manor','old-mine']
 };
 const type=new Map(Object.entries(groups).flatMap(([kind,keys])=>keys.map(key=>[key,kind])));
 const loaded=new Map(),pending=new Map();
 function warm(key){
  const n=type.get(key);if(!n)return Promise.resolve(false);
  if(!pending.has(n)){
   const image=new Image();image.src='assets/location-roads-v1/'+n+'.webp';
   const task=image.decode().then(()=>{
    if(image.naturalWidth!==1728||image.naturalHeight!==300)throw Error('Incorrect ground atlas format');
    loaded.set(n,image);return true;
   }).catch(()=>false);
   pending.set(n,task);
  }
  return pending.get(n);
 }
 function draw(c,key,W,H,line,offset){
  const img=loaded.get(type.get(key));
  if(!img||![W,H,line,offset].every(Number.isFinite)||W<=0||line<0||line>=H)return false;
  const tile=Math.max(1,Math.round(img.naturalWidth*H/600)),x=-Math.round(offset);
  c.save();
  c.imageSmoothingEnabled=false;
  // Mirror the same boundary texels rather than snapping between unrelated cuts.
  for(let i=Math.floor(-x/tile);i*tile+x<W;i++){
   const left=x+i*tile;c.save();
   if(i%2){c.translate(left+tile,0);c.scale(-1,1);}
   c.drawImage(img,i%2?0:left,line,tile,H-line);
   c.restore();
  }
  c.restore();return true;
 }
 window.NoctarisRoadSurfaces={warm,draw,material:key=>type.get(key)};
})();
/* Location routes: fixed strips, native world transitions, campaign deployment. */
(() => {
 'use strict';
 if(new URLSearchParams(location.search).get('noctarisRouteStage')!=='1')return;
 const themes=new Set(['forest-edge','crossing','ruins','grove','village','outpost','keep','causeway','fen','settlement','altar','heart','frost-entry','ice-lake','old-mine','watchtower','storm-gate','casemates','black-alder-manor','g1','g2','g3','g4','g5','g6','g7','eel-bank','reed-bend','bell-reach','lantern-rack','rope-sheds','ferry-ruins','sunken-rafts','raven-road','raven-cemetery','raven-hospital','raven-wards','raven-chapel','raven-village','raven-bridge']);
 // The authored scenery keeps its original size. The walkable foreground
 // has its own distance, so eight encounters can fit without shrinking each walk.
 const ROAD_STRETCH=1.75, BASELINE=311;
 const images=new Map();let image=null,routeTheme=null,owner=null,cam=0,walk=null,edgeArrivals=0,prepareSerial=0;const journal=[];
 // Use a single world-fixed plate. Retain the existing foreground and sky;
 // the depth pass enriches the midground without covering near scenery.
 const params=new URLSearchParams(location.search);
 const requestedDepth=params.get('noctarisRichDepth');
 const groveStyle=params.get('noctarisDenseGrove')??(requestedDepth==='all'?'2':null);
 const depthKeys=new Set(['frost-entry','fen','forest-edge','g2','g6']);
 const wantsDepth=key=>key==='grove'?['1','2'].includes(groveStyle):(depthKeys.has(key)||Object.hasOwn(richProfiles,key))&&(requestedDepth==='all'||requestedDepth===key);
 // Profiles are opt-in art only. Each is calibrated to its own world coordinates.
 const richProfiles={
  'rope-sheds':{asset:'rope-sheds-detail-v4',tiles:[[0,46,1340,217],[1200,42,1425,220,true],[2455,44,1380,219]],softJoin:138,mode:'marsh',cleanSky:54,cutoff:219,bottomFeather:62,strength:.94,anchors:[[1570,430]]},
  ruins:{asset:'ruins-detail-v4',tiles:[[0,55,1340,256],[1230,45,1390,266,true],[2510,49,1320,262]],softJoin:105,mode:'stone',crop:.90,strength:.98,anchors:[[166,166],[850,160],[1900,180],[2780,170],[3540,160]]},
 };
 async function buildRichDepth(base,profile){
  const source=new Image();source.src='assets/location-routes/'+profile.asset+'.webp';await source.decode();
  const layer=document.createElement('canvas'),out=document.createElement('canvas');
  const w=base.naturalWidth,h=311;
  layer.width=out.width=w;layer.height=out.height=h;
  const c=layer.getContext('2d',{willReadFrequently:true}),r=out.getContext('2d',{willReadFrequently:true});
  c.imageSmoothingEnabled=false;
  for(const [x,y,tw,th,flip] of profile.tiles){
   const tile=document.createElement('canvas');tile.width=tw;tile.height=th;
   const t=tile.getContext('2d');t.imageSmoothingEnabled=false;
   if(flip){t.translate(tw,0);t.scale(-1,1);}
   const crop=Math.round(source.naturalHeight*(profile.crop||1));
   t.drawImage(source,0,0,source.naturalWidth,crop,0,0,tw,th);
   t.setTransform(1,0,0,1,0,0);
   if(x>0&&profile.softJoin){
    const seam=t.createLinearGradient(0,0,profile.softJoin,0);seam.addColorStop(0,'transparent');seam.addColorStop(1,'#000');
    t.globalCompositeOperation='destination-in';t.fillStyle=seam;t.fillRect(0,0,tw,th);
   }
   c.drawImage(tile,x,y);
  }
  r.drawImage(base,0,0,w,h,0,0,w,h);
  const old=r.getImageData(0,0,w,h), ink=c.getImageData(0,0,w,h), b=old.data, a=ink.data;
  const clamp=n=>Math.min(1,Math.max(0,n));
  for(let py=0;py<h;py++)for(let px=0;px<w;px++){
   const i=(py*w+px)*4,red=b[i],green=b[i+1],blue=b[i+2];
   const tone=profile.mode==='stone'
     ?clamp((green-61)/43)*clamp((57-(Math.max(red,green,blue)-Math.min(red,green,blue)))/35)
     :profile.mode==='marsh'?clamp((green-56)/50)*clamp((68-(Math.max(red,green,blue)-Math.min(red,green,blue)))/40):clamp((green-68)/48)*clamp((blue-red+16)/24);
   let anchor=1;
   if(py>138&&profile.anchors)for(const [x,r] of profile.anchors)anchor*=1-.76*clamp((r-Math.abs(px-x))/50)*clamp((py-138)/95);
   const fade=clamp(((profile.cutoff??311)-py)/(profile.bottomFeather||16));
   const calm=tone*fade*fade*(3-2*fade)*anchor;
   const sky=clamp((py-(profile.cleanSky??65))/35);
   const alpha=calm*sky*a[i+3]/255*profile.strength;
   if(alpha<.024)continue;
   for(let c=0;c<3;c++)b[i+c]=Math.round(b[i+c]*(1-alpha)+a[i+c]*alpha);
  }
  r.putImageData(old,0,0);
  return out;
 }
 const richPanoramas=new Set(['frost-entry','fen','crossing','keep','outpost','village','settlement','causeway','g1','g3','g4','g5','g7','altar','heart','casemates','black-alder-manor','ice-lake','old-mine','watchtower','storm-gate','eel-bank','reed-bend','bell-reach','lantern-rack','ferry-ruins','sunken-rafts']);
 const baked=new Map();
 function getBaked(base,key){
  if(!richPanoramas.has(key)||(requestedDepth!=='all'&&requestedDepth!==key))return Promise.resolve(null);
  if(!baked.has(key)){
   const art=new Image();art.src='assets/location-routes/detailed/'+key+'.webp';
   baked.set(key,art.decode().then(()=>art.naturalWidth===base.naturalWidth&&art.naturalHeight===base.naturalHeight?art:null).catch(()=>null));
  }
  return baked.get(key);
 }
 let depth=null;const depthPromises=new Map();
 async function buildDepth(base,key){
  if(Object.hasOwn(richProfiles,key)){
   if(!depthPromises.has(key))depthPromises.set(key,buildRichDepth(base,richProfiles[key]).catch(()=>null));
   return depthPromises.get(key);
  }
  const frost=key==='frost-entry',fen=key==='fen',wood=key==='grove'&&groveStyle==='2',edge=key==='forest-edge',brush=key==='g2',camp=key==='g6';
  if(!depthPromises.has(key)){
   const foliage=new Image();foliage.src='assets/location-routes/'+(frost?'frost-depth-v2':fen?'fen-depth-v2':wood?'grove-wood-interior-v3':edge?'edge-wood-interior-v3':brush?'g2-wood-interior-v3':camp?'g6-wood-interior-v3':'grove-depth-v2')+'.webp';
   depthPromises.set(key,foliage.decode().then(()=>{
    const layer=document.createElement('canvas'),out=document.createElement('canvas');
    const w=base.naturalWidth,h=311;
    layer.width=out.width=w;layer.height=out.height=h;
    const c=layer.getContext('2d',{willReadFrequently:true}),r=out.getContext('2d',{willReadFrequently:true});
    c.imageSmoothingEnabled=false;
    const paint=(x,y,ww,hh,flip=false)=>{
     if(edge||wood||brush||camp){
      const tile=document.createElement('canvas');tile.width=ww;tile.height=hh;
      const t=tile.getContext('2d');t.imageSmoothingEnabled=false;
      t.save();if(flip){t.translate(ww,0);t.scale(-1,1);}
      t.drawImage(foliage,0,0,foliage.naturalWidth,Math.round(foliage.naturalHeight*(edge?.576:1)),0,0,ww,hh);
      t.restore();
      if(x>500){
       const overlap=brush?(x===1200?50:60):camp?(x===1160?70:80):wood?68:72;
       const seam=t.createLinearGradient(0,0,overlap,0);seam.addColorStop(0,'transparent');seam.addColorStop(1,'#000');
       t.globalCompositeOperation='destination-in';t.fillStyle=seam;t.fillRect(0,0,ww,hh);
      }
      c.drawImage(tile,x,y);return;
     }
     c.save();
     if(flip){c.translate(x+ww,0);c.scale(-1,1);x=0;}
     c.drawImage(foliage,x,y,ww,hh);
     c.restore();
    };
    if(frost){
     paint(-128,85,1380,226);paint(1060,61,1430,247,true);paint(2310,76,1510,233);
    }else if(fen){
     paint(-170,72,1270,247);paint(840,92,1180,225,true);
     paint(1820,65,1280,257);paint(2860,83,1050,235,true);
    }else if(edge){
     paint(350,0,1240,311);paint(1498,0,1230,311,true);paint(2636,0,1220,311);
    }else if(camp){
     paint(-100,0,1330,311);paint(1160,0,1410,311);paint(2490,0,1390,311,true);
    }else if(brush){
     paint(-100,0,1350,311);paint(1200,0,1350,311,true);paint(2490,0,1380,311);
    }else if(wood){
     paint(-120,0,1330,311);paint(1140,0,1400,311,true);paint(2470,0,1380,311);
    }else{
     paint(-125,-64,1040,372);paint(620,-24,1120,333,true);
     paint(1470,-57,1160,363);paint(2300,-45,1110,354,true);paint(3120,-54,970,363);
    }
    r.drawImage(base,0,0,w,h,0,0,w,h);
    const old=r.getImageData(0,0,w,h), ink=c.getImageData(0,0,w,h), b=old.data, a=ink.data;
    const clamp=n=>Math.min(1,Math.max(0,n));
    for(let py=0;py<h;py++)for(let px=0;px<w;px++){
     const i=(py*w+px)*4,g=b[i+1],red=b[i],blue=b[i+2];
     const mist=camp?clamp((g-68)/48)*clamp((blue-red+35)/33)*clamp((311-py)/20)*(1-.72*clamp((330-Math.abs(px-1655))/250)*clamp((py-146)/85)):brush?clamp((g-72)/45)*clamp((blue-red+11)/18)*clamp((311-py)/20):edge?clamp((g-78)/40)*Math.max(clamp((blue-red+11)/18),clamp((red-128)/45)*clamp((35-(g-red))/22))*clamp((px-480)/410)*clamp((311-py)/20):wood?clamp((g-73)/40)*clamp((g-red-5)/16)*clamp((blue-red+13)/18)*clamp((311-py)/23):fen?clamp((g-40)/18)*clamp((blue-red-8)/17)*clamp((py-75)/42)*clamp((300-py)/27)*clamp((Math.abs(px-1730)-145)/135):frost?clamp((g-61)/40)*clamp((blue-red-8)/25)*clamp((py-153)/39)*clamp((298-py)/40):clamp((g-87)/37)*clamp((g-red-5)/16)*clamp((blue-red+13)/18)*clamp((py-55)/48)*clamp((310-py)/20);
     const alpha=mist*a[i+3]/255*(fen?.82:frost?.88:.95);
     if(alpha<.025)continue;
     // Keep the new clusters subdued relative to the near oak shapes.
     b[i]=Math.round(red*(1-alpha)+a[i]*alpha*(wood||edge?1.02:frost?.88:.94));
     b[i+1]=Math.round(g*(1-alpha)+(a[i+1]*(wood||edge?1.02:fen?.96:frost?.91:.83)+(frost||fen||wood||edge?0:11))*alpha);
     b[i+2]=Math.round(blue*(1-alpha)+(a[i+2]*(edge?1.07:wood?.94:fen?1.06:frost?.98:.75)+(frost||fen||wood||edge?0:10))*alpha);
    }
    r.putImageData(old,0,0);
    return out;
   }).catch(()=>null));
  }
  return depthPromises.get(key);
 }

 function prepare(key){
  const serial=++prepareSerial;
  if(!themes.has(key)){image=null;depth=null;return Promise.resolve(false);}
  const detail=window.NoctarisRoadSurfaces.warm(key);
  if(!images.has(key)){
   const asset=new Image();asset.src='assets/location-routes/'+(key==='raven-hospital'?'raven-church':key)+'.webp';
   images.set(key,asset.decode().then(()=>asset).catch(()=>null));
  }
  return images.get(key).then(async asset=>{const full=asset?await getBaked(asset,key):null;const richer=full||(asset&&wantsDepth(key)?await buildDepth(asset,key):null);if(asset){let timer;await Promise.race([detail,new Promise(ok=>{timer=setTimeout(ok,1400);})]);clearTimeout(timer);}if(serial!==prepareSerial)return false;image=full||asset;routeTheme=key;depth=richer;return !!asset;});
 }
 function start(instance,checkpoint=0){owner=instance;cam=Math.max(0,Math.min(checkpoint,image?.naturalWidth-980||0)*ROAD_STRETCH);walk=null;edgeArrivals=0;journal.length=0;}
 function begin(instance,view,actor,objects,arrive,{x=.30,distance=290,first=false,windowStart=0,windowEnd=Infinity,allowHold=false,remainingLegs=1}={}){
  if(owner!==instance||walk||!image?.naturalWidth||!(view>0)||!actor)return false;
  const from=actor.x;
  const high=Math.max(cam,(Math.min(image.naturalWidth,windowEnd)-view-2)*ROAD_STRETCH);
  // Do not pull a hero who just looted on the right back to the left
  // third of the screen over a finite road. Keep space ahead for the spawn.
  const preferred=first?x:Math.max(x,.41,Math.min(.55,from-.12));
  // If a wide viewport consumes more of the tail, keep the hero closer to the
  // next in-frame interaction rather than moving the hero backwards in world space.
  const remaining=high-cam;
  const tailStep=allowHold&&!first&&remaining<100?Math.min(.56,from+(100-remaining)/view):preferred;
  const cemetery=routeTheme?.startsWith('raven-');
  const keep=cemetery?Math.min(remaining,Math.max(0,remainingLegs-2)*108):0;
  const to=Math.max(.08,Math.min(cemetery?.69:.64,Math.max(preferred,tailStep,from-(remaining-keep-(cemetery?90:16))/view)));
  // Reserve road for the remaining encounters and events instead of spending
  // all the available camera motion on the first few legs of a long route.
  const share=remaining/Math.max(1,remainingLegs);
  const targetDistance=Math.min(distance,share);
  // Budget the actual distance walked, not the camera shift: after looting,
  // the camera must first catch up to the hero at the right of the screen.
  const recenter=(from-to)*view;
  // This route ends at a landmark. Deliberately pan on every leg, including
  // the last walk to the book, even when corpse collection left the hero on the left.
  const cemeteryPan=cemetery?
    Math.max(remaining/Math.max(1,remainingLegs-1),recenter+Math.min(102,share*.63)):0;
  const desired=Math.max(windowStart*ROAD_STRETCH,cam+Math.max(cemeteryPan,Math.max(0,Math.min(share,targetDistance+recenter))));
  const end=Math.min(high-keep,desired);
  const travel=end-cam+(to-from)*view;
  if(travel<4&&(!allowHold||first))return false;
  const targets=objects.filter(o=>Number.isFinite(o?.x)).map(o=>({object:o,x:o.x,hasTarget:Number.isFinite(o.targetX)}));
  const move=travel>=4?Math.min(5000,Math.max(420,travel*5.7)):0;
  const walkingMs=first?Math.max(1600,move):move;
  const lead=first?0:move?300:980,settle=first?0:220;
  walk={startCam:cam,end:move?end:cam,actor,arrive,view,from,to:move?to:from,targets,first,time:0,lead,move:walkingMs,settle,duration:lead+walkingMs+settle};
  return true;
 }
 function tick(dt,instance,alive,step){
  if(!walk)return false;
  if(owner!==instance||!alive){walk=null;return false;}
  const w=walk;w.time=Math.min(w.duration,w.time+Math.max(0,Math.min(dt,60)));
  const u=w.move?Math.max(0,Math.min(1,(w.time-w.lead)/w.move)):0;
  // A mostly even walking speed, with gentle starts and stops.
  const t=u*.72+u*u*(3-u*2)*.28;
  cam=w.startCam+(w.end-w.startCam)*t;
  w.actor.x=w.actor.targetX=w.from+(w.to-w.from)*t;
  for(const a of w.targets){
   a.object.x=a.x-(cam-w.startCam)/w.view;
   if(a.hasTarget)a.object.targetX=a.object.x;
  }
  if(w.time>=w.duration){journal.push({from:w.startCam,to:cam,first:w.first,distance:cam-w.startCam+(w.actor.x-w.from)*w.view});walk=null;w.arrive();}
  else step(w.move>0&&w.time>=w.lead&&u<1,t);
  return true;
 }
 function projectedCamera(W,H,position=cam){
  return Math.round(position*H/400);
 }
 function pin(instance,fraction,W,H,{atArrival=false}={}){
  if(instance!==owner||!image?.naturalWidth||!(H>0))return null;
  return (projectedCamera(W,H,atArrival&&walk?walk.end:cam)+W*fraction)*400/H;
 }
 function offset(instance,worldX,fraction,W,H){
  if(instance!==owner||!image?.naturalWidth||!Number.isFinite(worldX)||!(H>0))return 0;
  return worldX*H/400-projectedCamera(W,H)-W*fraction;
 }
 function drawRoad(c,W,H,line,source){
  const tile=Math.max(1,Math.ceil(image.naturalWidth*H/400));
  const x=-projectedCamera(W,H);
  // Continue the road texture at its own scale. Reverse alternate strips
  // so their outermost texels meet; landmarks live only on the backdrop.
  for(let i=Math.floor(-x/tile);i*tile+x<W;i++){
   const left=x+i*tile;
   if(i%2){c.save();c.translate(left+tile,0);c.scale(-1,1);}
   c.drawImage(source,0,BASELINE,image.naturalWidth,image.naturalHeight-BASELINE,i%2?0:left,line,tile,H-line);
   if(i%2)c.restore();
  }
 }
 // Grading is painted on the world, not on the actors or combat UI.
 // Distinct profiles keep lanterns warm and let the church stay darker than the village.
 const ravenNight={
  'raven-road':     {top:.64,mid:.43,floor:.22,rgb:'47,62,81',mist:.18,base:.78},
  'raven-village':  {top:.68,mid:.32,floor:.17,rgb:'48,54,76',mist:.12,base:.83},
  'raven-cemetery': {top:.59,mid:.37,floor:.21,rgb:'41,57,72',mist:.23,base:.80},
  'raven-chapel':   {top:.52,mid:.26,floor:.18,rgb:'40,53,78',mist:.16,base:.73},
  'raven-hospital': {top:.28,mid:.13,floor:.11,rgb:'36,48,70',mist:.11,base:.81},
  'raven-wards':    {top:.36,mid:.21,floor:.15,rgb:'35,49,59',mist:.09,base:.77},
  'raven-bridge':   {top:.53,mid:.34,floor:.19,rgb:'42,55,77',mist:.22,base:.82}
 };
 function paintRavenNight(c,key,W,H,line,skyX){
  const n=ravenNight[key];if(!n||!(line>0))return;
  const night=c.createLinearGradient(0,0,0,H);
  night.addColorStop(0,'rgba('+n.rgb+','+n.top+')');
  night.addColorStop(Math.min(.64,line/H*.69),'rgba('+n.rgb+','+n.mid+')');
  night.addColorStop(Math.min(.90,line/H),'rgba('+n.rgb+','+n.floor+')');
  night.addColorStop(1,'rgba('+n.rgb+','+Math.min(.62,n.floor+.22)+')');
  c.globalCompositeOperation='multiply';c.fillStyle=night;c.fillRect(0,0,W,H);
  c.globalCompositeOperation='source-over';
  const unit=Math.max(200,H*.77), fogY=line*n.base;
  // Low pockets of fog, anchored to the panorama, never to the moving fighters.
  const pan=-skyX, spacing=unit*1.44;
  for(let i=Math.floor((pan-unit)/spacing);i*spacing-pan<W+unit;i++){
   const x=i*spacing-pan+unit*.25, y=fogY+(i%2?H*.042:0), radius=unit*.86;
   c.save();c.translate(x,y);c.scale(1,.17);
   const blur=c.createRadialGradient(0,0,2,0,0,radius);
   blur.addColorStop(0,'rgba(108,136,157,'+n.mist+')');
   blur.addColorStop(.52,'rgba(100,127,148,'+(n.mist*.46)+')');
   blur.addColorStop(1,'rgba(83,107,130,0)');
   c.fillStyle=blur;c.fillRect(-radius,-radius,2*radius,2*radius);c.restore();
  }
 }
 function draw(c,W,H,ground,game){
  if(game!==owner||!image?.naturalWidth)return false;
  const w=Math.ceil(image.naturalWidth*H/400),x=-Math.min(Math.max(0,w-W),projectedCamera(W,H,cam/ROAD_STRETCH));
  const line=Math.round(ground);
  c.save();
  c.imageSmoothingEnabled=false;
  // Anchor the floor but show the entire sky; never stretch a single bottom row.
  c.drawImage(depth||image,0,0,image.naturalWidth,BASELINE,x,0,w,line);
  // Paint slightly more of the road behind the grove camp. The gameplay
  // ground line, world coordinates, camera and hero baseline are unchanged.
  const backEdge=routeTheme==='grove'?line-Math.min(10,Math.round(H*.018)):line;
  // A bridge's rail and arches share the same horizontal world offset.
  if(routeTheme==='raven-bridge')c.drawImage(image,0,BASELINE,image.naturalWidth,image.naturalHeight-BASELINE,x,line,w,H-line);
  else drawRoad(c,W,H,backEdge,image);
  // Cemetery foreground is painted within the panorama: don't overlay another road.
  if(!routeTheme.startsWith('raven-'))window.NoctarisRoadSurfaces.draw(c,routeTheme,W,H,backEdge,projectedCamera(W,H));
  else paintRavenNight(c,routeTheme,W,H,line,x);
  c.restore();return true;
 }
 window.NoctarisLocationRoute={prepare,start,begin,tick,pin,offset,draw,busy:instance=>owner===instance&&!!walk,active:game=>game===owner&&!!image?.naturalWidth,
  material:instance=>instance===owner?window.NoctarisRoadSurfaces.material(routeTheme):null,
  inspect:()=>({cam,walk:!!walk,edgeArrivals,journal:[...journal],background:image?.currentSrc,depth:!!depth})};
})();
