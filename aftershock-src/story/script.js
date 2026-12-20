// Each job has four independent cues. Open on entry, turn on the action,
// close at the result, tape only if found. The fifth is a replay pickup.
// June is always on tape. Mae is on a boat and answers in the last two acts.
export const acts = [
  "THE WRONG BUILDING", "HOUSE CALLS", "HIGH WATER", "ALL HANDS",
  "THE GOOD LIFE", "MONEY TRAIN", "OPEN CHANNEL", "THREE KNOCKS"
];

const j = line => ["June", line];
const i = line => ["Ivo", line];
const k = line => ["Kit", line];
const v = line => ["Voss", line];
const m = line => ["Mae", line];

const reel = {
  // 1 · Meridian. A dead circuit comes back.
  1: [
    v("All yours, Kit. I counted twice. There's nobody here."),
    j("Kit. If you can hear me, you hit the wrong building."),
    k("Ivo. That's my sister. We buried her in February."),
    j("I wired the recorder to the hotel sign. Figured you'd get around to it."),
    v("Bellweather clearance. Empty hotel. Take the shot, Kit.")
  ],
  2: [
    i("Night Dispatch. I hear her too, Kit. It's a tape."),
    j("Remember how we talked through the pipes? Try it on the silos."),
    k("Three knocks for “I'm here.” I used to do it when I was scared."),
    j("You'd knock once for yes, twice for no. Three times, I'd come sit with you."),
    i("Three big tin cans. Quite a telephone you've got there.")
  ],
  3: [
    i("Somebody knocked back. Firehouse radio picked it up."),
    k("The old walnut set. June took a whole night to sand this thing."),
    j("Kit, before you clear a block, check who they counted out."),
    j("Two coats of varnish. Ivo set a hot cup on it between coats."),
    i("Ladder Seventeen. Upstairs. Look for the coffee ring.")
  ],
  4: [
    v("Survey House is empty. Spare us a little power for the sirens."),
    i("There's a second wire on the siren feed. Listen when the power drops."),
    j("Bellweather gets a bonus for an empty coast. Their count is zero."),
    j("They put a little gold star by the zero. Somebody had to print that."),
    k("You want half a blackout? Pick a half.")
  ],
  5: [
    i("A freight order just came off that wire. You'll need a way in."),
    k("Think they'll take a delivery this late?"),
    i("Transfer approved. One trainload of gold. Marked CREW WAGES."),
    j("Mae at freight sings the weight of every load. The heavy ones get harmony."),
    i("Freight Depot. I believe the loading door opens inward.")
  ],
  6: [
    k("If everybody got out, who's still getting paid?"),
    i("The subway and freight line used to share a platform. Follow the transfer."),
    i("Found your train. If it clears the red pier, we lose the paper trail."),
    j("A man in the booth still punches my ticket into a tiny moon."),
    i("Last local to Meridian Square. Please mind the explosives.")
  ],
  7: [
    i("Driverless freight train. Get it off the rails before it leaves town."),
    v("That money has somewhere to be, Kit. So do you."),
    k("No payroll. It's a decoy. Just a Lyric ticket with my name on it."),
    j("We'd put pennies on these rails. Kit kept one so flat it cut a pocket."),
    i("Red pier. One express coming through. No passengers, no stops.")
  ],
  8: [
    k("Two seats at the Lyric. June used to take me here on payday."),
    i("She marked a spot on the map at the arcade. Go see."),
    j("Go home, Kit. Number 24. My spare set's in the garage."),
    j("We always stayed through the credits. Somebody worked on all those names."),
    k("One adult, one child. She got away with that till I was nineteen.")
  ],

  // 2 · Sweet Hollow. A whole street on the same circuit.
  9: [
    k("Number 24. Same porch light. Same white wagon that never starts."),
    i("That lamp's blinking in time with your radio."),
    j("I put the whole block on backup. You can talk through the porch lights."),
    j("Dad kept the spare key in the gas cap. There was room. Never any gas."),
    k("Been a while since I came home through the garage.")
  ],
  10: [
    j("The neighbors asked me to fix their TV. I gave them a storm channel."),
    i("It's picking up a call from offshore. Let me turn it up."),
    k("That's somebody counting heads. I keep hearing twenty-three."),
    j("Channel six is weather. Seven's a dog that knows how to ring a bell."),
    i("Try the aerial. Those rabbit ears can hear halfway to the lighthouse.")
  ],
  11: [
    i("Pump Seven keeps a spare log in the radio room. For fires."),
    k("February. Night shift. Whole page has been washed clean."),
    i("Hold it to the light. The pen went through. Twenty-three names."),
    j("Ivo presses so hard with a pen you can read tomorrow through the desk."),
    i("Find the log. Green cover, two elastic bands, smells like a basement.")
  ],
  12: [
    i("Company Four used that bell when the trucks were out."),
    j("If my set goes quiet, try the fire band. Mae's always listening."),
    k("Three knocks, then a cough. Somebody heard those silos."),
    j("Mae says she doesn't smoke. Fine. The matches are for birthday cakes."),
    i("Company Four. Their bell once got us a noise complaint from the airport.")
  ],
  13: [
    i("Here's the bandstand. Broadcast a roll call. I'll give you the names."),
    k("Mae Cruz. Ellis Ray. Jo Pike. Anybody out there?"),
    i("Jo Pike. God. I told his little boy his dad was on the first boat."),
    j("Jo plays tuba in the park. His kid sits right under the big end."),
    k("I've never been good with a microphone. You do the introduction.")
  ],
  14: [
    i("They filmed every boarding last winter. There's a print at the cinema."),
    k("That's Jo in the picture. Look at his watch. The boats left an hour ago."),
    i("I lied to their families. Wait. There's a bank slip spliced into the film."),
    j("I shot an extra reel for the families. Jo waved so hard he lost his glove."),
    i("You can skip the previews. I know how this one ends.")
  ],
  15: [
    j("The railway kept a passenger list in a deposit box. Paid up for a year."),
    k("Twenty-three rail hands. All transferred to flood duty at Crown Dam."),
    i("Same crew's on duty tonight. Nobody told them the wave's coming early."),
    j("Under occupation Mae put down “professional worrier.” Bank let it stand."),
    k("I've never been inside a bank after closing. Officially.")
  ],
  16: [
    i("That tower can still reach the dam. I wrote us a weather bulletin."),
    k("Put the paper down, Ivo. Just tell them what you saw."),
    i("Crown Dam, it's Ivo. The wave's early. I got your count wrong. Call me back."),
    j("On his first night he read the forecast straight through a small earthquake."),
    i("Stand by, Crown Dam. Sweet Hollow's got something to say.")
  ],

  // 3 · Riptide. The tide is early.
  17: [
    i("Crown Dam. The west watch left a recorder running."),
    k("Somebody's wired the levees to blow all at once."),
    j("Check the market. A second firing line runs right under the fruit stalls."),
    j("West watch traded me four oranges for a dry pair of socks. I came out ahead."),
    k("Whole sea on one side. One little switch on the other.")
  ],
  18: [
    k("There's the second wire. Runs uphill. Who gets the switch?"),
    i("Villa on the hill. Bellweather rents it for a dollar a year."),
    v("Opening every gate together keeps the upper roads dry. We have a plan."),
    j("The pear man puts in a bruised one for me to eat on the way."),
    i("Fruit market to the villa. Follow the expensive end of the wire.")
  ],
  19: [
    i("Dump it all and the high line goes under. Give the water a side street."),
    k("There's a channel behind the lemon shop. I can send it through there."),
    i("Water's taking the cut. We've bought the high line a few more minutes."),
    j("There's a flood mark here taller than me. I went back in boots to check."),
    k("Let's see what happens when the river gets a vote.")
  ],
  20: [
    i("Those gondolas carry our signal across the valley. Check the high line."),
    k("I can hear the evacuation ferries. They're holding out at sea."),
    i("They're waiting for an all-clear. With this wave coming, nobody gives it."),
    j("Kit, if you ever propose to anyone up here, do it before the big dip."),
    i("Cable cars are empty. Our call's the only thing riding up.")
  ],
  21: [
    i("Red Span's catching wreckage. If it dams up, we lose the high line."),
    k("No traffic on the bridge. Let's get it out of the river's way."),
    i("The line held. Something just broke in on the emergency band."),
    j("The bridge sings in a crosswind. Hear that low note under my voice?"),
    k("They named a bridge after a color and still painted it twice.")
  ],
  22: [
    j("All clear. Return to harbor."),
    k("That's June. Someone's telling the ferries to come in with her voice."),
    i("It's repeating off the bell tower. Get me a marine radio."),
    j("I used to set my watch by that bell. Then I met the man who sets the bell."),
    i("Santa Lucia. Listen between the bells. It comes around every few seconds.")
  ],
  23: [
    k("Empty yacht. Fancy radio. Let's hear what the captains hear."),
    v("A steady voice keeps the boats in order. They know hers."),
    i("It's coming from East Light. The ferries are lining up to come in."),
    j("On Solstice they play the horn in tune with the band on the pier."),
    i("Try the yacht. Its drinks cabinet has better reception than I do.")
  ],
  24: [
    i("Kill the beacon. I need the second it goes quiet to trace the caller."),
    k("I can still hear her under it. Same five words. Same little breath."),
    i("Odyssey. Empty liner off the point. The signal's bouncing off her decks."),
    j("If you hear yourself coming back over the water, count the seconds."),
    k("One lighthouse down and I'll still hear my sister in my sleep.")
  ],

  // 4 · Odyssey. A distress call with the middle cut out.
  25: [
    i("Welcome aboard the Odyssey. Passenger count zero. I checked personally."),
    k("Someone turned the pool deck into a muster station last winter."),
    i("Tender Seven. That's the boat they sent for the rail crew."),
    j("Liner's got six pools and one working hot shower. I shall be in it."),
    k("Always wanted this ship to myself. I had different weather in mind.")
  ],
  26: [
    i("Tender Seven used the vehicle deck. Check what went aboard with it."),
    k("Sports car. Sports car. Sports car. One firehouse radio crate."),
    i("Freight receipt says the log went into the casino vault. Naturally."),
    j("Somebody's car alarm has been going for six days. Listen. It's tired."),
    i("I can offer you a lift as far as the lift.")
  ],
  27: [
    k("I recognize this floor. June sent me a photo of her shoes on it."),
    i("Under the red diamond. That's where the captain banked the ship's log."),
    k("It says Tender Seven launched empty. Where did those people go?"),
    j("I lost two gold coins at this table. Both chocolate."),
    i("House rules. No flash photography. Nothing in here about charges.")
  ],
  28: [
    i("They sealed the lounge after the winter collapse. Watch the waterline."),
    k("Twenty-three sets of initials scratched in the rail."),
    j("If they close the stairs on you, the music hall goes all the way up."),
    j("Hear that whale? No, that's Mae dragging a chair across the deck above us."),
    k("Guess I'm finding out what they mean by a wet bar.")
  ],
  29: [
    i("Pumps are down. Bring them back before we lose the radio room."),
    k("There's a wire around the valve. Somebody wanted this deck flooded."),
    i("The pumps caught. I've got a signal under the piano in the atrium."),
    j("Record the motors when they're healthy. You'll hear which one's gone sick."),
    i("Engine room. The part of the cruise they leave off the postcards.")
  ],
  30: [
    k("June hid tapes wherever the sound was good. This room'll do."),
    j("February twelfth. I can see them from here. I'm going back."),
    k("That's the day she died. That breath. It's on the all-clear."),
    j("I played one chord on the grand. The tuning man asked me to leave."),
    i("The atrium's all glass. Even the elevators want you to see this.")
  ],
  31: [
    i("The bridge keeps a paper chart. Lay the ferry route over tonight's tide."),
    k("They'll meet the wave right between the piers. Nowhere to turn."),
    v("In open water every captain picks a course. In port I can keep them together."),
    j("I took a red pencil to their chart. The sea gets wider every year."),
    k("I'd like a word with whoever drew this nice straight line through a storm.")
  ],
  32: [
    i("The ship's repeating that order. Get both radios off the air."),
    k("There. Under June's voice. A station break for the Sail Club."),
    i("Miami. Somebody checked out the original tape on a hotel room key."),
    j("Keep the mistakes when you make a copy. That's how you can prove it's yours."),
    i("Two radios. Same lie in stereo.")
  ],

  // 5 · Miami. Two sets of accounts and one familiar hand.
  33: [
    i("Sail Club. West desk has the guest book, if you can persuade the glass."),
    k("June checked in for a week in March. Neat trick. She was dead."),
    i("Twenty-three more rooms, same dates. Billed to coastal relief."),
    j("I asked the rate here. Then I asked which part of the hotel that bought."),
    k("Two towers, both called the Sail Club. Must be fun ordering in.")
  ],
  34: [
    i("The towers got paid as lifeboats. Let's see what floats."),
    k("They built a swimming pool with the rescue money."),
    v("We housed a thousand people that winter. I remember every night of it."),
    j("First time I looked up and saw wet feet walking across the sky, I waved."),
    k("A swimming pool with a view. Going to improve the view.")
  ],
  35: [
    j("The band at the Sail Club tapes every set. Even the speeches."),
    v("A toast to our partners. Every room sold. Every berth accounted for."),
    i("That was the pitch. They sold it to the whole coast at the cinema."),
    j("The drummer knows four endings to each song. Tonight we got them all."),
    i("Check for a live mic. The house band had one in a rubber chicken.")
  ],
  36: [
    k("This is where I gave them a week's pay. Right after the film."),
    i("It's the relief appeal. Freeze it there, on the two bank logos."),
    k("Same boats, same passengers. They raised the money twice."),
    j("I kept our ticket stubs. They smell like popcorn even in the freezer."),
    i("Starlight Cinema. Drive right in. You won't be disturbing the audience.")
  ],
  37: [
    i("Two banks. Open the books together before one can warn the other."),
    k("One account paid for twenty-three seats. The other claimed zero riders."),
    i("Bellweather kept the fares and the clearance bonus. Somebody signed off."),
    j("The bank sent a fountain pen for my loyalty. It only writes downhill."),
    k("I'd like to make two withdrawals. At exactly the same time.")
  ],
  38: [
    i("The studio filmed the signing. Read the name at the bottom."),
    k("Mine. I signed a blank order so they'd send a boat for June."),
    v("I sent her a launch, Kit. They assured me it had enough in reserve."),
    j("My little sister signs with a star over the i. Even on a parking ticket."),
    i("I can read the signature from here, Kit. Take a minute if you need it.")
  ],
  39: [
    k("The tank was empty. Where'd the fuel go, Voss?"),
    i("Right into the club yachts. I found the pump slips."),
    k("There's more on the slip. They shipped the rest of the money by freight."),
    j("The night clerk calls a tank of diesel a full house. He's here till dawn."),
    k("I can smell the answer from the end of the pier.")
  ],
  40: [
    i("Port Miami. Get me a shipping label off that last consignment."),
    k("Gold to Meridian. They used the same train number as the decoy."),
    i("They can fake a name on a form. Tough to fake a ton on a dock scale."),
    j("Every box here says THIS END UP. Except the one full of arrows."),
    i("You know what I miss? A nice legible postcard.")
  ],

  // 6 · Meridian. A heist for the names inside the lid.
  41: [
    i("North Pier. Customs keeps the import weights in the shed."),
    k("Same box went out empty. Came back too heavy for the scale."),
    i("Follow it to the bottom of the stack. They built a wall over it."),
    j("You can tell what's in a crate by the sound the men make lifting it."),
    k("They asked if I had anything to declare. I gave them your number.")
  ],
  42: [
    k("I pull the bottom out and the rest will come to me."),
    i("There. A shipping tag with a crew number. Zero on the books again."),
    k("That's Mae's number. Bellweather put her wages in a box and buried it."),
    j("Mae stitched her number inside both gloves. Most of it wore off the right."),
    i("Easy with the top one. It says FRAGILE in seven languages.")
  ],
  43: [
    i("I can get on freight dispatch while their line's down. Give me one swing."),
    k("You're on, Ivo. Make it count."),
    i("Night crew, this is Dispatch. I have your names. Tell me where you are."),
    j("The crane driver's blind on one side. He hung a shaving mirror up there."),
    k("Ever used a wrecking ball as a doorbell?")
  ],
  44: [
    i("Somebody keyed a mic three times. Then I heard the Exchange Bank chime."),
    k("Those are real signatures. Where did the deposits land?"),
    i("Meridian Hotel. First place we hit. You were meant to bury the safe."),
    j("Bank chimes in E flat. That's what Jo says, anyway. He'd know."),
    k("I want a look at those checks before they bounce again.")
  ],
  45: [
    k("Now I know what June meant by the wrong building."),
    i("The safe's above the old canopy. See if you can get it down to street level."),
    k("One payroll key. One train schedule. The times don't match the station clock."),
    j("From this window I watched Kit park a ten-ton truck in one try. I clapped."),
    i("Hotel desk says they don't offer this particular service.")
  ],
  46: [
    i("Check the clock. Bellweather moved the clearance up a full hour."),
    v("Last winter one captain panicked. Three boats tried to dock at once."),
    k("So you gave the order early. Your train's leaving early too."),
    j("Station time runs a minute fast. I swear they split the fares with the taxis."),
    k("I need a minute, Ivo. Preferably the one they stole.")
  ],
  47: [
    i("Here comes the gold. Empty cab. This time get a look inside a case."),
    k("Twenty-three pay envelopes. Wait. There's another one under the lining."),
    i("June. Number twenty-four. She's left you a claim ticket for Ladder Seventeen."),
    j("Payday. We pass the first envelope down the line and everybody signs it."),
    k("Nobody touch the gold till I've counted the envelopes.")
  ],
  48: [
    k("Firehouse kept the original tape. Ivo, stay on with me."),
    j("I went back for the night shift. Twenty-three out. I'm holding the gate."),
    i("She stayed at that wheel till the last boat cleared. Let me call them, Kit."),
    j("If the tape runs out, turn it over. I never could say things just once."),
    i("I'm here. I'll play it all the way through this time.")
  ],

  // 7 · Each district answers in its own way. The voices are live.
  49: [
    i("We're back in the Hollow. One flash for every boat that hears us."),
    k("Two lights on this side. One across the street. Somebody's there."),
    m("Mae Cruz, night freight. Been knocking back since the silos. Who's this?"),
    j("When Mae laughs, the needle pins so hard I have to tap it loose."),
    k("I know this street in the dark. I've delivered every paper on it.")
  ],
  50: [
    k("It's Kit. June's little sister. Are you all on the ferries?"),
    m("Some of us. Jo's on a tug. Try the diner line. Song B-six."),
    i("Jo? It's Ivo. Your boy's here at Dispatch. I'll put him on."),
    j("B-six skips on the word forever. Been doing it for about that long."),
    i("I know that tune. Someone's calling from the jukebox.")
  ],
  51: [
    m("We need the Twin Spires. Half our boats are behind the headland."),
    k("If I get you up on the north roof, will you reach them?"),
    m("Loud and clear. Ellis has the channel. He's waving a yellow shirt."),
    j("The twins cast one shadow at noon. Great place to eat your sandwiches."),
    i("Twin Spires. I can never remember which one's the older brother.")
  ],
  52: [
    i("Out by the yachts. There's another boat trying to get through."),
    m("It's our tug. We had to tow the launch last winter. Tank was bone dry."),
    m("June got us through. She taught us your three knocks while we waited."),
    j("Mae can tie a bowline with one hand. Won't say what she does with the other."),
    k("Tell the boat I've got the yacht radio. Go ahead.")
  ],
  53: [
    i("Back at the Odyssey. A call sign's coming from the marina."),
    m("We hid our call sign in the lockers. Kept Voss off our backs for a year."),
    k("Tender Seven. Twenty-three people in a boat the log says was empty."),
    j("I'm making a list of who rode with whom. Ink's running, so I'm saying it too."),
    k("Last time I was here, that boat was a line in a book.")
  ],
  54: [
    v("The helipad's on our emergency circuit. Please keep this frequency clear."),
    m("Mr. Voss. You signed my time card for eleven years. Say my name."),
    v("Mae Cruz. Night freight. I thought you were still on the inland run."),
    j("Helicopter's so loud you can say anything. I told Mae I wanted to sing."),
    i("That chopper's parked. Its radio's still stepping all over us.")
  ],
  55: [
    m("Ocean Rescue Nine. Someone's got a beach set working at the end of the pier."),
    i("I've got the wave report. The harbor gauge just went off the chart."),
    v("Send me the reading again. Please. That can't be the height."),
    j("There's a red line up the side of the rescue chair. That's last year's sea."),
    k("I can hear the surf through two different radios.")
  ],
  56: [
    i("Miami can get us straight through to Meridian. Take the old station back."),
    k("This is Kit. If you can hear me, give me three."),
    m("Hear that? Twenty-three of us. Point your aerial at the ferry clock."),
    j("Radio Row used to take requests. Once I got a whole hour of train whistles."),
    i("There'll be a second of dead air, Kit. Put your voice in it.")
  ],

  // 8 · Meridian. Cut the recorded order. Keep the studio.
  57: [
    i("East Ferry. Stop that clock before it posts the order to turn back."),
    k("Here's the sailing board. Return to port on the harbor bell."),
    v("I set it to repeat till every boat came in. I can't call it off from here."),
    j("Ticket man says the clock's waterproof. That's an odd thing to boast about."),
    k("First time I've ever wanted to miss a ferry.")
  ],
  58: [
    m("Put us on the walnut radio. I'll read the names. You check the coats."),
    i("Jo Pike. Ellis Ray. Mae Cruz. That's the last hook on the wall."),
    k("Twenty-three here. Leave the set on for the one who got you out."),
    j("I left a peppermint in the sleeve of every coat. Kit got two."),
    i("I kept the log open all winter. I've still got the pen.")
  ],
  59: [
    m("Look for the box marked BAY. That's how their spare radios got in."),
    k("Same number as the gold freight. They shipped the whole thing together."),
    i("Two feeds inside Relay Tower. One for her voice. One for the words they cut."),
    j("I put a white stripe on every radio we paid for. Check the handles."),
    m("Kit, I'll read you the box number from memory if I have to.")
  ],
  60: [
    i("Here's the edit. Listen to what she said before they cut it."),
    j("All clear. Do not return to harbor."),
    k("You took out two words, Voss. Two words and they sail straight into it."),
    j("Leave a breath before each take. Gives the next person room to speak."),
    k("Play both desks together. I want him to hear it too.")
  ],
  61: [
    v("The signs on the roofs. That's where I put the spare transmitters."),
    k("You could've told us sooner."),
    v("I could have. The line goes across the bridge. I'll stay with you."),
    j("Up here at night you can read the movie title on the clouds."),
    i("One of these ads is broadcasting to ships. The other one's selling trousers.")
  ],
  62: [
    i("Harbor Walk. Bring the span down and the bell loses its backup."),
    m("Kit, we can see you from the boats. Little spark up in the rain."),
    k("I can see you too. Twenty-three's a lot more than it sounds like."),
    j("My little sister's first bridge job. She walked me across it six times."),
    m("When that span goes, we'll be listening for the bell.")
  ],
  63: [
    v("If the harbor bell rings once, every captain will turn for home."),
    k("You counted twice, remember? You said there was nobody here."),
    v("I know. I'll say it on the record. The false feed's in the east wing."),
    j("From our kitchen the big bell sounds like a spoon against a cup."),
    i("One bell, Kit. I need you to make sure we don't hear it.")
  ],
  64: [
    i("Cut the east feed. Keep the west studio alive. You're going on the air."),
    k("All ferries, hold offshore. Wave in the harbor. Stay out till I call you home."),
    m("We're clear, Kit. Every last boat. June left a tape by your chair."),
    j("The studio chair squeaks if you lean back. I kept it. Sounds like home."),
    k("Three knocks, June. I'm here.")
  ],
};

