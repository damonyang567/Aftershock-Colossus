// Meridian, just before the warning. All markers sit on existing street
// stock. The same car, radio and rail run turn up later in the story.
function go(at,label,goal,hint,r=2.7){return {kind:'go',at,label,goal,hint,r};}
function hit(at,label,goal,hint,r=3.6){return {kind:'hit',at,label,goal,hint,r};}
function scan(at,label,goal,hint,hold=1.1,range=0){return {kind:'scan',at,label,goal,hint,hold,range};}
function wire(at,label,goal,hint,r=3.1){return {kind:'wire',at,label,goal,hint,r};}
function blast(at,label,goal,hint){return {kind:'blast',at,label,goal,hint};}
function lift(at,label,goal,hint){return {kind:'lift',at,label,goal,hint,r:4.6};}
function toss(at,label,goal,hint){return {kind:'throw',at,label,goal,hint,r:6};}

function cutPower(){
 return {kind:'special',test:'powerOff',at:[25.25,2.15,-8.14],r:3.1,
  label:'Power riser',goal:'Black out the left offices',
  hint:'Fire at the post just left of the truck. Cut it low.',
  fallback:hit([29.25,9.3,-8.14],'Upper feed','Sever the upper feed','Aim above the truck, two floors up.')};
}
function truck(){return go([23.16,.03,-3.55],'Parcel truck','Get to the parcel truck','Check the end nearest the crossing for a delivery slip.',2.15);}
function depot(){return toss([25.44,3.5,9.05],'Freight Depot','Hurl it through the depot','Swing around to the loading windows and throw.');}
function stationStairs(){return go([37.24,-1.22,14.54],'Lower landing','Run down the subway steps','Between the globe lights. Follow the stairs to the bottom.',1.32);}
function platform(){return go([40.84,-1.22,14.44],'Platform','Go through the turnstiles','Pass between the metal rails to the empty platform.',1.45);}
function leavePlatform(){return go([37.23,-1.22,14.54],'Turnstiles','Slip back through the gates','Use the gap between the turnstiles to reach the stair landing.',1.16);}
function clearPlatform(){return go([37.3,.17,20.3],'South stairs','Get back to street level','Take the stairs on the left and clear the entrance.',2.1);}
function dispatch(){
 return {kind:'switch',action:'train',at:[17,7.1,-27.41],label:'Rail plate',
  goal:'Call the empty train',hint:'Aim at the plate on the track and give the signal.'};
}
function wreck(){
 return {kind:'special',test:'trainDown',at:[12,7.1,-27.45],r:4,
  label:'Rail break',goal:'Stop the transfer train',
  hint:'Watch the engine. If the track holds, shoot the red pier.',
  fallback:hit([22,3.15,-27.925],'East pier','Break the far red pier','Look right along the tracks. Fire above the stripes.',3.25)};
}
function showtime(){return scan([-39.5,.8,44],'Next show','Read the old showtime','Hold your aim on the little board under the ticket window.',1.15,15);}
function streetMap(){return scan([-38.1,1.5,56],'Street map','Find the way home','Face the map outside the arcade. Trace the road out of town.',1.45,11);}

