// ALL HANDS. Coordinates stay in the ship's frame, even as it lists.
// Each route runs on a fresh Odyssey. All cuts are made by the player.
const hit=(at,label,goal,hint,r=3.4)=>({kind:'hit',at,label,goal,hint,r});
const wire=(at,label,goal,hint,r=3.3)=>({kind:'wire',at,label,goal,hint,r});
const blast=(at,label,goal,hint)=>({kind:'blast',at,label,goal,hint});
const go=(at,label,goal,hint,r=3)=>({kind:'go',at,label,goal,hint,r});
const scan=(at,label,goal,hint,hold=1.3,range=0)=>({kind:'scan',at,label,goal,hint,hold,range});
const use=(action,at,label,goal,hint)=>({kind:'switch',action,at,label,goal,hint});
const lift=(at,label,goal,hint)=>({kind:'lift',at,label,goal,hint,r:4.3});
const toss=(at,label,goal,hint)=>({kind:'throw',at,label,goal,hint,r:5.8});
const test=(test,at,label,goal,hint,fallback)=>({kind:'special',test,at,label,goal,hint,fallback});

const pool=[13,44.7,-10.5],rail=[27.55,44.6,-10.5];
const motor=[0,5.78,60],liftDoor=[3.5,6.5,40.5],parked=[-9.1,5.86,47.05];
const roof=[0,24,0],door=[-6.5,18.8,0],lockers=[2.6,18.4,0];
const pane=[28.85,-1.9,-67.5],otherPane=[28.72,-2,-56.5];
const header=[-14.09,-2.12,62.72],pump=[13.8,-3.2,71.8],hatch=[-10.4,-3,26.6];
const piano=[0,35.4,-117],elevator=[-12.1,41.4,-92.85],atrium=[21.98,41,-96];
const helm=[0,30.2,-139.64],port=[-9.18,30,-136.6],starboard=[9.18,30,-136.6];
const leftPane=[-6.9,31,-142.45],rightPane=[6.9,31,-142.45],chart=[6.65,30,-121.9];
const ski1=[22.6,.73,104],ski3=[22.8,.72,120];
// The sill is real hull stock below the open marina. Water lifts the
// middle ski and overtops the pontoon. A second cut can free a dry lane.
// Opening all the intakes spreads the load over eight tanks. It takes
// more water to cover the landing than a local breach on this side.
const reserveIntake=()=>({...use('scuttle',[27.72,2.2,131.2],'Flood valve','Open the emergency intake','Use the colored panel on the far edge of the launch bay.'),
 test:'shipFlood',level:.058});
const floodLane=()=>({...test('shipFlood',[28.75,-2.13,109.8],'Waterline','Float the rescue ski','If the water stops rising, shoot the next underwater sill.',reserveIntake()),level:.008});
const saveCallSign=()=>go([12.5,.65,118.5],'Call sign','Save Mae’s call sign','Grab the tag beside the broken lockers as the water rises.',2.7);
const drainSlip=()=>({...use('pumps',[27.72,2.2,95.8],'Bilge pumps','Pump the rescue dock clear','Use the gate lights. Get the landing back above water.'),
 test:'shipRescue',level:.003});
const nose=[1.36,45.8,148.25],tail=[.13,46.2,158.5],stackL=[-10.5,54.2,124.8],stackR=[10.2,54.2,124.8];
const takeLog=()=>go([-1.6,16,0],'Ship’s log','Drop in and take the log','Step through the hole between the two shelves of gold.',2.3);
const leaveVault=()=>go([-14,16,8],'Casino floor','Get the log out of the vault','Through the round doorway, then past the slot machines.',3.2);
const floorMark=()=>hit(roof,'Red diamond','Punch through the vault roof','Hit the red diamond in the floor. Let the debris fall.',2.6);
const floodHelm=()=>use('scuttle',helm,'Ballast','Flood the ballast tanks','Aim at the middle radar and open the valves.');
const rightShip=()=>use('pumps',helm,'Bilge pumps','Start the pumps at the helm','Use the middle console again to bring the ship level.');
const takeSteps=()=>go([-16,2.1125,-67.5],'Music hall','Climb out of the flood','Follow the blue carpet through the doorway and up the stairs.',3.1);
const viewStage=()=>go([0,34,-112],'Stage lip','Get down to the stage','Take the broad stairs or fly down to the piano.',3.2);
const tape=()=>scan(piano,'Concert grand','Read the date on the tape','Hold the keys in sight from the edge of the stage.',1.55,10);
const returnBow=()=>go([0,27,-164],'Bow rail','Carry the signal to the bow','Fly out through the glass or use the stairs on the left.',4.6);

