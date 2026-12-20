// Poolside crescent bar. The upper sun terrace doubles as the bar's canopy.
export function draw(deck) {
    // The island is raised above the lido. Every tread is shared with the
    // walking and projectile model. The narrow strip alongside the pool stays open.
    const lift=.72
    for (let j=0;j<4;j++){
        const x=-16.64,z=20.35,w=12.18-.78*j,d=26.02-.78*j
        const y=44+(j+1)*lift/4
        deck.box(x,y-.113,z,w-.036,.134,d-.036,'ivory')
        deck.box(x,y-.026,z,w,.052,d,'teak')
        deck.solid(x,y-.09,z,w,.18,d)
        for(const sign of [-1,1]){
            const edge=x+sign*(w/2-.013),end=z+sign*(d/2-.013)
            const a=z-d/2+.065,b=z+d/2-.065,l=x-w/2+.065,r=x+w/2-.065
            const u=edge-sign*.045,v=end-sign*.045
            deck.quad([edge,y-.08,a],[edge,y-.08,b],[edge,y-.054,b],[edge,y-.054,a],'light')
            deck.quad([l,y-.08,end],[r,y-.08,end],[r,y-.054,end],[l,y-.054,end],'light')
            deck.quad([u-.011,y+.003,a],[u+.011,y+.003,a],[u+.011,y+.003,b],[u-.011,y+.003,b],'brass')
            deck.quad([l,y+.003,v-.011],[l,y+.003,v+.011],[r,y+.003,v+.011],[r,y+.003,v-.011],'brass')
        }
    }
    const up=p=>p.length===3?[p[0],p[1]+lift,p[2]]:[p[0],p[1]+lift,p[2],p[3],p[4],p[5]]
    const g={
        quad(a,b,c,d,m){deck.quad(up(a),up(b),up(c),up(d),m)},
        tri(a,b,c,m){deck.tri(up(a),up(b),up(c),m)},
        box(x,y,z,...a){deck.box(x,y+lift,z,...a)},
        solid(x,y,z,...a){deck.solid(x,y+lift,z,...a)},
        ell(x,y,z,...a){deck.ell(x,y+lift,z,...a)},
        tube(a,b,...args){deck.tube(up(a),up(b),...args)}
    }
    const cx = -16.5, cz = 17.25, pi = Math.PI, floor = 44, terrace = 47.8
    const sin = Math.sin, cos = Math.cos
    const mix = (a,b,u) => [a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u,a[2]+(b[2]-a[2])*u]
    // Open-ended tubing for joinery where the ends meet other pieces.
    function rod(a,b,r,m,n=6,end=r) {
        const dx=b[0]-a[0], dy=b[1]-a[1], dz=b[2]-a[2]
        const l=Math.sqrt(dx*dx+dy*dy+dz*dz), h=Math.sqrt(dx*dx+dz*dz)
        const ux=h?dz/h:1, uz=h?-dx/h:0
        const vx=dy*uz/l, vy=(dz*ux-dx*uz)/l, vz=-dy*ux/l
        function rim(p,j,radius){
            const c=cos(2*pi*j/n)*radius, s=sin(2*pi*j/n)*radius
            const rx=ux*c+vx*s,ry=vy*s,rz=uz*c+vz*s
            const slope=radius*(r-end)/(l*l)
            return [p[0]+rx,p[1]+ry,p[2]+rz,rx+slope*dx,ry+slope*dy,rz+slope*dz]
        }
        for(let j=0;j<n;j++) g.quad(rim(a,j,r),rim(a,j+1,r),rim(b,j+1,end),rim(b,j,end),m)
    }
    const post = (x,z,b,t,r,m,n=8,end=r) => rod([x,b,z],[x,t,z],r,m,n,end)
    // Sweep an open profile between two stations. Each station is a point
    // on the centre line with its outward normal in the horizontal plane.
    const pt = (s,r,y) => [s[0]+r*s[2],y,s[1]+r*s[3]]
    function skin(a,b,profile) {
        for (let j=1;j<profile.length;j++) {
            const p=profile[j-1], q=profile[j]
            const radial=q[1]-p[1], height=p[0]-q[0]
            const vertex=(s,u)=>[s[0]+u[0]*s[2],u[1],s[1]+u[0]*s[3],s[2]*radial,height,s[3]*radial]
            g.quad(vertex(a,p),vertex(b,p),vertex(b,q),vertex(a,q),q[2])
        }
    }
    // Four radiused corners with an opening in the aft rail for the stair.
    const corners=[]
    for (let k=0;k<4;k++) {
        const x=cx+(k===0 || k===3 ? 1.52 : -1.52), z=cz+(k<2 ? 3.6 : -3.6)
        for(let j=0;j<=7;j++){
            const a=(k+j/7)*pi/2
            corners.push([x,z,cos(a),sin(a)])
        }
    }
    const lip=[[2.34,47.29],[2.52,47.29,'walnut'],[2.57,47.32,'brass'],
        [2.57,47.39,'light'],[2.66,47.39,'ivory'],[2.72,47.47,'pearl'],
        [2.72,47.72,'white'],[2.66,terrace,'pearl'],[2.46,terrace,'ivory'],
        [2.42,terrace,'brass'],[2.34,terrace,'oak']]
    for (let i=0;i<corners.length;i++){
        const a=corners[i], b=corners[(i+1)%corners.length]
        skin(a,b,lip)
        g.tri([cx,47.29,cz],pt(b,2.34,47.29),pt(a,2.34,47.29),'teak')
        g.tri([cx,terrace,cz],pt(a,2.34,terrace),pt(b,2.34,terrace),'oak')
        if (i===7) continue
        // Follow the curved rim in short chords, leaving the stair landing open.
        const left=pt(a,2.49,terrace),right=pt(b,2.49,terrace)
        g.solid((left[0]+right[0])*.5,terrace+.545,(left[2]+right[2])*.5,
            Math.abs(left[0]-right[0])+.06,1.09,Math.abs(left[2]-right[2])+.06,10)
        const sections = i===15 || i===31 ? 6 : i===23 ? 3 : 1
        for(let j=0;j<sections;j++){
            const u=j/sections, v=(j+1)/sections
            const p=mix(pt(a,2.49,terrace),pt(b,2.49,terrace),u)
            const q=mix(pt(a,2.49,terrace),pt(b,2.49,terrace),v)
            const A=[p[0],p[2],a[2],a[3]], B=[q[0],q[2],b[2],b[3]]
            // A low tinted kick panel leaves the view through the rails open.
            skin(A,B,[[0,47.82],[0,48.09,'glass'],[0,48.12,'chrome']])
            skin(A,B,[[0,48.48],[0,48.505,'chrome']])
            skin(A,B,[[.032,48.82],[.032,48.89,'chrome'],[-.032,48.89,'chrome'],[-.032,48.82,'steel']])
            if (i%2===0 || sections>1) post(p[0],p[2],terrace,48.87,.032,'chrome',5)
            if (i===6) post(q[0],q[2],terrace,48.87,.032,'chrome',5)
            if (sections>1 || i%2===1) {
                const light=mix(pt(a,2.15,47.27),pt(b,2.15,47.27),(u+v)/2)
                g.quad([light[0]-.063,47.282,light[2]-.063],[light[0]+.063,47.282,light[2]-.063],
                    [light[0]+.063,47.282,light[2]+.063],[light[0]-.063,47.282,light[2]+.063],'light')
            }
        }
    }
    g.solid(cx,47.545,cz,8.48,.51,7.2)
    for(const sign of [-1,1]) for(let i=0;i<5;i++){
        const d=(i+.5)*.544
        g.solid(cx,47.545,cz+sign*(3.6+d),3.04+2*Math.sqrt(2.72*2.72-d*d),.51,.544)
    }
    // Fluted teak structural fins frame the front and rear of the bar.
    for(const sign of [-1,1]){
        const z=cz+sign*4.69
        for(let j=0;j<7;j++) g.box(-19.04+.195*j,45.645,z,.112,3.29,.245,j%2?'teak':'walnut',.32)
        g.solid(-18.455,45.645,z,1.3,3.29,.26)
        for(const y of [44.09,47.18]) g.box(-18.455,y,z,1.37,.16,.3,'brass')
        for (const x of [-19.72,-13.27]){
            const zz=cz+sign*3.34
            post(x,zz,floor,47.29,.118,'white',10)
            post(x,zz,44.01,44.23,.154,'chrome')
            post(x,zz,47.02,47.29,.121,'brass',8,.22)
            g.solid(x,45.645,zz,.24,3.29,.24)
        }
    }
    // Wide teak stair, flush with the terrace at its high end.
    const edge=cz+6.32, count=20, rise=(terrace-floor)/count, run=.37
    for(let i=0;i<count;i++){
        const y=terrace-i*rise, z=edge+(i+.5)*run
        g.box(cx,y-rise/2-.034,z,2.96,rise-.068,run,'pearl')
        g.box(cx,y-.034,z+.006,3,.068,run+.012,'teak')
        g.quad([cx-1.39,y-.079,z+.186],[cx+1.39,y-.079,z+.186],
            [cx+1.39,y-.111,z+.186],[cx-1.39,y-.111,z+.186],'light')
        g.solid(cx,(y+floor)/2,z,2.98,y-floor,run)
    }
    for(const s of [-1,1]){
        const x=cx+s*1.49, z0=edge, z1=edge+run*count
        const side=(offset,y,z)=>[x+s*offset,y,z]
        for(const h of [.03,.56,1.025]) rod(side(0,terrace+h,z0),side(0,floor+h,z1),h>1?.05:.027,h>1?'chrome':'steel',6)
        for(let i=0;i<=count;i+=4){
            post(x,z0+run*i,Math.max(floor,terrace-i*rise-.06),terrace-i*rise+1.03,.039,'chrome',6)
            if(i<count) {
                const h=terrace-floor-i*rise+.93
                g.solid(x,floor+h*.5,z0+run*(i+2),.123,h,4*run)
            }
        }
        for (const offset of [-.075,.075]) {
            g.tri(side(offset,terrace-.1,z0),side(offset,floor,z1),side(offset,floor,z0),'ivory')
        }
        g.quad(side(-.075,terrace-.1,z0),side(.075,terrace-.1,z0),side(.075,floor,z1),side(-.075,floor,z1),'white')
    }
    // Close the high end beneath the first tread.
    g.box(cx,45.805,edge+.042,2.97,3.61,.084,'walnut')
    for(let i=-6;i<=6;i++){
        const x=cx+i*.219
        g.quad([x-.078,44,edge-.005],[x+.078,44,edge-.005],[x+.078,47.61,edge-.005],[x-.078,47.61,edge-.005],'teak')
    }
    // Both ends of the curved counter leave a walkable service aisle.
    const counter=[], half=2.35
    for(let j=0;j<=10;j++){
        const a=pi/2*(j/10-1)
        counter.push([cx,cz-half,cos(a),sin(a)])
    }
    for(let j=1;j<15;j++) counter.push([cx,cz-half+2*half*j/15,1,0])
    for(let j=0;j<=10;j++){
        const a=pi/2*j/10
        counter.push([cx,cz+half,cos(a),sin(a)])
    }
    const tile=['#0c768d:9','#11869a:9','#117da1:9','#159aa6:9','#117886:9','#10889e:9']
    for(let i=1;i<counter.length;i++){
        const a=counter[i-1], b=counter[i]
        skin(a,b,[[1.38,44],[1.38,45.07,'walnut'],[1.26,45.07,'brass'],[1.26,45.15,'ivory'],
            [2.4,45.15,'#f5eee0:8'],[2.44,45.11,'pearl'],[2.44,45.035,'white'],[2.41,45.005,'brass'],
            [2.15,45.005,'walnut'],[2.15,44.95,'light'],[2.12,44.95,'brass'],
            [2.12,44.175,'#12767f:9'],[2.12,44.13,'brass'],[2.03,44.13,'navy'],[2.03,44,'navy']])
        // Glazed zellige catches the light on the tiny irregularities of each face.
        for(let col=0;col<3;col++){
            const u=(col+.037)/3,v=(col+.962)/3
            for(let row=0;row<5;row++){
                const y=44.18+row*.154, top=y+.146
                const seed=13*i+col*41+row*89, r=2.125+.002*cos(seed)
                const corner=(a0,t0)=>mix(pt(a,r,t0),pt(b,r+.003*sin(seed),t0),a0)
                g.quad(corner(u,y),corner(v,y),corner(v,top),corner(u,top),tile[Math.floor(3+2.97*sin(seed*3.927))])
            }
        }
        skin(a,b,[[2.29,44.245],[2.31,44.272,'brass'],[2.29,44.3,'gold'],[2.27,44.27,'brass']])
        if(i%5===0) rod(pt(a,2.1,44.27),pt(a,2.3,44.27),.025,'brass',5)
        if(i<=10 || i>25){
            const c=mix(pt(a,1.84,44.575),pt(b,1.84,44.575),.5)
            g.solid(c[0],c[1],c[2],.82* Math.abs(a[2])+.31,1.15,.82*Math.abs(a[3])+.31)
        }
    }
    g.solid(cx+1.84,44.575,cz,1.12,1.15,2*half)
    for(const a of [counter[0],counter[counter.length-1]]){
        g.quad(pt(a,1.38,44),pt(a,2.12,44),pt(a,2.12,45.005),pt(a,1.38,45.005),'teal')
        g.quad(pt(a,1.26,45.005),pt(a,2.44,45.005),pt(a,2.44,45.15),pt(a,1.26,45.15),'ivory')
    }
    // Bentwood stools with a curved upholstered shell and splayed legs.
    function stool(x,z,a){
        const at=(u,h,v)=>[x+u*cos(a)-v*sin(a),floor+h,z+u*sin(a)+v*cos(a)]
        for(const side of [-1,1]) {
            for (const end of [-1,1]) {
                rod(at(.215*end,.003,.215*side),at(.162*end,.735,.162*side),.021,'oak',5,.031)
                rod(at(.215*end,0,.215*side),at(.211*end,.057,.211*side),.024,'brass',4,.023)
            }
            rod(at(-.198,.254,.198*side),at(.198,.254,.198*side),.016,'brass',4)
        }
        g.tube([x,44.69,z],[x,44.8,z],.273,'fabric',14,.29)
        post(x,z,44.688,44.713,.279,'brass',12,.282)
        rod(at(-.207,.245,-.194),at(-.207,.245,.194),.02,'brass',5)
        for(let j=0;j<12;j++){
            const shell=(i)=>[x,z,cos(a+(i-6)*.222),sin(a+(i-6)*.222)]
            skin(shell(j),shell(j+1),[[.277,44.723],[.329,45.041,'fabric'],[.325,45.057,'brass'],[.305,45.077,'ivory'],[.271,45.069,'ivory'],[.253,44.79,'fabric']])
        }
        g.solid(x,44.4,z,.52,.8,.52)
    }
    for(let j=-2;j<=2;j++) stool(cx+2.85,cz+j*1.025,0)
    for(const s of [-1,1]) for(const a of [.34,.87,1.4]) stool(cx+2.85*cos(a),cz+s*(half+2.85*sin(a)),s*a)
    // Bottle display and softly lit niches behind the counter.
    g.box(-18.22,45.645,cz,.2,3.29,5.83,'walnut')
    g.box(-17.875,44.472,cz,.53,.944,5.74,'teak')
    g.solid(-17.955,45.645,cz,.81,3.29,5.83)
    for(let k=0;k<4;k++){
        const z=cz+(k-1.5)*1.41
        g.box(-18.1,45.97,z,.055,1.99,1.35,'#b5541c')
        for(let b=0;b<3;b++){
            const y=45.04+b*.598
            // Slatted amber mirror and two warm reveals behind the glassware.
            // The rear faces sit inside the wall, so one sheet per inset suffices.
            function reveal(x,h,offset,w,span,mat){
                const l=z+offset-w*.5,r=z+offset+w*.5
                g.quad([x,y+h,l],[x,y+h,r],[x,y+h+span,r],[x,y+h+span,l],mat)
            }
            reveal(-18.033,0,0,1.29,.448,'#8b3610:9')
            for(const side of [-1,1]) reveal(-18.005,.008,side*.625,.028,.442,'#ffa742:5')
            reveal(-17.998,.008,0,1.29,.085,'#ffaf4f:5')
            reveal(-17.997,.093,0,1.29,.027,'#d85b12:5')
        }
        g.box(-17.575,44.47,z,.06,.78,1.33,'darkglass')
        g.box(-17.52,44.72,z,.055,.057,1.08,'chrome')
    }
    for(let i=-2;i<=2;i++) g.box(-17.87,46.09,cz+1.41*i,.56,2.38,.073,'walnut')
    const colors=['#073d37:9','#bc490b:9','#4a8da0:9','#87350d:9','#245128:9','#5d1720:9','#db831d:9']
    function bottle(x,y,z,i,rear=false){
        const h=rear?.39+.016*(i%6):.304+(i*31%9)*.018
        const r=rear?.055+.004*(i%4):.062+(i%3)*.009, col=colors[i%colors.length]
        const shoulder=rear?.49+.05*(i%4):.57
        const ring=(j,rad,dy)=>[x+cos(j*pi/3)*rad,y+dy*h,z+sin(j*pi/3)*rad,cos(j*pi/3),0,sin(j*pi/3)]
        for(let j=0;j<6;j++) {
            // Square-cut shoulders, a slender foil neck and front label.
            for (const band of [[0,r,shoulder,r,col],[shoulder,r,.74,r*.41,col],[.74,r*.41,1,r*.41,i%3?'gold':'leather']]) {
                const [p,m,q,n,c]=band
                g.quad(ring(j,m,p),ring(j+1,m,p),ring(j+1,n,q),ring(j,n,q),c)
            }
        }
        // Close the foil necks so the bottles also read from the stair.
        const top=j=>ring(j,r*.41,1).slice(0,3), foil=i%3?'gold':'leather'
        g.quad(top(0),top(5),top(4),top(3),foil)
        g.quad(top(3),top(2),top(1),top(0),foil)
        if(rear)return
        g.quad(ring(-1,r*1.04,.19),ring(0,r*1.04,.19),ring(0,r*1.04,.49),ring(-1,r*1.04,.49),i%4?'#ffe2ad:0':'#152340:0')
        g.quad(ring(0,r*1.04,.19),ring(1,r*1.04,.19),ring(1,r*1.04,.49),ring(0,r*1.04,.49),i%4?'#ffe2ad:0':'#152340:0')
    }
    for(let k=0;k<4;k++) {
        const y=44.98+.598*k
        g.box(-17.815,y,cz,.665,.08,5.83,'walnut')
        g.box(-17.47,y,cz,.034,.041,5.83,'brass')
        if(k>0) g.box(-17.795,y-.064,cz,.045,.048,5.53,'light')
        if(k<3) for(let i=0;i<4;i++) for(let j=0;j<3;j++){
            bottle(-17.71+.045*((j+k)%2),y+.04,cz+(i-1.5)*1.41+(j-1)*.327,7*k+11*i+j)
            // A few taller reserves sit half a pitch behind the labelled row.
            if(j===(i+2*k)%3){
                const offset=(i+k)%2?.168:-.168
                bottle(-17.898,y+.04,cz+(i-1.5)*1.41+offset,13*i+17*k+5,true)
            }
        }
    }
    // Brushed brass drink taps and three highballs on the marble top.
    const tapX=cx+1.57
    // The outlet projects over the service side of the drained tray.
    const trayX=tapX-.058
    g.box(trayX,45.156,cz,.338,.012,.801,'brass')
    g.box(trayX,45.164,cz,.308,.006,.77,'#301d15:12')
    for(let j=-11;j<=11;j++){
        const z=cz+.032*j
        g.quad([trayX-.143,45.169,z-.006],[trayX+.143,45.169,z-.006],[trayX+.143,45.169,z+.006],[trayX-.143,45.169,z+.006],'chrome')
    }
    post(tapX,cz,45.15,45.196,.102,'gold',12,.083)
    post(tapX,cz,45.196,45.55,.065,'brass',12)
    g.tube([tapX,45.55,cz-.34],[tapX,45.55,cz+.34],.059,'brass',8)
    for(let j=-1;j<=1;j++) {
        const z=cz+j*.245
        rod([tapX,45.56,z],[tapX-.021,45.659,z],.022,'brass',7,.031)
        rod([tapX-.021,45.659,z],[tapX-.044,45.751,z],.039,j?'#112738:9':'#f0d4a1:9',8,.043)
        g.tube([tapX-.044,45.751,z],[tapX-.046,45.763,z],.044,'gold',8,.039)
        g.tube([tapX+.043,45.558,z],[tapX+.076,45.558,z],.058,'brass',10,.061)
        g.tube([tapX+.076,45.558,z],[tapX+.079,45.558,z],.047,j===1?'#8a330e:9':j?'#0b4438:9':'ivory',10)
        g.tube([tapX+.079,45.558,z],[tapX+.082,45.558,z],.018,'gold',7)
        rod([tapX,45.53,z],[tapX-.177,45.45,z],.027,'chrome',5)
        rod([tapX-.177,45.46,z],[tapX-.177,45.423,z],.024,'chrome',6,.019)
        const x=cx+2.06, zz=cz+(j===1?-2.04:1.81+j*.282)
        post(x,zz,45.15,45.177,.064,'glass',8,.061)
        g.tube([x,45.177,zz],[x,45.371,zz],.061,j===0?'#fa5446:9':'#ff9b1c:9',8,.076)
        post(x,zz,45.368,45.389,.078,'glass',8)
        rod([x,45.34,zz],[x+.06,45.545,zz-.071],.006,'ivory',4)
        // Fresh citrus wheels, with a narrow band of rind and a pale pith.
        const a=[x+.031,45.398,zz+.054],b=[x+.05,45.398,zz+.054]
        g.tube(a,b,.053,j===1?'#78ab17':'#ff8b00',10)
        g.tube([a[0]-.002,a[1],a[2]],[b[0]+.002,b[1],b[2]],.043,j===1?'#e5ef94:9':'#ffe7a3:9',10)
        for(const sign of [-1,1]){
            const face=sign>0?b[0]+.003:a[0]-.003
            const pulp=(t,r)=>[face,a[1]+r*cos(t),a[2]+r*sin(t)]
            for(let k=0;k<8;k++){
                const t=pi*k/4+.21*j
                g.tri(pulp(t,.006),pulp(t-.335,.039),pulp(t+.335,.039),j===1?'#accd40:9':'#ffa322:9')
            }
            // Folded mint leaves and the corners of ice above the drink.
            const start=[x,45.368,zz],mid=[x-.032,45.434,zz+.041*sign]
            const tip=[x-.026,45.496+.015*sign,zz+.065*sign]
            for(const side of [-1,1]){
                const edge=[mid[0]+side*.024,mid[1]-.006,mid[2]+.009*sign]
                g.tri(start,mid,edge,side>0?'leaf2':'leaf')
                g.tri(edge,mid,tip,side>0?'leaf2':'leaf')
            }
            g.box(x+.018*sign,45.372,zz-.022*sign,.046,.036,.041,'glass',.66*sign+.35*j,.18,.22*sign)
        }
    }
    // A rolled silver cooler with a spun foot and two brass lifting bails.
    const bx=-14.69,bz=18.135
    const bucket=[[.126,45.15],[.149,45.167,'brass'],[.153,45.192,'steel'],
        [.209,45.429,'chrome'],[.218,45.44,'brass'],[.213,45.454,'gold'],[.195,45.454,'chrome']]
    for(let i=0;i<12;i++){
        const rim=j=>[bx,bz,cos(pi*j/6),sin(pi*j/6)]
        skin(rim(i),rim(i+1),bucket)
        g.tri([bx,45.423,bz],pt(rim(i),.195,45.454),pt(rim(i+1),.195,45.454),'#7297a2:2')
    }
    for(const s of [-1,1]){
        const grip=(u,v,h)=>[bx+u,h,bz+v*s]
        rod(grip(-.065,.175,45.402),grip(-.059,.255,45.367),.012,'brass',4)
        rod(grip(.065,.175,45.402),grip(.059,.255,45.367),.012,'brass',4)
        rod(grip(-.066,.255,45.367),grip(.066,.255,45.367),.015,'gold',5)
    }
    for(let j=0;j<6;j++){
        const a=j*pi/3+.24
        g.box(bx+.131*cos(a),45.449+.009*sin(2*a),bz+.131*sin(a),.073,.059,.069,
            j%2?'glass':'#c2e0e5:9',a,.26*cos(a),.38*sin(a))
    }
    // A chilled bottle leans into the ice. The dark green shoulder runs
    // into a long pale foil capsule with a contrasting neck seal.
    const axis=t=>[bx-.024-.18*t,45.397+.91*t,bz+.035+.374*t]
    rod(axis(0),axis(.171),.077,'#04342d:9',9)
    rod(axis(.171),axis(.237),.077,'#0b503b:9',9,.035)
    rod(axis(.237),axis(.318),.035,'gold',9,.024)
    rod(axis(.318),axis(.341),.024,'#601b23:9',9,.027)
    g.tube(axis(.341),axis(.383),.027,'brass',9,.032)
    // The linen crosses the lip, folds under the rim and hangs free.
    const cloth=[[.118,45.484],[.184,45.496],[.223,45.471],[.239,45.308],
        [.24,45.294],[.24,45.283],[.241,45.276],[.242,45.25]]
    const towel=(i,j)=>{
        const t=j/3-.5, pleat=j===1?.019:j===2?-.005:0
        return [bx+cloth[i][0]+(i>1?pleat:0),cloth[i][1]-.032*t+(i<3?pleat:0),bz-.043+.164*t]
    }
    for(let j=0;j<3;j++)for(let i=1;i<cloth.length;i++){
        g.quad(towel(i-1,j),towel(i-1,j+1),towel(i,j+1),towel(i,j),i===4||i===6?'navy':'fabric')
    }
    // Hammered ice bowl with fresh citrus and a low hand-thrown porcelain
    // vase. The long sprays curve away from the sight line to the shelf.
    const vaseX=-14.9,vaseZ=14.52
    const vessel=[[.076,45.15],[.109,45.16,'brass'],[.143,45.265,'#012a30:9'],
        [.131,45.317,'#046a6c:9'],[.067,45.38,'#078f8b:9'],[.064,45.415,'brass'],[.049,45.416,'gold']]
    for(let i=0;i<16;i++){
        const a=pi*i/8,b=a+pi/8
        skin([vaseX,vaseZ,cos(a),sin(a)],[vaseX,vaseZ,cos(b),sin(b)],vessel)
    }
    for(let j=0;j<9;j++){
        const a=2.39996*j, span=.17+.083*cos(4.56*j)
        const h=45.52+.11*sin(5.14*j)
        const at=(u,v,w)=>[vaseX+u*cos(a)-v*sin(a),w,vaseZ+u*sin(a)+v*cos(a)]
        for(const sign of [-1,1]){
            const v=.063*sign
            const leaf=j%3===1?'#23552e:6':sign===1?'#4d8b30:6':'#1b5228:6'
            g.tri(at(.01,0,45.404),at(span*.49,0,h),at(span*.51,v,h-.032),leaf)
            g.tri(at(span*.49,0,h),at(span*.51,v,h-.032),at(span,0,h-.12),leaf)
        }
    }
    for(let i=0;i<3;i++){
        const z0=vaseZ+(i-1)*.132,x0=vaseX+(i===1?.039:-.044),top=45.85-.071*(i%2)
        const stem=t=>[vaseX+(x0-vaseX)*t,45.391+(top-45.391)*t,z0+(t*t*1.41-1.)*(z0-vaseZ)]
        for(let j=0;j<4;j++)rod(stem(j/4),stem((j+1)/4),.005,'#4b6d19:6',4)
        for(let k=0;k<=2;k++){
            const [x,y,z]=stem(1.-.157*k)
            const at=(u,v,h)=>[x+u,y+h,z+v+.053*(k%2?1:-1)]
            for(let j=0;j<5;j++){
                const a=pi*.4*j+.41*k+.14*i
                const petal=(r,b,off)=>at(off,r*cos(a)-b*sin(a),r*sin(a)+b*cos(a))
                const ink=j%2?'#fff4de:9':'#fbd9c3:9'
                g.quad(petal(0,0,0),petal(.036,.028,.024),petal(.068,.011,.018),petal(.061,-.025,.019),ink)
                g.tri(petal(0,0,0),petal(.061,-.025,.019),petal(.029,-.03,.023),'#e48292:9')
            }
            g.ell(x+.022,y,z+.053*(k%2?1:-1),.015,.019,.017,'#b82252:9',6,3)
        }
    }
    const bowlX=-14.51,bowlZ=16.2
    post(bowlX,bowlZ,45.15,45.18,.124,'brass',12)
    post(bowlX,bowlZ,45.18,45.274,.11,'chrome',16,.229)
    post(bowlX,bowlZ,45.268,45.277,.231,'gold',16)
    for(let i=0;i<6;i++){
        const a=i*pi*.4, r=i===5?0:.124
        const x=bowlX+r*cos(a),z=bowlZ+r*sin(a)
        const y=i===5?45.365:45.281+.01*sin(3.23*i)
        g.ell(x,y,z,.077,.076,.071,['#d99700:9','#85aa0e:9','#f66f15:9'][i%3],8,5)
        g.tri([x,y+.062,z],[x+.07,y+.094,z-.03],[x+.09,y+.082,z+.027],'leaf')
    }
    // Stemware hangs over each end of the counter, clear of the taps.
    for (const s of [-1,1]){
        const x=-16.41, z=cz+s*2.55
        g.box(x,46.905,z,.207,.056,1.1,'brass')
        for(const e of [-1,1])post(x,z+.49*e,46.922,47.29,.014,'brass',5)
        for(let j=-2;j<=2;j++){
            const zz=z+.205*j
            post(x,zz,46.746,46.855,.012,'chrome',4)
            post(x,zz,46.855,46.878,.012,'glass',5,.055)
            post(x,zz,46.674,46.746,.074,'glass',7,.018)
            post(x,zz,46.57,46.674,.056,'glass',7,.074)
            post(x,zz,46.566,46.579,.058,'chrome',7)
        }
    }
    // A recessed brass track sweeps the same arc as the pendant drops.
    const track=[0,2,4,6,8,10,25,27,29,31,33,35]
    for(let j=1;j<track.length;j++)skin(counter[track[j-1]],counter[track[j]],
        [[1.767,47.29],[1.78,47.248,'brass'],[1.94,47.248,'walnut'],[1.953,47.29,'brass']])
    // Suspended warm glass globes with spun brass caps.
    for(let j=0;j<5;j++){
        const a=counter[4+j*7], p=pt(a,1.86,46.46-.105*(j%2))
        const [x,y,z]=p
        post(x,z,47.196,47.26,.041,'brass',6,.099)
        post(x,z,y+.196,47.29,.015,'brass',5)
        post(x,z,y+.174,y+.25,.108,'brass',7,.051)
        g.ell(x,y,z,.269,.25,.269,'#f2933c:0',17,10)
        // Brass meridians trace the blown glass without obscuring its glow.
        for(let k=0;k<10;k++) {
            const a=k*pi/5
            function globe(t,delta) {
                return [x+.276*sin(t)*cos(a+delta),y+.26*cos(t),z+.276*sin(t)*sin(a+delta)]
            }
            for(let h=0;h<6;h++){
                const u=.22+h*.45,v=u+.45
                g.quad(globe(u,0),globe(v,0),globe(v,.042),globe(u,.042),'brass')
            }
        }
        post(x,z,y-.017,y+.009,.28,'gold',13)
        post(x,z,y-.271,y-.223,.073,'brass',7,.101)
    }
    // The canopy is cut as five separate tensioned canvas triangles. Each
    // edge bows in under load, leaving a strip of sky along the ridge.
    const anchors=[
        [-18.64,52.46,10.92],[-13.95,60.11,7.12],[-12.06,52.55,20.74],
        [-21.01,54.57,18.28],[-21.06,51.73,31.52],[-12.11,56.87,31.45],
        [-17.71,51.52,1.7]
    ]
    for (const [x,y,z] of anchors) {
        const r=y>54?.152:.112
        const foot=z<7.34?floor-lift:floor
        post(x,z,foot,y+.25,r,'white',12,r*.64)
        post(x,z,foot,foot+.31,.187,'pearl',10,r+.022)
        post(x,z,foot+.27,foot+.36,r+.035,'brass',10)
        post(x,z,y-.057,y+.055,r*.84,'chrome',9)
        g.tube([x,y+.22,z],[x,y+.3,z],r*.7,'brass',8,r*.45)
        g.solid(x,(foot+y)/2,z,2*r,y-foot,2*r)
    }
    function sail(ia,ib,ic,shade) {
        const mount=[anchors[ia],anchors[ib],anchors[ic]]
        const middle=mix(mix(mount[0],mount[1],.5),mount[2],1/3)
        const tips=mount.map(p=>mix(p,middle,.042))
        const steps=12
        function fabric(a,b,c) {
            const w=[a+.24*b*c,b+.24*c*a,c+.24*a*b]
            const p=[0,0,0], sum=w[0]+w[1]+w[2]
            for(let i=0;i<3;i++) for(let j=0;j<3;j++) p[j]+=tips[i][j]*w[i]/sum
            p[1]-=2.94*(a*b+b*c+c*a)+3.6*a*b*c
            return p
        }
        // Derive a smooth tangent plane in the sail's barycentric coordinates.
        const panels=[]
        function panel(i,j) {
            const key=i*(steps+1)+j
            if(panels[key])return panels[key]
            const u=i/steps,v=j/steps,w=1-u-v,e=.001
            const a=fabric(u,v,w),b=fabric(u+e,v,w-e),c=fabric(u,v+e,w-e)
            const bx=b[0]-a[0],by=b[1]-a[1],bz=b[2]-a[2]
            const dx=c[0]-a[0],dy=c[1]-a[1],dz=c[2]-a[2]
            return panels[key]=[a[0],a[1],a[2],by*dz-bz*dy,bz*dx-bx*dz,bx*dy-by*dx]
        }
        for(let i=0;i<steps;i++) for(let j=0;j<steps-i;j++){
            const a=panel(i,j), b=panel(i+1,j), c=panel(i,j+1)
            g.tri(a,b,c,shade)
            if(i+j<steps-1) g.tri(c,b,panel(i+1,j+1),shade)
        }
        for(let k=0;k<3;k++){
            rod(mount[k],tips[k],.026,'chrome',5)
            const hem=(t,w)=>{
                const f=[0,0,0]
                f[k]=(1-t)*(1-w)
                f[(k+1)%3]=t*(1-w)
                f[(k+2)%3]=w
                const p=fabric(f[0],f[1],f[2])
                p[1]-=.017
                return p
            }
            for(let j=0;j<steps;j++) {
                const a=j/steps,b=(j+1)/steps
                g.quad(hem(a,0),hem(b,0),hem(b,.012),hem(a,.012),'#d9b789')
            }
        }
    }
    sail(0,1,2,'#fff4dc:10')
    sail(0,2,3,'#ffdeb2:10')
    sail(3,2,4,'#ffefd1:10')
    sail(4,2,5,'#fff3da:10')
    sail(0,6,1,'#ffe6c4:10')

    // Eight-point brass and maple compass inlaid into the upper deck.
    for(let j=0;j<8;j++){
        const a=j*pi/4, r=j%2?.49:.86, center=[cx+.55,terrace+.006,cz]
        const tip=[center[0]+r*cos(a),center[1],center[2]+r*sin(a)]
        for(const s of [-1,1]) {
            const p=[center[0]+.245*cos(a+s*pi/8),center[1],center[2]+.245*sin(a+s*pi/8)]
            g.tri(center,p,tip,s===1?'brass':'ivory')
        }
    }
    // Cushioned settees, low pedestal tables and shaded pool-facing seats.
    for(const s of [-1,1]){
        const z=cz+1.87*s
        g.box(-19.49,47.983,z,1.03,.32,3.03,'walnut')
        g.box(-19.99,48.35,z,.194,.87,3.11,'ivory',0,0,.11)
        g.solid(-19.51,48.225,z,1.13,.85,3.09)
        for(const e of [-1,1]) g.box(-19.48,48.2,z+e*1.54,1.08,.633,.175,'pearl')
        for(let j=-1;j<=1;j++){
            g.box(-19.405,48.211,z+.96*j,.943,.187,.93,'fabric')
            g.box(-19.79,48.53,z+.96*j,.223,.565,.942,'fabric',0,0,.17)
            if(j) g.box(-19.54,48.543,z+j*1.086,.243,.507,.55,j===s?'#f27250:10':'#20b3c8:10',.15*j,.16*j,.28)
        }
        g.tube([-17.65,47.807,z],[-17.65,47.858,z],.296,'chrome',10,.207)
        post(-17.65,z,47.855,48.272,.074,'brass')
        g.tube([-17.65,48.25,z],[-17.65,48.33,z],.51,'ivory',16,.546)
        g.solid(-17.65,48.068,z,.89,.536,.89)
        for(const j of [-1,1]){
            const x=-17.65+.16*j
            g.tube([x,48.33,z],[x,48.535,z],.052,j===s?'coral':'orange',7,.073)
            rod([x,48.49,z],[x+.053*j,48.647,z],.009,'white',4)
        }
        for(const j of [-1,1]){
            const zz=z+j*.67
            g.box(-13.93,47.964,zz,.86,.283,1.023,'teak')
            g.box(-13.91,48.184,zz,.947,.203,1.05,'fabric')
            g.box(-13.485,48.43,zz,.187,.741,1.06,'#11868d:10',0,0,-.162)
            for (const e of [-1,1]) g.box(-13.91,48.19,zz+.54*e,1,.391,.099,'ivory')
            g.solid(-13.91,48.129,zz,1.04,.658,1.06)
        }
    }
    // Flared ceramic planters and folded bird-of-paradise leaves.
    function planter(x,y,z) {
        post(x,z,y,y+.67,.251,'ivory',10,.401)
        post(x,z,y+.63,y+.72,.405,'pearl',10)
        for(let i=0;i<10;i++) {
            const rim=j=>[x+.402*cos(j*pi/5),y+.711,z+.402*sin(j*pi/5)]
            g.tri([x,y+.711,z],rim(i),rim(i+1),'walnut')
        }
        g.solid(x,y+.35,z,.685,.7,.685)
        for(let j=0;j<12;j++){
            const a=j*2.39996, reach=.37+.123*(j%4), h=1.31+.18*(j%3)-.16*(j%2)
            const leaf=(u,v,t)=>[x+u*cos(a)-v*sin(a),y+t,z+u*sin(a)+v*cos(a)]
            const base=leaf(.04,0,.696), mid=leaf(reach*.56,0,h), tip=leaf(reach,0,h-.07-j%4*.116)
            for(const s of [-1,1]){
                const side=leaf(reach*.49,.11*s,h-.107)
                g.tri(base,mid,side,s===1?'leaf':'leaf2')
                g.tri(side,mid,tip,j%3?'leaf2':'leaf')
            }
            if(j%3===0){
                const p=leaf(.36,0,h+.17)
                g.tri(base,leaf(.38,0,h+.15),p,'leaf')
                g.tri(p,leaf(.56,.073,h+.31),leaf(.57,-.043,h+.19),'orange')
                g.tri(p,leaf(.42,-.043,h+.39),leaf(.47,.04,h+.27),'coral')
            }
        }
    }
    for(const x of [-18.86,-14.14]){
        planter(x,floor,31.24)
        planter(x,floor,10.27)
        planter(x,terrace,13.04)
        planter(x,terrace,21.46)
    }
}
