// The same anonymous row is replaced as a visit progresses. All incoming
// diagnostics are bounded numbers. No free text, account or private room.
export const schema={
 id:"u32",place:"u32",map:"u8",phone:"u8",crew:"u8",strikes:"u32",ready:"u32",played:"u32",
 rebuilds:"u32",rebuilding:"u32",behind:"u32",frames:"u32",late:"u32",mode:"u8",zombies:"u8",
 weapon:"u8",shots:"u32",rev:"u16",seq:"u32",phase:"u8",exit:"u8",city:"u32",drawn:"u32",
 start:"u32",active:"u32",moved:"u32",loadGap:"u32",loadChecks:"u32",gap:"u16",
 slow:"u32",freeze:"u32",pause:"u32",gaps:"u32",context:"u8",tool:"u8",bodyCounts:"u32",
 lagged:"u32",peerWait:"u32",worstWait:"u32",blocked:"u32",stopped:"u32",rescues:"u32",
 beginnings:"u32",openingSteps:"u32",sent:"u32",missed:"u32",resent:"u32",found:"u32",invalid:"u32",fault:"u8",loose:"u32",plants:"u32",
 launches:"u32",launchMax:"u32",hits:"u32",hitMax:"u32",hitSum:"u32",redoTool:"u32",redoAge:"u32",redoCost:"u32",
 timed:"u32",readyWait:"u32",workWait:"u32",paired:"u32",solved:"u32",activeCost:"u32",overdue:"u32",
 barrage:"u32",inputWait:"u32",
 beforeContact:"u32",breaking:"u32",painting:"u32",
 cpuTicks:"u32",cpuWorld:"u32",cpuFront:"u32",cpuBodies:"u32",cpuGrains:"u32",cpuPack:"u32",cpuMerge:"u32",cpuFlow:"u32",cpuHeavy:"u32",maxCloud:"u32",maxPool:"u32",maxCost:"u32",
 transfer:"u32",holding:"u32",
 guardMs:"u32",repairMs:"u32",drainIdle:"u32",drainRun:"u32",
 launchDelays:"u32",contactDelays:"u32",stageDelays:"u32",crowdHits:"u32",lastDelays:"u32",stepDeficit:"u32",coveredHits:"u32",checksHeld:"u32",rocketRepairs:"u32",
 done:"bool",error:"text"
};
// The server constructs the object. An older, slower reply must never undo
// admission, an exit or an earlier observation of a fault.
// Keep each function under the database's argument limit. Each packed
// count has a single bound value. WHERE also disambiguates the upsert
// after INSERT ... SELECT. Existing readers still see separate numbers.
const metrics="json_set(json_object('phase',{phase},'exit',{exit},'city',{city},'drawn',{drawn},'start',{start},'active',{active},'moved',{moved},'loadGap',{loadGap},'boot',(loadChecks & 65535),'progress',((loadChecks >> 16) & 65535),"+
 "'gap',{gap},'slow',{slow},'freeze',{freeze},'pause',{pause},'gaps',{gaps},'context',{context},'tool',{tool},'awake',(bodyCounts & 65535),'lagged',{lagged},'peerWait',{peerWait},'worstWait',{worstWait},"+
 "'blocked',{blocked},'stopped',{stopped},'rescue',(rescues & 65535),'trapped',((rescues >> 16) & 65535),'sent',{sent},'missed',{missed},'resent',{resent},'found',{found},'invalid',{invalid},'fault',{fault},'loose',{loose},'plants',{plants},"+
 "'launches',{launches},'launchMax',{launchMax},'launchLong',(launchDelays & 65535),'hits',{hits},'hitMax',{hitMax},'hitSum',{hitSum},'hitHalf',(contactDelays & 65535),'hitTwo',((contactDelays >> 16) & 65535),'noStart',((launchDelays >> 16) & 65535),"+
 "'redoTool',(correction & 255),'redoAge',{redoAge},'redoCost',{redoCost},"+
 "'timed',{timed},'readyWait',{readyWait},'workWait',{workWait},'workTwo',(stageDelays & 65535),'readyHalf',((stageDelays >> 16) & 65535),'paired',{paired},'solved',{solved},'activeCost',{activeCost},'overdue',{overdue},'barrage',{barrage},'hotHits',(crowdHits & 65535),'hotTwo',((crowdHits >> 16) & 65535),'inputWait',{inputWait},"+
 "'phased',(coveredHits & 65535),'beforeContact',{beforeContact},'breaking',{breaking},'painting',{painting},'queueTwo',(lastDelays & 65535)),"+
 "'$.restored',((correction >> 8) & 255),'$.relayed',((correction >> 16) & 255),'$.pairedStalls',((correction >> 24) & 255),"+
 "'$.maxBodies',((bodyCounts >> 16) & 8191),'$.engines',((bodyCounts >> 29) & 7),'$.entryWork',(beginnings & 65535),'$.entryDebt',((beginnings >> 16) & 65535),'$.firstDebt',(openingSteps & 65535),'$.fiveDebt',((openingSteps >> 16) & 65535),"+
 "'$.cpuTicks',{cpuTicks},'$.cpuWorld',{cpuWorld},'$.cpuFront',{cpuFront},'$.cpuBodies',{cpuBodies},'$.cpuGrains',{cpuGrains},'$.cpuPack',{cpuPack},'$.cpuMerge',{cpuMerge},'$.cpuFlow',{cpuFlow},'$.cpuHeavy',{cpuHeavy},'$.maxCloud',{maxCloud},'$.maxPool',{maxPool},'$.maxCost',{maxCost},"+
 "'$.carried',((coveredHits >> 16) & 65535),'$.transfer',{transfer},'$.holding',{holding},'$.displayTwo',((lastDelays >> 16) & 65535),'$.due60',(stepDeficit & 65535),'$.late60',((stepDeficit >> 16) & 65535),'$.drainIdle',{drainIdle},'$.drainRun',{drainRun},'$.guardMs',{guardMs},'$.guardTrips',(checksHeld & 65535),'$.redos',((checksHeld >> 16) & 65535),'$.rocketRedos',(rocketRepairs & 65535),'$.repairMs',{repairMs},'$.lateRepair',((rocketRepairs >> 16) & 65535))";
