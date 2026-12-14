/* Original canvas VFX for the warrior's Execute. Gameplay never depends on it. */
(function(root){
  const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
  const ease=n=>1-(1-clamp(n,0,1))**3;
  function create(targetX,direction,reduced=false,lethal=false){
    return {type:'execute',targetX,direction:direction<0?-1:1,reduced,lethal,
      age:0,duration:reduced?205:lethal?540:480};
  }
  function advance(fx,dt){
    if(Number.isFinite(dt)&&dt>0)fx.age=Math.min(fx.duration,fx.age+dt);
    return fx.age<fx.duration;
  }
  function glow(c,x,y,r,alpha,hot){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,hot?'#fff5b4':'#ffc35c');
    g.addColorStop(.24,'#ffb13a');g.addColorStop(.48,'#ec581dba');
    g.addColorStop(.76,'#b7044355');g.addColorStop(1,'#85042b00');
    c.globalAlpha=alpha;c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
  }
  function sweep(c,age,q,lethal){
    const opacity=(1-clamp((age-95)/242,0,1))**1.25;
    if(opacity<=0)return;
    const g=c.createLinearGradient(-.82,-.50,.52,.24);
    g.addColorStop(0,'#a90c4500');g.addColorStop(.31,'#af0f41a6');
    g.addColorStop(.56,'#ee2549');g.addColorStop(.81,'#ff7026');
    g.addColorStop(.95,'#ffd57d');g.addColorStop(1,'#ffd88600');
    c.save();c.translate(.09*q,.075*q);c.rotate(-.07+.13*q);
    c.globalAlpha=opacity*(lethal?.97:.89);
    c.fillStyle=g;c.beginPath();
    c.moveTo(-1,-.38);c.bezierCurveTo(-.45,-.92,.68,-.65,.58,-.06);
    c.bezierCurveTo(.52,.27,.15,.46,-.45,.44);
    c.bezierCurveTo(.05,.35,.42,.09,.38,-.16);
    c.bezierCurveTo(.32,-.57,-.41,-.66,-1,-.38);c.closePath();c.fill();
    c.globalAlpha=opacity*.92;c.strokeStyle=g;c.lineWidth=.019;c.lineCap='round';
    c.beginPath();c.moveTo(-.84,-.51);c.bezierCurveTo(-.31,-.86,.75,-.53,.61,-.04);
    c.bezierCurveTo(.53,.25,.27,.38,-.19,.46);c.stroke();
    c.globalAlpha=opacity*.52;c.lineWidth=.009;
    c.beginPath();c.moveTo(-.67,-.57);c.bezierCurveTo(-.16,-.90,.79,-.56,.66,-.13);
    c.moveTo(.60,.11);c.quadraticCurveTo(.38,.47,-.15,.52);c.stroke();
    c.restore();
  }
  function sever(c,alpha){
    if(alpha<=0)return;
    c.globalAlpha=alpha;
    const g=c.createLinearGradient(-.52,-.30,.53,.26);
    g.addColorStop(0,'#ff7b1800');g.addColorStop(.23,'#ff8938');
    g.addColorStop(.49,'#fff7bc');g.addColorStop(.63,'#ffe394');g.addColorStop(1,'#ff6a1a00');
    c.fillStyle=g;c.beginPath();c.moveTo(-.52,-.30);c.lineTo(.048,-.043);
    c.lineTo(.53,.26);c.lineTo(-.025,.046);c.closePath();c.fill();
    c.fillStyle='#ffedb3';c.beginPath();c.moveTo(.118,-.18);c.lineTo(.025,.025);
    c.lineTo(-.115,.18);c.lineTo(-.025,-.025);c.closePath();c.fill();
  }
  function embers(c,age,lethal){
    const count=lethal?20:15;
    for(let i=0;i<count;i++){
      const span=220+(i*29%190),t=clamp((age-(i%4)*8)/span,0,1);
      if(t>=1)continue;
      const angle=-2.86+(i*17%29)*.168;
      const speed=.30+(i*37%83)/100;
      const dx=Math.cos(angle),dy=Math.sin(angle);
      const distance=speed*(1-(1-t)**1.55),x=dx*distance,y=dy*distance+.22*t*t;
      const length=(.038+(i%6)*.022)*(1-.68*t),width=(i%3===0?.016:.009)*(1-.64*t);
      c.globalAlpha=.92*(1-t)**1.3;
      c.fillStyle=i%4===0?'#fff4ad':i%3===0?'#ff5d43':'#ffb447';
      c.beginPath();c.moveTo(x+dx*width,y+dy*width);
      c.lineTo(x-dx*length+dy*width,y-dy*length-dx*width);
      c.lineTo(x-dx*length-dy*width,y-dy*length+dx*width);
      c.closePath();c.fill();
    }
  }
  function draw(c,fx,width,height,groundY){
    if(fx.age>=fx.duration||!(width>0&&height>0))return;
    const size=clamp(Math.min(height*.43,width*.28),58,190);
    const y=groundY-clamp(height*.203,42,110);
    c.save();
    c.translate(fx.targetX*width,y);
    const scale=size*(fx.reduced?.58:1);
    c.scale(fx.direction*scale,scale);
    c.globalCompositeOperation='source-over';
    if(fx.reduced){
      const alpha=.72*(1-fx.age/fx.duration);
      glow(c,0,0,.47,alpha,false);sever(c,alpha);
    }else{
      const age=fx.age,q=ease(age/132);
      sweep(c,age,q,fx.lethal);
      const burst=1-ease(age/242),hot=1-ease(age/158);
      if(burst>0)glow(c,0,0,.30+.42*q,burst*(fx.lethal?.93:.79),true);
      sever(c,hot);
      embers(c,age,fx.lethal);
    }
    c.restore();
  }
  const api=Object.freeze({create,advance,draw});
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.NoctarisExecuteFX=api;
})(globalThis);
