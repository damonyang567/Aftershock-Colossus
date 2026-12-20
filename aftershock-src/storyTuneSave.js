// There is no client-supplied identity or role. {me} is the creator Spawn
// binds on the server. Guests, other builders and removed directors select
// zero rows, even if their local panel or game has been tampered with.
// Two editors beginning with the same revision cannot both commit it.
export const schema={
 mission:"u8",expected:"u32",secondsPct:"u16",hintPct:"u16",route:"u8",script:"u8",
 done:"bool",error:"text",changes:"u32"
};
export const job={sql:
 "INSERT INTO story_tuning(mission,seconds_pct,hint_pct,route,script,via)"+
 " SELECT {mission},{secondsPct},{hintPct},{route},{script},role FROM story_directors"+
 " WHERE account={me} AND {mission} BETWEEN 1 AND 96 AND {secondsPct} BETWEEN 65 AND 200"+
 " AND {hintPct} BETWEEN 25 AND 200 AND {route} IN (0,1) AND {script} IN (0,1)"+
 " AND {expected}=COALESCE((SELECT MAX(rev) FROM story_tuning WHERE mission={mission}),0)"
};
