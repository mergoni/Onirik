let bay=0
const mounts=[0,1],tools=[{name:'Escáner'},{name:'Reparador'},{name:'Multitool'}],modules=[...guns,...tools]
const SHIELD=7
modules[SHIELD]={name:'Escudo de energía'}
let shieldOn=false,shieldFlash=0
function toggleShield(){
 if(!mounts.includes(SHIELD))return notice('Acopla el escudo con Tab')
 if(depleted||energy<=0||service)return notice('Sin energía')
 shieldOn=!shieldOn
 cue(shieldOn?'on':'off')
 notice(shieldOn?'Escudo activo':'Escudo apagado')
}
function takeHit(){
 if(shieldOn&&energy>=3){
  energy-=3
  shieldFlash=time+.26
  cue('scan')
 }else{
  shieldOn=false
  hp-=11
  cue('hit')
 }
 hit=1.35
 ioAlarm=.6
}
function emitter(f){
 tube(f,-10,18,15,15,0x243449,8)
 tube(f,8,3,14,12,0x4ddcff,8)
 tube(f,11,3,9,7,0x1f5166,8)
}
const bayNames=['Izquierdo','Derecho','Trasero']
const loose=new Map()
// The unequipped starter parts remain at the landing site.
const testBays=[2,SHIELD,4,3,6].map((id,i)=>({id,x:(i-2)*.108,y:-.22}))
for(const {id,x,y} of testBays){
 const p=point(x,y)
 p[2]+=.014
 loose.set(id,{id,p,a:0,velocity:null})
}
let held=null
const partName=id=>modules[id]?modules[id].name:batteries[id-5].name
function clearReach(p){
 const d=dist(pos,p)
 if(d>.42)return false
 for(let i=.04;i<d;i+=.03)if(solid(add(pos,relative(p),i/d),.022))return false
 return true
}
function accessible(o){return !!o&&(o===held||clearReach(o.p))}
function dock(id){
 const o=loose.get(id)
 if(!accessible(o))return false
 if(o&&held===o)held=null
 cue('dock');loose.delete(id)
 return true
}
function eject(id,side){
 cue('eject')
 const axis=facing(pos,false),out=side===2?scale(axis,-1):scale(cross(axis,UP),side?-1:1)
 const p=solid(add(pos,out,.04),.024)?[...pos]:add(pos,out,.04)
 p[2]+=.078+height
 loose.set(id,{id,p,a:Math.atan2(axis[0],axis[1]),velocity:scale(out,.33),vz:.17,spin:side?-4:4})
 started=true
}
function fitSide(side,id){
 if(service||side<0||side>1||id===mounts[side]||mounts.includes(id)&&id>=0)return
 if(id>=0&&!dock(id))return
 const old=mounts[side]
 if(old===SHIELD)shieldOn=false
 if(old>=0)eject(old,side)
 if(held&&id>=0)releasePart()
 mounts[side]=id;reload=0;fire=false
 slot=id>=0?side:mounts[1-side]>=0?1-side:side
}
function releasePart(){
 if(!held)return
 cue('switch');held.vz=0;held.velocity=[0,0,0];held.spin=0;held=null
}
let nearbyFocus=null
function proximityTarget(){
 // Look toward a part with the camera, even while backing away or standing still.
 let choice=null,best=Infinity
 for(const o of loose.values()){
  if(o.velocity||!accessible(o))continue
  const delta=relative(o.p),distance=dist(o.p,pos)
  const forward=-dot(delta,down)
  if(distance>.34||forward<distance*.25)continue
  const lateral=Math.abs(dot(delta,right))
  const score=distance*.45+lateral+(o===nearbyFocus?-.014:0)
  if(score<best){choice=o;best=score}
 }
 nearbyFocus=choice
 return choice
}
function nearestModule(){
 if(!precision)return proximityTarget()
 const fallback=gl?null:aim().ground
 let best=null,score=Infinity
 for(const o of loose.values()){
  if(!accessible(o))continue
  let d=fallback?dist(o.p,fallback)/.045:Infinity
  if(gl){
   const [x,y,z]=project(o.p,tilt)
   if(cameraDistance-z<.03)continue
   const f=lensPixels()/(cameraDistance-z)
   const pixels=Math.hypot((x+shoulderOffset())*f+W/2-mx,y*f+H*centerY()-my)
   d=pixels/clamp(.032*f,24,72)
  }
  if(d<=1&&d<score){best=o;score=d}
 }
 return best
}
function equipTarget(){
 const o=held||nearestModule()
 if(!o)return notice('Acércate y mira hacia una pieza')
 if(modules[o.id]){
  fitSide(slot,o.id)
 }else{
  if(batteryIndex<0||!accessible(o))return
  // The switch is atomic while the simulation is stopped in this input event.
  powerSwitch()
  removePack()
  installPack(o.id-5)
  powerSwitch()
 }
 notice(partName(o.id)+' · Acoplado')
}
function manipulate(){
 if(held){releasePart();return}
 if(depleted||energy<=0)return notice("Sin energía")
 const o=nearestModule()
 if(!o)return notice('Acércate a un módulo suelto')
 cue('dock');held=o;started=true
}
function settlePart(o){
 const free=p=>!solid(p,.026)&&![...loose.values()].some(q=>q!==o&&!q.velocity&&q!==held&&dist(p,q.p)<.066)
 if(!free(o.p)){
  search:for(let r=.068;r<.22;r+=.055)for(let n=0;n<16;n++){
   const p=point(o.p[0]+r*cos(n*pi/8),o.p[1]+r*sin(n*pi/8))
   if(free(p)&&Math.abs(p[2]-o.p[2])<.08){
    o.p=p;o.p[2]+=.014;break search
   }
  }
 }
 o.velocity=null
}
function stepParts(dt){
 for(const o of loose.values()){
  if(o===held&&depleted)releasePart()
  if(o===held){
   const delta=precision?relative(aim().ground):scale(down,-.17),len=Math.hypot(delta[0],delta[1])
   const dir=len>.01?[delta[0]/len,delta[1]/len,0]:facing(pos,false)
   let target=pos
   for(let r=.055;r<=clamp(len,.13,.39);r+=.015){
    const p=snap(add(pos,dir,r))
    if(solid(p,.033))break
    target=p
   }
   target=add(target,UP,.064+.003*sin(time*5))
   const next=add(o.p,add(target,o.p,-1),1-Math.exp(-18*dt))
   if(solid(next,.025)||!clearReach(next)){releasePart();continue}
   next[2]=max(next[2],groundZ(next[0],next[1])+.014)
   o.p=next
   continue
  }
  if(!o.velocity)continue
  const next=add(o.p,o.velocity,dt)
  if(solid(next,.024))o.velocity=[0,0,0]
  else o.p=next
  o.vz-=1.65*dt;o.p[2]+=o.vz*dt;o.a+=o.spin*dt
  const floor=groundZ(o.p[0],o.p[1])+.014
  if(o.p[2]<=floor){
   if(o.vz<-.18)cue(wet(o.p)?'splash':'impact',o.p,.6)
   o.p[2]=floor
   if(o.vz<-.19){o.vz*=-.24;o.velocity=scale(o.velocity,.38);o.spin*=.35}
   else settlePart(o)
  }
 }
}
function drawLoose(o,selected=false){
 if(dist(pos,o.p)>2.5||dist(pos,o.p)>.42&&!sees(o.p))return
 const {id,p,a}=o,f=frameAt(p,[sin(a),cos(a),0],.00089)
 const base=frameAt(snap(p))
 block(base,0,0,.002,.042,.033,.002,0x263831)
 if(id<2){
  block(f,0,-10,0,18,30,17,0x3e474f)
  block(f,0,17,0,id?15:10,38,10,0x171f28)
  block(f,0,39,0,id?18:12,6,12,id?0xffb54b:0x57faff)
  block(f,0,-14,9,12,18,2,0xd5ed87)
 }else if(id===2){
  block(f,0,0,0,16,20,16,0x27373f);tube(f,8,5,12,12,0x49e6ee,12)
 }else if(id===3){
  block(f,0,0,0,19,30,21,0xbb5738)
  block(f,0,0,11,5,16,2,0xf6edcb);block(f,0,0,11,14,5,2,0xf6edcb)
 }else if(id===4)miningTool((x,y,z)=>f(x,y-20,z-116))
 else if(id===SHIELD)emitter(f)
 else{
  block(f,0,0,0,40,46,24,0x283333)
  for(const x of [-12,0,12])block(f,x,0,13,10,34,2,0x497aae)
  block(f,0,-21,10,35,4,5,id===5?0xd65946:0xeaa543)
 }
 if(selected||o===held){
  for(const k of [-1,1])block(f,k*24,0,0,2,36,2,0x7affdc)
 }
}
function useTool(id){
 if(id===4)return
 if(id===SHIELD)return toggleShield()
 if(energy<4)return notice('Energía insuficiente')
 if(id===2){
  const n=veins.filter(v=>v.left&&dist(pos,v.p)<2.8).length
  cue('scan')
  notice('Escáner · '+n+' vetas cercanas')
 }else if(id===3){
  if(hp>=100)return notice('Chasis intacto')
  cue('repair');hp=min(100,hp+25);notice('Chasis reparado')
 }else return
 energy-=4;cool=.8
}
