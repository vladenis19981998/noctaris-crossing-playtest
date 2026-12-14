// Preview data based on Lore Bible §§30, 39, 40, 46. Coordinates are provisional.
export const nodes = [
  {
    "id": 1,
    "name": "Лесная опушка",
    "level": "1–2",
    "requires": [],
    "x": 24,
    "y": 82,
    "waves": 3,
    "enemies": "Волк, кабан, разбойники, Старший налётчик",
    "quest": "Пропавший обоз",
    "dialogue": [
      {
        "speaker": "Гаррет",
        "text": "Обоз должен был прибыть вчера. Без оружия мои люди не смогут отбить Подгорье."
      },
      {
        "speaker": "Герой",
        "text": "Проверю Лесную опушку. Если обоз ещё там, верну его."
      }
    ],
    "after": "На опушке найден пропавший обоз. Дальше путь лежит к Старой переправе."
  },
  {
    "id": 2,
    "name": "Старая переправа",
    "level": "2–3",
    "requires": [
      1
    ],
    "x": 48,
    "y": 67,
    "waves": 4,
    "enemies": "Волк, кабан, паук, разбойник, лучник",
    "quest": "Застава на переправе",
    "dialogue": [
      {
        "speaker": "Томас",
        "text": "Думал, так и останусь у брода. Спасибо, что вытащил меня."
      },
      {
        "speaker": "Герой",
        "text": "Куда Изгои увозят награбленное?"
      },
      {
        "speaker": "Томас",
        "text": "В старые руины. А пленников гонят к роще. Поторопись, пока следы не остыли."
      }
    ],
    "after": "Томас освобождён. Можно проверить склады в руинах и тропу через рощу."
  },
  {
    "id": 3,
    "name": "Забытые каменные руины",
    "level": "3–5",
    "requires": [
      2
    ],
    "x": 23,
    "y": 48,
    "waves": 4,
    "enemies": "Паук, медведь, разбойники, маг",
    "quest": "Склад Изгоев",
    "dialogue": [
      {
        "speaker": "Гаррет",
        "text": "В руинах их склад. Там припасы, отнятые у наших деревень."
      },
      {
        "speaker": "Герой",
        "text": "Вернём провиант жителям. Заодно оставим Варрена без запасов."
      }
    ],
    "after": "В складе отбит провиант. Отсюда Варрен снабжал разбойников, засевших в Подгорье."
  },
  {
    "id": 4,
    "name": "Роща старых корней",
    "level": "4–6",
    "requires": [
      2
    ],
    "x": 70,
    "y": 48,
    "waves": 5,
    "enemies": "Волк, медведь, паук, разбойники, маг, элитный мечник",
    "quest": "Тропа беглецов",
    "dialogue": [
      {
        "speaker": "Герой",
        "text": "На большой дороге дозор. Попробую пройти через рощу."
      },
      {
        "speaker": "Гаррет",
        "text": "Ищи старую охотничью тропу. Отметь путь, чтобы мои люди смогли пройти следом."
      }
    ],
    "after": "Охотничья тропа выводит к Подгорью в обход дозора."
  },
  {
    "id": 5,
    "name": "Подгорье",
    "level": "6–7",
    "requires": [
      3,
      4
    ],
    "x": 48,
    "y": 32,
    "waves": 5,
    "enemies": "Разбойники, лучник, тяжёлый боец, маг, элитный мечник",
    "quest": "Отбить Подгорье",
    "dialogue": [
      {
        "speaker": "Гаррет",
        "text": "Склад отбит, обход найден. Пора вернуть Подгорье."
      },
      {
        "speaker": "Марта",
        "text": "Неужели можно выходить? Мы столько ночей просидели в подвале…"
      },
      {
        "speaker": "Герой",
        "text": "Разбойники ушли. Все ваши родные здесь?"
      },
      {
        "speaker": "Марта",
        "text": "Нет. Брата увели на Северную заставу. Прошу, найди его."
      }
    ],
    "after": "Подгорье освобождено. Брата Марты и других заложников ищи на Северной заставе."
  },
  {
    "id": 6,
    "name": "Северная застава",
    "level": "7–9",
    "requires": [
      5
    ],
    "x": 30,
    "y": 16,
    "waves": 5,
    "enemies": "Лучник, разбойники, тяжёлый боец, элитный мечник, элитный маг-отступник, Варрен",
    "quest": "Правая рука Рейнара",
    "dialogue": [
      {
        "speaker": "Варрен",
        "text": "В Казематах я гнил за решёткой. Теперь у меня оружие, люди и весь этот тракт."
      },
      {
        "speaker": "Герой",
        "text": "Отпусти пленников, Варрен."
      },
      {
        "speaker": "Варрен",
        "text": "Они за воротами. Хочешь их забрать — сначала одолей меня."
      }
    ],
    "after": "Варрен побеждён, заложники на заставе освобождены. Найден ключ от крепости."
  },
  {
    "id": 7,
    "name": "Крепость Рейнара",
    "level": "9–10",
    "requires": [
      6
    ],
    "x": 73,
    "y": 12,
    "waves": 5,
    "enemies": "Разбойник, лучник, тяжёлый боец, элитный мечник, элитный маг-отступник, телохранитель Рейнара, Рейнар",
    "quest": "Конец Изгоев",
    "dialogue": [
      {
        "speaker": "Рейнар",
        "text": "Корона бросила этот край. Я открыл Казематы и собрал людей, которых она списала со счетов."
      },
      {
        "speaker": "Герой",
        "text": "И теперь твои люди грабят тех, кого ты обещал защищать."
      },
      {
        "speaker": "Рейнар",
        "text": "Я не отдам Зеленолесье обратно короне."
      },
      {
        "speaker": "Гаррет",
        "text": "Всё кончено. Утром первый обоз снова пойдёт по тракту."
      },
      {
        "speaker": "Герой",
        "text": "Надеюсь, теперь деревни смогут жить спокойно."
      },
      {
        "speaker": "Гаррет",
        "text": "Есть тревожная весть из Камышовой деревни. Люди не просыпаются, у дамбы видели болотных тварей. Найди Остапа и Милену."
      }
    ],
    "after": "Рейнар побеждён. Стража возвращается на дороги Зеленолесья. Открываются Туманные топи."
  }
];
export const links=nodes.flatMap(n=>n.requires.map(id=>[id,n.id]));
export function unlocked(id,completed){const n=nodes.find(n=>n.id===id);return !!n&&n.requires.every(k=>completed.includes(k));}
export function complete(id,completed){return unlocked(id,completed)?Array.from(new Set([...completed,id])).sort((a,b)=>a-b):[...completed];}
export function finished(completed){return nodes.every(n=>completed.includes(n.id));}
export function dungeonUnlocked(completed,level){return completed.includes(3)&&level>=5;}

