// Keep panel manufacture and its weathered surface on a common datum.
// Distances are in metres in the unbroken building. Splitting a run
// must not rescale a pressed face or move its seams.
export const pier={
 cx:13.25,cz:-103.15,bay:7.75,ribs:6,
 pavement:.15,lobby:5.15,rise:4.175,plant:5.75,top:13,
 curb:.9375,head:1.1125,lower:1.45
};
export function panelRegister(){
 const p=pier;
 const sill=p.pavement+p.lobby;
 const trim=p.head-.025,span=trim+p.curb-.0625;
 return [p.cx,p.cz,p.bay/p.ribs,p.lower-.025,
         sill,p.rise,trim,span];
}
