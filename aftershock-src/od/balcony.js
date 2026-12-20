// Shared by the stone finish, the transparent panes and the collision stock.
// The two 39 m bridges meet the centre stair through gaps in the railing.
export const lip=[[4.5,-81],[9,-81],[12.5,-82],[14.7,-84.5],[15.7,-89],[15.9,-96],[15,-103],[14.7,-108],[16.3,-111],[19.5,-112]];
export const outer=z=>z< -104?21.2:21.94;
export function railEnds(y,i){
 return [y===39&&i===4?[15.75,-90.84]:lip[i],y===39&&i===3?[15.38,-87.56]:lip[i+1]];
}