// Candidate positions on the clean 1671×941 art, pending technical approval.
export const storyPositions=[[17,87],[42,65],[17,45],[65,50],[43,34],[27,20],[71,19]];
export const specialPositions={dungeon:[91,40],worldboss:[91,67]};
export const routePaths={
 '1-2':'M17 87 Q25 79 32 74 T42 65',
 '2-3':'M42 65 Q32 58 25 53 T17 45',
 '2-4':'M42 65 Q52 69 57 61 T65 50',
 '3-5':'M17 45 Q28 43 32 37 T43 34',
 '4-5':'M65 50 Q56 41 52 38 T43 34',
 '5-6':'M43 34 Q33 29 30 25 T27 20',
 '6-7':'M27 20 Q35 15 40 21 Q47 25 54 21 T71 19'
};
export const grindSites=[
  {id:'g1',x:10,y:66,name:'Лесная поляна'},
  {id:'g2',x:40,y:16,name:'Заросшая тропа'},
  {id:'g3',x:54,y:31,name:'Каменный овраг'},
  {id:'g4',x:78,y:51,name:'Глухая чаща'},
  {id:'g5',x:33,y:82,name:'Старый брод'},
  {id:'g6',x:59,y:76,name:'Заброшенный привал'},
  {id:'g7',x:77,y:82,name:'Лесной холм'}
];
export function rollGrindSites(random=Math.random){
  const pool=[...grindSites],active=[];
  while(active.length<3)active.push(pool.splice(Math.floor(random()*pool.length),1)[0].id);
  return active;
}
export function replaceGrindSite(active,id,random=Math.random){
  if(!active.includes(id))return [...active];
  const pool=grindSites.filter(s=>!active.includes(s.id));
  const next=pool[Math.floor(random()*pool.length)];
  return next?active.map(x=>x===id?next.id:x):[...active];
}
