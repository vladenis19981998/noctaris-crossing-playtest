/* World-space pixel sets for the opening of Greenwood. Drawn at native
   resolution and enlarged without interpolation, just like the actors. */
(()=> {
 const W=384,H=192,G=146,sets=new Map();
 function paint(c,points,color){
   c.fillStyle=color;c.beginPath();c.moveTo(...points[0]);points.slice(1).forEach(p=>c.lineTo(...p));c.closePath();c.fill();
 }
 function make(stage){
  const surface=document.createElement('canvas');surface.width=W;surface.height=H;
  const c=surface.getContext('2d'),rect=(x,y,w,h,k)=>{c.fillStyle=k;c.fillRect(x,y,w,h);};
  let seed=873+stage.length;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  for(let y=0;y<91;y+=7)rect(0,y,W,7,['#424a5a','#494f5c','#555966','#64636c','#747071','#827773','#897b72','#9d887a','#a5917e','#a89078','#a49177','#9c8b73','#90836d'][y/7]);
  for(let j=0;j<18;j++){const x=Math.floor(rand()*W),y=Math.floor(rand()*54)+5;rect(x,y,18+Math.floor(rand()*44),2,'#81757770');rect(x+5,y+2,11+Math.floor(rand()*38),2,'#99908448');}
  const ridges=[
   [[0,70],[25,57],[38,58],[67,33],[78,40],[101,24],[119,41],[131,42],[157,69],[176,69],[210,42],[228,29],[247,52],[270,40],[285,52],[304,55],[326,36],[347,41],[384,66]],
   [[0,85],[23,72],[35,69],[56,67],[80,72],[126,51],[157,64],[175,70],[195,84],[230,79],[257,67],[270,69],[314,73],[340,63],[352,68],[384,74]],
   [[0,99],[46,89],[85,89],[128,80],[152,81],[169,85],[204,92],[233,88],[252,84],[282,78],[310,83],[344,88],[384,93]]
  ];
  ridges.forEach((p,i)=>paint(c,[...p,[384,111],[0,111]],['#575b65','#494f59','#414d48'][i]));
  paint(c,[[86,37],[101,24],[119,41],[109,36],[104,39],[98,34],[94,39]],'#8f8c87');
  paint(c,[[213,42],[228,29],[247,52],[237,47],[229,41],[225,45],[224,38]],'#8b8782');
  paint(c,[[315,46],[326,36],[347,41],[335,42],[326,40]],'#777981');
  paint(c,[[0,103],[55,96],[109,93],[153,100],[233,99],[283,92],[318,94],[350,99],[384,94],[384,148],[0,148]],'#5a6246');
  paint(c,[[0,114],[46,108],[107,107],[168,113],[232,108],[278,107],[341,112],[384,106],[384,146],[0,146]],'#657148');
  paint(c,[[0,135],[31,121],[98,115],[166,120],[225,122],[300,115],[351,113],[384,119],[384,192],[0,192]],'#54643b');
  paint(c,[[0,148],[67,139],[138,139],[206,136],[306,138],[384,127],[384,165],[0,164]],'#77684e');
  paint(c,[[0,148],[89,145],[152,145],[214,141],[307,143],[384,131],[384,155],[0,159]],'#8b7757');
  paint(c,[[0,169],[91,164],[167,169],[250,160],[310,157],[384,154],[384,192],[0,192]],'#354831');
  for(let j=0;j<415;j++){
   const x=(rand()*W)|0,y=94+(rand()*98)|0;
   const path=y>=145-x*.025&&y<=164-x*.026;
   rect(x,y,1+(rand()*(path?7:4)|0),1,path?['#9b8360','#695841','#897554','#b09367'][j%4]:['#405332','#617044','#758050','#4b5c38','#434f33'][j%5]);
   if(!path&&j%9===0){rect(x,y-2,1,2,'#697c45');rect(x+2,y-3,1,3,'#778151');}
  }
  function house(x,y,s){
   const b=(a,z,w,h,k)=>rect(x+a*s,y+z*s,w*s,h*s,k);
   b(0,0,15,12,'#35352d');b(1,1,13,9,'#73634c');b(1,9,13,2,'#524537');b(3,3,3,3,'#302b26');b(10,3,2,3,'#c58148');b(7,6,3,5,'#342b26');
   for(let i=0;i<5;i++)b(i-2,-i,19-2*i,1,i%2?'#59463b':'#453b36');
   b(11,-5,2,4,'#50413d');
  }
  if(stage!=='gate'){
   const xs=stage==='camp'?[275,292,310,323,340]:[232,252,282,308,329,353];
   house(xs[1],94,stage==='camp'?0.8:1);
  }
  if(stage==='camp'){
   paint(c,[[8,143],[22,136],[91,136],[102,145],[96,152],[16,151]],'#37422e');
   paint(c,[[13,143],[41,110],[69,111],[96,143]],'#292d26');
   paint(c,[[16,141],[42,112],[67,113],[90,141]],'#928161');
   paint(c,[[17,141],[41,114],[48,141]],'#a89770');
   paint(c,[[46,112],[67,113],[90,141],[53,142]],'#675843');
   paint(c,[[28,141],[41,118],[48,141]],'#352e26');
   for(let i=0;i<17;i++){const x=46+(rand()*37)|0,y=120+(rand()*19)|0;if(x<67+(y-115)*.72&&x>51)rect(x,y,2,1,i%2?'#76664d':'#5d503e');}
   rect(16,141,74,2,'#514738');rect(14,143,3,4,'#c1a17a');rect(93,143,3,4,'#b49573');
   rect(91,145,15,4,'#443424');rect(92,144,14,2,'#78583d');rect(98,143,2,6,'#a28154');
  }
  if(stage==='gate'){
   for(const [x,y,w] of [[45,146,56],[280,147,73]]){
    paint(c,[[x,y],[x+w*.48,y-47],[x+w,y]],'#887652');
    paint(c,[[x+w*.47,y-46],[x+w,y],[x+w*.65,y]],'#605337');
    paint(c,[[x+w*.20,y],[x+w*.43,y-26],[x+w*.53,y]],'#3f3727');
    rect(x,y-2,w,2,'#ac8c55');
   }
  }
  return surface;
 }
 const dir='assets/pixel/prologue/';
 const paths={camp:'adventurer-camp',road:'ambush',gate:'royal-camp',garrett:'garrett',sentry:'loyal-sentry',scout:'loyal-scout',convoy:'royal-convoy',speak:'garrett-talk',sentryIdle:'loyal-sentry-idle',scoutIdle:'loyal-scout-idle'};
 const art=new Map();
 function asset(key){
   if(!art.has(key)){
     const image=new Image();image.src=dir+paths[key]+'.webp?v=2';
     const pending=image.decode().catch(()=>{});
     art.set(key,{image,pending});
   }
   return art.get(key);
 }
 function preload(){
   return Promise.all(['camp','road','gate','garrett','sentry','scout','speak','sentryIdle','scoutIdle'].map(key=>asset(key).pending));
 }
 function loaded(key){
   const {image}=asset(key);return image.complete&&image.naturalWidth?image:null;
 }
 function draw(c,width,height,ground,feet,stage,ms){
   const image=loaded(stage);
   c.save();c.imageSmoothingEnabled=false;
   // Register the horizontal path with the same foot plane as the combat sprites.
   if(image){
     const floor=stage==='road'?.785:stage==='gate'?.755:.785;
     const top=Math.min(0,feet-floor*height);
     const span=Math.max(height-top,(feet-top)/floor);
     c.drawImage(image,-2,Math.round(top),width+4,Math.ceil(span)+1);
     if(stage!=='road'&&ms>0){
       const x=stage==='camp'?.777:.085,y=stage==='camp'?.349:.668;
       const t=ms/140;
       for(let i=0;i<6;i++){
         const phase=((t+i*1.67)%11)/11;
         c.fillStyle='rgba(255,172,78,'+(.82*(1-phase)).toFixed(2)+')';
         c.fillRect(Math.round(width*x+Math.sin(i*2.7+phase)*phase*10),Math.round(top+span*y-phase*19),i%3===0?2:1,1);
       }
     }
   }else{
     if(!sets.has(stage))sets.set(stage,make(stage));
     const sy=Math.max(height/H,(feet+height*.31)/H);
     c.translate(0,Math.round(feet-G*sy));c.scale(width/W,sy);
     c.drawImage(sets.get(stage),0,0);
   }
   c.restore();
 }
 function actor(c,key,x,feet,height,bias=.5,overlay=null,frame=0,count=1){
   const img=loaded(key);if(!img)return false;
   const sprite=overlay&&loaded(overlay);
   const width=img.width/img.height*height;
   const left=Math.round(x-width*bias),top=Math.round(feet-height);
   c.save();c.imageSmoothingEnabled=false;
   c.fillStyle='rgba(15,17,13,.30)';c.beginPath();c.ellipse(Math.round(x),Math.round(feet-1),width*.29,4,0,0,Math.PI*2);c.fill();
   if(sprite&&sprite.width===img.width*count&&sprite.height===img.height){
     c.drawImage(sprite,frame*img.width,0,img.width,img.height,left,top,Math.ceil(width),Math.ceil(height));
   }else c.drawImage(img,left,top,Math.ceil(width),Math.ceil(height));
   c.restore();
   return true;
 }
 function drawGarrison(c,width,height,feet,time=0,speechAt=0){
   const sentry=time&&(time%9100)>7700;
   const scout=time&&((time+3200)%12600)>11200;
   actor(c,'sentry',width*.29,feet-height*.034,height*.305,.5,sentry?'sentryIdle':null);
   actor(c,'scout',width*.50,feet-height*.037,height*.30,.5,scout?'scoutIdle':null);
   const center=width*.81,elapsed=time&&speechAt?time-speechAt:-1;
   let gesture=null;
   if(elapsed>=95&&elapsed<1070)gesture=elapsed<280?0:elapsed<525?1:elapsed<830?2:0;
   if(!actor(c,'garrett',center,feet,Math.round(Math.min(216,height*.488)),.57,gesture!==null?'speak':null,gesture??0,3)){
     guard(c,center,feet,Math.max(1.3,Math.min(3,height/115)));
   }
 }
 // Garret, not an enemy silhouette: blue city guard tabard, grey hair, spear at rest.
 function guard(c,x,y,scale){
  c.save();c.translate(Math.round(x),Math.round(y));c.scale(scale,scale);
  const r=(x,y,w,h,k)=>{c.fillStyle=k;c.fillRect(x,y,w,h)};
  const ink='#24252b';
  r(-10,-2,23,3,'#272d298e');
  r(11,-43,2,43,'#564735');r(12,-42,1,41,'#af9370');r(10,-48,4,7,ink);r(11,-47,2,6,'#a7a9a0');r(12,-45,1,4,'#c6c2ab');
  r(-6,-19,12,16,ink);r(-5,-17,4,12,'#464853');r(2,-17,3,13,'#50515b');r(-7,-6,6,6,ink);r(2,-5,5,5,ink);r(-6,-4,4,2,'#735e4e');r(3,-3,3,1,'#735e4e');
  r(-9,-32,18,14,ink);r(-7,-31,14,12,'#424e66');r(-5,-29,9,9,'#506c98');r(-2,-30,3,8,'#7287a5');r(-8,-20,16,3,'#7c5c42');r(-1,-20,3,2,'#bc9c60');
  r(-11,-31,5,5,'#353a45');r(6,-31,5,5,'#353a45');r(-10,-30,4,2,'#85858a');r(7,-30,3,2,'#777d86');r(-10,-26,3,7,'#555866');r(8,-27,3,6,'#666977');r(10,-25,4,3,'#ab8364');
  r(-5,-43,10,12,ink);r(-4,-42,8,2,'#8b8b83');r(-5,-40,4,5,'#837c72');r(-2,-39,6,6,'#bb9576');r(-2,-38,3,1,'#d7ad89');r(1,-37,2,1,'#554741');r(4,-36,2,2,'#c19773');r(-2,-34,6,3,'#7c7268');r(1,-34,4,1,'#a39a88');
  c.restore();
 }
 function drawConvoy(c,width,height,feet,phase){
   const img=loaded('convoy'),x=Math.round(width*.66);
   if(img){
     const dw=Math.round(Math.min(width*.27,height*.66)),dh=Math.round(dw*img.height/img.width);
     c.save();c.imageSmoothingEnabled=false;c.drawImage(img,x-Math.round(dw/2),Math.round(feet-dh+2),dw,dh);c.restore();
   }
   if(!img||phase==='interacting'){
     c.save();c.textAlign='center';c.font='bold 13px Georgia';c.fillStyle='#ffdfa8';c.strokeStyle='#1b1813';c.lineWidth=3;
     const y=Math.round(feet-Math.min(height*.52,160));const label='Пропавший обоз';
     c.strokeText(label,x,y);c.fillText(label,x,y);c.restore();
   }
 }
 window.NoctarisGreenwoodPrologue={draw,drawGarrison,preload,drawConvoy,preloadConvoy:()=>asset('convoy').pending};
})();
