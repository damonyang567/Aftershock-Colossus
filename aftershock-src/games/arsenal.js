import {profile} from './giftProfile.js';
// Savi store interface. Use these exact Spawn sell keys with once: true.
// After a purchase, equipLauncher(key) selects it once me.owns confirms it.
// The store owns pricing and checkout. Gameplay never starts a purchase.
export const launchers=[
 {key:"rocket",name:"Rocket",code:0,description:"Standard impact rocket"},
 {key:"meteor",name:"Meteor",code:241,description:"A wide blast with a 4.35 m radius"},
 {key:"faultline",name:"Faultline",code:242,description:"Three blasts spread across a wall"},
 {key:"deepbore",name:"Deep Bore",code:243,description:"Cuts through layers and blasts the interior"},
 {key:"raygun",name:"Ray Gun",code:244,description:"Tap to blast · Hold for Nova"},
 {key:"nuke",name:"Nuke",code:250,description:"One huge blast per round",reward:true}
];
export const launcherPics={
 nuke:"cdn/value.3fdce95a7b0d91f0bbca38f9ce63787bb12d9745e885c29e7baee718a0660d58.png",
 rocket:"cdn/value.b814c0a1a2aca81e342218e8e7830578e0a0b51850d372b102e933c4d1ac6818.png",
 meteor:"cdn/value.ff704dcca6e562aa4a801e4748eaa44c1cd5a2eb1713a2e15d51bf1b3e6d7217.png",
 faultline:"cdn/value.85525d3b4a0140f112559e6c755f1bece04ffca7c53984cca9d232cc54427915.png",
 deepbore:"cdn/value.cbc8121330390bca6d8bfde4ca4e753f6fffbc0c88ec5dca94a80f6c781c2977.png",
 raygun:"cdn/value.28c9efe431193a0eab40685b45012253bc993bd186448f03993035c567d918d8.png"
};
// Owning a launcher only makes it available. Inventory can arrive after
// the first frame and must never replace the player's starting rocket.
let selected="rocket";
// Private builder previews let the store designer try every item before
// publishing listings. A public room always uses the purchase record.
const preview=player=>typeof room!=="undefined"&&room.build===true&&!!player?.builds;
// A subscriber gift is independent of the paid Armory. This property
// holds a single entitlement, never an address, code, or receipt.
export function giftRecord(player=me){return profile(player);}
export function giftOwned(player=me){return !!giftRecord(player)?.unlocked;}
export function hasLauncher(key,player=me){
 if(key==="rocket")return true;
 if(key==="nuke")return preview(player)||giftOwned(player);
 const item=launchers.find(q=>q.key===key);
 return !!item&&(preview(player)||!!player?.owns?.includes(item.key));
}
export function nukeSpent(s){
 return !!(s.nukeSpent||(s.liveStats||s.stats)?.nukeOwners?.includes(s.owner));
}
export function equipLauncher(key,player=me){
 if(!hasLauncher(key,player))return false;
 selected=key;return true;
}
export function currentLauncher(player=me){
 if(selected!=="rocket"&&hasLauncher(selected,player))return launchers.find(q=>q.key===selected);
 return launchers[0];
}
export function cycleLauncher(player=me){
 const from=launchers.indexOf(currentLauncher(player));
 for(let i=1;i<=launchers.length;i++){
  const q=launchers[(from+i)%launchers.length];
  if(equipLauncher(q.key,player))return q;
 }
 return launchers[0];
}
export function hasOptions(player=me){
 return preview(player)||giftOwned(player)||!!player?.owns?.length&&launchers.some(q=>q.code&&hasLauncher(q.key,player));
}
