/* A trail represents a verified weapon/limb socket on a real authored contact cel.
 * This module never advances animation, attacks, damage, or combat clocks. */
(function(root){
 'use strict';
 const geometry={
  spear:[[[0,-2],[11,-4],[29,-2],[32,0],[24,3],[8,2]]],
  chain:[[[0,-5],[6,-8],[15,-4],[23,1],[22,4],[12,0],[6,-3],[2,-1]],[[26,4],[31,2],[34,6],[32,10],[27,8]]],
  spiderJaw:[[[0,-4],[8,-6],[13,-3],[8,1],[2,1]],[[0,5],[6,2],[13,3],[12,7],[7,10],[2,8]]],
  fang:[[[0,-5],[13,-4],[8,-1],[0,0]],[[1,4],[12,0],[10,5],[2,8]]],
  paw:[[[0,-5],[11,-13],[17,-12],[4,-2]],[[2,1],[16,-6],[22,-5],[4,4]],[[3,7],[15,2],[20,3],[6,9]]],
  pawDown:[[[0,-10],[12,-5],[22,4],[20,7],[7,0]],[[0,-2],[9,1],[16,8],[14,11],[4,5]]],
  tusk:[[[0,5],[10,3],[25,-7],[22,-2],[13,7],[4,10]]],
  fist:[[[0,-6],[11,-6],[19,-3],[22,0],[17,5],[8,6],[1,4],[12,1],[9,-2]]],
  flame:[[[0,-2],[3,-10],[8,-13],[7,-6],[13,-3],[9,4],[4,6],[1,3]],[[10,7],[13,5],[14,8]]],
  tray:[[[0,-4],[7,-8],[20,-8],[28,-3],[23,1],[6,2],[0,0]]],
  trayDown:[[[0,-10],[9,-7],[23,1],[21,6],[14,6],[4,0],[1,-3]]],
  cane:[[[0,-3],[8,-5],[18,-3],[24,0],[19,3],[8,2],[0,1]]],
  caneGround:[[[-10,1],[-5,-2],[1,-6],[5,-3],[12,-2],[17,0],[12,3],[5,4],[-1,2],[-7,4]]],
  cleaver:[[[0,-10],[12,-12],[25,-9],[29,-3],[20,1],[9,-1],[0,2]]],
  cleaverDown:[[[0,-15],[8,-13],[21,-4],[24,3],[16,8],[10,4],[7,0],[0,-4]]],
  leash:[[[0,-2],[9,-6],[19,-5],[25,0],[22,3],[17,-1],[8,-2],[1,1]],[[20,5],[24,4],[22,8]]],
  clubDown:[[[0,-14],[6,-13],[15,-7],[20,3],[17,8],[10,5],[6,-2],[1,-5]],[[13,9],[18,10],[14,12]]],
  club:[[[0,-8],[11,-12],[24,-9],[29,-2],[22,0],[8,-3]],[[5,5],[17,2],[25,3],[27,8],[13,8]]],
  hammer:[[[0,-7],[11,-9],[25,-8],[29,0],[23,7],[12,7],[5,4],[14,1],[15,-4]]],
  hammerGround:[[[-22,3],[-13,-3],[-7,-1],[-1,-10],[5,-9],[11,-2],[20,-4],[33,2],[23,5],[12,3],[2,6],[-10,3],[-17,5]]],
  pick:[[[2,-13],[7,-9],[13,-3],[15,3],[12,4],[9,1],[4,-3],[0,-5]]],
  pickGround:[[[-19,2],[-8,-2],[-4,-3],[2,-13],[7,-8],[6,-4],[13,0],[27,0],[32,5],[21,4],[10,4],[1,5],[-8,2]]],
  axe:[[[0,-11],[13,-11],[26,-4],[31,2],[24,4],[16,0],[5,-3],[-2,-3]]],
  axeDown:[[[0,-18],[9,-10],[21,1],[20,7],[14,7],[10,1],[3,-5],[-4,-8]]],
  sword:[[[0,0],[7,-7],[30,-10],[37,-5],[19,-5],[5,2]]],
  swordDown:[[[0,-20],[7,-16],[25,0],[27,8],[18,4],[10,-5],[0,-10]]],
  swordUp:[[[0,10],[9,4],[25,-11],[32,-14],[29,-7],[13,9],[4,14]]],
  dagger:[[[0,-4],[8,-5],[18,-1],[14,2],[2,0]]],
  daggerDown:[[[0,-8],[6,-5],[17,3],[15,6],[5,1]]],
  daggerUp:[[[0,7],[8,2],[19,-8],[18,-4],[7,8]]],
  scythe:[[[0,1],[8,-10],[21,-16],[31,-11],[23,-10],[12,-5],[5,3]]],
  shield:[[[0,-13],[5,-11],[11,-3],[10,6],[5,10],[2,6],[5,-2]],[[9,8],[17,5],[14,10]]],
  staff:[[[0,-4],[4,-8],[9,-6],[11,1],[7,6],[2,4]],[[-4,-7],[-2,-11],[1,-10],[-1,-6]]],
  bow:[[[0,-7],[4,-5],[6,-1],[5,5],[2,7],[2,2],[2,-2]]],
  arrow:[[[-7,1],[-2,-4],[2,-3],[-1,0]],[[-3,5],[2,1],[5,2],[2,6]],[[3,-2],[8,-4],[7,0],[3,0]]],
  spell:[[[-7,0],[-4,-7],[1,-8],[1,-4],[-3,0]],[[-5,5],[-1,2],[2,5],[0,8]],[[3,-4],[8,-2],[9,2],[5,2]],[[4,5],[9,5],[7,8]]]
 };
 const material={
  beast:['#382717','#cca27e','#faedd0'], leather:['#432d22','#c28861','#fff1d0'],
  iron:['#343239','#afbac0','#fff2d6'], cold:['#242d40','#91bbd2','#e1f4fd'],
  ground:['#43372d','#a98b69','#ead3ab'], magic:['#34224b','#9e72d4','#f2dfff'],
  ember:['#48271d','#e38e48','#ffebac'],
  arrow:['#41372b','#bda679','#fbefd7']
 };
 const explicit={ridgeWolf:'beast',ridgeBear:'beast',ridgeOrcSkirmisher:'cold',ridgeOrcCommander:'cold',ridgeOgreMiner:'iron',ridgeOgreChief:'iron'};
 const formats={
  spear:{life:140},chain:{life:166},spiderJaw:{life:123,material:'beast'},
  fang:{life:120,material:'beast'},paw:{life:150,material:'beast'},pawDown:{life:166,material:'beast'},tusk:{life:142,material:'beast'},
  flame:{life:137,material:'ember'},tray:{life:147},trayDown:{life:150},cane:{life:131},caneGround:{life:160,material:'ground',ground:true},
  cleaver:{life:156},cleaverDown:{life:179},leash:{life:139,material:'leather'},clubDown:{life:150,material:'leather'},
  fist:{life:144,material:'leather'},club:{life:166,material:'leather'},hammer:{life:170},hammerGround:{life:192,material:'ground',ground:true},
  pick:{life:151},pickGround:{life:185,material:'ground',ground:true},axe:{life:153},axeDown:{life:171},
  sword:{life:142},swordDown:{life:150},swordUp:{life:152},dagger:{life:124},daggerDown:{life:128},daggerUp:{life:130},
  scythe:{life:166},shield:{life:134},staff:{life:131,material:'magic'},bow:{life:119,material:'arrow'},
  arrow:{life:124,material:'arrow'},spell:{life:135,material:'magic'}
 };
 function raster(shape){
  const spans=[];
  for(const path of shape){
   const yy=path.map(p=>p[1]);
   for(let y=Math.min(...yy);y<Math.max(...yy);y++){
    const cy=y+.5,x=[];
    for(let i=0,j=path.length-1;i<path.length;j=i++){
     const [a,b]=path[j],[d,e]=path[i];
     if((b>cy)!==(e>cy))x.push(a+(d-a)*(cy-b)/(e-b));
    }
    x.sort((a,b)=>a-b);
    for(let i=1;i<x.length;i+=2){const l=Math.ceil(x[i-1]-.5),r=Math.ceil(x[i]-.5);if(r>l)spans.push([l,r,y]);}
   }
  }
  return spans;
 }
 const sprites=Object.fromEntries(Object.entries(geometry).map(([k,v])=>[k,raster(v)]));
 // New physical profiles opt in by an already measured socket. Ink starts
 // immediately on the swing and is not a second hit flash at the recipient.
 const forestRibbons=Object.freeze({
  steel:{
   base:raster([[[-15,-31],[-6,-28],[5,-24],[15,-18],[21,-10],[21,-4],[17,0],[4,3],[0,0],[12,-5],[13,-11],[8,-16],[-2,-21],[-11,-26]]]),
   edge:raster([[[-10,-27],[-1,-23],[7,-20],[15,-14],[17,-8],[16,-4],[11,-1],[2,1],[9,-4],[13,-8],[13,-12],[7,-17],[-2,-21]]]),
   colors:['#88a4af','#f6e8c9'],cap:96
  },
  beast:{
   base:raster([[[0,-6],[-8,-7],[-13,-11],[-8,-12],[1,-10],[8,-6],[5,-4],[1,-4]],
                [[0,0],[-8,-1],[-13,-3],[-9,-5],[1,-4],[11,1],[9,3],[3,2]],
                [[0,6],[-7,6],[-11,4],[-7,2],[1,3],[8,6],[5,8]]]),
   edge:raster([[[0,-8],[6,-7],[8,-6],[4,-5],[-5,-8]],
                [[-3,-2],[5,-2],[10,0],[8,2],[2,1]],
                [[-3,4],[4,4],[8,6],[6,7],[1,6]]]),
   colors:['#b38671','#eddbc0'],cap:84
  }
 });
 function forestPose(c,e,x,y,p){
   const f=forestRibbons[e.family],mirror=e.direction;
   const size=e.strong?1.08:.95;
   const draw=(spans,color,alpha,sh=0)=>{
    c.globalAlpha=alpha;c.fillStyle=color;
    for(const [a,b,yy] of spans){
     const l=Math.round(a*size),r=Math.round(b*size);
     if(r>l)c.fillRect(x+(mirror<0?-r:l),y+sh+Math.round(yy*size),r-l,1);
    }
   };
   draw(f.base,f.colors[0],.78*(1-p)**1.35);
   draw(f.edge,f.colors[1],.94*Math.max(0,1-p*1.72));
   // Soft dirt is justified only on a registered strike close to the floor.
   if(e.family==='steel'&&Number.isFinite(e.ground)&&Math.abs(e.ground-y)<23&&p>.20){
    c.globalAlpha=(1-p)*.33;c.fillStyle='#a88e72';
    for(let i=0;i<3;i++)c.fillRect(x+mirror*Math.round(3+i*5+5*p),e.ground-3-Math.round(i*p*2),3-i%2,1);
   }
 }
 const validModes=new Set(['contact','release','existing']);
 const styleAliases=Object.freeze({hand:'fist',bite:'fang','boar-tusk':'tusk','spider-jaw':'spiderJaw','bear-claw':'paw',knife:'dagger',mace:'hammer','hand-sigil':'staff'});
 // Projectiles and spell release use their original signals. Authored atlas
 // overlays are never drawn here; measured physical sockets use a brisk two-beat sweep.
 const payloadStyles=new Set(['bow','arrow','spell','staff','flame']);
 const bladeStyles=new Set(['sword','swordDown','swordUp','dagger','daggerDown','daggerUp','scythe','axe','axeDown','cleaver','cleaverDown']);
 const key=(kind,clip)=>kind+'\x00'+clip;
 function table(rows){
  const m=new Map(),byClip=new Map();
  for(const raw of rows??[]){
   const {kind,clip,hitFrame,dx,dy,note,source,facing='left'}=raw;
   const style=Object.hasOwn(styleAliases,raw.style)?styleAliases[raw.style]:raw.style;
   const contactType=raw.fxPolicy==='keep-existing'?'existing':raw.contactType??'contact';
   if(!kind||!clip||!Number.isInteger(hitFrame)||hitFrame<0||![dx,dy].every(Number.isFinite)||
    !Object.hasOwn(sprites,style)||!note||!source||!['right','left'].includes(facing)||!validModes.has(contactType))
    throw new TypeError('Invalid trail anchor '+kind+'/'+clip);
   const clipID=key(kind,clip),id=clipID+'\x00'+hitFrame;
   if(m.has(id))throw new Error('Duplicate trail anchor '+kind+'/'+clip+'/'+hitFrame);
   const item=Object.freeze({...raw,facing,style,contactType});
   m.set(id,item);
   if(!byClip.has(clipID))byClip.set(clipID,item);
  }
  return Object.freeze({
   get(kind,clip){return byClip.get(key(kind,clip))??null;},
   resolve(kind,clip,frame,mode='contact'){const r=m.get(key(kind,clip)+'\x00'+frame);return r?.contactType===mode?r:null;},
   inspect:()=>[...m.values()]
  });
 }
 // Exact same pivot rounding, and axis-specific scaled atlas dimensions as the sprite painter.
 function project(r,{x,y,scale,flip=false,cel,absoluteRound=false}={}){
  if(!r||!cel||![x,y,scale,cel.w,cel.h,cel.pivotX,cel.pivotY].every(Number.isFinite)||scale<=0||cel.w<=0||cel.h<=0)return null;
  const {w,h,pivotX,pivotY}=cel;
  const width=Math.max(1,Math.round(w*scale)),height=Math.max(1,Math.round(h*scale));
  const ax=(pivotX+r.dx)*width/w,ay=(pivotY+r.dy)*height/h;
  const px=Math.round(-pivotX*scale)+ax,py=Math.round(-pivotY*scale)+ay;
  return {x:absoluteRound?Math.round(x-pivotX*scale)+ax:Math.round(x)+(flip?-px:px),
   y:absoluteRound?Math.round(y-pivotY*scale)+ay:Math.round(y)+py,direction:(r.facing==='left'?-1:1)*(flip?-1:1)};
 }
 function create(){
  let marks=[];
  function paint(owner,r,point,{strong=false,reduced=false,recipient=false,family=null,ground=null}={}){
   if(!owner||!r||!point||![point.x,point.y].every(Number.isFinite)||r.contactType==='existing'||!Object.hasOwn(sprites,r.style))return false;
   if(recipient&&r.style!=='spell'&&r.style!=='arrow')return false;
   const f=formats[r.style];
   const classic=recipient||r.contactType==='release'||payloadStyles.has(r.style);
   // Deliberately refuse requests that do not match the measured material.
   const sourceFamily=!classic&&((family==='steel'&&bladeStyles.has(r.style))||
     (family==='beast'&&['fang','paw','pawDown','spiderJaw'].includes(r.style)))?family:null;
   marks.push({owner,r,x:point.x,y:point.y,direction:point.direction<0?-1:1,strong,reduced,recipient,
    classic,...(sourceFamily?{family:sourceFamily,ground}:{}),age:0,max:reduced?(classic?71:65):sourceFamily?forestRibbons[sourceFamily].cap:classic?f.life+(strong?25:0):f.ground?(strong?130:108):strong?112:88});
   if(marks.length>12)marks.shift();
   return true;
  }
  function tick(owner,ms){marks=marks.filter(e=>e.owner===owner&&(e.age+=Math.max(0,Number(ms)||0))<e.max);}
  function draw(c,owner){
   for(const e of marks){
    if(e.owner!==owner)continue;
    const {style,kind}=e.r,f=formats[style],mask=sprites[style],p=e.age/e.max,dir=e.direction;
    const colors=material[f.material??explicit[kind]??'iron'];
    const size=e.classic?(e.strong&&!e.recipient?1.18:1):(e.strong?1.07:.91);
    const blade=!e.classic&&bladeStyles.has(style);
    const x=Math.round(e.x),y=Math.round(e.y);
    c.save();c.imageSmoothingEnabled=false;
    const layer=(paint,dx,dy,alpha,inner=false)=>{
     c.fillStyle=paint;c.globalAlpha=alpha;
     for(const [a,b,yy] of mask){
      const inset=inner&&b-a>5?1:0;
      if(inner&&b-a<3)continue;
      const l=Math.round((a+inset)*size),r=Math.round((b-inset)*size);
      if(r<=l)continue;
      c.fillRect(x+dx+(dir<0?-r:l),y+dy+Math.round(yy*size),r-l,Math.max(1,Math.round((yy+1)*size)-Math.round(yy*size)));
     }
    };
    if(e.reduced){
     c.globalAlpha=1-p*.55;c.fillStyle=colors[0];c.fillRect(x-4,y-2,8,4);
     c.fillStyle=colors[2];c.fillRect(x-3,y-1,6,2);
    }else if(e.family){forestPose(c,e,x,y,p);
    }else{
     const core=Math.max(0,Math.min(1,((e.classic?.58:.62)-p)/(e.classic?.25:.41)));
     if(blade&&p<.58){
      // A short trailing edge on the source side, not a second crescent on the target.
      const rise=/(?:Up|scythe)$/.test(style),dy=rise?2:-2;
      layer(colors[0],-2*dir,dy,.56*(1-p/.58));
      layer(colors[1],-2*dir,dy,.28*(1-p/.58),true);
     }
     if(core){
      layer(colors[0],0,1,core*.95);
      layer(colors[1],0,0,core*.96);
      layer(colors[2],0,0,core*.74,true);
     }
     const scatterAt=e.classic?.30:.46;
     if(p>scatterAt){
      const z=(p-scatterAt)/(1-scatterAt), fade=(1-z)*(e.classic?.88:.73);
      const count=e.classic?(f.ground?7:e.strong?5:3):(f.ground?4:e.strong?3:2);
      for(let i=0;i<count;i++){
       const x0=f.ground?(i-3)*9:(5+i*4),vx=f.ground?(i-3)*6:5+i*2;
       const xx=x+dir*Math.round(x0+vx*z),yy=y+Math.round((i%3-1)*5-(2+i%3)*z+(f.ground?8*z*z:0));
       c.globalAlpha=fade;c.fillStyle=colors[i%2+1];c.fillRect(xx,yy,f.ground?3+(i%3):2+(i%2),i%2?1:2);
      }
     }
    }
    c.restore();
   }
  }
  return Object.freeze({paint,tick,draw,inspect:()=>marks.map(({owner,...e})=>({...e}))});
 }
 const api=Object.freeze({table,project,create,styles:Object.freeze(Object.keys(geometry))});
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.NoctarisGlobalAttackTrails=api;
})(globalThis);

