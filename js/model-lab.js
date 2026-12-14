(()=>{'use strict';
const standalone=new URLSearchParams(location.search).get('modelLab')==='1';
window.openNoctarisModelLab=()=>{if(document.getElementById('model-lab'))return;openLab();};

// Laboratory-only registration; never used to select combat opponents.
function installReynardLab(){
  const prev=window.noctarisReynardLab;
  if(prev?.status==='ready'){prev.register();return prev.promise;}
  if(prev?.status==='loading')return prev.promise;
  const status=window.noctarisReynardLab={status:'loading',variant:'pixel'};
  status.promise=import('./reynard-greatsword-preview.js?v=reynard-heavy-reference-1').then(async mod=>{
    const wrap=await mod.register(SPRITES,SPRITE_CFG,status);
    createAnimator=wrap(createAnimator,()=>gameSettings.effects!==false);
    return true;
  }).catch(error=>{
    status.status='failed';status.error=error.message;
    return false;
  });
  return status.promise;
}
window.installNoctarisReynardLab=installReynardLab;
let opening=null;
function openLab(){
  if(document.getElementById('model-lab'))return;
  if(!opening)opening=import('./pixel-model-lab.mjs?v=campaign-variants-1');
  return opening.then(mod=>mod.openPixelModelLab({standalone})).catch(()=>{
    opening=null;
    const target=document.getElementById('settings-model-lab')?.querySelector('small');
    if(target)target.textContent='Не удалось загрузить каталог. Нажмите ещё раз.';
    if(standalone)document.body.append('Не удалось загрузить Combat Lab. Обновите страницу.');
  });
}
if(standalone)openLab();
})();

