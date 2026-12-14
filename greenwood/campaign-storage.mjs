// One adapter per map document. Normal campaigns use localStorage; an explicitly
// temporary preview gets an isolated in-memory map that resets on reload.
export function createCampaignStorage({persistent=false,storage}={}){
 if(persistent){
  return {getItem:key=>storage().getItem(key),setItem:(key,value)=>storage().setItem(key,value),removeItem:key=>storage().removeItem(key)};
 }
 const data=new Map();
 return {getItem:key=>data.get(String(key))??null,setItem:(key,value)=>{data.set(String(key),String(value));},removeItem:key=>data.delete(String(key))};
}

const archiveKey=key=>key+':backups-v1';

function backups(storage,key){
 const raw=storage.getItem(archiveKey(key));
 if(raw===null)return [];
 const items=JSON.parse(raw);
 if(!Array.isArray(items)||items.some(x=>typeof x?.raw!=='string'||!Number.isFinite(x.at)))throw Error('Резервная копия повреждена. Текущее сохранение не изменено.');
 return items;
}

export function latestCampaignBackup(storage,key){
 const current=storage.getItem(key);
 return backups(storage,key).find(item=>item.raw!==current)??null;
}

// A failed backup or a concurrent change must never delete the live campaign.
function preserveCampaign(storage,key,expected,now){
 if(expected!==null){
  const archive=archiveKey(key);
  const items=[{at:now,raw:expected},...backups(storage,key).filter(item=>item.raw!==expected)];
  storage.setItem(archive,JSON.stringify(items));
  if(!backups(storage,key).some(item=>item.raw===expected))throw Error('Не удалось проверить резервную копию.');
 }
 if(storage.getItem(key)!==expected)throw Error('Сохранение изменилось в другой вкладке. Попробуй ещё раз.');
}

export function resetCampaignSave(storage,key,now=Date.now()){
 const current=storage.getItem(key);
 if(current===null)return false;
 preserveCampaign(storage,key,current,now);
 storage.removeItem(key);
 return true;
}

export function restoreCampaignSave(storage,key,now=Date.now()){
 const current=storage.getItem(key),previous=latestCampaignBackup(storage,key);
 if(!previous)return false;
 preserveCampaign(storage,key,current,now);
 storage.setItem(key,previous.raw);
 return true;
}
