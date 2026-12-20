// MONEY TRAIN. Distances in metres. A target on the suspended head or the
// side of a freight car is only a sight. Its own solver decides what fell.
const hit=(at,label,goal,hint,r=3.2)=>({kind:'hit',at,label,goal,hint,r});
const wire=(at,label,goal,hint,r=2.8)=>({kind:'wire',at,label,goal,hint,r});
const blast=(at,label,goal,hint)=>({kind:'blast',at,label,goal,hint});
const go=(at,label,goal,hint,r=3)=>({kind:'go',at,label,goal,hint,r});
const scan=(at,label,goal,hint,hold=1.4,range=0)=>({kind:'scan',at,label,goal,hint,hold,range});
const lift=(at,label,goal,hint,r=4)=>({kind:'lift',at,label,goal,hint,r});
const toss=(at,label,goal,hint)=>({kind:'throw',at,label,goal,hint,r:6});
const call=(action,at,label,goal,hint)=>({kind:'switch',action,at,label,goal,hint});
const task=(test,action,at,label,goal,hint,fallback)=>({
 kind:'special',test,...(action?{action}:{}),at,label,goal,hint,fallback
});
const tape=(at,label)=>({at,label});

const tin=lift([-36.5,3.9,-119.47],'Steel panel','Peel off a container panel','Take the metal from the top box. Keep hold of it.');
const customs=go([-39,.18,-135.7],'Scale lane','Cross to the customs lane','Pass the end of the long stack to see the customs shed.',2.8);
const scale=scan([-28.36,4.72,-134],'CUSTOMS','Read the customs number','Hold the sign above the open doorway in view.',1.45,18);
const book=go([-25,.18,-134],'Weigh book','Take the weigh book','Walk between the two stacks of timber inside customs.',2.25);

const firstPin=wire([46.76,.44,-119.28],'Left corner','Wire the near foot of the stack','Plant low on the corner of the bottom container.',2.3);
const lastPin=wire([58.62,.47,-119.28],'Right corner','Wire the other end','Follow the bottom rail to the far corner.',2.3);
const coastPin=wire([42.76,.54,-119.03],'COAST stack','Wire the box under COAST','Go for the bottom corner nearest the gap.',2.4);
const yardClear=go([40.1,.18,-104.3],'Swing lane','Get clear of the stack','Back toward the crane. Leave room for the top box to fall.');
const stacks=blast([52,4.2,-119.28],'BAY stack','Drop the loaded containers','Face the tall stack and fire the linked charges.');
const shippingTag=go([44.4,.18,-122],'Shipping tag','Get the tag between the stacks','Run through the gap or fly over the broken rails.',3.15);

const ball=[50.55,7.13,-99.275],receiver=[29.17,2.94,-99.37];
const takeCrane=task('craneReady','craneSeat',ball,'Derrick 09','Take control of the crane','Aim at the iron ball under the yellow gantry.',
 hit([48.38,28.32,-97.55],'Crane cab','Cut into the crane cab','Use a rocket on the glass cab below the boom.'));
const swing=task('craneHit','craneSwing',receiver,'Tower wall','Swing. Fire again on impact.','Release at the wall. Fire again as soon as the ball hits.',
 hit([52.78,3,-98.83],'Inside leg','Sever the inner crane leg','Hit the striped column nearest the tower.'));
const follow=task('craneBurst','craneFire',receiver,'Impact fuse','Fire the charge on the ball','Fire now. A direct hit sets off the whole bank of charges.',
 hit([59.7,2.75,-98.85],'Outer leg','Cut the outside leg instead','Aim low on the second striped column.'));
const direct=task('craneDirect','craneFire',receiver,'Impact fuse','Fire on the very first impact','Keep your sight on the wall and fire at the first crunch.',
 hit([59.27,3.37,-106.68],'Outer leg','Missed it. Cut the outer leg','Shoot the steel column farthest from the tower.',2.8));

const sedan=lift([17.65,1.05,-21.3],'Parked car','Take the car by the tracks','Lift the parked car and turn back toward the bank.');
const deposit=toss([29.38,2.1,-36.68],'Bank lobby','Throw it through the bank','Send it between the rail supports into the middle bay.');
const bankLeft=wire([21.45,2.18,-36.71],'West corner','Wire the west corner','Attach a pack to the last post on the left.');
const bankRight=wire([37.26,7.72,-36.71],'East corner','Wire the high east corner','Plant above the wreck, at the right edge of the top floor.');
const checks=go([34.57,.18,-35.55],'Deposit slips','Pick up the signed slips','Reach the far end of the bank pavement.',2.6);
const hotel=[-.35,19,-8.9],deck=[15.85,.75,10.9625];
const key=call('safe',hotel,'Sixth floor','Call in the recovery truck','Aim at the top window, just left of the hotel sign.');
const pin=task('safePinned','winch',hotel,'Strongbox','Pin the safe through the glass','Aim high. The dart goes through the pane and into the safe.',
 hit([5.85,16.14,-7.05],'Hotel sign','Knock down the hotel sign','Take the bright sign off the corner to expose the files.'));
