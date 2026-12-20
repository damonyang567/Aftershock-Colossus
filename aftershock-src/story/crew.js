// One rail hand per envelope. The voices are old calls, never a new
// broadcast. The item on the front is safe to show before the heist.
// The pencil note is a keepsake. The whole scene is available on a clear.
export const setTitles=[
 'Seats for Two','The Little League','Return Postage','The Spare Button',
 'Carbon Paper','The Missing Minute','Keep the Gate','The Other End'
];
const hand=(name,job,keepsake,line,ink,reply)=>({
 name,job,keepsake,line,ink,reply,voice:name.split(' ')[0]
});
export const people=[
 // A late show. Follow the ticket until the sisters are in their seats.
 hand('Ruth Bell','Signal fitter','Coffee ring',
  'Ivo, wake up. Those taps are the girls asking if we saved them seats.',
  'Ruth can tell a loose wire from a beetle by ear.',
  'Both seats saved.'),
 hand('Dev Shah','Parcel clerk','Library card',
  'I hid two tickets in Practical Welding. Kit, you owe the library a nickel.',
  'Dev paid the fine and kept the receipt as a bookmark.',
  'Put it on my card.'),
 hand('Frank Soto','Ticket punch','Paper moon',
  'I clipped a moon in each one. That gets you back in after the picture starts.',
  'Frank cut the first punch from his mother’s biscuit tin.',
  'Come on through.'),

 // A bowling league gets its own night on air.
 hand('Betty Cole','Points operator','Bowling pencil',
  'June put my shoe size on the scorecard. First time I ever beat my husband.',
  'Betty keeps a left-handed pencil for visiting teams.',
  'Rack them again.'),
 hand('Omar Lake','Pump mechanic','Wet scorecard',
  'The scores washed off, Betty. I can still read the dents if I shut one eye.',
  'Omar repairs reading glasses with the wire from bread bags.',
  'Got every score.'),
 hand('Winnie Park','Lineside electrician','Bent aerial',
  'Attention, Sweet Hollow. By a quarter of a shoe, the cup goes to Betty Cole.',
  'Winnie made the cup from a lamp and two brass drawer pulls.',
  'Betty still leads.'),

 // A letter leaves the dam and gets wet on the way.
 hand('Bo Finch','Gate watch','Pencil arrow',
  'I drew the way home on the envelope. Start on the left, facing out to sea.',
  'Bo draws the same little dog beside every front door.',
  'Left as you face the sea.'),
 hand('Alma Reis','Ferry deckhand','Brass mouthpiece',
  'Bo, your letter just passed us on the inside. I gave it a toot for luck.',
  'Alma tunes the horn to the first note of her wedding song.',
  'Fair wind, little letter.'),
 hand('Len Moss','Mail sorter','Tide mark',
  'Delivered to the café, still sealed. The dog on the map came out blue.',
  'Len dries the post in the warm drawer under the bread oven.',
  'Safe and dry.'),

 // A button goes overboard, then into the orchestra.
 hand('Nell Ford','Carriage attendant','Coat button',
  'June won a pocketful of buttons. I sewed one on and lost it down the drain.',
  'Nell keeps every odd button sorted by the sound it makes in a jar.',
  'One spare left.'),
 hand('Pavel Marku','Bilge fitter','Drain key',
  'Found it in the pump, Nell. A little pearl thing, tapping four to the bar.',
  'Pavel keeps time on the pipes with a rubber-handled spanner.',
  'Four to the bar.'),
 hand('Cleo Grant','Brake inspector','Piano wire',
  'That tap is on the tape. I played along till June put her hand on the keys.',
  'Cleo learned piano on a keyboard her brother drew on their table.',
  'I know the tune.'),

 // Two receipts survive a long night at the Sail Club.
 hand('Dora Wu','Linen porter','Room key',
  'The band got a bill for three rooms. All six of them slept on my laundry cart.',
  'Dora folds a towel into a swan in eleven seconds flat.',
  'Six on the cart.'),
 hand('Vic Flores','Booking clerk','Carbon slip',
  'I found a second bill, Dora. They even charged the drummer twice for ice.',
  'Vic saves the carbon sheets to draw portraits of the regulars.',
  'Kept both copies.'),
 hand('Salma Noor','Freight photographer','Strip of film',
  'Hold those slips up to the light. I can get both numbers in the same shot.',
  'Salma signs the back of every photograph with the weather.',
  'Hold it there.'),

 // A minute bought on a loading clock can mean the last worker gets paid.
 hand('Gus Reed','Crane operator','White paint',
  'See the white mark on my chain? One swing from there to the end of the shift.',
  'Gus uses the same white paint to mark his daughter’s height.',
  'Mind the swing.'),
 hand('Ada Price','Station clock keeper','Watch key',
  'Hold that swing, Gus. Somebody wound us a minute fast and I want it back.',
  'Ada keeps a dozen watches and trusts the kettle most.',
  'Right on time.'),
 hand('Tomas Vale','Pay clerk','Bus fare',
  'That minute got the last three envelopes signed. Save me a seat on the bus.',
  'Tomas carries the exact fare for anyone who comes up short.',
  'I’ve got your fare.'),

 // The name Voss has to say, and the people on either side of it.
 hand('Jo Pike','West crane crew','Jukebox token',
  'That skip in B-six? My boy squeezed a whole “Hi, Dad” in there.',
  'Jo polished the bell of his tuba so his boy could see himself inside.',
  'Hi, son.'),
 hand('Mae Cruz','Night freight','Time card',
  'Voss finally said my name. Jo, let your boy hear how a boss says please.',
  'Mae sewed her number into both gloves in case she lent one out.',
  'Mae Cruz, night freight.'),
 hand('Ellis Ray','East flood patrol','Yellow shirt',
  'That’s Mae whistling. She waits for the last pair of boots. Those are mine.',
  'Ellis hangs his shirt out to dry where the next boat can see it.',
  'Last pair through.'),

 // Studio logs. June's answer is an old sound check, safe for any ending.
 hand('Bea Quinn','Wire recorder','Grease pencil',
  'There’s a breath in both takes. Line those up and you can hear the missing words.',
  'Bea marks a good take with a tiny drawing of an ear.',
  'Both takes lined up.'),
 hand('Art Vega','Bell mechanic','Felt pad',
  'I’ve got the hammer wrapped in my coat. Try your pipe again, June.',
  'Art mends the lining every winter in a different color.',
  'The bell’s quiet.'),
 hand('June','Emergency radio','Copper pipe',
  'Kit, I could hear you before the third knock. I just liked hearing all three.',
  'June marked the spot on the pipe with a little star over the i in Kit.',
  'I’m here, Kit.')
];
export const station=['Ivo','Night Dispatch, on the air from Meridian. You’re listening to the people who kept it running.'];
export const archiveLine=(person,reply=false)=>[person.voice,reply?person.reply:person.line];
