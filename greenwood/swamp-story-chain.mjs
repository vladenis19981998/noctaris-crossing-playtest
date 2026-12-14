/** Narrative presentation tracks the existing chapter route without replacing
 * combat checkpoints, quest rewards, or any of the established save IDs. */
const tasks=Object.freeze([
 {id:'causeway',giver:'ostap',name:'Защитить деревню',brief:'Милена сейчас с отцом и соседями. Они живы, но не просыпаются. Твари ведьмы уже у дамбы. Если они прорвутся, деревня погибнет. Помоги отбить нападение.',goal:'Отбить три волны болотных тварей.'},
 {id:'fen',giver:'milena',name:'Проклятая гать',brief:'Я видела, как ведьма ушла к острову. Её слуги перекрыли переправу. Пробейся через них.',goal:'Победить слуг ведьмы и открыть путь на остров.'},
 {id:'settlement',giver:'ostap',name:'Двор знахаря',brief:'Я ходил на остров к знахарю, когда у нас кончались травы. За его двором есть мост к часовне. Сейчас там твари из камыша и ила. Пробейся через двор.',goal:'Открыть путь к часовне с Ведьмина острова.'},
 {id:'altar',giver:'ostap',name:'Остановить Старую ведьму',brief:'Я видел свет в бойнице часовни. Ведьма уже у алтаря. Если она откроет портал, мы не вернём души. Останови её.',goal:'Победить Старую ведьму в Затопленной часовне.'},
 {id:'heart',giver:'direct',name:'Вернуть души жителям',brief:'Я одолел ведьму, но она успела открыть портал. Глухомор ещё не выбрался целиком. Пока он слаб, у меня есть шанс победить его и вернуть души жителям.',goal:'Победить Глухомора в Чёрном провале.'}
].map(Object.freeze));
export {tasks};
export const existingReward=Object.freeze({fen:'lamps',altar:'letter',heart:'survivors'});
export function chapterChain(swamp,progress){
 const completed=new Set(progress?.completed??[]);
 const active=tasks.find(t=>!completed.has(t.id));
 const saved=swamp?.chain?.accepted;
 const run=swamp?.outing?null:swamp?.run?.nodeId;
 // Existing checkpoints count as accepted, even when saved before the chain.
 const accepted=active&&(saved===active.id||run===active.id||active.giver==='direct')?active.id:null;
 return {active:active??null,accepted,entries:tasks.map(t=>({...t,status:completed.has(t.id)?'complete':t.id===active?.id?(accepted?'accepted':'available'):'locked'}))};
}
export function acceptChapterTask(swamp,progress,id){
 const chain=chapterChain(swamp,progress);
 if(chain.active?.id!==id||chain.accepted===id)return null;
 return {...swamp,chain:{accepted:id}};
}
