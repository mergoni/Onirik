// Chamfered capsule built from tapered octagonal sections.
function shell(f,coat){
 let prev
 for(let [z,w,d,y,b] of [[40,22,24,0,5],[47,26,31,0,6],[78,26,30,-2,7],[94,24,26,-6,7],[101,19,21,-7,6],[103,15,17,-7,5]]){
 let ring=[[-w+b,-d],[w-b,-d],[w,-d+b],[w,d-b],[w-b,d],[-w+b,d],[-w,d-b],[-w,-d+b]].map(([x,t])=>f(x,t+y,z))
 if(prev)for(let i=0;i<8;i++){
 let j=(i+1)%8
 quad(prev[i],prev[j],ring[j],ring[i],coat)
 }
 prev=ring
 }
 for(let i=1;i<7;i++)triangle(prev[0],prev[i],prev[i+1],coat)
}

const rigs=[{},{}],legUnit=.00089/WORLD
const magnitude=a=>Math.hypot(...a)
function facing(p,bad){
 return bad?enemyAxis:add(scale(down,cos(heading)),right,sin(heading))
}
// Feet are stored in world space. Only the swinging pair changes its anchors.
// Drive all four ankle targets together during push-off, flight and touchdown.
function jumpPose(rig,base,elapsed){
 const load=clamp(elapsed/jumpPrep,0,1)
 const phase=clamp((elapsed-jumpPrep)/jumpFlight,0,1)
 const fold=smooth(.06,.46,phase)*(1-smooth(.52,.91,phase))
 const push=smooth(.61,1,load)
 if(!rig.jumping){
  rig.jumping=true
  rig.initialBounce=rig.bounce
  rig.progress=1;rig.springSpeed=rig.compression=0
  for(const l of rig.legs){l.launch=l.point;l.initialLift=l.lift}
 }
 const crouch=rig.initialBounce*(1-load)-7*smooth(0,.61,load)*(1-push)
 rig.bounce=crouch+3*push*(1-smooth(0,.27,phase))
 for(const l of rig.legs){
  if(elapsed<jumpPrep){
   l.point=l.launch
   l.lift=l.initialLift*(1-smooth(0,.48,load))
   continue
  }
  const tucked=base(l.k*(56-10*fold),l.j*(50-8*fold),0)
  const blend=smooth(0,.34,phase)
  const support=foothold(rig.center,add(l.launch,add(tucked,l.launch,-1),blend))
  // Fade from ground-relative to chassis-relative feet in the air.
  const plane=rig.center[2]+rig.gx*(support[0]-rig.center[0])+rig.gy*(support[1]-rig.center[1])
  const slopeOffset=(plane-support[2])/legUnit
  l.point=support
  l.lift=max(0,height/legUnit+fold*(7+clamp(slopeOffset,-12,12))-4*smooth(.58,.86,phase))
 }
}
function advanceRig(p,bad,dt,elapsed=jumpTime){
 const rig=rigs[+bad],axis=facing(p,bad),base=frameAt(p,axis,.00089)
 if(!rig.center||dist(rig.center,p)>.35){
  rig.center=p;rig.group=1;rig.progress=1;rig.bounce=0;rig.compression=0;rig.springSpeed=0;rig.planted=0
  rig.legs=[-1,1].flatMap(k=>[-1,1].map(j=>{
   const home=foothold(p,base(56*k,50*j,0))
   return {k,j,home,rest:base(56*k,50*j,0),point:home,lift:0}
  }))
 }
 balance(rig,p,dt)
 const legs=rig.legs
 let speed=0
 for(const leg of legs){
  const rest=base(56*leg.k,50*leg.j,0)
  const home=foothold(p,rest)
  // Predict travel from the chassis, excluding shifts caused by obstacle edges.
  leg.delta=add(rest,leg.rest||rest,-1)
  leg.rest=rest
  speed=max(speed,magnitude(leg.delta)/legUnit/dt)
  leg.home=home
 }
 rig.center=p
 if(!bad&&elapsed>=0){jumpPose(rig,base,elapsed);return}
 if(rig.jumping){
  rig.jumping=false;rig.progress=1;rig.planted=.047
  rig.compression=0;rig.springSpeed=-305
  for(const l of legs){l.point=l.home;l.lift=0;l.launch=null}
 }
 if(!bad&&(depleted||rig.drop>0)){
  const previous=rig.drop||0
  if(depleted){
   rig.fallSpeed=(rig.fallSpeed||0)+760*dt
   rig.drop=min(21,previous+rig.fallSpeed*dt)
   if(previous<21&&rig.drop===21){cue('collapse');rig.compression=-2;rig.springSpeed=48}
  }else{
   rig.fallSpeed=0
   rig.drop=max(0,previous-45*dt)
  }
  rig.springSpeed+=(-520*rig.compression-34*rig.springSpeed)*dt
  rig.compression+=rig.springSpeed*dt
  rig.bounce=rig.compression-rig.drop
  rig.progress=1
  for(const leg of legs){
   leg.lift=max(0,leg.lift-100*dt)
   const spread=rig.drop*.36
   const target=foothold(p,base((56+spread)*leg.k,(50+spread)*leg.j,0))
   leg.point=foothold(p,add(leg.point,add(target,leg.point,-1),1-Math.exp(-20*dt)))
  }
  return
 }
 // Damped suspension absorbs the landing even after the player stops.
 const h=min(dt,.025)
 rig.springSpeed+=(-520*rig.compression-34*rig.springSpeed)*h
 rig.compression+=rig.springSpeed*h
 rig.bounce=rig.compression
 rig.planted=max(0,rig.planted-dt)
 if(rig.progress>=1){
  if(rig.planted>0)return
  let urgent=legs.filter(l=>l.k*l.j===rig.group).some(l=>magnitude(add(l.point,l.home,-1))>legUnit*10)
  if(!urgent&&legs.some(l=>magnitude(add(l.point,l.home,-1))>legUnit*10)){
   rig.group*=-1;urgent=true
  }
  if(!urgent)return
  // Diagonal pairs alternate with a brief four-foot support phase.
  rig.duration=clamp(28/max(1,speed),.106,.225)
  rig.progress=0
  for(const l of legs)if(l.k*l.j===rig.group)l.from=l.point
 }
 rig.progress=min(1,rig.progress+dt/rig.duration)
 const t=rig.progress,ease=t*t*(3-2*t),arc=sin(pi*t)**1.35
 for(const l of legs)if(l.k*l.j===rig.group){
  const lead=min(.57*rig.duration/dt,17*legUnit/max(1e-10,magnitude(l.delta)))
  const landing=foothold(p,add(l.rest,l.delta,lead))
  const swing=add(scale(l.from,1-ease),landing,ease)
  l.point=foothold(p,swing)
  if(l.from.material||landing.material)l.point[2]=max(l.point[2],swing[2])
  l.lift=arc*min(8,3+magnitude(add(landing,l.from,-1))/legUnit*.095)
 }
 rig.bounce+=arc*1.25
 if(t===1){
  rig.planted=rig.duration*.12
  if(bad||!height)rig.springSpeed-=clamp(55+speed*.13,58,92)
  if(!modal.open&&(bad||!height))footfall(legs,rig.group,bad)
  rig.group*=-1
 }
}
// Joint angles in the radial plane of each corner. Limits estimated from the reference.
const legSpec={upper:34,lower:39,yaw:43*pi/180,low:-50*pi/180,high:55*pi/180,
 minBend:18*pi/180,maxBend:143*pi/180,soleTilt:23*pi/180}
