// HOUSE CALLS. Odd mailboxes on the north curb. The outdoor court,
// cinema and bank are beyond it. Distances are in world metres.
function task(kind,at,label,goal,hint,r){return {kind,at,label,goal,hint,r};}
function hit(at,label,goal,hint,r=3.2){return task('hit',at,label,goal,hint,r);}
function wire(at,label,goal,hint,r=2.8){return task('wire',at,label,goal,hint,r);}
function blast(at,label,goal,hint){return task('blast',at,label,goal,hint,4);}
function go(at,label,goal,hint,r=2.8){return task('go',at,label,goal,hint,r);}
function lift(at,label,goal,hint,r=4){return task('lift',at,label,goal,hint,r);}
function toss(at,label,goal,hint,r=5.5){return task('throw',at,label,goal,hint,r);}
function scan(at,label,goal,hint,hold=1.3,range=0){
 return {...task('scan',at,label,goal,hint,2.5),hold,range};
}
function spill(at,label,goal,hint,amount,fallback){
 return {...task('special',at,label,goal,hint,2.8),test:'spill',amount,fallback};
}
function tape(at,label){return {at,label};}

const porch=scan([-27.57,1.96,18.69],'Porch lamp','Read the porch light','Watch the little lamp beside the stone arch.',1.4,19);
const gable=[-18.2,4.45,19.4];
const receiver=go([-18.3,.35,25.45],'Spare set','Get June’s spare radio','Go through the garage to the bench at the back.',3.6);
const pole=[12,7.85,6.37];
const aerial=scan([31.16,8.69,-22],'TV antenna','Tune in to the roof antenna','Look above the split-level. Stay in the road to see it.',1.6);
const outage={
 ...task('special',[16.91,1.5,-17.3],'House feed','Cut power to the left wing','Hit the corner post just left of the silver car.',3),
 test:'powerOff',powerAt:[17.65,2,-20],
 fallback:hit([31.7,2,-16.4],'Other wing','Cut the other house feed','Hit the brickwork to the right of the front door.')
};
const mail=go([22.85,.2,-7.85],'Mailbox 25','Get the call sheet from No. 25','Cross to the brick mailbox by the silver car.',2.4);
const tank=[-56.13,1.31,5.5],gate=[-61,.05,2],beacon=[-69.87,24.27,-10.25];
const dry=hit([-65.14,1.89,5.84],'Water sign','Mark the water main','Hit the Power + Water sign on the fence.');
const drain=spill(tank,'Cistern','Spill 1,800 L from the tank','Fire low into the round tank beside the road.',1800,dry);
const wetLog=go([-55.3,.2,6.8],'Shift log','Pick up the wet shift log','Check the curb where the tank stood.',2.6);
const pumpRoom=go([-68.4,.37,10.55],'Pump Seven','Get inside Pump Seven','Use the open gate, then the double doors under the sign.',1.85);
const desk=scan([-71.84,1.14,9.24],'Dispatch','Call in the names','Hold your aim on the radio on the dispatcher’s desk.',1.5,6);

const bell=[-48,10.68,41.7],badge=[-48,7.05,39.94];
const bay=go([-52.5,.33,42.4],'Empty bay','Get inside the empty bay','Run through the arch beside the ladder truck.',2.25);
const fireRadio=scan([-47.07,1.19,48.43],'Band radio','Tune the workshop radio','Look past the brass pole to the chest below the stairs.',1.6,10);
const brand=scan(badge,'Company Four','Read the firehouse badge','Look for the shield on the brick tower.',1.1);
const mic=scan([7.1,1.52,-45.65],'Microphone','Broadcast the roll call','Hold the chrome microphone in sight at the bandstand.',1.8,7);
const stageDoor=go([6.4,.24,-42.1],'Bandstand','Get to the bandstand steps','Cross the basketball court to the octagonal stage.',2.5);
const cinemaSign=[13,10.35,-70.94],board=[23.12,3.61,-45.44],flag=[-7,6.5,-46];
const reelA=scan([10.99,7.53,-74.85],'First print','Read the left film reel','Hold the round reel above the left projector in sight.',1.1,6);
const reelB=scan([14.44,7.53,-74.85],'Second print','Check the other print','Aim at the round spool above the right projector.',1.1,6);
const glass=[13,8.01,-75.55],screen=[12.89,4.3,-91];
const balcony=go([13,5.62,-80.3],'Balcony','Fly to the balcony rail','Fly through the booth window and down the middle aisle.',1.9);
const print=go([13,.54,-89.53],'Film can','Recover the film can onstage','Drop over the rail. Look below the screen.',2.8);

