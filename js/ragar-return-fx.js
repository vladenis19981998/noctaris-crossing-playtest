/* Painted on the exact local axe cels (not the recipient or camera origin).
   Zero gameplay dependencies; one visual owner for the arc and the contact. */
(function(root){
  const rgb=Object.freeze({edge:'#86adc2',hot:'#f1e9ce',dust:'#aeb6af'});
  const passages=Object.freeze([
    {hit:3,tail:4,pre:2,tip:[157,306],curve:[[431,66],[210,18],[62,203],[157,306]],dust:315},
    {hit:7,tail:8,pre:6,tip:[78,237],curve:[[322,283],[228,337],[90,306],[78,237]],dust:null}
  ]);
  const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
  const cubic=(p,t)=>{const a=1-t;return [a*a*a*p[0][0]+3*a*a*t*p[1][0]+3*a*t*t*p[2][0]+t*t*t*p[3][0],
    a*a*a*p[0][1]+3*a*a*t*p[1][1]+3*a*t*t*p[2][1]+t*t*t*p[3][1]];};
  function colorAt(c,color,alpha,x,y,w,h=w){
    if(alpha<=.005)return;
    w=Math.max(1,Math.round(w));h=Math.max(1,Math.round(h));
    c.globalAlpha=clamp(alpha,0,1);c.fillStyle=color;
    c.fillRect(Math.round(x-w/2),Math.round(y-h/2),w,h);
  }
  function trail(c,spec,point,frame,age,scale){
    const tail=frame===spec.tail;
    if(tail&&age>=86)return;
    const alpha=tail?.50*(1-age/86):1-age/170;
    const half=tail?2:1, n=scale<.62?38:55, from=tail?.29:.1;
    // Leave the slow backswing unlit. Alpha peaks near the fast end, tile pixels
    // are stamped along the curve ending at the measured edge of the axe.
    for(let i=0;i<=n;i++){
      const t=from+(1-from)*i/n,[x,y]=point(...cubic(spec.curve,t));
      const w=(2+32*Math.sin(Math.PI*t)*t**.60)*scale/half;
      colorAt(c,rgb.edge,alpha*(.12+.47*t),x,y,w,Math.max(1,w*.92));
    }
    for(let i=0;i<=n;i++){
      const t=.43+.57*i/n,[x,y]=point(...cubic(spec.curve,t));
      const w=(1.5+7*Math.sin(Math.PI*t)*t)*scale/half;
      colorAt(c,rgb.hot,alpha*(.38+.62*t),x,y,w,w);
      // Broken inner filigree: not a second swing, just the outer sheet catching light.
      if(t<.82&&i%4!==0){
        const [px,py]=point(...cubic(spec.curve,Math.min(1,t+.017)));
        const vx=px-x,vy=py-y, l=Math.hypot(vx,vy)||1, sep=6*scale*Math.sin(Math.PI*t)/half;
        colorAt(c,rgb.edge,alpha*.42,x-vy/l*sep,y+vx/l*sep,2.1*scale);
      }
    }
  }
  function burst(c,spec,point,age,scale){
    if(age>=155)return;
    const [x,y]=point(...spec.tip);
    const sparkLife=1-age/155, f=clamp(1-age/48,0,1);
    // Warm white spearhead glare with an icy rim. No radial fill/bloom.
    if(f>0){
      colorAt(c,rgb.edge,f*.78,x,y,26*scale,5*scale);
      colorAt(c,rgb.edge,f*.68,x,y,5*scale,19*scale);
      colorAt(c,rgb.hot,f,x,y,16*scale,3*scale);
      colorAt(c,rgb.hot,f,x,y,3*scale,12*scale);
      colorAt(c,rgb.hot,f,x,y,5*scale,5*scale);
    }
    const a=age/155;
    const speed=.15+.85*a;
    for(let i=0;i<9;i++){
      const angle=-Math.PI+((i*37+11)%113)/113*Math.PI, d=(14+(i*29+7)%52)*speed*scale;
      const xx=x+d*Math.cos(angle),yy=y+d*Math.sin(angle)+12*a*a*scale;
      colorAt(c,i%3?rgb.edge:rgb.hot,sparkLife*(i%3?.80:1),xx,yy,(i%3===0?4:2)*scale,2*scale);
      if(i%3===0&&age<85)colorAt(c,rgb.edge,sparkLife*.52,xx+3*scale,yy+1*scale,3*scale,1);
    }
    // A ground hit throws a thin band of desaturated frost grit, not a second flash.
    if(spec.dust!==null){
      const [gx,gy]=point(spec.tip[0],spec.dust);
      for(let i=0;i<7;i++){
        const dx=(i-3)*(8+13*a)*scale,dy=-a*(4+(i*11)%14)*scale;
        colorAt(c,rgb.dust,sparkLife*.39,gx+dx,gy+dy,(8-i%3)*scale,2*scale);
      }
    }
  }
  function draw(c,f,frame,scale,time,contact){
    if(!f||!(scale>0))return false;
    const s=passages.find(p=>p.hit===frame||p.tail===frame);
    if(!s)return false;
    const age=clamp(Number(time)||0,0,150);
    const dx=Math.round(-f.pivotX*scale),dy=Math.round(-f.pivotY*scale),
      sx=Math.round(f.w*scale)/f.w,sy=Math.round(f.h*scale)/f.h;
    const point=(x,y)=>[dx+x*sx,dy+y*sy];
    c.save();
    trail(c,s,point,frame,age,scale);
    if(contact===s.hit)burst(c,s,point,age+(frame===s.tail?(s.hit===3?65:70):0),scale);
    c.restore();
    return true;
  }
  const api=Object.freeze({draw,passages});
  if(typeof module==='object'&&module.exports)module.exports=api;else root.NoctarisRagarReturnVfx=api;
})(globalThis);