export const job={sql:
 "INSERT INTO visits(id,place,map,at,phone,crew,strikes,ready,played,rebuilds,rebuilding,behind,frames,late,mode,zombies,weapon,shots,rev,seq,updated,health) "+
 "SELECT {id},{place},{map},unixepoch(),{phone},{crew},{strikes},{ready},{played},{rebuilds},{rebuilding},{behind},{frames},{late},{mode},{zombies},{weapon},{shots},{rev},{seq},unixepoch(),"+metrics+" "+
 "FROM (SELECT {redoTool} AS correction,{bodyCounts} AS bodyCounts,{rescues} AS rescues,{loadChecks} AS loadChecks,{beginnings} AS beginnings,{openingSteps} AS openingSteps,{launchDelays} AS launchDelays,{contactDelays} AS contactDelays,{stageDelays} AS stageDelays,{crowdHits} AS crowdHits,{lastDelays} AS lastDelays,{stepDeficit} AS stepDeficit,{coveredHits} AS coveredHits,{checksHeld} AS checksHeld,{rocketRepairs} AS rocketRepairs) WHERE 1 "+
 "ON CONFLICT(id) DO UPDATE SET crew=excluded.crew,ready=excluded.ready,played=excluded.played,rebuilds=excluded.rebuilds,rebuilding=excluded.rebuilding,behind=excluded.behind,frames=excluded.frames,late=excluded.late,weapon=excluded.weapon,shots=excluded.shots,seq=excluded.seq,updated=excluded.updated,health=excluded.health "+
 "WHERE visits.rev=excluded.rev AND visits.seq<excluded.seq AND visits.map=excluded.map AND visits.place=excluded.place"};
