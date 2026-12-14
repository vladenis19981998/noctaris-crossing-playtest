export const CAMPAIGN_MAX_STARS=5;
const validStars=n=>Number.isInteger(n)&&n>=1&&n<=CAMPAIGN_MAX_STARS;

// Saves from before difficulty existed earned exactly the first tier.
export function normalizeCampaignStars(completed,stars){
  return Object.fromEntries(completed.map(id=>[id,validStars(stars?.[id])?stars[id]:1]));
}
export function campaignStarsFor(completed,stars,id){
  return completed.includes(id)?(validStars(stars?.[id])?stars[id]:1):0;
}
export function nextCampaignDifficulty(earned){
  return Math.min(CAMPAIGN_MAX_STARS,earned+1);
}
export function canPlayCampaignDifficulty(earned,difficulty){
  return validStars(difficulty)&&difficulty<=nextCampaignDifficulty(earned);
}
export function recordCampaignStars(previousCompleted,stars,id,difficulty){
  const next=normalizeCampaignStars(previousCompleted,stars);
  if(!canPlayCampaignDifficulty(next[id]||0,difficulty))return next;
  next[id]=Math.max(next[id]||0,difficulty);
  return next;
}
