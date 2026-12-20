// HIGH WATER. The dam, the quay walls and the collapsing span all use
// the same water and destruction as a free round on this coast.
function step(kind,at,label,goal,hint,r){return {kind,at,label,goal,hint,r};}
function hit(at,label,goal,hint,r=3.3){return step('hit',at,label,goal,hint,r);}
function wire(at,label,goal,hint,r=3){return step('wire',at,label,goal,hint,r);}
function go(at,label,goal,hint,r=3.4){return step('go',at,label,goal,hint,r);}
function scan(at,label,goal,hint,hold=1.4,range=0){
 return {...step('scan',at,label,goal,hint,3),hold,range};
}
function blast(at,label,goal,hint){return step('blast',at,label,goal,hint,4);}
function lift(at,label,goal,hint){return step('lift',at,label,goal,hint,4.8);}
function toss(at,label,goal,hint){return step('throw',at,label,goal,hint,6);}
function dam(at,goal,hint){return {...step('switch',at,'Spillway',goal,hint,4),action:'dam'};}
function flood(at,label,goal,hint,fallback){
 return {...step('special',at,label,goal,hint,2.6),test:'flooded',fallback};
}
function tape(at,label){return {at,label};}
const crest=[2.6,22.3,-98.3],gate=[0,25,-99.95];
const limone=[24.5,1.675,-78.5],posta=[25.5,1.675,-69.5],vino=[24.5,1.675,-56.5];
const eastArch=[49,4.9,104],westArch=[23,4.9,104],centreArch=[36,4.9,104];
const lamp=[34.4,12.9,134.85],dial=[47.62,16.52,-39];
const westCable=[-28.8,14.5,-38],eastCable=[-25.2,13,-26],lastCar=[-24.83,9.86,-.23];
const heights=[-27,12.4,17],sill=[-20.4,.2,11];
const yachts=[36,.61,99.45],pier=[42.5,.2,111.5];
const afterSpill=go([19.5,1.8,-75],'Quay steps','Reach the boarding steps','Swim along the bank to the gap in the rail.',4);
const watchEast=go([35,44.25,-98.5],'East watch','Get the east watch tape','Follow the bend to the watch room above the road.',2.8);
const watchWest=go([-35,44.25,-98.5],'West watch','Get the west watch tape','Follow the bend to the watch room above the road.',2.8);
const station=go(heights,'Station roof','Take the high line back','Grapple or fly onto the broad roof above the tracks.',3);
const board=go(yachts,'Solstice','Board the middle yacht','Walk the short gangway to the open back deck.',2.7);
const outToSea=go(pier,'Outer pier','Reach the end of the pier','Follow the wood dock between Solstice and Lido.',3.3);
const highLine=scan([-27,13.85,-9.25],'High line','Check the cable mast','Keep the mast in your sights. Leave the cables whole.',1.4);
const cityLamp=scan(lamp,'East Light','Read the lighthouse signal','Hold the lantern in view above the white tower.',1.6);
const clockFace=scan(dial,'Clock face','Read the time on the tower','Hold your aim on the big dial facing the road.',1.6);
const northRoof=[46,43.92,-5],southRoof=[54,43.8,12];
const footbridge=[51.5,36.9,5];
const northTop=go(northRoof,'North roof','Get to the north roof','Fly or grapple to the flat terrace inside the tall fins.',2.7);
const southTop=go(southRoof,'South roof','Cross to the south roof','Clear the gap above the glass footbridge.',2.8);
const skywalk=go(footbridge,'Glass link','Get on top of the skywalk','Land on the narrow glass bridge between the towers.',2.4);
const calypso=[-33.85,5,113],laguna=[-48,5,124],sol=[-37,5,137];
const lookout=go([-33.45,.85,114],'Calypso','Board the nearest sailboat','Swim or fly to the low deck by the first mast.',3.9);
const mastView=go([-27,14.7,-74],'Upper station','Reach the upper station roof','Fly to the high station above the ticket office.',4.3);