// The next job commits to the chosen entrance. Later scenes remember what
// came through it. An alternate opening never changes an objective or a tape.
function second(book, id) {
  return book?.choices?.[id] === 2;
}
// Count completed objectives, separately for each entrance. These moments
// depend on a specific sound, sight or pickup, rather than elapsed time.
const turnAt = {
  1:[1,1], 3:[1,1], 4:[1,1], 8:[4,2], 9:[1,1], 10:[2,1], 11:[2,4],
  12:[3,2], 13:[5,4], 14:[2,2], 15:[5,4], 20:[4,3], 23:[3,4], 24:[5,1],
  25:[2,3], 28:[4,2], 30:[4,2], 31:[3,5], 32:[4,1], 33:[3,4],
  35:[1,2], 36:[3,5], 37:[5,5], 38:[1,1], 40:[6,6], 41:[5,6], 42:[5,5],
  43:[2,2], 44:[6,5], 45:[1,2], 47:[4,5], 48:[8,8], 49:[2,6], 50:[4,5], 52:[3,3], 55:[2,2],
  56:[5,5], 57:[3,3], 58:[3,5], 60:[5,5], 62:[4,6], 63:[5,6], 64:[8,5]
};
export function scriptFor(id, book, variant = 0, route) {
  const scene = reel[id] || sides[id];
  if (!scene) return null;
  const [first, beat, end, tape, pickup] = scene;
  const routeChoice = 8 * (id > 64 ? Math.floor((id - 65) / 4) : Math.floor((id - 1) / 8));
  const alt = route == null ? second(book, routeChoice) : !!route;
  let open = variant ? pickup : first;
  let turn = beat;
  let close = end;
  switch (id) {
    case 9:
      if (alt) turn = i("Let the wagon be. June ran the porch lights off its battery.");
      break;
    case 13:
      if (!variant && second(book, 8)) open = i("The wagon's picking us up. Give the neighborhood a roll call.");
      break;
    case 17:
      if (!variant && alt) open = i("East watch took your warning. They left a tape by the floodlights.");
      break;
    case 20:
      if (second(book, 16)) turn = k("East patrol's got the ferries on the line. They're holding out at sea.");
      break;
    case 22:
      // Keep the exact recording audible even if the second opening is in use.
      if (variant) {
        turn = first;
        close = beat;
      }
      break;
    case 25:
      if (alt) turn = k("Got the muster sheet. Twenty-three pencil marks, all by one boat.");
      break;
    case 33:
      if (!variant && alt) open = i("East lobby. The night clerk kept her own copy under the desk.");
      break;
    case 37:
      if (second(book, 32)) close = i("The clerk circled the clearance bonus. We need the signature below it.");
      break;
    case 41:
      if (!variant && alt) open = i("North Pier. Get the export book. We need the weight it left at.");
      break;
    case 44:
      if (!variant && second(book, 40)) open = i("Export book says the bank shipped the empty crate. Try the night deposit.");
      break;
    case 49:
      if (alt) turn = k("Porches all the way down the street. Every single one just lit up.");
      break;
    case 51:
      if (second(book, 16)) close = m("East watch heard you. Ellis is waving a yellow shirt from the tug.");
      break;
    case 53:
      if (second(book, 24)) close = k("The name on the tally matches. Tender Seven carried all twenty-three.");
      break;
    case 56:
      if (!variant && second(book, 48)) open = i("The porch lights got us to Miami. Get on Radio Row and take us home.");
      break;
    case 57:
      if (!variant && alt) open = m("Parcels window, Kit. We used to sign on there. I'll talk you in.");
      break;
    case 62:
      if (second(book, 56)) turn = m("You're still on the crew line. We can see you from the water, Kit.");
      break;
  }
  const cues = {open, turn, close, tape};
  if (turnAt[id]) cues.turnAfter = turnAt[id][alt ? 1 : 0];
  // These exchanges remain legible when a fast finish outpaces the radio.
  // The two takes at the second desk use the original, unmodified recordings.
  if (id === 48) cues.exchange = [turn, close];
  if (id === 60) cues.exchange = [reel[22][0], turn];
  if (id === 64) cues.exchange = [close, crossroads(64, book).options[1].reply];
  if (cues.exchange) {
    const [a,b] = cues.exchange;
    cues.recap = id === 60
      ? "Broadcast · " + a[1] + "\nJune's tape · " + b[1].replace("Do not", "DO NOT")
      : a[0] + " · " + a[1] + "\n" + b[0] + " · " + b[1];
  }
  return cues;
}

