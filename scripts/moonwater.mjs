// Bundle the arena into a single local HTML file with no network or save access.
// Run from the repository root with node scripts/moonwater.mjs [output.html].
import {readFileSync,writeFileSync} from 'node:fs';
const directory='greenwood/moonwater/';
const battle=readFileSync('greenwood/silhouette.mjs','utf8');
import {sheets} from '../greenwood/moonwater/sheets.mjs';
const layers=['sheets','frames','art','beasts','rogue','effects','hud','audio'];
const background=readFileSync(directory+'valley.png').toString('base64');
const images=Object.fromEntries(Object.keys(sheets).map(key=>[key,'data:image/webp;base64,'+readFileSync(directory+'actors/'+key+'.webp').toString('base64')]));
const code='const embeddedActors='+JSON.stringify(images)+';\n'+layers.map(key=>readFileSync(directory+key+'.mjs','utf8').replace(/^import .*$/gm,'')).join('\n')
 .replace("new URL('./actors/'+key+'.webp',import.meta.url)",'embeddedActors[key]')+
 battle.replace(/^import .*$/gm,'').replace("new URL('./moonwater/valley.png',import.meta.url)","'data:image/png;base64,"+background+"'");
const page=`<!doctype html><html lang="ru"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,user-scalable=no,viewport-fit=cover">
<title>Noctaris · Старая переправа</title>
<style>
body{margin:0;background:#091423;color:#ffdf9c;text-align:center;font:20px Georgia;overflow:hidden}
main{position:absolute;inset:0;display:grid;place-content:center}
button{color:#ffdf9c;font:inherit;border:1px solid #d59d58;background:#121d2a;padding:14px 36px}
aside{display:none;position:absolute;inset:0;background:#091423;z-index:2147483647}
@media (orientation:portrait){aside{display:grid;place-content:center;padding:1em}}
</style>
<main><p>Старая переправа</p><button hidden>Ещё раз</button></main>
<aside>Поверните устройство горизонтально</aside>
<script type="module">
${code}
const roster=['wolf','boar','spider','bandit','bandit','ranger','ranger'].map((kind,i)=>({
 kind,maxHp:[98,108,93,98,112,95,148][i],atk:[15,17,12,20,17,22,21][i],def:[2,4,2,4,6,3,5][i]
}));
const restart=document.querySelector('button');
async function start(){
 restart.hidden=true;
 await playCrossing({level:2,hp:142,maxHp:142,atk:15,def:6,gold:10},roster,won=>{
  document.querySelector('p').textContent=won?'Переправа свободна':'Поражение';
  restart.hidden=false;
 });
}
restart.onclick=start;
start();
</script></html>`;
writeFileSync(process.argv[2]||'moonwater.html',page);
