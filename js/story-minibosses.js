/* Named closing encounters. The roster, sprite, rewards and quest identity stay intact. */
(function(root,factory){
 'use strict';
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.NoctarisStoryMinibosses=api;
})(globalThis,function(){
 'use strict';
 const interrupt='ПРЕРВИ ИЛИ ЗАЩИТИСЬ';
 const move=(id,label,verb,windup,power,hint,extra={})=>Object.freeze({
  id,label,verb,windup,power,hint,cue:interrupt,animation:'heavy_attack',interruptible:true,...extra
 });
 const row=(id,kind,name,line,archetype,hpMult,moves,extra={})=>Object.freeze({
  id,kind,name,line,archetype,hpMult,moves:Object.freeze(moves),...extra
 });
 const zones=Object.freeze({
  greenwood:Object.freeze({
   2:row('toll-keeper','ranger','Клем, сборщик пошлин','За переправу платят все. Томас не заплатил. Ты за него?','ranger',1.45,[
    move('clem-signal-arrow','Метка сборщика','прикладывает к тетиве стрелу с красной лентой',1570,1.18,'Если не защититься от сигнальной стрелы, метка усилит следующий обычный выстрел.',{markMs:4200,markPower:1.35,cue:'МЕТКА УСИЛИТ СЛЕД. ВЫСТРЕЛ'})
   ]),
   3:row('storekeeper','renegadeMage','Силван, хранитель склада','За этим добром ещё вернутся люди Рейнара. Тебе оно не достанется.','necromancer',1.44,[
    move('silvan-ash-ward','Пепельная завеса','чертит защитный круг',1580,0,'Сбей завесу или подожди, пока она рассеется.',{noRush:true,guardMs:1920,guardMultiplier:.38,openingMs:1650,openingPower:1.22,cue:'БЕЙ ПОСЛЕ ЗАВЕСЫ'}),
    move('silvan-ash-flare','Вспышка углей','сжимает в ладони горящие угли',1640,1.27,'Защита не даст вспышке отнять часть ресурса.',{resourceDrainPct:.14})
   ]),
   4:row('grove-hunter','veteran','Бран, ловчий Изгоев','Нашёл обходную тропу? Теперь попробуй по ней вернуться.','swordsman',1.30,[
    move('bran-low-cut','Подсечка клинком','отводит клинок к земле',1640,1.13,'Парируй или заблокируй удар, чтобы не получить кровотечение.',{bleedTurns:3,bleedPower:.17})
   ]),
   5:row('village-enforcer','veteran','Гарт, сборщик дани','Рейнар велел брать зерно, а не просить. Кто за Подгорье заступится, ляжет здесь.','swordsman',1.36,[
    move('gart-debt','Два взмаха','поднимает меч для двух ударов',1670,1.53,'Между ударами есть пауза. Прибереги защиту для второго.',{hits:2,hitGapMs:690,beatCue:true,cue:'ЗАЩИТИСЬ ОТ ВТОРОГО'})
   ])
  }),
  swamp:Object.freeze({
   causeway:row('causeway-keeper','swampDrownedV3','Утопший смотритель','Из-под настила слышен глухой стук. Утопший смотритель вцепляется в край гати.','swordsman',1.43,[
    move('causeway-silt-grab','Хватка из-под гати','тянется к ногам из-под настила',1640,1.24,'Прерви хватку или защити ноги: настил не даст быстро вырваться.',{heroDelayMs:720,stunMs:480})
   ],{silent:true}),
   fen:row('fen-shell','swampArmoredCrab','Шипоклешень','Панцирь в водорослях шевелится. Краб перегородил единственный проход к посёлку.','brute',1.34,[
    move('fen-spined-shell','Шипастый заслон','прижимается к настилу и смыкает клешни',1510,0,'Подожди, пока он раскроет панцирь: тогда удары будут сильнее.',{noRush:true,guardMs:1700,guardMultiplier:.42,openingMs:2100,openingPower:1.32,cue:'БЕЙ, КОГДА РАСКРОЕТСЯ'}),
    move('fen-shell-snap','Удар клешнёй','разводит клешни для захвата',1570,1.42,'Встречай раскрытую клешню щитом или уклоняйся.',{stunMs:360})
   ],{silent:true}),
   settlement:row('root-watch','swampRootHound','Чёрный Корень','Из-под двери выбегает гончая. Между корнями в её груди мерцает украденная душа.','brute',1.47,[
    move('root-double-bite','Двойной укус','вжимается в землю перед броском',1510,1.47,'Гончая кусает дважды и оставляет рваные раны. Не трать защиту на замах.',{hits:2,hitGapMs:430,bleedTurns:2,bleedPower:.15,cue:'ДВА УКУСА · ЗАЩИТИСЬ'})
   ],{silent:true})
  }),
  ridge:Object.freeze({
   'frost-entry':row('frost-tracker','ridgeOrcSkirmisher','Краг Следопыт','Волки согнали вас с тракта. Я думал, дозор пришлёт кого посерьёзнее.','orc',1.41,[
    move('krag-frost-hook','Подсечка древком','меняет хват и целит ниже пояса',1560,1.25,'Прерви подсечку или защити ноги: иначе следующий ответный удар запоздает.',{heroDelayMs:1080,cue:'ПРЕРВИ ПОДСЕЧКУ'})
   ]),
   'ice-lake':row('ragar','ridgeOrcCommander','Рагар, орочий командир','Дварфы ушли, а зерно оставили. Зачем тебе умирать за чужие мешки?','orc',1,[
    move('ragar-ice-cleave','Рассечение у саней','заносит топор сбоку',1690,1.23,'Прерви замах или отрази топор, чтобы избежать кровотечения.',{bleedTurns:2,bleedPower:.20,cue:'ПРЕРВИ РАССЕЧЕНИЕ'}),
    move('ragar-return-cleave','Обратный замах','отводит топор для второго удара',1700,1.60,'Рагар бьёт топором повторно после короткой паузы. Оставь защиту для второго удара.',{hits:2,hitGapMs:550,animation:'return_cleave_attack',beatCue:true,cue:'ЗАЩИТИСЬ ОТ ВТОРОГО'})
   ],{existing:true}),
   'old-mine':row('mine-overseer','ridgeOrcSkirmisher','Драг, надсмотрщик штольни','Эту руду будут копать для Урграма. Хочешь увести рудокопов? Попробуй.','orc',1.39,[
    move('drag-support-blow','Удар по крепи','замахивается на подпорку',1770,1.37,'Прерви удар по крепи: осыпь может ненадолго оглушить.',{stunMs:820,cue:'ПРЕРВИ ОБВАЛ'})
   ]),
   watchtower:row('tower-ogre','ridgeOgreMiner','Брог Пепельный','Брог сидит у огня. Кто лезет наверх, тот летит вниз!','ogre',1.35,[
    move('brog-cinder-swing','Взмах над жаровней','раскачивает тяжёлую кирку у огня',1780,1.40,'Прерви взмах или закройся щитом: от удара можно ненадолго потерять равновесие.',{stunMs:670,cue:'ПРЕРВИ ВЗМАХ КИРКОЙ'}),
    move('brog-braced-pick','Упор киркой','упирает кирку в ступень и закрывается',1540,0,'Пережди упор: Брогу нужно время, чтобы вытащить кирку.',{noRush:true,guardMs:1510,guardMultiplier:.54,openingMs:1500,openingPower:1.24,cue:'БЕЙ ПОСЛЕ УПОРА'})
   ])
  })
 });
 const all=Object.freeze(Object.values(zones).flatMap(zone=>Object.values(zone)));
 const byId=new Map(all.map(p=>[p.id,p]));
 function get(area,id){
  const zone=Object.hasOwn(zones,area)?zones[area]:null;
  return zone&&Object.hasOwn(zone,id)?zone[id]:null;
 }
 function promote(enemy,area,id){
  const record=get(area,id);
  if(!record||!enemy||enemy.kind!==record.kind||enemy.isBoss||enemy.miniBoss||enemy.storyMiniBoss)return enemy;
  const hp=Number.isFinite(enemy.hp)&&enemy.hp>0?Math.ceil(enemy.hp*record.hpMult):enemy.hp;
  const maxHp=Number.isFinite(enemy.maxHp)&&enemy.maxHp>0?Math.ceil(enemy.maxHp*record.hpMult):enemy.maxHp;
  return {...enemy,hp,maxHp,name:record.existing?enemy.name:record.name,
    storyMiniBoss:Object.freeze({id:record.id,baseName:enemy.name,line:record.line,silent:!!record.silent,existing:!!record.existing})};
 }
 function forEnemy(enemy){
  const record=byId.get(enemy?.storyMiniBoss?.id);
  return record?.kind===enemy?.kind?record:null;
 }
 function choose(enemy,index=0){
  const record=forEnemy(enemy);
  if(!record)return null;
  const turn=Math.max(0,Number.isFinite(index)?Math.floor(index):0);
  return record.moves[turn%record.moves.length];
 }
 function profile(enemy,index=0){
  const record=forEnemy(enemy),m=choose(enemy,index);
  return m?{...m,name:m.label,period:2,poise:record.existing?96:77,archetype:record.archetype,boss:false,storyMiniBoss:true,casMove:m}:null;
 }
 return Object.freeze({get,promote,move:choose,profile,all});
});
