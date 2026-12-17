let coverUntil=0
const shots=[]
const hitRadius=heavy=>heavy?.079:.061
// Filter the support plane in world coordinates so camera yaw never tilts the chassis.
const slopeLimit=Math.tan(16*pi/180)
function balance(rig,p,dt){
 const r=.048
 const gx=(groundZ(p[0]+r,p[1])-groundZ(p[0]-r,p[1]))/(2*r)
 const gy=(groundZ(p[0],p[1]+r)-groundZ(p[0],p[1]-r))/(2*r)
 const k=min(1,slopeLimit/max(.00001,Math.hypot(gx,gy)))
 const gain=1-Math.exp(-dt*9)
 rig.gx=(rig.gx??gx*k)*(1-gain)+gx*k*gain
 rig.gy=(rig.gy??gy*k)*(1-gain)+gy*k*gain
}
function chassis(rig,axis,bounce){
 const up=unit([-(rig.gx||0),-(rig.gy||0),1])
 const side=unit(cross(axis,up)),forward=cross(up,side),flat=cross(axis,UP)
 return (x,y,z)=>{
  const d=add(add(scale(side,x),forward,y),up,z-42)
  return [dot(d,flat),dot(d,axis),42+bounce+d[2]]
 }
}
function turretFrame(index=slot){
 const axis=facing(pos,false),base=frameAt(pos,axis,.00089)
 const anchor=chassis(rigs[0],axis,(rigs[0].bounce||0)+height/.00089)(index===0?44:-44,2,83)
 const pivot=base(...anchor)
 const tracking=!depleted&&index===slot&&(precision||fire)
 const target=tracking?aim().target:add(pivot,axis,1)
 const delta=add(target,pivot,-1)

 const forward=magnitude(delta)>.001?unit(delta):axis
 const side=unit(cross(Math.abs(forward[2])>.9999?axis:forward,UP)),vertical=cross(side,forward)
 const frame=(x,y,z)=>add(add(add(pivot,side,x*legUnit),forward,y*legUnit),vertical,(z-116)*legUnit)
 frame.target=target
 return frame
}
function damage(power){
 if(coop&&!hostMode){queueAction("hit",power);return}
 if(!life)return
 life=max(0,life-power)
 cue(life?'impact':'down',enemy)
 if(!life){level++;net.generation++;respawnDelay=8;notice('Rival desactivado')}
}
function attack(close){
 if(depleted||energy<=0||cool>0||(!close&&reload))return
 const a=gun()
 if(close){
  ioAlarm=.6;cue('melee');cool=.48
  if(dist(pos,enemy)<=.185)damage(35)
  return
 }
 if(!a){if(mounts[slot]>=2)useTool(mounts[slot]);else notice('Sin módulo · Tab');return}
 if(!a.ammo){if(!a.reserve){cue('switch');cool=.38}refill();return}
 const cost=mounts[slot]===1?.7:.4
 if(energy<cost)return

 const mount=turretFrame(),origin=mount(0,58,116)
 const target=mount.target
 kick=mounts[slot]===1?1.45:.8
 const shotVector=add(target,origin,-1)
 const shotDistance=magnitude(shotVector)
 const forward=shotDistance>.001?unit(shotVector):unit(add(mount(0,58,116),mount(0,0,116),-1))
 if(mounts[slot]===1){
  const duration=clamp(shotDistance/1.55,.36,1.12)
  const velocity=add(scale(forward,min(shotDistance,a.reach)/duration),UP,1.6*duration)
  shots.push({origin,p:origin,velocity,forward:unit(velocity),age:0,heavy:true,up:UP,power:a.power})
 }else{
  const speed=2.65
  shots.push({origin,forward,focus:shotDistance,up:UP,p:origin,speed,travel:0,limit:max(a.reach,shotDistance+.12),power:a.power,heavy:false})
 }
 cue(mounts[slot]===1?'arc':'pulse');ioAlarm=.6;a.ammo--;energy-=cost;cool=a.delay
}
const blasts=[]
let blastId=0,lastBlast=null
function showBlast(p){
 blasts.push({p,start:time})
 cue('blast',p)
}
function explode(b){
 showBlast(b.p)
 lastBlast={id:++blastId,p:b.p}
 ioAlarm=.7
 const distance=magnitude(add(add(enemy,UP,.055),b.p,-1))
 if(life&&distance<=.29){
  hitFlash=.15
  damage(distance<.16?b.power:24)
 }
}
function fly(dt){
 while(blasts.length&&time-blasts[0].start>.48)blasts.shift()
 for(let i=shots.length-1;i>=0;i--){
  const b=shots[i]
  if(b.heavy){
   b.age+=dt
   b.p=add(add(b.origin,b.velocity,b.age),UP,-1.6*b.age*b.age)
   b.forward=unit(add(b.velocity,UP,-3.2*b.age))
  }else{
   b.travel=b.travel<b.focus?min(b.focus,b.travel+dt*b.speed):b.travel+dt*b.speed
   const t=max(0,b.travel-b.focus)/b.speed
   b.p=add(add(b.origin,b.forward,b.travel/WORLD),b.up,-.21*t*t/WORLD)
  }
  const center=add(enemy,UP,.055)
  const blocked=nearby(b.p,.09).some(o=>dist(o.p,b.p)<o.radius&&b.p[2]<o.p[2]+o.height)
  if(b.heavy){
   if(blocked||b.p[2]<=groundZ(b.p[0],b.p[1])+.012||life&&magnitude(add(b.p,center,-1))<.079){explode(b);shots.splice(i,1)}
   continue
  }
  if(blocked){coverUntil=time+.18;cue('impact',b.p,.65);shots.splice(i,1);continue}
  const impact=life&&magnitude(add(b.p,center,-1))*WORLD<=hitRadius(b.heavy)+1e-6
  if(impact){hitFlash=.15;damage(b.power)}
  else if(b.p[2]<=groundZ(b.p[0],b.p[1]))cue(wet(b.p)?'splash':'soilImpact',b.p,.6)
  if(impact||b.travel>=b.limit||b.p[2]<=groundZ(b.p[0],b.p[1]))shots.splice(i,1)
 }
}
function drawShots(){
 for(const blast of blasts){
  const t=clamp((time-blast.start)/.48,0,1)
  const f=frameAt(blast.p)
  for(let i=0;i<25;i++){
   const angle=i*2.4,r=(.06+.23*(i%5)/4)*Math.sqrt(t)
   const size=(1-t)*(i%3?.034:.065)
   block(f,r*cos(angle),r*sin(angle),.02+(.15+i%4*.085)*t-.21*t*t,size,size,size,t>.62?0x635954:i%3?0xff8e31:0xffe08c)
  }
 }
 for(const b of shots){
  const side=unit(cross(b.forward,Math.abs(b.forward[2])>.9999?right:b.up))
  const vertical=cross(side,b.forward)
  const f=(x,y,z)=>add(add(add(b.p,side,x/WORLD),vertical,y/WORLD),b.forward,z/WORLD)
  if(b.heavy){tube(f,-.017,.034,.017,.017,0xff831d,10);tube(f,-.005,.01,.018,.018,0xffec93,10);continue}
  const r=.009
  tube(f,-r,r*2,r,r,0x4effff,8)
  tube(f,r,r,r,0,0xfff9c4,8)
 }
}