const vault=go([43.25,.35,-84.6],'Vault entrance','Reach the open vault','Pass the right end of the teller desks. Face the boxes.',1.65);
const boxesA=[40.65,1.76,-90.44],boxesB=[45.85,1.76,-90.44];
const manifest=go([43.25,.34,-89.25],'Manifest','Take the carriage manifest','Go between the gold benches to the back of the vault.',2.05);
const bankExit=go([39,.24,-69.6],'Main Street','Get the list out to Main Street','Follow the carpet out through the front doors.',3.2);
const t2=[-69.47,1.94,.26],t3=[-69.47,1.94,5.01];
const clearYard=go([-55,.03,1.6],'Road bend','Get clear of the transformers','Back down the street until you see the whole yard.',2.6);
const climb=go([-64,21.5,-7],'Tower crown','Fly up beside the beacon','Switch to flight. Climb above the steel crossarms.',5);
const broadcast=scan(beacon,'Crown Dam','Send the warning to Crown Dam','Hover and hold the very tip of the tower in sight.',2,13);

const westLamp=scan([50.51,2.25,-19.41],'Left lantern','Read the left porch light','Aim beside the Cape Cod’s front door.',1.05,15);
const eastLamp=scan([53.49,2.25,-19.4],'Right lantern','Read the right porch light','The other bronze lamp is across the doorway.',1.05,15);
const crossing=go([45.75,.03,7.55],'Postal stop','Cross the road to the mail van','Circle the island or fly over to the far side of the van.',1.7);
const southGable=[43,3.25,24.87];
const southPorch=go([51.6,.2,15.9],'Porch steps','Reach the opposite porch','Follow the steps to the deep front porch.',2.8);
const answer=scan([50.75,2.2,19.65],'Amber lantern','Listen to the reply','Hold the amber light just inside the porch in view.',1.8,8);
const wingL=[22.29,6.41,51.48],wingR=[40.21,6.41,51.48];
const pin=hit([36.54,12.76,49.95],'Giant pin','Knock down the rooftop pin','Hit the striped pin high above the entrance.',3.8);
const diner=go([17.6,.36,55.76],'All-night diner','Enter the all-night diner','Go under the red sign through the open chrome door.',1.8);
const juke=scan([20.51,1.12,55.92],'Jukebox','Tune in on the jukebox','Hold the glowing arch by the entrance in sight.',1.5,6);
const booth=go([14.4,.36,67.8],'Last booth','Get the tape from the last booth','Follow the aisle between the stools and the windows.',2.3);

