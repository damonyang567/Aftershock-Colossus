export const schema={stage:"u16",done:"bool",error:"text"};
export const job={sql:"INSERT INTO nuke_link_totals(day,stage,n) SELECT date('now'),{stage},1 WHERE {stage} IN (1,2,4,8,16,32,64,128,256) ON CONFLICT(day,stage) DO UPDATE SET n=n+1"};
