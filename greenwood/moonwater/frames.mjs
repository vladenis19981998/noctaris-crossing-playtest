import {sheets} from './sheets.mjs';

// Each illustrated frame gets its own foot/hip registration point. Source
// pixels keep their original aspect ratio throughout the animation.
export async function loadFrames(){
 const atlases={};
 await Promise.all(Object.keys(sheets).map(async key=>{
  const image=new Image();
  image.src=new URL('./actors/'+key+'.webp',import.meta.url);
  await image.decode();
  atlases[key]=image;
 }));
 return atlases;
}
export function playerFrames(brush,atlases){
 const {c,at,end,glow,oval}=brush;
 function draw(name,index,x,y,pivot,scale,rotation=0){
  const [sx,sy,w,h,outline]=sheets[name][index];
  at(x,y,rotation,scale);
  c.translate(-pivot,-h);
  if(outline)c.clip(new Path2D(outline));
  c.drawImage(atlases[name],sx,sy,w,h,0,0,w,h);
  end();
 }
 function shadow(x,y,z,rx){
  const strength=Math.max(.24,1-z/140);
  c.save();
  c.globalAlpha*=strength;
  oval('#02050b9d',x,y+1,rx*strength,4.6);
  glow(x,y,rx*1.6,'#01040c',.67,.1);
  c.restore();
 }
 function portrait(){
  at(32,34);
  oval('#172c3c',0,0,26);
  c.beginPath();c.arc(0,0,24,0,Math.PI*2);c.clip();
  glow(12,2,38,'#50e5d7',.8);
  c.drawImage(atlases.rogue,128,3,101,101,-26,-24,52,52);
  end();
  c.beginPath();c.arc(32,34,25,0,Math.PI*2);
  c.strokeStyle='#ffda92';c.lineWidth=1.6;c.stroke();
 }
 return {draw,shadow,portrait};
}
