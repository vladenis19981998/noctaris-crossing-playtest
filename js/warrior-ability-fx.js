/* Original, read-only Canvas artwork for the remaining warrior abilities. */
(function(root){
 const TAU=Math.PI*2;
 const clamp=t=>Math.max(0,Math.min(1,t));
 const ease=t=>1-(1-clamp(t))**3;
 const palettes=Object.freeze({
  heavy:{life:450,light:'#fff2aa',mid:'#ffac43',deep:'#ad541632'},
  bash:{life:400,light:'#e9fcff',mid:'#81cdfa',deep:'#2769c340'},
  guard:{life:420,light:'#d9faff',mid:'#60cbd9',deep:'#226caa40'},
  absorb:{life:350,light:'#f1feff',mid:'#8fe0ff',deep:'#3565ab44'},
  cry:{life:610,light:'#fff0a5',mid:'#ff9141',deep:'#b62b293e'},
  heal:{life:620,light:'#dcffbc',mid:'#8deb72',deep:'#36884e3c'},
  resource:{life:570,light:'#f0ddff',mid:'#b78af9',deep:'#693cc94d'}
 });
 function create(kind,x,dir,reduced=false,accent=false){
  if(!Object.hasOwn(palettes,kind)||!Number.isFinite(x))return null;
  const tone=palettes[kind];
  return {type:'warriorAbility',kind,x,dir:dir<0?-1:1,age:0,life:1,duration:reduced?205:tone.life,reduced,accent};
 }
 function advance(f,dt){
  if(Number.isFinite(dt)&&dt>0)f.age=Math.min(f.duration,f.age+dt);
  return f.age<f.duration;
 }
 function fill(c,...v){
  c.beginPath();c.moveTo(v[0],v[1]);
  for(let i=2;i<v.length;i+=2)c.lineTo(v[i],v[i+1]);
  c.closePath();c.fill();
 }
 function glow(c,x,y,rx,ry,p,alpha){
  if(alpha<=0)return;
  c.save();c.translate(x,y);c.scale(rx,ry);
  const g=c.createRadialGradient(0,0,0,0,0,1);
  g.addColorStop(0,p.light);g.addColorStop(.21,p.mid);g.addColorStop(.64,p.deep);g.addColorStop(1,p.deep.slice(0,7)+'00');
  c.globalAlpha=alpha;c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
 }
 function oval(c,x,y,w,h,alpha,color,line=.022){
  if(alpha<=0)return;
  c.save();c.globalAlpha=alpha;c.strokeStyle=color;c.lineWidth=line;
  c.beginPath();c.ellipse(x,y,w,h,0,0,TAU);c.stroke();c.restore();
 }
 function sparks(c,p,t,count,x=0,y=0,mode='out'){
  const fade=(1-clamp(t))**1.5;if(fade<=0)return;
  c.save();c.lineCap='round';
  for(let i=0;i<count;i++){
   const k=(i*17%19)/19,l=(i*11%13)/13,a=i*2.39996,travel=ease(t)*(.32+k*.53);
   const vx=Math.cos(a),vy=Math.sin(a);
   const sx=x+(mode==='rise'?vx*(.22+l*.2):vx*travel);
   const sy=y+(mode==='rise'?-.26-l*.72-ease(t)*.32:vy*travel*.66);
   c.strokeStyle=i%3===0?p.light:p.mid;c.globalAlpha=fade*(.75+l*.25);c.lineWidth=i%4===0?.025:.014;
   c.beginPath();c.moveTo(sx,sy);c.lineTo(sx-vx*(.065+k*.09)*(1-t),sy-(mode==='rise'?-.08:vy*.095));c.stroke();
  }
  c.restore();
 }
 function heavy(c,p,t,accent){
  const alpha=(1-t)**1.35;
  c.save();c.translate(.12*ease(t),.11*ease(t));c.rotate(.12*t);
  const g=c.createLinearGradient(-1,-.60,.55,.42);
  g.addColorStop(0,'#af571800');g.addColorStop(.25,'#d48738b0');
  g.addColorStop(.5,'#ffb644');g.addColorStop(.76,'#ffeeb1');g.addColorStop(1,'#ff812000');
  c.fillStyle=g;c.globalAlpha=alpha;
  c.beginPath();c.moveTo(-1.06,-.53);c.bezierCurveTo(-.52,-.65,.16,-.30,.64,.32);
  c.bezierCurveTo(.12,.10,-.33,-.08,-1.06,-.53);c.closePath();c.fill();
  c.strokeStyle=p.light;c.lineWidth=.016;c.beginPath();c.moveTo(-.74,-.49);
  c.quadraticCurveTo(.06,-.38,.49,.21);c.stroke();c.restore();
  glow(c,.02,.02,.74,.57,p,.67*(1-ease(t*2.2)));
  sparks(c,p,t,accent?20:14);
 }
 function shield(c,p,t,kind){
  const isBash=kind==='bash',isHit=kind==='absorb';
  const fade=(1-t)**1.2,q=ease(t);
  const sx=isBash?-.06+.28*q:.15,sy=isBash?.04:0;
  glow(c,sx,sy,.55+q*.17,.62,p,fade*(isBash||isHit?.68:.39));
  if(isBash){
   c.save();c.globalAlpha=fade*.88;
   const trail=c.createLinearGradient(-.93,.12,.48,-.10);
   trail.addColorStop(0,'#487fc600');trail.addColorStop(.52,'#75bef4');trail.addColorStop(1,p.light);
   c.fillStyle=trail;fill(c,-.96,.14,-.27,-.11,.58,-.16,.41,.13,-.09,.21);
   c.globalAlpha=fade*.56;fill(c,-.72,.34,-.03,.22,.33,.23,-.21,.34);
   c.restore();
  }
  c.save();c.translate(sx,sy);if(isBash)c.rotate(.21+.2*t);c.scale(.73+q*.21,.73+q*.21);
  const edge=c.createLinearGradient(-.36,-.48,.37,.45);
  edge.addColorStop(0,p.light);edge.addColorStop(.38,p.mid);edge.addColorStop(1,'#afddf15c');
  c.globalAlpha=fade*(isHit?.65:.84);c.strokeStyle=edge;c.fillStyle=p.deep;c.lineWidth=.030;
  c.beginPath();c.moveTo(-.34,-.33);c.quadraticCurveTo(0,-.52,.34,-.33);
  c.lineTo(.30,.09);c.quadraticCurveTo(.22,.31,0,.49);
  c.quadraticCurveTo(-.22,.31,-.30,.09);c.closePath();c.fill();c.stroke();
  c.globalAlpha=fade*.58;c.lineWidth=.012;c.beginPath();
  c.moveTo(-.23,-.27);c.quadraticCurveTo(0,-.39,.23,-.27);c.lineTo(.21,.02);
  c.quadraticCurveTo(.13,.21,0,.33);c.stroke();
  c.fillStyle=p.light;fill(c,0,-.15,.095,.01,0,.16,-.095,.01);
  c.restore();
  if(isBash||isHit){sparks(c,p,t,isBash?17:13,sx,sy);oval(c,sx,sy,.25+.54*q,.18+.21*q,fade*.56,p.mid);}
 }
 function cry(c,p,t){
  const q=ease(t),fade=(1-t)**1.35;
  glow(c,0,-.27,.54+.35*q,.57,p,fade*.54);
  for(let i=0;i<3;i++){
   const k=clamp((t-i*.11)/(.87-i*.11));if(k===1||t<i*.11)continue;
   oval(c,0,-.30+i*.33-ease(k)*.06,.27+ease(k)*(.95-i*.11),.075+ease(k)*.19,
     (1-k)**1.45*.84,i%2?p.mid:p.light,.022*(1-k)+.006);
  }
  c.save();c.fillStyle=p.mid;c.globalAlpha=.6*fade;
  for(let i=0;i<8;i++){const x=(i-3.5)*.14;fill(c,x-.044,-.08,x*.55,-.71-(i%3)*.10,x+.043,-.10);}
  c.restore();sparks(c,p,t,16,0,0,'rise');
 }
 function potion(c,p,t){
  const q=ease(t),fade=(1-t)**1.2;
  glow(c,0,-.33,.43,.70,p,fade*.52);oval(c,0,.12,.34+.34*q,.09+.05*q,fade*.62,p.mid);
  for(let i=0;i<7;i++){
   const angle=i*TAU/7+q*3,x=Math.cos(angle)*(.29+i%3*.06),y=.04-(.58+(i*3%7)*.09)*q;
   c.globalAlpha=fade*.72;c.fillStyle=i%3===0?p.light:p.mid;
   fill(c,x,y-.059,x+.028,y,x,y+.059,x-.028,y);
  }
  sparks(c,p,t,9,0,-.07,'rise');
 }
 function draw(c,f,w,h,ground){
  if(!(w>0&&h>0)||f.age>=f.duration)return;
  const p=palettes[f.kind],t=clamp(f.age/f.duration);
  const size=Math.max(47,Math.min(140,h*.31,w*.23));
  const self=!['heavy','bash'].includes(f.kind),y=ground-size*(self?.62:.69);
  const pos=f.anchor?.x??f.x;
  c.save();c.translate(pos*w,y);
  c.scale(size*f.dir*(f.reduced?.60:1),size*(f.reduced?.60:1));
  if(f.reduced){glow(c,0,0,.52,.45,p,.55*(1-t));oval(c,0,0,.43,.27,.54*(1-t),p.light);}
  else if(f.kind==='heavy')heavy(c,p,t,f.accent);
  else if(f.kind==='cry')cry(c,p,t);
  else if(f.kind==='heal'||f.kind==='resource')potion(c,p,t);
  else shield(c,p,t,f.kind);
  c.restore();
 }
 const api=Object.freeze({create,advance,draw});
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.NoctarisWarriorAbilityFX=api;
})(globalThis);
