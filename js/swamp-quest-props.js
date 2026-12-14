/* Hand-authored battle props. Each pose is painted on the same pixel grid;
 * only the canvas composite is scaled, with smoothing disabled. */
(function(root){
 const ink='#1c1c17', iron='#353a32', edge='#646957', wood='#4d3524',
 warm='#79543a', pale='#a78255', moss='#566645', cloth='#4c5438',
 lit='#d38135', bright='#ffcb6e', skin='#bd865e', beard='#b7a795';
 const cache=new Map();
 let ostapAtlas,ostapReady;
 function preloadOstap(){
  if(ostapReady)return ostapReady;
  ostapAtlas=new Image();
  ostapReady=new Promise(resolve=>{
   ostapAtlas.onload=()=>resolve(ostapAtlas.naturalWidth===480&&ostapAtlas.naturalHeight===144);
   ostapAtlas.onerror=()=>resolve(false);
  });
  // Resolve relative to the battle entry page, not to the assets script.
  ostapAtlas.src='./assets/pixel/actors/ostap/repair.webp?v=1';
  return ostapReady;
 }
 function drawOstap(c,key,x,floor,size){
  if(ostapAtlas?.naturalWidth!==480||ostapAtlas.naturalHeight!==144)return false;
  const scale=size/137,w=Math.round(120*scale),height=Math.round(144*scale);
  const cel=Number(key.slice(6));
  if(!Number.isInteger(cel)||cel<0||cel>3)return false;
  c.save();
  c.imageSmoothingEnabled=false;
  c.drawImage(ostapAtlas,cel*120,0,120,144,Math.round(x-w/2),Math.round(floor-size),w,height);
  c.restore();return true;
 }
 function sprite(key){
  if(cache.has(key))return cache.get(key);
  const c=document.createElement('canvas');
  c.width=48;c.height=key.startsWith('ostap-')?72:56;
  const g=c.getContext('2d');
  const R=(col,x,y,w,h)=>{g.fillStyle=col;g.fillRect(x,y,w,h);};
  const P=(col,...pts)=>{
   g.fillStyle=col;g.beginPath();g.moveTo(pts[0],pts[1]);for(let i=2;i<pts.length;i+=2)g.lineTo(pts[i],pts[i+1]);g.closePath();g.fill();
  };
  if(key.startsWith('lamp')){
   R(ink,12,10,9,45);R(wood,14,11,5,43);R(warm,14,16,2,36);R(moss,16,45,3,8);
   R(ink,10,11,27,6);R(warm,11,12,24,3);R(iron,15,12,5,7);R(edge,16,12,2,6);
   R(ink,28,15,5,8);R(edge,29,17,3,3);
   P(ink,25,22,35,22,40,28,39,40,35,44,25,44,21,40,20,28);
   R(iron,24,27,12,13);R(edge,24,28,2,11);R(edge,34,29,2,10);
   if(key==='lamp-on'){
    R(lit,26,29,8,11);R(bright,28,34,5,5);R(bright,30,31,2,7);R('#fff1b1',30,36,2,3);
    P('#a86a38',22,28,27,23,34,23,38,28);R(bright,25,27,10,1);
   }else{
    R('#42443a',26,30,8,8);R('#53594a',27,31,2,5);
    P(edge,21,28,26,23,34,23,39,28);
   }
   R(iron,24,40,12,2);R(edge,28,41,4,1);R(moss,14,52,10,3);R(ink,11,55,14,1);
  }else if(key.startsWith('convoy')){
   const tied=key==='convoy-tied';
   // Short wooden runners, grain sacks and a rope that stays visible after interaction.
   R(ink,3,51,43,4);R(pale,5,51,37,2);R(ink,40,47,5,5);R(warm,41,48,3,3);
   R(ink,6,43,37,7);R(warm,7,44,35,3);R(wood,11,47,3,4);R(wood,36,47,3,4);
   const sack=(x,y)=>{
    R(ink,x+4,y,6,4);R(ink,x+2,y+3,10,3);R(ink,x,y+6,14,9);
    R('#84734e',x+2,y+7,10,7);R('#b8a47a',x+3,y+6,7,5);R('#d0b990',x+5,y+2,4,2);
    R('#c8b288',x+2,y+8,2,2);R('#6b583b',x+6,y+12,5,1);
   };
   sack(25,27);sack(12,26);sack(tied?21:3,tied?28:34);
   if(tied){R('#e0b66f',14,34,25,2);R('#957346',13,36,25,1);R('#e0b66f',22,37,3,9);}
   else{R('#c7a674',39,40,4,1);R('#9e7a4e',42,41,3,1);R('#9e7a4e',44,42,3,1);}
  }else if(key.startsWith('trail')){
   // An old waystone beside a narrow gap in the roots; no new atlas.
   P(ink,0,45,9,40,18,42,18,38,27,42,37,40,48,46,48,55,0,55);
   P('#6d5943',1,46,10,42,17,44,22,44,26,47,38,43,47,47,47,53,1,53);
   R('#ab8966',17,49,12,2);R('#8b7552',34,48,10,2);R('#8b7552',5,50,5,1);
   P(ink,3,45,4,34,10,26,20,27,24,34,23,48,11,51,2,48);
   P('#5d6656',5,44,6,35,11,29,18,30,22,35,21,46,11,48,5,47);
   P('#858879',6,35,11,29,18,30,20,33,12,34,9,38,7,39);
   R('#465246',17,38,3,8);R(moss,5,44,7,3);R('#748260',3,49,8,2);
   P(ink,27,43,31,34,37,33,42,38,45,46,39,50,28,49);
   P('#5d6656',29,44,33,37,37,36,40,40,42,46,38,48,29,46);
   R('#8e8d78',33,38,5,2);R(moss,41,46,4,3);
   R('#c8a47b',12,36,3,1);R('#a58865',15,35,2,1);R('#a58865',15,37,2,1);
   if(key==='trail-marked'){
    R(ink,24,36,4,15);R(wood,25,37,2,13);P(ink,22,36,29,34,33,36,30,40,22,40);
    P('#d3b071',23,37,29,35,31,36,29,38,23,39);R('#f0d091',24,37,4,1);
   }
  }else if(key.startsWith('gate')){
   const open=key==='gate-open', fixed=open||key==='gate-fixed';
   R(ink,1,16,8,39);R(ink,39,16,8,39);R(wood,3,18,4,36);R(wood,41,18,4,36);
   R(warm,3,19,2,29);R(warm,41,19,2,29);R(moss,3,49,5,5);R(moss,40,49,5,5);
   R(ink,2,15,44,6);R(warm,4,16,40,3);R(iron,9,19,30,35);
   R('#202820',11,25,26,29);
   if(!open){
    P(ink,10,27,37,27,37,52,10,54);
    for(let i=0;i<5;i++){R(i%2?wood:warm,12+i*5,29,4,23);R('#46392a',13+i*5,44,3,6);}
    if(fixed){
     R(iron,10,36,28,4);R(edge,11,36,26,1);R(pale,13,38,2,1);R(pale,33,38,2,1);
    }else{
     P(ink,11,35,28,38,26,43,11,39);P(edge,11,35,27,38,25,40,11,38);
     P('#262218',24,40,27,43,26,47,30,51,28,52,23,47);
    }
   }else{
    R(warm,12,24,24,7);R(edge,12,28,24,2);
    R('#465147',13,45,21,2);R('#667365',17,48,18,1);R('#3e4c40',11,52,26,2);
   }
   R(ink,20,17,8,10);R(edge,21,17,6,9);R(iron,23,20,2,5);
   R(ink,14,11,20,5);R(iron,15,12,18,3);R(pale,26,12,4,1);
   R(moss,0,53,11,2);R(moss,37,53,11,2);R(ink,1,55,46,1);
  }else{
   const pose=Number(key.split('-')[1]); // 0 upright, 1 lift, 2 strike, 3 recovery
   const impact=pose===2,rest=pose===0;
   // Long braced legs. Every cel uses the same boot soles at y=70.
   P(ink,15,39,29,39,32,49,32,56,35,65,41,67,41,71,29,71,26,66,23,56,20,61,17,68,15,71,5,71,5,68,10,65,13,55,13,47);
   P('#3b3930',16,42,27,42,29,49,29,55,32,65,29,67,26,64,23,53,21,52,18,59,15,66,11,67,14,57,15,49);
   P('#565345',16,48,20,49,18,56,15,63,14,61,15,54);
   P('#514a3b',25,48,28,50,28,56,31,64,30,66,28,63,25,55);
   P('#554538',11,63,16,63,16,67,14,70,6,70,6,68,10,67);
   P('#554538',28,64,33,64,34,67,39,68,40,70,30,70);
   R('#84694f',7,68,7,1);R('#84694f',32,68,5,1);
   // Olive travel cloak, fitted coat and leather tool belt.
   P(ink,17,20,25,18,31,21,35,28,32,35,30,39,33,48,26,53,19,51,14,53,9,50,10,34,11,27);
   P(cloth,17,22,25,20,30,23,32,28,29,37,28,40,30,48,26,51,19,49,14,51,11,49,12,35,13,28);
   P('#797c56',16,23,21,21,26,22,22,25,17,28,15,34,14,41,12,43,13,34,13,29);
   P('#38422e',15,32,18,28,17,39,15,47,19,48,15,50,12,48);
   P('#615b43',25,25,31,25,32,28,28,33,27,39,23,39,24,33);
   P(wood,15,39,30,37,30,41,16,43);P(warm,17,40,29,39,29,40,17,42);
   R('#b49a63',23,39,4,3);R(iron,24,40,2,1);
   P('#6b4d35',17,43,23,42,23,47,21,49,17,48);R('#947756',18,44,4,1);
   // Narrow hood frames the ear, nose and small grey beard from the portrait.
   const hx=impact?3:pose===1?0:1,hy=impact?3:rest?0:1;
   const face=(col,...pts)=>P(col,...pts.map((v,i)=>v+(i%2?hy:hx)));
   face(ink,19,8,24,4,29,4,33,8,34,13,37,16,34,19,34,24,30,27,26,25,22,26,18,22,17,16);
   face('#545943',20,8,24,5,29,5,32,8,31,10,27,10,24,14,24,19,22,23,19,21,18,16);
   face('#858469',21,9,24,6,28,6,29,7,24,9,21,13,20,18,19,16);
   face('#373d30',19,17,22,14,22,20,25,23,24,25,20,23);
   face('#8d603f',27,10,31,10,33,12,33,15,36,17,33,18,33,21,29,23,25,20,26,15);
   face(skin,28,11,31,11,32,13,32,15,35,17,32,17,31,20,27,20,26,18);
   R('#e4aa80',29+hx,12+hy,2,1);R(ink,31+hx,14+hy,2,1);
   face(beard,27,18,29,20,33,19,33,22,30,26,27,24,24,21,25,19);
   face('#d2c2a8',28,21,31,21,31,23,29,24,27,22);
   // The hammer cels have the same silhouette and hand contact at the handle.
   if(pose===1){
    P(ink,28,25,31,22,34,18,35,10,40,11,39,21,35,27,31,30,27,29);
    P('#737355',29,25,33,21,35,16,38,16,37,22,34,26,31,28);
    R(skin,36,11,3,5);P(wood,36,13,38,14,44,3,42,2);
    R(ink,37,1,10,5);R(edge,38,1,8,3);R('#888775',39,1,5,1);
   }else if(impact){
    P(ink,29,26,33,24,38,27,43,29,43,34,36,34,31,31,27,30);
    P('#797658',29,27,33,25,37,29,40,29,39,32,36,32,31,29);
    R(skin,39,29,4,4);R(wood,41,30,5,2);R(ink,44,27,4,8);R(edge,45,28,3,6);
   }else if(pose===3){
    P(ink,27,25,31,25,34,29,36,36,34,40,29,36,26,30);
    P('#777555',28,26,30,26,33,30,34,35,32,37,29,34,27,29);
    R(skin,32,35,3,3);R(wood,33,35,2,9);R(ink,31,42,8,4);R(edge,32,43,6,2);
   }else{
    P(ink,27,24,31,24,33,29,33,34,31,42,27,42,26,37,28,32,25,28);
    P('#777656',27,25,30,25,31,28,31,34,29,38,27,37,29,32,27,29);
    R(skin,27,38,4,3);R(wood,28,40,2,8);R(ink,25,47,7,4);R(edge,26,47,5,2);
   }
  }
  cache.set(key,c);return c;
 }
 function draw(c,key,x,floor,size,outline=false){
  if(key.startsWith('ostap-')&&drawOstap(c,key,x,floor,size))return;
  const cell=sprite(key), w=Math.round(size*cell.width/cell.height);
  const u=Math.round(x-w/2),v=Math.round(floor-size);
  c.save();
  c.imageSmoothingEnabled=false;
  if(outline){c.shadowColor='#ffcf73';c.shadowBlur=8;}
  c.drawImage(cell,u,v,w,size);
  c.restore();
 }
 function glow(c,x,y,size){
  const r=size*.52,g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,'#ffb35245');g.addColorStop(.4,'#e18a3327');g.addColorStop(1,'#e18a3300');
  c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
 }
 root.NoctarisSwampQuestProps=Object.freeze({draw,glow,preloadOstap});
})(window);
