// One press of MULTIPLAYER. The game's database answers with the fullest
// match of the map that still has a seat, and holds that seat while the
// player is on the way. With no such match it opens `fresh`. One
// transaction, so two presses never take the same last seat.
// Whoever comes late has to solve the round from its start before they
// can play, half of its length on a fast machine. So a match takes people
// while that is short (`most` ms, as its own pages spent them). For
// a costly room, allow about one normal map load before the reset.
// An expired round still advertising an old start cannot bypass that
// check indefinitely. A fresh start gets its own cost. A player alone
// can still get company because welcome closes an expensive single
// round when someone arrives (games/lineup.js).
export const schema={ask:"u32",fresh:"u32",map:"u8",skip:"u32",most:"u32",place:"u32",done:"bool",error:"text"};
const taken="players+(SELECT COUNT(*) FROM seats WHERE seats.place=matches.id)";
// A room in its last 15 seconds can no longer close early for a
// newcomer. Allow five seconds for that guest to reach the host.
// Give an expensive one-player room one arrival, then wait until
// the host announces the new round or the reservation expires.
// A cheap seat is always preferable to waiting on this handshake.
const usable="(cost<{most} OR unixepoch()-began BETWEEN 296 AND 303)";
const welcome="(players=1 AND seen>unixepoch()-10 AND unixepoch()-began BETWEEN 0 AND 280 AND NOT EXISTS (SELECT 1 FROM seats WHERE seats.place=matches.id))";
export const job={sql:[
 "DELETE FROM seats WHERE at<unixepoch()-20",
 "DELETE FROM matches WHERE seen<unixepoch()-600",
 "INSERT OR REPLACE INTO seats(ask,place,at) SELECT {ask},COALESCE((SELECT id FROM matches WHERE map={map} AND id<>{skip} AND seen>unixepoch()-25 AND ("+usable+" OR "+welcome+") AND "+taken+"<10 ORDER BY "+taken+" DESC,cost,id LIMIT 1),{fresh}),unixepoch() WHERE {map} NOT IN (12,15)",
 // A fresh numeric fallback can already belong to a co-op match.
 // Release only that collision so the visitor can retry a new ID.
 "DELETE FROM seats WHERE {map} NOT IN (12,15) AND ask={ask} AND place={fresh} AND EXISTS(SELECT 1 FROM matches WHERE id={fresh} AND map IN (12,15))",
 "INSERT OR IGNORE INTO matches(id,map,players,seen) SELECT place,{map},0,unixepoch() FROM seats WHERE {map} NOT IN (12,15) AND ask={ask}",
 "SELECT COALESCE((SELECT place FROM seats WHERE {map} NOT IN (12,15) AND ask={ask}),0) AS place"
]};
