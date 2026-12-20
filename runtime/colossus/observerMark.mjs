// The player's bearing controls movement. A spectator looking back at
// the player is a second point, and is never a destination or a collider.
export function sightGlyph(p,x,y,tx,ty,small=false){
  const d=Math.hypot(tx-x,ty-y);
  if(!Number.isFinite(d)||d<(small?8:13))return;
  p.save();
  const color='#6ccbff';
  p.translate(x,y);p.rotate(Math.atan2(ty-y,tx-x));
  if(!small){
    p.beginPath();p.moveTo(0,0);p.lineTo(d,0);
    p.strokeStyle='#91d4ffa1';p.lineWidth=1.2;p.setLineDash([3,4]);p.stroke();p.setLineDash([]);
  }
  const k=Math.min(small?8:39,d*.61);
  p.beginPath();p.moveTo(0,0);p.arc(0,0,k,-.49,.49);p.closePath();p.fillStyle='#56beff50';p.fill();
  if(small){
    p.beginPath();p.arc(0,0,2.83,0,Math.PI*2);
    p.fillStyle=color;p.fill();p.lineWidth=1.3;p.strokeStyle='#10202c';p.stroke();
  }else{
    p.beginPath();p.arc(0,0,9.4,0,Math.PI*2);
    p.fillStyle='#0b283e';p.fill();p.strokeStyle=color;p.lineWidth=1.57;p.stroke();
    p.beginPath();p.moveTo(1,-1.75);p.lineTo(5,-3.51);p.lineTo(5,3.51);
    p.lineTo(1,1.75);p.closePath();p.fillStyle=color;p.fill();
    p.beginPath();p.roundRect(-5.25,-3.44,6.4,6.88,1.21);p.fill();
  }
  p.restore();
}
