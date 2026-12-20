// Dispatch kept the calls on separate reels. Each shift plays three cuts
// on one map. The route belongs to the recording, independent of the save.
import {people} from './crew.js';
const a=(id,light,weather)=>({id,route:0,light,weather});
const b=(id,light,weather)=>({id,route:1,light,weather});
const reel=(id,act,title,hook,payoff,seconds,par,clean,...legs)=>
 ({id,act,title,hook,payoff,legs,seconds,par,clean,person:people[id-1]});

// Clocks are shared across all three legs. Leave time for walking, lining
// up shots and real machinery. Par assumes the player knows the route.
export const shifts=[
 // Meridian · the first night
 reel(1,1,'Wake-Up Call',
  'Replay the hotel blast, cut the office lights and send three knocks across town.',
  'Ivo put his coffee down on the first knock and let it go cold.',
  100,46,8, a(1,126,0),b(4,158,1),a(2,190,2)),
 reel(2,1,'The Paper Round',
  'Follow the old paper trail from the café to the library to the Lyric.',
  'Tucked inside the last library book is a ticket stub for two.',
  85,64,6, a(65,187,2),a(66,146,1),b(8,105,0)),
 reel(3,1,'Mind the Gap',
  'Run the depot tape through the subway and drop the train on the double charge.',
  'The booth mic caught a ticket punch just before the rails went.',
  95,68,6, a(5,137,1),b(6,171,2),b(7,204,3)),

 // Sweet Hollow · the home tapes
 reel(4,2,'The Family Cup',
  'Throw the wagon, the stage amp and three bowling balls in June’s backyard league.',
  'June gave the wagon a spare and the amp a noise complaint.',
  100,68,3, a(9,109,0),b(13,138,1),a(69,185,0)),
 reel(5,2,'Pressed for Names',
  'Ring the fire bell, spill the tank and match the wet log to the bank list.',
  'Turn the damp page over and you can feel every name under your thumb.',
  106,78,5, b(12,165,1),a(11,184,2),b(15,206,2)),
 reel(6,2,'Rabbit Ears',
  'Pick up the roof signal, recover the film and get Ivo on the air above town.',
  'The weather bulletin ends with the sound of Ivo folding up his script.',
  115,86,8, b(10,141,0),a(14,174,1),b(16,201,3)),

 // Riptide · three different ways through the valley
 reel(7,3,'Count from the Left',
  'Cut the east watch lights, follow the wire under the market and split the dam.',
  'Somebody drew a big arrow on the gate plan and signed it “The river.”',
  100,70,9, b(17,160,2),a(18,133,1),a(73,107,0)),
 reel(8,3,'The Third Boat',
  'Shoot the sails, cut two decoy radars and trace the call past East Light.',
  'A horn on the race tape hits the same note as the band on the pier.',
  114,80,8, b(76,123,1),a(23,156,2),a(24,199,2)),
 reel(9,3,'Forwarding Address',
  'Send water through Limone, deliver the mail by flood and outrun the bridge surge.',
  'One envelope made it to the café with a tide mark right across the stamp.',
  111,86,10, b(19,145,1),a(74,165,2),a(21,193,3)),

 // Odyssey · crew copies
 reel(10,4,'House Money',
  'Throw a hood at the lift, crack the casino vault and find June’s winning box.',
  'The cashier counted the buttons twice and paid out in matching pairs.',
  86,60,6, a(26,167,1),b(27,193,2),a(78,221,0)),
 reel(11,4,'Dry Socks',
  'Empty the pool, flood the lounge and beat the rising water back to the pump.',
  'Two rubber slaps on the drill tape gave away June’s head start in flippers.',
  77,58,5, a(25,143,1),a(28,167,2),b(79,202,3)),
 reel(12,4,'A Breath on Tape',
  'Find the stage recording, get through the bridge glass and silence both radios.',
  'June took a breath as the last piano note faded, and the tape caught both.',
  103,72,8, a(30,203,2),b(31,171,1),a(32,152,3)),

 // Miami · the relief accounts
 reel(13,5,'The Cover Charge',
  'Copy the east register, wreck the piano lounge and drop the glass pool.',
  'Even the band got billed for a night at the hotel where they worked.',
  83,60,10, b(33,138,0),a(35,170,1),b(81,195,1)),
 reel(14,5,'Double Billing',
  'Throw a cab into the cinema, open both banks and cut the rooftop links.',
  'The same reel of film was charged to two accounts, right down to the popcorn.',
  107,77,9, b(36,155,1),a(37,180,2),b(84,208,1)),
 reel(15,5,'A Star Over the I',
  'Read the studio order, blow the fuel reserve and drop both loads at the port.',
  'The camera kept rolling while Kit dotted the i with five careful strokes.',
  100,69,9, b(38,174,1),a(39,198,2),b(40,219,3)),

 // Meridian · the freight desk
 reel(16,6,'One Clean Swing',
  'Get the export weights, drop the stack and fire the charge on the first swing.',
  'The crane driver marked your passing grade in white paint on the chain.',
  96,73,6, b(41,130,0),a(42,155,1),a(85,183,2)),
 reel(17,6,'The Stolen Minute',
  'Put a car through the bank, winch out the safe and drop the clock weights.',
  'Ivo pencilled a correction on the reel box and gave the town its minute back.',
  122,90,6, b(44,152,1),a(45,181,0),b(46,208,2)),
 reel(18,6,'Three Shares',
  'Swing the wrecking ball, lift one case off the train, then come back for three.',
  'On the practice tape June counts out a share for the families, too.',
  100,77,5, a(43,161,1),b(47,183,2),a(88,197,3)),

 // Open Channel · one district per reel, each with a crew on the line
 reel(19,7,'B-Six Forever',
  'Hurl the mail van, cut the diner neon and send three knocks from the beacon.',
  'In the gap where the jukebox skips, a little boy says hello to his dad.',
  120,90,8, a(49,158,1),b(50,185,2),a(89,214,2)),
 reel(20,7,'Say Her Name',
  'Recover the wet list, pump out the rescue dock and cut the helicopter relay.',
  'For once the name on the time card is there in Voss’s own voice.',
  92,65,8, b(28,155,1),a(53,177,2),a(54,199,3)),
 reel(21,7,'Two Whistles',
  'Clear the pier, drop the freight gantry and carry the crews across Radio Row.',
  'Mae holds the last note until the slowest pair of boots clears the gate.',
  105,80,8, b(55,208,3),a(92,186,2),a(56,155,1)),

 // Meridian · the last box of recordings
 reel(22,8,'Two Little Words',
  'Give the crew the ferry mic, check the roll and play the missing words.',
  'The two strips of tape fit together with barely enough room for a breath.',
  104,71,4, b(57,163,2),a(58,191,1),b(60,218,2)),
 reel(23,8,'Before the Stroke',
  'Clear the freight lane, bring down Harbor Walk and stop the bell mid-swing.',
  'The boats heard the span come down and stayed for the silence after it.',
  111,80,8, a(59,149,1),b(62,176,2),b(63,193,3)),
 reel(24,8,'Leave It Rolling',
  'Trace the pipe knocks, cut both rooftop relays and bring down three roofs.',
  'Ivo left a little air at the end of the reel, just long enough to knock back.',
  109,84,11, a(95,208,2),b(61,171,1),a(96,117,0))
];

export function shift(id){
 return Number.isInteger(id)&&id>0&&id<=shifts.length?shifts[id-1]:undefined;
}
