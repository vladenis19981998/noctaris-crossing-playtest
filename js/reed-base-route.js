(function(){
'use strict';
if(new URLSearchParams(location.search).get('locationHub')!=='reed-base'||window.parent===window)return;
const backdrop=new Image();backdrop.src='assets/location-routes/reed-base.webp';
const ok=backdrop.decode(),WORLD=3776,HEIGHT=400,FLOOR=311,END=3340,MEET=1540;
let phase='boot',binding,heroX=0,cam=0,held=false,wasWalking=false,trace=[],frame=0,walk,talk,label;
function dims(){const {width,height}=binding.dims(); return {width,height,view:width*HEIGHT/height};}
function updateButtons(){
 walk.hidden=!['approach','after'].includes(phase);
 talk.hidden=phase!=='village';
 label.textContent='Камышовая деревня · безопасная зона';
 if(phase==='done')label.textContent='Камышовая деревня';
}
function init(api){
 binding=api;document.body.classList.add('reed-preview');const d=dims();heroX=d.view*.38;
 const styles=document.createElement('style');styles.textContent=`
#reed-controls{position:absolute;z-index:140;display:flex;flex-direction:column;align-items:center;gap:6px;bottom:15px;left:50%;transform:translateX(-50%);white-space:nowrap;pointer-events:none}
#reed-controls span{padding:5px 12px;color:#eddfb3;background:#171d16ef;border:1px solid #87906e;border-radius:4px;font:bold 12px Georgia,serif}
#reed-controls button{display:block;min-width:110px;min-height:42px;padding:4px 14px;border:1px solid #9a855e;border-radius:5px;color:#f9e3b4;background:#302819ee;font:bold 14px Georgia,serif;touch-action:none;pointer-events:auto}
#reed-controls button[hidden]{display:none}
body.reed-preview :is(#attack-orbit,#support-orbit,#combat-upgrade-tray){display:none!important}
#greenwood-prologue-dialogue[data-prologue-scene="reed-base"]{position:fixed;inset:auto 3% 13% auto;margin:0;box-sizing:border-box;width:min(410px,52vw);max-width:52vw;max-height:70vh;z-index:2000;padding:13px 15px 11px;background:#1a2016ee;border:1px solid #ac925a;border-radius:6px;color:#e3ddbd;font-size:clamp(12px,1.8vw,15px);box-shadow:0 12px 30px #03050499}
#greenwood-prologue-dialogue[data-prologue-scene="reed-base"] .prologue-dialogue-step{display:block;color:#a89c70;font-size:10px;text-align:right}
#greenwood-prologue-dialogue[data-prologue-scene="reed-base"] .dialogue-speaker-row{min-height:42px}
#greenwood-prologue-dialogue[data-prologue-scene="reed-base"] .dialogue-portrait{display:inline-grid;width:38px;height:38px;margin-right:8px;vertical-align:middle}
#greenwood-prologue-dialogue[data-prologue-scene="reed-base"] .dialogue-portrait img{width:38px;height:38px;object-fit:contain;image-rendering:pixelated}
#greenwood-prologue-dialogue[data-prologue-scene="reed-base"] .mobile-dialogue-actions{display:flex;justify-content:flex-end;gap:8px}
#greenwood-prologue-dialogue[data-prologue-scene="reed-base"] #greenwood-dialogue-next{width:auto!important;background:#493820!important;min-height:36px}
#greenwood-prologue-dialogue::backdrop{background:transparent!important;backdrop-filter:none!important}
`;document.head.append(styles);
 const controls=document.createElement('div');controls.id='reed-controls';
 label=document.createElement('span');walk=document.createElement('button');walk.id='reed-forward';walk.type='button';walk.textContent='Вперёд →';
 talk=document.createElement('button');talk.id='reed-talk';talk.type='button';talk.textContent='Поговорить с Миленой';
 controls.append(label,walk,talk);document.getElementById('canvas-wrap').append(controls);
 walk.addEventListener('pointerdown',e=>{walk.setPointerCapture?.(e.pointerId);e.preventDefault();held=true;});
 for(const type of ['pointerup','pointercancel','lostpointercapture'])walk.addEventListener(type,()=>{held=false;});
 window.addEventListener('keydown',e=>{if(e.code==='ArrowRight'&&['approach','after'].includes(phase)){e.preventDefault();held=true;}});
 window.addEventListener('keyup',e=>{if(e.code==='ArrowRight')held=false;});
 talk.onclick=()=>{
  if(phase!=='village')return;
  phase='talk';updateButtons();
  binding.talk(()=>{phase='after';updateButtons();});
 };
 phase='approach';updateButtons();sync();
}
function sync(){const d=dims();const p=binding.player();p.x=p.targetX=(heroX-cam)/d.view;}
function tick(dt){
 if(!binding)return;
 const moving=['approach','after'].includes(phase)&&held;
 if(moving){
  const max=phase==='approach'?MEET:END;
  heroX=Math.min(max,heroX+Math.min(dt,40)*.31);
  const d=dims(),goal=Math.max(0,Math.min(WORLD-d.view,heroX-d.view*.39));
  cam=Math.max(cam,Math.min(goal,cam+Math.min(dt,40)*.35));binding.walk();
  if(heroX>=max){phase=phase==='approach'?'village':'done';held=false;binding.idle();updateButtons();}
 }else if(wasWalking)binding.idle();
 wasWalking=moving;sync();
 if(++frame%3===0&&trace.length<600)trace.push({phase,heroX,cam});
}
 window.NoctarisRoadSurfaces?.warm('reed-base');
function draw(c,W,H,ground){
 if(!binding)return false;
 const scale=H/HEIGHT, y=Math.round(ground-FLOOR*scale),x=-Math.round(cam*scale),w=Math.round(backdrop.naturalWidth*scale),h=Math.round(backdrop.naturalHeight*scale);
 c.save();c.imageSmoothingEnabled=false;c.drawImage(backdrop,x,y,w,h);
 if(y>0)c.drawImage(backdrop,0,0,backdrop.naturalWidth,1,x,0,w,y);
 if(y+h<H)c.drawImage(backdrop,0,backdrop.naturalHeight-1,backdrop.naturalWidth,1,x,y+h,w,H-y-h);
 window.NoctarisRoadSurfaces?.draw(c,'reed-base',W,H,Math.max(1,Math.min(H-1,Math.round(ground))),-x);
 c.restore();return true;
}
window.NoctarisReedBaseRoute={ready:ok,init,tick,draw,inspect:()=>({phase,heroX,cam,trace,background:backdrop.currentSrc})};
})();
