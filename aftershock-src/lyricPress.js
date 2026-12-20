// Two three-colour one-sheets. Distances are in the printer's 300 x 400
// drawing, from the top left. No artwork is attached to a span's bounds:
// those shrink after a cut. The names use the same small matrix of dies.
function billing(copy){
 const abc=' ACEILNOPRTUVY';
 const words=[0,0,0];
 for(let i=0;i<copy.length;i++)words[i>>3]|=abc.indexOf(copy[i])<<((i&7)*4);
 return 'vec3u('+words.map(w=>(w>>>0)+'u').join(',')+')';
}
export const lyricPress=`
fn lyricPaper(q:vec3f,axis:u32)->bool{
 return axis==0u&&abs(q.x+40.5375)<.00045&&abs(q.y-1.8875)<1.013&&abs(abs(q.z-44.)-4.9125)<.763;
}
// Two different sets of capitals. NOIR has a round O with overshoot,
// a diagonal leg clear of the bowl and a heavy shaded downstroke.
// TIDE has high-contrast stems, scooped brackets and narrow hairlines.
fn lyricTitle(p:vec2f,city:bool)->f32{
 let x=p.x;let y=p.y-73.;let end=abs(y)-35.;
 if(city){
  let stems=abs(abs(x-56.)-21.)-5.5;
  let slant=abs(x-56.-.6*y)-7.3;
  let n=max(end,min(stems,slant));
  let o=abs(length(vec2f((x-128.)*1.064,y))-29.7)-6.9;
  let i=max(end,min(abs(x-185.)-6.7,max(29.7-abs(y),abs(x-185.)-14.)));
  let arc=abs(length(vec2f(max(0.,x-242.),y+14.))-15.7)-5.3;
  let tail=max(-y-2.,abs(x-239.-.707*y)-7.2);
  let r=max(end,min(abs(x-217.)-6.3,max(217.-x,min(arc,tail))));
  return min(min(n,o),min(i,r));
 }
 let tip=max(0.,abs(y)-25.);
 let stem=5.35+.052*tip*tip;
 let shaft=min(abs(x-61.),min(abs(x-118.),min(abs(x-155.),abs(x-228.))))-stem;
 let foot=min(abs(x-61.),min(abs(x-118.),min(abs(x-155.),abs(x-228.)+4.)))-15.;
 let top=max(abs(x-61.)-33.,min(y+30.2,max(y+20.,29.-abs(x-61.)+.22*(y+24.))));
 let ring=vec2f(max(0.,x-174.),y);
 let d=max(155.-x,max(length(ring*vec2f(.951,1.))-35.,30.7-length(ring*vec2f(1.188,1.))));
 let arms=max(abs(x-249.)-24.,min(30.7-abs(y),max(abs(y+2.)-2.15,x-265.)));
 let spur=min(max(19.-abs(y),abs(x-270.)-2.7),max(abs(y+2.)-10.,abs(x-263.)-2.2));
 return max(end,min(min(shaft,max(foot,31.7-abs(y))),min(min(top,d),min(arms,spur))));
}
// A single small die at the point under the eye. Hairline copy fades
// away before the tracking between characters falls below a pixel.
fn lyricCredit(p:vec2f,pitch:f32,h:f32,word:vec3u,aa:f32)->f32{
 let k=p.x/pitch+.5;
 if(abs(p.y)>.72*h||k<0.||k>=24.||aa>.33*h){return 0.;}
 let j=u32(k);let id=(word[j>>3u]>>((j&7u)*4u))&15u;
 if(id==0u){return 0.;}
 let x=(fract(k)-.5)*1.39;let y=p.y/h;
 let l=abs(x+.283);let b=abs(abs(y)-.44);let v=abs(x);
 let oval=abs(length(vec2f(x,max(0.,abs(y)-.157)))-.283);
 var d=v;
 if(id==1u){d=min(abs(v-.154-.298*y),max(abs(y-.134),v-.219));}
 if(id==2u){d=max(oval,min(x-.073,.16-abs(y)));}
 if(id==3u){d=min(l,min(b,max(abs(y),x-.19)));}
 if(id==5u){d=min(l,abs(y-.44));}
 if(id==6u){d=min(abs(v-.283),abs(x-.644*y));}
 if(id==7u){d=oval;}
 if(id==8u||id==9u){
  d=min(l,abs(length(vec2f(max(0.,x-.053),y+.217))-.223));
  if(id==9u){d=min(d,max(-y,abs(x-.663*y)));}
 }
 if(id==10u){d=min(v,abs(y+.44));}
 if(id==11u){d=abs(length(vec2f(x,max(0.,y-.157)))-.283);}
 if(id==12u){d=abs(v-.15+.326*y);}
 if(id==13u){d=abs(v-max(0.,-.665*y));}
 return (1.-smoothstep(-aa,aa,(max(d-.073,max(abs(y)-.5,v-.35)))*h))*(1.-smoothstep(.145,.33,aa/h));
}
// Venetian shadows cross the sunset. Distant rooftops recede into the
// vermilion plate. The sharply lit tower and a fedora share the key ink.
fn lyricNoir(p:vec2f,a:f32,black:vec3f,gold:vec3f,red:vec3f)->vec3f{
 let x=p.x;let y=p.y;
 let disk=length(p-vec2f(146.,219.));
 let wash=smoothstep(125.,275.,y);
 let ray=abs(x-52.-(317.-y)*.846);
 var c=mix(red*.89,vec3f(.876,.145,.032),wash);
 c*=1.+.17*(1.-smoothstep(-a,a,ray-(317.-y)*.196));
 let sun=mix(vec3f(1.,.761,.286),gold,smoothstep(151.,265.,y));
 c=mix(c,sun,1.-smoothstep(-a,a,disk-86.));
 let blind=avenueBand(y+.112*x,12.2,1.23,a);
 c*=1.-.205*blind*smoothstep(168.,262.,y);
 let lane=floor((x+.079*y)/23.);
 let pos=fract((x+.079*y)/23.);
 let roof=226.+55.*fract(lane*.5714)+8.*fract(lane*.31);
 let trim=max(roof+7.-y,abs(pos-.5)*23.-11.5);
 let far=min(289.-y,min(trim,max(roof-y,abs(pos-.5)*23.-6.25)));
 c=mix(c,mix(black,red,.46),1.-smoothstep(-a,a,far));
 let u=x-209.-.049*(y-205.);let side=abs(u);
 let spike=max(side-1.65,147.-y);
 let crown=max(side-9.,176.-y+side*.51);
 let cap=min(min(spike,crown),max(side-17.,191.-y));
 let wall=min(cap,min(max(side-23.,204.-y),max(side-33.,244.-y)));
 let blocks=min(wall,max(abs(x-268.)-19.,249.-y));
 let face=1.-smoothstep(-a,a,blocks);
 let flank=1.-smoothstep(-a,a,u+7.);
 let windows=avenueBand(u,7.1,1.28,a)*avenueBand(y,11.,2.85,a);
 let lamp=.43+.57*fract(floor(y/11.+.5)*.618+floor(u/7.1+.5)*.388);
 c=mix(c,black*(1.+.69*flank)+gold*(.88*windows*lamp*smoothstep(187.,205.,y)),face);
 // A raked brim, a pinched crown and a single narrow ribbon.
 let h=x-91.;let v=y-211.-h*.168;let w=abs(h);
 let brim=max(w-67.,abs(v+.00096*h*h)-4.53+.036*w);
 let hat=max(max(w-42.-v*.224,v),-v-39.5+.144*w+max(0.,6.-.28*w));
 let felt=min(hat,brim);
 let chin=y-217.;
 let nose=31.+max(0.,10.-abs(chin-24.)*.984)-max(0.,chin-42.)*1.22;
 let jaw=max(max(h-nose,-h-31.+.224*chin),max(-chin-12.,chin-63.));
 let lapel=min(max(abs(h+5.)-50.,259.-y-.39*h),max(abs(h+17.)-91.-.25*(y-290.),287.-y+.326*h));
 let figure=min(min(felt,jaw),lapel);
 let ribbon=pressLine(v+9.,2.13,a)*(1.-smoothstep(-a,a,hat));
 let collar=pressLine(h-23.+.623*(y-284.),2.6,a)*smoothstep(265.,279.,y);
 let edge=pressLine(jaw+1.62,1.26,a)*smoothstep(13.,29.,h)*(1.-smoothstep(253.,271.,y));
 let coat=black*(.71+.43*smoothstep(-12.,27.,h))+red*(.54*ribbon+.806*collar)+gold*edge*.82;
 c=mix(c,coat,1.-smoothstep(-a,a,figure));
 return mix(c,black,smoothstep(301.,348.,y));
}
// A reaching yacht. The forward sail bellies out towards the light,
// the mainsail is cut in gores, and a narrow wake runs astern.
fn lyricTide(p:vec2f,a:f32,black:vec3f,ivory:vec3f,red:vec3f)->vec3f{
 let x=p.x;let y=p.y;
 let sea=vec3f(.028,.219,.244);
 let horizon=smoothstep(119.,284.,y);
 var c=mix(vec3f(.019,.066,.101),vec3f(.158,.468,.444),horizon);
 let sun=length(p-vec2f(92.,211.));
 c=mix(c,mix(vec3f(1.,.887,.57),vec3f(.967,.377,.123),horizon),1.-smoothstep(-a,a,sun-62.));
 let swell=y-283.+.013*x;
 if(swell> -a){
  let row=floor((y+.044*x)/6.);
  let foam=avenueBand(y+.044*x,6.,.887,a)*(1.-smoothstep(7.,27.,abs(x-89.+53.*(fract(row*.61)-.5))));
  let water=sea*(.39+.51*fract(row*.237))+.45*foam*ivory;
  c=mix(c,water,smoothstep(-a,a,swell));
 }
 let t=(y-134.)/148.;let h=x-139.-22.*t;
 let full=t*(1.-t);
 let main=max(max(3.-h,h-3.-95.*t-61.*full),max(135.-y,y-282.+.063*h));
 let reach=(y-156.)/124.;let bow=reach*(1.-reach);
 let jib=max(max(h+6.+36.*bow,-h-6.-108.*reach-156.*bow),max(156.-y,y-280.-.064*h));
 let stitching=avenueBand(y+.136*h+.0019*h*h,25.,.71,a);
 let sail=ivory*(.919+.085*smoothstep(4.,65.,h)-.123*stitching);
 let reef=pressLine(h-4.-68.*t-16.*full,1.46,a);
 c=mix(c,sail*(1.-.251*reef),1.-smoothstep(-a,a,main));
 let shade=.64+.46*smoothstep(-86.,-12.,h)-.177*stitching;
 c=mix(c,red*vec3f(1.64,1.35,1.16)*shade,1.-smoothstep(-a,a,jib));
 let mast=max(abs(h)-1.55,abs(y-210.)-81.);
 let stay=max(abs(h+5.+.796*(y-139.))-1.,abs(y-211.)-73.);
 c=mix(c,black,1.-smoothstep(-a,a,min(stay,mast)));
 // Pennant, deckhouse, bright gunwale, portholes and the dark keel.
 let flag=max(max(-h-31.,h),abs(y-135.+.096*h)-5.-.158*h);
 c=mix(c,red*1.57,1.-smoothstep(-a,a,flag));
 let u=x-150.;let z=y+.00086*u*u-.024*u;
 let hull=max(max(abs(u)+.83*(z-290.)-110.,290.-z),z-312.);
 let cabin=max(abs(u-21.)+.62*(286.-y)-39.,abs(y-286.)-6.);
 let ports=avenueBand(u,14.,2.92,a)*pressLine(z-298.,1.49,a);
 let line=pressLine(z-305.,1.31,a);
 let body=mix(ivory,black,min(1.,ports+line+.89*smoothstep(306.,311.,z)));
 c=mix(c,body,1.-smoothstep(-a,a,min(hull,cabin)));
 let wake=pressLine(y-316.+.028*u,1.58,a)+.54*pressLine(y-322.+.049*u,1.12,a);
 c=mix(c,ivory,min(1.,wake)*smoothstep(-113.,127.,u));
 let bird=select(vec2f(231.,162.),vec2f(260.,177.),x>249.);
 let wing=abs(x-bird.x);
 let gull=max(wing-12.,abs(y-bird.y+.698*wing-.04*wing*wing)-1.64+.091*wing);
 c=mix(c,ivory,1.-smoothstep(-a,a,gull));
 return mix(c,black,smoothstep(316.,349.,y));
}
fn lyricInk(q:vec3f,px:f32)->vec3f{
 let city=q.z>44.;
 let center=select(39.0875,48.9125,city);
 let p=vec2f(center-q.z,2.9-q.y)*vec2f(300./1.525,400./2.025)+vec2f(150.,0.);
 let a=clamp(px*119.,.08,11.);
 let ivory=vec3f(.947,.799,.555);let gold=vec3f(.97,.443,.084);
 let black=vec3f(.009,.013,.021);let red=vec3f(.516,.036,.018);
 let title=select(vec3f(.011,.041,.068),vec3f(.273,.012,.013),city);
 let accent=select(vec3f(.398,.738,.68),gold,city);
 let x=abs(p.x-150.);let y=p.y;let edge=min(150.-x,200.-abs(y-200.));
 var c=title;
 if(y>118.){
  c=black;
  if(y<350.){
   if(city){c=lyricNoir(p,a,black,gold,red);}
   else{c=lyricTide(p,a,black,ivory,red);}
  }
 }
 if(y<121.){
  let letter=lyricTitle(p,city);
  c=mix(c,black,1.-smoothstep(1.75-a,1.75+a,letter));
  c=mix(c,ivory,1.-smoothstep(-a,a,letter));
  let rule=max(max(x-120.,34.-x),abs(y-23.)-.82);
  let crest=lyricCredit(p-vec2f(129.,23.),10.5,9.,${billing('LYRIC')},a);
  c=mix(c,accent,max(crest,1.-smoothstep(-a,a,rule)));
 }else if(y>341.){
  let actors=select(${billing('LENA RAY  LEO VALE')},${billing('EVE LANE  IRA COLE')},city);
  let names=lyricCredit(p-vec2f(43.75,356.),12.5,12.,actors,a);
  let line=lyricCredit(p-vec2f(94.,376.),8.,7.5,${billing('A LYRIC PICTURE')},a);
  let device=pressLine(abs(x-104.)+abs(y-376.)-4.,.92,a);
  c=mix(c,ivory,max(names,max(.864*line,device)));
 }
 let rules=max(pressLine(y-119.,1.3,a),pressLine(y-339.,.82,a));
 c=mix(c,accent,max(rules,pressLine(edge-10.,.71,a)));
 c=mix(ivory,c,smoothstep(5.-a,5.+a,edge));
 // The stops darken the border of the complete sheet. A fresh tear
 // never acquires a second border or a duplicate of the title.
 return c*(.657+.343*smoothstep(.0,9.,edge));
}
`;
