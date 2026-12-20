// Material expressions for the two non-playable banks. Kept in the
// visible-face pass so the distant city needs no additional draw calls.
// The original skyline path is retained outside the enlarged maps.
export const waterfront=/* wgsl */`
    layer=0;
    uvScale=.35;
    let vertical=axis!=1u;
    let px=max(.004,dist*2.*tan(.5*camera.fov)/max(1.,camera.resolution.y));
    let edgeAA=min(.125,.009+.306*px);
    let frontage=select(mp.x,mp.z,axis==0u);
    // Recover the original face coordinate before hashing office IDs.
    // Pixel depth reconstruction has sub-millimetre roundoff.
    let sideCoord=round(select(mp.z,mp.x,axis==0u)*80.)*.0125;
    let street=floor((mp.xz+vec2f(16.))/32.);
    let variation=cityFxHash(street+vec2f(.177,31.42));
    let depthTone=cityFxHash(street+vec2f(8.3,5.76));
    let palette=f32(mat&3u)/3.;
    let floorN=mp.y/3.325;
    let bay=fract(floorN);
    if(mat<76u||mat==88u){
      // Distinct mullions for a masonry loft, curtain wall and residential
      // block. Storey variations are constant from all viewing directions.
      let lobby=mat==88u;
      let loft=mat>=68u&&mat<72u;
      let office=mat>=72u&&!lobby;
      let pitch=select(select(2.96,2.17,loft),1.71,office||lobby);
      let colU=frontage/pitch+variation*7.3;
      let u=fract(colU);
      let unit=vec2f(floor(colU),floor(floorN));
      let band=cityFxHash(vec2f(floor(floorN),floor(sideCoord)+.268));
      let room=cityFxHash(unit+vec2f(sideCoord+4.23,depthTone));
      let bayWidth=select(select(.303,.342,loft),.46,office||lobby);
      let height=select(select(.288,.365,loft),.417,office||lobby);
      let xEdge=abs(u-.5)-bayWidth;
      let yEdge=abs(bay-select(.542,.505,office))-height;
      let opening=(1.-smoothstep(-edgeAA,edgeAA,max(xEdge,yEdge)))*select(0.,1.,vertical);
      var stone=mix(vec3f(.227,.184,.152),vec3f(.498,.418,.305),palette);
      let brick=mix(vec3f(.167,.047,.03),vec3f(.338,.137,.069),palette);
      stone=select(stone,brick,loft);
      stone=select(stone,mix(vec3f(.043,.085,.107),vec3f(.109,.184,.193),palette),office);
      stone=select(stone,vec3f(.098,.102,.118),lobby);
      stone*=.87+.236*variation;
      let header=1.-smoothstep(.021,.058+edgeAA,abs(bay-.944));
      let verticalBand=1.-smoothstep(.018,.056+edgeAA,abs(u-.955));
      stone*=1.+header*select(.25,.48,loft)+verticalBand*select(.15,.43,office);
      // Reflections grow lighter with sky angle. Cooler window films sit
      // on the east bank, warm opaque brick reveals on the opposite side.
      let ray=normalize(toEye);
      let side=select(ray.x,ray.z,axis==0u);
      let paneN=1.-abs(dot(ray,nGeo));
      let reflectedSky=smoothstep(-.31,.37,-ray.y+.045*band);
      let warmFilm=mix(vec3f(.059,.078,.092),vec3f(.177,.22,.26),reflectedSky);
      let blueFilm=mix(vec3f(.026,.071,.091),vec3f(.104,.249,.345),reflectedSky);
      var film=mix(warmFilm,blueFilm,select(.24,.86,office));
      film*=.669+.24*band+.22*room+.36*paneN;
      let cell=fract(colU+.27*side);
      let sill=smoothstep(.5,.78,bay)*step(.59,room);
      let dividerShade=(1.-smoothstep(.018,.045+edgeAA,abs(cell-.49)))*(1.-smoothstep(.14,.68,px));
      let curtain=1.-.48*dividerShade-.37*sill;
      let brightness=.58*room+.42*band;
      let occupied=smoothstep(.47,.57,brightness+select(0.,.29,lobby));
      let light=mix(vec3f(1.,.519,.236),vec3f(.45,.79,1.),smoothstep(.32,.74,variation+.12*band));
      let glow=select(.09+.29*room*room,.42,lobby);
      let glazing=mix(film*curtain,vec3f(.021,.032,.057)+film*.11,night);
      let distant=1.-smoothstep(.56,1.72,px);
      let coverage=mix(select(.357,.673,office),opening,distant)*select(0.,1.,vertical);
      col=mix(stone,glazing,coverage)*mix(.65,1.,smoothstep(.04,5.7,mp.y));
      emit=light*night*coverage*glow*mix(.35,occupied*curtain,distant);
      rough=mix(.69,.244,coverage);
      metal=mix(.04,.29,coverage);
    }else if(mat==79u){
      // Carry continuous carriageways across lot boundaries, with lane
      // markings interrupted at the intersections.
      let q=abs(mp.xz-street*32.);
      let lane=16.-max(q.x,q.y);
      let other=16.-min(q.x,q.y);
      let road=1.-smoothstep(3.12-edgeAA,3.12+edgeAA,lane);
      let arc=select(mp.x,mp.z,q.x>q.y);
      let paint=select(.19,1.,fract((arc+16.)/4.)<.55);
      let marking=(1.-smoothstep(.066,.091+px,lane))*paint*smoothstep(4.1,4.45,other);
      let white=1.-smoothstep(.078,.099+px,abs(lane-2.77));
      let crossing=(1.-smoothstep(.54,.78,abs(other-4.2)))*step(.45,fract(lane*1.13));
      let seed=cityFxHash(floor(mp.xz*1.51));
      let chalk=(1.-smoothstep(.13,.53,px))*max(white,crossing);
      let asphalt=mix(vec3f(.058,.067,.078),vec3f(.591,.369,.074),marking*(1.-smoothstep(.14,.41,px)));
      col=mix(vec3f(.29,.275,.248),mix(asphalt,vec3f(.49,.48,.428),chalk),road)*(.932+.129*seed);
      if(vertical){col=vec3f(.102,.12,.128);}
      layer=3;rough=.84;
    }else if(mat==80u){
      let tile=mp.xz*.72;
      let gap=1.-smoothstep(.02,.04+edgeAA,min(fract(tile.x),fract(tile.y)));
      let pave=cityFxHash(floor(tile));
      col=vec3f(.318,.312,.284)*(.9+.136*pave-.13*gap);
      layer=2;rough=.754;
    }else if(mat>=81u&&mat<=83u){
      let leaf=cityFxHash(floor(mp.xz*2.33)+floor(mp.y*2.));
      col=select(vec3f(.131,.211,.068),vec3f(.034,.094,.046),mat==82u);
      if(mat==83u){col=mix(vec3f(.061,.178,.071),vec3f(.158,.251,.084),variation);}
      col*=.82+.35*leaf;layer=6;rough=.92;
    }else if(mat>=85u&&mat<=87u){
      let tint=select(vec3f(1.,.58,.219),vec3f(.247,.735,.951),mat==86u);
      let t=select(tint,vec3f(1.,.061,.014),mat==87u);
      col=t*.69;emit=t*mix(.087,select(.83,1.87,mat!=86u),night);rough=.34;
    }else{
      col=select(vec3f(.298,.303,.294),vec3f(.101,.128,.142),mat==77u);
      if(mat==78u){col=vec3f(.147,.166,.173);metal=.38;}
      if(mat==84u){col=vec3f(.092,.056,.034);layer=6;}
      if(mat==89u){col=vec3f(.056,.128,.169);metal=.33;rough=.19;}
    }
`;