const haul=task('safeLoaded','winch',deck,'Truck bed','Winch the safe to the flatbed','Pin the bed. If it snags, follow the marker to hook it again.',
 hit([26,6.1,-8.44],'Backup copy','Open the payroll office','Blow the upper Survey House window across the street.'));
const slip=go([13.22,.03,9.5],'Payroll key','Pick up the payroll key','Go around the low end of the ramp and cross behind the truck.',2.15);
const van=hit([24.19,2.53,-2.74],'Parcel truck','Clear the truck from the route','Hit the upper rear corner of the parked van.');
const alley=go([17.45,.03,.5],'Escape lane','Make the first turn','Cut diagonally across the open intersection.',2.9);

const dial=[56,27.63,-64],west=[51.6,27.63,-68.39];
const clock=scan(dial,'Station clock','Check the dispatch time','Hold the hands of the big street clock in view.',1.7,37);
const high=go([56,32.6,-57],'Bell gallery','Fly level with the bell','Use flight to climb straight up in front of the dial.',4.3);
const roundWest=go([45,26.1,-68.4],'West face','Circle to the west clock','Fly left around the stone corner. Stay level with the dial.',4);
const clockOut=go([39.5,29,-51.5],'Overlook','Get both clocks in view','Pull away from the tower across the rooftops.',4.5);
const clockBlast=blast([53.12,27.6,-64.9],'Clockworks','Stop both clocks together','Fire both packs from above the street.');
const exitClock=go([45,.03,-53.5],'Dispatch lane','Drop back to the street','Descend to the open road beside the square.',3.7);

const send=call('train',[17,7.1,-27.41],'Viaduct','Send the empty train through','Aim at the plate on the beam above the road.');
const cut=task('trainDown','railCut',[12,3.26,-27.925],'Red pier','Drop the track under the train','Cut the red pier as the engine approaches. Missed it? Recall.',
 hit([22,3.2,-27.93],'Next pier','Cut the next support','Break the remaining support to the right of the gap.'));
const openCar=task('goldOpen',null,[12,9.8,-27.66],'Armoured car','Break open the gold car','If the crash left it sealed, fire at the marked carriage.',
 hit([24.2,2.53,-2.75],'Parcel truck','Open the dispatch van','Turn back toward the van by Survey House.'));
function collect(amount){
 return {...task('goldCaught','gold',[12,2.7,-28.1],'Payroll cases',
  amount===1?'Pull in a gold case':'Pull in three gold cases',
  'Aim at the loose cases. Pulse again if they hit debris.',
  go([20.02,.18,-6.42],'Duplicate roll','Recover the payroll copy','Get the duplicate at the Survey House corner.',2.55)),amount};
}
const papers=go([12.8,.03,1.3],'Claim ticket','Get the case to the crossroads','Back away from the wreck to read the claim ticket.',3.2);

