// X and Z limits of each continuous piece of land, in metres.
export const districts=[
 [-399,-230,-269,198],
 [-270,-394,101,-249],
 [-302,214,75,367],
 [111,207,279,367]
];
export const playArea=[-399,-3.81,-394,279,116,367];
export function reclaimed(x,z){
 if(x<=-269&&x>=-399&&z>=-230&&z<=198)return true;
 if(z<=-249)return z>=-394&&x>=-270&&x<=101;
 if(z>=214&&z<=367&&x>=-302&&x<=75)return true;
 return z>=207&&z<=367&&x>=111&&x<=279;
}
