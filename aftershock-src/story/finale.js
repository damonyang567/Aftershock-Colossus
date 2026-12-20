// THREE KNOCKS. Feet in Meridian, even for the starts on a train or a roof.
const hit=(at,label,goal,hint,r=3.2)=>({kind:'hit',at,label,goal,hint,r});
const wire=(at,label,goal,hint,r=2.8)=>({kind:'wire',at,label,goal,hint,r});
const blast=(at,label,goal,hint)=>({kind:'blast',at,label,goal,hint});
const go=(at,label,goal,hint,r=3)=>({kind:'go',at,label,goal,hint,r});
const scan=(at,label,goal,hint,hold=1.3,range=0)=>({kind:'scan',at,label,goal,hint,hold,range});
const lift=(at,label,goal,hint,r=4)=>({kind:'lift',at,label,goal,hint,r});
const toss=(at,label,goal,hint,r=5.6)=>({kind:'throw',at,label,goal,hint,r});
const tape=(at,label)=>({at,label});
const ferryClock=[51.6,10.25,15.45],parcels=[52.125,2.2,20.32];
const board=scan([60.91,1.78,12.66],'Sailings','Read the return order','Look past the benches to the times beside the far doors.',1.5,8);
const lounge=go([-55.69,5.62,-62.4],'Watch room','Reach the wooden radio','Fly in above the engine. The radio is across the rug.',2);
const radio=scan([-56.52,6.44,-60.54],'Wooden radio','Put the night watch on air','Hold your aim on the wood cabinet by the bunks.',1.6,5);
const watch=go([-56.7,.22,-70.28],'Watch desk','Take the dispatch log','Drop to the garage. Follow the line of coats to the desk.',2.2);
const truck=[28.5,1.35,-73.85],argo=[51.22,3.9,-85.3];
const bayL=[35.3,1.45,-84.39],bayR=[45.3,1.45,-84.39];
const yard=go([40.1,.17,-88.44],'Yard pass','Get behind the BAY container','Run around either end or go straight through the breach.',2.7);
const rack=[15.1,35.8,-94.47],glass=[17.67,36.4,-91.03],partition=[13.79,35.9,-93.84];
const westDesk=go([8.06,34.545,-92.32],'Studio B','Cross to the second desk','Stay on this floor. Step through the gap to the next mic.',2.1);
const original={...scan([8.88,35.47,-94.09],'Mixing desk','Play the missing words','Hold the sliders in sight. This copy still has both tracks.',1.9,5),beat:'splice'};
const luna=[44.1,17.48,-16.96],rivet=[-60.8,18.46,-32.58],eastTank=[45.34,19.13,-22.88];
const hotel=go([3.4,20.94,-20.2],'Hotel roof','Get above the train line','Fly to the back edge of the hotel roof, past the water tank.',3.1);
const loft=go([-56.74,15.895,-34.96],'West Lofts','Land by the RIVET billboard','Cross over the tracks. Land between the tank and the sign.',2.9);
const legW=[39.02,3,-12.25],legE=[49.17,3,-12.25],span=[43.61,10.7,-10.74];
const dial=[51.97,27.67,-68.4],bell=[54.4,35.75,-68.4];
// The blast is an instruction. The survey confirms the loads actually let go.
const bridgeDown={kind:'special',test:'supportsCut',posts:[legW,legE],at:span,
 label:'Two bridge legs',goal:'Free both ends of Harbor Walk',
 hint:'Shoot any upright still holding up the glass walkway.',
 fallback:{kind:'damage',at:[49.2,4.18,-9.12],amount:950,label:'Arcade stairs',
  goal:'Break up the stair landing',hint:'Clear the stair landing or the last pieces of the walkway.'}};
const bellDown={kind:'special',test:'supportsCut',at:bell,
 posts:[[52.95,35,-71.45],[52.95,35,-65.35],[59.05,35,-71.45],[59.05,35,-65.35]],
 label:'Bell gallery',goal:'Bring down the bell gallery',
 hint:'Look high above the dial. Hit any post still holding the bell.',
 fallback:{kind:'damage',at:[51.9,18,-68.4],amount:1400,label:'Tower stonework',
  goal:'Finish the clock tower',hint:'Break up the stonework below the dial or the fallen masonry.'}};
