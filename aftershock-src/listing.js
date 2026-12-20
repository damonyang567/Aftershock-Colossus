// A public match says how many are in it, how many seconds old its round is
// and how many ms of solving a newcomer has to do to stand where it stands,
// so the next player who presses MULTIPLAYER is sent to it while it has a
// seat and the way in is short (ticket.js).
export const schema={id:"u32",map:"u8",players:"u8",age:"i32",cost:"u32",done:"bool",error:"text"};
// A delayed heartbeat with the same numeric ID must not reopen a full
// co-op room, or replace a regular room's count with a survival crew.
// A page still waiting for its first wave has no confirmed age.
// Its job can reach the directory after a defeat or a restart.
// A loading page can write before seeing the other suits or the
// current start. It may open a new row, but must not overwrite a
// recent, dated public match. Preserve work already measured for
// the same round through leadership changes and out-of-order jobs.
// The start estimate is rounded to seconds on both sides.
const recent="matches.map=excluded.map AND excluded.map NOT IN (12,15) AND matches.seen>excluded.seen-18 AND matches.began>0 AND matches.began<=matches.seen";
const price="CASE WHEN "+recent+" AND ABS(excluded.began-matches.began)<=3 THEN MAX(matches.cost,excluded.cost) ELSE excluded.cost END";
export const job={sql:"INSERT INTO matches(id,map,players,seen,began,cost) VALUES({id},{map},{players},unixepoch(),unixepoch()-({age}),{cost}) ON CONFLICT(id) DO UPDATE SET players=excluded.players,seen=excluded.seen,began=excluded.began,cost="+price+" WHERE NOT ("+recent+" AND ({age}<0 OR excluded.began<matches.began-3)) AND ((matches.map=excluded.map AND (excluded.map NOT IN (12,15) OR {age}>=0)) OR (matches.map NOT IN (12,15) AND excluded.map NOT IN (12,15)))"};
