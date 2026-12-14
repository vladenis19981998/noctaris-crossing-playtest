// V9 candidate pixel UI icons. All artwork is 16x16 logical pixels.
const P={dark:'#1b1919',shade:'#493c31',stone:'#807e76',light:'#bdb9a5',white:'#e9dfbe',gold:'#d1a354',shine:'#ffe0a0',wood:'#855b3a',leaf:'#426b38',leaf2:'#8da858',red:'#9c4640',fire:'#ffb34e',blue:'#537f96',teal:'#79cfc6',iron:'#aab5bf',purple:'#9271b6',skin:'#c89165',skin2:'#edc39b',hair:'#47322b',black:'#292626'};
const R=(x,y,w,h,c)=>[x,y,w,h,c];
const art={
 camp:[R(2,12,12,2,'shade'),R(2,10,2,2,'wood'),R(4,8,2,4,'gold'),R(6,6,2,6,'gold'),R(8,3,1,10,'shine'),R(9,6,2,6,'wood'),R(11,8,2,4,'wood'),R(7,10,2,3,'dark'),R(9,12,4,1,'shine'),R(2,12,2,1,'fire'),R(3,10,1,2,'fire')],
 bridge:[R(1,12,14,2,'blue'),R(1,7,14,2,'shade'),R(2,5,3,2,'stone'),R(5,4,6,2,'light'),R(11,5,3,2,'stone'),R(2,7,2,5,'stone'),R(12,7,2,5,'stone'),R(4,7,8,2,'light'),R(5,9,2,1,'stone'),R(9,9,2,1,'stone'),R(1,13,4,1,'teal'),R(10,13,5,1,'teal')],
 ruins:[R(2,12,12,2,'shade'),R(3,4,3,9,'stone'),R(10,6,3,7,'stone'),R(2,3,5,2,'light'),R(9,5,5,2,'light'),R(4,7,2,1,'shade'),R(11,9,2,1,'shade'),R(6,12,3,1,'light'),R(1,13,3,1,'leaf2'),R(12,13,3,1,'leaf')],
 grove:[R(7,7,3,7,'wood'),R(4,12,9,2,'shade'),R(2,5,12,5,'leaf'),R(4,3,8,5,'leaf2'),R(6,1,4,3,'leaf'),R(3,6,4,2,'leaf2'),R(9,5,4,3,'leaf'),R(8,8,1,4,'teal'),R(6,13,2,1,'wood'),R(11,13,2,1,'wood')],
 village:[R(2,7,7,7,'wood'),R(1,6,9,2,'shade'),R(3,4,5,2,'red'),R(5,2,1,2,'red'),R(3,8,5,5,'gold'),R(5,10,2,4,'dark'),R(10,8,5,6,'wood'),R(9,7,7,2,'shade'),R(11,5,3,2,'red'),R(11,10,2,2,'shine')],
 tower:[R(4,5,8,9,'stone'),R(3,3,10,3,'light'),R(3,1,2,3,'stone'),R(7,1,2,3,'stone'),R(11,1,2,3,'stone'),R(7,7,2,3,'dark'),R(7,11,2,3,'shade'),R(4,9,3,1,'shade'),R(9,6,3,1,'shade'),R(2,14,12,1,'dark')],
 castle:[R(2,5,4,9,'stone'),R(10,5,4,9,'stone'),R(6,7,4,7,'shade'),R(1,3,6,3,'light'),R(9,3,6,3,'light'),R(2,1,2,3,'stone'),R(5,1,2,3,'stone'),R(9,1,2,3,'stone'),R(12,1,2,3,'stone'),R(7,9,2,5,'dark'),R(3,8,2,2,'fire'),R(11,8,2,2,'fire'),R(7,3,1,4,'wood'),R(8,3,3,2,'red')],
 dungeon:[R(2,6,12,8,'stone'),R(4,3,8,4,'light'),R(6,2,4,2,'light'),R(4,7,8,7,'dark'),R(5,6,6,2,'dark'),R(6,7,1,7,'iron'),R(9,7,1,7,'iron'),R(4,10,8,1,'iron'),R(1,9,2,2,'fire'),R(13,9,2,2,'fire')],
 golem:[R(5,1,6,4,'stone'),R(4,5,8,6,'stone'),R(1,5,3,6,'shade'),R(12,5,3,6,'shade'),R(4,11,3,4,'stone'),R(9,11,3,4,'stone'),R(6,2,1,1,'teal'),R(9,2,1,1,'teal'),R(6,6,4,3,'shade'),R(7,7,2,1,'teal'),R(5,10,6,1,'leaf'),R(3,5,2,1,'leaf2'),R(11,5,2,1,'leaf2')],
 swords:[...Array.from({length:8},(_,i)=>R(3+i,2+i,2,2,i%2?'light':'iron')),...Array.from({length:8},(_,i)=>R(11-i,2+i,2,2,i%2?'light':'iron')),R(2,2,2,2,'white'),R(12,2,2,2,'white'),R(9,10,4,2,'gold'),R(3,10,4,2,'gold'),R(12,12,2,2,'wood'),R(2,12,2,2,'wood')],
 lock:[R(5,2,6,2,'light'),R(4,4,2,4,'light'),R(10,4,2,4,'light'),R(3,7,10,7,'shade'),R(4,8,8,5,'gold'),R(7,9,2,3,'dark')],
 check:[R(2,7,2,2,'leaf2'),R(4,9,2,2,'leaf2'),R(6,11,2,2,'leaf2'),R(8,9,2,2,'leaf2'),R(10,7,2,2,'leaf2'),R(12,5,2,2,'leaf2')],
 quest:[R(6,1,4,10,'gold'),R(7,2,2,8,'shine'),R(6,12,4,3,'gold'),R(7,12,2,2,'shine')],
 merchant:[R(5,1,6,3,'wood'),R(6,4,4,2,'gold'),R(4,6,8,2,'wood'),R(2,8,12,5,'wood'),R(4,13,8,2,'shade'),R(4,8,3,4,'gold'),R(10,11,5,2,'gold'),R(10,13,5,2,'shine')],
 scroll:[R(3,2,10,11,'gold'),R(4,3,8,9,'shine'),R(2,1,12,2,'wood'),R(2,13,12,2,'wood'),R(5,5,6,1,'shade'),R(5,7,5,1,'shade'),R(5,9,6,1,'shade')],
 arrow:[R(2,7,10,3,'gold'),R(10,4,2,2,'gold'),R(12,6,2,5,'shine'),R(10,11,2,2,'gold')],
};
const colors={warrior:['iron','shade'],rogue:['leaf','dark'],mage:['blue','purple'],paladin:['gold','iron'],berserker:['red','wood'],hunter:['leaf2','leaf'],priest:['white','gold'],necromancer:['purple','dark'],garrett:['stone','red'],demo:['stone','shade']};
function face(key){
 const [hood,cloth]=colors[key]||colors.demo;
 return [R(2,12,12,4,'dark'),R(3,12,10,4,cloth),R(5,10,6,3,'skin'),R(4,3,8,8,'hair'),R(5,4,6,6,'skin'),R(6,4,4,3,'skin2'),R(5,7,2,1,'dark'),R(9,7,2,1,'dark'),R(7,8,2,2,'skin2'),R(6,10,4,1,'hair'),R(3,3,2,7,hood),R(11,3,2,7,hood),R(4,1,8,3,hood),R(6,1,4,1,'light'),R(4,11,2,3,hood),R(10,11,2,3,hood)];
}
export const storyIcons=['camp','bridge','ruins','grove','village','tower','castle'];
export function pixelIcon(key){const data=art[key]||(Object.hasOwn(colors,key)?face(key):face('demo'));return '<svg class="pixel-icon" data-icon="'+key+'" viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true" focusable="false">'+data.map(([x,y,w,h,c])=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+P[c]+'"/>').join('')+'</svg>';}
