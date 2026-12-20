import {Arrival} from './games/arrival.js';
import {Delivery} from './games/delivery.js';
export const positions=[
 [18.54,.03,10.75,.754,.216,"Meridian Hotel"],
 [-19.60,.152,5.81,0,.075,"King Street"],
 [13.26,.024,4.05,-.786,.259,"Survey House"],
 [13.35,.024,-19.16,3.121,.064,"Eighth Avenue"],
 [-.165,.167,-9.78,.034,.016,"Hotel lobby"],
 [18.45,14.15,9.18,.766,-.206,"High view"],
 [-.265,23.85,-7.18,.361,-.141,"Roof tank"],
 [8.04,.029,.29,.4,-.162,"Fire hydrant"],
 [.712,.02,-1.359,1.067,-.187,"Yellow cab"],
 [-22.025,.152,-7.526,.154,.032,"King Street   /   Brickwork"],
 [-26.24,.152,-23.17,-.079,.122,"King Street Deli"],
 [13.8,.18,47,2.266,.04,"South Market"],
 [-25,4.4,-119,.907,-.068,"North Pier   /   Freight yard"],
 [-32,.035,43,1.655,.245,"Lyric Theatre"],
 // Approach the clock hall from King Street, clear of the subway cut.
 [45.55,.03,3.85,-2.671,.345,"East Ferry"],
 [43.3,.035,48.56,-1.571,.2,"Waterfront workshops"],
 [-39.8,.18,-43.5,1.571,.19,"King Street Steam Works"],
 [13.6,.03,50.4,2.696,.355,"Southgate   /   Garden Avenue"],
 [-11,.185,76.32,3.14159,.22,"Winter Garden   /   Palm Court"],
 [18.15,.03,65.35,-2.43,.381,"Orbit Cinema"],
 [10.7,31.4,40.2,3.075,-.425,"Southgate   /   Aerial view"]
];
// Long lenses live in the same physical room as the walker. These
// are observation points, not animated paths or a scripted demolition.
export const sightlines=[
 [20.05,2.96,31.56,.462,.139,"South approach",.626],
 [18.03,.022,29.03,.451,.211,"At the barriers",.667],
 [18.8,7.58,23.97,.523,.048,"Across the avenue",.718],
 [31.87,14.02,29.17,.692,-.087,"Roof terrace",.584],
 [29.98,.021,2.97,1.158,.275,"East approach",.874],
 [13.95,.025,16.15,.496,.241,"The crossing",.928],
 [17.75,.025,14.27,.633,.278,"On the corner",.986],
 [17.79,.025,8.87,.763,.292,"Eighth and Pine",1.135]
];
// From across the channel to the mixing desk on the eighth floor.
export const northViews=[
 [188.25,.15,43.01,.866,.142,"North Pier   /   Relay Tower",.343],
 [58.94,.021,-71.24,.955,.461,"The cordon",1.175],
 [33.05,30.67,-46.93,.339,-.001,"Above the yard",1.349],
 [12.92,.165,-84.73,-.027,.247,"Relay entrance",1.131],
 [17.252,34.5375,-92.106,-.067,-.1,"Relay FM   /   Studio 8",.92]
];
export const state={
 roll:0,racing:null,breaker:null,retryCrane:false,retryCar:false,reserveDriver:false,curtain:new Arrival(),delivery:new Delivery(),triggers:0,invalid:0,missingPost:false,
 rigShot:-100,rigSign:0,hookLine:null,hookPulse:0,hookState:"idle",hookSpeed:0,jobFocus:true,
 game:2,nextGame:2,status:null,owner:0,carrying:false,gripUpdate:0,gripAim:null,callAt:-1,fetching:false,thrownAt:-10,magnetic:false,surge:0,fieldForce:0,cinema:0,station:-1,north:-1,waterfront:false,
 ready:false,found:false,syncing:false,join:null,overcast:false,brokenSky:true,storm:false,night:false,map:0,rail:-1,runAgain:false,loading:false,playing:0,flashReset:0,progress:0,replay:false,resetTick:-1,respawn:false,resetSent:false,
 tool:0,mat:7,fly:false,help:false,hidden:false,scan:false,recoil:0,kick:0,shake:0,wait:0,cycle:0,step:0,bob:0,
 moving:false,advanced:0,water:null,fallout:null,supports:null,readout:null,hit:null,zoom:0,notice:"",until:0,stats:{removed:0,fallen:0,masses:0,awake:0,fire:0,events:0,behind:0,kg:0},
 charges:[],fields:[],rounds:[],effects:[],parts:new Map(),bounds:new Float32Array(0),touch:{},reset:0,slow:false,brush:0,
 ignition:-10,onTrigger:false,breech:false,squeezed:false,rocketYaw:1,rocketSeed:0,lastShot:-100,showStats:false,eye:1.65,crouch:0,landing:0,walkSpeed:0,groundMat:4,scars:[],sound:1,peek:null
};
export function say(s){state.notice=s;state.until=time.now+1.7;}
