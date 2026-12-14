// Silhouette medallions. Action IDs agree with the touch and keyboard handlers.
export function medallions(brush){
 const {at,end,c,fill,line,oval,glow}=brush;
 const white='#fff4d6';
 const sigils={
  jump:'M-12 5L0 -13L12 5L0 -3ZM-9 12L0 0L9 12L0 7Z',
  dash:'M-16 -9L-4 -9L6 0L-6 10L-15 10L-4 0ZM2 -10L16 0L0 12L10 0Z',
  roll:'M-11 0A11 11 0 1 1 0 11L0 16L-10 9L0 2L0 7A7 7 0 1 0 -7 0Z',
  venom:'M6 -16L-10 2L-2 2L-7 16L10 -3L1 -3Z',
  shadow:'M-13 12Q-10 -4 13 -14Q1 -6 -3 4ZM-5 13Q-3 5 12 0L4 6Z',
  veil:'M8 -13A14 14 0 1 0 12 11Q-8 9 8 -13M8 -7L9 -2L14 0L9 1L7 6L6 1L1 -1L6 -2Z',
  death:'M-14 -7L-10 5L-6 2L0 14L6 2L10 5L14 -7L5 -2L0 -13L-5 -2ZM0 -5L4 2L0 7L-4 2Z',
  heavy:'M0 -16L12 0L0 16L-12 0ZM0 -8L-5 0L0 8L5 0Z'
 };
 return function draw(k,x,y,r,color,active,ready,seconds,occupied){
  at(x,y);
  c.globalAlpha=occupied&&!active?.45:ready?.93:.55;
  oval('#080d1a',0,0,r);
  const a=k==='attack';
  glow(0,4,r,a?'#9b4625':color,active?.97:a?.7:.21);
  for(const [rad,width,col] of [[r,1.3,color],[r-4,.7,color+'90']]){
   c.beginPath();c.arc(0,0,rad,0,Math.PI*2);c.strokeStyle=col;c.lineWidth=width;c.stroke();
  }
  if(active)glow(0,0,r*1.6,color,.32);
  if(seconds>0){
   c.fillStyle=white;c.textAlign='center';c.font='bold 19px Georgia';c.fillText(Math.ceil(seconds),0,6);
  }else if(a){
   for(const s of [-1,1]){
    at(0,0,0,s,1);
    line('#1a0d19',7,-18,19,10,-10);
    line('#f4ba60',3,-18,19,-7,8);
    fill(white,'M-12 8L7 -15L22 -23L16 -9L-6 13Z');
    fill('#e59a47','M-8 11L22 -23L16 -9L-6 13Z');
    line('#ffc162',3,-16,5,-4,17);
    end();
   }
  }else{
   at(0,0,0,r/24);
   c.fillStyle=color;c.fill(new Path2D(sigils[k]),'evenodd');end();
  }
  end();
 }
}
