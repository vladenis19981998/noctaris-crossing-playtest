// Synthesize a short metal ring plus a filtered air or impact transient.
export function cue(ctx,time,kind){
 const heavy=kind==='heavy',miss=kind==='miss',block=kind==='block';
 const duration=heavy?.43:block?.33:.21;
 const count=Math.floor(ctx.sampleRate*duration);
 const buffer=ctx.createBuffer(1,count,ctx.sampleRate);
 const wave=buffer.getChannelData(0);
 let prev=0,phase=0;
 for(let i=0;i<count;i++){
  const t=i/ctx.sampleRate,u=t/duration;
  const noise=2*Math.random()-1;
  prev+=.32*(noise-prev);
  const impact=(miss?0:Math.sin(phase))*(heavy?.43:.22)*Math.exp(-u*6);
  phase+=6.283*(heavy?48:112)*(1+3*Math.exp(-42*t))/ctx.sampleRate;
  const air=miss?prev*.4*Math.sin(u*Math.PI)**2:(noise-prev)*.42*Math.exp(-u*19)+prev*.48*Math.exp(-u*8);
  const metal=miss?0:(Math.sin(6.283*t*(block?1650:990))+Math.sin(6.283*t*(block?2410:1573)))*(block?.137:.055)*Math.exp(-u*5);
  wave[i]=Math.tanh(air+metal+impact)*Math.min(1,t*900,(1-u)*30);
 }
 const sound=ctx.createBufferSource();
 sound.buffer=buffer;sound.connect(ctx.destination);sound.start(time);
}
