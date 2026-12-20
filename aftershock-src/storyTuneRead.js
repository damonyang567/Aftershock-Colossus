// Read the last two revisions per mission. A fresh attempt uses the newest,
// while the previous revision lets the owner undo a change across devices.
// Only Spawn's authenticated job creator is considered for the controls.
export const schema={permit:"u8",packed:"text",prior:"text",done:"bool",error:"text"};
const row="json_array(mission,rev,seconds_pct,hint_pct,route,script)";
export const job={sql:
 "SELECT COALESCE((SELECT role FROM story_directors WHERE account={me}),0) AS permit,"+
 " json_group_array("+row+") FILTER (WHERE pos=1) AS packed,"+
 " json_group_array("+row+") FILTER (WHERE pos=2) AS prior"+
 " FROM (SELECT mission,rev,seconds_pct,hint_pct,route,script,"+
 " row_number() OVER (PARTITION BY mission ORDER BY rev DESC) AS pos FROM story_tuning) WHERE pos<=2"
};
