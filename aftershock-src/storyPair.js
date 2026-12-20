// A challenge only. No request can choose an account, code or role, and
// none of these statements grants access. The host approves one exact
// unexpired challenge separately. Reopening the panel preserves its code.
export const schema={code:"text",remaining:"u16",done:"bool",error:"text"};
export const job={sql:[
 "DELETE FROM story_pairing WHERE created<=unixepoch()-1800 OR created>unixepoch()",
 "INSERT INTO story_pairing(account,code,created)"+
 " SELECT {me},upper(hex(randomblob(8))),unixepoch()"+
 " WHERE typeof({me})='text' AND length({me}) BETWEEN 1 AND 128"+
 " AND NOT EXISTS (SELECT 1 FROM story_directors WHERE account={me})"+
 " ON CONFLICT(account) DO NOTHING",
 "SELECT code,created+1800-unixepoch() AS remaining FROM story_pairing"+
 " WHERE account={me} AND created>unixepoch()-1800 AND created<=unixepoch()"+
 " AND NOT EXISTS (SELECT 1 FROM story_directors WHERE account={me})"
]};
