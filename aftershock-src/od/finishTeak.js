// Millimetre-scale joints are footprint-filtered to keep the long run of
// boards stable as the player looks down the deck. Units are ship metres.
export const teakWGSL = `
fn odTeakHash(q:vec2f)->f32 {
  let a=fract(q*vec2f(.1031,.11369));
  let b=a+dot(a,a.yx+vec2f(19.19,33.33));
  return fract((b.x+b.y)*b.y);
}
// Two neighbouring cuts through the same ring. The warp along the
// length of the plank belongs to the fibres, never to the camera.
fn odTeakBands(x:f32)->f32{
  let p=fract((floor(x)+vec2f(.0,1.))*.1031);
  let q=p*(p+19.19);
  let v=fract(q*(q+3.81));
  let a=fract(x);
  return mix(v.x,v.y,a*a*(3.-2.*a));
}
// Project the reflected view onto the starboard windbreak and pool edge.
// The fixed hardware is in ship space, so its reflection follows the eye.
fn odTeakDeckProbe(p:vec3f,v:vec3f,sky:vec3f,rough:f32,elapsed:f32)->vec3f {
  if(abs(v.x)<.063){return sky;}
  let slope=vec2f(-v.y,v.z)/v.x;
  let origin=vec2f(p.y-44.,p.z);
  if(v.x<0.&&p.x<17.55){
    let q=origin+(17.55-p.x)*slope;
    let frame=smoothstep(-24.56,-24.32,q.y)*(1.-smoothstep(-14.94,-14.72,q.y));
    let post=abs(fract((q.y+24.42)/1.92+.5)-.5)*1.92;
    let pipe=min(abs(q.x-1.138),post+.02);
    let band=(1.-smoothstep(.035,.092+rough,pipe))*(1.-smoothstep(1.15,1.29,q.x));
    var image=mix(sky,vec3f(.17,.26,.34),.49*frame*(1.-smoothstep(.92,1.14,q.x)));
    let rim=1.-smoothstep(.014,.045+rough,abs(q.x-1.157));
    image=mix(image,vec3f(.11,.125,.135)+vec3f(3.7,3.,1.89)*rim,frame*band);
    let d=origin+(17.246-p.x)*slope-vec2f(.613,-16.42);
    let ring=1.-smoothstep(.045,.136+rough,abs(length(d)-.376));
    let tape=1.-smoothstep(.04,.122+rough,abs(abs(d.x)-abs(d.y)));
    return mix(image,mix(vec3f(1.58,.19,.018),vec3f(1.3,1.19,1.03),tape),ring*step(p.x,17.246));
  }
  if(v.x>0.){
    var q=origin+(13.-p.x)*slope;
    var pane=step(13.,p.x);
    // Intersect the rounded acrylic return when the straight wall is
    // missed. This keeps the bright waterline continuous past the ladder.
    if(abs(q.y-3.5)>18.6){
      let o=p.xz-vec2f(9.1,select(-15.1,22.1,q.y>3.5));
      let d=-v.xz;
      let b=dot(o,d);
      let a=dot(d,d);
      let discriminant=b*b-a*(dot(o,o)-15.21);
      let hit=(-b-sqrt(max(.0,discriminant)))/a;
      q=origin+hit*vec2f(v.y,-v.z);
      pane=smoothstep(.0,.14,discriminant)*smoothstep(.0,.08,hit);
    }
    // The absent panel opens a brighter reflection. Blur its projected
    // edge more as the ray travels further along the damp, rough wood.
    if(elapsed>=0.){
      let blur=.16+.18*abs(p.x-13.)+rough;
      pane*=smoothstep(3.5-blur,3.5+blur,abs(q.y+10.5));
    }
    let rim=1.-smoothstep(.018,.067+rough,abs(q.x-1.3));
    let fill=1.-smoothstep(1.12-rough,1.46+rough,q.x);
    // More sky comes through the upper glass than the deep aqua shoe.
    let glass=vec3f(.024,.234,.304)+vec3f(.037,.273,.31)*clamp(q.x,0.,1.3);
    let wall=mix(glass,vec3f(.20,.34,.41),clamp(elapsed*.49,0.,1.));
    let legs=vec2f(13.03943,13.41327)-p.x;
    let d=abs(p.z+legs*slope.y+vec2f(17.2867,16.40248));
    let stems=(1.-smoothstep(vec2f(.011),vec2f(.081+rough),d))*
              (1.-smoothstep(vec2f(1.03),vec2f(1.29),legs*slope.x+origin.x))*step(legs,vec2f(0.));
    let pole=max(stems.x,stems.y);
    return mix(sky,wall,fill*pane)+vec3f(1.47,1.64,1.82)*(.46*rim*pane+pole);
  }
  return sky;
}
// Contact falloff at the bases of the four planters, the rail shoe,
// and the loose chaise. The chaise is intentionally absent from the
// static sunlight bake. Its contact releases as the bow wave reaches it.
fn odTeakContact(q:vec2f,elapsed:f32)->f32 {
  if(q.x<12.1||q.x>19.8||q.y< -24.6||q.y>16.7){return 1.;}
  let center=select(select(vec2f(18.85,15.48),vec2f(18.73,3.08),q.y<9.28),
                    select(vec2f(18.81,-5.93),vec2f(17.85,-14.12),q.y< -10.025),q.y< -1.425);
  let pots=abs(q-center);
  let planter=max(pots.x,pots.y)-select(.41,.512,q.y< -10.025);
  let rail=max(abs(q.x-17.55)-.137,abs(q.y+19.62)-4.8);
  let pole=min(length(q-vec2f(13.03943,-17.2867)),length(q-vec2f(13.41327,-16.40248)))-.14;
  let chair=max(abs(q.x-13.15)-.725,abs(q.y+18.24)-.41);
  let margin=min(min(planter,rail),min(chair,pole));
  var ao=.50+.5*smoothstep(-.035,.193,margin);
  if(abs(q.y+10.5)<1.7&&abs(q.x-14.75)<2.3){
    let hit=odFrames[45];
    let arrival=.12+length(vec2f(1.75,clamp(hit.x,-14.,-7.)+10.5))/clamp(hit.z,7.,11.8);
    let d=q-vec2f(14.75,-10.5);
    let local=vec2f(.96639*d.x-.25708*d.y,.25708*d.x+.96639*d.y);
    let shadow=max(abs(local.x+.36)-1.12,abs(local.y-.117)-.4);
    let runner=max(abs(local.x)-.98,abs(local.y)-.38);
    let cover=(1.-smoothstep(-.115,.17,shadow))*.51+(1.-smoothstep(-.03,.16,runner))*.31;
    ao*=1.-cover*(1.-smoothstep(0.,.16,elapsed-arrival));
  }
  return ao;
}
fn odTeak(p:vec3f,n:vec3f,v:vec3f,base:vec3f,colour:vec3f,env:vec3f,shade:f32,t:f32)->vec3f {
  let dist=length(camera.at-p);
  let horizontal=abs(n.y)>.72;
  let uv=select(select(p.xy,p.zy,abs(n.x)>.68),p.xz,horizontal);
  let bow=abs(p.y-27.)<.002 && p.z< -141. && base.r>.29;
  let bridge=abs(p.x)<16.02 && p.z< -112.99 && p.z> -143.01 && p.y>=28.998 && p.y<=29.502 && base.r>.29;
  let dock=abs(p.y-.66)<.012 && p.x>6.99 && p.x<17.72 && p.z>94.99 && p.z<132.01;
  let landing=p.x>13.69&&p.x<17.31&&p.z> -22.41&&p.z< -18.69&&
    (abs(p.y-44.1875)<.002||abs(p.y-44.375)<.002);
  if(landing){
    // The margin follows both quarter-circle edges of the two new risers.
    // End the straight caulk lines at the dark inset, then let the
    // hardwood grain run around the arc rather than across the brass.
    let arc=length(max(abs(p.xz-vec2f(15.55,-20.625))-vec2f(1.,.9375),vec2f(0.)));
    let rim=arc-select(.635,.210,p.y>44.25);
    if(rim>.0){
      let wave=sin(437.*rim+.86*sin(dot(p.xz,vec2f(19.2,13.2))));
      return colour*vec3f(.97,.852,.762)*(1.+.097*wave*(1.-smoothstep(2.,9.,dist)))+.025*env;
    }
  }
  let deck=n.y>.96 && (abs(p.y-44.)<.002||landing||bow||bridge||dock);
  let facing=clamp(dot(n,v),0.,1.);
  // Quarter-sawn boards. End cuts are staggered, and the two adjoining
  // pieces of timber each keep their own fibre direction and heartwood.
  // Three 111 mm strakes per one-third metre. Every fourth joint aligns
  // with the coarser deck in rail reflections and refracted wash.
  let narrow=deck&&!bridge&&!dock;
  let pitch=select(select(.14814815,.11111111,narrow),.278,dock);
  let stride=select(uv.x*select(6.75,9.,narrow),(uv.x-7.26)/.278,dock);
  let plank=floor(stride);
  let offset=odTeakHash(vec2f(plank,13.2));
  let along=uv.y*.2631579+offset;
  let cut=odTeakHash(vec2f(plank,floor(along)));
  let aa=max(.00042,dist*.00139);
  let dx=aa*(1.+abs(v.x)/(.13+facing));
  let dz=aa*(1.+abs(v.z)/(.09+facing));
  let signedJoint=(fract(vec2f(stride,along)+.5)-.5)*vec2f(pitch,3.8);
  let edge=abs(signedJoint);
  let footprint=vec2f(dx,dz);
  let gap=vec2f(select(.00235,.00212,narrow),.0017);
  let caulk=clamp((gap+.5*footprint-edge)/footprint,vec2f(0.),min(vec2f(1.),2.*gap/footprint));
  let seam=select(0.,max(caulk.x,caulk.y),deck&&!dock);
  let close=1.-smoothstep(.009,.028,dx);
  let detail=1.-smoothstep(.0024,.009,dx);
  let tone=(cut-.5)*(1.-smoothstep(22.,68.,select(dist,max(dist,dx*880.),narrow)));
  var grain=0.;
  var figure=0.;
  var fibre=0.;
  if(close>0.){
    // A low-frequency figure flexes the bands under the fine dark pores.
    // Stretching the coordinate along the grain preserves real wood scale
    // on stair nosings and on the vertical wall panels in the suites.
    let a=vec2f(uv.x+cut*3.7,uv.y+offset*19.);
    let bend=sin(a.y*1.617+a.x*7.96+cut*15.);
    let x=a.x+bend*.0044+.0027*sin(a.y*3.31-a.x*8.43+bend);
    let early=odTeakBands(x*select(61.,69.+21.*offset,narrow)+.21*sin(a.y*4.1+offset*12.));
    figure=(early-.5)*close;
    grain=.365*figure;
    if(detail>0.){
      let late=odSoftField(vec2f(x*154.+1.2*early,a.y*select(6.78,3.4+1.9*cut,narrow)));
      let pore=odTeakBands(x*312.+late*select(2.2,1.24,narrow)+.23*sin(a.y*31.3));
      fibre=(late-.5)*detail;
      let split=1.-smoothstep(.065,.217,late+.12*pore);
      grain+=.389*fibre+detail*(.308*(pore-.5)-.348*split);
    }
  }
  // Match adjacent stock in value, keeping the fine pore contrast.
  let stock=select(vec3f(.471,.538,.58),vec3f(.304,.384,.451),narrow);
  var wood=colour*max(vec3f(.119),1.+grain+tone*stock);
  if(!deck){return wood;}
  let bevel=sign(signedJoint.x)*max(0.,1.-abs(edge.x-.004)/(.0026+dx))*.0026/(.0026+dx);
  // A pair of matching timber plugs is let into the ends of each board.
  if(edge.y<.067&&dx<.009&&!dock){
    let plug=length(vec2f(edge.x-select(.031,.017,narrow),edge.y-.043));
    let ring=1.-smoothstep(.00045,.00083+aa,abs(plug-.0052));
    let head=1.-smoothstep(.003,.005+aa,plug);
    wood*=1.+(.088*head-.296*ring)*detail;
  }
  wood*=vec3f(.873,.693,.571)*(1.-.46*bevel);
  if(bridge){
    // The bridge has a clear, dry satin finish. Its forward windscreen
    // casts a cool reflection that slides over the caulked command walk.
    let ray=reflect(-v,n);
    let reach=(p.z+142.8)/max(.025,-ray.z);
    let uvw=p.xy+ray.xy*reach;
    let mullion=abs(fract((uvw.x+.174)/2.625+.5)-.5);
    let pane=smoothstep(29.66,30.01,uvw.y)*(1.-smoothstep(32.29,32.63,uvw.y))*
             (1.-smoothstep(10.21,10.61,abs(uvw.x)))*smoothstep(.02,.085,mullion)*smoothstep(.03,.27,-ray.z);
    let gloss=.048+.32*pow(1.-facing,4.);
    return (wood*.94+gloss*mix(env,vec3f(.52,.85,1.1),pane))*(1.-seam*.80);
  }
  // A shallow film clings to the boards in broken patches near the pool.
  var contact=1.;
  var eddy=0.;var islands=0.;
  if(dist<23.){
    eddy=.26*sin(p.x*7.64+p.z*2.24)+.17*sin(8.41*p.z-p.x*4.27);
    islands=odSoftField(p.xz*vec2f(5.7,3.4)+eddy*1.87)-.5;
  }
  var pool=1.-smoothstep(2.,9.,max(abs(p.x-2.)-11.,abs(p.z-3.5)-22.5));
  if(dock){pool=smoothstep(7.,16.5,p.x);}
  if(bow){
    let q=vec2f(abs(p.x),-p.z);
    let spa=min(length(q-vec2f(7.35,151.87))-3.04,length(q-vec2f(4.91,161.76))-2.37);
    pool=1.-smoothstep(.55,4.8,spa);
    let pot=min(length(q-vec2f(10.31,157.32)),length(p.xz-select(vec2f(5.5,-156.42),vec2f(-3.62,-156.54),p.x<0.)))-.72;
    contact=.45+.55*smoothstep(-.03,.31,min(pot,spa+.14));
  }
  let elapsed=odFrames[0].y;
  // Water lingers against the metal channel, collects along the black
  // caulk and thins to a satin finish on the crowns of the planks.
  let border=length(max(abs(p.xz-vec2f(2.,3.5))-vec2f(7.1,18.6),vec2f(0.)))-3.9;
  let gutter=1.-smoothstep(.32,1.39,border);
  let rail=max(abs(p.x-17.16)-.041,abs(p.z+19.62)-4.8);
  let wash=1.-smoothstep(.025,.57,rail+.155*eddy+.098*islands);
  let moisture=.37*eddy+.25*islands+.15*tone+.22*grain;
  let runoff=select(0.,max(gutter,wash),abs(p.y-44.)<.002||landing);
  var wet=clamp(.106+pool*(.269+moisture)+.623*runoff+.17*(1.-smoothstep(.003,.016,edge.x))*close,.055,.94);
  // Narrow wet patches form around the windbreak. Grain breaks each edge
  // across the board while long streaks collect in the lower plank joints.
  var varnished=0.;
  if(p.x>12.88&&p.x<17.69&&p.y>43.985&&abs(p.z+16.)<9.&&dist<12.){
    let seed=odSoftField(p.xz*vec2f(2.96,.91)+vec2f(eddy,.14*islands));
    let poolEdge=smoothstep(.38,.68,seed+.16*islands+.37*grain+.19*tone);
    let path=smoothstep(12.88,13.16,p.x)*(1.-smoothstep(17.33,17.69,p.x));
    varnished=path*(1.-smoothstep(7.,9.,abs(p.z+16.)))*(1.-smoothstep(7.,12.,dist));
    // Only fill the dry fraction. The channel and the wave already
    // supply their own coverage where the patches overlap.
    wet+=varnished*(.08+.78*poolEdge+.10*wash)*(1.-wet);
  }
  var ripple=0.;
  if(elapsed>=0.&&p.x>13.&&abs(p.z+10.5)<9.){
    let across=p.x-13.;
    let hit=odFrames[45];
    let age=elapsed-.12;
    let travel=length(vec2f(14.55,clamp(hit.x,-14.,-7.)+10.5));
    let arrival=max(0.,age)*clamp(hit.z,7.,11.8)*14.55/travel-across+.33*islands;
    let spread=abs(p.z-mix(clamp(hit.x,-14.,-7.),-10.5,smoothstep(0.,.62,age)))-across*.19-.28*islands;
    let wake=smoothstep(-.28,.37,arrival)*(1.-smoothstep(2.88,4.19,spread))*smoothstep(0.,.28,age);
    let clings=1.-smoothstep(.005,.039,edge.x);
    let film=1.-smoothstep(6.5,24.+6.*islands,age);
    wet=max(wet,wake*(.63+.37*film+.26*(1.-film)*clings));
    // After the crest sweeps past the chaise, the shallow film follows
    // the camber into the two real scuppers. A broken glint runs toward
    // each brass fitting, then dies before the absorbed moisture does.
    if(age>1.1&&age<17.&&abs(p.x-16.746)<1.09&&abs(p.z+10.32)<6.46&&dist<12.&&abs(p.y-44.)<.002){
      let q=p.xz-vec2f(16.746,select(-16.62,-4.02,p.z> -10.32));
      let radius=length(q);
      let channel=abs(q.x+.107*eddy+.059*islands+.041*grain);
      let travel=age-1.42-(6.31-radius)*.64;
      let sheet=smoothstep(.04,.86,travel)*(1.-smoothstep(6.9,12.8,travel));
      let width=.096+.078*min(radius,5.4);
      let reach=1.-smoothstep(6.04,6.46,abs(p.z+10.32));
      let pour=sheet*reach*(1.-smoothstep(.3*width,width,channel));
      wet=max(wet,pour);
      let run=sin(16.2*radius+age*13.8+4.2*eddy+3.7*islands+1.13*grain);
      let eddies=sin(9.72*channel-2.6*radius-age*5.6+islands*2.3);
      let glint=1.-smoothstep(.02,.28+.01*dist,abs(run+.83*eddies+grain));
      ripple=glint*pour*max(.0,.39+.79*islands+.67*grain+.45*eddy)*(1.-smoothstep(6.,12.,dist));
    }
  }
  wet=mix(wet,.27*pool,smoothstep(10.,23.,dist));
  let grazing=1.-facing;
  let fres=grazing*grazing*grazing*grazing;
  let reflectivity=(.035+.268*fres)*(.63+1.46*wet);
  var reflected=mix(env,vec3f(.93,.744,.56),.11+.115*max(0.,-v.x));
  if(dock){reflected=mix(reflected,vec3f(.21,.71,.87),.69*smoothstep(.03,.82,-v.x));}
  if(p.x>=12.8&&p.x<=18.1&&p.z> -25.&&p.z<24.&&dist<20.){
    let ray=v+vec3f(.033*grain+.016*eddy,.057*grain+.018*tone+.026*islands,.012*eddy);
    let sampleRGB=odTeakDeckProbe(p,ray,reflected,.034+aa*2.+.054*(1.-wet),elapsed);
    reflected=mix(reflected,sampleRGB,(1.-smoothstep(12.,20.,dist))*smoothstep(.064,.135,abs(v.x)));
  }
  // The near palm and the white porcelain planter live inside the
  // reflected windbreak. Intersect the reflection with their own column
  // so the foot remains anchored as the player walks down the deck.
  if(varnished>.0&&v.x<.02&&p.z< -13.58){
    let offset=p.xz-vec2f(17.85,-14.12);
    let drift=vec2f(.069*grain+.021*eddy,.13*grain+.051*islands);
    let lengthRay=max(.002,dot(v.xz,v.xz));
    let rise=max(.0,dot(offset,v.xz)/lengthRay);
    let ht=p.y-44.+rise*v.y;
    let cut=clamp((ht-.785)*.316,0.,1.);
    let bend=vec2f(-.32*cut*cut,.388*cut)+vec2f(.394,1.36)*cut*cut*cut;
    let line=offset-v.xz*rise+drift;
    let blur=.047+.052*rise+.056*(1.-wet);
    let box=max(abs(line.x),abs(line.y));
    let pot=(1.-smoothstep(.408,.553+blur,box))*(1.-smoothstep(.62,.9+blur,ht));
    let limb=length(line-bend);
    let leafMask=1.-smoothstep(.047,.138+blur,limb);
    let trunk=leafMask*smoothstep(.62,.97,ht)*(1.-smoothstep(3.29,4.02,ht));
    let glaze=vec3f(.835,.686,.469)*(.45+.55*smoothstep(-.34,.5,line.x));
    reflected=mix(reflected,glaze,varnished*pot);
    reflected=mix(reflected,vec3f(.107,.07,.033),varnished*trunk);
  }
  let light=1.-clamp(shade,0.,1.);
  // Let the palm canopy already in env and the nearby acrylic read
  // through one smooth film, retaining the dark leaves in shadow.
  let shadeFilm=select(0.,pool*wet*(1.-light),narrow);
  let gloss=max(.18,.95+(.386*fibre+grain)*(1.-.64*shadeFilm))*(.96+.18*tone);
  let shine=clamp(dot(reflect(-v,n),vec3f(.563,.748,-.35))+grain*.076-.034*bevel,0.,1.);
  // The wet varnish absorbs more light on the way in and out. Blue
  // scattered skylight stays visible between the shadows of the leaves.
  let varnish=vec3f(.275,.177,.076)*pool*light;
  let absorption=vec3f(1.)-wet*select(vec3f(.511),vec3f(.545,.588,.617),narrow);
  wood=wood*absorption*(vec3f(1.)-varnish)+reflected*(reflectivity*gloss*(.875+.125*light+.46*shadeFilm));
  wood+=vec3f(.048,.041,.046)*pool*shade*(.54+select(.46,-.21,narrow)*wet)+vec3f(.185,.296,.392)*ripple;
  // Break the sun lobe into warm flashes with the filtered fibres
  // and wet islands. Unresolved flecks return to a satin sheen.
  let foil=smoothstep(.19,.51,.67*islands+.52*fibre+.39*grain+.31*eddy);
  let facets=select(0.,close*wet,narrow);
  let beam=pow(shine,54.)*(1.+facets*(2.8*foil-.41));
  wood+=vec3f(1.72,1.22,.78)*light*(.16+.84*wet)*(beam+.47*facets*foil*foil*grazing);
  // Sunlight reflected off the polished rail forms a broken amber ribbon
  // on the drain edge. Each damp fibre has a slightly different slope.
  if(p.x>12.9&&p.x<17.66&&p.z> -24.2&&p.z<23.&&dist<15.&&p.y>43.97){
    // Individual drops survive in the rough pores beside the drain.
    // They use the same filtered bead profile as the wet hull paint.
    if(dist<5.7&&wet>.44){
      let bead=odBeads(p.xz*.737+vec2f(4.9,7.3),dist);
      let drops=smoothstep(.476,.932,wet+islands*.486-.128)*(.375+.456*light);
      wood=wood*(1.-.53*bead.x*drops)+vec3f(1.15,.994,.732)*bead.y*drops;
    }
    let reach=1.-smoothstep(7.,15.,dist);
    if(wash>0.&&v.x<0.){
      let spec=smoothstep(-.23,.55,-v.x);
      let c=odSoftField(p.xz*vec2f(67.5,49.1)+vec2f(eddy,grain)*3.2);
      let slope=-v.x/max(.07,v.y);
      let lobe=17.55-p.x+.065*eddy+.065*islands+.148*grain+.063*(c-.5);
      let track=abs(lobe-(.461-(p.y-44.))*slope);
      let streak=1.-smoothstep(.005,.073+aa*2.,track);
      let halo=1.-smoothstep(.03,.202,track);
      let catches=smoothstep(.28,.845,c+moisture+.24*figure);
      let glint=wash*(.32+.68*light)*spec*reach*(.065+2.35*catches)*(.72+.55*eddy);
      wood+=vec3f(2.38,.964,.393)*glint*(.193*halo+2.49*streak);
    }
    // Moving pools of concentrated light projected through the curved
    // acrylic. Attenuate them when the broken bay starts to drain.
    let arc=1.-smoothstep(.48,2.56,border+.32*eddy);
    if(arc>0.&&elapsed<2.5){
      let c=odTeakBands(p.x*76.6+p.z*52.6+islands*4.14+grain*4.58);
      let q=vec2f(8.88*p.x+3.56*p.z,p.z*5.92+2.61*p.x)+vec2f(.469*t,-.45*t)+vec2f(islands,-eddy)*.446;
      let w=sin(q.x+sin(q.y*.79+t*.31)+1.6*eddy);
      let wave=sin(q.y-w*1.17+q.x*.397-t*.48);
      let d=abs(w+.72*wave+.54*islands+.137*(c-.5)+.237*grain);
      let e=abs(wave-.39*w-.85*eddy-.12*(c-.5));
      let filament=min(d,e+.028);
      let focus=1.-smoothstep(.009,.112+aa*5.,filament);
      let taper=1.-smoothstep(.18,2.5,elapsed);
      let intensity=smoothstep(.21,.88,.427+1.59*islands+.42*eddy+.327*grain+.305*(c-.5));
      let band=arc*reach*taper*(.48+.52*light)*intensity;
      wood+=vec3f(3.97,1.55,.307)*band*(focus+.26*(1.-smoothstep(.02,.38,filament)));
    }
  }
  return wood*(1.-seam*.895)*odTeakContact(p.xz,elapsed)*contact;
}
`;
