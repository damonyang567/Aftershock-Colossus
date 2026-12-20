// Locations are feet in the ship's frame. Aim at a feature rather than a wall
// by measuring from the eye, even for the upper gallery and sea-level dock.
function view(name,x,y,z,tx,ty,tz,fly=false){
 const yaw=Math.atan2(x-tx,z-tz),tilt=Math.atan2(ty-y-1.65,Math.hypot(x-tx,z-tz));
 return {name,x,y,z,yaw,tilt,fly};
}
export const stops=[
 view('Pool deck',15.6,44.375,-20.35,10.2,43.74,17.5),
 view('The Drop',12,61,98,12,60.7,92),
 view('Jet ski dock',16.6,.65,101.57,23.42,1.63,110.29),
 view('Aerial view',106,62,-174,0,16.8,-91.4,true),
 view('Glass atrium',-1.6,44,-79.65,-8.77,40.38,-105),
 view('Penthouse suite',9.52,37,-44.55,15.95,39.25,-51.2),
 view('Bridge',-2.12,29.5,-135.39,-.78,30.56,-139.49),
 view('Bow terrace',0,27,-149,0,27.8,-161),
 view('Promenade',0,24,-24,0,26.6,-9),
 view('Casino',-14.75,16,13.68,-11.76,17.42,1),
 view('Car garage',3.5,5,55,0,5.75,61),
 view('Helipad',6.41,44,144.88,0,46.1,150.86),
 view('Pool bar',-11.38,44.54,18.26,-16.55,46.26,15.65),
 view('Glass lounge',23.5,-4,-76.2,28.85,-2.03,-67.5),
 view('Engine room',-14.24,-2.96,64.22,-5.5,-3.1,51.65),
 view('Pool glass',18.64,44,-12.66,13,44.84,-11.27)
];

// Below the last steel strake, the sea continues under the entire ship.
// Keep the dry interior above it separate from its own flood surface.
export function openSea(x,y,z){
 const bow=Math.max(0,-z-118),stern=Math.max(0,z-163);
 const beam=29-.24*bow-.004*bow*bow-.024*stern*stern;
 return y< -12.5||Math.abs(x)>=beam||z< -175||z>178;
}

// Match odSea.js odHull at the mean water plane, not the swimmer's height.
export function marinaOpen(x,z,sea,grid){
 if(!(x>17.7&&sea<9))return false;
 if(Math.abs(z-112)<13)return true;
 // The well continues beneath both service wings. Test the live slab
 // from top to underside, so a scrape or an intact wing stays dry.
 return x<29&&((z>95.3&&z<98.875)||(z>=125.125&&z<131.7))&&!!grid&&!grid.ray(x,.66,z,0,-1,0,.64,false);
}
