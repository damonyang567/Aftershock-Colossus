// One round of the room: the room-clock tick it starts on, and the page
// that called it, which settles two called at once. `closed` is the tick
// it was ended at ahead of its time, zero for one that runs its length.
export const schema={start:"u32",captain:"u32",closed:"u32"};
