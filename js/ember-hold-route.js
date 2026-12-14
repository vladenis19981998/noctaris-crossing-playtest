(() => {
 'use strict';
 if(new URLSearchParams(location.search).get('locationHub')!=='ember-hold'||window.parent===window)return;
 const WORLD=3776,HEIGHT=400,FLOOR=311,FORGE=1813,END=3340;
 const backdrop=new Image();backdrop.src='assets/location-routes/ember-hold.webp';
 const img=(name)=>{const a=new Image();a.src='assets/location-routes/'+name+'.webp';return a;};
 const sources=['left','forge','right'].map(k=>img('ember-'+k+'-v5'));
 const native={village:img('ember-hold-original'),ridge:img('ridge-distant'),pines:img('frost-entry-middle'),terrace:img('watchtower-middle')};
 const vista=document.createElement('canvas');vista.width=WORLD;vista.height=HEIGHT;
 let panorama,layout;
 function layer(w,h){const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;return canvas;}
 function maskRamp(pc,width,height,left,right){
  if(!left&&!right)return;
  pc.globalCompositeOperation='destination-in';
  const g=pc.createLinearGradient(0,0,width,0);
  g.addColorStop(0,left?'transparent':'black');
  if(left)g.addColorStop(left/width,'black');
  if(right)g.addColorStop(1-right/width,'black');
  g.addColorStop(1,right?'transparent':'black');
  pc.fillStyle=g;pc.fillRect(0,0,width,height);
 }
 function composePanels(target){
  const xs=[0,1216,2448], joins=[0,112,96];
  for(let i=0;i<3;i++){
   const pic=sources[i];const [top,bottom]=sourceCrops[i];
   const patch=layer(1328,318),pc=patch.getContext('2d');pc.imageSmoothingEnabled=false;
   const sy=Math.round(pic.naturalHeight*top),sh=Math.round(pic.naturalHeight*(bottom-top));
   if(i===0){
    // Leave the entire first cottage and fir group in the narrow starting view.
    // Only the empty valley at the right of that panel spans the extra lead-in.
    const snowyEdge=Math.round(pic.naturalWidth*.86), firstSpan=835;
    pc.drawImage(pic,0,sy,snowyEdge,sh,0,0,firstSpan,318);
    pc.drawImage(pic,snowyEdge,sy,pic.naturalWidth-snowyEdge,sh,firstSpan,0,1328-firstSpan,318);
   }else if(i===1){
    const l=Math.round(pic.naturalWidth*.10), r=Math.round(pic.naturalWidth*.865);
    const start=290,stop=1078;
    pc.drawImage(pic,0,sy,l,sh,0,0,start,318);
    pc.drawImage(pic,l,sy,r-l,sh,start,0,stop-start,318);
    pc.drawImage(pic,r,sy,pic.naturalWidth-r,sh,stop,0,1328-stop,318);
   }else pc.drawImage(pic,0,sy,pic.naturalWidth,sh,0,0,1328,318);
   pc.globalCompositeOperation='destination-in';
   const lower=pc.createLinearGradient(0,296,0,316);
   lower.addColorStop(0,'black');lower.addColorStop(1,'transparent');
   pc.fillStyle=lower;pc.fillRect(0,0,1328,318);
   maskRamp(pc,1328,318,joins[i],0);
   target.drawImage(patch,xs[i],0);
  }
  layout='drawn';
 }
 function composeNative(target){
  const sky=target.createLinearGradient(0,0,0,300);
  sky.addColorStop(0,'#383f65');sky.addColorStop(.42,'#9b6c7f');
  sky.addColorStop(.60,'#b17f89');sky.addColorStop(.82,'#53627b');sky.addColorStop(1,'#465971');
  target.fillStyle=sky;target.fillRect(0,0,WORLD,311);
  const cyan=target.createLinearGradient(0,158,0,307);
  cyan.addColorStop(0,'#6f779000');cyan.addColorStop(.5,'#566782');cyan.addColorStop(1,'#526780');
  target.fillStyle=cyan;target.fillRect(0,157,WORLD,154);
  const blit=(asset,x,y,w,h,mirror=false,fades=0)=>{
   const c=layer(w,h),p=c.getContext('2d');p.imageSmoothingEnabled=false;
   if(mirror){p.translate(w,0);p.scale(-1,1);}
   p.drawImage(asset,0,0,w,h);p.setTransform(1,0,0,1,0,0);
   maskRamp(p,w,h,fades,fades);target.drawImage(c,x,y);
  };
  // Only low distant geography may extend through a seam. Tall objects are a separate layer.
  blit(native.ridge,-200,14,1540,428,false,190);
  blit(native.ridge,948,26,1570,430,true,230);
  blit(native.ridge,2100,10,1600,430,false,260);
  blit(native.ridge,3380,24,950,394,true,180);
  blit(native.terrace,1265,43,850,373,true,95);
  blit(native.terrace,2680,54,850,355,false,95);
  blit(native.pines,35,28,720,400,false,80);
  blit(native.pines,882,52,595,355,true,72);
  blit(native.pines,2140,29,640,390,true,80);
  blit(native.pines,3085,35,670,380,false,79);
  // Houses come from the complete interior of the source image, never its sliced right edge.
  const cottage=[[706,618],[710,517],[741,440],[776,372],[785,320],[816,301],[861,289],[869,204],[926,207],[939,249],[1005,217],[1054,228],[1095,291],[1126,351],[1165,427],[1194,461],[1202,562],[1160,617],[792,628]];
  const annex=[[1101,619],[1102,495],[1134,399],[1161,347],[1174,293],[1221,296],[1229,323],[1275,317],[1316,379],[1358,424],[1370,501],[1385,558],[1347,612],[1263,624]];
  const forge=[[5,628],[5,533],[7,474],[14,412],[10,364],[57,326],[119,311],[175,294],[206,266],[196,135],[325,133],[337,202],[406,174],[486,158],[529,171],[568,213],[624,284],[686,342],[751,370],[789,392],[805,522],[823,609],[750,634],[600,640],[223,636]];
  const structure=(shape,x,foot,scale,flip=false)=>{
   const x0=Math.max(0,Math.min(...shape.map(p=>p[0]))-10),y0=Math.max(0,Math.min(...shape.map(p=>p[1]))-10);
   const w=Math.min(native.village.naturalWidth-x0,Math.max(...shape.map(p=>p[0]))-x0+11);
   const h=Math.min(native.village.naturalHeight-y0,Math.max(...shape.map(p=>p[1]))-y0+11);
   const L=layer(w,h),c=L.getContext('2d'),cut=layer(w,h),m=cut.getContext('2d');
   c.drawImage(native.village,x0,y0,w,h,0,0,w,h);
   m.translate(-x0,-y0);m.filter='blur(7px)';m.beginPath();
   shape.forEach(([px,py],i)=>i?m.lineTo(px,py):m.moveTo(px,py));m.closePath();m.fill();
   c.globalCompositeOperation='destination-in';c.drawImage(cut,0,0);
   const tw=Math.round(w*scale),th=Math.round(h*scale);
   target.save();if(flip){target.translate(x+tw,0);target.scale(-1,1);x=0;}
   target.drawImage(L,x,foot-th,tw,th);target.restore();
  };
  structure(cottage,504,307,.51);
  structure(annex,1230,294,.43,true);
  structure(forge,1535,307,.55);
  structure(cottage,2470,306,.57,true);
  structure(annex,2920,300,.48);
  // Preserve the exact existing walk lane; soften only its transition from background snow.
  const strip=layer(WORLD,HEIGHT),g=strip.getContext('2d');
  g.drawImage(backdrop,0,0);
  g.globalCompositeOperation='destination-in';
  const fade=g.createLinearGradient(0,289,0,311);fade.addColorStop(0,'transparent');fade.addColorStop(1,'black');
  g.fillStyle=fade;g.fillRect(0,0,WORLD,HEIGHT);target.drawImage(strip,0,0);
  layout='native-uncut';
 }
 function compose(drawn){
  const target=vista.getContext('2d');target.imageSmoothingEnabled=false;
  target.drawImage(backdrop,0,0);
  if(drawn)composePanels(target);else composeNative(target);
  panorama=vista;
 }
 const sourceCrops=[[0,.80],[0,.74],[0,.80]];
 let ready=Promise.all([Promise.all([
  backdrop.decode(),...Object.values(native).map(p=>p.decode()),
  Promise.all(sources.map(p=>p.decode())).then(()=>true).catch(()=>false)
 ]).then(all=>compose(all.at(-1))),import('./ridge-rules.mjs').then(r=>{
    const route=r.NODES.find(n=>n.id==='ember-hold');if(!route?.hub||route.intro.length!==2)throw Error('Missing native hub dialogue');return route.intro;
 })]);
 let binding,script,phase='boot',heroX=350,cam=0,held=false,wasWalking=false,tickCount=0,shown=[],trace=[];
 let move,talk,panel,speaker,body,portrait,line=0,tag;
 const dims=()=>{const {width,height}=binding.dims(),scale=height/HEIGHT;return {width,scale,view:width/scale};};
 function player(){return binding.state().player;}
 function sync(){const d=dims();const x=(heroX-cam)/d.view;player().x=x;player().targetX=x;}
 function button(id,text){const b=document.createElement('button');b.type='button';b.id=id;b.textContent=text;return b;}
 function renderDialog(){
  const p=script[line];speaker.textContent=p.who;body.textContent=p.text;
  portrait.src='assets/location-routes/'+({'Дорна':'dorna','Торвин':'torvin'}[p.who])+'.png';
  portrait.alt=p.who;shown.push(p.who);
  panel.querySelector('button').textContent=line===script.length-1?'Закончить разговор':'Далее →';
 }
 function display(){
  move.hidden=phase!=='approach'&&phase!=='after';
  move.classList.toggle('moving',!move.hidden&&held);
  talk.hidden=phase!=='forge';
  panel.hidden=phase!=='dialogue';
  tag.textContent=['forge','dialogue'].includes(phase)?'Угольный Очаг · Кузня':'Угольный Очаг';
 }
 function init(api,lines){
  binding=api;script=lines;
  const root=document.createElement('div');root.id='ember-controls';
  const style=document.createElement('style');style.textContent=`
   #ember-controls{position:absolute;inset:0;pointer-events:none;z-index:140;font-family:Georgia,serif;color:#f5e2bd}
   #ember-actions{position:absolute;bottom:15px;left:50%;transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;gap:6px;white-space:nowrap}
   #ember-tag{margin:0;padding:5px 12px;color:#eddfb3;background:#171715df;border:1px solid #ae996e;border-radius:4px;font:bold 12px Georgia,serif}
   #ember-controls button{pointer-events:auto;min-width:110px;min-height:42px;padding:4px 14px;border:1px solid #ad8c52;border-radius:5px;color:#f9e3b4;background:#302819ee;font:bold 14px Georgia,serif;touch-action:none}
   #ember-controls button.moving{background:#554324}#ember-controls [hidden]{display:none!important}
   #ember-dialog{pointer-events:auto;position:absolute;right:5.5%;bottom:84px;width:min(410px,63vw);padding:11px 15px;border:1px solid #ae996e;background:#181612f2;border-radius:6px;box-shadow:0 2px 10px #0006;display:grid;grid-template-columns:52px 1fr;gap:4px 12px;text-align:left}
   #ember-dialog img{width:50px;height:50px;image-rendering:pixelated;object-fit:cover;border:1px solid #a48a61;grid-row:1/3}
   #ember-dialog h2{font-size:15px;margin:2px 0 0;color:#ffdea6}
   #ember-dialog p{font-size:13px;line-height:1.32;margin:0;}
   #ember-dialog button{grid-column:2;justify-self:end;margin-top:3px;min-height:33px;font-size:12px}
   #class-skill-btn,#class-skill-2-btn,#defense-core-btn,#next-btn{visibility:hidden!important}
  `;
  document.head.append(style);
  const a=document.createElement('div');a.id='ember-actions';tag=document.createElement('p');tag.id='ember-tag';
  move=button('ember-forward','Вперёд →');talk=button('ember-talk','Поговорить у кузни');
  a.append(tag,move,talk);
  panel=document.createElement('div');panel.id='ember-dialog';panel.setAttribute('role','dialog');panel.setAttribute('aria-label','Разговор у кузни');
  portrait=document.createElement('img');speaker=document.createElement('h2');body=document.createElement('p');
  const next=button('ember-next','Далее →');panel.append(portrait,speaker,body,next);root.append(a,panel);document.getElementById('canvas-wrap').append(root);
  const press=()=>{if(['approach','after'].includes(phase)){held=true;display();}};
  const release=()=>{held=false;display();};
  move.addEventListener('pointerdown',e=>{move.setPointerCapture?.(e.pointerId);e.preventDefault();press();});
  for(const name of ['pointerup','pointercancel','lostpointercapture'])move.addEventListener(name,release);
  window.addEventListener('keydown',e=>{if(e.code==='ArrowRight'&&['approach','after'].includes(phase)){e.preventDefault();press();}});
  window.addEventListener('keyup',e=>{if(e.code==='ArrowRight')release();});
  talk.onclick=()=>{if(phase!=='forge')return;phase='dialogue';line=0;renderDialog();display();};
  next.onclick=()=>{if(phase!=='dialogue')return;if(line+1<script.length){line++;renderDialog();}else{phase='after';display();}};
  heroX=.38*dims().view;phase='approach';display();sync();binding.idle();
 }
 function tick(dt){
  if(!binding)return;
  if((phase==='approach'||phase==='after')&&held){
   const old=heroX;heroX=Math.min(phase==='approach'?FORGE:END,heroX+Math.min(dt,40)*.258);
   const d=dims(),goal=Math.max(0,Math.min(WORLD-d.view,2630,heroX-d.view*.39));
   if(heroX>old)cam=Math.max(cam,Math.min(goal,cam+Math.min(dt,40)*.33));
   binding.walk();wasWalking=true;sync();
   if(phase==='approach'&&heroX>=FORGE){phase='forge';held=false;wasWalking=false;binding.idle();display();}
   else if(phase==='after'&&heroX>=END){phase='done';held=false;wasWalking=false;binding.idle();display();}
  }else if(wasWalking){binding.idle();wasWalking=false;sync();}
  if(++tickCount%4===0&&trace.length<600)trace.push({phase,heroX,cam});
 }
 window.NoctarisRoadSurfaces?.warm('ember-hold');
 function draw(c,W,H,ground){
   if(!binding)return false;
   const scale=H/HEIGHT,x=-Math.round(cam*scale),w=Math.round(WORLD*scale),g=Math.max(1,Math.min(H-1,Math.round(ground)));
   c.save();c.imageSmoothingEnabled=false;
   // Entire roofline and sky remain in frame on every landscape viewport.
   c.drawImage(panorama,0,0,WORLD,FLOOR,x,0,w,g);
   c.drawImage(panorama,0,FLOOR,WORLD,HEIGHT-FLOOR,x,g,w,H-g);
   window.NoctarisRoadSurfaces?.draw(c,'ember-hold',W,H,g,-x);
   c.restore();return true;
 }
 window.NoctarisEmberHoldRoute={ready,init,tick,draw,inspect:()=>({phase,heroX,cam,shown,trace,loc:'Угольный Очаг',background:backdrop.currentSrc,framing:'full-sky-v5',panels:panorama?3:0,layout})};
})();
