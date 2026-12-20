// Outbreak's spring catch (post.rattle) and rare latch, through the
// encounter mixer. Keep the original budgets of three and five voices.
export function paperSound(tone, cue) {
  if (cue === 'take' || cue === 'second') {
    // A short paper snap, then the post's fifth. The second pickup
    // answers from that same note and lands an octave above the first.
    const second = cue === 'second';
    const low = second ? 913 : 611, high = second ? 1222 : 913;
    tone('noise', 0, 0, .055, .24, 0, 3900);
    tone('sine', low, low * .997, .29, .117, .012, 2600);
    tone('sine', high, high * .997, .53, .117, .118, 2600);
  } else if (cue === 'expire') {
    tone('noise', 0, 0, .13, .37, 0, 1530);
    tone('sine', 206, 46, .23, .25, .31);
  } else {
    // Let the detuned pair ring together, then resolve on the fifth
    // as the story stamp lifts. The rising whistle is the rare reward.
    const rare = cue === 'rare', tail = rare ? 1.6 : .67;
    tone('sine', 132, 61, .3, .36);
    tone('sine', 611, 611 * .997, tail, .093, .017);
    tone('sine', 617, 617 * .997, tail, .093, .017);
    tone('sine', 913, 913 * .997, tail, .093, rare ? .123 : .017);
    if (rare) tone('triangle', 422, 1880, .83, .12, .035, 2600);
  }
}
