// The renderer has a finite stream, the simulation never dumps material
// into an arbitrary old grain. Coarsening combines only neighbours of
// the same composition, around their true centre of mass.
export const CHIP_LIMIT=65536;
// The river runs from the dam at -105 to the marina at 144. Keep the
// native solver's coordinates intact and move only the 256 m draw window.
export const coastalShift=68;
// The sky's volume over the city, in words: 256 by 640 columns, four
// words of height each.
export const SKY_WORDS=256*640*4;
