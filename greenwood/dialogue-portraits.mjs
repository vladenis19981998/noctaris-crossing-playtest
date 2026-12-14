import {setHeroPortrait} from './hero-portraits.mjs?v=rogue-pixel-2';
const cast=new Map([
 ['гаррет','garrett'],['томас','thomas'],['марта','martha'],['варрен','varren'],
 ['рейнар','reynard'],['эдмунд','edmund'],['милена','milena'],['остап','ostap'],['мара','mara']
]);
const ravenCast=new Map([
 ['дозорный чернохвоя','watch'],['северин','severin'],
 ['серый лекарь','healer'],['серый лекарь у вех','healer'],['хранитель ризницы','healer'],['агна','agna']
]);
const heroSpeakers=new Set(['герой','героиня']);
export function dialogueSpeakerName(speaker,heroClass){
 return heroClass==='rogue'&&heroSpeakers.has(String(speaker??'').trim().toLowerCase())?'Героиня':speaker||'';
}
const heroClasses=new Set(['warrior','rogue','mage','paladin','berserker','hunter','priest','necromancer']);
const portraitGlows=new WeakMap();
const rimFrames=[
 {boxShadow:'0 0 0 1px #22140c,0 2px 6px #000b,inset 0 0 0 1px #ebce8866'},
 {boxShadow:'0 0 0 1px #ffe2a4,0 0 12px #f4bc6588,inset 0 0 0 1px #ffe2a4',offset:.2},
 {boxShadow:'0 0 0 1px #22140c,0 2px 6px #000b,inset 0 0 0 1px #ebce8866'}
];
export function setDialoguePortrait(slot,speaker,heroClass){
 if(!slot)return;
 const key=String(speaker??'').trim().toLowerCase();
 const raven=ravenCast.get(key);
 const portrait=raven?'raven-'+raven:cast.get(key)??(heroSpeakers.has(key)?'hero':null);
 const pose=portrait==='hero'&&heroClasses.has(heroClass)?heroClass:'demo';
 const renderKey=portrait==='hero'?'hero:'+pose:portrait??'';
 if(slot.getAttribute('data-dialogue-render')===renderKey)return;
 const changedSpeaker=slot.dataset.portrait!==portrait;
 const row=slot.closest?.('.dialogue-speaker-row');
 if(row){
  if(portrait)row.dataset.speakerSide=portrait==='hero'?'hero':'npc';
  else delete row.dataset.speakerSide;
 }
 slot.setAttribute('data-dialogue-render',renderKey);
 portraitGlows.get(slot)?.cancel();
 portraitGlows.delete(slot);
 slot.hidden=!portrait;
 slot.replaceChildren();
 if(slot.dataset.portrait?.startsWith('raven-'))slot.style.removeProperty('background');
 if(!portrait){delete slot.dataset.portrait;return;}
 slot.dataset.portrait=portrait;
 if(portrait==='hero')setHeroPortrait(slot,pose);
 else if(raven)slot.style.background='center / cover no-repeat url('+new URL('../assets/ui/raven-dialogue-'+raven+'.webp',import.meta.url).href+')';
 if(changedSpeaker&&slot.animate&&!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches){
  portraitGlows.set(slot,slot.animate(rimFrames,{duration:460,easing:'ease-out'}));
 }
}

export function setDialogueScene(panel,lines){
 const speakers=new Set(lines.map(({speaker})=>String(speaker??'').trim().toLowerCase()));
 // Keep the mood tied to the scene when the hero answers or a clue appears.
 if(speakers.has('рейнар')) panel.dataset.dialogueScene='moonlight';
 else if(speakers.has('гаррет')) panel.dataset.dialogueScene='torchlight';
 else delete panel.dataset.dialogueScene;
}
