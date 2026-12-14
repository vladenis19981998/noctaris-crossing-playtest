/* Canonical alternate Swamp combat rosters and corpse materials shared by map/frame. */
(function(root,make){
 const api=make(root);
 root.NoctarisSwampSideCombat=api;
 if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(root){
 'use strict';
 const R=Object.freeze;
const SWAMP_TROPHIES=R({
 swampLeech:R({key:'swamp-leech-sac',name:'Мешочек пиявки',price:2}),
 swampDrowned:R({key:'swamp-drowned-rag',name:'Вымокшая перевязь',price:3}),
 swampBogWitch:R({key:'swamp-witch-thread',name:'Ведьмина нить',price:4}),
 swampGuardian:R({key:'swamp-seal-fragment',name:'Осколок болотной печати',price:5}),
 swampReedArcher:R({key:'swamp-reed-arrowhead',name:'Тростниковый наконечник',price:4}),
 swampShellguard:R({key:'swamp-riveted-scale',name:'Клёпаная чешуйка',price:6}),
 swampMireHerbalist:R({key:'swamp-herb-bundle',name:'Пучок болотных трав',price:5}),
 swampReedStalker:R({key:'swamp-stalker-token',name:'Жетон лазутчика',price:5}),
 swampDrownedV3:R({key:'swamp-drowned-rag',name:'Вымокшая перевязь',price:3}),
 swampOccultHealer:R({key:'swamp-herb-bundle',name:'Пучок болотных трав',price:5}),
 swampArmoredCrab:R({key:'swamp-crab-shell',name:'Осколок шипастой клешни',price:6}),
 swampReedEffigy:R({key:'swamp-effigy-twine',name:'Бечёвка чучела',price:4}),
 swampRootHound:R({key:'swamp-root-tooth',name:'Корневой клык',price:4}),
 swampMudGolem:R({key:'swamp-golem-clay',name:'Комок зачарованной глины',price:5})
});
const outing=(id,name,description,nodeId,x,y,rosters)=>R({id,name,description,nodeId,x,y,rosters: R(rosters.map(R))});
const LEGACY_OUTINGS=R([
 outing('eel-bank','Пиявочья отмель','Расчисти сухую кромку для спасательной лодки.','causeway',19,58,[['leech','leech'],['leech','drowned','leech'],['drowned','drowned']]),
 outing('reed-bend','Тростниковая заводь','Здесь над водой ещё можно собрать цельный тростник.','causeway',34,88,[['leech','drowned'],['drowned','leech','witch'],['witch','leech']]),
 outing('bell-reach','Дальний перелив','Вода несёт звон с другой стороны излучины. Проверь, кто отвечает.','fen',40,46,[['witch','leech'],['drowned','witch','leech'],['witch','drowned']]),
 outing('lantern-rack','Сухой фонарный шест','Кто-то развесил фонари высоко над тропой. Осмотри подходы.','fen',49,42,[['drowned','drowned'],['witch','guard','leech'],['guard','drowned']]),
 outing('rope-sheds','Сарай на верёвках','В стойлах над водой остались запасы на случай обвала мостков.','settlement',65,71,[['drowned','leech'],['witch','guard','drowned'],['guard','witch']]),
 outing('ferry-ruins','Старая паромная рама','Проверь место, где держали невероятно тяжёлый паром.','settlement',76,61,[['leech','guard'],['drowned','drowned','witch'],['witch','guard']]),
 outing('sunken-rafts','Стойбище плотов','Разведай запасной выход от рыбачьих домов к большой воде.','settlement',76,82,[['guard','drowned'],['drowned','witch','drowned'],['guard','guard']])
]);
const ROSTER_2=R({
 'eel-bank':[['leech','leech'],['leech','drowned','reedArcher'],['drowned','drowned']],
 'reed-bend':[['leech','reedArcher'],['drowned','leech','witch'],['witch','reedArcher']],
 'bell-reach':[['witch','leech'],['mireHerbalist','witch','leech'],['witch','drowned']],
 'lantern-rack':[['drowned','drowned'],['witch','shellguard','leech'],['guard','drowned']],
 'rope-sheds':[['drowned','reedStalker'],['witch','guard','drowned'],['guard','mireHerbalist']],
 'ferry-ruins':[['leech','guard'],['shellguard','drowned','witch'],['witch','reedStalker']],
 'sunken-rafts':[['guard','drowned'],['reedArcher','witch','mireHerbalist'],['shellguard','reedStalker']]
});
const SWAMP_OUTINGS=R(LEGACY_OUTINGS.map(site=>ROSTER_2[site.id]?R({...site,rosters:R(ROSTER_2[site.id].map(R))}):site));
const findSite=id=>SWAMP_OUTINGS.find(x=>x.id===id);
const ROSTER_3=R({
 'eel-bank':[['crab','crab'],['crab','drownedV3','rootHound'],['drownedV3','drownedV3']],
 'reed-bend':[['crab','rootHound'],['drownedV3','effigy','crab'],['rootHound','crab']],
 'bell-reach':[['effigy','rootHound'],['healerV3','crab','drownedV3'],['effigy','drownedV3']],
 'lantern-rack':[['drownedV3','drownedV3'],['effigy','crab','rootHound'],['golem','drownedV3']],
 'rope-sheds':[['drownedV3','rootHound'],['effigy','golem','drownedV3'],['golem','healerV3']],
 'ferry-ruins':[['crab','golem'],['crab','drownedV3','effigy'],['effigy','rootHound']],
 'sunken-rafts':[['golem','drownedV3'],['rootHound','effigy','healerV3'],['crab','rootHound']]
});
function outingNode(id,run){
 const api=root.NoctarisSwamp,site=[2,3].includes(run?.rosterVersion)?findSite(id):LEGACY_OUTINGS.find(x=>x.id===id),base=api?.encounterNode({...run,nodeId:site?.nodeId});
 if(!site||!base||run?.nodeId!==site.nodeId)return null;
 const story3=run?.rosterVersion===3;
 const description=story3?({
   'eel-bank':'Расчисти берег от панцирных крабов для лодочников.',
   'reed-bend':site.description,
   'bell-reach':'К берегу прибило разбитую лодку. Убедись, что путь вокруг излучины безопасен.',
   'lantern-rack':site.description,
   'rope-sheds':site.description,
   'ferry-ruins':site.description,
   'sunken-rafts':'Расчисти старый обход от рыбачьих домов к открытой воде.'
  }[site.id]||site.description):site.description;
 const waves=(story3?ROSTER_3[site.id]:site.rosters).map((keys,i)=>({id:site.id+'-'+(i+1),title:['Подход к тропе','Переправа','Последний мосток'][i],
    enemies:keys.map(k=>api.ENEMIES[k])}));
 return {...base,name:site.name,title:site.name,intro:description,outro:'Обход открыт. Дозор получил новую безопасную тропу.',
  bossKind:undefined,waves,enemies:waves.flatMap(w=>w.enemies)};
}

 return R({SWAMP_TROPHIES,SWAMP_OUTINGS,findSite,outingNode});
});
