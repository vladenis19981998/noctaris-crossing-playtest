let timer;
export function showEquipmentError(message){
 if(typeof document==='undefined')return;
 let node=document.getElementById('equipment-error-feedback');
 if(!node){
  node=document.createElement('div');node.id='equipment-error-feedback';node.setAttribute('role','alert');
  node.style.cssText='position:fixed;left:50%;top:23%;transform:translateX(-50%);z-index:2147483647;pointer-events:none;color:#ff4545;font:bold clamp(14px,2.4vw,23px)/1.35 Georgia,serif;text-align:center;text-shadow:0 2px 3px #000,0 0 5px #000,1px 0 #000,-1px 0 #000;max-width:90vw;width:max-content;';
  document.body.append(node);
 }
 clearTimeout(timer);
 node.textContent=String(message||'Этот предмет нельзя надеть.');
 node.hidden=false;
 timer=setTimeout(()=>{node.hidden=true;},2500);
}
export function markEquipUnavailable(button,reason){
 button.classList.toggle('equip-unavailable',!!reason);
 button.style.opacity=reason?'.65':'';
 button.dataset.equipUnavailable=reason?'1':'0';
 button.title=reason||'';
}