function countTapes(book) {
  let n = 0;
  for (let id = 1; id <= 96; id++) if (book?.intel?.[id] === 1) n++;
  return n;
}
function onEveryPorch(book) {
  return second(book, 48) && countTapes(book) >= 8;
}
function fork(question, detail, a, noteA, replyA, b, noteB, replyB) {
  return {question, detail, options:[
    {label:a, note:noteA, reply:replyA}, {label:b, note:noteB, reply:replyB}
  ]};
}

export function crossroads(id, book) {
  switch (id) {
    case 8:
      return fork("How do we get into June's garage?", "June's coat is still on the back seat.",
        "Use the family wagon", "Risk her coat in the crash.",
        k("That wagon's got one good trip left in it."),
        "Spare it. Rig the wall.", "Keep the car and her coat.",
        k("Leave the car. It's still got her coat in the back."));
    case 16:
      return fork("Who gets the first warning?", "There's time for one call before the line drops.",
        "West crane crew", "Get Jo down from the crane.",
        i("West watch, get off the crane. We'll take it from here."),
        "East flood patrol", "Call Ellis off the flood wall.",
        i("East watch, pull your patrol back. Leave a light for Kit."));
    case 24:
      return fork("What do we save on the Odyssey?", "The first rush of water will carry one clue overboard.",
        "Follow the life ring", "Identify the rescue boat.",
        k("Read me the number when it goes over the rail."),
        "Keep the tally on deck", "Save the crew's own count.",
        k("I'll cut the rail first. Catch the list before it washes away."));
    case 32:
      return fork("Whose copy do you trust?", "Voss can trace a missing staff copy to the night clerk.",
        "West guest register", "See who booked the rooms.",
        k("If they put a name on a room, it'll be in the guest book."),
        "East staff copy", "Risk her job for the real figures.",
        k("I'd like to see what the night clerk kept for herself."));
    case 40:
      return fork("Which dock book comes first?", "Mae needs her back pay and the name behind the theft.",
        "Check imports", "Prove whose pay was stolen.",
        i("I'll check the weight coming in. Get me the customs copy."),
        "Trace exports", "Find who sent the empty box.",
        i("Let's see who shipped out an empty box in the first place."));
    case 48: {
      const n = countTapes(book);
      return fork("How do we call the night shift?", "With 8 tapes, the crew can keep a public station on air.",
        "Mail van radio", "Keep the crew's names private.",
        i("Just the crew on the postal band. Nobody has to give a public name."),
        "Open the porch relay", n + (n === 1 ? " tape" : " tapes") +
          (n >= 8 ? " saved · Station ready" : " saved · " + (8-n) + " to go"),
        i("Every house on the line. Bring eight tapes and we can keep it open."));
    }
    case 56:
      return fork("Who leads us into Meridian?", second(book, 16)
        ? "Ellis got your warning and wants his patrol heard."
        : "Jo got your warning and wants his crew heard.",
        "Stop the ferry clock", "Kit goes on the public record.",
        k("I'll take the ticket office. Tell the boats to watch the clock."),
        "Let the crew lead", "Mae speaks for the whole shift.",
        m("Leave the mic on. We'll get you in through the parcels window."));
    case 64: {
      const live = onEveryPorch(book);
      const tape = j("Kit, there's soup in the blue pot. Bring whoever's still out there.");
      return fork("Who hears June's last message?", "“" + tape[1] + "”",
        "Keep it between us", "Only Kit hears the tape.",
        i("I'll close the studio door. Take all the time you need."),
        live ? "Play it on every porch" : "Share it on the air",
        live ? "Open the crew's own station." : "Invite the whole shift to supper.",
        tape);
    }
    default: return null;
  }
}

