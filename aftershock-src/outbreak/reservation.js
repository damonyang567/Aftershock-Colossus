// Solo and private rooms never reserve a seat. Public co-op uses
// negative SQLite reservation keys so a regular ticket cannot overwrite
// this row even if the two clients pick identical unsigned ask numbers.
// One press of MULTIPLAYER. The game's database answers with the fullest
// match of the map that still has a seat, and holds that seat while the
// player is on the way. With no such match it opens `fresh`. One
// transaction, so two presses never take the same last seat.
// A late join has to replay the map edits. Honor the device's replay
// budget even for a single survivor. Among equally full crews prefer
// the cheaper replay, then the freshest heartbeat.
export const schema={ask:"u32",fresh:"u32",map:"u8",skip:"u32",most:"u32",place:"u32",done:"bool",error:"text"};
const taken="players+(SELECT COUNT(*) FROM seats WHERE seats.place=matches.id)";
// These are queue keys (map + 10), never the ids carried by the simulation.
const queues="(12,15,111)";
const request="{ask}>0 AND {most}>0 AND {map} IN "+queues+" AND NOT EXISTS(SELECT 1 FROM seats WHERE ask=-{ask})";
const available="map={map} AND id>0 AND id<>{skip} AND seen>unixepoch()-25 AND cost<{most} AND players<10 AND "+taken+"<10";
export const job={sql:[
 "DELETE FROM seats WHERE at<unixepoch()-20",
 "DELETE FROM matches WHERE seen<unixepoch()-600",
 // A random fresh ID can collide with a full, stale or unrelated match.
 // Only a successful insert makes that ID eligible as a new room.
 "INSERT OR IGNORE INTO matches(id,map,players,seen) SELECT {fresh},{map},0,unixepoch() WHERE "+request+" AND {fresh}>0 AND {fresh}<>{skip} AND NOT EXISTS(SELECT 1 FROM matches WHERE "+available+")",
 "INSERT OR IGNORE INTO seats(ask,place,at) SELECT -{ask},id,unixepoch() FROM matches WHERE "+request+" AND "+available+" ORDER BY "+taken+" DESC,cost,seen DESC,id LIMIT 1",
 // A repeated ask must never replace or return another player's seat.
 // Zero makes the caller retry with a new pair of random IDs.
 "SELECT COALESCE((SELECT place FROM seats WHERE ask=-{ask} AND changes()=1),0) AS place"
]};