const race=go([41.5,.025,-34.6],'Rail crossing','Get under the tracks','Fly over the fallen glass and pass under the tracks.',3.9);
const sight=scan(dial,'Clock tower','Trace the line to the clock','Look north past the rail line. Hold the big dial in view.',1.45);
const leave=go([22.75,.04,-65.5],'Clear zone','Clear the fall line','Head down the wide road past the truck. Turn to face the bell.',3.1);
const ring=blast(bell,'Bell tower','Drop the bell tower','Keep the bell in view as you fire the two charges.');
const lastRun=go([12.92,.165,-84.73],'North Pier','Race to the relay entrance','Go through the break in the barriers toward the FM sign.',3.4);
// Cut above the lobby. Removing its load-bearing post drops the studio later.
const feed=[21,11.12,-91.025],mid=[25,24.1,-91.025],fm=[16.9,57.88,-90.948];
const powerAt=[21,52,-91.525];
const eastOnly={kind:'special',test:'eastDark',at:feed,powerAt,label:'East power',goal:'Cut east power. Keep west lit',
 hint:'If the right wing stays lit, hit the post above the lobby.',
 fallback:hit([20.82,43.57,-90.888],'Last feed','Cut the high feed by hand','Aim at the upright three floors below the FM sign.',2.6)};
const roof=go([14,61.17,-93.12],'Relay roof','Fly up to the transmitter','Rise outside the tower and land just above the FM letters.',1.25);
const warning={...scan([17.6,68.4,-99.56],'Antenna','Send the warning to the ferries','Keep the mast in sight. The west studio carries your voice.',2.6,15),beat:'warning',powerAt};
const home={...go([10.2,51.245,-92.49],'June’s chair','Go back to June’s chair','Fly down two floors on the city side. Enter by the windows.',1.4),beat:'chair'};
const listen={...scan([9.32,52.58,-93.975],'June’s mic','Listen to June’s last tape','Hold the microphone in sight. This one is for you.',2.5,4.6),beat:'kitchen'};

// Losing the west riser sends us back to the crew that answered in 58.
// The last two points remain usable if the tower falls after the warning.
const backup=[
 go([-42,.02,-66.5],'Ladder 17','Fly to the crew’s backup radio','Fly west to the firehouse. Meet the crew line at the red truck.',3.1),
 hit([-51.1,7.51,-60.98],'Watch window','Open the watch room','Hit the window above the ladder truck. Leave the radio intact.',2.8),
 go([-55.69,5.62,-62.4],'Crew channel','Reach the walnut radio','Fly through the broken window. Cross the rug to the wooden set.',1.45),
 {...scan([-56.52,6.44,-60.54],'Walnut radio','Warn the boats on Mae’s channel','Hold the dial in sight. The crew can reach every boat.',2.6,4.8),beat:'warning'},
 {...go([-55.25,5.62,-70.38],'Your chair','Take your place at the table','Find the kitchen by the stairs on floor two of Ladder 17.',1.15),beat:'chair'},
 {...scan([-56.325,6.83,-71.838],'Stove','Listen to June’s last tape','Look at the covered pot on the stove beside your chair.',2.5,4),beat:'kitchen'}
];