function solveLeg(hip,target,k,j){
 const {upper,lower,yaw,low,high,minBend,maxBend}=legSpec
 const delta=add(target,hip,-1),rest=Math.atan2(j*30,k*35)
 const desired=Math.atan2(delta[1],delta[0])-rest
 const swivel=clamp(Math.atan2(sin(desired),cos(desired)),-yaw,yaw)
 const radial=[cos(rest+swivel),sin(rest+swivel),0],hinge=cross(UP,radial)
 const horizontal=max(9,dot(delta,radial)),rise=delta[2]
 const bend=Math.acos(clamp((horizontal*horizontal+rise*rise-upper*upper-lower*lower)/(2*upper*lower),cos(maxBend),cos(minBend)))
 const pitch=clamp(Math.atan2(rise,horizontal)+Math.atan2(lower*sin(bend),upper+lower*cos(bend)),low,high)
 const link=(origin,a,len)=>add(add(origin,radial,len*cos(a)),UP,len*sin(a))
 const knee=link(hip,pitch,upper),ankle=link(knee,pitch-bend,lower)
 return {knee,ankle,radial,hinge,pitch,bend,swivel}
}
// Chamfered armor sections, each ring is [height, half width, half depth, offset].
function legArmor(f,sections,paint){
 let prev
 for(const [z,w,d,shift=0] of sections){
  const c=min(w,d)*.37
  const ring=[[-w+c,-d],[w-c,-d],[w,-d+c],[w,d-c],[w-c,d],[-w+c,d],[-w,d-c],[-w,-d+c]].map(([x,y])=>f(x,y+shift,z))
  if(prev){
   for(let i=0;i<8;i++)quad(prev[i],prev[(i+1)%8],ring[(i+1)%8],ring[i],paint)
  }else for(let i=1;i<7;i++)triangle(ring[0],ring[i+1],ring[i],paint)
  prev=ring
 }
 for(let i=1;i<7;i++)triangle(prev[0],prev[i],prev[i+1],paint)
}
function drawLeg(base,p,axis,leg,body){
 const {k,j,point,lift}=leg,u=unit(cross(axis,UP)),v=cross(UP,u)
 const offset=scale(add(add(point,UP,(lift+5)*legUnit),p,-1),1/legUnit)
 const target=[dot(offset,u),dot(offset,v),offset[2]]
 const hip=body(k*21,j*20,33)
 // Shorten the foothold on steep descents before the knee reaches full extension.
 const reach2=legSpec.upper**2+legSpec.lower**2+2*legSpec.upper*legSpec.lower*cos(legSpec.minBend)
 const delta=add(target,hip,-1)
 let contact=point
 if(dot(delta,delta)>reach2){
  let lo=0,hi=1
  for(let i=0;i<9;i++){
   const t=(lo+hi)*.5,x=hip[0]+delta[0]*t,y=hip[1]+delta[1]*t
   const q=base(x,y,0),z=(footSupport(q[0],q[1])[2]-p[2])/legUnit+lift+5
   if((x-hip[0])**2+(y-hip[1])**2+(z-hip[2])**2>reach2)hi=t
   else{lo=t;contact=q;target[0]=x;target[1]=y;target[2]=z}
  }
 }
 const {knee,ankle,hinge,radial}=solveLeg(hip,target,k,j)
 const dark=0x151921,plate=0x343943,rim=0x525a65,rubber=0x101217,red=0xb01e30
 const detailed=previewRanges!==null||dist(pos,p)<.72
 const frame=(o,x,y,z)=>(a,b,c)=>base(o[0]+x[0]*a+y[0]*b+z[0]*c,o[1]+x[1]*a+y[1]*b+z[1]*c,o[2]+x[2]*a+y[2]*b+z[2]*c)
 const arm=unit(add(knee,hip,-1)),shin=unit(add(knee,ankle,-1))
 const upper=frame(hip,hinge,cross(arm,hinge),arm)
 const lower=frame(ankle,hinge,cross(shin,hinge),shin)
 const pivot=frame(hip,radial,UP,hinge),axle=frame(knee,radial,UP,hinge)
 tube(pivot,-10,20,10,10,dark,10)
 tube(upper,3,9,11,10,plate,10)
 legArmor(upper,[[9,7,7],[14,8,8],[29,6,6]],dark)
 if(detailed){
  tube(upper,10,2,10.5,10.5,rim,10)
  block(upper,0,7,19,9,3,15,plate)
  block(upper,0,9,16,6,1.5,2,red)
 }
 // Broad, tapered shin with a recessed front plate and twin pivot covers.
 legArmor(lower,[[1,6,6],[6,8,8],[30,11.5,10],[38,11.5,10],[43,8,7]],plate)
 block(lower,0,-9,25,13,2.5,19,dark)
 block(lower,0,-8.4,12,7,2,3,red)
 tube(axle,-12,24,8,8,dark,10)
 if(detailed){
  for(const sign of [-1,1]){
   const cap=frame(knee,radial,UP,scale(hinge,sign))
   tube(cap,11.9,1.4,6.6,6.1,rim,10)
   tube(cap,13.3,1,4.6,4.6,dark,8)
   tube(cap,14.3,.6,2.1,2.1,plate,6)
   block(lower,sign*10,0,27,2,12,13,0x292d36)
   block(lower,sign*5,-10,33,2,1.5,2,rim)
  }
  block(lower,0,0,43,11,7,2,dark)
  block(lower,0,0,44.5,6,3,1.5,red)
 }
 // A small rubber pad follows the local surface within the ankle stop.
 const r=.006,x=contact[0],y=contact[1]
 const gx=(footSupport(x+r,y)[2]-footSupport(x-r,y)[2])/(2*r),gy=(footSupport(x,y+r)[2]-footSupport(x,y-r)[2])/(2*r)
 const incline=(1-smooth(2,18,lift))*min(1,Math.tan(legSpec.soleTilt)/max(.0001,Math.hypot(gx,gy)))
 const normal=unit([-(gx*u[0]+gy*u[1])*incline,-(gx*v[0]+gy*v[1])*incline,1])
 const tangent=unit(cross(normal,radial)),pad=frame(ankle,tangent,cross(normal,tangent),normal)
 tube(pad,-5,3,8,8,rubber,10)
 tube(pad,-2,4,6.5,5.5,dark,8)
}

