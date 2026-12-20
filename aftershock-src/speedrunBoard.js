// Fetch the global Top 10 leaderboard (best time per player) and this player's
// personal best and rank for a given map.
export const schema={
 ask:"u32",map:"u16",player:"text",
 pb:"u32",rank:"u32",board:"text",done:"bool",error:"text"
};
const topTen="(SELECT COALESCE(json_group_array(json_object('name',name,'time_ms',best,'player',player)),'[]') FROM ("+
 "SELECT player, (SELECT name FROM speedruns s2 WHERE s2.map={map} AND s2.player=s1.player ORDER BY s2.time_ms ASC, s2.at ASC, s2.id ASC LIMIT 1) AS name, "+
 "MIN(time_ms) AS best FROM speedruns s1 WHERE map={map} GROUP BY player ORDER BY best ASC LIMIT 10))";
export const job={sql:
 "SELECT COALESCE((SELECT MIN(time_ms) FROM speedruns WHERE map={map} AND player={player}),0) AS pb, "+
 "COALESCE((SELECT 1+COUNT(*) FROM (SELECT player,MIN(time_ms) AS best FROM speedruns WHERE map={map} GROUP BY player) WHERE best<(SELECT MIN(time_ms) FROM speedruns WHERE map={map} AND player={player})),0) AS rank, "+
 topTen+" AS board"
};
