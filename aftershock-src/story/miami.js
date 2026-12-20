// DEAD AIR • Miami. The avenue runs under the open glass side of the pool.
// Its gallery, basin and four bearings are independently supported pieces.
const shot=(at,label,goal,hint,r=3.6)=>({kind:'hit',at,label,goal,hint,r});
const pack=(at,label,goal,hint,r=3)=>({kind:'wire',at,label,goal,hint,r});
const blow=(at,label,goal,hint)=>({kind:'blast',at,label,goal,hint});
const move=(at,label,goal,hint,r=3.2)=>({kind:'go',at,label,goal,hint,r});
const read=(at,label,goal,hint,hold=1.2,range=0)=>({kind:'scan',at,label,goal,hint,hold,range});
const take=(at,label,goal,hint,r=4.5)=>({kind:'lift',at,label,goal,hint,r});
const toss=(at,label,goal,hint,r=6)=>({kind:'throw',at,label,goal,hint,r});
const tape=(at,label)=>({at,label});

const pool=[44,42.54,-67.805];
function drain(){
 return {kind:'special',test:'poolEmpty',at:pool,label:'Sky Pool',goal:'Drain the glass pool',
  hint:'Shoot low in the glass. Cut a second hole if the flow stops.',
  fallback:shot([33,32,-75.8],'West tower','Open the west tower window','Look up the avenue at the right tower. Hit the high glass.')};
}
const gallery=()=>move([44,43.38,-62.7],'Pool gallery','Get clear on the glass bridge','Use the open doors. Stop halfway across the pool walkway.',2.8);
const taxi=()=>take([7.36,.82,-5.5],'Yellow cab','Lift the cab outside Starlight','Aim at the yellow bodywork and lift it off the street.');
const cinema=()=>toss([3.23,5.38,1],'Starlight','Throw the cab over the marquee','Aim one floor above the canopy. Let the cab swing clear.');
const oneBay=()=>move([-166,.18,-18],'One Bay','Cross the inlet to One Bay','Use the rear doors and fly west across the canal.',4);
const vaultB=()=>pack([-185.8,2.5,-17.8],'One Bay vault','Wire the One Bay vault','Aim over the bullion counter at the round steel door.',2.6);
const van=()=>move([10.5,.03,-70.4],'Delivery van','Catch up with the tape van','Follow the street to the white delivery truck.',3);
const wharfClear=()=>move([-52,.18,-20],'Quay','Get back to dry land','Run the length of the wooden dock to the stone quay.');
const barge=()=>read([-148.65,4.6,108.2],'Manta 07','Read the fireboat signal','Follow the canal to the small radar above the wheelhouse.',1.4);
const cutter7=()=>shot([-149.35,16.53,103.5],'Hoist 07','Drop the load onto Manta 07','Shoot the striped bar between the cables above the boat.',3.1);
const cutter3=()=>shot([-149.35,17.8,39.5],'Hoist 03','Cut the other crane loose','Turn back along the canal. Hit the bar above the container.',3.1);
const depot=()=>move([-124,.03,39.5],'Freight gate','Reach the road behind Crane 03','Cross the container stacks or take the road down the quay.',4);
const caseFile=()=>read([-105.65,.93,41.5],'Display case','Copy the rail consignment','Hold on the glass case inside the depot.',1.35,8);
const rescue=()=>read([76,3.7,61.58],'Rescue 9','Tune in to Rescue Nine','Hold on the lookout window until the voice comes through.',1.6,18);
const pier=()=>move([120,.76,106],'Atlantic Pier','Run out along the pier','Run past the volleyball court to the steps at the pier entrance.',4);
const tip=()=>move([137,.76,106],'End rail','Get the signal out to sea','Skirt the café or fly over the wreckage to the far rail.',2.8);
const radio=()=>move([-43,14.58,112],'Radio rooftop','Cross to the Radio roof','Fly over the canal to the flat roof beyond the yacht club.',3.5);
const sound=()=>move([-16,7.38,112],'Sound rooftop','Land on the Sound roof','Take the short hop east to the lower rooftop.',3);
const link=()=>read([-44.9,19,108.75],'Radio mast','Send the bearing to Meridian','Look back at the taller mast across the street. Hold steady.',2,38);
const under=(x,z,label,goal)=>pack([x,40.88,z],label,goal,'Stay under the basin. Aim at the white angled bracket.',2.5);
const leg=(x,z,label,goal)=>pack([x,3.95,z],label,goal,'Aim above the striped foot of the steel column.',2.8);
const bridge=(x,z,label,goal)=>pack([x,1,z],label,goal,'Look for the low stone rail at the foot of the lamp.',2.7);

