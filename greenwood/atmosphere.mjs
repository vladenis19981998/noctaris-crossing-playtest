// Fixed, small particle budget. No timers, RAF, canvas or random gameplay draws.
export const atmosphereSpec=Object.freeze({
 mist:3,leaves:7,fireflies:10
});
export function installAtmosphere(map,{enabled=true,doc=map.ownerDocument}={}){
 if(!enabled)return null;
 const existing=map.querySelector('#map-atmosphere');if(existing)return existing;
 const layer=doc.createElement('div');layer.id='map-atmosphere';layer.setAttribute('aria-hidden','true');
 const add=(kind,props)=>{const el=doc.createElement('span');el.className='greenwood-'+kind;for(const [k,v] of Object.entries(props))el.style.setProperty(k,v);layer.append(el);};
 for(let i=0;i<atmosphereSpec.mist;i++)add('mist',{top:(2+i*31)+'%','--duration':(24+i*9)+'s','--delay':(-12-i*13)+'s'});
 for(let i=0;i<atmosphereSpec.leaves;i++)add('leaf',{'--x':(6+i*13)+'%','--duration':(19+i%3*5)+'s','--delay':(-3-i*4)+'s'});
 for(let i=0;i<atmosphereSpec.fireflies;i++)add('firefly',{'--x':(10+(i*29)%80)+'%','--y':(36+(i*17)%49)+'%','--duration':(5+i%4*1.7)+'s','--delay':(-i*.83)+'s'});
 const roads=map.querySelector('#roads');map.insertBefore(layer,roads||null);
 // Pause/hide while map is covered by a dialog or an actual battle.
 const main=map.closest('main');
 const sync=()=>{layer.hidden=doc.hidden||!!main?.inert;};
 const observer=new MutationObserver(sync);if(main)observer.observe(main,{attributes:true,attributeFilter:['inert']});
 doc.addEventListener('visibilitychange',sync);sync();
 return layer;
}