export const levels=[
 {
  id:25,map:5,title:'Overboard',place:'Odyssey • Sun deck',seconds:28,par:18,clean:2,
  start:[15.6,44.375,-20.35],light:138,weather:1,
  intel:{at:[20,44,-4],label:'Float test'},
  steps:[
   hit(pool,'Pool glass','Break the pool glass','Shoot low at the clear pane beside the pool.',3),
   test('shipRail',rail,'Life ring','Follow the surge to the rail','Watch the water carry the ring over the edge.',
    hit([27.55,44.55,-3.8],'Side rail','Cut through the next rail','Shoot the intact stretch to the right of the opening.')),
   go([25.4,44,-10.5],'Tender number','Read the number at the edge','Cross the wet deck to the gap. Stay on the ship.',2.6)
  ],
  alt:[
   wire(rail,'Pool railing','Wire the rail by the life ring','Set the charge on the outside rail, across from the pool.'),
   blast(rail,'Life ring','Knock the rail clear','Fire the charge before the water gets there.'),
   hit(pool,'Pool glass','Drain the pool','Turn back and hit the clear side panel.',3),
   go([18.4,44,-10.5],'Crew tally','Catch the list on deck','Pick up the tally just outside the broken pool wall.',2.5)
  ]
 },
 {
  id:26,map:5,title:'Valet Service',place:'Odyssey • Motor deck',seconds:35,par:25,clean:2,
  start:[3.5,5,55],light:149,weather:2,intel:{at:[7.5,5,67],label:'Spare keys'},
  steps:[
   lift(motor,'Orange coupe','Pull the hood off the coupe','Aim at the front of the orange car and grab a piece.'),
   toss(liftDoor,'Garage lift','Hurl it into the lift doors','Turn around with the hood. Throw at the silver doors.'),
   hit(parked,'Parked car','Open the first car on the left','Look left of the lift. Break into the end parking bay.'),
   go([-5,5,50],'Cargo slip','Recover the loading slip','Move to the striped lane beside the wreck.',2.6)
  ],
  alt:[
   scan(motor,'Orange coupe','Copy the car registration','Hold the orange hood in view.',1.4,12),
   wire(parked,'Port bay','Wire the car by the lift','Aim at the parked car on the far side of the lane.'),
   wire([8.75,5.95,52],'Starboard bay','Wire the car across the lane','Turn to the car on the other side of the lift.'),
   blast(liftDoor,'Motor deck','Blow both parking bays','Trigger the pair together from the center lane.'),
   go([3.5,5,43.5],'Lift manifest','Get the copy at the lift','Follow the lane between the two wrecks.',2.6)
  ]
 },
 {
  id:27,map:5,title:'The House Cut',place:'Odyssey • Promenade',seconds:42,par:30,clean:2,
  start:[0,24,-9],light:155,weather:2,intel:{at:[-6.2,24,-12],label:'Table minimum'},
  steps:[
   floorMark(),takeLog(),
   scan(lockers,'Deposit boxes','Copy the locker numbers','Check the steel boxes between the gold shelves.',1.4,7),
   use('vault',door,'Vault door','Open the vault from inside','Turn to the round steel door and release the lock.'),
   leaveVault()
  ],
  alt:[
   wire(roof,'Red diamond','Wire the red diamond','Stick the charge to the floor between the brass strips.',2.6),
   blast(roof,'Vault roof','Open a hole above the vault','Fire the charge and give the floor a moment to clear.'),
   takeLog(),
   hit(door,'Vault door','Blast out through the door','Face the round door at the far end of the shelves.',3),
   leaveVault()
  ]
 },
 {
  id:28,map:5,title:'Below the Line',place:'Observation lounge',seconds:35,par:25,clean:2,
  start:[23.5,-4,-76.2],light:169,weather:2,intel:{at:[23.5,-4,-81.5],label:'Whale song'},
  steps:[
   wire(pane,'Cracked pane','Wire the cracked window','Place a charge in the cracked center of the glass.'),
   wire(otherPane,'End window','Wire the far window','Aim down the row of windows at the far end.'),
   go([14,-4,-67.5],'Blue carpet','Back up to the carpet','Get in line with the stairs before you let the sea in.',2.7),
   blast(pane,'Window wall','Blow out both windows','Watch the center pane. The water comes in fast.'),
   test('shipLounge',pane,'Waterline','Flood the observation lounge','Check the cracked pane for incoming water.',
    hit([28.7,-2,-77.5],'Near window','Break the window by the booths','Aim for the untouched end of the window wall.')),
   takeSteps()
  ],
  alt:[
   hit(pane,'Cracked pane','Let the sea into the lounge','Break the cracked glass in the middle of the window wall.'),
   go([14,-4,-67.5],'Carpet runner','Recover the wet crew list','Cut across the center aisle before the room fills.',3.4),
   hit([19.8,-1.4,-83.6],'Wall display','Break the display on the wall','Turn back toward the end wall behind the booths.'),
   takeSteps()
  ]
 },
 {
  id:29,map:5,title:'Bleed the Line',place:'Odyssey • Engine room',seconds:40,par:30,clean:3,
  start:[-14.24,-2.9625,64.22],light:174,weather:3,intel:{at:[-13.65,-2.9625,53],label:'Double shift'},
  steps:[
   use('scuttle',header,'Bilge valve','Open the orange handwheel','Aim just below you at the orange wheel on the landing.'),
   hit([-8.08,-.39,27],'High pipe','Cut the pipe on the far wall','Fire over the gallery rail at the vertical pipe.'),
   go([0,-5,66],'Center aisle','Cross behind the engines','Drop off the catwalk and head between the two engines.'),
   hit([3.52,-2.5,51.9],'Right engine','Cut the starboard engine','Hit the blue engine block on your right.'),
   use('pumps',pump,'Pump riser','Reverse the flow','Turn toward the orange bands on the tall pump pipe.'),
   go([-10.4,-5,74],'Exit stairs','Get back to the service stairs','Cross the lower floor to the foot of the stairs.',3.5)
  ],
  alt:[
   use('scuttle',header,'Bilge valve','Open the port valve','Use the orange wheel on the landing.'),
   wire([-8.44,-3.5,56.85],'Control cabinet','Wire the cabinet by the engine','Look down across the rail to the small white cabinet.'),
   go([-10.5,-5,48],'Port aisle','Head up the port aisle','Drop down and pass the cabinet on the catwalk side.'),
   wire(hatch,'Engine hatch','Wire the locked hatch','The hatch is straight ahead on the forward wall.'),
   blast(hatch,'Service hatch','Blow the hatch and cabinet','Fire from the aisle between the two charges.'),
   go([-10.4,-5,72],'Lower landing','Return to the lower landing','Pass the engine and head back to the foot of the stairs.'),
   use('pumps',header,'Pump wheel','Run the pumps in reverse','Turn back to the wheel on the raised walkway.')
  ]
 },
 {
  id:30,map:5,title:'An Encore for June',place:'Odyssey • Glass atrium',seconds:38,par:27,clean:3,
  start:[-1.6,44,-79.65],light:179,weather:1,intel:{at:[7,44,-78],label:'Sound check'},
  steps:[
   wire(elevator,'Glass lift','Wire the glass lift','Look left of the grand staircase at the tall glass shaft.'),
   wire(atrium,'Glass wall','Wire the opposite wall','Aim across the stairs, above the lower balcony.'),
   blast(elevator,'Atrium','Blow both sides of the atrium','Fire the charges from the top of the stairs.'),
   viewStage(),tape()
  ],
  alt:[
   hit([-14,36.5,-123.7],'Far window','Break the glass past the stage','Shoot the far wall to the left of the piano.'),
   viewStage(),
   hit([-12.1,41,-95.2],'Glass lift','Break the lift from below','Turn around and aim up at the tall glass shaft.'),
   tape()
  ]
 },
 {
  id:31,map:5,title:'Outside In',place:'Odyssey • Bow terrace',seconds:45,par:34,clean:2,
  start:[0,27,-149],light:181,weather:2,intel:{at:[-5,27,-155],label:'Starboard watch'},
  steps:[
   hit(rightPane,'Bridge glass','Blast a way onto the bridge','Aim above the terrace, through the right-hand window.',3),
   go([5.7,29,-139],'Bridge wing','Fly through the broken window','Rise just above the window sill and fly into the bridge.',2.9),
   scan(chart,'Sea chart','Read the plotted ferry route','Find the blue chart table at the back of the bridge.',1.7,21),
   go([3.5,29,-123],'Chart room','Take the marked chart','Cross to the near end of the chart table.',2.7),
   hit([8.71,31,-113.3],'Blueprints','Destroy the false route','Fire into the blueprints above the rear counter.')
  ],
  alt:[
   wire(leftPane,'Left glass','Wire the left bridge window','Set a charge above the terrace on the left.'),
   wire(rightPane,'Right glass','Wire the other window','Aim across the front of the bridge.'),
   blast(rightPane,'Bridge face','Open both bridge wings','Blow both windows from the terrace.'),
   go([5.7,29,-139],'Bridge wing','Fly in through the right gap','Rise to the opening and fly over the sill.',2.9),
   go([3.5,29,-123],'Chart room','Take the plotted route','Pass the navigation desk and head for the blue table.',2.7),
   scan(chart,'Sea chart','Copy the ferry coordinates','Read the coastline on the inset chart.',1.5,8)
  ]
 },
 {
  id:32,map:5,title:'False Bearing',place:'Odyssey • Wheelhouse',seconds:48,par:34,clean:3,
  start:[-2.12,29.5,-135.39],light:189,weather:3,intel:{at:[-12,29,-132],label:'Last watch'},
  steps:[
   floodHelm(),
   wire(port,'Port repeater','Wire the left repeater','Place a charge on the left bank of screens.',3.1),
   wire(starboard,'Right repeater','Wire the right repeater','Cross your aim to the other bank of screens.',3.1),
   blast(starboard,'Repeaters','Cut both false signals','Fire the charges while the ship rolls.'),
   rightShip(),
   hit([0,31,-142.9],'Windscreen','Open a way to the bow','Shoot through the center glass above the radar.'),
   returnBow()
  ],
  alt:[
   scan(helm,'Radar','Copy the outgoing signal','Keep the middle radar in the sight.',1.7,10),
   hit(port,'Port repeater','Break the port repeater','Hit the left bank of navigation screens.'),
   floodHelm(),
   hit(starboard,'Right repeater','Cut the second repeater','Turn to the right bank of screens.'),
   rightShip(),
   go([3.5,29,-123],'Route chart','Find the source on the chart','Head to the blue chart behind the helm.',2.8),
   scan(chart,'Miami approach','Read the Miami approach','Hold the center of the blue table in view.',1.7,9)
  ]
 },
 {
  id:53,map:5,title:'Keep One Afloat',place:'Odyssey • Marina',seconds:40,par:28,clean:4,
  start:[16.6,.65,101.57],light:96,weather:2,intel:{at:[10,.65,108],label:'Quiet engines'},
  turnAt:3,altTurnAt:1,
  steps:[
   wire(ski1,'First ski','Wire the jammed jet ski','Rig the nearest ski. Keep the middle one for the rescue.',2.8),
   wire([28.75,-2.13,102.5],'Launch sill','Wire the steel under the water','Look past the first ski. Aim low at the edge of the well.',2.6),
   blast([28.75,-2.13,102.5],'Launch lane','Blast the launch lane open','Fire both packs. The breach will let the sea in.'),
   hit([8.43,2.1,116],'Launch lockers','Break into the crew lockers','Turn inland and hit the tall lockers before the dock floods.'),
   floodLane(),saveCallSign(),drainSlip()
  ],
  alt:[
   lift(ski1,'First ski','Pull a piece off the first ski','Grab the nearest hull. Save the middle ski for the rescue.'),
   toss([8.43,2.1,116],'Launch lockers','Hurl it into the crew lockers','Turn inland and throw at the bank of tall lockers.'),
   hit([28.75,-2.13,102.5],'Launch sill','Blast the launch lane open','Shoot the steel under the water just beyond the first ski.',2.6),
   hit(ski3,'Last ski','Clear the far end of the dock','Hit the last ski. Spare the middle one.',3),
   floodLane(),saveCallSign(),drainSlip()
  ]
 },
 {
  id:54,map:5,title:'Rotor Wash',place:'Odyssey • Helipad',seconds:42,par:30,clean:4,
  start:[6.41,44,144.88],light:110,weather:3,intel:{at:[-9,44,149],label:'Tail number'},
  steps:[
   lift(nose,'Cockpit','Rip a panel off the helicopter','Pull the near side of the cockpit free.'),
   toss(stackR,'Right funnel','Throw it into the right funnel','Turn around and aim high at the blue funnel.'),
   wire(stackL,'Left funnel','Wire the other funnel','Look up at the other blue stack.'),
   wire(tail,'Tail rotor','Wire the helicopter tail','Aim at the upright fin at the end of the tail.',3),
   go([13,44,140],'Landing lights','Get clear of the rotor','Move to the lights outside the landing circle.'),
   blast(tail,'Helipad','Cut off the airborne relay','Fire both charges from outside the circle.'),
   go([0,44,168],'Stern rail','Answer the crews at the stern','Run around the helicopter to the end of the ship.',4)
  ],
  alt:[
   wire(nose,'Cockpit','Wire the helicopter cockpit','Stick the charge to the near side of the nose.'),
   wire(tail,'Tail rotor','Wire the tail fin','Place the second charge high on the tail.'),
   go([0,44,136],'Landing lights','Get beyond the landing circle','Move between the twin blue funnels.'),
   blast(nose,'Helicopter','Break the helicopter in two','Turn back to the pad and trigger the charges.'),
   hit(stackL,'Left funnel','Strike the port funnel','Aim up at the left blue funnel.'),
   hit(stackR,'Right funnel','Strike the starboard funnel','Shoot the matching funnel across the deck.'),
   go([-13,44,140],'Deck lights','Relay the crew positions','Head for the lights at the port edge of the landing pad.')
  ]
 },
 // B-sides. The crew’s off-duty world, before the crossing.
 {
  id:77,map:5,title:'The Double Drop',place:'Odyssey • Water park',seconds:32,par:23,clean:4,
  start:[19,44,62],light:120,weather:0,intel:{at:[16,44,52],label:'No running'},
  steps:[
   wire([36.2,55.5,64.65],'Orange loop','Wire the loop over the sea','Look up beyond the rail to the orange tube.'),
   wire([-19.5,58.2,64],'Aqua loop','Wire the high aqua loop','Turn across the deck. Aim above the low curls.'),
   wire([21.55,55.5,76.5],'Orange bend','Wire the bend by the tower','Follow the orange tube back toward the launch tower.'),
   go([0,44,53],'Runout','Get underneath the slides','Move between the curves beside the two splash lanes.'),
   blast([-19.5,58.2,64],'High loops','Cut all three loops at once','Look up at the crossed tubes and fire the charges.'),
   hit([-2.12,50.1,25.8],'Low loop','Break the loop above the pool','Face the pool and fire into the orange tube.'),
   go([12,61,101],'Launch tower','Race to the top of the tower','Fly up to the orange launch lane or take the tower stairs.',3.2)
  ],
  alt:[
   hit([-22.22,58.2,43.57],'Aqua bend','Break the high aqua bend','Aim across the deck above the lower tube.'),
   hit([33.15,55.5,44.97],'Sea bend','Break the orange bend','The outside loop hangs over the ocean.'),
   go([9.5,44,44],'Lookout','Run to the lookout stairs','Pass the two landing lanes and look toward the pool.'),
   wire([9.72,53.82,30.3],'Aqua tube','Wire the tube above the pool','Aim above the splash lanes, just right of the lookout.'),
   wire([18.98,54,28.12],'Orange tube','Wire the higher orange bend','Set the second charge across the pool.'),
   blast([16.6,51.6,33.56],'Pool loops','Cut the last pair together','Step back and trigger both charges.')
  ]
 },
 {
  id:78,map:5,title:'Zero on the Wheel',place:'Odyssey • Casino',seconds:32,par:24,clean:3,
  start:[-14.75,16,13.68],light:161,weather:0,intel:{at:[-19,16,-3],label:'A lucky chip'},
  steps:[
   scan([-16,16.8,11.5],'Roulette wheel','Read the number on the wheel','Look down at the nearest roulette table.',1.1,7),
   wire([-7.45,17.5,8.5],'Slot machines','Wire the row of slots','Stick a charge to the machines beside the vault.',2.8),
   wire(door,'Vault door','Wire the center of the vault','Aim at the middle of the round door.',2.8),
   blast(door,'Casino','Blow the slots and vault','Fire from the roulette table. Keep the door in view.'),
   test('shipVault',door,'Vault opening','Break the vault seal','Check that the entire door came away.',
    use('vault',door,'Door release','Release the vault lock','Use the round lock to finish opening the vault.')),
   go([-2,16,0],'Inside bet','Run between the gold shelves','Go straight through the round doorway.',2.4),
   scan(lockers,'Deposit boxes','Read the winning box number','Hold the brass handles in the sight.',1.4,7)
  ],
  alt:[
   hit(door,'Vault door','Crack the vault in one shot','Aim at the center of the wheel on the steel door.',2.8),
   go([-2,16,0],'Strongroom','Get inside the vault','Go through the doorway between the shelves.',2.4),
   wire(lockers,'Deposit boxes','Wire the back of the vault','Place the charge on the steel deposit boxes.',2.7),
   go([-12,16,0],'Casino floor','Back out to the casino','Leave by the same door and keep the charge in view.',2.7),
   blast(lockers,'Strongroom','Pop the deposit boxes','Trigger the pack from the casino floor.'),
   hit([-7.45,17.5,8.5],'Slot machines','Empty the last row of slots','Shoot the row of machines beside the vault.')
  ]
 },
 {
  id:79,map:5,title:'Full Astern',place:'Odyssey • Lower plant',seconds:34,par:26,clean:4,
  start:[0,-5,66],light:190,weather:3,intel:{at:[9,-5,65],label:'Grease pencil'},
  steps:[
   use('scuttle',pump,'Intake valve','Open the intake valve','Aim at the tall pipe with the orange bands.'),
   hit([-3.52,-2.5,51.9],'Port engine','Cut the left engine block','Look down the center aisle. Strike the left block.'),
   hit([3.52,-2.5,51.9],'Right engine','Cut the right engine block','Hit the matching blue block across the aisle.'),
   go([0,-5,32],'Forward wall','Sprint between the engines','Stay between the blocks and clear the end of the aisle.'),
   wire([-4.8,-2,27],'Riser','Wire the vertical pipe','Use the thin pipe nearest the middle of the wall.',2.7),
   wire(hatch,'Engine hatch','Wire the hatch by the pipe','Follow the wall to the closed blue hatch.',2.7),
   blast(hatch,'Forward wall','Blow both seals','Trigger both packs from the center aisle.'),
   go([9,-5,65],'Pump aisle','Race back to the pump aisle','Return down the center and turn past the engines.',3.3),
   use('pumps',pump,'Pump riser','Shut down the flood','Aim at the orange bands to reverse the pumps.')
  ],
  alt:[
   use('scuttle',pump,'Intake valve','Start the flooding drill','Open the intake on the pipe with the orange bands.'),
   lift([3.52,-2.5,51.9],'Blue engine','Tear off an engine cover','Face down the aisle. Grab a panel on the right.'),
   toss([-3.52,-2.5,51.9],'Other engine','Slam it into the other engine','Swing the cover across the aisle and throw.'),
   go([0,-5,32],'Forward wall','Get ahead of the rising water','Run down the center aisle to the forward wall.'),
   scan(hatch,'Engine hatch','Check the hatch window','Look at the blue door at the end of the port aisle.',1.2,14),
   hit(hatch,'Engine hatch','Punch out the locked hatch','Shoot below the small dark window.'),
   go([-10.4,-5,72],'Port landing','Return to the lower landing','Pass the engines and find the stairs on the port side.'),
   use('pumps',header,'Port valve','Restart the port pump','Look up at the orange wheel on the raised walkway.')
  ]
 },
 {
  id:80,map:5,title:'Night Watch',place:'Odyssey • Bridge',seconds:31,par:24,clean:4,
  start:[0,29,-119],light:228,weather:2,intel:{at:[3.5,29,-123],label:'Night orders'},
  steps:[
   wire(port,'Left repeater','Wire the left repeater','Aim across the bridge at the low bank of screens.'),
   wire(starboard,'Right repeater','Wire the right repeater','Place the other pack across the helm.'),
   go([-2.12,29.5,-135.39],'Raised helm','Reach the center radar','Take the open aisle between the brass arches.',2.4),
   floodHelm(),
   blast(port,'Wing consoles','Cut the repeaters under load','Set off both packs before the bridge goes under.'),
   hit([0,31,-142.9],'Windscreen','Break through the windscreen','Shoot above the center radar to open the glass.',2.9),
   go([0,27,-170],'Bow rail','Clear the sinking bridge','Fly through the gap and race for the tip of the bow.',4)
  ],
  alt:[
   scan(chart,'Night chart','Read the night watch orders','Follow the route on the chart at the end of the bridge.',1.45,10),
   hit([8.71,31,-113.3],'Route plans','Destroy the copy on the wall','Look behind the chart for the blueprints above the counter.'),
   go([-2.12,29.5,-135.39],'Helm','Climb to the raised helm','Take the center aisle and step up to the radar.',2.5),
   floodHelm(),
   hit([0,31,-142.9],'Center glass','Open the center window','Aim over the radar and shoot out to sea.',2.9),
   go([0,27,-149],'Bow terrace','Get outside on the terrace','Fly through the center gap and drop to the deck.',3.3),
   wire(leftPane,'Port wing','Wire the port side from outside','Turn around and aim at the glass beside the new opening.'),
   wire(rightPane,'Starboard wing','Wire the opposite wing','Set a second pack across the opening.'),
   blast(rightPane,'Bridge','Blow out the bridge windows','Trigger the charges with the bridge in view.')
  ]
 },
 {
  id:91,map:5,title:'Waterline Run',place:'Odyssey • Starboard',seconds:41,par:31,clean:5,
  start:[58,53,-10.5],fly:true,light:141,weather:1,intel:{at:[20,44,-4],label:'Deck hand'},
  steps:[
   hit(pool,'Pool glass','Break the pool from the air','Aim over the rail at the clear side of the pool.',2.9),
   wire(atrium,'Atrium','Wire the high glass wall','Stay above the rail. Aim forward along the ship.'),
   go([55,16,-42],'Sea approach','Dive toward the waterline','Descend outside the hull, alongside the lifeboats.',5.6),
   wire([29.22,-4.8,-31],'Hull plate','Wire the submerged plate','Look beneath the surface at the steel hull.',3.6),
   wire(pane,'Lounge glass','Wire the observation glass','Look toward the bow, just below the waterline.'),
   blast(pane,'Waterline','Split the starboard side','Trigger the high and low charges together.'),
   test('shipFlood',pane,'Flood reading','Get water into the hull','Watch for the hull to start listing.',
    hit([29.2,-4.8,-87],'Low plate','Cut the plate below the bow','Put a rocket into the steel below the waterline.')),
   go([0,27,-164],'Bow terrace','Touch down on the bow','Fly forward outside the ship to the open terrace.',5)
  ],
  alt:[
   wire(pool,'Pool glass','Rig the clear pool wall','Attach the pack from above the rail. Leave it armed.',2.9),
   hit(atrium,'Atrium','Break the atrium from the air','Follow the side of the ship up to the high glass wall.'),
   go([50,6,-70],'Sea approach','Skim down toward the sea','Descend outside the hull below the broken atrium.',5.4),
   hit(pane,'Observation bay','Open the underwater window','Fire into the center window just below the waterline.'),
   go([24,44,-10.5],'Upper deck','Race back up to the rail','Climb above the life ring and cross onto the pool deck.',3.5),
   blast(pool,'Armed glass','Send the pool overboard','Turn back to the pool and fire the waiting charge.'),
   test('shipRail',rail,'Outer rail','Wash away the outside rail','Watch the surge hit the glass behind you.',
    hit([27.55,44.55,-3.8],'Side rail','Take out the adjoining rail','Shoot the railing beside the broken section.')),
   go([18.4,44,-10.5],'Pool edge','Retrieve the deck number','Get to the dry side of the broken pool wall.',2.7)
  ]
 }
];
