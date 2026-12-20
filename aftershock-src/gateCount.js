// No per-player rows. Mode and outcome counts include attempts that fail
// before a playable room exists and therefore cannot appear in visits.
export const schema={rev:"u16",map:"u8",mode:"u8",zombies:"u8",touch:"u8",event:"u8",done:"bool",error:"text"};
export const job={sql:"INSERT INTO entry_totals(bucket,rev,map,mode,zombies,touch,event,n) SELECT unixepoch()/900,{rev},{map},{mode},{zombies},{touch},{event},1 WHERE ({event} BETWEEN 1 AND 9 AND {mode}<=4 AND {zombies}<2 AND {touch}<2) OR ({mode}=5 AND {event} BETWEEN 10 AND 12 AND {map} IN (0,4) AND {zombies}=0 AND {touch}=0) ON CONFLICT(bucket,rev,map,mode,zombies,touch,event) DO UPDATE SET n=n+1"};
