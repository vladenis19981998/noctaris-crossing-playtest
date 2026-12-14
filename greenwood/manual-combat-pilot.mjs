// Opt-in from Greenwood inspection only. The lab never receives the save or reports campaign results.
const experimentalOrigin="https://noctaris-manual-arena.heartyaster8.chatgpt.site";
const routes=Object.freeze({1:'ink',2:'inkcross'});
export function manualTrialURL({enabled,inspection,campaign,region,node}){
 if(enabled!==true||inspection!==true||campaign!==true||region!=='greenwood'||!Object.hasOwn(routes,node))return null;
 const u=new URL(experimentalOrigin);
 u.searchParams.set('route',routes[node]);
 return u.href;
}
