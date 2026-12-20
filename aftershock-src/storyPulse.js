// DEAD AIR. Only bounded numbers cross the job boundary. No arbitrary JSON,
// player names, chat, account IDs, room names or location/input histories.
// A public menu view has no keys and reaches only the aggregate table.
// Each solo attempt has one row. A newer snapshot replaces the old one.
export const schema={
 view:"u8",edition:"u16",test:"u8",touch:"u8",
 hi:"u32",lo:"u32",pa:"u32",pb:"u32",stable:"u8",
 mission:"u8",site:"u16",route:"u8",paused:"u8",remix:"u8",tune:"u32",ordinal:"u16",steps:"u8",seq:"u32",
 shiftId:"u8",leg:"u8",practice:"u8",
 events:"u32",outcome:"u8",stage:"u8",entered:"u16",cleared:"u16",hinted:"u16",stalled:"u16",
 activeDs:"u32",playDs:"u32",clockDs:"u32",limitS:"u16",loadMs:"u32",firstDs:"u32",
 shots:"u16",stars:"u8",hints:"u16",pauses:"u16",rewinds:"u16",choice:"u8",
 t0:"u32",t1:"u32",t2:"u32",t3:"u32",t4:"u32",t5:"u32",t6:"u32",t7:"u32",
 t8:"u32",t9:"u32",t10:"u32",t11:"u32",t12:"u32",t13:"u32",t14:"u32",t15:"u32",
 done:"bool",error:"text"
};
// Each time is a pair of unsigned counts in tenths of a second, active
// in the low half and unpaused in the high half. Only the server dates it.
const pairs="json_array({t0},{t1},{t2},{t3},{t4},{t5},{t6},{t7},{t8},{t9},{t10},{t11},{t12},{t13},{t14},{t15})";
export const job={sql:[
 "INSERT INTO story_views(bucket,edition,test,touch,event,n) "+
 "SELECT unixepoch()/900,{edition},{test},{touch},{view},1 WHERE {view} IN (1,2,20,21,22) AND {test}<2 AND {touch}<2 "+
 "ON CONFLICT(bucket,edition,test,touch,event) DO UPDATE SET n=n+1",
 "INSERT INTO story_runs(hi,lo,pa,pb,stable,edition,test,touch,mission,site,remix,tune,ordinal,steps,seq,at,updated,last_active,"+
 "events,outcome,stage,entered,cleared,hinted,stalled,active_ds,play_ds,clock_ds,limit_s,load_ms,first_ds,shots,stars,hints,pauses,rewinds,choice,route,paused,shift_id,leg,practice,times) "+
 "SELECT {hi},{lo},{pa},{pb},{stable},{edition},{test},{touch},{mission},{site},{remix},{tune},{ordinal},{steps},{seq},unixepoch(),unixepoch(),unixepoch(),"+
 "{events},{outcome},{stage},{entered},{cleared},{hinted},{stalled},{activeDs},{playDs},{clockDs},{limitS},{loadMs},{firstDs},{shots},{stars},{hints},{pauses},{rewinds},{choice},{route},{paused},{shiftId},{leg},{practice},"+pairs+
 " WHERE {view}=0 AND {mission} BETWEEN 1 AND 120 AND {test}<2 AND {touch}<2 AND {remix}<3 AND {stable}<2 AND {steps} BETWEEN 1 AND 16 AND {stage}<{steps} "+
 "AND (({shiftId}=0 AND {leg}=0) OR ({shiftId} BETWEEN 1 AND 24 AND {leg} BETWEEN 1 AND 3)) "+
 "AND {practice}<2 AND ({shiftId}>0)+({practice}>0)+({remix}>0)<=1 "+
 "AND {route}<2 AND {paused}<2 AND {outcome}<6 AND {stars}<=3 AND {activeDs}<={playDs} AND {playDs}<=864000 AND ({pa}<>0 OR {pb}<>0) AND ({hi}<>0 OR {lo}<>0) "+
 "ON CONFLICT(hi,lo) DO UPDATE SET seq=excluded.seq,updated=excluded.updated,pa=excluded.pa,pb=excluded.pb,stable=excluded.stable,"+
 "last_active=CASE WHEN excluded.active_ds>story_runs.active_ds THEN excluded.updated ELSE story_runs.last_active END,"+
 "ordinal=excluded.ordinal,steps=excluded.steps,practice=excluded.practice,events=excluded.events,outcome=excluded.outcome,stage=excluded.stage,entered=excluded.entered,cleared=excluded.cleared,"+
 "hinted=excluded.hinted,stalled=excluded.stalled,active_ds=excluded.active_ds,play_ds=excluded.play_ds,clock_ds=excluded.clock_ds,"+
 "limit_s=excluded.limit_s,load_ms=excluded.load_ms,first_ds=excluded.first_ds,shots=excluded.shots,stars=excluded.stars,hints=excluded.hints,"+
 "pauses=excluded.pauses,rewinds=excluded.rewinds,choice=excluded.choice,times=excluded.times,tune=excluded.tune,route=excluded.route,paused=excluded.paused "+
 "WHERE story_runs.seq<excluded.seq AND (story_runs.stable=0 OR (story_runs.pa=excluded.pa AND story_runs.pb=excluded.pb AND excluded.stable=1)) AND story_runs.test=excluded.test "+
 "AND story_runs.mission=excluded.mission AND story_runs.edition=excluded.edition AND story_runs.remix=excluded.remix "+
 "AND story_runs.shift_id=excluded.shift_id AND story_runs.leg=excluded.leg AND (story_runs.practice=excluded.practice OR (story_runs.events&4)=0) "+
 "AND story_runs.active_ds<=excluded.active_ds AND (story_runs.outcome=0 OR story_runs.outcome=excluded.outcome)"
]};