export const levels=[
 {
  id:1,map:2,title:'The Wrong Building',place:'Meridian Hotel',
  start:[6.45,.17,7.4],seconds:50,par:16,clean:2,light:113,weather:0,
  steps:[
   hit([2,2.3,-8.09],'Hotel entrance','Blow the hotel doors open','Fire under the brass letters, at the right doorpost.',4.1),
   hit([6.2,15.85,-7.05],'HOTEL sign','Knock down the HOTEL sign','Look up and right. Hit the tall sign over the corner.',4.35),
   go([10,.03,-10.7],'Car radio','Run to the car radio','You can hear the radio from the street. Get within five metres.',5.05)
  ],
  intel:{at:[12.05,.04,-2.4],label:'First dispatch'}
 },
 {
  id:2,map:2,title:'Knock Three Times',place:'North Pier silos',
  start:[-42,.18,-127],seconds:50,par:21,clean:3,light:119,weather:1,
  steps:[
   wire([-53.8,15.3,-142.9],'Left cap','Plant a charge on the left silo','Aim at the metal cap. You can attach a charge from here.',2.85),
   wire([-48,15.3,-142.9],'Middle cap','Plant on the middle silo','Stay here. Aim one roof to the right, at the middle cap.',2.85),
   wire([-42,15.3,-142.9],'Right cap','Plant on the right silo','Put the last charge on the rightmost high roof.',2.85),
   go([-41,.18,-118],'Loading lane','Reach the loading lane','Back up into the lane. Keep the three roofs in view.',3.55),
   blast([-48,15.3,-142.9],'Three knocks','Send three knocks','Fire the linked charges. Listen for the reply.')
  ],
  intel:{at:[-45.9,.17,-124.9],label:'The night shift'}
 },
 {
  id:3,map:2,title:'Ladder Seventeen',place:'Firehouse lounge',
  start:[-55.49,5.64,-66.83],seconds:50,par:23,clean:2,light:124,weather:1,
  steps:[
   scan([-56.55,6.48,-60.2],'Walnut radio','Tune the old radio','Keep the dial in your sights until the voice comes through.',1.35,9),
   hit([-51.09,7.56,-62.83],'Front window','Blast the middle window','Turn left. Hit the middle window above the red sofa.',3),
   go([-48.15,.17,-62.75],'Engine apron','Drop through the opening','Run through the blown window and drop onto the pavement.',2.35),
   go([-31.25,.03,-60.58],'Yellow cab','Get to the waiting cab','Cross the open street to the yellow cab.',2.45)
  ],
  intel:{at:[-55.7,5.63,-60.2],label:'Radio test'}
 },
 {
  id:4,map:2,title:'Half a Blackout',place:'Survey House',
  start:[19,.03,-1],seconds:40,par:19,clean:3,light:131,weather:0,
  steps:[
   scan([27.25,12.6,-8.44],'Survey offices','Trace the office lights','Hold on the high windows. Follow the power down to the street.'),
   cutPower(),truck()
  ],
  alt:[
   wire([27.25,12.6,-8.44],'Upper files','Wire the records floor','Set a charge on the high office window. Leave it there.'),
   cutPower(),
   blast([27.25,12.6,-8.44],'Upper files','Open the darkened offices','Detonate the pack in the upper window.'),
   truck()
  ],
  intel:{at:[18.65,.04,-6.65],label:'Meter reading'}
 },
 {
  id:5,map:2,title:'Return to Sender',place:'Freight Depot',
  start:[16.8,.03,-1],seconds:45,par:28,clean:3,light:134,weather:1,
  steps:[
   lift([26.5,1.55,-2.74],'Parcel truck','Lift the parcel truck','Aim at the side of the box truck and grab it with the Sling.'),
   depot(),
   go([17.625,.03,16.48],'Matching truck','Run to the second truck','Go down the lane to the truck facing you.',5.6),
   scan([17.625,.62,16.48],'Front plate','Read the second truck’s plate','Hold on the plate below the grille to match the shipment.',1.15,11),
   hit([17.63,1.16,16.56],'Engine grille','Disable the getaway truck','Hit the front grille before the second load can leave.',3.3)
  ],
  alt:[
   lift([24.3,1,3.3],'Yellow cab','Lift the cab by the depot','Grab the yellow cab parked across from the truck.'),
   depot(),
   go([19.25,.17,6.75],'Loading lane','Get beside the depot','Follow the curb to the corner by the broken windows.',2.25),
   {kind:'damage',at:[27.54,7.1,9.33],amount:9500,label:'Depot wall',goal:'Tear open the depot wall',
    hint:'Hit heavy masonry or the columns. Fill the damage meter.'}
  ],
  intel:{at:[14.1,.03,5.35],label:'Handling fee'}
 },
 {
  id:6,map:2,title:'Last Local',place:'Meridian Square',
  start:[37.22,.18,7.16],seconds:50,par:36,clean:2,light:139,weather:2,
  steps:[
   stationStairs(),platform(),
   scan([41.1,.24,6.04],'Line 8 map','Read the Line 8 map','Look down the platform towards the route diagram.',1.15,10.5),
   wire([42.6,.79,9.19],'Car 807','Wire the empty subway car','Aim across the yellow strip at the side of the car.'),
   leavePlatform(),clearPlatform(),
   blast([42.6,.79,9.19],'Car 807','Cut the decoy loose','From street level, set off the charge on the car.')
  ],
  alt:[
   stationStairs(),platform(),
   scan([39.81,.38,16.03],'Token booth','Listen at the ticket grille','Turn to the booth behind the turnstiles. Hold on the grille.',1.3,4),
   wire([42.63,.8,15.83],'Rear doors','Wire the rear doors','Plant a charge at this end of the silver train.'),
   wire([42.6,.79,9.19],'Front doors','Wire the far end of the car','Aim along the platform at the windows beyond the clock.'),
   leavePlatform(),clearPlatform(),
   blast([42.63,.8,15.83],'Car 807','Blow both doors','Look back at the car and fire both charges.')
  ],
  intel:{at:[40.6,-1.22,9.72],label:'Folded paper'}
 },
 {
  id:7,map:2,title:'No Through Service',place:'King Street elevated',
  start:[13.5,.03,-12.6],seconds:25,par:14,clean:3,light:144,weather:1,
  steps:[
   wire([12,3.2,-27.925],'Middle pier','Rig the red rail pier','Set the pack on the red steel above the warning stripes.',3.35),
   dispatch(),
   blast([12,3.2,-27.925],'Middle pier','Drop the track now','Fire as the horn sounds. The engine is coming from the left.'),
   wreck()
  ],
  alt:[
   wire([2,3.15,-27.925],'West pier','Wire the left red pier','Begin with the red post on the left.',3.2),
   wire([12,3.2,-27.925],'Middle pier','Wire the middle pier','Link the next red post to drop a longer stretch of track.',3.2),
   dispatch(),
   blast([12,3.2,-27.925],'Rail trap','Fire both charges now','Listen for the horn and drop the span.'),
   wreck()
  ],
  intel:{at:[11.45,.03,-19.35],label:'Empty seats'}
 },
 {
  id:8,map:2,title:'Home Address',place:'Lyric Theatre',
  start:[-29.5,.03,44],seconds:42,par:32,clean:3,light:149,weather:1,
  steps:[
   showtime(),
   wire([-38.43,3.87,39.17],'Blade bracket','Rig one end of the marquee','Face the theatre. Set the pack near the tall LYRIC sign.'),
   wire([-38.43,3.87,48.78],'Far bracket','Rig the other end','Span the ticket booth with a charge at each end.'),
   blast([-38.43,3.85,44],'Lyric marquee','Drop the marquee','Fire both packs from the street.'),
   go([-38.1,.17,44],'Ticket booth','Get the note at the box office','Go to the little window under the centre of the marquee.',2.3),
   go([-36.1,.03,54.7],'Arcade corner','Follow the note to the arcade','Go along the theatre front to the map outside the arcade.',2.5),
   streetMap()
  ],
  alt:[
   hit([-39.47,6.22,38.2],'LYRIC sign','Drop the tall LYRIC sign','Aim at the upright letters on the corner.'),
   go([-36.1,.03,54.7],'Arcade corner','Reach the arcade','Run to the street map by the arcade doors.',2.5),
   streetMap(),
   hit([-38.43,3.87,48.78],'Marquee','Break the far end of the canopy','Look back towards the theatre. Take out the nearest bracket.'),
   go([-38.1,.17,44],'Ticket booth','Collect the note for home','Pick it up by the ticket window under the marquee.',2.3)
  ],
  intel:{at:[-36.9,.05,38.08],label:'Two stubs'}
 },
 {
  id:65,map:2,title:'Early Edition',place:'Central Coffee',
  start:[8.2,.03,-.6],seconds:32,par:25,clean:2,light:67,weather:0,
  steps:[
   scan([.5,2.76,8.8],'Coffee shop','Read the name over the counter','Hold on the long sign above the striped awning.',1),
   lift([2.78,.92,3.18],'Parked car','Lift the car outside the cafe','Take the car between you and the coffee shop.'),
   toss([2.3,1.62,9.06],'Cafe window','Send it through the front glass','Throw below the striped awning, into the corner window.'),
   go([7,.18,17.9],'Paper stand','Run to the corner newsstand','Stay on the sidewalk. Pass the shop on your right.',1.8),
   scan([4.61,2.01,20.14],'Early edition','Check the front page','Face the magazine rack and hold still to read the headlines.',1.3,5.5),
   wire([5.25,2.98,20.01],'Newsstand roof','Rig the roof of the newsstand','Stick a pack on the lip above the magazines.',2.65),
   go([7.15,.17,7.32],'Cafe corner','Get back to the cafe','Run back along the same sidewalk to the corner.',2.1),
   blast([5.25,2.98,20.01],'Newsstand','Stop the second edition','Look down the block and set off the charge.')
  ],
  intel:{at:[12.65,.04,11.4],label:'Loose change'}
 },
 {
  id:66,map:2,title:'Overdue',place:'Civic Library',
  start:[39.8,.03,29.9],seconds:34,par:26,clean:3,light:83,weather:1,
  steps:[
   wire([46.35,3.03,24.99],'North column','Wire the first stone column','Aim for the outermost column on the left.'),
   wire([46.38,3.04,34.83],'South column','Wire the opposite column','Leave a clear path to the bronze doors between them.'),
   go([52,1.23,29.9],'Reading room','Go inside the library','Up the broad steps, through the open doors, past the lamps.',1.26),
   scan([53.55,2.28,32.66],'Returns desk','Read the borrowing cards','Turn to the marble desk. Hold on it to copy the names.',1.5,6),
   go([39.78,.03,29.9],'Library square','Get clear of the columns','Follow the floor inlay back out through the doors.',2.05),
   blast([46.67,4,29.9],'Portico','Bring down the portico','Face the steps and fire the two packs.')
  ],
  alt:[
   go([52,1.23,29.9],'Reading room','Reach the reading room','Run straight up the steps through the open library doors.',1.26),
   scan([51.5,2,27.27],'Reading table','Copy the open folio','Read the book on the table beside the green lamp.',1.4,5),
   wire([48.78,3.35,26.43],'North arch','Rig the glass behind the table','Look back at the tall window beside the entrance.'),
   wire([48.84,3.34,33.09],'South arch','Rig the opposite window','Set the other pack across the doorway.'),
   go([39.78,.03,29.9],'Library square','Get clear of the glass','Use the open doors. Get beyond the foot of the steps.',2.05),
   blast([48.47,4.3,29.9],'Arched windows','Break both arches','Fire from the far side of the steps.')
  ],
  intel:{at:[55.35,1.24,29.85],label:'Late charges'}
 },
 {
  id:67,map:2,title:'Closing Time',place:'Rose Walk',
  start:[-48,.18,71.5],seconds:30,par:23,clean:4,light:96,weather:1,
  steps:[
   wire([-43.41,2.53,77.95],'Lemonade','Wire the lemonade awning','Face the striped stand just left of the garden walk.',2.75),
   go([-48,.18,82.85],'Rose Walk','Run under the rose arches','Stay between the raised planters. Stop level with the flowers.',1.28),
   wire([-53.61,2.54,83],'Flowers','Rig the flower stall','Look right through the gap in the trellis.',2.75),
   go([-48,.18,90.3],'Last arch','Reach the last pair of beds','Keep going under the timber arches to the fruit stand.',1.3),
   wire([-43.41,2.53,90],'Oranges','Wire the orange stand','Aim across the flowers at the last striped awning.',2.75),
   go([-48,.18,98],'South path','Clear the south end of the walk','Go straight out, past the last wooden frame.',2),
   blast([-48,2.25,85],'Three stalls','Strike all three stalls','Turn back towards the market and fire the linked packs.'),
   hit([-48,3.24,93.11],'Garden arch','Break the last crossbeam','Hit the timber above the path, right between the posts.',3.15)
  ],
  intel:{at:[-52.65,.18,85.05],label:'Rosewater'}
 },
 {
  id:68,map:2,title:'Second Shift',place:'King Street Steam Works',
  start:[-50,.18,-43.5],seconds:37,par:29,clean:4,light:112,weather:2,
  steps:[
   scan([-50.78,1.51,-39.39],'Pressure wheel','Check the red pressure wheel','Keep the small wheel in view to read the shift setting.',1.2,6),
   wire([-50.78,1.51,-39.39],'First tank','Rig the tank at the valve','Put a charge on the wheel you just checked.',2.8),
   wire([-50.78,1.51,-47.61],'Second tank','Rig the tank across the aisle','Turn around. Fit the other pack to the matching wheel.',2.8),
   go([-42.6,.18,-43.5],'Factory gate','Run out through the open gate','Take the open doorway under the steel canopy.',1.9),
   blast([-50.8,1.6,-43.5],'Boiler house','Blow both pressure tanks','Turn back to the plant and fire the charges.'),
   go([-42.6,.18,-52.5],'Chimney yard','Get a clear view of the stacks','Go along the front of the works to the end of the brick wall.',1.85),
   hit([-55.66,16.35,-53.76],'Tall stack','Cut the tall chimney first','Look high at the farther stack. Hit below the painted rings.',3.7),
   hit([-47.91,11.22,-53.72],'Short stack','Cut the nearer chimney','Bring your aim down to the near stack and fire.',3.6)
  ],
  intel:{at:[-56.25,.18,-43.52],label:'Quitting whistle'}
 }
];