export const levels=[
 {
  id:57,map:2,title:'Last Sailing',place:'East Ferry',seconds:36,par:27,clean:2,
  start:[44,1.62,15.45],light:198,weather:2,intel:tape([58.2,.18,10.45],'Left luggage'),
  steps:[
   hit(ferryClock,'Ferry clock','Stop the departure clock','Aim at the hands above the entrance.',2.8),
   hit([52.125,2.1,10.53],'Tickets','Break the ticket window','Shoot through the glass left of the front doors.',2.6),
   go([55.6,.17,14.6],'Ticket office','Collect the sailing orders','Drop off the train and enter through the middle doors.',2.5),
   board
  ],
  alt:[
   lift([51.35,.82,19.55],'Parcel trolley','Grab the loaded parcel trolley','Look right of the doors for a little cart with a red case.'),
   toss(parcels,'Parcels','Throw it through the glass','Aim just above the cart at the parcels window.'),
   go([58.3,.17,17.4],'Crew bench','Pick up the crew handset','Go through the opening. Pass the counter to the benches.',2.3),
   scan([57.5,.8,19.5],'Handset','Give the crews the mic','Hold the parcels stacked on the bench in sight.',1.4,5),
   board
  ]
 },
 {
  id:58,map:2,title:'Roll Call',place:'Ladder 17',seconds:48,par:37,clean:1,
  start:[-42,.02,-66.5],light:208,weather:1,intel:tape([-52.8,9.82,-64.4],'Chief’s phone'),
  steps:[
   hit([-51.1,7.51,-60.98],'Lounge window','Open the firehouse lounge','Break the window just above the red ladder truck.',2.6),
   lounge,radio,watch,
   scan([-59.74,1.85,-70.6],'Alarm board','Match the calls to the log','Look past the watch desk at the tall alarm box.',1.4,7)
  ],
  alt:[
   go([-55,.22,-68.88],'Empty bay','Go through the empty engine bay','Take the opening to the right of the parked truck.',2.5),
   scan([-58.15,1.07,-70.92],'Run book','Copy the dispatch log','Read the book on the watch desk beside the stairs.',1.25,6),
   go([-43.3,.025,-66.8],'Apron','Clear the engine bay','Back out past the red doors. Look up one floor.',2.7),
   hit([-51.1,7.51,-60.98],'Lounge window','Blast a way into the lounge','Fire over the iron railing above the ladder truck.',3),
   lounge,radio
  ]
 },
 {
  id:59,map:2,title:'Heavy Freight',place:'North Pier Yard',seconds:48,par:34,clean:3,
  start:[36.42,.025,-70.1],light:219,weather:3,intel:tape([32.7,.17,-82],'Dock receipt'),
  steps:[
   lift(truck,'Parcel truck','Lift the delivery truck','Grab the broad side of the truck beside the barriers.',4.5),
   toss(argo,'ARGO stack','Throw the truck at ARGO','Turn right. Aim high at the upper box to clear the barriers.',6),
   wire(bayL,'BAY left end','Wire the left end of BAY','Stick a charge low on the long container to your left.'),
   wire(bayR,'BAY right end','Wire the other end','Move along the same box to its right corner.'),
   blast([40.3,1.5,-84.4],'BAY','Open the freight lane','Face the container and trigger both packs.'),yard
  ],
  alt:[
   hit(argo,'ARGO stack','Split the top container','Hit the ARGO lettering above the small box.'),
   wire(truck,'Parcel truck','Rig the parked truck','Turn to the truck by the road and attach a pack.'),
   wire(bayL,'BAY corner','Wire the corner facing the truck','Aim low at the left corner of the long box.'),
   go([44.9,.025,-73.3],'Road marks','Move away from the truck','Head along the painted line toward the clock tower.',2.8),
   blast(bayL,'Freight lane','Blow the two roadblocks','Look back toward the truck and fire both charges.'),yard
  ]
 },
 {
  id:60,map:2,turnAt:6,altTurnAt:6,title:'The Splice',place:'Relay Tower • Floor 8',seconds:48,par:33,clean:2,
  start:[19.52,34.545,-92.53],light:214,weather:2,intel:tape([7.03,34.545,-98.22],'Red pencil'),
  steps:[
   scan([17.94,35.438,-94.299],'Studio A','Find the cut in June’s voice','Hold the faders in sight to hear where the air changes.',1.6,5),
   lift(rack,'Playback rack','Pull out the playback rack','Grab the tall cabinet to the left of the desk.',3),
   toss(partition,'Studio wall','Smash through to Studio B','Throw the rack into the thin wall between the two studios.',5.2),
   hit(glass,'Studio window','Blow out the front window','Turn toward the skyline. Break the glass above the sill.',2.6),
   westDesk,original
  ],
  alt:[
   wire(rack,'Playback rack','Wire the false recording','Attach one pack to the cabinet left of the desk.',2.5),
   wire(glass,'Studio window','Wire the front glass','Turn around and put a second pack on the window.',2.5),
   go([20.16,34.545,-95.52],'Far corner','Move past the end of the desk','Take cover at the far end of the room.',1.7),
   blast(rack,'Studio A','Blow the false feed','Look back past the mixing desk and set off the charges.'),
   westDesk,original
  ]
 },
 {
  id:61,map:2,title:'Across the Roofs',place:'East Arcade',seconds:58,par:43,clean:3,
  start:[46.25,15.075,-19.4],light:201,weather:1,intel:tape([50.7,15.075,-17.08],'Matinee'),
  steps:[
   wire(luna,'LUNA sign','Wire the cinema billboard','Place the charge on the back of the LUNA panel.'),
   wire(eastTank,'East tank','Rig the cedar tank','Turn toward the other end of the roof. Aim above the legs.'),
   hotel,
   blast(luna,'East Arcade','Fire the east roof charges','Turn back toward the arcade and fire the pair.'),
   hit([-52.18,19.89,-34.53],'West tank','Break the other water tank','Look across the tracks. Shoot the tank above West Lofts.'),
   loft,
   scan([-60.5,18.42,-32.83],'RIVET sign','Pick up the west signal','Look up at the back of the billboard beside you.',1.6,10)
  ],
  alt:[
   wire(luna,'LUNA sign','Wire the cinema sign','Go for the LUNA sign at the edge of the roof.'),
   hit(eastTank,'East tank','Punch through the water tank','Turn away from the sign. Shoot the wood above the braces.',2.8),
   {...loft,goal:'Fly across to West Lofts',hint:'Cross the tracks and land beside the RIVET billboard.'},
   wire(rivet,'RIVET sign','Wire the second billboard','Stand beside the tank. Put a pack on the back of RIVET.'),
   {...hotel,goal:'Get between the two signs',hint:'Fly back to the hotel roof in the middle of the block.'},
   blast(rivet,'Roof signs','Blow both rooftop relays','Face RIVET from the hotel. Fire the two packs together.')
  ]
 },
 {
  id:62,map:2,turnAt:5,altTurnAt:4,title:'Cut the Span',place:'Harbor Walk',seconds:43,par:32,clean:3,
  start:[42.94,.025,-1.4],light:188,weather:2,intel:tape([51.6,.17,-9.5],'Transfer stub'),
  steps:[
   wire(legW,'West leg','Rig the left bridge leg','Plant the pack on the steel below the walkway.',2.5),
   wire(legE,'East leg','Rig the leg beside the cab','Attach the second pack above the yellow cab.',2.5),
   go([42,.025,4.18],'Crossing','Back up to the crossing','Step back from the bridge to see the whole span.',2),
   blast(span,'Harbor Walk','Cut the bridge loose','Face the glass walkway and set off both charges.'),
   bridgeDown,race,sight
  ],
  alt:[
   lift([47.21,1.13,-9.81],'Yellow cab','Lift the cab below the bridge','Grab the yellow car under the right half of the span.'),
   toss(span,'Windscreen','Put the cab through the glass','Aim halfway up the glass panels on the bridge.',6),
   go([42,.025,4.18],'Crossing','Back up to survey the span','Face the walkway from the crossing. See what the cab broke.',2),
   bridgeDown,race,sight
  ]
 },
 {
  id:63,map:2,turnAt:6,altTurnAt:7,title:'The Last Bell',place:'Clock Square',seconds:50,par:38,clean:3,
  start:[36,.025,-67],light:181,weather:1,intel:tape([44.87,.025,-63.42],'Timekeeper'),
  steps:[
   scan(dial,'Harbor clock','Check the bell timing','Hold the lit clock face in view.',1.5),
   wire([51.75,2,-64.15],'Near corner','Wire the right corner','Set a pack low on the pillar to the right of the arch.',2.5),
   wire([51.75,2,-72.65],'Far corner','Wire the other corner','Put the next charge on the pillar across the arch.',2.5),
   leave,ring,bellDown,lastRun
  ],
  alt:[
   hit(dial,'Harbor clock','Stop the harbor clock','Fire into the center of the dial. Leave the base intact.'),
   go([56,.17,-54],'South arch','Circle to the south entrance','Move around the tower past the corner on your right.',3.3),
   wire([60.25,2,-64.15],'South right','Rig the outer pier','Wire the post on the right side of the south arch.',2.5),
   wire([51.75,2,-64.15],'South left','Rig the inside pier','Set the other pack on the opposite side of this arch.',2.5),
   leave,ring,bellDown,lastRun
  ]
 },
 {
  id:64,map:2,title:'Three Knocks',place:'North Pier • Relay FM',seconds:72,par:55,clean:3,
  start:[12.92,.165,-84.73],light:161,weather:0,intel:tape([9,61.17,-96.65],'Room tone'),backup,
  steps:[
   wire(feed,'One • east post','One. Wire the east power feed','Set a pack on the right post two floors above the lobby.',2.5),
   wire(mid,'Two • window','Two. Wire the studio window','Look up the same side of the tower to the window ribbon.',3.4),
   wire(fm,'Three • FM','Three. Wire the FM sign','Aim just below the roof at the two letters on the right.',3.4),
   go([13,.025,-77],'Road stripe','Step back into the road','Back up over the barrier to see the whole east face.',2.5),
   blast(mid,'East wing','Send three knocks','Face the tower. Trigger all three charges together.'),
   eastOnly,roof,warning,home,listen
  ],
  alt:[
   hit(fm,'One • FM','One. Break the FM sign','Look up above the windows. Shoot the right end of the sign.',3.7),
   hit(mid,'Two • window','Two. Cut the playback studio','Come down the east face to the marked window.',3.4),
   {...eastOnly,label:'Three • power',goal:'Three. Cut only the east power',hint:'Shoot the right post above the lobby. Leave the left lit.'},
   roof,warning,home,listen
  ]
 },
 // B-sides. Four jobs from before the storm.
 {
  id:93,map:2,title:'One More Reel',place:'Orbit Cinema',seconds:44,par:31,clean:2,
  start:[24.7,.03,70.2],light:218,weather:0,intel:tape([34,.17,79.1],'Row H'),
  steps:[
   lift([17.68,.94,77.25],'Parked car','Lift the car by the cinema','Grab the sedan parked along the side of the theater.',4),
   toss([23.45,2.42,75.7],'LUNA poster','Hurl the car at the LUNA poster','Swing to the near end of the cinema and release at the moon poster.',4.8),
   hit([4,29.85,79.775],'Copper lantern','Switch off the house lights','Turn to Southgate Clock. Aim at the tip of the lantern.',3.4),
   hit([35.05,2.64,75.7],'MARS poster','Open the left side of the lobby','Hit the framed poster to the left of the ticket booth.',2.8),
   go([29.25,.17,82.1],'Center aisle','Get inside before the credits','Go past the box office to the gap between the seats.',2.7),
   scan([29.25,4.5,95.05],'Movie screen','Find the last frame','Look down the aisle. Hold the middle of the screen in view.',1.8,18)
  ]
 },
 {
  id:94,map:2,title:'The Bell Ringer',place:'Meridian Belfry',seconds:36,par:29,clean:3,
  start:[57.97,32.37,-66.36],light:134,weather:1,intel:tape([53.72,32.37,-70.32],'Night shift'),
  steps:[
   scan([56.15,36.09,-67.14],'Foundry seal','Take a reading off the bronze','Find the gold mark halfway up the bell.',1.2,5),
   wire([58.4,38.475,-68.58],'Hour hammer','Wire the hammer overhead','Aim up at the iron rod beside the bell.',2.5),
   go([53.25,32.37,-67.4],'Other hanger','Cross under the bell','Circle the stairwell to the other side of the gallery.',1.05),
   wire([53.4,38.475,-68.43],'Oak beam','Rig the opposite end','Look straight up. Set the pack on the beam at the ceiling.',2.5),
   go([22.75,.04,-65.5],'West road','Fly clear of the belfry','Fly out over the empty road. Land beyond the truck.',3.6),
   blast(bell,'Brass bell','Drop the bell from its hangers','Look back at the open gallery and fire the pair.'),
   hit(dial,'West dial','Take the hands off the clock','Hit the center of the dial below the bell gallery.',3.3)
  ]
 },
 {
  id:95,map:2,title:'Pipe Music',place:'Relay Tower • Roof',seconds:35,par:27,clean:4,
  start:[13,61.17,-107.9],light:174,weather:0,intel:tape([25,61.17,-112.47],'Copper and rain'),
  steps:[
   scan([15,61.52,-110.4],'Twin pipes','Listen for the first knock','Look down at the pair of metal pipes across the roof.',1.7,5),
   wire([3.67,61.52,-110.4],'Left end','Wire the left pipe joint','Follow the pipes left to the outermost bracket.',2.5),
   wire([22.8,61.52,-110.4],'Right end','Wire the other end','Follow the same pipes to the other side of the roof.',2.5),
   blast([15,61.52,-110.4],'Pipe run','Cut both ends loose','Trigger the charges and listen for the echo.'),
   hit([21.12,62.38,-101.38],'East cooler','Break the far cooling unit','Turn around. Shoot the far left box beneath the aerial.',2.6),
   hit([14.07,62.41,-101.38],'West cooler','Break the near cooling unit','Skip the middle box. Shoot the one on the right.',2.6),
   go([2.11,61.17,-94.31],'Stair landing','Get around the stairwell','Head around the stairwell to the city side of the roof.',2.5),
   scan([7.96,62.82,-99.8],'Stair vent','Catch the knock coming back','Hold the vent on the wall of the stairwell in view.',1.9,11)
  ]
 },
 {
  id:96,map:2,title:'Dress Rehearsal',place:'Derrick 09 • Catwalk',seconds:45,par:35,clean:4,
  start:[49.5,30.03,-97.97],light:145,weather:1,intel:tape([59.9,33.29,-103.15],'Counting down'),
  steps:[
   hit([29.45,58.11,-101.83],'Channel 7','Take the station name down','Aim past the crane at the letters on the tower.',3.4),
   wire([29.36,45.88,-95.83],'High band','Wire the upper window band','Place a charge on the window frame above the catwalk.'),
   wire([29.3,31.76,-98.94],'Middle band','Rig the window at eye level','Look straight across from the crane to the middle ribbon.'),
   wire([29.3,24.1,-96.6],'Low band','Wire the glass below you','Go down two floors on the same face of the tower.'),
   go([57.14,30.03,-98.1],'Crane rail','Back along the catwalk','Follow the rail away from the tower to the far end.',1.8),
   blast([29.3,31.76,-98.94],'Three floors','Strip the tower face','Turn back to the windows and trigger the charges.'),
   {kind:'switch',action:'city',at:[56,27.5,-72.3],label:'City circuit',goal:'Start the citywide countdown',
    hint:'Aim at the clock across the road and fire the circuit.'},
   {kind:'special',test:'cityDown',amount:3,at:[56,27.5,-72.3],label:'Three roofs',goal:'Bring down three roofs',
    hint:'Watch the skyline. Shoot any supports still holding on.',
    fallback:{kind:'damage',at:[43.2,32.75,-99.1],label:'Steel truss',goal:'Finish the demolition by hand',
     hint:'Blast the crane truss or a wall still standing.',amount:900}}
  ]
 }
];