// ORB-04: two bevelled shells, a recessed three-light face and rear battery bay.
function playerShell(f){
 const graphite=0x242831,metal=0x838996,light=0xb2b7bf,black=0x12161c,red=0xba2930
 function casing(x,y,z,w,d,h,c){
  const edge=min(w*.17,d*.17,h*.23)
  let prev
  for(const [dz,inset] of [[0,edge*.55],[edge,0],[h-edge,0],[h,edge*.55]]){
   const a=w/2-inset,b=d/2-inset,e=edge*.75
   const ring=[[-a+e,-b],[a-e,-b],[a,-b+e],[a,b-e],[a-e,b],[-a+e,b],[-a,b-e],[-a,-b+e]].map(([i,j])=>f(x+i,y+j,z+dz))
   if(prev)for(let i=0;i<8;i++)quad(prev[i],prev[(i+1)%8],ring[(i+1)%8],ring[i],c)
   prev=ring
  }
  for(let i=1;i<7;i++)triangle(prev[0],prev[i],prev[i+1],c)
 }
 casing(0,0,39,49,52,20,black)
 casing(0,0,54,54,57,45,graphite)
 casing(0,2,58,56,54,39,metal)
 casing(0,2,96,53,50,10,light)
 casing(0,30,50,43,9,41,black)
 for(const [x,z] of [[0,76],[-8,62],[8,62]]){
  const socket=(a,b,c)=>f(x+a,c,z+b)
  tube(socket,34,2,6,6,graphite,12)
  tube(socket,36,1,4.5,4.5,service||energy<=0?0x343941:headlights()?0xfff1b1:0xc39766,12)
 }
 for(const k of [-1,1]){
  casing(26*k,-2,62,9,40,27,metal)
  block(f,31*k,-9,78,2,13,6,graphite)
  block(f,19*k,32,85,3,4,3,light)
  block(f,17*k,31,95,7,3,3,red)
  block(f,16*k,-16,106,5,9,2,black)
 }
 // Exposed red handle and keyed removable pack.
 casing(0,-28,53,41,13,46,black)
 for(let k of [-1,1])block(f,18*k,-34,78,3,6,39,metal)
 if(batteryIndex>=0){
  const start=vertices.length,trim=batteryIndex?0xeaa543:red
  casing(0,-32,57,31,13,40,graphite)
  block(f,0,-39,77,25,2,27,black)
  for(let i=0;i<5;i++)block(f,0,-41,67+5*i,18,2,3,!service&&energy>20*i?0x65fbff:0x3d4248)
  for(const k of [-1,1])block(f,k*12,-27,102,6,9,13,trim)
  block(f,0,-27,109,29,9,5,trim)
  previewRanges?.push([2,start,vertices.length])
 }
 casing(0,19,105,32,11,5,red)
 for(let i=-1;i<=1;i++)block(f,10*i,22,110,5,6,2,graphite)
}
function rearPanel(f){
 if(batteryIndex<0)return
 const angle=wing*pi*.5
 const hinge=(x,y,z)=>f(x,-44-y*sin(angle)-z*cos(angle),103-y*cos(angle)+z*sin(angle))
 block(f,0,-40,103,37,10,5,0x30363c)
 block(hinge,0,13,0,38,26,3,0x828b91)
 for(let i=-1;i<=1;i++)for(let j=0;j<2;j++)block(hinge,11.8*i,7+j*12,2,10.6,10.6,1.5,batteryIndex?0x396999:0x2b4872)
}
function sideModule(f,k){
 const index=k===1?0:1,id=mounts[index]
 block(f,32*k,2,83,8,25,17,0x1f242b)
 block(f,36*k,2,83,3,16,7,0x949da2)
 if(id<0)return
 if(id===4)return miningTool(turretFrame(index))
 if(id===SHIELD)return emitter((x,y,z)=>f(44*k+x,y,83+z))
 if(id<2){
  const rail=turretFrame(index)
  block(rail,0,6,116,18,30,17,0x3e474f)
  block(rail,0,33,116,id?15:10,38,10,0x171f28)
  block(rail,0,55,116,id?18:12,6,12,id?0xffb54b:0x57faff)
  block(rail,0,1,125,12,18,2,slot===index?0xd5ed87:0x747f89)
 }else if(id===2){
  block(f,44*k,0,83,16,20,16,0x27373f)
  const dish=(x,y,z)=>f(45*k+x,y,z)
  tube(dish,91,7,7,14,0x7a8d98,12);tube(dish,98,2,12,12,0x49e6ee,12)
 }else{
  block(f,44*k,1,82,19,30,21,0xbb5738)
  block(f,44*k,1,93,5,16,2,0xf6edcb);block(f,44*k,1,93,14,5,2,0xf6edcb)
 }
}

