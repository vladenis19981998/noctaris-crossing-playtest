/* Chapter IV content; the Chapter III save/transport remains compatible. */
export const RAVEN_REGION='Вороний Холм';
// Keep raven-hospital as the save/checkpoint ID for the former final location.
export const RAVEN_ROAD='raven-road',RAVEN_CEMETERY='raven-cemetery',RAVEN_HOSPITAL='raven-hospital',RAVEN_WARDS='raven-wards';
export const RAVEN_VILLAGE='raven-village',RAVEN_CHAPEL='raven-chapel',RAVEN_BRIDGE='raven-bridge';
export const RAVEN_IDS=Object.freeze([RAVEN_ROAD,RAVEN_VILLAGE,RAVEN_CEMETERY,RAVEN_CHAPEL,RAVEN_HOSPITAL,RAVEN_BRIDGE,RAVEN_WARDS]);
export const isRavenNode=id=>RAVEN_IDS.includes(id);
export const ravenSide=id=>id===RAVEN_BRIDGE?'outing':id===RAVEN_WARDS?'dungeon':null;
const speech=(who,text)=>({who,text});
const unit=(name,folk,role,level,art,height,stats,trophy)=>({name,folk,role,level,art,height,stats,trophy});
export const RAVEN_ENEMIES={
 ravenWolf:unit('Чёрный волк','wolf','quick',29,'blackWolf',105,[265,38,7,82,16],'Клок чёрной шерсти'),
 ravenInfantry:unit('Павший пехотинец','undead','heavy',30,'ravenInfantryApproved',149,[296,40,9,92,19],'Погнутая пряжка пехотинца'),
 ravenBoneArcher:unit('Костяной лучник','undead','ranged',30,'ravenArcherApproved',144,[241,40,6,93,20],'Костяной наконечник'),
 ravenBoneCaster:unit('Скелет-заклинатель','undead','ranged',31,'ravenCasterApproved',146,[252,42,7,108,22],'Обугленная подвеска'),
 ravenGhoul:unit('Вурдалак','undead','quick',31,'ravenGhoulApproved',145,[290,43,8,105,22],'Почерневший коготь'),
 ravenGreyHealer:unit('Серый лекарь','human','elite',31,'ravenGreyHealerApproved',152,[395,42,10,136,35],'Кадило серого лекаря'),
 ravenFleshGolem:unit('Мясной голем','undead','stagger',32,'ravenFleshGolemApproved',177,[424,44,12,134,28],'Скоба голема'),
 ravenStitch:unit('Сшивень','undead','boss',32,'ravenStitchApproved',186,[655,47,13,203,62],'Потемневший тесак Сшивня'),
 ravenNecromancer:unit('Северин','human','boss',34,'ravenSeverinApproved',164,[810,49,12,270,95],'Трактат Северина'),
 ravenShroud:unit('Саванный страж','undead','boss',32,'ravenShroud',163,[576,45,13,178,42],'Погребальная застёжка стража'),
 ravenAgna:unit('Серая лекарка Агна','human','boss',33,'ravenAgna',155,[621,44,11,190,49],'Рунная склянка Агны'),
 ravenSrostok:unit('Сросток','undead','boss',34,'ravenSrostokApproved',189,[824,49,15,254,79],'Железная скоба Сростка')
};
const level=(id,name,rank,point,after,intro,outro,enemies,tells,story={})=>({
 id,name,level:rank,point,after,arena:id,intro,outro,goal:story.goal||'',side:ravenSide(id),
 waves:[{title:name,enemies,tells,miniBoss:story.miniBoss,aftermath:story.aftermath}],hub:false
});
export const RAVEN_NODES=[
 level(RAVEN_ROAD,'Лесной тракт',29,[15,76],['storm-gate'],
  [speech('Дозорный Чернохвоя','Ты с Кряжа? Туман стоит третий день. Вчера у вех я узнал пехотинца, которого сам хоронил после войны. Проверь, кто гонит мёртвых по тракту к Чернохвою.')],
  [speech('Дозорный Чернохвоя','Тракт свободен, но лекарь уже успел нагнать мёртвых к домам у колодца. Возвращайся в Чернохвой, пока они не вошли во дворы.')],
  ['ravenWolf','ravenInfantry','ravenGhoul','ravenGreyHealer'],
  {ravenGreyHealer:speech('Серый лекарь','Отойди. Когда он встанет, ты сам поймёшь, зачем мы здесь.')},
  {goal:'Расчистить тракт и узнать, кто поднимает солдат.',miniBoss:{name:'Серый лекарь у вех',style:'road'},
   aftermath:{1:[speech('Герой','На мертвеце всё ещё армейская пряжка. Но следы ведут не с поля боя, а от могил.')]} }),
 level(RAVEN_VILLAGE,'Чернохвой',30,[50,72],[RAVEN_ROAD],
  [speech('Дозорный Чернохвоя','Вывели людей из крайних дворов, но мёртвые держат колодец. Вурдалак прячется у водостока: как стихает стрельба, он идёт к дверям.')],
  [speech('Дозорный Чернохвоя','Колодец снова наш. Вурдалак пролез через водосток со стороны могил. Дозор закроет решётку; к кладбищу теперь можно пройти через старые ворота.')],
  ['ravenInfantry','ravenBoneArcher','ravenGhoul'],
  {ravenBoneArcher:speech('Дозорный Чернохвоя','Видишь лук у колодца? Пригнись, пока он натягивает тетиву.'),
   ravenGhoul:speech('Герой','Вот откуда он лез. Не дам ему нырнуть обратно в водосток.')},
  {goal:'Снять осаду у колодца и вернуть дозору улицу.',miniBoss:{name:'Вурдалак у колодца',style:'well'}}),
 level(RAVEN_CEMETERY,'Братские могилы',31,[24,43],[RAVEN_ROAD,RAVEN_VILLAGE],
  [speech('Дозорный Чернохвоя','Здесь хоронили тех, кто не пережил дорогу. Если найдёшь книгу учёта, посмотри, кто открывал могилы.')],
  [speech('Герой','У всех вскрытых могил одна запись: «Отнесён в церковь». Расписался Северин.'),
   speech('Дозорный Чернохвоя','Он лечил наших во время войны: тогда в старой церкви устроили лазарет. Дорога туда идёт через заброшенную часовню. У нижних палат отдельный вход.')],
  ['ravenInfantry','ravenBoneArcher','ravenBoneCaster','ravenStitch'],
  {ravenStitch:speech('Герой','На нём не одна форма. Это обрывки мундиров из разных могил.')},
  {goal:'Пройти через могилы и добраться до книги с записями Северина.',
   aftermath:{2:[speech('Герой','В этих могилах нет ни одного целого гроба. Книгу надо искать у последнего склепа.')]} }),
 level(RAVEN_CHAPEL,'Заброшенная часовня',32,[88,34],[RAVEN_ROAD,RAVEN_VILLAGE,RAVEN_CEMETERY],
  [speech('Дозорный Чернохвоя','В войну здесь перевязывали раненых. Теперь хранитель ризницы запер проход к церкви и поднимает часовых, как только наши подходят к двери.')],
  [speech('Герой','Проход свободен. В первых записях Северин ещё называл их по именам. Дальше вместо имён только номера могил. Иду в церковь.')],
  ['ravenBoneCaster','ravenInfantry','ravenGreyHealer'],
  {ravenGreyHealer:speech('Хранитель ризницы','Северина здесь нет. Он у своих больных. А этих я пока не отпускаю.')},
  {goal:'Открыть проход через ризницу к Старой церкви.',miniBoss:{name:'Хранитель ризницы',style:'vestry'}}),
 level(RAVEN_HOSPITAL,'Старая церковь',33,[75,18],[RAVEN_ROAD,RAVEN_VILLAGE,RAVEN_CEMETERY,RAVEN_CHAPEL],
  [speech('Герой','Во время войны раненых укладывали прямо в нефе. Теперь у алтаря горят свечи за тех, кого уже похоронили.')],
  [speech('Дозорный Чернохвоя','Мёртвые больше не выходят к воротам. Мы расчистим дорогу к Взморью.'),
   speech('Герой','Северина больше нет. Но в нижних палатах остались его ученики. Дозор может вернуться туда отдельно.')],
  ['ravenGhoul','ravenFleshGolem','ravenBoneCaster','ravenNecromancer'],
  {ravenNecromancer:speech('Северин','Не наступай на повязки. Я только что их сменил.')},
  {goal:'Остановить Северина у алтаря, пока он не поднял новых мёртвых.',
   aftermath:{1:[speech('Герой','У алтаря стоят койки. Он всё ещё думает, что лечит их.')]} }),
 level(RAVEN_BRIDGE,'Старый мост',31,[36.5,83],[RAVEN_VILLAGE],
  [speech('Дозорный Чернохвоя','Помоги открыть мост: по нему носят припасы в деревню. До войны страж брал там пошлину. Теперь он не пропускает даже тех, кого при жизни знал в лицо.')],
  [speech('Герой','Страж пал. На его перевязи такая же метка, как на мертвецах у ворот.'),
   speech('Дозорный Чернохвоя','Значит, Северин и здесь поднимал людей. Мост теперь наш. Я отправлю за мешками, пока туман не сгустился.')],
  ['ravenWolf','ravenBoneArcher','ravenInfantry'],
  {ravenInfantry:speech('Герой','До войны он стоял у цепи. Даже теперь не уходит с поста.')},
  {goal:'Освободить переправу, чтобы в Чернохвой снова могли доставлять припасы.',miniBoss:{name:'Мёртвый страж моста',style:'bridge'}}),
 level(RAVEN_WARDS,'Нижние палаты',34,[89,61],[RAVEN_ROAD,RAVEN_VILLAGE,RAVEN_CEMETERY],
  [speech('Дозорный Чернохвоя','Тела увозили через эту дверь. Внизу морг, перевязочная и дальняя палата. Если остановишь тех, кто там работает, мы закроем вход.')],
  [speech('Дозорный Чернохвоя','Агна и Сросток больше не поднимутся. Мы запираем нижние палаты. Остальные дороги открыты.')],
  ['ravenShroud','ravenAgna','ravenSrostok'],
  {ravenShroud:speech('Герой','Под саванами шевелятся пальцы. Страж уже заметил меня.'),
   ravenAgna:speech('Агна','Не отвлекай меня. Я почти вернула ему пульс.'),
   ravenSrostok:speech('Герой','Он ещё стоит ко мне спиной, а рука уже тянется вперёд.')},
  {goal:'Пройти морг и перевязочную, остановить Агну и Сростка.'})
];
