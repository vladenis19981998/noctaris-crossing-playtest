/* Ground-level, forward-travelling Shockwave artwork. This renderer is read-only. */
(function(root){
  const RELEASE_MS=470, TAIL_MS=340;
  const unit=t=>Math.max(0,Math.min(1,t));
  const ease=t=>1-(1-unit(t))**3;
  const hash=n=>((n*47+17)%101)/101;
  function frame(action,width){
    if(!(width>0)||!action||!action.released)return null;
    const age=Math.max(0,action.elapsed-RELEASE_MS),tail=action.hit?Math.max(0,action.elapsed-action.impact):0;
    if(action.hit&&tail>=TAIL_MS)return null;
    const q=action.hit?1:unit(age/action.travel);
    return {age,tail,q,start:action.start*width,end:action.end*width,
      dir:Math.sign(action.end-action.start)||1,x:(action.start+(action.end-action.start)*q)*width};
  }
  function poly(c,points){
    c.beginPath();c.moveTo(points[0],points[1]);
    for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
    c.closePath();c.fill();
  }
  function dust(c,x,y,rx,ry,alpha,hot=false){
    c.save();c.translate(x,y);c.scale(rx,ry);
    const g=c.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,hot?'#fff5b4':'#c3a078a8');
    g.addColorStop(.30,hot?'#ffc645e8':'#92776290');
    g.addColorStop(.64,hot?'#e83b426b':'#9a65402e');
    g.addColorStop(1,'#c0642000');
    c.globalAlpha=alpha;c.fillStyle=g;c.fillRect(-1,-1,2,2);
    c.restore();
  }
  function fracture(c,x,y,size,age,seed,dir){
    const t=unit(age/265);
    if(t>=1)return;
    const k=1+(hash(seed)-.5)*.8, a=(1-t)**1.4;
    dust(c,x-dir*t*size*.21,y-size*(.05+t*.33),size*(.32+t*.27),size*(.17+t*.18),.56*a);
    c.save();c.translate(x,y);c.scale(dir*size*k,size);
    const crack=[-.49,-.011,-.21,.021,-.11,-.048,.13,.06,.24,.006,.42,.04];
    c.beginPath();c.moveTo(crack[0],crack[1]);
    for(let j=2;j<crack.length;j+=2)c.lineTo(crack[j],crack[j+1]);
    c.lineJoin='round';c.lineWidth=.065;c.strokeStyle='#2d1f20';c.globalAlpha=a*.78;c.stroke();
    c.lineWidth=.085;c.strokeStyle='#d54c3466';c.globalAlpha=a;c.stroke();
    c.lineWidth=.036;c.strokeStyle='#ff993c';c.globalAlpha=a*.96;c.stroke();
    c.lineWidth=.014;c.strokeStyle='#fff0ad';c.stroke();
    c.beginPath();c.moveTo(.13,.06);c.lineTo(.11,.11);c.lineTo(.24,.17);
    c.moveTo(-.11,-.048);c.lineTo(-.065,-.127);c.lineTo(.015,-.144);
    c.strokeStyle='#ffb643';c.lineWidth=.021;c.stroke();
    c.beginPath();c.moveTo(.24,.006);c.lineTo(.31,-.076);c.lineTo(.43,-.103);
    c.moveTo(-.21,.021);c.lineTo(-.30,.09);c.lineTo(-.44,.11);
    c.stroke();
    c.restore();
  }
  function rubble(c,x,y,size,age,seed,burst,dir){
    const span=burst?315:235, count=burst?17:5;
    for(let i=0;i<count;i++){
      const n=seed+i*13,t=unit((age-(i%3)*9)/span);
      if(t>=1||age<(i%3)*9)continue;
      const shape=.044+hash(n)*.07, loft=.37+hash(n+8)*(burst?.86:.55);
      const xx=x+dir*size*((hash(n+9)-.37)*t*2+(i%4-1.6)*.08);
      const yy=y-size*loft*4*t*(1-t);
      c.save();c.translate(xx,yy);c.scale(size*shape,size*shape);c.rotate((hash(n+6)-.5)*(2+5*t));
      c.globalAlpha=(1-t)**.8;c.fillStyle=i%3===0?'#544454':'#705243';
      poly(c,[-1,.42,-.75,-.53,.1,-1,.91,-.44,.68,.67,-.29,.94]);
      c.fillStyle=i%3===0?'#d59778':'#bf905a';poly(c,[-.75,-.53,.1,-1,.91,-.44,.14,-.27,-.28,.6,-1,.42]);
      c.fillStyle='#ffce7e';poly(c,[-.75,-.53,.1,-1,.91,-.44,.1,-.77]);
      c.restore();
    }
  }
  function crest(c,x,y,size,q,dir){
    c.save();c.translate(x,y);c.scale(dir*size,size);
    const g=c.createLinearGradient(-1.3,-.08,.44,-.8);
    g.addColorStop(0,'#7e202700');g.addColorStop(.28,'#a73735ad');g.addColorStop(.54,'#ec692c');
    g.addColorStop(.78,'#ffc64f');g.addColorStop(1,'#fff4b7');
    c.fillStyle=g;
    const pulse=.83+.17*Math.sin(q*Math.PI*5);
    c.scale(1,pulse);
    c.beginPath();c.moveTo(-1.32,-.02);
    c.bezierCurveTo(-.68,-.08,-.42,-.28,-.38,-.50);
    c.lineTo(-.51,-.82);c.lineTo(-.18,-.60);c.lineTo(-.02,-.98);
    c.bezierCurveTo(.44,-.65,.50,-.27,.20,-.08);
    c.bezierCurveTo(.04,.04,-.60,.14,-1.32,-.02);c.closePath();c.fill();
    c.fillStyle='#ffedaf';
    poly(c,[-1.12,-.009,-.38,-.11,-.20,-.32,-.14,-.51,-.025,-.39,.025,-.73,.19,-.46,.14,-.21,.38,-.11,.04,.027,-.53,.04]);
    c.strokeStyle='#ffb04e';c.lineWidth=.025;c.lineCap='round';
    c.beginPath();c.moveTo(-.66,-.13);c.quadraticCurveTo(-.22,-.46,-.28,-.71);
    c.moveTo(.18,-.85);c.quadraticCurveTo(.62,-.52,.40,-.22);c.stroke();
    c.restore();
  }
  function ring(c,x,y,size,t,alpha,color='#ffe0a2'){
    c.save();c.strokeStyle=color;c.globalAlpha=alpha;c.lineWidth=Math.max(.6,2.4*(1-t));
    c.beginPath();c.ellipse(x,y,size*(.21+1.10*t),size*(.06+.29*t),0,0,Math.PI*2);c.stroke();c.restore();
  }
  function sparks(c,x,y,size,age,dir){
    c.save();
    for(let i=0;i<22;i++){
      const t=unit(age/(150+hash(i+55)*145));if(t>=1)continue;
      const vx=(hash(i+37)-.36)*2.8,vy=.30+hash(i+2)*1.45;
      const xx=x+dir*size*vx*t,yy=y+size*(-vy*t+.58*t*t)-size*.08;
      c.globalAlpha=(1-t)*.92;c.strokeStyle=i%5===0?'#94f4fb':i%3===0?'#ff8040':'#fff0ab';c.lineWidth=i%3===0?2:1.3;
      c.beginPath();c.moveTo(xx,yy);c.lineTo(xx-dir*vx*size*.10,yy+vy*size*.09);c.stroke();
    }
    c.restore();
  }
  function erupt(c,x,y,size,age,dir){
    if(age>=220)return;
    const open=ease(age/83),fade=(1-unit(age/220))**1.25;
    c.save();c.translate(x,y);c.scale(dir*size,size*Math.max(.2,open));
    for(let i=0;i<5;i++){
      const origin=(i-2)*.24,tip=origin+(i-2)*.21;
      const height=.82+(1-Math.abs(i-2)*.31)*.92;
      const g=c.createLinearGradient(0,.1,0,-height);
      g.addColorStop(0,'#de4e2790');g.addColorStop(.28,'#ffb637');
      g.addColorStop(.71,i%2?'#ffdf89':'#fff6ca');g.addColorStop(1,'#fae08600');
      c.globalAlpha=fade*(i===2?1:.73);c.fillStyle=g;
      poly(c,[origin-.22,.06,tip-.11,-height*.60,tip,-height,tip+.10,-height*.71,origin+.21,.06]);
    }
    c.globalAlpha=fade*.67;c.strokeStyle='#8de5fa';c.lineWidth=.018;
    c.beginPath();c.moveTo(-.71,.04);c.quadraticCurveTo(-.52,-.65,-.99,-1.34);
    c.moveTo(.50,.07);c.quadraticCurveTo(.83,-.50,.97,-1.37);c.stroke();
    c.restore();
  }
  function wakeArc(c,x,y,size,dir){
    c.save();c.translate(x,y);c.scale(dir*size,size);
    c.globalAlpha=.78;c.lineWidth=.027;c.strokeStyle='#96edff';c.lineCap='round';
    c.beginPath();c.moveTo(-.35,-.061);c.quadraticCurveTo(.60,-.12,.36,-.87);c.stroke();
    c.globalAlpha=.38;c.lineWidth=.012;c.strokeStyle='#ff89ac';
    c.beginPath();c.moveTo(-.53,.036);c.quadraticCurveTo(.81,-.16,.54,-.74);c.stroke();
    c.restore();
  }
  function draw(c,width,groundY,action,reduced=false){
    const f=frame(action,width);if(!f)return;
    const size=reduced?Math.max(32,Math.min(72,groundY*.205,width*.14)):
      Math.max(38,Math.min(92,groundY*.267,width*.17));
    const {x,start,end,age,dir,tail}=f;
    if(reduced){
      if(action.hit&&tail>=165)return;
      const alpha=action.hit?.62*(1-tail/165):.64;
      dust(c,x,groundY-4,size*.59,size*.23,alpha,true);
      ring(c,x,groundY,size,.21,alpha);return;
    }
    const distance=Math.abs(end-start),count=Math.max(2,Math.min(9,Math.ceil(distance/(size*.89))));
    for(let i=0;i<count;i++){
      const p=i/count, passed=age-p*action.travel;if(passed<0||passed>=265)continue;
      const px=start+(end-start)*p;
      fracture(c,px,groundY+size*.06,size,passed,12+i,dir);
      rubble(c,px,groundY,size,passed,39+i*5,false,dir);
    }
    if(!action.hit){
      dust(c,x-dir*size*.25,groundY-size*.23,size*1.25,size*.59,.87,true);
      crest(c,x-dir*size*.26,groundY+2,size*.72,f.q,dir);
      crest(c,x,groundY,size,f.q,dir);
      wakeArc(c,x,groundY,size,dir);
      sparks(c,x,groundY,size,82,dir);
    }else{
      const k=ease(tail/255),opacity=(1-unit(tail/TAIL_MS))**1.5;
      dust(c,end,groundY-size*.40,size*(.72+.72*k),size*(.58+.32*k),opacity*.96,true);
      fracture(c,end,groundY+size*.06,size*1.44,tail,43,dir);
      erupt(c,end,groundY,size,tail,dir);
      ring(c,end,groundY,size,k,opacity*.95);
      if(tail>=48)ring(c,end,groundY,size*1.30,ease((tail-48)/248),opacity*.86,'#8de5fa');
      if(tail>=108)ring(c,end,groundY,size*1.48,ease((tail-108)/230),opacity*.53,'#ffab58');
      rubble(c,end,groundY,size,tail,177,true,dir);
      sparks(c,end,groundY,size,tail,dir);
    }
  }
  const api=Object.freeze({frame,draw});
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.NoctarisShieldWaveFX=api;
})(globalThis);