export const levels=[
 {
  id:41,map:2,title:'Nothing to Declare',place:'North Pier Customs',seconds:50,par:38,clean:2,
  start:[-41,.18,-111],light:157,weather:1,intel:tape([-44.8,.18,-140],'Off the scale'),
  steps:[
   tin,toss([-47.98,3.3,-117.4],'IMPORTS','Put it through Imports','Turn left. Throw the panel into the nearest glass bay.'),
   go([-41.6,.18,-122.8],'Import lane','Pass the loading doors','Move up the lane until you face the second window.',2.6),
   hit([-47.98,2.85,-122.68],'Far window','Open the second import bay','Blow out the other pane in the same shed.'),
   go([-48.3,.18,-120],'Import book','Take the import weights','Head for the open door between the broken windows.',2.6),
   customs,scale,book
  ],
  alt:[
   tin,toss([-47.98,3.3,-130.37],'EXPORTS','Break into the export shed','Aim past Imports at the next shed down the lane.'),
   go([-43.5,.18,-132.9],'Loading lane','Reach the export doors','Run up the lane between the sheds and the long box.',2.5),
   wire([-47.97,2.7,-135.74],'End window','Rig the last export window','Place the charge beside the corner post.'),
   blast([-47.97,2.7,-135.74],'Export bay','Break the seal','Fire the pack on the end window.'),
   go([-47.4,.18,-133],'Export book','Get the outbound weights','Reach the middle of the open loading door.',2.35),
   customs,scale,book
  ]
 },
 {
  id:42,map:2,title:'Bottom of the Stack',place:'Bonded Freight Yard',seconds:40,par:31,clean:3,
  start:[43.7,.18,-111.3],light:164,weather:1,intel:tape([33.5,.18,-107.95],'Work gloves'),
  steps:[
   scan([52.02,6.71,-119.27],'BAY','Read the top shipping mark','Look above the two lower boxes for the painted name.',1.2,21),
   firstPin,lastPin,yardClear,stacks,shippingTag
  ],
  alt:[
   coastPin,lastPin,firstPin,
   go([49,.18,-104.7],'Crane lane','Retreat under the crane','Back up toward the two striped legs.'),
   stacks,shippingTag
  ]
 },
 {
  id:43,map:2,title:'The Big Hand',place:'Derrick 09',seconds:34,par:25,
  start:[41,.18,-89],light:172,weather:2,intel:tape([47,.18,-81],'Rearview mirror'),
  steps:[
   takeCrane,swing,follow,
   go([30,.18,-88.7],'South apron','Clear the falling steel','Run down the lane between the tower and the BAY container.',3.5)
  ]
 },
 {
  id:44,map:2,title:'Night Deposit',place:'Exchange Bank',seconds:46,par:34,clean:3,
  start:[26,.03,-28.5],light:186,weather:1,intel:tape([19.9,.03,-31.65],'A tone in E flat'),
  steps:[
   sedan,deposit,bankLeft,bankRight,
   go([23.4,.18,-24],'Underpass','Get behind the tracks','Back across the road. Stay between the steel supports.',2.65),
   blast([29.5,2,-36.7],'Bank frontage','Open both ends of the lobby','Fire the two corner charges together.'),checks
  ],
  alt:[
   scan([23.12,5.6,-36.86],'Office window','Find the night office','Look through the second row of bank windows.',1.5,19),
   hit([21.45,2.18,-36.71],'West corner','Blow out the west corner','Shoot the corner post under the office.'),
   sedan,deposit,
   hit([35.6,8.12,-36.79],'East window','Break the east office glass','Shoot the top window over the right edge of the lobby.'),checks
  ]
 },
 {
  id:45,map:2,title:'Room Service',place:'Meridian Hotel',seconds:50,par:37,
  start:[18.54,.03,10.75],light:184,weather:0,intel:tape([7.26,.18,6.5],'One try'),
  steps:[key,pin,haul,slip,alley],
  alt:[
   scan([5.85,16.14,-7.05],'Hotel sign','Find the hotel suite','Sight the tall sign. The safe is one window to its left.',1.15,37),
   key,pin,haul,van,alley
  ]
 },
 {
  id:46,map:2,title:'A Minute Fast',place:'Meridian Clock Tower',seconds:58,par:45,clean:2,altClean:3,
  start:[56,.18,-55],light:193,weather:1,intel:tape([48,.03,-60],'Lost minute'),
  steps:[
   clock,high,wire(dial,'Front dial','Wire the clock below the bell','Aim down at the centre of the round face.'),
   roundWest,wire(west,'West dial','Link the west dial','Attach a second pack at the hub of the hands.'),
   clockOut,clockBlast,exitClock
  ],
  alt:[
   clock,hit(dial,'Front dial','Break the street clock','Fire into the centre of the dial from the square.'),
   roundWest,wire(west,'West dial','Rig the west clock','Fly level with the hands to plant a pack.'),
   wire([52.2,20.1,-68.4],'Weight room','Rig the winding room','Follow the same wall down to the windows below the dial.'),
   clockOut,blast(west,'West dial','Drop the winding weights','Blow the two charges on the west side.'),exitClock
  ]
 },
 {
  id:47,map:2,title:'Money Train',place:'King Street Elevated',seconds:50,par:38,clean:3,
  start:[13.027,.03,-8.419],light:202,weather:2,intel:tape([7.72,.18,-17.7],'Pay envelope'),
  steps:[send,cut,openCar,collect(1),papers],
  alt:[
   go([13.02,11.3,-15.5],'High approach','Get above the viaduct','Fly straight up in the gap between the buildings.',3.8),
   send,cut,openCar,collect(1),papers
  ]
 },
 {
  id:48,map:2,title:'Leave It Running',place:'Ladder Seventeen',seconds:64,par:48,clean:1,
  start:[-42,.03,-66.25],light:188,weather:1,intel:tape([-44.95,.18,-56.86],'Side two'),
  steps:[
   scan([-50.62,4.1,-65.88],'Brass cross','Match the claim ticket','Hold the cross between the two engine doors in view.',1.35,17),
   go([-55.8,.23,-69.4],'Empty bay','Go through the empty bay','Take the open door to the right of the parked engine.',2.25),
   scan([-59.73,2.2,-70.54],'Alarm board','Check the last call','Read the tall panel on the back wall past the watch desk.',1.6,7),
   go([-44.6,.18,-62.56],'Engine apron','Get back to the engine apron','Come back through the doors and look up over the truck.',2.8),
   wire([-51.08,11.55,-62.45],'Chief’s office','Wire the top office window','Pick the highest window directly over the engine.',2.55),
   blast([-51.08,11.55,-62.45],'Top window','Open a way into the office','Fire the pack on the pane. Keep the desk intact.'),
   go([-52.92,9.84,-63.25],'Office sill','Fly in through the breach','Rise to the top floor and cross the broken window.',2.65),
   scan([-54.13,10.73,-62.57],'Desk phone','Play the original recording','Hold on the telephone beside the incident report.',2.35,6),
   go([-44.6,.18,-62.56],'Open air','Take the tape outside','Go back out the window. Ivo is still on the line.',3.65)
  ]
 },
 {
  id:85,map:2,title:'Blind Side',place:'Derrick 09',seconds:32,par:25,clean:2,
  start:[40,.18,-111],light:139,weather:0,intel:tape([31.4,.18,-116.45],'Blind spot'),
  steps:[
   wire([36.44,3.9,-119.05],'COAST','Set a charge on COAST','Attach it to the upper container on the left.'),
   wire([52.02,6.71,-119.27],'BAY','Link the high BAY container','Aim for the top of the three boxes.'),
   blast([45,4.2,-119.1],'Freight row','Open the sight line','Fire the two high charges and turn to the crane.'),
   takeCrane,swing,direct,
   go([62,.18,-114],'Waterfront','Beat the fall to the water','Run for the edge of the quay beyond the crane feet.',3.5)
  ]
 },
 {
  id:86,map:2,title:'No Bellhop',place:'Meridian Hotel',seconds:40,par:31,clean:2,
  start:[18.54,.03,10.75],light:201,weather:2,intel:tape([21.35,.18,7],'Late checkout'),
  steps:[
   wire([24.19,2.53,-2.74],'First van','Wire the truck across the road','Stick one pack to the broad side facing the hotel.'),
   wire([16.95,1.79,16.81],'Second van','Wire the truck behind you','Put a second pack on the van up the avenue.'),
   key,pin,haul,
   go([9,.03,1.8],'Crosswalk','Get clear with the key','Cut across the intersection between the two trucks.',2.7),
   blast([24.19,2.53,-2.74],'Both trucks','Clear both escape routes','Fire the linked packs from the crossroads.'),
   go([1.5,.03,-1.4],'Westbound','Disappear up the avenue','Stay in the open lane in front of the hotel.',2.6)
  ]
 },
 {
  id:87,map:2,title:'Freight Class',place:'King Street',seconds:45,par:35,
  start:[-18,.03,-1.1],light:138,weather:1,intel:tape([-10.8,.03,3.9],'Double parked'),
  steps:[
   lift([-15.5,.97,-3.09],'Station wagon','Sling the station wagon','Take the long car beside the kerb.'),
   toss([-21.36,2.35,8.95],'Linen Mill','Deliver it to the mill','Swing around and release at the middle mill window.'),
   go([.1,.03,-.35],'Coffee stop','Head down to Central Coffee','Sprint along the road to the cab by the hotel.',2.9),
   lift([-3,.91,-3.38],'Hotel cab','Lift the first yellow cab','Pick it up by the front door of the hotel.'),
   toss([2.75,1.55,9.1],'Central Coffee','Put it through the coffee shop','Aim beneath the awning at the far window.'),
   go([18.5,.03,.4],'Last stop','Run to the next intersection','Stay in the middle of the street past the hotel.',2.85),
   lift([24.1,1.11,3.69],'East cab','Lift the cab by the depot','Take the yellow car on the far side of the crossing.'),
   toss([21.4,4.5,-8.25],'Survey House','Hit the survey offices','Throw high, over the parked truck, into the corner office.')
  ]
 },
 {
  id:88,map:2,title:'Three for the Crew',place:'King Street Elevated',seconds:43,par:33,clean:3,
  start:[13.02,11.3,-15.5],fly:true,light:176,weather:3,intel:tape([19.92,.18,-11.4],'Three shares'),
  steps:[
   send,cut,openCar,collect(3),
   go([13.2,14.4,-3.4],'Above the road','Lift the payroll clear','Fly up the avenue toward the hotel sign.',3.9),
   hit([5.85,16.14,-7.05],'Hotel sign','Bring down the hotel sign','Shoot the sign from the avenue before you land.'),
   go([.1,.03,-.35],'Hotel crossing','Drop the haul at the crossing','Descend to the middle of the road beside the cab.',3)
  ]
 }
];
