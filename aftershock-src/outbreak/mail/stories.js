// The reply outlasts its 4.2 s receipt by the tail of the stamp fade.
export const replySeconds=4.5;

// The game reads stories in this order when it deals a new route.
// Keep the save keys stable. Each note belongs to the stop above it
// with the same index. The stamp is a single path on a 24 by 24 grid.
// Only the live pin gives directions. The same page can turn up on a
// different deck or street after a blast, or be reread on the other map.
export const stories={
  june:{
    stops:['crossing','northBend','south'],
    name:'June’s trail',
    ink:'M12 14C8 14 3 21 6 23C8 25 10 22 12 22S16 25 18 23C21 21 16 14 12 14ZM3 8a2.4 3.2 -25 1 0 .1 0M8.9 2a2.45 3.65 -10 1 0 .1 0M15 2a2.45 3.65 10 1 0 .1 0M21 8a2.4 3.2 25 1 0 .1 0',
    notes:[
      'June slipped her leash.',
      'She’s chasing the mail truck.',
      'June’s home. Postman got a lick.']},
  bus:{
    stops:['court','crossing','pool'],
    name:'The school bus',
    ink:'M3 6Q3 2 12 2T21 6V19H19V22H16V19H8V22H5V19H3ZM8 4V5H16V4ZM5 7V13H11V7ZM13 7V13H19V7ZM5 15V17H8V15ZM16 15V17H19V15Z',
    notes:[
      'School bus stalled at the crossing.',
      'Kids on foot. Counting as we go.',
      'Counted twice. Every kid’s here.']},
  bear:{
    stops:['pool','south','bend'],
    name:'The missing teddy',
    ink:'M8 5A4 4 0 1 0 3 10C0 17 5 22 12 22S24 17 21 10A4 4 0 1 0 16 5Q12 3 8 5ZM7 10H9V12H7ZM15 10H17V12H15ZM12 13C6 13 6 20 12 20S18 13 12 13ZM10 15H14L12 18Z',
    notes:[
      'She lost her teddy on the way out.',
      'Two fuzzy ears in the mailbag.',
      'Bear’s back. Now she’ll sleep.']},
  coat:{
    stops:['bend','northBend','south'],
    name:'Dad’s coat',
    ink:'M8 2L12 9 16 2 21 5 24 15 20 17 17 10 19 22H5L7 10 4 17 0 15 3 5ZM11 10V20H13V10ZM7 14V16H10V14ZM14 14V16H17V14Z',
    notes:[
      'Dad rode out in the cold again.',
      'Found his bike. No coat.',
      'Found Dad. He gave his coat away.']},
  piano:{
    stops:['fork','east','north'],
    name:'A piano on the corner',
    ink:'M7 5L21 2V16C21 21 13 22 13 17C13 14 16 13 19 13V8L9 10V18C9 23 1 24 1 19C1 16 4 15 7 15Z',
    notes:[
      'Someone’s playing the piano.',
      'A duet now. I know that tune.',
      'It’s the twins. Both safe. Both off key.']},
  window:{
    stops:['north','east','fork'],
    name:'The signal',
    ink:'M3 2H21V20H23V22H1V20H3ZM5 4V10H11V4ZM13 4V10H19V4ZM5 12V19H11V12ZM13 12V19H19V12ZM16 12.5L17 15 19 15.5 17 16 16 18.5 15 16 13 15.5 15 15Z',
    notes:[
      'A light’s blinking in the dark.',
      'Sent Mum our old signal.',
      'Three blinks back. Mum’s still there.']},
  plane:{
    stops:['breeley','rivendell','north'],
    name:'Return flight',
    ink:'M1 10L23 1 15 23 10 16 6 20 6 14ZM4 10L7 12 18 5ZM8 14V16L10 14 19 5ZM11 14L15 19 20 5Z',
    notes:[
      'Sent a paper plane. Anyone there?',
      'A reply. My handwriting.',
      'Home safe. Postmarked tomorrow.']}
};

// Each run can hold the first stop by reference when drawing a new route.
// Make a fresh set of positions for every session.
export function mailStops() {
  // The letter is on the cabinet. Its pin sits on the walk in front of it.
  function cabinet(x, z, right, forward, clue) {
    return {p:[x + 1.7 * right, z + 1.7 * forward], box:[x,z], clue};
  }
  return {
    crossing: cabinet(-220.3, 21.3, 0.078, 0.997, 'Breeley at Easterling'),
    pool: cabinet(-226.8, 141.6, -0.56, -0.83, 'Rivendell · pool entrance'),
    court: cabinet(-188.3, -77.1, -0.995, 0.1, 'Rivendell · west dead end'),
    south: cabinet(-358.91, 120.94, -0.704, 0.71, 'Brattle · south bend'),
    northBend: cabinet(-371.01, -65.89, -0.996, 0.082, 'North Bend · north end'),
    bend: cabinet(-286.07, 29.64, 0.996, -0.083, 'Brattle at Breeley'),
    fork: cabinet(146.8, 136, -0.3, -0.954, 'Rivendell at Peregrene'),
    east: cabinet(246.55, 46.95, 0.989, 0.148, 'Rivendell · east bend'),
    north: cabinet(161, -111.4, 0.533, 0.846, 'Rivendell · north bend'),
    // The original Breezeway spindles turn a radian apart. Keep their
    // phases with the signs when a map moves the pedestals onto a deck.
    breeley: {p:[70,43], box:[72.35,43.1], clue:'Breeley · blue pinwheel', vane:true, spinPhase:2},
    rivendell: {p:[68,-35], box:[70.65,-35.2], clue:'Rivendell · blue pinwheel', vane:true, spinPhase:1}
  };
}
