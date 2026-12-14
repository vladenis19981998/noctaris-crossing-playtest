/* Veridan Casemates adapter. The campaign owns saves; the combat frame owns simulation. */
const casParams=new URLSearchParams(location.search);
const ridgeQuery=casParams.get('ridgeChapter')==='1';
const ridgeRequestedNode=casParams.get('ridgeNode');
const swampQuery=ridgeQuery||casParams.get('swampChapter')==='1'; // Shared wave director; interludes still chapter-specific.
const swampRequestedNode=casParams.get('swampNode');
const casQuery=swampQuery||casParams.get('greenwoodCasemates')==='1';
const casBossDir = {casWarden:'warden',casExecutioner:'executioner',casCommandant:'commandant'};
const casBossNewDir = {casWarden:'warden-v3',casExecutioner:'executioner-v2'};
const casBossCandidates = kind => [swampQuery?swampKinds[kind]:casBossNewDir[kind],casBossDir[kind]].filter(Boolean);
const casBossSources = Object.create(null);
const casBackdropDir = {
  causeway:'causeway',fen:'fen',settlement:'settlement',altar:'altar',heart:'heart',
  corridors:'corridors',corridor:'corridors',barracks:'barracks',
  command:'command-hall','command-hall':'command-hall',commandHall:'command-hall'
};
function casAsset(path){
  const url=new URL(noctarisAsset(path)||path,document.baseURI);
  url.searchParams.set('art',swampQuery?'swamp-motion-rc4':'rc2');
  return url.href;
}
const casAssetImages = new Map(), casBossLoads = new Map();
let casFirstCommandant = false;
let casRun = null, casResume = null, casSection = 'corridors', casStep = null;
let casClearPending = false, casScenePanel = null, casSnapshotSerial = 0;
function casImage(url,transform=null) {
  if(!casAssetImages.has(url)) {
    const image = new Image();
    image.src = url;
    casAssetImages.set(url,image.decode().then(()=>transform?transform(image):image).catch(error=>{casAssetImages.delete(url);throw error;}));
  }
  return casAssetImages.get(url);
}
const casBackgrounds = {};
async function casLoadBackground(section,variant=null) {
  const name=ridgeQuery?section:casBackdropDir[section]||'corridors',base='assets/backgrounds/'+(ridgeQuery?'ridge':swampQuery?'swamp':'casemates')+'/';
  if(ridgeQuery&&!/^[a-z-]+$/.test(name))throw Error('Неверная арена Грозового Кряжа.');
  if(ridgeQuery&&name.startsWith('raven-')){
    casBackgrounds[name]??=await casImage(casAsset('assets/location-routes/'+(name==='raven-hospital'?'raven-church':name)+'.webp'));return name;
  }
  const load=async(key,file)=>casBackgrounds[key]||(casBackgrounds[key]=await casImage(casAsset(base+file)));
  if(swampQuery&&variant===name+'-alt'){
    try{await load(variant,'variants/'+variant+'.webp');return variant;}
    catch(error){console.warn('Swamp alternate unavailable, using established arena:',name,error.message);}
  }
  await load(name,name+'.webp');return name;
}
let casContactFx = null;
function casContact(){
  return casContactFx||=window.NoctarisCasematesVisuals?.create(makeCanvas);
}
function casMotionEnabled(){
  return !!(casRun&&gameSettings.effects&&!executeReducedMotion.matches);
}
function casContactStep(dt){
  if(!casRun)return;
  const fx=casContact(),enabled=casMotionEnabled();
  if(!fx)return;
  if(!enabled){fx.update(0,false);return;}
  if(isGameplayPaused())return;
  fx.update(dt,true);
  const v=currentEnemyVisual,a=v?.anim,cfg=a&&SPRITE_CFG[a.key];
  if(v&&a&&cfg)fx.observeStep(v,{
    x:v.x,kind:v.kind,key:a.key,frame:a.frame,count:cfg.frames,
    contactFrames:cfg.casContactFrames,visible:v.visible,
    dead:v.dead,lift:shieldWaveLift(v)
  });
}
function casContactImpact(attacker,target,prepared){
  if(!casMotionEnabled()||!target?.visible||target.dead||shieldWaveLift(attacker)>1)return;
  if(prepared?.casMove?.guardMs||prepared?.eliteRift)return;
  casContact()?.impact(target.x,attacker?.kind);
}
function casDrawContact(c,W,ground){
  const fx=casContact();
  if(!fx)return;
  const actors=[];
  const v=currentEnemyVisual,p=playerVisual;
  if(p?.visible)actors.push({x:p.x,visible:true,height:170,dead:p.dead,landed:!!p.anim?.finished});
  if(v?.visible){
    const idle=SPRITE_CFG[v.kind+'_idle'];
    const height=enemyHeadUnits(idle,v)*enemyArtBaseScale(idle,v,true)*enemyMageScale(v,ground);
    actors.push({x:v.x,visible:true,height,lift:shieldWaveLift(v),dead:v.dead,
      landed:!!v.anim?.finished,faceLeft:true,heavy:window.NoctarisCasematesVisuals.isHeavy(v.kind)});
  }
  fx.draw(c,W,getCharacterGroundY(ground),actors,casMotionEnabled());
}
function casDrawBackground(ctx,W,H,ground) {
  if(window.NoctarisForestArenas?.draw(ctx,swampQuery&&!ridgeQuery?swampCurrentPixelForest:null,W,H,getCharacterGroundY(ground)))return;
  const name=swampQuery&&swampCurrentArena||casBackdropDir[casSection]||'corridors', im=casBackgrounds[name];
  if(!im) {
    ctx.fillStyle='#232126';ctx.fillRect(0,0,W,H);
    ctx.fillStyle='#2c292d';ctx.fillRect(0,ground,W,H-ground);
    return;
  }
  ground=getCharacterGroundY(ground);
  const srcRoad=im.naturalHeight*.77;
  const scale=Math.max(W/im.naturalWidth,ground/srcRoad,(H-ground)/(im.naturalHeight-srcRoad));
  const sw=W/scale,sh=H/scale;
  const drift= Math.min(im.naturalWidth*.04,(im.naturalWidth-sw)/2)*Math.sin(sceneScroll*.0014);
  const sx=Math.max(0,Math.min(im.naturalWidth-sw,(im.naturalWidth-sw)/2+drift));
  const sy=Math.max(0,Math.min(im.naturalHeight-sh,srcRoad-ground/scale));
  const crisp=ridgeQuery||!!casRun?.dungeon;
  if(crisp){ctx.save();ctx.imageSmoothingEnabled=false;}
  ctx.drawImage(im,sx,sy,sw,sh,0,0,W,H);
  if(crisp)ctx.restore();
}
async function casLoadBoss(kind) {
  if(casBossLoads.has(kind)) return casBossLoads.get(kind);
  const read=async(dir)=>{
    const swampPixel=swampQuery&&!ridgeQuery&&(Object.hasOwn(swampStoryPixelKinds,kind)||window.NoctarisSwampDungeons?.byKind(kind));
    const url=new URL(casAsset((ridgeQuery?'assets/pixel/actors/':'assets/enemies/'+(swampQuery?'swamp':'casemates')+'/')+dir+'/manifest.json'),document.baseURI);
    if(dir===casBossNewDir[kind])url.searchParams.set('art','final-1');
    if(ridgeQuery&&kind==='ridgeOrcSkirmisher')url.searchParams.set('art','auto-cleave-2');
    const ragar=ridgeQuery&&kind==='ridgeOrcCommander';
    if(ragar)url.searchParams.set('art','ragar-cleaves-v2');
    const drownedReference=swampPixel&&kind==='swampDrownedV3'&&dir==='drowned-v3';
    if(drownedReference)url.searchParams.set('motion','drowned-reference-v1');
    const res=await fetch(url);
    if(!res.ok)throw Error('Нет спрайтов '+casBossDir[kind]);
    const m=await res.json(), ravenWolf=ridgeQuery&&kind==='ridgeRavenWolf', first=m.states?.idle?.frames?.[0];
    const ravenArchive=ridgeQuery&&kind.startsWith('ridgeRaven')&&dir.endsWith('Approved')&&m.ravenArchive===true;
    const pivot=m.pivot||(ravenWolf&&first?[first.pivotX,first.pivotY]:null);
    if(m.facing!=='left'||!Number.isFinite(m.nominalHeight)||m.nominalHeight<(ravenArchive?72:120)||!Array.isArray(pivot)||pivot.length!==2||!pivot.every(Number.isFinite))
      throw Error('Неверный манифест '+casBossDir[kind]);
    const names={idle:'idle',walk:'walk',attack:'attack',heavy_attack:'heavy_attack',hurt:'hurt',stun:'stun',death:'dead'};
    if(ridgeQuery&&m.version!==2&&!(ravenWolf&&m.version===1))throw Error('Неверная версия набора '+kind);
    for(const op of ['guard','summon','run','signal'])if(m.states?.[op])names[op]=op;
    for(const op of ['return_cleave_attack','single_cleave_attack'])if(ragar&&m.states?.[op])names[op]=op;
    const readState=async ([name,key])=>{
      const ragarCombo=ragar&&name==='return_cleave_attack',ragarSingle=ragar&&name==='single_cleave_attack';
      const ragarCleave=ragarCombo||ragarSingle;
      // drowned-v3 is shared by the mill variant. Only the named story
      // Drowned opts into the two approved clips, not the shared locomotion.
      const revised=drownedReference&&(name==='idle'||name==='attack')?m.referenceMotion?.[name]:null;
      const s=revised||m.states?.[name];
      if(!/^[a-z0-9_-]+\.webp$/i.test(s?.image||'')||!Array.isArray(s?.frames)||s.frames.length<(ravenArchive&&['stun','hurt'].includes(name)?2:3)||s.frames.length>24)
        throw Error('Неверная анимация '+kind+' '+name);
      const sheetUrl=new URL(s.image,url);
      sheetUrl.search=url.search;
      if(drownedReference&&!revised)sheetUrl.searchParams.delete('motion');
      const whiteCoat=ridgeQuery&&(kind==='ridgeWolf'||kind==='ridgeBear');
      const image=await casImage(sheetUrl.href,whiteCoat?img=>ridgeCombat.ridgeSnowAtlas(img,kind):null);
      const width=image.naturalWidth??image.width,height=image.naturalHeight??image.height;
      if(width>3072||height>3072)throw Error('Слишком большой лист '+kind+' '+name);
      const rects=s.frames.map(({x,y,w,h,durationMs,pivotX=pivot[0],pivotY=pivot[1]})=>{
        if(![x,y,w,h].every(Number.isInteger)||x<0||y<0||w<1||h<1||x+w>width||y+h>height||
           ![pivotX,pivotY,durationMs].every(Number.isFinite)||durationMs<20||durationMs>1100||pivotX<0||pivotX>w||pivotY<0||pivotY>h+(ravenWolf?18:ridgeQuery&&dir==='ridgeWolf'&&m.ridgeSourceSpecies==='wolf'?12:0))
          throw Error('Неверная ячейка '+kind+' '+name);
        return {x,y,w,h,pivotX,pivotY,durationMs};
      });
      const frameDurations=rects.map(f=>f.durationMs), frames=rects.length;
      const explicitHit=(m.version===2||ravenWolf)&&s.hitFrame!==undefined;
      if(ridgeQuery&&(['attack','heavy_attack'].includes(name)||ragarCleave)&&!explicitHit)throw Error('Отсутствует кадр контакта: '+kind+' '+name);
      if(explicitHit&&(!Number.isInteger(s.hitFrame)||s.hitFrame<1||s.hitFrame>=frames))
        throw Error('Неверный кадр контакта '+kind+' '+name);
      let casSustain=null;
      if(m.version===2&&s.sustainFrames!==undefined){
        const sustain=s.sustainFrames;
        if(name!=='stun'||!Array.isArray(sustain)||sustain.length!==2||!sustain.every(Number.isInteger)||
           sustain[0]<0||sustain[1]<sustain[0]||sustain[1]>=frames-1)
          throw Error('Неверный цикл оглушения '+kind+' '+name);
        casSustain=sustain.slice();
      }
      const hitFrame=explicitHit?s.hitFrame:Math.floor(frames*.52);
      const casPreImpact=explicitHit?frameDurations.slice(0,hitFrame):null;
      const artHeight=ragarCleave?s.nominalHeight:m.nominalHeight;
      if(ragarCleave&&(!Number.isFinite(artHeight)||artHeight<120||artHeight>420))throw Error('Неверный масштаб '+kind+' '+name);
      const fxOffset=((revised&&name==='attack')||ragarCleave)&&Number.isInteger(s.fxOffsetY)&&
        s.fxOffsetY>=Math.max(...rects.map(r=>r.y+r.h))&&rects.every(r=>r.y+s.fxOffsetY+r.h<=height)
        ?s.fxOffsetY:0;
      const secondary=s.secondaryContactFrame;
      const swampSecondary=(name==='heavy_attack'||ragarCombo)&&Number.isInteger(secondary)&&secondary>hitFrame&&secondary<frames?secondary:null;
      if(ragarCombo&&(!fxOffset||swampSecondary===null))throw Error('Неверная разметка обратного замаха Рагара');
      return {image,key,config:{
        ...{frames,frameDurations},fps:frames*1000/frameDurations.reduce((a,b)=>a+b),
        loop:name==='idle'||name==='walk'||name==='run',holdLastFrame:name==='death',
        fw:rects[0].w,fh:rects[0].h,pivotX:rects[0].pivotX,pivotY:rects[0].pivotY,
        casRects:rects,casBoss:true,authoredContour:true,smooth:!ridgeQuery&&!swampPixel,pixelRidge:ridgeQuery,pixelSwampStory:swampPixel,scale:(swampQuery?swampDrawHeights[kind]:210)/artHeight,
        ridgeRagarCombo:ragarCombo,ridgeRagarSingle:ragarSingle,
        hudHeadOffset:artHeight,hitFrame,casSustain,casPreImpact,swampSecondary,casMotionFxOffset:fxOffset
      }};
    };
    const entries=await Promise.all(Object.entries(names).map(entry=>/^(?:return|single)_cleave_attack$/.test(entry[0])
      ?readState(entry).catch(error=>{console.warn('Ridge cleave art unavailable; using existing frames:',error.message);return null;})
      :readState(entry)));
    return entries.filter(Boolean);
  };
  const load=(async()=>{
    let lastError;
    for(const dir of casBossCandidates(kind)){
      try{
        const entries=await read(dir);
        // Fit giant ogres using all registered cels and one common scale. This
        // avoids a visible size jump when a weapon swings above the head.
        if(ridgeQuery&&(kind==='ridgeOgreMiner'||kind==='ridgeOgreChief')){
          const cells=entries.flatMap(({config})=>config.casRects);
          const giantBounds={
            above:Math.max(...cells.map(f=>f.pivotY)),
            left:Math.max(...cells.map(f=>f.pivotX)),
            right:Math.max(...cells.map(f=>f.w-f.pivotX))
          };
          for(const {config} of entries)config.ridgeGiantBounds=giantBounds;
        }
        // Install only once the complete authored set has passed validation/decode.
        for(const {image,key,config} of entries){SPRITES[kind+'_'+key]=image;SPRITE_CFG[kind+'_'+key]=config;}
        if(!entries.some(e=>e.key==='run')){SPRITES[kind+'_run']=SPRITES[kind+'_walk'];SPRITE_CFG[kind+'_run']=SPRITE_CFG[kind+'_walk'];}
        casBossSources[kind]=dir;
        return;
      }catch(error){
        lastError=error;
        casClearBossImageCache(dir);
      }
    }
    throw lastError||Error('Неизвестный набор спрайтов '+kind);
  })();
  casBossLoads.set(kind,load);
  try{await load;}catch(error){casBossLoads.delete(kind);throw error;}
}
function casClearBossImageCache(dir){
  const prefix=(ridgeQuery?'/assets/pixel/actors/':'/assets/enemies/'+(swampQuery?'swamp':'casemates')+'/')+dir+'/';
  for(const key of casAssetImages.keys())if(String(key).includes(prefix))casAssetImages.delete(key);
}
function casUnloadBoss(kind){
  if(!kind)return;
  casBossLoads.delete(kind);
  delete casBossSources[kind];
  for(const state of ['idle','run','walk','attack','heavy_attack','hurt','stun','dead','guard','summon','signal','return_cleave_attack','single_cleave_attack']){
    delete SPRITES[kind+'_'+state];delete SPRITE_CFG[kind+'_'+state];
  }
  for(const dir of casBossCandidates(kind))casClearBossImageCache(dir);
}
function casDrawCell(c,im,config,n,scale,contour,anim=null) {
  if(contour==='only')return;
  const f=config.casRects[Math.min(n,config.casRects.length-1)];
  c.imageSmoothingEnabled=!config.pixelRogue&&!config.pixelRidge&&!config.pixelSwampStory&&!config.woodBoarCharge;c.imageSmoothingQuality='high';
  if(config.pixelRogue&&c.canvas instanceof HTMLCanvasElement)c.canvas.dataset.pixelHero='rogue';
  const dx=Math.round(-f.pivotX*scale),dy=Math.round(-f.pivotY*scale),dw=Math.round(f.w*scale),dh=Math.round(f.h*scale);
  c.drawImage(im,f.x,f.y,f.w,f.h,dx,dy,dw,dh);
  // Separate transparent FX rows follow the same pivot as the approved pose.
  // Never paint them when effects are disabled or motion is reduced.
  if((config.ridgeRagarCombo||config.ridgeRagarSingle)&&window.NoctarisRagarReturnVfx){
    // One owner: the new source-registered slash replaces the old atlas overlay.
    if(gameSettings.effects&&!executeReducedMotion.matches&&(!config.ridgeRagarSingle||n<=4)){
      const flurry=noctarisEnemyTurns.phase==='cas_flurry'?noctarisEnemyTurns.casFlurry:null;
      const previous=flurry?.art?.last;
      // The flurry's body poses are scrubbed and have time=0. Use its own
      // existing clock for effects so the first flash can actually fade.
      const following=previous&&previous.key===anim?.key&&n>=previous.frame&&n<=previous.frame+1;
      const age=following?Math.max(0,flurry.hitGapMs-noctarisEnemyTurns.remaining-
        (n>previous.frame?config.frameDurations[previous.frame]:0)):anim?.time;
      window.NoctarisRagarReturnVfx.draw(c,f,n,scale,age,anim?.ragarReturnContact);
    }
    return;
  }
  if(config.casMotionFxOffset&&gameSettings.effects&&!executeReducedMotion.matches){
    c.drawImage(im,f.x,f.y+config.casMotionFxOffset,f.w,f.h,dx,dy,dw,dh);
  }
}
function casRule(){return swampQuery?swampRule():window.NoctarisCasemates;}
function casLevel(){return Math.max(5,Math.min(10,casRun.level||game.player.level));}
const casRoster={
  swordsman:{name:'Мечник Изгоев',hp:43,atk:12,def:3,xp:30,gold:15,color:'#716455'},
  ranger:{name:'Лучник Изгоев',hp:36,atk:13,def:2,xp:29,gold:15,color:'#745741'},
  brute:{name:'Громила Изгоев',hp:60,atk:15,def:4,xp:38,gold:18,color:'#825649'},
  veteran:{name:'Ветеран Изгоев',hp:57,atk:14,def:5,xp:37,gold:17,color:'#806b50'},
  renegadeMage:{name:'Маг-отступник',hp:41,atk:13,def:2,xp:34,gold:17,color:'#68447b'},
  eliteRenegadeMage:{name:'Элитная отступница',hp:61,atk:15,def:3,xp:42,gold:20,color:'#9b6bd4'},
  casWarden:{name:'Надзиратель',hp:188,atk:17,def:6,xp:125,gold:0,color:'#866748'},
  casExecutioner:{name:'Палач',hp:204,atk:19,def:5,xp:145,gold:0,color:'#8b5541'},
  casCommandant:{name:'Комендант',hp:230,atk:19,def:7,xp:170,gold:0,color:'#786154'}
};
const casLootIds={swordsman:6,ranger:3,brute:9,veteran:8,renegadeMage:7,eliteRenegadeMage:10};
function casCreateEnemy(input){
  const kind=input.kind;
  if(!Object.hasOwn(casRoster,kind))throw Error('Неизвестный противник казематов: '+kind);
  const spec={...casRoster[kind],...input};
  const isBoss=Object.hasOwn(casBossDir,kind), level=casLevel();
  const scaled=casRule().scaleEnemy({...spec,kind,isBoss,level},casRun);
  const hp=Math.round(scaled.hp??scaled.maxHp??spec.hp);
  return {...spec,...scaled,level,kind,sprite:kind,isBoss,isElite:!!input.isElite||kind==='eliteRenegadeMage',
    eyeColor:'#c8ae82',hp,maxHp:hp};
}
const casStockLoads=new Map();
async function casEnsureStock(kind) {
  if(casStockLoads.has(kind))return casStockLoads.get(kind);
  const task=(async()=>{
    let ok=true;
    switch(kind){
      case 'swordsman':{
        if(window.noctarisSwordsmanHD?.status!=='ready')installApprovedSwordsmanHD();
        const deadline=performance.now()+15000;
        while(window.noctarisSwordsmanHD?.status==='loading'&&performance.now()<deadline)await new Promise(r=>setTimeout(r,80));
        ok=window.noctarisSwordsmanHD?.status==='ready';
        break;
      }
      case 'ranger':ok=await installApprovedRangerV4();break;
      case 'brute':
        if(window.noctarisBruteArt?.status==='failed')delete window.noctarisBruteArt;
        ok=await installPixelBrute();break;
      case 'veteran':{
        const m=await import('./casemates-veteran.js?v=pixel-1');
        ok=await m.installCasematesVeteran(SPRITES,SPRITE_CFG);break;
      }
      case 'renegadeMage':
      case 'eliteRenegadeMage':ok=await installRenegadeMage(kind);break;
    }
    if(ok===false||!SPRITE_CFG[kind+'_idle'])throw Error('Не удалось загрузить спрайты: '+(casRoster[kind]?.name||kind));
  })();
  casStockLoads.set(kind,task);
  try{await task;}catch(error){casStockLoads.delete(kind);if(kind==='veteran')delete window.noctarisCasematesVeteran;throw error;}
}
async function casLoadStep(step) {
  if(!step)return;
  await casLoadBackground(step.section);
  if(step.bossKind){
    await casLoadBoss(step.bossKind);
    if(step.bossKind==='casCommandant'){await casEnsureStock('swordsman');await casEnsureStock('ranger');}
  }else for(const kind of new Set(step.enemies?.map(e=>e.kind)))await casEnsureStock(kind);
}
async function casPrepare(payload) {
  if(swampQuery)return swampPrepare(payload);
  const r=casRule()?.readRun(payload.casemates?.run);
  if(!r||r.stars!==greenwoodDifficulty)throw Error('Некорректная контрольная точка казематов');
  casFirstCommandant=casRule().firstCommandantEligible(payload.casemates,r);
  casRun=r;casResume=payload.casemates.checkpoint||null;casSnapshotSerial=Number(payload.casemates.serial)||0;
  await casLoadStep(casRule().current(casRun));
}
function casStart(){
  game.isBoss=false;
  document.body.classList.add('casemates-battle-active');
  game.victoryRun={started:Date.now(),pendingXp:0,goldStart:game.player.gold||0,kills:0,questKills:{}};
  game.restSiteChecks=[];game.restSiteRecords=[];
  const p=game.player;
  if(casResume){
    if(Number.isFinite(casResume.hp))p.hp=Math.max(1,Math.min(p.maxHp,casResume.hp));
    if(Number.isFinite(casResume.mana))p.mana=Math.max(0,Math.min(p.maxMana,casResume.mana));
    if(Number.isFinite(casResume.mana)&&p.class==='warrior')p.mana=Math.max(0,Math.min(100,casResume.mana));
  }
  p.battleRank=1;p.battleXp=0;p.battleAbilities=[];game.pendingAbilityChoices=0;
  casBeginStep();
  casResume=null;
}
function casStore(outcome='checkpoint',progress=null) {
  if(!casRun)return;
  const src=outcome==='defeat'?bankedDefeatPlayer():game.player;
  const p=safeJSONCopy(src||game.player);
  for(const key of ['skillCooldownUntil','rageUntil','activeBlockCooldownUntil','bonusDefUntil','dodgeBonusUntil','battleCryUntil'])p[key]=0;
  p.extraSkillCooldowns=[0,0];p.battleRank=1;p.battleXp=0;p.battleAbilities=[];
  if(ridgeQuery){
    window.parent.postMessage({type:'noctaris:ridge-progress',token:greenwoodTrialToken,nodeId:casRun.nodeId,
      run:ridgeCombat.transportRun(casRun),serial:++casSnapshotSerial,outcome,player:p},location.origin);
    return;
  }
  window.parent.postMessage({
    type:swampQuery?'noctaris:swamp-progress':'noctaris:casemates-progress',token:greenwoodTrialToken,node:greenwoodTrialNode,run:casRun,
    serial:++casSnapshotSerial,outcome,player:p,checkpoint:{hp:p.hp,mana:p.mana,rage:p.rage,progress,...(swampQuery?{interlude:swampInterludeState,swampObjective:swampObjectiveCheckpoint()}:null)}
  },location.origin);
}
function casBankExperience(){
  const pending=game.victoryRun?.pendingXp||0;
  if(!pending)return;
  settleHeroRun();
  delete game.victoryRun.result;delete game.victoryRun.ended;
  game.victoryRun.pendingXp=0;
  game.victoryRun.goldStart=game.player.gold;
  game.victoryRun.started=Date.now();
}
function casClosePanel() {
  if(!casScenePanel)return;
  casScenePanel.close();casScenePanel.remove();casScenePanel=null;
}
function casPanel(title,body,action,fn,speaker='',titleId='casemates-scene-title'){
  casClosePanel();
  const dialog=document.createElement('dialog');dialog.id='casemates-scene-panel';dialog.className='field-scene-dialogue';
  dialog.setAttribute('aria-labelledby',titleId);
  dialog.addEventListener('cancel',e=>e.preventDefault());
  const conversation=document.createElement('div');conversation.className='prologue-dialogue-conversation';
  const h=document.createElement('h2');h.id=titleId;h.textContent=title;
  conversation.append(h);
  if(speaker){
    const row=document.createElement('div');row.className='dialogue-speaker-row';
    const portrait=document.createElement('span');portrait.className='dialogue-portrait';portrait.hidden=true;
    portrait.setAttribute('aria-hidden','true');
    const label=document.createElement('strong');label.className='field-scene-speaker';label.textContent=speaker;
    row.append(portrait,label);conversation.append(row);
    window.NoctarisSetDialoguePortrait?.(portrait,speaker,game?.player?.class);
    const swampPortrait={Милена:'milena',Остап:'ostap'}[speaker];
    if(swampPortrait&&swampQuery&&!ridgeQuery){
      portrait.hidden=false;portrait.style.background='center / cover no-repeat url(assets/ui/swamp-npc-'+swampPortrait+'.webp)';
    }
  }
  const scroll=document.createElement('div');scroll.className='mobile-dialogue-scroll';
  const p=document.createElement('p');p.className='field-scene-text';p.textContent=body;scroll.append(p);conversation.append(scroll);
  const actions=document.createElement('div');actions.className='mobile-dialogue-actions';
  const b=document.createElement('button');b.type='button';b.textContent=action;
  b.onclick=()=>{b.disabled=true;casClosePanel();fn();};actions.append(b);
  dialog.append(conversation,actions);casScenePanel=dialog;document.body.append(dialog);dialog.showModal();b.focus();
}
function casReward(sourceId){
  const ret=casRule().claim(casRun,sourceId,{firstCommandant:casFirstCommandant,heroClass:game.player.class});
  if(!ret)return [];
  if(ret.run)casRun=ret.run;
  const award=ret.reward||(ret.items?ret:null);
  if(!award)return [];
  const p=game.player, names=[];
  p.gold+=(award.gold||0);
  if(award.valor){
    p.lootPouch??={};
    const key='valor_token',old=p.lootPouch[key];
    p.lootPouch[key]=(Number(old)||0)+award.valor;
  }
  const materials=award.materials||[];
  for(const m of materials){
    p.lootPouch??={};const key=m.key||m.id,old=p.lootPouch[key];
    p.lootPouch[key]=(Number(old)||0)+(m.amount||1);
  }
  for(const it of award.items||[award.item].filter(Boolean)){
    const gear={...it,kind:'equipment'};
    if(!p.inventory.some(i=>i.id===gear.id))p.inventory.push(gear);
    names.push(gear.name);
  }
  return names;
}
function casNextButton(label='➡ Далее',disabled=false){
  const b=document.getElementById('next-btn');if(b){b.textContent=label;b.disabled=disabled;}
}
async function casBeginStep(){
  if(swampQuery)return swampBeginWave();
  const step=casRule().current(casRun);
  if(!step)return;
  casContactFx?.reset();
  if(casStep?.bossKind&&casStep.id!==step.id)casUnloadBoss(casStep.bossKind);
  casStep=step;casSection=step.section;
  casClearPending=false;
  game.pendingCorpseLoot=null;game.enemyHp=0;game.currentEnemyIndex=0;game.enemies=[];
  game.inCombat=false;game.waveCleared=false;game.heroBleed=null;
  currentEnemyVisual=null;queueEnemiesVisual=[];sceneExit=null;sceneScroll=0;travelActive=false;peaceScene=null;pendingPeaceScenes=[];
  casNextButton('Подготовка…',true);
  try{
    await casLoadStep(step);
  }catch(error){
    casPanel('Не удалось загрузить зал',error.message,'Повторить',()=>casBeginStep());
    return;
  }
  const next=casRule().current({...casRun,stepIndex:casRun.stepIndex+1});
  if(next&&next.section!==step.section)Promise.resolve(casLoadBackground(next.section)).catch(()=>{});
  if(next?.bossKind)casLoadBoss(next.bossKind).catch(()=>{});
  updateUI();
  if(step.type==='rest'){
    casPanel('Привал', 'Безопасное место. Привал восстановит 25% здоровья и боевого ресурса, но не снимет последствия всех предыдущих боёв. Его можно использовать один раз.', 'Передохнуть',()=>{
      const p=game.player,rest=casRule().useRest(casRun,step.id);
      if(rest){casRun=rest.run;p.hp=Math.min(p.maxHp,p.hp+Math.ceil(p.maxHp*rest.hpFraction));
      p.mana=Math.min(p.maxMana,p.mana+Math.ceil(p.maxMana*rest.resourceFraction));if(p.class==='warrior')p.ragePeaceMs=0;}
      casAdvance(step.id);if(!stageNativeRouteMove(casBeginStep))casBeginStep();
    });
    return;
  }
  if(step.type==='rescue'){
    casPanel('Узники забытой крепости','Двери камер открыты. Изгои больше не удерживают тюрьму.', 'Освободить пленников',()=>{casAdvance(step.id);if(!stageNativeRouteMove(casBeginStep))casBeginStep();});
    return;
  }
  if(step.type==='chest'){
    casPanel('Сундук коменданта','Сундук выдаётся за полное прохождение: редкая или эпическая экипировка, золото, материалы и знаки доблести.', 'Открыть сундук',()=>{
      casAdvance(step.id,false);const names=casReward(step.id);casStore('victory');
      casNextButton('Казематы пройдены',true);
      if(names.length)log('Получено: '+names.join(', '),'loot');
    });
    return;
  }
  if(step.type==='boss'){
    const boss=casCreateEnemy(casRule().BOSSES[step.bossKind]);
    const resumed=!!casRun.boss;
    casRun=casRule().initBoss(casRun,boss.maxHp)||casRun;
    boss.hp=casRun.boss.hp;
    if(casRun.boss.guardsStarted){
      game.enemies=[...casCommandGuards().slice(casRun.boss.guardIndex),boss];
    }else game.enemies=[boss];
    game.casBossResumed=resumed;
  }else{
    game.enemies=step.enemies.map(casCreateEnemy);
    if(step.reserveLoot){
      const reserve=casCreateEnemy(step.reserveLoot);
      game.enemies.at(-1).casReserveLoot={xp:reserve.xp,level:reserve.level,lootId:casLootIds[reserve.kind]};
    }
    game.currentEnemyIndex=Math.min(game.enemies.length-1,casRun.enemyIndex);
  }
  const enter=()=>{spawnCurrentEnemy();updateUI();};
  if(step.type==='boss'&&!game.casBossResumed&&casRule().BOSSES[step.bossKind]?.intro){
    casPanel(step.title,casRule().BOSSES[step.bossKind].intro,'В бой',enter);
  }else enter();
}
function casAdvance(id,checkpoint=true){
  const next=casRule().advance(casRun,id);
  if(next?.run)casRun=next.run;
  else if(next&&typeof next==='object'&&next.id===casRun.id)casRun=next;
  if(checkpoint)casStore();
}
function casKilled(enemy){
  if(swampQuery)return swampKilled(enemy);
  if(!casRun)return;
  if(enemy.isReinforcement){
    const next=casRule().finishReinforcement(casRun,casRun.boss.guardIndex);
    if(next){
      casRun=next;
      // Guards carry no corpse loot. Persist the next target before the
      // player can leave or reload between the kill and pressing Next.
      casStore();
    }
  }
  else if(enemy.isBoss){
    casRun=casRule().recordBossHealth(casRun,0,Math.max(casRun.boss.sequence,game.tactical?.specialsStarted||0))||casRun;
  }else if(casStep.type==='wave')casRun=casRule().finishEnemy(casRun,game.currentEnemyIndex)||casRun;
}
function casCommitStep(){
  casBankExperience();
  if(casRule().current(casRun)?.id!==casStep.id)return;
  casAdvance(casStep.id,false);
  const names=casStep.type==='boss'?casReward(casStep.id):[];
  if(names.length)log('Добыча босса: '+names.join(', '),'loot');
  casStore();
}
function casFinishIfCleared(){
  if(swampQuery)return swampFinishIfCleared();
  if(!casRun||!casStep||game.currentEnemyIndex<game.enemies.length)return;
  casClearPending=true;
  if(!game.pendingCorpseLoot)casCommitStep();
}
function casNext(){
  if(swampQuery)return swampNext();
  if(casClearPending){casCommitStep();if(!stageNativeRouteMove(casBeginStep))casBeginStep();return true;}
  if(casRun&&casStep&&game.currentEnemyIndex<game.enemies.length){casBankExperience();casStore();}
  return false;
}
function casCommandGuards(){
  const {reserveSword,reserveBow}=casRule().ENEMIES;
  return [casCreateEnemy(reserveSword),casCreateEnemy(reserveBow)];
}
function casCallGuards(enemy=null){
  const t=game?.tactical, boss=enemy||t?.enemy;
  if(!casRun||boss?.kind!=='casCommandant'||!casRun.boss||casRun.boss.guardsStarted||game.enemyHp>boss.maxHp*.70)return false;
  const recorded=casRule().recordBossHealth(casRun,Math.max(0,Math.min(casRun.boss.hp,Math.floor(game.enemyHp))),Math.max(casRun.boss.sequence,t?.specialsStarted||0));
  if(!recorded?.boss?.guardsStarted)return false;
  casRun=recorded;boss.hp=casRun.boss.hp;game.enemyHp=boss.hp;
  casBossSpeech('Комендант','Стража, ко мне! Не пропустите его!');
  const guards=casCommandGuards();
  stopAutoAttackDirectors(true);rangedAttackFX.cancelBolts();mageFireball.cancel();
  game.inCombat=false;game.tactical=null;
  game.enemies.splice(game.currentEnemyIndex,0,...guards);
  log('Комендант отходит и приказывает страже вступить в бой.','dmg');
  casStore();
  const v=currentEnemyVisual, token=++sceneSequenceToken;
  if(SPRITE_CFG.casCommandant_summon)v?.anim?.play('casCommandant_summon',true);
  setTimeout(()=>{if(casRun&&sceneSequenceToken===token&&game.player.hp>0){spawnCurrentEnemy();updateUI();}},620);
  updateUI();return true;
}
function casTacticalProfile(enemy) {
  if(swampQuery)return swampTacticalProfile(enemy);
  if(!casRun||!Object.hasOwn(casBossDir,enemy?.kind))return null;
  return {boss:true,casBoss:true,name:'Опасный удар',verb:'готовит приём',period:2,windup:1600,power:1.42,poise:105,archetype:'swordsman'};
}
// Speech is a separate, non-interactive overlay, not a damage number.
let casSpeechTimer;
function casBossSpeech(name,line){
  log(name+': «'+line+'»');
  if(!canvas?.isConnected)return;
  let bubble=document.getElementById('cas-boss-speech');
  if(!bubble){
    bubble=document.createElement('div');bubble.id='cas-boss-speech';
    bubble.setAttribute('role','status');
    Object.assign(bubble.style,{position:'fixed',zIndex:'90',pointerEvents:'none',boxSizing:'border-box',maxWidth:'min(260px,42vw)',padding:'7px 10px',border:'1px solid #b18b55',borderRadius:'5px',background:'#211b15f2',color:'#f8e6c6',font:'600 13px/1.35 system-ui,sans-serif',textAlign:'center',boxShadow:'0 2px 8px #0009',transform:'translate(-50%,-100%)'});
    document.body.append(bubble);
  }
  const rect=canvas.getBoundingClientRect();
  const x=rect.left+(currentEnemyVisual?.x??.72)*rect.width;
  bubble.style.left=Math.max(innerWidth*.23,Math.min(innerWidth*.77,x))+'px';
  bubble.style.top=Math.max(65,rect.top+rect.height*.32)+'px';
  bubble.textContent='«'+line+'»';bubble.hidden=false;
  clearTimeout(casSpeechTimer);
  casSpeechTimer=setTimeout(()=>{bubble.hidden=true;},2400);
}
function casBossMove(t){
  const move=swampQuery?swampChooseMove(t):casRule().bossMove(t.enemy.kind,{hp:game.enemyHp,maxHp:game.enemyMaxHp,sequence:t.specialsStarted||0,stars:casRun.stars,opening:!t.openingTellDone,riposte:!!t.casRiposte});
  t.casRiposte=false;
  if(swampQuery&&move){
    const voices={
      swampBogWitch:['Твои друзья уже принадлежат Глухомору.','Не смей разрушать мой обряд!'],
      swampGlukhomor:['Ваши души принадлежат мне.','Я не вернусь во тьму!'],
      swampGuardian:['Чужак, покинь эти воды.','Ты не пройдёшь!'],
      swampSluiceKeeper:['Никто не пройдёт через запруду.','Назад!'],
      swampMillstoneWarden:['Мельница станет твоей могилой.','Я перемелю твои кости!'],
      swampManorHoundkeeper:['Чую незваного гостя.','Псы, ко мне!'],
      swampManorCook:['Как раз к ужину.','Не уйдёшь из моей кухни!'],
      swampManorMaster:['В моём доме действуют мои правила.','Как ты смеешь!']
    };
    const voice=voices[t.enemy.kind];
    if(voice){
      if(!t.swampSpeechStarted){t.swampSpeechStarted=true;casBossSpeech(t.enemy.name,voice[0]);}
      else if(!t.swampSpeechRage&&(move.phase==='rage'||game.enemyHp/game.enemyMaxHp<=.30)){
        t.swampSpeechRage=true;casBossSpeech(t.enemy.name,voice[1]);
      }
    }
  }
  if(!swampQuery&&move?.phase==='rage'&&!t.casRageSpoken){
    t.casRageSpoken=true;
    const speech={casWarden:'Никто не покинет мои камеры!',casExecutioner:'Хватит! Твой час пробил!',casCommandant:'Стража Веридана не сдаётся!'};
    const line=speech[t.enemy.kind];
    if(line)casBossSpeech(t.enemy.name,line);
  }
  return move?{...t.profile,...move,name:move.label,verb:ridgeQuery&&move.verb||'готовит приём',casMove:move}:t.profile;
}
function casBossSpecial(prepared,turn){
  const m=prepared?.casMove,t=tacticalState();
  if(!m||!t)return false;
  if(swampQuery&&m.manorHoundCall&&swampManorCallHound(prepared,turn))return true;
  if(swampQuery&&m.recoveryOpeningMs)swampManorCookOpening(m,t);
  if(swampQuery&&m.healFraction){
    const a=currentEnemyVisual?.anim,cfg=SPRITE_CFG[a?.key];
    if(cfg?.casBoss){a.frame=cfg.hitFrame;a.time=0;a.finished=false;}
    swampTryUtility(m,t);
    t.windup=null;turn.heavy=false;turn.completeStrike();return true;
  }
  if(m.guardMs){
    if(SPRITE_CFG[currentEnemyVisual?.kind+'_guard'])currentEnemyVisual.anim?.play(currentEnemyVisual.kind+'_guard',true);
    t.casGuardTime=m.guardMs;t.casGuardMultiplier=m.guardMultiplier;t.casCounter=m.riposte;
    if(t.profile.storyMiniBoss&&m.openingMs)t.storyPendingOpening={ms:m.openingMs,power:m.openingPower||1.22};
    else if(swampQuery&&m.openingMs)t.swampWardOpening={ms:m.openingMs,power:m.openingPower};
    tacticalFloating('ЗАЩИТНАЯ СТОЙКА','#dfc48e',true,16);
    t.windup=null;turn.heavy=false;turn.completeStrike();return true;
  }
  if(m.hits>1){
    t.windup=null;
    const v=currentEnemyVisual,key=v.kind+'_'+(m.animation||'heavy_attack');
    const named=m.id==='gart-debt'&&typeof greenwoodNamedSwordClip==='function'?greenwoodNamedSwordClip(v,m):null;
    const chosen=named||(SPRITE_CFG[key]?key:v.kind+'_attack'),cfg=SPRITE_CFG[chosen];
    const authoredSteps=named==='veteran_gart_first'?['veteran_gart_first','veteran_gart_second']:null;
    turn.casFlurry={left:m.hits,hitGapMs:m.hitGapMs||220,
      prepared:{...prepared,power:m.power/m.hits},
      art:{key:chosen,first:enemyContactIndex(cfg),secondary:cfg?.swampSecondary,steps:authoredSteps,done:0,last:null}};
    turn.phase='cas_flurry';turn.remaining=40;
    return true;
  }
  return false;
}
function casIncomingGuard(t,damage,kind){
  if(!t?.profile?.casBoss&&!t?.profile?.storyMiniBoss)return null;
 if(!(t.casGuardTime>0)){
  if(t.profile.storyMiniBoss&&t.storyOpeningRemaining>0)return {damage:Math.max(1,Math.round(damage*t.storyOpeningPower)),blocked:false,counter:false};
  return swampQuery?swampOpeningReaction(t,damage):null;
 }
 if(t.stunRemaining>0)return null;
  if(t.casCounter&&kind!=='auto')t.casRiposte=true;
  tacticalFloating('БЛОК СТОЙКОЙ','#e5c68c',true,16);
  return {damage:Math.max(1,Math.round(damage*(t.casGuardMultiplier||.6))),blocked:true,counter:false};
}
function casBossAfterHit(t,prepared,blocked,damage){
  if((!t?.profile?.casBoss&&!t?.profile?.storyMiniBoss)||blocked||!(damage>0))return;
  const m=prepared?.casMove;
  if(t.profile.storyMiniBoss&&m){
    const p=game.player;
    if(m.resourceDrainPct>0){
      const amount=Math.max(0,Math.min(p.mana,Math.ceil(p.maxMana*Math.min(.25,m.resourceDrainPct))));
      if(amount>0){p.mana-=amount;tacticalFloating('−'+Math.ceil(amount)+' РЕСУРСА','#83bdfa',false,13);}
    }
    if(m.heroDelayMs>0){
      t.casHeroDelay=Math.max(t.casHeroDelay||0,Math.min(1200,m.heroDelayMs));
      tacticalFloating('ЗАМЕДЛЕНИЕ','#abe4bf',false,15);
    }
    if(m.markMs>0){
      t.storyMarkTime=m.markMs;t.storyMarkPower=m.markPower;
      tacticalFloating('МЕТКА','#e6b86d',false,16);
    }
  }else if(swampQuery)swampContactStatus(t,m,blocked,damage);
  if(m?.bleedTurns){
    game.heroBleed={stacks:Math.max(game.heroBleed?.stacks||0,2),remaining:m.bleedTurns*1000,tick:1000};
    tacticalFloating('КРОВОТЕЧЕНИЕ','#e17d66',false,15);
  }
  if(m?.stunMs)applyWarriorStun(m.stunMs);
}
function casDrawRoute(host) {
  if(swampQuery)return swampDrawRoute(host);
  const route=casRule().ROUTE, step=casStep||casRule().current(casRun);
  const mark=step?.id+':'+casRun.stepIndex;
  if(host.dataset.casRoute===mark)return;host.dataset.casRoute=mark;
  host.replaceChildren();
  host.setAttribute('aria-label','Маршрут казематов');
  route.forEach((r,i)=>{
    if(r.type==='rescue'||r.type==='chest')return;
    const node=document.createElement('span');
    node.className='route-marker'+(r.type==='boss'?' boss':'');
    node.style.left=((i+.5)/route.length*100)+'%';
    node.style.opacity=i===route.indexOf(step)?'1':i<casRun.stepIndex?'.58':'.35';
    node.textContent=r.type==='boss'?'☠':r.type==='rest'?'♨':'◆';
    node.title=r.title;host.append(node);
  });
}