export function epilogue(book) {
  if (!second(book, 64)) {
    const coat = second(book, 8)
      ? "Kit hangs June's coat by the door. It still smells like her."
      : "Kit hangs the wrecked wagon's keys on June's empty coat hook.";
    return {
      id:1, title:"The Blue Pot",
      text:"The boats come home. Voss admits the fraud. All 24 get paid. " +
        coat + " She sets a second bowl for Ivo.",
      last:j("Kit, there's soup in the blue pot. Bring whoever's still out there.")
    };
  }
  if (!onEveryPorch(book)) {
    const knock = second(book, 16)
      ? "Ellis is first at the door, still in his yellow shirt."
      : "Jo lifts his boy up to knock three times on Kit's door.";
    return {
      id:2, title:"Company for Supper",
      text:"The boats come home. Voss confesses on air. All 24 checks clear. " +
        knock + " By supper the whole shift has taken June up on her invitation.",
      last:m("We've got our own spoons, Kit. We could use a little help with the chairs.")
    };
  }
  const license = second(book, 56)
    ? "Mae puts her name on the license. One by one, the crew add theirs."
    : "Kit signs the license. This time she fills in every line.";
  return {
    id:3, title:"Open All Night",
    text:"The boats come home. Voss admits fraud in court. All 24 get paid. " +
      "The crew start a station on June's porch relay. " + license,
    last:k("Night Dispatch. This is Kit. Take your time. I'm here.")
  };
}

