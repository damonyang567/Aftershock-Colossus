// What the menu and a player's page need of this map. Its buildings lie in
// map.js, which only the city's own thread ever loads.
export const card={
 name:'SWEET HOLLOW',
 place:'COURT',
 // Where a player can walk, [west, north, east, south] in meters: the town
 // (terrain.js) and Main Street (mainStreet.js), each .3 inside its edge.
 walkBounds:[-109.7,-93.7,115.7,79.7, -53.7,-93.7,53.7,-60],
 author:'Aftershock Studio',
 tagline:'A full suburban town built to level.',
 image:'cdn/value.cce4d307cb4d9fe21e713991e9fb5973d9c80a038b71f560d8c0d305a15213f9.webp',
 thumbnail:'cdn/value.82e5f9b133a3d130308522856117e84baa45295e616771a13bbce43c377b1915.webp',
 views:[
  // Stand between the two traffic lanes, clear of the returning trucks.
  [-46,.03,.4,-1.29,.07,'The Approach'],
  [-12,.03,3.7,.56,.09,'Colonial Steps'],
  [12,.03,3.3,-.55,.07,'Split-Level'],
  [-12,.03,-3.7,2.64,.09,'Tudor Gables'],
  [12,.03,-3.3,-2.63,.055,'The Ranch'],
  [39,.03,2.4,-1.36,.025,'Island Green'],
  [58,34,50,.54,-.54,'Above the Court']
 ]
};