export const levels=[
 {
  id:9,map:101,title:'Leave a Light On',place:'No. 24, Sweet Hollow',seconds:38,par:28,clean:2,
  start:[-20,.21,7.8],light:153,weather:1,intel:tape([-30.5,.18,8.5],'Little red wagon'),
  steps:[
   porch,
   lift([-18.35,.85,12.51],'White wagon','Lift the family wagon','Turn to the white car in the driveway. Hold it up.',4.7),
   toss(gable,'Garage gable','Throw it at the garage roof','Aim for the vent above the raised garage door.',6),
   receiver
  ],
  alt:[
   porch,
   wire([-20.15,1.55,19.26],'Stone jamb','Rig the right garage post','Keep the wagon clear. Aim right of the open garage.',2.5),
   wire([-16.5,1.8,19.4],'Other jamb','Wire the opposite post','Place a second pack on the stone at the other edge.',2.5),
   blast(gable,'Garage','Open the garage from here','Fire both charges from the driveway.'),
   receiver
  ]
 },
 {
  id:10,map:101,title:'The Long Fuse',place:'The Split-Level',seconds:40,par:31,clean:3,
  start:[19,.03,.3],light:161,weather:1,intel:tape([27.6,.19,-9.1],'Channel seven'),
  steps:[
   hit(pole,'Transformer','Trip the pole transformer','Hit the yellow plate below the three wires.',2.7),
   aerial,outage,mail
  ],
  alt:[
   aerial,
   wire(pole,'Pole fuse','Wire the pole transformer','Turn across the street. Aim below the crossarm.'),
   blast(pole,'Live wire','Send a pulse down the line','Fire the charge. Watch the next pole.'),
   outage,mail
  ]
 },
 {
  id:11,map:101,title:'Under Pressure',place:'Pump Seven',seconds:44,par:35,clean:2,
  start:[-47,.2,7.5],light:145,weather:2,intel:tape([-62.8,.24,7.75],'Double shift'),
  steps:[
   drain,wetLog,
   go([-65.85,.26,2.05],'Service gate','Slip into the switchyard','Pass between the open chain-link gates.',2.3),
   pumpRoom,desk
  ],
  alt:[
   wire(tank,'Cistern','Wire the pressure tank','Stick a charge low on the round tank by the road.'),
   go(gate,'Valve side','Get behind the water pipes','Use the open road on the far side of the tank.',2.4),
   blast(tank,'Water main','Release the pressure','Fire the pack from beside the gate wheels.'),
   wetLog,pumpRoom,desk
  ]
 },
 {
  id:12,map:101,title:'The Fourth Bell',place:'Volunteer Firehouse',seconds:36,par:29,clean:1,
  start:[-48,.26,23],light:158,weather:1,intel:tape([-56.5,.33,42.65],'The spare coat'),
  steps:[
   wire(bell,'Bronze bell','Wire the bronze bell','Look through the open arches above the firehouse badge.'),
   go([-57,.24,23],'Apron','Step across the apron','Move right until both engine bays are in view.',2.1),
   blast(bell,'Bell tower','Ring the bell for Company Four','Look up at the tower and fire the charge.'),
   bay,fireRadio
  ],
  alt:[
   brand,
   hit(bell,'Bronze bell','Strike the bronze bell','Shoot through the open arches over the badge.'),
   bay,fireRadio
  ]
 },
 {
  id:13,map:101,title:'Sound Check',place:'Sweet Hollow Park',seconds:44,par:33,clean:2,
  start:[28,.23,-38],light:142,weather:0,intel:tape([31.4,.23,-41.2],'Front row'),
  steps:[
   lift([32.63,.79,-36.13],'Basketball','Pick up the basketball','Look on the near end of the metal bleachers.',3),
   toss(board,'Backboard','Bank a shot off the glass','Throw at the square just above the orange rim.'),
   go([17,.23,-38],'Sideline','Cross to the far sideline','Move across the court until you can see the cinema sign.',2.2),
   hit(cinemaSign,'Cinema neon','Cut the buzz from the cinema','Look beyond the court for the tall neon sign.',3.6),
   stageDoor,mic
  ],
  alt:[
   hit(cinemaSign,'Cinema neon','Knock out the cinema sign','Shoot high on the vertical sign beyond the park.'),
   // Stay out on the path. On the steps the suspended amp swings
   // under the stage eaves before it can reach the lookout.
   go([7.15,.23,-36.25],'Bandstand','Line up with the stage path','Stop on the path facing the middle of the steps.',1.1),
   lift([5.3,1.28,-47.62],'Amplifier','Pull the old amp off the stage','Stay on the path. Aim just left of the microphone.',3.2),
   toss(flag,'Lookout','Throw it at the lookout flag','Turn left to the pennant above the playground fort.'),
   mic
  ]
 },
 {
  id:14,map:101,title:'Double Feature',place:'Hollow Cinema',seconds:56,par:44,clean:3,
  start:[12.8,5.58,-73.3],light:116,weather:1,intel:tape([6.7,5.6,-73.55],'Outtakes'),
  steps:[
   reelA,reelB,
   hit(glass,'Booth glass','Open the projection window','Shoot the pane between the two projectors.',2.6),
   balcony,
   wire([6.36,4,-90.68],'Left curtain','Wire the left curtain','Aim across the theater at the red folds on the left.'),
   wire([19.65,4,-90.68],'Right curtain','Wire the right curtain','Place the second pack across the screen.'),
   blast(screen,'Midnight Tide','Tear open the movie screen','Stay on the balcony and fire the pair.'),
   print
  ],
  alt:[
   reelB,reelA,
   wire(glass,'Booth glass','Wire the projection window','Plant a pack between the two projectors.'),
   blast(glass,'Projection room','Break out of the booth','Blow the glass toward the seats.'),
   balcony,
   hit(screen,'Lighthouse','Punch through the title card','Hit the picture at the center of the big screen.'),
   print
  ]
 },
 {
  id:15,map:101,title:'Box Twenty-Three',place:'First Village Bank',seconds:54,par:43,clean:3,
  start:[39,.36,-76],light:128,weather:2,intel:tape([50.1,.34,-77.5],'After hours'),
  steps:[
   scan([46.44,1.98,-85.59],'Steel door','Check the vault door','Look past the last teller to the round steel door.',1.25),
   vault,
   wire(boxesA,'Left boxes','Wire the left deposit boxes','Shoot a pack through the doorway onto the back wall.',2.5),
   wire(boxesB,'Right boxes','Wire the right deposit boxes','Place a second pack over the other gold bench.',2.5),
   blast([43.25,1.7,-90.2],'Keyways','Open both rows of boxes','Stand outside the vault and fire both charges.'),
   manifest,bankExit
  ],
  alt:[
   scan([34.5,1.29,-76.13],'Deposit slips','Read the deposit slip','Aim by the pens on the writing desk to your left.',1.2,8),
   hit([37.84,2.37,-80.5],'Teller four','Blast through the teller glass','Aim at the brass frame above the fourth counter.',2.6),
   vault,
   hit(boxesB,'Deposit boxes','Break open the right-hand boxes','Shoot through the round opening at the wall behind the gold.'),
   manifest,bankExit
  ]
 },
 {
  id:16,map:101,title:'Over the Wire',place:'Transmission Yard',seconds:50,par:39,clean:2,
  start:[-61,.03,2],light:165,weather:2,intel:tape([-63.5,.19,-5.35],'Weather desk'),
  steps:[
   wire(t2,'Transformer 2','Wire the middle transformer','Aim through the gate at the middle tank’s warning plate.',2.5),
   wire(t3,'Transformer 3','Wire the tank by the pump room','Place a pack on the next transformer to the left.',2.5),
   clearYard,
   blast(t2,'Switchyard','Cut both feeds to the tower','Turn toward the yard and fire the pair.'),
   climb,broadcast
  ],
  alt:[
   scan(beacon,'Tower beacon','Check the dam frequency','Find the light at the top of the transmission tower.',1.5),
   hit(t2,'Middle tank','Break the middle transformer','Aim through the open gate at the center warning plate.',3),
   hit([-38,7.85,6.37],'Street feed','Break the street connection','Turn behind you. Hit the high can on the roadside pole.',3.3),
   climb,broadcast
  ]
 },

 // OPEN CHANNEL. Come back after the freight run.
 {
  id:49,map:101,title:'Call and Response',place:'The Turnaround',seconds:49,par:38,clean:2,
  start:[52,.03,-12.5],light:172,weather:2,intel:tape([60,.22,-16.7],'Return address'),
  steps:[
   westLamp,eastLamp,crossing,
   lift([42.55,.8,4.52],'Mail van','Lift the parked mail van','Turn to the parked van beside the traffic island.',4.8),
   toss(southGable,'Carriage wing','Throw it at the far garage','Aim at the little roof beside the deep porch.',6),
   southPorch,answer
  ],
  alt:[
   eastLamp,westLamp,
   wire([63,1.98,-20.28],'Carriage lamp','Wire the far garage light','Look past the front steps to the far edge of the garage.'),
   crossing,
   wire(southGable,'Carriage wing','Wire the opposite garage','Look past the van for the gable beside the porch.'),
   blast(southGable,'Porch relay','Put the porches on backup','Break the garage connections on both sides of the road.'),
   southPorch,answer
  ]
 },
 {
  id:50,map:101,title:'All Night Long',place:'Hollow Lanes & Diner',seconds:48,par:37,clean:3,
  start:[26.25,.18,43.27],light:177,weather:1,intel:tape([21.75,.24,45.2],'One more song'),
  steps:[
   lift([34,12.55,49.6],'Giant ball','Pull the ball off the roof','Look up at the giant bowling ball beside the pin.',4.2),
   toss(wingL,'Neon wing','Smash the diner’s neon wing','Throw at the upturned end of the roof by the diner.'),
   hit(wingR,'Alley neon','Knock out the other wing','Hit the other end of the roof, beyond the giant sign.'),
   diner,juke,booth
  ],
  alt:[
   wire(wingL,'Diner neon','Wire the wing by the diner','Plant a pack at the tip closest to the diner.'),
   wire(wingR,'Alley neon','Wire the far neon wing','Track across the roof to the raised tip at the other end.'),
   blast(wingL,'Roof lights','Take the neon off the line','Fire both packs from the lawn.'),
   pin,diner,juke,booth
  ]
 },

 // B-SIDES. The house balls, monitors and racks are independent stock.
 {
  id:69,map:101,title:'House Rules',place:'Hollow Lanes',seconds:44,par:34,clean:1,
  start:[36.25,.36,56.8],light:88,weather:0,intel:tape([39.1,.38,54.1],'Extra credit'),
  steps:[
   lift([35.25,.81,58.15],'Ball return','Lift the first house ball','Look down at the rack beside lane one.',2.5),
   toss([36.25,.49,75.19],'Lane one','Bowl down lane one','Line up with the front pin. Throw down the maple lane.',5),
   go([32.25,.36,56.8],'Lane three','Move two lanes over','Stay on this side of the foul line.',1.55),
   lift([31.25,.81,58.15],'Middle rack','Lift a ball by lane three','Take a ball off the center rack.',2.5),
   toss([32.25,.49,75.19],'Lane three','Bowl down lane three','Aim for the lead pin below the illuminated panel.',5),
   go([26.25,.36,56.8],'Lane six','Move to the last lane','Cross to the lane nearest the shoe counter.',1.55),
   lift([27.25,.81,58.15],'Last rack','Take the last house ball','Aim low at the rack to the side.',2.5),
   toss([26.25,.49,75.19],'Lane six','Clear the last rack of pins','Throw right down the center of lane six.',5),
   hit([26.25,3.47,58.47],'Scoreboard','Erase the score','Look straight up at the screen over the foul line.',2.6)
  ]
 },
 {
  id:70,map:101,title:'Full Service',place:'Hollow Fuel',seconds:33,par:25,clean:3,
  start:[-54,.23,-16.5],light:136,weather:1,intel:tape([-61.9,.23,-15.4],'Closing time'),
  steps:[
   wire([-58.5,1.7,-20],'Pump one','Wire pump one','Aim above the guard rail at the front of the left island.'),
   wire([-49.5,1.7,-20],'Pump three','Wire pump three','Cross to the pump on the other island.'),
   go([-54,.23,-10],'Forecourt','Back clear of the canopy','Back toward the street for a view of both pumps.',1.8),
   blast([-54.29,5.6,-17.42],'Hollow Fuel','Drop the canopy','Fire the pair. Watch the fuel run to the back pumps.'),
   hit([-46.12,3,-12.13],'Price board','Clear the price board','Shoot the high sign at the edge of the forecourt.'),
   go([-46.2,.2,-6.9],'Curb','Get back to the curb','Head for the verge on the street side of the sign.',2.6)
  ]
 },
 {
  id:71,map:101,title:'Borrowed Time',place:'Country Club',seconds:45,par:35,clean:3,
  start:[84,.23,-29],light:102,weather:0,intel:tape([79.1,.37,-31.5],'Tee time'),
  steps:[
   scan([84,5.39,-37.79],'Club clock','Read the clubhouse clock','Watch the little gold clock above the entrance.',1.4),
   wire([81.2,2.35,-38.7],'Left column','Wire the left veranda column','Aim halfway up the column just left of the clock.'),
   wire([86.8,2.35,-38.7],'Right column','Wire the matching column','Put a second pack on the other side of the entrance.'),
   go([84,.23,-23],'Gravel walk','Back down the gravel walk','Keep the clock in view as you back away.',1.9),
   blast([84,5.39,-37.79],'Veranda','Drop the clubhouse entrance','Fire the packs under the clock.'),
   go([56,.04,-8],'Turnaround','Race to the traffic island','Fly over the hedge or follow the lawns past the estate.',3.4),
   hit([77.17,13.75,0],'Estate clock','Stop the estate clock','Look above the mansion roof. Back up for a clear shot.',3.8)
  ]
 },
 {
  id:72,map:101,title:'High and Dry',place:'Backyard Pool',seconds:37,par:29,clean:2,
  start:[13.6,.18,-25.25],light:80,weather:1,intel:tape([7.8,.2,-22.7],'Little lifeguard'),
  steps:[
   lift([9.43,2,-25.64],'Life ring','Lift the canvas life ring','Aim at the ring hanging from the pool deck.',3),
   toss(board,'Ring toss','Throw the ring at the hoop','Look across the yard. Aim above the rim at the glass.'),
   spill([10.52,.74,-30.8],'Pool wall','Let 6,000 L out of the pool','Hit the round wall below the waterline.',6000,
    hit([6.38,5.37,-46.12],'Lantern','Mark the high ground','Hit the little tower above the park bandstand.')),
   go([13.5,.24,-37.8],'Park path','Get to the park path','Head toward the lantern between the pool and the court.',2.2),
   hit(flag,'Lookout flag','Knock the flag off the lookout','Look over the bandstand for the flag on the wooden fort.'),
   go([6.4,.69,-44.7],'High ground','Finish on the bandstand','Take the steps onto the raised stage beside the mic.',2)
  ]
 },
 {
  id:89,map:101,title:'By Ear',place:'Company Four',seconds:55,par:42,clean:4,
  start:[-48,.26,23],light:178,weather:2,intel:tape([-53,.2,21.5],'The night shift'),
  steps:[
   brand,
   wire(bell,'One','Wire the bell for the first tap','Aim through the arches above the shield.'),
   wire(tank,'Two','Wire the tank for the second','Turn around. Look through the trees at the roadside tank.'),
   go(gate,'Switchyard','Run to the gate','Follow the edge of the road, past the water pipes.',2.5),
   wire(t2,'Three','Wire the middle transformer','Look through the gate for the warning plate.',2.6),
   climb,
   blast(tank,'Three knocks','Send all three knocks','Look back down the road and fire the chain.'),
   hit([-38,7.85,6.37],'Street feed','Trip the street transformer','From the tower, hit the can high on the nearest pole.',3.3),
   scan(beacon,'Return signal','Catch the answer at the beacon','Turn back and hold the beacon in view.',1.8,13)
  ]
 }
];
