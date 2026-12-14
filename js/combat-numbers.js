/* Draw floating combat values without changing hits, amounts or combat state. */
(function(root){
 const paint=Object.freeze({
  normal:['#fffef7','#ffe384','#da943c','#1b140c'],
  heavy:['#fff9cf','#ffbf4a','#ff6928','#2a110b'],
  crit:['#ffffeb','#ffd83f','#ff721e','#341507'],
  incoming:['#fff0cf','#ff8a75','#df4d4d','#2b1018'],
  incomingCrit:['#fff0d7','#ff7967','#ff315c','#2c0b17'],
  defense:['#e8fbff','#a2d9ff','#6295bd','#111b2e'],
  dot:['#ffebf0','#ef97af','#a84c72','#2a121e'],
  heal:['#f5ffe2','#b4fa96','#55aa6b','#142919'],
  resource:['#eefbff','#9be9ff','#6ba5ef','#132333']
 });
 const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
 const unit=n=>clamp(n,0,1);
 const ease=n=>1-(1-unit(n))**3;
 function style(text,kind,role){
  const value=String(text).replace(/^⚡\s*/u,'').trim();
  if(!/^[+−-]?\d+!?([ ](?:HP|MP|ресурса))?$/iu.test(value))return null;
  let tone=kind==='crit'?'crit':kind==='heavy'?'heavy':'normal';
  if(role==='incoming')tone=kind==='crit'?'incomingCrit':'incoming';
  if(role==='defense'||role==='dot')tone=role;
  if(value[0]==='+')tone=/ MP$| ресурса$/iu.test(value)?'resource':'heal';
  return {value,tone,crit:tone==='crit'||tone==='incomingCrit',heavy:tone==='heavy'||(tone==='incoming'&&kind==='heavy')};
 }
 function frame(f,t,width,height,textWidth,reduced=false){
  const info=f.number,major=info.crit||info.heavy,time=unit(t);
  const ramp=major?.088:.068;
  const peak=info.crit?1.39:info.heavy?1.27:1.10;
  const scale=reduced?1:time<ramp?.80+(peak-.80)*ease(time/ramp):
    1+(peak-1)*(1-ease((time-ramp)/.20));
  const size=clamp(f.size*(info.crit?1.12:info.heavy?1.04:1)*(width<440?.90:1),13,Math.min(43,Math.max(20,height*.13)));
  const margin=Math.min(width/2,Math.max(14,textWidth*scale/2+8));
  const x=clamp(f.x+(reduced?0:f.drift*ease(time)),margin,width-margin);
  const y=clamp(f.y-(reduced?0:(major?51:36)*(.52*ease(time)+.48*time)),Math.min(height/2,size*.68+8),Math.max(height/2,height-10));
  return {size,scale,x,y,alpha:unit((1-time)/.30)};
 }
 function sparkle(c,x,y,r){
  c.beginPath();c.moveTo(x,y-r);c.lineTo(x+r*.27,y-r*.21);c.lineTo(x+r*.77,y);
  c.lineTo(x+r*.27,y+r*.21);c.lineTo(x,y+r);c.lineTo(x-r*.27,y+r*.21);
  c.lineTo(x-r*.77,y);c.lineTo(x-r*.27,y-r*.21);c.closePath();c.fill();
 }
 function burst(c,n,p,t,v,length,fit,W){
  const limit=n.crit?.44:.29;
  if(t>=limit)return;
  const q=ease(t/limit),fade=(1-t/limit)*v.alpha;
  const half=Math.min(length/2+v.size*.16,(Math.min(v.x,W-v.x)-2)/fit);
  const radius=Math.max(1,Math.min(length*.62+v.size*.37,W*.28/fit,(Math.min(v.x,W-v.x)-2)/fit));
  c.save();
  // Local halo, not a screen flash. Paint it before the opaque number outline.
  c.scale(1,.58);
  const g=c.createRadialGradient(0,0,0,0,0,radius);
  g.addColorStop(0,p[1]+'ba');g.addColorStop(.46,p[2]+'3b');g.addColorStop(1,p[2]+'00');
  c.globalAlpha=fade*(n.crit?.74:.39);c.fillStyle=g;c.fillRect(-radius,-radius,2*radius,2*radius);
  c.restore();
  if(half<length*.45||half<8)return;
  c.save();c.lineCap='round';
  for(let i=0;i<(n.crit?8:4);i++){
   const sign=i%2===0?1:-1,l=Math.floor(i/2);
   const y=((l%2===0?-1:1)*(.37+l*.15)+(l%2===0?-q:q)*.21)*v.size;
   const x=sign*(half*(.48+l*.12)+v.size*(.10+q*.16));
   const tail=(.08+l*.036)*v.size*(1-q*.42);
   if((Math.abs(x)+tail+5)*fit>Math.min(v.x,W-v.x))continue;
   c.globalAlpha=fade*(l%2===0?.85:.57);c.strokeStyle=l%2===0?p[1]:p[2];c.lineWidth=l%2===0?1.5:1;
   c.beginPath();c.moveTo(x,y);c.lineTo(x+sign*tail,y+(y>0?1:-1)*tail*.54);c.stroke();
   if(n.crit&&l<3){c.fillStyle=l%2?p[1]:p[0];sparkle(c,x,y,Math.max(1.7,(4.8-l*.7)*(1-.48*q)));}
  }
  c.restore();
 }
 // Seven-row bitmaps. Each base-32 digit represents a row of five pixels.
 // Fixed cell grid makes the outlines sharp without depending on OS fonts.
 const glyphRows={
  '0':'ehjjlhe','1':'4c4444e','2':'eh1248v','3':'u11e11u','4':'26aiv22','5':'vgug11u','6':'ehguhhe','7':'v124888','8':'ehhehhe','9':'ehhf1he',
  A:'ehhvhhh',B:'uhhuhhu',C:'ehggghe',D:'uhhhhhu',E:'vgguggv',F:'vgguggg',G:'ehgnhhe',H:'hhhvhhh',I:'e44444e',J:'72222ic',K:'hikokih',L:'ggggggv',M:'hrlhhhh',N:'hpljhhh',O:'ehhhhhe',P:'uhhuggg',Q:'ehhhlid',R:'uhhukih',S:'ehge1he',T:'v444444',U:'hhhhhhe',V:'hhhhha4',W:'hhhhlrh',X:'hha4ahh',Y:'hha4444',Z:'v1248gv',
  'Б':'vgguhhu','Г':'vgggggg','Д':'6aaaaav','Ж':'llaeall','З':'u11e11u','И':'hjlphhh','Й':'a4hjlph','Л':'7baaaai','П':'vhhhhhh','У':'hhhf12s','Ф':'4ellle4','Ц':'hhhhhv1','Ч':'hhhf111','Ш':'llllllv','Щ':'lllllv1','Ъ':'s88ehhe','Ы':'hhptppt','Ь':'ggguhhu','Э':'eh17ihe','Ю':'ilmtmli','Я':'fhhf591','Ё':'avggugv',
  '+':'004e400','−':'000e000','!':'4444404','?':'eh12404','%':'hi2489h','.':'0000004',',':'0000048',':':'0040040','·':'0004000','/':'112448g','×':'00a4a00','(':'2488842',')':'8422248','⚡':'264c88g'
 };
 const lookalike={'А':'A','В':'B','Е':'E','К':'K','М':'M','Н':'H','О':'O','Р':'P','С':'C','Т':'T','Х':'X'};
 const glyphs=Object.fromEntries(Object.entries(glyphRows).map(([k,v])=>[k,[...v.replace(/ /g,'')].map(x=>parseInt(x,32))]));
 function bitmap(value){
  const blocks=[];let width=0;
  for(const char of value.toUpperCase()){
   if(char===' '){width+=3;continue;}
   const glyph=glyphs[lookalike[char]||char==='-'&&'−'||char];
   if(!glyph)return null;
   let lo=4,hi=0;
   for(const bits of glyph)for(let x=0;x<5;x++)if(bits&(16>>x)){lo=Math.min(lo,x);hi=Math.max(hi,x);}
   for(let y=0;y<7;y++)for(let x=lo;x<=hi;x++){
    if(!(glyph[y]&(16>>x)))continue;
    const start=x;while(x<hi&&(glyph[y]&(16>>(x+1))))x++;
    blocks.push([width+start-lo,y,x-start+1]);
   }
   width+=hi-lo+2;
  }
  return blocks.length?{blocks,width:width-1}:null;
 }
 function drawBitmap(c,art,x,y,pitch,outline,top,bottom){
  const border=pitch>2?2:1;
  const left=Math.round(x-art.width*pitch/2),base=Math.round(y-3.5*pitch);
  c.fillStyle=outline;
  for(const [a,b,w] of art.blocks)c.fillRect(left+a*pitch-border,base+b*pitch-border,w*pitch+2*border,pitch+2*border);
  for(const [a,b,w] of art.blocks){
   c.fillStyle=b>=5?bottom:top;
   c.fillRect(left+a*pitch,base+b*pitch,w*pitch,pitch);
  }
 }
 function draw(c,f,t,width,height,reduced=false,fx=true){
  if(!(width>0&&height>0)||t>=1)return false;
  const n=f.number, art=f.pixelGlyphs??bitmap(n?.value||f.text||'');
  if(!art)return false;
  const p=n?paint[n.tone]:null;
  const nominal=n?frame(f,t,width,height,0,reduced):null;
  const scale=nominal?.scale??((reduced?0:Math.sin(Math.PI*Math.min(1,t*6)))*.12+1);
  const preferred=Math.round((nominal?.size??f.size)*scale/(n?8:7));
  const pitch=Math.max(1,Math.min(preferred,Math.floor((width-18)/art.width)));
  const length=art.width*pitch;
  if(length>width-4)return false;
  const v=n?frame(f,t,width,height,length/scale,reduced):null;
  const bound=Math.min(width/2,length/2+8);
  const x=Math.round(v?.x??clamp(f.x+(reduced?0:f.drift*t),bound,width-bound));
  const y=Math.round(v?.y??Math.max(18,Math.min(height-10,f.y-(reduced?0:38*t))));
  c.save();
  if(p&&fx&&!reduced&&(n.crit||n.heavy)){
   c.save();c.translate(x,y);burst(c,n,p,t,v,length,1,width);c.restore();
  }
  c.globalAlpha=v?.alpha??unit((1-t)*3);
  drawBitmap(c,art,x,y,pitch,p?.[3]??'#100b08',p?.[0]??f.color??'#fff4dc',p?.[1]??f.color??'#fff4dc');
  c.restore();return true;
 }
 function font(size){return '900 '+Number(size).toFixed(1)+'px system-ui, sans-serif';}
 const api=Object.freeze({style,frame,draw,font,bitmap});
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.NoctarisCombatNumbers=api;
})(globalThis);