function casWindupFrame(cfg,progress){
 const reach=Math.max(0,Math.min(1,Number.isFinite(progress)?progress:0));
 const ds=cfg.casPreImpact;
 if(!ds)return Math.min(cfg.hitFrame-1,Math.max(0,Math.floor(cfg.hitFrame*reach)));
 let at=reach*ds.reduce((a,b)=>a+b,0), index=0;
 while(index<ds.length-1&&at>=ds[index]){at-=ds[index];index++;}
 return index;
}
function swampAuthored(v){
 return !!(swampQuery&&v&&swampKinds[v.kind]&&SPRITE_CFG[v.kind+'_idle']?.casBoss);
}
function swampLocomotion(v,dx,phase){
 const a=v.anim,cfg=SPRITE_CFG[a?.key];
 if(!cfg?.casBoss||!/(?:walk|run)$/.test(a.key)||dx===0)return;
 const retreat=dx>0,speed=.000754*(phase==='rush'?(a.key.endsWith('_run')&&cfg!==SPRITE_CFG[v.kind+'_walk']?3.25:1.75):1);
 // A held/motionless body never advances its walk. Retreat plays the
 // registered cels in reverse instead of sliding a forward stride backward.
 if(a.swampWalkKey!==a.key){a.swampWalkKey=a.key;a.swampWalkClock=0;}
 const f=window.NoctarisSwampPresentation.locomotion(cfg.frameDurations,a.swampWalkClock,dx,speed,retreat);
 a.swampWalkClock=f.clock;a.frame=f.frame;a.time=f.time;
}
function swampTimedPose(a,key,progress,first,end){
 const cfg=SPRITE_CFG[key];if(!cfg)return false;
 a.play(key);
 const f=window.NoctarisSwampPresentation.pose(cfg.frameDurations,progress,Math.max(0,first),Math.min(end,cfg.frames));
 a.frame=f.frame;a.time=0;a.finished=false;return true;
}
function enemyContactIndex(cfg){
 const n=cfg?.frames, h=cfg?.hitFrame;
 if(!Number.isInteger(n)||n<2||cfg.loop)return null;
 return Number.isInteger(h)&&h>0&&h<n?h:Math.min(n-1,Math.max(1,Math.floor(n*.52)));
}
function enemyFlurryNext(v,art){
 const authored=art.steps?.[art.done];
 if(authored)return {key:authored,frame:enemyContactIndex(SPRITE_CFG[authored])};
 if(art.done===0)return {key:art.key,frame:art.first};
 if(art.done===1&&Number.isInteger(art.secondary))return {key:art.key,frame:art.secondary};
 const normal=v.kind+'_attack',key=enemyContactIndex(SPRITE_CFG[normal])===null?art.key:normal;
 return {key,frame:enemyContactIndex(SPRITE_CFG[key])};
}
function enemyFlurryPose(v,turn){
 const f=turn.casFlurry,art=f?.art,a=v?.anim;
 if(!art||!a||f.left<=0)return false;
 const next=enemyFlurryNext(v,art);
 if(next.frame===null||!SPRITE_CFG[next.key])return false;
 if(!art.last){return enemyFlurryCel(a,next.key,1,Math.max(0,next.frame-1),next.frame);}
 const p=1-turn.remaining/f.hitGapMs;
 const previous=art.last, cfg=SPRITE_CFG[previous.key];
 if(art.done===1&&next.key===previous.key&&next.frame>previous.frame)
  return enemyFlurryCel(a,next.key,p,previous.frame,next.frame);
 // Stretch recovery and the next tell into the existing attack gap.
 if(p<.47&&cfg)return enemyFlurryCel(a,previous.key,p/.47,previous.frame,cfg.frames);
 return enemyFlurryCel(a,next.key,(p-.47)/.53,0,next.frame);
}
function enemyFlurryCel(a,key,progress,first,end){
 const cfg=SPRITE_CFG[key];if(!cfg||end<=first)return false;
 const durations=cfg.frameDurations?.length===cfg.frames?cfg.frameDurations:
   Array(cfg.frames).fill(1000/(cfg.fps||10));
 a.play(key);
 const f=window.NoctarisSwampPresentation.pose(durations,progress,first,end);
 a.frame=f.frame;a.time=0;a.finished=false;return true;
}
function enemyFlurryHit(v,f){
 const art=f?.art,a=v?.anim;if(!art)return false;
 const next=enemyFlurryNext(v,art);
 art.done++;art.last=next;
 if(!a||next.frame===null||!SPRITE_CFG[next.key])return false;
 a.play(next.key);a.frame=next.frame;a.time=0;a.finished=false;return true;
}
function casBossPose(v,dt){
 const a=v.anim;if(!a||isGameplayPaused())return;
 const t=tacticalState(),key=v.kind+'_';
 if(v.dead){a.update(dt);return;}
 if(t?.stunRemaining>0){
  a.play(key+'stun');
  a.casStunRelease=false;
  a.update(dt);
  return;
 }
 if(a.key===key+'stun'){
  if(SPRITE_CFG[a.key]?.casSustain&&!a.finished){
   a.casStunRelease=true;
   a.update(dt);
   if(!a.finished)return;
  }
  a.play(key+'idle',true);
 }
 const turn=noctarisEnemyTurns;
 const combo=key+'return_cleave_attack';
 if(turn.phase==='rush'&&t?.windup?.casMove?.animation==='return_cleave_attack'&&SPRITE_CFG[combo]?.ridgeRagarCombo){
  const cfg=SPRITE_CFG[combo];a.play(combo);a.frame=cfg.hitFrame-1;a.time=0;a.finished=false;return;
 }
 if(swampAuthored(v)){
  const cfg=SPRITE_CFG[a.key];
  if(turn.phase==='strike'&&turn.swampStrikeTotal>0&&cfg?.casBoss&&/_attack$/.test(a.key)){
   // The early anticipation was already shown before the rush. Play only
   // the final plant/swing cels to contact, at the original combat deadline.
   swampTimedPose(a,a.key,1-turn.remaining/turn.swampStrikeTotal,Math.max(0,cfg.hitFrame-(cfg.ridgeRagarCombo?1:2)),cfg.hitFrame);
   return;
  }
  if(/(?:walk|run)$/.test(a.key))return;
 }
 if(t?.casGuardTime>0&&turn.phase!=='approach'&&turn.phase!=='windup'){
  if(SPRITE_CFG[key+'guard']){a.play(key+'guard');a.update(dt);return;}
  if(swampQuery&&t.swampWardOpening){
    a.play(key+'heavy_attack');a.frame=SPRITE_CFG[a.key]?.hitFrame??1;a.time=0;a.finished=false;return;
  }
 }
 if(t?.windup?.casMove&&turn.phase==='windup'){
  const move=t.windup.casMove,wanted=key+(move.id==='order'&&SPRITE_CFG[key+'summon']?'summon':move.animation);
  const cfg=SPRITE_CFG[wanted];a.play(wanted);
  if(cfg){
    const reach=1-t.windup.remaining/(t.windup.displayTotal||t.windup.total);
    a.frame=casWindupFrame(cfg,reach);
    a.finished=false;
  }
  return;
 }
 if(turn.phase==='windup'&&(a.key===key+'attack'||SPRITE_CFG[a.key]?.ridgeRagarSingle)&&SPRITE_CFG[a.key]?.casPreImpact&&turn.casVisualPreImpactTotal>0){
  a.frame=casWindupFrame(SPRITE_CFG[a.key],1-turn.remaining/turn.casVisualPreImpactTotal);
  a.finished=false;
  return;
 }
 if(a.key===key+'guard'&&!t?.casGuardTime)a.play(key+'idle');
 a.update(dt);
}