function bot(p,bad,carried=held){
 const rig=rigs[+bad],axis=facing(p,bad),base=frameAt(p,axis,.00089)
 if(!rig.legs)advanceRig(p,bad,1/120)
 const jump=bad?0:height/.00089,bounce=rig.bounce+jump
 const body=chassis(rig,axis,bounce)
 const f=(x,y,z)=>base(...body(x,y,z))
 const dark=0x20272b,joint=0x434542,brass=0xb28b52,coat=bad?0xbb493c:0xeee2c8,signal=bad?0xffb442:0xff563f
 block(f,0,0,36,51,55,17,dark)
 if(!bad){
  playerShell(f)
  const port=(x,y,z)=>f(x,z,46+y)
  tube(port,34,4,8,7,0x192930,10)
  tube(port,38,1,5,5,energy>0?0x58dcca:0x39444a,10)
  if(carried&&!previewRanges){
   const start=port(0,0,39),delta=add(carried.p,start,-1)
   for(let i=0;i<16;i++){
    const t=(i/16-time*.7+Math.ceil(time*.7))%1
    block(frameAt(add(start,delta,t)),0,0,0,.003,.003,.003,0x77ffe3)
   }
  }
 }
 else{
 shell(f,coat)
 block(f,0,-8,103,29,31,1.4,0x958e7e)
 block(f,0,-8,104,26,28,1.6,coat)
 for(let j=0;j<4;j++)block(f,0,-17+j*3,105,16,1.3,1,dark)
 block(f,0,31,52,30,5,14,dark)
 for(let i=0;i<3;i++)block(f,0,34,48+i*4,24,2,1.5,joint)
 block(f,0,-33,75,34,4,14,dark)
 block(f,0,-35,76,22,2,3,bad?0xff5a28:0x45fcff)
 block(f,21,-20,105,6,6,12,dark)
 block(f,21,-20,126,1.4,1.4,38,dark)
 block(f,21,-20,145,2,2,3,signal)
 }
 for(let k of [-1,1]){
 if(bad)block(f,k*13,29,68,8,3,2.5,signal)
 let hub=(x,y,z)=>f(k*z,y,59+x)
 tube(hub,24,6,15,15,dark,12);tube(hub,30,3,11,11,joint,12);tube(hub,33,2,6,6,brass)
 for(const leg of rig.legs)if(leg.k===k)drawLeg(base,p,axis,leg,body)
 if(!bad){const start=vertices.length;sideModule(f,k);previewRanges?.push([k===1?0:1,start,vertices.length])}
 }
 if(!bad){const start=vertices.length;rearPanel(f);previewRanges?.push([2,start,vertices.length])}

 if(bad){
 let bar=frameAt(p,down,.001)
 block(bar,0,0,144,85,6,5,dark);block(bar,-41+life*.41,2,147,life*.82,6,4,0xff5353)
 }
}