export const levels=[
 {
  id:17,map:4,title:'Crown of Concrete',place:'Crown Dam',seconds:44,par:33,clean:2,
  start:[-27,14.7,-74],light:119,weather:1,intel:tape([-23.55,12.75,-77.6],'Night watch'),
  steps:[
   wire([-16.32,49.1,-98.2],'Crane beam','Wire the red crane beam','Aim at the top of the red crane on the dam.',2.9),
   wire([-25.5,51.5,-100],'Crane arm','Wire the end of the arm','Follow the high arm to the left, above the hook.',2.9),
   go([-28,44.6,-99.4],'West bend','Get onto the dam','Fly up to the bend in the road, left of the crane.',3.1),
   blast([-18,49,-99.5],'Crest hoist','Cut the rigged hoist loose','Turn back and fire the charges over the spillway.'),
   watchWest
  ],
  alt:[
   scan([35,50,-94.6],'East watch','Find the other watch room','Aim at the copper roof on the far side of the dam.',1.3),
   go([27,44.55,-99],'East bend','Reach the east bend','Fly over the river and land on the curved road.',2.8),
   hit([21.5,46.5,-98.76],'First lamp','Knock out the first light','Hit the floodlight on the river side of the road.',3.35),
   hit([31.4,46.5,-96.84],'Last lamp','Cut the watch room light','Hit the last lamp before the booth.',2.7),
   watchEast
  ]
 },
 {
  id:18,map:4,title:'Market Value',place:'Mercato',seconds:42,par:34,clean:3,
  start:[-33,.06,-61],light:112,weather:2,intel:tape([-35.8,.1,-67],'Pear season'),
  steps:[
   lift([-38.79,.68,-57],'Parked coupe','Lift the parked coupe','Aim at the car across the lane. Keep it in the Sling.'),
   toss([-44.37,4.5,-51],'Blue villa','Throw it at the villa','Aim above the garden wall at the first floor.'),
   hit([-25.6,2.4,-57.4],'Pear stall','Break open the pear stall','Turn back to the market. Hit the striped fruit stand.'),
   go([-27,.23,-55.25],'Market slip','Recover the delivery slip','Cross to the gap between the stall and the cable mast.',2.9),
   scan([-25.2,15.5,-53],'Cable car','Trace the delivery route','Look up at the cabin hanging above the street.',1.3)
  ],
  alt:[
   wire([-30.5,2.3,-62.3],'Apple stall','Wire the apple stall','Stick a charge to the short wall under the canvas.'),
   wire([-25.6,2.4,-57.4],'Pear stall','Wire the other stall','Look across the aisle toward the pears.'),
   go([-35,.08,-52],'Roadside','Get back to the road','Leave both stalls behind you.'),
   blast([-28,2.4,-60],'Mercato','Blow both stalls open','Fire the pair together. Watch for the second blast.'),
   hit([-44.37,4.5,-51],'Blue villa','Open the villa window','Hit the first floor above the garden.'),
   go([-41.7,.21,-52],'Delivery slip','Recover the delivery slip','Check the garden side of the road.',3.7)
  ]
 },
 {
  id:19,map:4,title:'Cut Your Own River',place:'Limone Quay',seconds:48,par:38,clean:2,
  start:[21,.19,-86],light:101,weather:2,intel:tape([30,.2,-89.8],'High tide mark'),
  steps:[
   wire(limone,'River corner','Wire the low corner at Limone','Keep the pack low, level with the shop windows.',2.6),
   wire([30.5,1.675,-78.5],'Street corner','Wire the far end of the wall','Aim below the shutters at the street end of the wall.',2.6),
   dam(crest,'Open Crown Dam','Turn to the dam. Trigger the gate between the tall ribs.'),
   blast([27,1.68,-78.5],'Limone wall','Open a path for the wave','Turn back to the shop and fire both packs.'),
   flood(limone,'Limone','Let water through the corner','If the corner stays dry, hit the base with a rocket.',afterSpill),
   go([19.2,1.8,-62.6],'Rescue rail','Swim down to the rescue rail','Follow the current past the shops. Stay by the river.',4.2)
  ],
  alt:[
   hit(limone,'Low corner','Open Limone at the waterline','Break the low corner facing the dam.',2.7),
   go([30,.21,-86],'Spillway view','Move across the open quay','Get clear of the cut and turn toward the dam.',2.7),
   dam(crest,'Release the river','Aim at the central ribs and trigger the gate.'),
   flood(limone,'Limone','Feed the cut with river water','Follow the surge. Hit the low wall again if needed.',afterSpill),
   go([32.4,1.8,-72.5],'Back road','Catch the flow on the back road','Take the street along the inland side of the shops.',4)
  ]
 },
 {
  id:20,map:4,title:'Above the Line',place:'Heights Gondola',seconds:45,par:34,clean:2,
  start:[-35.5,.05,-29],light:96,weather:1,intel:tape([-30.6,.2,-30.2],'Return ticket'),
  steps:[
   scan(westCable,'Upper car','Find the high line','Hold the higher cabin in view. Keep that line intact.',1.5),
   hit(eastCable,'Empty cabin','Drop the low cabin','Hit the floor of the empty car on the river side.',3.2),
   go([-21,.2,-14.5],'Riverside','Get under the next mast','Cross the stalls and follow the waterfront path.',2.1),
   highLine,
   hit(lastCar,'Last low car','Free the last hanging car','Aim at the top window on the cabin before the station.',3.4),
   station
  ],
  alt:[
   wire(eastCable,'River car','Wire the lower cable car','Aim at the boxy cabin, well below its cable.'),
   wire(lastCar,'Downhill car','Wire the car by the station','Aim at the upper window of the last car before the station.'),
   highLine,
   go(sill,'Platform','Reach the station steps','Run to the river side of the station.',3.5),
   blast([-24.83,9.86,-.23],'Low cars','Release both empty cars','Look back up the track and fire the charges.'),
   station
  ]
 },
 {
  id:21,map:4,title:'Beat the Break',place:'Red Span',seconds:46,par:32,clean:3,
  start:[0,.2,33.4],light:90,weather:3,intel:tape([6.8,.22,39.45],'Ferry timetable'),
  steps:[
   wire([12,1.2,31.65],'East upright','Wire the first red upright','Aim just above the road at the foot of the red tower.',2.9),
   wire([12,1.2,40.35],'Other upright','Wire its partner','Cross your aim over the roadway to the other red foot.',2.9),
   dam(gate,'Send the surge downriver','Face upstream. Hit the release between the gate towers.'),
   go([24,.15,35.4],'East approach','Race off the bridge','Sprint past your charges. The water takes the west span.',3.2),
   blast([12,2,36],'Red Span','Drop the east end','Look back at the red towers and fire both charges.'),
   scan([27.5,5.2,46.5],'Shop windows','Read the old high water mark','Track the upper windows on the corner shop.',1.7),
   hit([27.5,1.675,46.5],'Gelato wall','Cut a spillway at the shop','Turn downriver. Hit the shop wall at street level.',2.9),
   go([34,.8,50],'Inland road','Follow the water inland','Pass the shop on the road side and watch for the wave.',3.8),
   flood([27.5,1.675,46.5],'Gelato','Flood the cut beside the bridge','Watch for the wave. Shoot only if the low wall still stands.',
    go([20,1.8,51],'Quay','Reach the river side of the shop','Circle the shop to the open water.',4))
  ],
  alt:[
   wire([-12,1.2,31.65],'West upright','Wire the upstream foot','Fix the pack just above the roadway.',2.9),
   wire([-12,1.2,40.35],'Second upright','Wire the downstream foot','Follow the arch across to its matching leg.',2.9),
   dam(gate,'Breach the central spillway','Look upstream between the two bridge towers.'),
   go([-25.95,.18,35.5],'West approach','Race for the west bank','Get both red towers behind you.',2.5),
   blast([-12,2,36],'West span','Take down the west arch','Turn and fire before the river does it for you.'),
   scan([-54.5,11,55.5],'Miramar','Find the high water mark','Look up at the hotel above the garden.',1.9),
   hit([-54.5,1.675,55.5],'Hotel wall','Open the low wall at Miramar','Aim through the garden, below the first balcony.',3),
   go([-37,.8,48],'Hotel road','Cross to the hotel road','Take the crossing above the garden.',3.8),
   flood([-54.5,1.675,55.5],'Miramar','Run the wave through Miramar','Watch for the wave. Fire again if the low wall still stands.',
    go([-31,1.8,55],'Pool walk','Get to the sun loungers','Return to the open walk near the hotel.',4))
  ]
 },
 {
  id:22,map:4,title:'The Missing Hour',place:'Santa Lucia',seconds:36,par:29,clean:2,
  start:[35,.05,-39.5],light:88,weather:2,intel:tape([40.6,.22,-45.3],'The lost hour'),
  steps:[
   clockFace,
   hit([48.77,23.09,-38.96],'Bell housing','Silence the false chime','Aim above the clock at the open belfry.',3.8),
   go([35,.1,-48.6],'Church square','Reach the front of the church','Follow the street to the round window.',3.1),
   hit([44.6,5.95,-47],'Rose window','Break the glass over the door','Aim into the large round window.',3.3),
   go([42.4,.56,-47],'Church steps','Collect the time sheet','Get to the steps below the opening.',3)
  ],
  alt:[
   clockFace,
   wire([48.2,2.25,-40.8],'Left pillar','Wire the left clock pillar','Plant it at street level under the clock.',2.5),
   wire([48.2,2.25,-37.2],'Right pillar','Wire the other pillar','Keep the pack on the other side of the arch.',2.5),
   go([34,.1,-47],'Church square','Get clear of the clock tower','Take the road back toward the church.',3.1),
   blast(dial,'Clock tower','Stop the false chime','Look up at the dial and cut the two supports.'),
   go([42.4,.56,-47],'Church steps','Get the original time sheet','Head for the round window by the front steps.',3)
  ]
 },
 {
  id:23,map:4,title:'The Empty Berth',place:'Yacht Club',seconds:45,par:34,clean:2,
  start:[36,.2,92],light:80,weather:1,intel:tape([29.4,.22,98.5],'Dockside music'),
  steps:[
   scan([36,3,101],'Solstice','Read the middle yacht’s name','Hold your aim on the sign above the back deck.',1.2),
   board,
   scan([36,1.6,109.9],'Helm','Copy the radio log','Look straight through the cabin at the helm.',1.8,15),
   wire(westArch,'Alba radar','Wire the radar on Alba','Aim at the arch on the yacht to your right.'),
   wire(eastArch,'Lido radar','Wire the radar on Lido','Turn across the deck to the other outer yacht.'),
   blast([36,5,104],'Outer yachts','Cut the two decoy signals','Fire the charges on both sides of Solstice.'),
   outToSea
  ],
  alt:[
   hit(westArch,'Alba radar','Break the Alba radar','Aim above the cabin roof on the outside yacht.'),
   hit(eastArch,'Lido radar','Break the Lido radar','Pick off the other outside radar.'),
   board,
   scan([36,1.6,109.9],'Helm','Copy the log from the helm','Aim past the seats at the front of the cabin.',2,14),
   go([29.5,.2,108],'West pier','Carry the log to the west pier','Get to the far side of the wood dock by Alba.',3.4)
  ]
 },
 {
  id:24,map:4,title:'False Light',place:'East Breakwater',seconds:55,par:41,clean:2,
  start:pier,light:75,weather:2,intel:tape([41.65,.2,101.5],'Keeper’s note'),
  steps:[
   cityLamp,
   wire([34,2.2,134],'Light door','Wire the lighthouse door','Fix one pack just above the water, below the lantern.',2.6),
   go([46,.21,135.3],'Breakwater','Cross to the breakwater','Grapple to the stone walk or swim past the tender.',3.5),
   wire([36.0,4.12,136],'Side window','Wire the side of the tower','Aim for the lower arched window facing the stone walk.',2.8),
   blast([34,7,136],'East Light','Cut the false all-clear','Look up the tower and fire both charges.'),
   go([40.25,.21,133.95],'Tender','Get the keeper’s last call','Find the little boat moored along the inside wall.',3.1),
   scan(centreArch,'Solstice','Trace the call to the Odyssey','Face the yachts. Hold the middle radar in view.',1.9)
  ],
  alt:[
   hit(lamp,'Lantern','Shoot out the false light','Aim straight into the glass at the top of the tower.',3.4),
   go([46,.21,135.3],'Breakwater','Reach the stone walk','Cross the water by grapple, flight or a swim.',3.5),
   hit([36.0,4.12,136],'Side window','Open the keeper’s window','Fire at the lower arched window facing the walk.',3.3),
   go([40.25,.21,133.95],'Tender','Recover the last transmission','Check the mooring on the inside of the wall.',3.1),
   scan(centreArch,'Solstice','Trace the call to the Odyssey','Follow the signal back across the water to Solstice.',2)
  ]
 },
 {
  id:51,map:4,title:'Across the Gap',place:'Twin Spires',seconds:59,par:46,clean:3,
  start:[32.75,.07,12],light:68,weather:1,intel:tape([34.9,.1,18.8],'Two elevators'),
  steps:[
   lift([38.79,.6,9.96],'Coupe','Lift the road crew’s car','Aim at the parked car on the tower side of the road.'),
   toss([49.4,16,16.5],'South windows','Open the south tower office','Throw high enough to clear the trees.'),
   scan([50.23,31.9,5.46],'Skywalk','Find the glass crossing','Follow the gap between the towers up to the bridge.',1.3),
   northTop,
   wire([58.75,47,17.6],'Outer fin','Wire the outer roof fin','Aim at the tall copper edge across the gap.',2.9),
   wire([51.03,46.32,17.6],'Inner fin','Wire the short fin','Go across to the copper edge on the other side.',2.8),
   blast([55,45,17],'South crown','Clear a path for the signal','Fire both charges across the rooftops.'),
   skywalk
  ],
  alt:[
   hit([46.8,4.1,3.05],'Cafe terrace','Break open the terrace arches','Aim under the roof of the low outdoor cafe.'),
   skywalk,
   scan([51.5,38.08,9.84],'Upper window','Check the roof feed','Face the upper windows beyond the glass bridge.',1.5,15),
   southTop,
   hit([44.3,51,-12],'North peak','Take out the high fin','Aim for the highest tip across the rooftops.',3.5),
   hit([44.3,45,-5],'Lower fin','Clear the lower edge','Cut the low end of the same copper blade.',3),
   northTop
  ]
 },
 {
  id:52,map:4,title:'Bow to Bow',place:'Outer Marina',seconds:53,par:41,clean:2,
  start:[48.875,1.02,112.25],light:63,weather:2,intel:tape([42.5,.2,105.5],'Channel nine'),
  steps:[
   scan([36,4.9,105],'Solstice','Tune in to the next boat','Follow the radio arch above the middle yacht.',1.4),
   hit([36,4.9,105],'Middle radar','Break the jammed radar','Shoot the wide bar on top of Solstice.'),
   go([36,.72,114.4],'Middle bow','Cross to the bow of Solstice','Jump the gap with the grapple or swim around the rail.',3.5),
   scan([23,4.9,105],'Alba','Pick up the crew’s reply','Face the last yacht in the row and hold the arch in view.',1.9),
   go([23,.78,114.3],'Alba bow','Carry the reply to Alba','Reach the front deck of the last yacht.',3.4),
   wire(lamp,'East Light','Wire the harbor light','Aim across the inlet at the glass lantern.',3.3),
   blast(lamp,'East Light','Flash the all-stop signal','Send one bright flash across the breakwater.')
  ],
  alt:[
   wire(lamp,'East Light','Wire the lantern','Aim above the railing at the white tower across the water.'),
   go([36,.72,114.4],'Solstice','Get to the middle bow','Cross to the front of Solstice.',3.5),
   blast(lamp,'East Light','Send the stop signal','Look back to the tower and fire the charge.'),
   hit([49,4.9,105],'Lido radar','Break the echo on Lido','Fire at the arch above the yacht you just left.',3.2),
   go([23,.78,114.3],'Alba bow','Cross to the last boat','Swim or grapple over to Alba.',3.4),
   scan([36,4.9,105],'Solstice','Put the crews on air','Hold your aim just above the middle yacht’s roof.',2.1)
  ]
 },
 {
  id:73,map:4,title:'The Five Gates',place:'Crown spillway',seconds:41,par:31,clean:5,
  start:[-21,.21,-84],light:132,weather:0,intel:tape([-27,.2,-88.5],'First day'),
  steps:[
   wire([-35,50,-94.6],'West watch','Wire the west watch roof','Plant the first charge on the overhanging copper hood.'),
   wire([-13,46.7,-96.7],'West hoist','Wire the left gate hoist','Look for the big red housing above the gate.'),
   wire([13,46.7,-96.7],'East hoist','Wire the matching hoist','Skip the small cranes. Take the other large one.'),
   wire([35,50,-94.6],'East watch','Wire the last watch roof','Aim at the hood on the far side of the dam.'),
   blast([0,44,-99.8],'Four charges','Fire the four charges','Face the middle of the dam and watch the row go.'),
   hit([-2.6,22.3,-98.3],'Gate rib','Split the middle spillway','Put one rocket into the broad central wall.',3.4),
   mastView
  ]
 },
 {
  id:74,map:4,title:'Dead Letters',place:'Porto Posta',seconds:47,par:37,clean:3,
  start:[20.9,.2,-70.6],light:100,weather:3,intel:tape([19.5,.2,-75],'Undelivered'),
  steps:[
   wire(posta,'Post office','Wire the post office corner','Keep the first charge level with the low window.',2.6),
   wire(vino,'Wine shop','Wire the wine shop wall','Look down the row. Aim below the canopy.',2.6),
   dam(crest,'Release the head of water','Turn toward the tall gate and trigger the release.'),
   blast([24.5,1.7,-66],'Quay shops','Blow both outlets','Turn back toward the shops. Fire the linked pair.'),
   flood(posta,'Post office','Flood the post office cut','If it stays dry, shoot under the POSTA canopy.',afterSpill),
   go([19.2,1.8,-62.6],'Rescue rail','Follow the surge to Vino','Stay close to the water side of the promenade.',3.6),
   flood(vino,'Wine shop','Route water through Vino','Fire at the base of the shop if the cut stays dry.',
    go([32,1.8,-56.5],'Wine road','Reach the back of the wine shop','Go through the alley or use your flight pack.',4)),
   go([20.1,1.8,-39.1],'Mail run','Deliver the letters to the cafe','Follow the water past Bella to the next striped awning.',3.8)
  ]
 },
 {
  id:75,map:4,title:'Glass Elevator',place:'Galleria del Porto',seconds:45,par:35,clean:5,
  start:[35,.06,6],light:145,weather:0,intel:tape([40.8,.21,1.5],'Roof garden'),
  steps:[
   wire([50.43,31.9,1.33],'North joint','Wire the north skywalk joint','Look up between the spires. Aim at the near joint.',2.8),
   wire([50.43,31.9,8.8],'South joint','Wire the other end','Plant the second charge at the other tower.',2.8),
   northTop,
   hit([58.75,47,17.6],'Sail crown','Chip the opposite crown','Take the high outside edge of the south roof.',3.2),
   go([32.75,.12,12],'Palm court','Dive back to street level','Drop to the open lane by the gardens.',3.7),
   blast([50.4,32,5],'Skywalk','Drop the glass link','Turn up to see both bridge ends and fire.'),
   {...step('damage',[49,4.8,17],'South arcade','Tear a gap in the arcade','Break the stone arches, then hit the floors above them.',5),amount:18000}
  ]
 },
 {
  id:76,map:4,title:'Ghost Regatta',place:'West Roads',seconds:44,par:34,clean:3,
  start:[-27,.2,85],light:71,weather:1,intel:tape([-38.6,.1,84.4],'Starting gun'),
  steps:[
   wire(laguna,'Laguna','Wire the broad sail on Laguna','Aim halfway up the sail on the far side of the fleet.'),
   wire(sol,'Sol','Wire the sail on Sol','Pick the sail furthest from the quay.'),
   lookout,
   blast([-44,5,130],'Race line','Fire the starting pair','Face the two outer boats and send up the signal.'),
   go([-45.8,.5,123.2],'Laguna','Cross the finish line','Grapple or fly to the long boat by the breakwater.',4.2)
  ],
  alt:[
   hit(calypso,'Calypso','Split the near sail','Aim halfway up the first sail. It is almost edge on.',3.2),
   hit(laguna,'Laguna','Tear the sail on Laguna','Aim into the broad center of its canvas.',3.2),
   hit(sol,'Sol','Take the last sail','Hold steady for the longest shot.',3.3),
   lookout,
   go([-45.8,.5,123.2],'Laguna','Bring in the prize','Leave the little boat and cross to Laguna.',4.2)
  ]
 },
 {
  id:90,map:4,title:'Last Car Home',place:'Heights Express',seconds:54,par:42,clean:5,
  start:[-27,14.7,-74],light:65,weather:3,intel:tape([-23.8,12.75,-70.9],'Last conductor'),
  steps:[
   wire([-25.2,15.5,-53],'Upper cabin','Wire the first empty cabin','Aim across the rooftops at the cabin on the river cable.'),
   wire(westCable,'Lower cabin','Wire the next car downhill','Take the cabin beyond the tall mast on the other line.'),
   dam([-2.6,22.3,-98.3],'Release Crown Dam','Turn around. Trigger the central spillway.'),
   blast([-27,14,-47],'High cars','Drop both empty cars','Face the tracks and fire. Stay above the flood.'),
   go([-35,1.8,-32.5],'Market road','Chase the surge downhill','Fly along the road on the inland side of the market.',4.2),
   hit(eastCable,'River car','Cut the river car loose','Hit the cabin over the next group of stalls.',3.3),
   hit([-28.8,12.5,-15],'Inland car','Drop the inland cabin','Look across to the other line and take the next car.',3.4),
   station,
   highLine
  ]
 }
];