export function endingHint(book) {
  const heard = book?.endings || 0;
  if ((heard & 7) === 7) return "All three endings heard. Every voice is home.";
  if (!heard) return "Your last call decides who hears June. Keep the field tapes you find.";
  if (!(heard & 1)) return "Replay 64 and keep June's last message between the two of you.";
  if (!(heard & 4) && onEveryPorch(book)) return "Replay 64. Play June's message on every porch.";
  if (!(heard & 2)) return onEveryPorch(book)
    ? "Choose the mail van at 48, then share June's message on the air at 64."
    : "Replay 64 and share June's last message on the air.";
  const need = 8 - countTapes(book);
  if (need > 0) return "Find " + need + " more " + (need === 1 ? "tape" : "tapes") +
    (second(book, 48) ? ", then play June's message on every porch at 64." : ", open the porch relay at 48, then broadcast at 64.");
  return "Open the porch relay at 48, then play June's message on every porch at 64.";
}

// B-sides are playable memories. Everyone on these older recordings is alive.
const sides = {
  // The morning edition.
  65: [
    j("Paper round, Kit. Coffee first. Headlines while they're still hot."),
    k("Early edition says the ferry was late. Late edition says it was early."),
    j("I saved the one in the middle. It says they never sent a boat."),
    j("Our coffee man knows who works nights. Gives us yesterday's prices."),
    i("Central Coffee. Only place in town with a tomorrow paper at midnight.")
  ],
  66: [
    k("Library says I've got a book out. I've never been inside."),
    j("Look at the old borrowing cards. Most of the night shift used your name."),
    k("Who's got Practical Welding? I'm paying by the day here."),
    j("Mae borrowed a book on birds. Every page has a train time in the margin."),
    j("If you see a lady with a date stamp, let me do the talking.")
  ],
  67: [
    j("Last one across Rose Walk has to clean the lemonade tank."),
    k("You said the finish was at the fruit stand!"),
    j("That was the start. I left you flowers at the finish."),
    j("They gave Kit a free rose. She used the thorns to pick a lock."),
    k("I want the rules in writing this time, June.")
  ],
  68: [
    i("Steam Works used to blow one whistle for days and two for nights."),
    k("What's it mean when they blow both together?"),
    j("Shift's changing. For about a minute we all get to see each other."),
    j("I recorded the whistle for Dad. He misses it now that he can sleep in."),
    j("They've got two chimneys. Bet I can make them play a chord.")
  ],

  // Family rules.
  69: [
    j("House rules. Three balls, three racks. You get points for style."),
    k("You're writing my score in the box marked SHOE SIZE."),
    j("Congratulations. You've bowled a perfect seven and a half."),
    j("Dad got us matching shirts. Big pin, little pin. I still wear mine."),
    k("If I win tonight I get to write the rules.")
  ],
  70: [
    i("The clerk at Hollow Fuel left the pumps lit till the last driver got in."),
    k("Who's going to tell him he's the last driver?"),
    j("We did. Took four of us to push his car out of the lot."),
    j("His little price board says FREE AIR like it's a limited offer."),
    j("Night shift at the pumps. One final customer and we can close.")
  ],
  71: [
    k("Country club clock says we're late. We ran all the way."),
    j("Compare it with the one at the estate. They set it fast to close early."),
    k("Nine minutes. That's how long they owe us in the pool."),
    j("We got in on a guest pass. The guest was a retired greyhound."),
    i("Time check from Sweet Hollow. Depends which side of the fence you're on.")
  ],
  72: [
    j("Flood drill. Get the ring through the hoop. You're the captain today."),
    j("Permission to abandon the pool, Captain?"),
    k("Granted. Please collect your little sister on the way out."),
    j("Kit wore her life jacket in the bath for a month. Very good drill."),
    k("I'm only playing if I get to be captain.")
  ],

  // Riptide, before the waters rose.
  73: [
    i("First day at the dam. They told us to count the gates from the left."),
    k("My left or the river's left?"),
    j("That's why we practiced on a model. Go and get the mop."),
    j("I kept my first hard hat. It's a lovely bowl for pears."),
    k("Five gates. Ten boots. Whole lot of wet socks.")
  ],
  74: [
    j("Letters in the post office cellar. Bottles in the wine shop cellar."),
    k("If they end up in the same place, I can do the whole mail run by sea."),
    j("One message in a bottle, delivered by hand. You forgot the stamp."),
    j("First letter I got out here was from Kit. It just said “Duck.”"),
    i("At the sound of the splash, the mail will be on its way.")
  ],
  75: [
    i("Demolition day at the Twin Spires. You're closing the show, Kit."),
    j("I told the judges you could drop the link without losing a flowerpot."),
    k("Second prize. One enormous geranium. Slightly chipped."),
    j("They planted the roof garden in old boots. One of them still fit me."),
    j("The judges are listening. Try to sound like you've done this before.")
  ],
  76: [
    j("They say three empty boats race here every foggy morning."),
    k("Two sails. I only see two. Where's the third one?"),
    i("Congratulations, skipper. You're on it."),
    j("The judge fires the starting gun from bed. He's ninety in May."),
    i("Today's field includes two ghosts and one very nervous guest.")
  ],

  // The liner's crew have a day off.
  77: [
    j("Last day before we sail. I'll race you to the top of the slides."),
    k("You're supposed to start at the top and finish at the bottom."),
    j("That's what makes it a race, Kit. Otherwise it's just falling."),
    j("They put a NO RUNNING sign on the stairs. Mae read it as a challenge."),
    k("Orange is mine. You get blue. Try to keep all your shoes this time.")
  ],
  78: [
    j("Put my whole stake on the old family number."),
    k("You put a coat button on zero."),
    j("And now I've got enough buttons to finish the coat."),
    j("I keep one chip in my shoe. Every step I take sounds expensive."),
    i("Place your bets. No refunds for those who bring their own wheel.")
  ],
  79: [
    v("Engine drill. Get from the intake to the pumps before your socks get wet."),
    k("I can hear June laughing from the other end of the ship."),
    j("I started in flippers. Nobody said I couldn't."),
    j("Grease pencil writes underwater. Terrible for signing your pay slip."),
    j("New drill record's a minute flat. I shall be timing you quite unfairly.")
  ],
  80: [
    i("We lost an hour on the night watch. Anyone seen it?"),
    k("Across the time zone line. Turn the ship around and you can have it back."),
    j("We did. He spent the whole hour asleep."),
    j("The night orders say to wake the captain quietly. Ideas welcome."),
    k("The captain's asked for the short version of the sinking drill.")
  ],

  // Four views from above the storm line.
  81: [
    j("Pressure test. I'll count down. You watch the water."),
    k("June, you started at three. I was expecting ten."),
    j("You made it. Want to try two?"),
    j("The pool man brought a bucket to catch the leak. I admire that."),
    k("How much water did they say they were putting up there?")
  ],
  82: [
    k("Two tickets on the big wheel. Cost June her whole Saturday."),
    j("See that light? No, farther. That's our kitchen."),
    k("Up there I could cover the whole coast with the side of my thumb."),
    j("We went around twice. Operator said he liked hearing us name things."),
    j("Last turn on the Bay Eye. This time we're keeping both eyes open.")
  ],
  83: [
    i("First evacuation drill in the Keys. The hotel chef took command."),
    k("He brought twenty loaves of bread. Where's the boat?"),
    j("He made us cross every bridge to get a sandwich. Best turnout all year."),
    j("We saved the last roll for the cook. Nobody thought he'd forget his own."),
    k("First island to the last. I'll race you for the end piece.")
  ],
  84: [
    v("In a real evacuation I leave when the last bus goes."),
    k("Then whose initials are on the helicopter flight plan?"),
    j("Same as the man who told us to take the stairs."),
    j("One seat booked, one bag. He put the rest of us down as ground crew."),
    i("One Bay traffic report. A remarkably short line at the helipad.")
  ],

  // Freight school.
  85: [
    j("The crane has a blind spot. Tell me when the ball comes back."),
    k("Do you want me to say when I see it or when I hear it?"),
    j("Before you feel it would be lovely."),
    j("I paint a little white mark on the chain. Makes the swing easy to read."),
    k("Crane test. I'd like it on record I asked for a smaller ball.")
  ],
  86: [
    i("Meridian Hotel. A guest appears to have locked his room key in the safe."),
    k("Is that what we're calling this exercise?"),
    i("Management would like to know how you plan to put the window back."),
    j("Our first safe contained a small envelope marked SPARE KEY. It was empty."),
    j("Late checkout. They've given you the room with the big window.")
  ],
  87: [
    j("Lesson one. Never sign for a delivery until you see where it lands."),
    k("Lesson two. Ask what they mean by curbside."),
    i("Three deliveries, three new doors. That's quite enough school for today."),
    j("Kit's driving instructor wrote “excellent at distance” and underlined it."),
    i("Freight class. We will be covering a surprising amount of ground.")
  ],
  88: [
    k("Practice run. Three shares off the train. Who gets them?"),
    j("One for the driver. One for the crew. One for the families."),
    k("Nothing left for us? Fine by me. You've still got my bus fare."),
    j("The practice gold is painted lead. Wear gloves and wash up for supper."),
    j("Watch the weight. Those cases will take you with them.")
  ],

  // What a coast sounds like at work.
  89: [
    j("Night drill. Shut your eyes for the count. Tell me where everyone is."),
    k("Bell at the station. Water at the pump. Buzz on the wire."),
    j("That's three. Open your eyes. You just found a whole shift in the dark."),
    j("Mae taught me to count the gaps. Somebody's often in one."),
    i("Company Four. We're going to run this one by ear.")
  ],
  90: [
    i("Last gondola of the night. Conductor checks every seat, both ways."),
    k("Even when he's sure there's nobody up here?"),
    j("Especially then. That's how he found us that winter we fell asleep."),
    j("He let us punch our own tickets on the way down. Mine came out a moon."),
    j("If you get stranded at the top, watch for the man with the green cap.")
  ],
  91: [
    k("Salvage school. They want a drawing of the ship from the waterline."),
    j("Draw in the windows as you pass. Mark every place a hand could knock."),
    k("I ran out of paper halfway along. June gave me the back of her chart."),
    j("First thing the deck hand taught us was where the hull sounds hollow."),
    i("Odyssey survey crew, please try to return as dry as you left.")
  ],
  92: [
    j("Night freight gets two whistles. First one brings the crane around."),
    k("And the second?"),
    j("That's Mae. She whistles till the slowest one gets through the gate."),
    j("She can get a whole gang to hurry just by changing the tune."),
    i("Port Miami. The night foreman asked us to bring our own ears.")
  ],

  // The last reel.
  93: [
    k("The last reel at Southgate used to break right before the ending."),
    j("We'd stay in row H and take turns making one up."),
    k("In my version everybody made the train. Even the dog."),
    j("I liked Kit's ending so much I never went back to see the real one."),
    j("Last show. Pick a seat where the moon won't get in the way.")
  ],
  94: [
    i("Two sisters, opposite shifts. They set their watches by the same bell."),
    k("If I caught the last stroke at the door, she'd still be awake."),
    j("I was awake either way. Somebody had to hear about your day."),
    j("Sometimes I'd hold the kettle off the boil to hear her key in the lock."),
    k("I always thought June could tell the time in her sleep.")
  ],
  95: [
    j("Little experiment. I'm on the roof. Kit's three floors down."),
    k("I can hear you through the pipe. Knock again."),
    j("There. Now if the phone goes out, you'll always know I'm here."),
    j("I didn't tell her I was scared of the dark too."),
    k("June, if you can hear this, I've found the other end.")
  ],
  96: [
    v("Final exercise. The city comes down on my count. Any questions?"),
    k("How do we know everybody got out?"),
    j("You ask. Then you leave a little dead air so they can answer."),
    j("Kit, if you get home before me, take the blue pot off the stove."),
    i("Last rehearsal. Keep recording after the count.")
  ],
};
