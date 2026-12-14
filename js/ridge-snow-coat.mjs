const wolf=[[29,29],[43,73],[58,118],[79,171],[105,211],[135,229],[175,242],[255,255]];
const bear=[[29,29],[39,78],[49,121],[62,168],[81,207],[103,229],[139,242],[255,255]];
const coatLuts=Object.fromEntries([['ridgeWolf',wolf],['ridgeBear',bear]].map(([kind,knots])=>[kind,Uint8ClampedArray.from({length:256},(_,luma)=>{
 if(luma<=knots[0][0])return luma;
 for(let i=1;i<knots.length;i++){
  const [x,y]=knots[i];
  if(luma<=x){const [x0,y0]=knots[i-1];return y0+(y-y0)*(luma-x0)/(x-x0);}
 }
 return luma;
})]));
export function applySnowCoat(pixels,kind){
 const lut=coatLuts[kind];
 if(!lut)return pixels;
 for(let i=0;i<pixels.length;i+=4){
  if(!pixels[i+3])continue;
  const r=pixels[i],g=pixels[i+1],b=pixels[i+2];
  const luma=(r*54+g*183+b*19+128)>>8, chroma=Math.max(r,g,b)-Math.min(r,g,b);
  // Keep the black contour, eye whites, coloured wound details and accents.
  if(luma<=29||chroma<10||r-g>=61&&g-b<=30||b>r||g>r)continue;
  const tone=lut[luma],blue=tone<185?11:5;
  pixels[i]=tone-(tone<195?8:1);
  pixels[i+1]=tone;
  pixels[i+2]=Math.min(255,tone+blue);
 }
 return pixels;
}
export function ridgeSnowAtlas(image,kind){
 if(!Object.hasOwn(coatLuts,kind))return image;
 const result=document.createElement('canvas');
 result.width=image.naturalWidth;
 result.height=image.naturalHeight;
 const ctx=result.getContext('2d',{willReadFrequently:true});
 ctx.drawImage(image,0,0);
 const frame=ctx.getImageData(0,0,result.width,result.height);
 applySnowCoat(frame.data,kind);
 ctx.putImageData(frame,0,0);
 return result;
}
