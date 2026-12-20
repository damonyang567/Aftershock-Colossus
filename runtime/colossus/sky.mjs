// The same moon bearing is used for illumination and for the visible
// disk. Camera-relative vectors are only used to project the sky.
export const MOON=Object.freeze([-.42,.58,.69]);

export const cityNight=/* wgsl */`
    let lunar=normalize(vec3f(${MOON.join(',')}));
    let ca=clamp(dot(rd,lunar),0.,1.);
    let belowClouds=1.-smoothstep(.06,.97,storm);
    let moonLight=night*belowClouds;
    let edge=2.*tanHalf/max(1.,camera.resolution.y);
    let clear=1.-smoothstep(.09,.95,storm);
    let halo=pow(ca,24.)*.077+pow(ca,371.)*.134+pow(ca,1960.)*.163;
    col+=vec3f(.39,.574,1.)*halo*night*(1.-.91*storm);
    // A stereographic chart is locally angle preserving. Use angular
    // distance to the individual centre, rather than painting whole cells.
    if(rd.y>.035&&clear>.003&&ca<.9995){
      let chart=rd.xz/(1.+rd.y);
      let stars=chart*111.;
      let cell=floor(stars);
      let pick=skyHash(cell);
      if(pick>.972){
        let id=skyHash(cell+vec2f(42.,13.));
        let off=vec2f(skyHash(cell+vec2f(-20.,3.)),skyHash(cell+vec2f(2.,8.)));
        let delta=(fract(stars)-.265-.47*off)*2./(111.*(1.+dot(chart,chart))*edge);
        let d2=dot(delta,delta);
        let pulse=.88+.115*sin(camera.time*(1.1+id)+off.x*23.);
        let size=.412+.24*id*id;
        let point=exp2(-d2/(size*size))+.042*id*exp2(-d2*.61);
        let luminosity=(.073+.484*id*id*id)*pulse*point;
        let tone=mix(vec3f(.589,.783,1.),vec3f(1.,.846,.641),smoothstep(.51,.88,off.y));
        col+=tone*luminosity*smoothstep(.035,.245,rd.y)*night*clear*(1.-.9*pow(ca,26.));
      }
    }
    if(ca>.998&&moonLight>.001){
      let tangent=normalize(cross(lunar,vec3f(0.,1.,0.)));
      let top=cross(tangent,lunar);
      let radius=.024;
      let xy=vec2f(dot(rd,tangent),dot(rd,top))/radius;
      let dist=length(xy);
      let soft=.67*edge/radius;
      let disc=1.-smoothstep(1.-soft,1.+soft,dist);
      let h=sqrt(max(.0,1.-dot(xy,xy)));
      let lighting=dot(vec3f(xy,h),normalize(vec3f(.49,.27,.8)));
      let albedo=skyFbm(xy*4.+vec2f(8.23,17.61))+.19*skyNoise(xy*16.);
      let mare=smoothstep(.49,.75,albedo);
      let moon=vec3f(.843,.906,1.)*(.019+(1.-.56*mare)*(.307+.95*max(0.,lighting))*
                         smoothstep(-.061,.022,lighting));
      col=mix(col,moon,disc*moonLight);
    }
    let cityGlow=(1.-smoothstep(.0,.188,rd.y))*night;
    col+=vec3f(.026,.018,.013)*cityGlow*(1.-.54*storm);
`;

export const cloudLight=/* wgsl */`
    if(camera.space>0u){
      // Keep a clear sunlit afternoon. Erode only the edge of a cloud and
      // vary the shadow near its lower flank. No transparent world geometry.
      let high=uv*21.+vec2f(.021,-.017)*camera.time;
      let edgeNoise=(skyNoise(high)-.5)*.108+(skyNoise(high*2.43)-.5)*.053;
      let solid=n1*.705+n2*.295+edgeNoise;
      let slope=smoothstep(.04,.27,rd.y);
      dens=smoothstep(cov-.006,cov+.234,solid)*smoothstep(.004,.072,rd.y);
      let cloudRim=smoothstep(.06,.35,dens)*(1.-smoothstep(.43,.91,dens));
      let under=smoothstep(.531,.827,solid+.127*(1.-slope));
      let sunGlow=pow(sunCos,5.)*(1.-night);
      cloudCol*=1.-.28*under;
      cloudCol+=cloudRim*vec3f(.154,.145,.115)*(.64+sunGlow)*(1.-storm)*(1.-night);
      let cirrus=skyNoise(uv*vec2f(3.8,19.9)+vec2f(.72,3.2)*n2);
      let veil=smoothstep(.63,.935,cirrus)*slope*.086*(1.-storm)*(1.-night);
      col=mix(col,vec3f(.773,.791,.838),veil);
    }
`;
