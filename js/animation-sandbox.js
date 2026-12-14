// Bookmark compatibility for the retired legacy wolf preview.
(function(root){
 const url=new URL(root.location.href);
 if(!url.searchParams.has('wolfTest'))return;
 url.searchParams.delete('wolfTest');
 url.searchParams.set('modelLab','1');
 url.searchParams.set('model','wolf');
 root.location.replace(url.href);
})(window);

/* NOCTARIS Animation Canvas Sandbox 1.0
 * Opt-in with ?animationDemo=1. Draws procedural actors on a transparent
 * overlay inside #canvas-wrap; never writes to game state or existing canvas.
 */
(function(root){
 'use strict';
 if(!new URLSearchParams(root.location.search).has('animationDemo')) return;
 const Controller=root.NoctarisAnimationController;
 if(!Controller) return;
 function setup(){
  const host=document.getElementById('canvas-wrap');
  if(!host) return;
  const overlay=document.createElement('canvas');
  overlay.id='noctaris-animation-sandbox';
  Object.assign(overlay.style,{position:'absolute',inset:'0',width:'100%',height:'100%',pointerEvents:'none',zIndex:'65',imageRendering:'pixelated'});
  host.appendChild(overlay);
  const label=document.createElement('div');
  label.textContent='ANIMATION SANDBOX · 1 idle · 4 run · 5 attack · 6 hit · 7 dodge · 8 stun · 9 recover · 0 death';
  Object.assign(label.style,{position:'absolute',top:'6px',left:'6px',right:'6px',zIndex:'66',pointerEvents:'none',font:'10px monospace',color:'#f5d9a5',textShadow:'0 1px 3px #000'});
  host.appendChild(label);
  const registry=root.NoctarisAnimationManifests;
  const manifests=root.NoctarisProceduralActors;
  if(!registry||!manifests)throw new Error('Animation sandbox requires manifest registry and procedural actors');
  const heroManifest=registry.get(manifests.hero.id)||registry.register('hero',manifests.hero,{strict:true});
  const enemyManifest=registry.get(manifests.enemy.id)||registry.register('enemy',manifests.enemy,{strict:true});
  const hero=new Controller(heroManifest);
  const enemy=new Controller(enemyManifest);
  hero.setFacing(1);enemy.setFacing(-1);
  const keys={'1':'idle','4':'run','5':'attack','6':'hit','7':'dodge','8':'stun','9':'stun_recover','0':'death'};
  function keyHandler(e){
   if(e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;
   const state=keys[e.key];if(!state)return;
   hero.request(state,{force:true});
   enemy.request(state,{force:true});
  }
  root.addEventListener('keydown',keyHandler);
  const c=overlay.getContext('2d');
  let last=0,raf=0;
  function drawActor(x,y,frame,palette){
   if(root.NoctarisSpriteSheets&&root.NoctarisSpriteSheets.draw(c,frame,x,y,1))return;
   const f=frame.frame,step=frame.state==='run';
   const bob=step?(f%2?2:0):frame.state==='idle'?(f%3===0?1:0):0;
   const dead=frame.state==='dead'||frame.state==='death';
   c.save();c.translate(Math.round(x),Math.round(y));c.scale(frame.facing,1);
   c.fillStyle='rgba(0,0,0,.4)';c.fillRect(-23,-4,46,5);
   c.translate(0,-bob);
   if(dead)c.rotate(-Math.min(1,(f+1)/6)*Math.PI/2);
   c.fillStyle=palette[0];c.fillRect(-12,-50,24,27);
   c.fillStyle=palette[1];c.fillRect(-9,-65,18,15);
   c.fillStyle='#e8dca8';c.fillRect(4,-60,4,3);
   c.fillStyle=palette[2];c.fillRect(-13,-25,10,25);c.fillRect(3,-25,10,25);
   if(step){c.fillStyle=palette[2];c.fillRect(-13+(f%2?3:0),-9,10,9);}
   c.fillStyle='#9f8c74';c.fillRect(12,-45,8,22);
   if(frame.state==='attack'){c.fillStyle='#f3ca79';c.fillRect(18,-56+(f%3)*4,22,4);}
   if(frame.state==='hit'){c.fillStyle='#e95a55';c.fillRect(-15,-67,30,5);}
   if(frame.state==='stun'){c.fillStyle='#d8aaff';c.fillRect(-5,-75,10,5);}
   c.restore();
   c.fillStyle='#f0d9b1';c.font='11px monospace';c.textAlign='center';
   c.fillText(frame.entityId+' / '+frame.state+' / '+frame.frame,x,y+16);
  }
  function tick(now){
   if(!overlay.isConnected){root.removeEventListener('keydown',keyHandler);return;}
   const rect=host.getBoundingClientRect(),dpr=Math.min(2,root.devicePixelRatio||1);
   const w=Math.max(1,Math.round(rect.width*dpr)),h=Math.max(1,Math.round(rect.height*dpr));
   if(overlay.width!==w||overlay.height!==h){overlay.width=w;overlay.height=h;}
   c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,rect.width,rect.height);
   const dt=last?Math.min(.05,(now-last)/1000):0;last=now;
   hero.update(dt);enemy.update(dt);
   const y=Math.max(90,rect.height*.65);
   drawActor(rect.width*.29,y,hero.getFrame(),['#566a8a','#c1a47c','#3d465c']);
   drawActor(rect.width*.72,y,enemy.getFrame(),['#754b48','#9a8970','#423a3b']);
   raf=root.requestAnimationFrame(tick);
  }
  raf=root.requestAnimationFrame(tick);
  root.NoctarisAnimationSandbox={hero,enemy,overlay,stop(){
   root.cancelAnimationFrame(raf);root.removeEventListener('keydown',keyHandler);
   overlay.remove();label.remove();
  }};
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',setup,{once:true});
 else setup();
})(window);
