// The same local anchors define the moving contact boxes and the inked bodies.
export const bodies={
 wolf:{half:43,height:80,body:58},boar:{half:45,height:83,body:65},
 spider:{half:34,height:65,body:47},swordsman:{half:22,height:114,body:102},
 brute:{half:34,height:138,body:126},ranger:{half:23,height:116,body:104},
 boss:{half:31,height:153,body:131}
};
export const form=e=>e.boss?'boss':e.role;
export function adversaries(brush){
 const {c,at,end,line,fill,oval,glow,mark}=brush;
 const ink='#070912',back='#141627',steel='#3e3544',edge='#956052',ember='#ff431d',gold='#ffd691';
 const pi=Math.PI;
 function paw(x,s,front,boar){
  const u=Math.sin(s)*14,lift=Math.max(0,Math.cos(s)*12)*(s%Math.PI===0?0:1);
  const a=front?-5:9;
  at(x,-30);
  line(ink,boar?10:7,0,-6,a+u*.44,11-lift*.4,u,27-lift);
  at(u,27-lift);
  fill(ink,'M-4 -5L3 -5L11 1L12 3H-4Z');end();end();
 }
 function wolf(run,breath,load,snap,t){
  at(-27,-41,-.24+.19*Math.sin(t*4));
  fill(ink,'M4 -7Q-12 -14 -26 -3L-23 -7Q-45 5 -51 -8Q-45 10 -31 8L-38 12Q-15 13 -11 4L-16 11L7 3Z');
  fill('#413042','M-43 1L-29 3L-12 -5L-28 6Z');end();
  for(let i=0;i<4;i++)paw(i<2?-26:21,run+(i%2^(i<2))*pi,i>=2,false);
  at((snap-load)*8,breath+load*8-snap*5);
  fill(ink,'M-38 -28Q-43 -54 -19 -53L-2 -56L-18 -62L3 -61L-8 -72L13 -65L9 -76L29 -64L40 -49L32 -26L30 -32L26 -18L14 -35L16 -29L6 -34Q-15 -41 -22 -21L-28 -27L-34 -19Z');
  fill('#231b2d','M-28 -47L-5 -54L4 -57L-3 -61L20 -59L-4 -48L3 -54Z');
  line('#c0372b',1.5,'M-6 -62L10 -56L-1 -49L17 -55M3 -43L20 -50L14 -39');
  at(28,-55,load*.26-snap*.48);
  fill(ink,'M-17 1L-15 -23L-3 -14L-1 -25L8 -14L19 -9L19 -5L34 -1L31 5L18 6L20 13L16 10L10 6L-7 12Z');
  fill('#532138','M-9 -4L8 0L21 -6L8 -4L5 -8Z');
  at(1,5,snap*.49+load*.35);
  fill(ink,'M1 1L26 4L28 1L29 7L7 10L-6 17Z');end();
  mark(ember,13,-2,5,-.29);end();end();
 }
 function boar(run,breath,load,snap){
  for(let i=0;i<4;i++)paw(i<2?-27:23,run+(i%2^(i<2))*pi,i>=2,true);
  at(4*snap,breath+load*6);
  line(ink,3,'M-33 -46Q-59 -47 -48 -58Q-38 -63 -46 -54Q-53 -51 -55 -62');
  fill(ink,'M-42 -26Q-49 -50 -28 -55L-39 -61L-20 -61L-32 -69L-7 -64L-18 -77L6 -69L2 -82L22 -68L29 -71L37 -44L26 -17L19 -21L7 -17L-8 -23L-15 -19L-29 -21L-34 -16Z');
  fill(steel,'M-25 -53L-8 -65L12 -61L-10 -58L-17 -41Z');
  fill('#622537','M-7 -55L14 -60L7 -29L2 -49L-8 -39L-14 -36Z');
  line('#d94833',1.5,'M-19 -48L-9 -55L1 -49L-9 -42L-12 -48L-7 -49');
  at(27,-45,load*.37-snap*.55);
  fill(ink,'M-14 -8L-15 -25L-3 -18L7 -24L27 3L36 2L38 15L24 19L7 24L-7 21Z');
  fill('#ffbc77','M8 11Q28 17 42 -10Q37 17 14 17Z');
  line('#ff7a39',1.4,'M-9 5Q-1 0 3 -13L19 -3');
  mark('#ff7a29',12,0,5,-.18);end();end();
 }
 function spider(run,breath,load,snap,t){
  const acid='#c9ff4f';
  at(0,breath*.8+load*8);
  for(const s of [-1,1])for(let i=0;i<4;i++){
   const k=Math.sin(run+i*pi+s)*6;
   const lift=run?Math.max(0,Math.cos(run+i*pi+s)*9):0;
   at(0,-29,0,s,1);
   const x=19+i*7,y=-13-i*6+k;
   line(i%2?ink:back,4,0,0,x,y,x+7,2);
   at(x,y,0);
   fill(ink,'M-2 2L-3 -7L4 -1L6 8Z');end();
   line(ink,2.4,x+7,1,x+13+k,28-load*7-lift);
   line('#797843',1.3,x-5,y+5,x-1,y+1,x+1,y+6);end();
  }
  at(-13,-36,.12*Math.sin(t*4));
  fill(ink,'M-16 4L-24 -20L-12 -14L-15 -24L10 -16L25 7L9 16L-9 12Z');
  line('#528e4f',2,'M-13 -11L-6 3L4 -1L12 5M-6 -11L5 -6L10 -8');
  mark(acid,-2,-6,3,.6);end();
  at(13+snap*8,-23+snap*5);
  oval(ink,0,0,17,13);
  for(let i=-1;i<2;i++)mark(acid,8+i*6,-4+Math.abs(i)*2,2.3);
  fill(ink,'M-6 5L-9 15L1 21L-2 10L8 5L14 17L21 6L19 0L15 10L12 2Z');
  end();end();
 }
 function knight(e,run,breath,load,snap,bow,t,phase){
  const giant=e.role==='brute',lord=e.boss;
  const accent=lord?['','#ffb237','#ff512e','#ff2262'][phase]:bow?'#ff8e4a':ember;
  const chest=giant?1.48:lord?1.2:1,lean=load*-7+snap*14;
  at(0,0,0,lord?1.15:giant?1.1:1,lord?1.22:giant?1.14:1);
  for(const s of [-1,1]){
   const x=s*(16+Math.sin(run)*16+snap*9),up=run?Math.max(0,Math.cos(run)*s*13):0;
   line(ink,giant?15:11,0,-47,x*.8+5,-25-up,x,-5-up);
   at(x,-up);
   fill(ink,'M-7 -15L7 -17L6 -8L15 -4L15 0H-7Z');
   line(steel,2,-3,-12,6,-14);end();
  }
  at(lean,breath+load*6);
  if(lord||bow){
   at(0,-82,.1*Math.sin(t*4));
   fill(lord?'#36162a':back,'M0 -3Q-41 22 -59 76L-34 61L-39 74L-20 61L-24 72L7 44Z');
   line(lord?'#883242':steel,2,'M-6 8Q-32 25 -48 60L-30 47');end();
  }
  at(0,0,0,chest,1);
  fill(ink,'M-19 -69L-25 -76L-14 -84L9 -87L22 -81L16 -55L12 -47L21 -28L8 -32L3 -24L-3 -36L-21 -31L-13 -51Z');
  fill(steel,'M-16 -75L0 -66L17 -76L4 -61L0 -54L-4 -61Z');
  fill(ink,'M-25 -76L-28 -93L-16 -85L-18 -98L-2 -84L-3 -70L-19 -62Z');
  line(edge,2,'M-22 -76L-12 -81L-5 -78M-14 -47L12 -51');
  line(accent,1.3,'M0 -65L6 -70L10 -65L6 -59ZM-15 -72L-8 -68');end();
  at(2,-88,load*-.22+snap*.29);
  if(lord||giant){
   fill(ink,'M-12 0L-15 -15L-6 -20L7 -20L16 -13L13 7L2 12Z');
   fill(ink,'M-9 -9Q-29 -10 -27 -36L-20 -24L-22 -34L-13 -18L-1 -15L13 -20L24 -36Q24 -9 11 -9Z');
   line(edge,1.5,'M-17 -19L-7 -13L2 -17L15 -14L21 -24');
   if(lord){
    fill('#913446','M-7 -14L-16 -35L-4 -26L2 -43L9 -23L16 -31L12 -15Z');
    line(gold,1,'M-9 -23L2 -19L10 -22M2 -37V-21');
   }
   line(steel,2,'M-6 -9L5 -4L14 -10M5 -4L5 6');
  }else{
   fill(ink,bow?'M-15 7Q-19 -25 5 -24L17 -10L13 -9L10 7Z':'M-14 3L-12 -12L-17 -19L4 -13L13 -18L16 -2L11 8Z');
   at(-5,0,.18*Math.sin(t*4));fill('#5b1e32','M4 -3L-9 -3L-39 -13L-31 -6L-48 -6L-24 0L-15 4L-33 10L1 5Z');end();
   line('#93343b',3,-11,-7,14,-10);
  }
  mark(accent,10,-4,5,-.17);end();
  if(bow){
   const pull=load*24;
   line(ink,10,7,-73,39,-66);
   line(ink,9,-14,-72,-23,-60,18-pull,-66);
   at(40,-66);
   line(ink,3,'M-15 -43Q19 -7 0 1Q15 11 -17 41');
   line(accent,1,-15,-43,-21-pull,0,-17,41);
   if(e.wind>0)line(gold,2,-21-pull,0,20,0);
   end();
  }else{
   line(ink,giant?14:9,-12,-73,-27,-57,-20,-42);
   const swing=-.6-load*1.9+snap*1.19;
   at(10,-71,swing);
   line(ink,giant?15:10,0,0,17,7,34,0);
   at(33,0);
   line('#452732',4,-9,0,22,0);line(ink,4,6,-11,6,11);
   if(giant){
    fill(ink,'M8 0L20 -9L22 -24L53 -18L57 -27L61 10L56 22L20 24L24 12Z');
    line(accent,2,'M24 -15L48 -9L54 0L41 9L34 2L41 -4L45 1M26 18L50 15');
   }else{
    fill(ink,'M7 -6L41 -4L60 -12L45 2L7 6Z');
    line(accent,1.7,'M7 5L42 1L58 -10');
   }
   end();end();
  }
  end();end();
 }
 return function foe(e,clock,floor,phase){
  const run=e.walk?clock*11:0,breath=2*Math.sin(3*clock+e.x*.01);
  const wind=e.wind>0?1-e.wind/e.total:0;
  const load=Math.sin(Math.min(1,wind*1.32)*pi*.63)*Math.min(1,(1-wind)*5);
  const snap=Math.max(0,wind*5-4,e.recover>0?e.recover/e.recovery:0);
  const height=bodies[form(e)].height;
  at(e.x,floor-e.y,0,e.face,1);
  c.globalAlpha=Math.max(0,1-e.dead*1.8);
  if(e.armor>clock){
   glow(0,-64,105,'#ff401e',.6);
   for(let j=0;j<3;j++){
    at(0,-65,j*2.094+clock*3);line(gold,2,'M-38 -68Q-2 -89 36 -65');end();
   }
  }
  if(e.poison>0)glow(0,-height*.4,70,'#99ff22',.52);
  if(e.wind>0)glow(0,-height*.56,height*.96,'#ff3300',.7*wind);
  if(e.launched||e.fallen>0||e.dead){
   c.translate(0,-20);
   c.rotate(e.dead?-Math.min(1,e.dead*6)*1.47:e.launched?-.6:-1.44*Math.min(1,e.fallen*5));
   c.translate(0,26);
  }else if(e.hit>0)c.transform(1,0,e.hit*1.14,1,0,0);
  const creature={wolf,boar,spider}[e.role];
  if(creature)creature(run,breath,load,snap,clock);
  else knight(e,run,breath,load,snap,e.role==='ranger'&&(!e.boss||(e.wind>0||e.recover>0?e.shooting:phase===1)),clock,phase);
  // Readable tells are attached to the attacker, including missed blows.
  if((snap>.06||wind>.89)&&!e.shooting&&e.hp){
   c.globalAlpha*=Math.min(1,snap*1.6);
   if(creature){
    at(42,-30,-.3);
    for(let i=0;i<3;i++){
     c.translate(0,7);fill('#ff784e','M-16 -6Q19 -7 53 6Q14 0 -16 -2Z');
    }
    end();
   }else{
    at(10,-63,.7*snap,1.1);
    fill('#e7302b88','M30 -94Q136 -46 78 47Q99 -35 30 -94Z');
    line('#ffb655',1.8,'M52 -83Q127 -25 78 47');
    end();
   }
  }
  end();
 }
}