export const levels=[
 {
  id:33,map:102,title:'Check In',place:'Sail Club',seconds:40,par:28,clean:2,
  start:[44,.03,-64],light:118,weather:0,
  intel:tape([44,.03,-53],'Valet call'),
  steps:[
   pack([37.89,3.17,-65],'West canopy','Rig the west canopy','Place a charge on the brass lip. Leave it armed.',3),
   move([30.5,.18,-58.5],'Reception','Get to the concierge desk','Take the middle doors and turn left toward the desk.',2.5),
   read([28.47,1.25,-58.5],'Guest book','Copy the west register','Keep the top of the desk in your sights.',1.35,6),
   move([44,.03,-64],'Ocean Drive','Get clear of the lobby','Go back through the middle doors to the open lane.',3),
   shot([35.43,2.2,-73.2],'Lobby glass','Open the west lobby','Turn back and hit the pane to the right of the canopy.',3.3),
   blow([37.89,3.17,-65],'West canopy','Blow off the west canopy','Trigger the charge on the brass roof above the doors.')
  ],
  alt:[
   pack([50.12,3.15,-65],'East canopy','Wire the east entrance','Aim for the brass lip of the canopy.'),
   pack([52.53,1.8,-72.8],'Lobby glass','Rig the eastern lobby glass','Look left of the doors, beside the corner post.'),
   move([57.5,.18,-71.4],'Reception','Find the second guest book','Go through the center doors and turn left toward the desk.',2.5),
   read([59.52,1.26,-71.4],'Carbon copy','Copy the east register','Hold on the counter to photograph the duplicate.',1.35,6),
   move([44,.03,-64],'Ocean Drive','Get out to the avenue','Leave by the same doors and get back to the open road.',3),
   blow([52.53,1.8,-69],'East lobby','Drop both ends of the lobby','Face the entrance and fire the pair together.')
  ]
 },
 {
  id:34,map:102,title:'The Deep End',place:'Sky Pool',seconds:40,par:29,clean:3,
  start:[43,.03,-102],light:134,weather:0,
  intel:tape([39,.03,-87],'Under the falls'),
  steps:[
   drain(),
   move([44,.03,-76],'Spill line','Follow the spill up the drive','Run toward the gap between the two towers.',3.5),
   shot([35.5,45,-74.9],'West bar','Breach the high bar window','From the road, aim high on the right wall by the pool.',3.8),
   move([32.5,43.38,-69],'Jazz bar','Fly up to the jazz bar','Use the opening above you or the doors beside the pool.',3.8)
  ],
  alt:[
   pack(pool,'Glass lip','Wire the pool spill face','Aim at the glass between the towers, low on the open side.'),
   blow(pool,'Glass lip','Break the seal','Set it off from here for a clear view of the spill.'),
   drain(),
   move([55,43.38,-62.75],'East landing','Fly to the east pool doors','Climb to pool height. Follow the walkway into the east wing.',3.6),
   read([56,44.5,-58],'Marble bar','Read the east bar tab','Hold on the marble counter just inside the pool doors.',1.2,8)
  ]
 },
 {
  id:35,map:102,title:'Last Call',place:'Sail Club Jazz Bar',seconds:35,par:26,clean:3,
  start:[31,43.38,-62],light:149,weather:1,
  intel:tape([25,43.38,-56.4],'Sound check'),
  steps:[
   read([22.03,45.5,-58.5],'Sundown','Record the last set','Hold your sights on the illuminated name over the piano.',1.6,14),
   pack([23.26,44.49,-58.74],'Piano stage','Wire the piano stage','Drop your aim to the piano below the sign.',2.6),
   pack([32,44.5,-71.4],'Marble bar','Wire the bar across the room','Look past the stairs to the marble counter.',2.8),
   gallery(),
   blow([31,44.5,-62],'West lounge','Blow the empty lounge','Look back into the west wing and trigger both charges.'),
   shot([52.57,45,-58.6],'East lounge','Break out the matching window','Turn to the other tower. Hit the glass beside its bar.',3.3)
  ],
  alt:[
   pack([32,44.5,-71.4],'Marble bar','Wire the marble counter','Follow the line of stools to the counter.'),
   pack([23.26,44.49,-58.74],'Piano stage','Wire the piano stage','Aim beneath the lit Sundown sign.'),
   gallery(),
   blow([31,44.5,-62],'West lounge','Set off both charges','Turn back to the west wing before you fire.'),
   move([55,43.38,-62.75],'East landing','Cross to the other bar','Stay on the narrow walkway and run the rest of the way.',2.8),
   read([56,44.5,-58],'Marble bar','Find the matching bar tab','Aim at the marble counter on the other side of the pool.',1.3,8)
  ]
 },
 {
  id:36,map:102,title:'Drive-In',place:'Starlight Cinema',seconds:40,par:27,clean:2,
  start:[14.1,.03,-3.25],light:161,weather:1,
  intel:tape([11,.03,6.4],'Double feature'),
  steps:[
   taxi(),cinema(),
   shot([3.23,1.8,4.7],'Screen room','Open the screening room','Aim at street level, past the end of the marquee.',3),
   move([.8,.18,.5],'Front aisle','Get inside Starlight','Step in by the seats. The middle doors also open.',2.6),
   read([-6.55,2,2.8],'Movie screen','Copy the relief appeal','Point at the wide cinema screen beyond the seats.',1.7,11)
  ],
  alt:[
   taxi(),
   toss([3.23,8.65,-8.64],'Upper gallery','Put the cab through floor three','Look up past the far end of the marquee. Throw at the glass.'),
   pack([3.23,1.8,4.7],'Screen room','Wire the screening room','Aim at the street window on the left end of the cinema.'),
   pack([3.23,1.8,-10.8],'Cinema bar','Wire the bar entrance','Aim at the street window at the opposite end.'),
   blow([3.3,2,-3],'Starlight','Open both ends of the cinema','Stand back on Collins and blow both windows.'),
   move([.8,.18,.5],'Front aisle','Take the film from the aisle','Use the middle doors and turn left at the first row of seats.',2.6)
  ]
 },
 {
  id:37,map:102,title:'Double Entry',place:'Brickell & One Bay',seconds:55,par:43,clean:4,
  start:[-102,.18,-18.25],light:169,weather:1,
  intel:tape([-102,.18,-27],'Counting room'),
  steps:[
   read([-104.49,1.18,-18.2],'Bullion desk','Copy the Brickell account','Aim at the low gold counter in front of the vault.',1.4,7),
   pack([-111.15,2,-18.2],'Brickell vault','Wire the Brickell vault','Aim over the counter at the steel door. Leave the pack live.',2.6),
   oneBay(),
   shot([-171.27,1.75,-17.8],'Bank window','Cut into the second bank','Shoot the glass in front of the bullion desk.',3.1),
   move([-176,.18,-17.7],'Second desk','Get inside One Bay','Step through the window or use the main entrance.',2.7),
   vaultB(),
   blow([-185.8,2.5,-17.8],'Both vaults','Open the two vaults together','Back away from the counter. Both charges are on one line.'),
   move([-183.1,.18,-17.8],'Ledger','Take the duplicate ledger','Pass around the short counter to the broken safe.',3)
  ],
  alt:[
   pack([-111.15,2,-18.2],'Brickell vault','Wire the first steel door','Aim just above the bullion counter at the round vault door.',2.6),
   move([-124,.03,-18],'Canal road','Get to the west waterfront','Use the middle doors at the back of the bank.',3),
   shot([-171.27,1.75,-17.8],'One Bay','Breach One Bay across the water','From the road, hit the low window across the canal.',3.3),
   move([-176,.18,-17.7],'Second desk','Fly through the broken window','Climb over the seawall, then come down to the open window.',2.7),
   read([-178.49,1.23,-17.8],'Bullion desk','Copy the One Bay account','Keep the bullion counter in your sights.',1.4,7),
   vaultB(),
   blow([-185.8,2.5,-17.8],'Both vaults','Open both vaults on one count','Back off and trigger the two charges together.')
  ]
 },
 {
  id:38,map:102,title:'Sign Here',place:'Channel Studio',seconds:39,par:28,clean:3,
  start:[-.9,.18,-87.4],light:178,weather:1,
  intel:tape([-5.9,.18,-84.3],'Dead microphone'),
  steps:[
   read([-7.06,2.3,-87.6],'Studio monitor','Read the clearance order','Aim over the desks. Hold on the screen for the signature.',2,10),
   pack([-2.26,1.05,-87.31],'Sound rack','Wire the recording rack','Lower your sights to the row of recorders beside you.',2.5),
   shot([3.2,2,-87.7],'Studio glass','Cut an exit to Collins','Turn away from the screen and break the street window.',2.8),
   move([11,.03,-87],'Collins Avenue','Get across the street','Leave by the broken pane. Stop in the open lane.',3),
   blow([-2.26,1.05,-87.31],'Sound rack','Cut the studio feed','Face the window and trigger the rack charge.'),
   van()
  ],
  alt:[
   read([-7.06,2.3,-87.6],'Studio monitor','Check the order on the monitor','Keep the screen in sight long enough to read the signature.',2,10),
   shot([3.2,2,-87.7],'Studio glass','Break through to Collins','Turn toward the street and open the nearest pane.',3),
   move([11,.03,-87],'Collins Avenue','Get out on the avenue','Take the breach or go through the center doors.',3),
   shot([3.22,2,-77.2],'Live room','Take the live room off air','Aim at the other end of the ground floor, past the doors.',3.3),
   van()
  ]
 },
 {
  id:39,map:102,title:'On the House',place:'Fuel Wharf',seconds:35,par:24,clean:3,
  start:[-69,-.14,-20],light:182,weather:2,
  intel:tape([-60,-.14,-21],'Dockside rates'),
  steps:[
   pack([-73.47,.9,-18.4],'Pump 93','Rig the near fuel pump','Aim at the pump under the near edge of the canopy.',2.5),
   pack([-76.45,.9,-21.58],'Pump 87','Rig the far pump','Look diagonally across the wharf at the other pump.',2.5),
   pack([-78.57,.51,-18.51],'Diesel drums','Link the drums at the back','Aim low at the stacked fuel drums behind the near pump.',2.5),
   wharfClear(),
   blow([-75.5,1.55,-20],'Fuel wharf','Light the company fuel reserve','Look back along the dock and fire all three charges.')
  ],
  alt:[
   take([-78.57,.51,-18.51],'Diesel drum','Lift a drum from the far end','Look past the near pump at the group of drums.',3.5),
   toss([-75.98,2.95,-20],'Filling station','Throw it at the canopy','Aim above the pumps and release into the underside.',5.6),
   wharfClear(),
   {kind:'damage',at:[-75.5,2.95,-20],label:'Fuel wharf',goal:'Tear up the fuel wharf',hint:'Hit the roof and the wooden platform under the pumps.',amount:4800}
  ]
 },
 {
  id:40,map:102,title:'Bill of Lading',place:'Port Miami',seconds:52,par:36,clean:4,
  start:[-146,.03,74],light:191,weather:2,
  intel:tape([-157,.03,74],'Night freight'),
  steps:[
   barge(),cutter7(),cutter3(),depot(),
   shot([-114.08,1.8,41.31],'Depot window','Open the freight depot','Shoot the window across the road from the crane.',3.3),
   move([-109,.18,41],'Depot aisle','Find the dispatch case','Go in by the broken window. The glass cases are ahead.',2.6),
   caseFile()
  ],
  alt:[
   pack([-149.35,17.8,39.5],'Hoist 03','Wire the high hoist','Aim at the striped crossbar between the long cables.',3),
   pack([-149.35,16.53,103.5],'Hoist 07','Wire the hoist over the boat','Turn to the crane on the other side of the bridge.',3),
   barge(),
   blow([-149.35,12,103.5],'Twin loads','Drop both containers','Watch the fireboat as you cut both hoists.'),
   depot(),
   shot([-114.08,1.8,41.31],'Depot window','Breach the depot','Turn away from the crane. Hit the low window across the road.'),
   move([-109,.18,41],'Depot aisle','Collect the rail consignment','Go through the breach to the cases along the back wall.',2.6)
  ]
 },
 {
  id:55,map:102,title:'Red Flag',place:'South Beach',seconds:42,par:32,clean:3,
  start:[76,.18,53],light:206,weather:3,
  intel:tape([69,.18,63],'Off duty'),
  steps:[
   rescue(),
   move([77,.18,74],'Beach access','Pick up the lifeguard radio','Skirt the tower on the water side. Follow the sand to the path.',3.5),
   pier(),
   pack([131.09,2.15,103.82],'Left post','Wire the left café post','Look just below the sign at the left corner of the kiosk.',2.5),
   pack([131.09,2.15,108.17],'Right post','Wire the other side','Put the second pack on the opposite corner.',2.5),
   blow([131,2.5,106],'Pelican Café','Clear the line to the ocean','Stay back on the broad pier and trigger both charges.'),
   tip()
  ],
  alt:[
   rescue(),
   move([95,.76,106],'Pier lamps','Bring the radio onto the pier','Pass the tower on the water side and take the pier steps.',4),
   read([130.82,4.1,106],'Café sign','Find the source of the echo','Hold on the sign over the counter.',1.35,47),
   shot([130.82,4.1,106],'Café sign','Knock down the sign','Put a rocket above the serving hatch.',3.1),
   tip()
  ]
 },
 {
  id:56,map:102,title:'Coast to Coast',place:'Radio Row',seconds:52,par:39,clean:3,
  start:[-106,7.38,57.9],light:211,weather:2,
  intel:tape([-111,7.38,53],'Studio B'),
  steps:[
   pack([-104.07,8.6,52.08],'Generator','Rig the backup generator','Place a pack on the low steel housing beside the stairs.'),
   shot([-107.85,11,61.15],'Records mast','Cut the false transmission','Turn around. Hit the thick lower section of the mast.',2.9),
   radio(),
   blow([-104.07,8.6,52.08],'Generator','Kill the backup feed','Look back across the water and cut the generator.'),
   read([-44.9,19,108.75],'Radio mast','Pick up the harbor crews','Look up at the mast on this roof.',1.4,10),
   sound(),link()
  ],
  alt:[
   pack([-107.85,11,61.15],'Records mast','Rig the false transmitter','Aim above the concrete base on this roof.',2.8),
   pack([-104.07,8.6,52.08],'Generator','Wire its backup supply','Turn toward the low generator beyond the stairwell.'),
   radio(),
   blow([-107.85,11,61.15],'Records mast','Take Records off the air','Look back to the first roof and fire both charges.'),
   sound(),
   read([-13.67,11,108.75],'Sound mast','Patch the crews into Sound','Hold on the short mast beside the stairs.',1.5,10),
   link()
  ]
 },
 {
  id:81,map:102,title:'No Diving',place:'Sail Club Underside',seconds:30,par:23,clean:5,
  start:[44,38,-66],fly:true,light:122,weather:0,
  intel:tape([44,.03,-93],'Pressure test'),
  steps:[
   under(36.65,-67.14,'West bracket','Rig the first west bracket'),
   under(36.65,-62.79,'West return','Rig the other west corner'),
   under(51.35,-62.79,'East return','Turn and rig the east corner'),
   under(51.35,-67.14,'East bracket','Rig the last corner'),
   move([44,38,-86],'Over the drive','Fly back over the avenue','Stay level with the pool and back away from the towers.',4.5),
   blow([44,42,-65.8],'Four brackets','Drop the sky pool','Face the clear side and fire the four charges together.'),
   {kind:'special',at:[36.35,41.15,-67.91],test:'poolDown',label:'Pool bearings',goal:'Break the basin free',
    hint:'If it hangs on, shoot the white blocks under either end.',
    fallback:shot([55,45,-75.8],'East tower','Breach the east corner room','Hit the high window on the tower to your left.',4.25)},
   move([44,.03,-80],'Splash zone','Dive back to street level','Drop down the open avenue, clear of the falling glass.',4)
  ],
  alt:[
   pack([46.8,41.74,-65.8],'Glass bottom','Wire the clear floor above you','Look up at the glass slab and plant a charge under the water.',2.6),
   under(36.65,-62.79,'West return','Wire the rear west bracket'),
   move([44,38,-86],'Over the drive','Fly out past the spill face','Back out between the towers. Stay above the palms.',4.5),
   pack([51.9,41.14,-67.92],'East brace','Wire the outside corner','From the avenue, aim just under the far left end of the glass.',2.8),
   blow([44,42,-65.8],'Sky Pool','Break out the bottom','Keep both towers in sight as you fire the three charges.'),
   {kind:'special',at:[36.17,41.14,-67.92],test:'poolDown',label:'Last bearing',goal:'Free the pool from the towers',
    hint:'Use a rocket on the remaining bracket if the basin stays up.',
    fallback:shot([55,45,-75.8],'East tower','Open the east corner suite','Hit the glass corner above the pool on the left.',4.25)},
   move([44,.03,-80],'Street level','Dive through the spray','Dive down the open lane beside the falling glass.',4)
  ]
 },
 {
  id:82,map:102,title:'One Last Turn',place:'Bay Eye',seconds:36,par:28,clean:4,
  start:[-166,.03,11],light:172,weather:0,
  intel:tape([-166,.18,1],'Two tickets'),
  steps:[
   read([-167.85,2,3.78],'Ticket office','Read the final ticket count','Look at the small booth beside the boarding gate.',1.1,12),
   pack([-168.4,3,5.4],'Near strut','Wire the strut by the booth','Put the pack just above the base, on the slanted white leg.',2.6),
   pack([-168.4,3,-5.4],'Far strut','Wire the far front strut','Look across the boarding gate at the matching white leg.',2.6),
   move([-179,.18,3],'Park side','Get behind the wheel','Circle the frame to the open space behind the ride.',3.2),
   pack([-172,3,-5.4],'Back strut','Wire the far rear strut','Aim low on the sloping leg facing the park.',2.6),
   pack([-172,3,5.4],'Last strut','Wire the last rear strut','Take the last leg on this side of the boarding deck.',2.6),
   move([-146,.03,16],'Causeway','Get clear on the causeway','Run past the box office and onto the road over the water.',4),
   blow([-168,15.45,0],'Bay Eye','Bring down the wheel','Look back at the axle and fire the four charges.')
  ],
  alt:[
   pack([-167.93,15.45,0],'Axle','Wire the center of the wheel','Aim at the round brass cap high over the boarding gate.',2.7),
   pack([-168.4,3,-5.4],'Front strut','Wire the far front strut','Catch the white beam above its stone foot.',2.6),
   move([-146,.03,16],'Causeway','Retreat onto the causeway','Climb onto the road and follow it out over the water.',4),
   shot([-170,26.8,0],'Top cabin','Break the highest cabin','Aim at the glass cabin at the very top of the wheel.',3.3),
   blow([-168,15.45,0],'Bay Eye','Cut the axle loose','Fire the linked charges while you have the whole ride in view.')
  ]
 },
 {
  id:83,map:102,title:'Island Hopping',place:'The Keys',seconds:39,par:30,clean:4,
  start:[56,.03,-192],fly:true,light:112,weather:1,
  intel:tape([12,.18,-198],'Cabana crew'),
  steps:[
   bridge(36.5,-195.58,'Isla bridge','Wire the first crossing'),
   move([12,.03,-192],'Casa','Fly past the convertible','Keep low over the island road. Pass the parked car.',4),
   bridge(-8.5,-195.58,'Casa bridge','Wire the next crossing'),
   move([-32,.03,-192],'Nina','Cross to the middle island','Stay on the straight road past the pink villa.',4),
   bridge(-53.5,-188.43,'Nina bridge','Rig the opposite rail'),
   move([-76,.03,-192],'Mira','Get to the fourth island','Stay low above the road to the last crossing.',4),
   bridge(-98.5,-195.58,'Mira bridge','Wire the final crossing'),
   move([-121,.03,-192],'Verde','Reach the last island','Run past the last lamp and turn back along the road.',4),
   blow([-98.5,.5,-192],'Four bridges','Blast all four bridge rails','Face down the island chain and trigger the charges.')
  ],
  alt:[
   shot([36.5,4.96,-195.58],'Isla light','Shoot out the first bridge lamp','Aim at the glowing head of the lamp on the right rail.',3),
   move([12,.03,-192],'Casa','Fly across to Casa','Fly low over the road past the parked convertible.',4),
   shot([-8.5,4.95,-195.58],'Casa light','Knock out the second light','Pick the lamp on the same side of the next bridge.',3),
   move([-32,.03,-192],'Nina','Cross the second bridge','Keep to the open center of the island road.',4),
   shot([-53.5,4.97,-188.4],'Nina light','Break the light on the left','Switch sides. Hit the top of the lamp nearest the water.',3),
   move([-76,.03,-192],'Mira','Make the crossing to Mira','Fly low across the bridge toward the next villa.',4),
   shot([-98.5,4.97,-195.6],'Mira light','Shoot the last lamp on the right','Aim at the top of the pole. The middle of the road stays open.',3),
   move([-121,.03,-192],'Verde','Race to the last island','Go straight across the last bridge and pass the villa.',4)
  ]
 },
 {
  id:84,map:102,title:'High Finance',place:'One Bay Helipad',seconds:41,par:32,clean:4,
  start:[-174.7,90.25,-24],light:142,weather:1,
  intel:tape([-181,90.25,-28.3],'Flight plan'),
  steps:[
   shot([-108.75,63.32,-29.93],'Brickell mast','Silence the bank rooftop','Stay on the edge of the pad. Hit the broad base of the mast.',3.4),
   shot([-107.58,56.78,-88.4],'Delta mast','Cut the second rooftop link','Swing left along the island skyline to the next antenna.',3.4),
   move([-185.75,90.25,-24],'West edge','Cross the landing pad','Walk across the painted H to the far edge.',1.1),
   shot([-217.86,54.85,-17.51],'Solar panels','Cut the hotel power supply','Aim down from the rim. Hit the dark panels on the roof.',3.6),
   move([-166,.18,-18],'Bank entrance','Dive to the foot of One Bay','Fly clear of the roof before dropping to the bank entrance.',4),
   shot([-168.81,3.12,-24.07],'Bank canopy','Blow the bank canopy','Turn toward the brass roof over the main doors.',3.1)
  ],
  alt:[
   pack([-108.75,63.32,-29.93],'Brickell mast','Wire the nearer bank mast','Aim at the stepped crown across the water.',3.2),
   pack([-107.58,56.78,-88.4],'Delta mast','Wire the far mast','Look along the skyline to the second tall antenna.',3.2),
   move([-180,90.25,-18.32],'South edge','Get to the south rim','Use the edge of the pad nearest the observation wheel.',1.5),
   pack([-217.6,38.15,52.5],'Pearl mast','Wire Pearl across the park','Aim across the park at the glass tower on your right.',3.3),
   blow([-108.75,63.32,-29.93],'Three rooftops','Cut the three rooftop links','Turn back toward the banks and trigger all three charges.'),
   move([-166,.18,-18],'Bank entrance','Race down to the bank','Clear the roof and dive to the street beside the main doors.',4)
  ]
 },
 {
  id:92,map:102,title:'Night Shift',place:'Port Miami',seconds:39,par:29,clean:4,
  start:[-124,.03,103],light:223,weather:1,
  intel:tape([-121,.03,94],'Second whistle'),
  steps:[
   take([-130.34,.73,105.5],'Fuel drum','Lift a drum by Crane 07','Take one of the small fuel drums between the striped legs.',3.5),
   toss([-148.13,11.67,103.48],'Hanging load','Throw it into the container','Aim up through the gantry at the load hanging over the water.'),
   leg(-142,108.1,'Far left leg','Rig the far left crane leg'),
   leg(-142,98.9,'Far right leg','Rig the other waterside leg'),
   leg(-131,98.9,'Near right leg','Wire the right leg by the road'),
   leg(-131,108.1,'Near left leg','Wire the final crane leg'),
   move([-146,.03,74],'Seaport bridge','Get clear on the bridge','Run down the road and turn out over the channel.',4),
   blow([-136.5,18,103.5],'Crane 07','Drop the gantry over the water','Turn back to face the crane. Fire the four legs in sequence.')
  ],
  alt:[
   leg(-142,108.1,'Far left leg','Wire the left dockside leg'),
   leg(-142,98.9,'Far right leg','Wire the right dockside leg'),
   move([-143,19.98,109.2],'Service walk','Fly up to the crane walkway','Climb beside the gantry to the narrow walk by the cab.',2.5),
   read([-137.98,21.14,108.35],'Port Miami','Read the name on the gantry','Look along the catwalk at the big sign fixed to the crane.',1.3,10),
   pack([-137.98,21.14,108.35],'Port sign','Rig the port sign','Fix a charge to the face of the sign.',2.8),
   move([-146,.03,74],'Seaport bridge','Dive to the bridge','Clear the crane, then fly down beside the long cargo stacks.',4),
   shot([-149.35,16.53,103.5],'Hoist 07','Release the suspended freight','Aim between the hoist cables, just above the container.',3.1),
   blow([-136.5,18,103.5],'Crane 07','Fire the gantry charges','Look back over the channel and trigger the three packs.')
  ]
 }
];
