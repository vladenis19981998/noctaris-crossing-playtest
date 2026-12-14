/* Derive a separate elite grade from the approved Renegade Mage atlas.
   Every frame keeps the original alpha, timing, crop and ground pivot. */
(function(root){
  'use strict';
  const cache=new WeakMap();
  const byte=v=>Math.max(0,Math.min(255,Math.round(v)));
  function grade(pixels){
    for(let i=0;i<pixels.length;i+=4){
      if(!pixels[i+3])continue;
      const r=pixels[i],g=pixels[i+1],b=pixels[i+2];
      const max=Math.max(r,g,b),min=Math.min(r,g,b);
      const light=(r*54+g*183+b*19)/256;
      let rr=r,gg=g,bb=b;
      // Preserve pale highlights/texturing while enriching purple cloth and magic.
      if(b>=g+7&&r>=g+3){
        const lift=.56+Math.min(.17,max/1200);
        const mid=Math.min(1,light/60);
        rr=r*(1-lift)+(light*.94+15*mid)*lift;
        gg=g*(1-lift)+(light*.58+4*mid)*lift;
        bb=b*(1-lift)+Math.max(b*1.04+4,light*1.25+24*mid)*lift;
      }else if(max-min<28&&light<115){
        const depth=Math.max(0,1-light/115);
        rr=r+9*depth;gg=g*(1-.09*depth);bb=b+18*depth;
      }else if(r>g+7&&g>b+4&&light<174){
        // Amber rims on existing warm leather/metal, retaining light flesh.
        const bronze=Math.min(1,(g-b)/42)*(1-light/230);
        rr=r+27*bronze;gg=g+13*bronze;bb=b-8*bronze;
      }
      pixels[i]=byte(rr);pixels[i+1]=byte(gg);pixels[i+2]=byte(bb);
    }
  }
  function createAtlas(source){
    if(cache.has(source))return cache.get(source);
    const w=source.naturalWidth||source.width,h=source.naturalHeight||source.height;
    const atlas=document.createElement('canvas');
    atlas.width=w;atlas.height=h;
    const c=atlas.getContext('2d',{willReadFrequently:true});
    if(!c||!w||!h)throw Error('Missing elite mage atlas');
    c.imageSmoothingEnabled=false;
    // Row-at-a-time processing limits temporary RGBA allocation on phones.
    for(let y=0;y<h;y+=512){
      const size=Math.min(512,h-y);
      c.drawImage(source,0,y,w,size,0,y,w,size);
      const image=c.getImageData(0,y,w,size);
      grade(image.data);
      c.putImageData(image,0,y);
    }
    cache.set(source,atlas);
    return atlas;
  }
  function drawSigil(c,x,y,{casting=false}={}){
    const rx=31,ry=7;
    c.save();c.translate(x,y);
    c.strokeStyle=casting?'#e4adfc':'#986aca';
    c.lineWidth=casting?1.6:1;
    c.globalAlpha=casting?.78:.51;
    if(casting){c.shadowColor='#ad58e6';c.shadowBlur=6;}
    c.beginPath();c.ellipse(0,0,rx,ry,0,0,2*Math.PI);c.stroke();
    if(casting){
      c.globalAlpha=.5;c.beginPath();c.ellipse(0,0,rx+7,ry+3,0,0,2*Math.PI);c.stroke();
    }
    c.shadowBlur=0;c.strokeStyle='#e3b362';c.globalAlpha=casting?.78:.56;
    for(const angle of [Math.PI*.15,Math.PI*.52,Math.PI*.88]){
      const dx=Math.cos(angle)*rx,dy=Math.sin(angle)*ry;
      c.beginPath();c.moveTo(dx-2.8,dy);c.lineTo(dx,dy-1.6);c.lineTo(dx+2.8,dy);c.lineTo(dx,dy+1.6);c.closePath();c.stroke();
    }
    c.restore();
  }
  root.NoctarisEliteRenegadeArt=Object.freeze({createAtlas,drawSigil});
})(globalThis);
