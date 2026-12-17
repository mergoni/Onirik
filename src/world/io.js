// Io has a home range, remembered encounters and a finite store of moonlight.
const ioColony=[],ioRng=groveRandom(417,91)
let ioRate=0,ioAlarm=0,ioRemote=[],ioVisitor=null
function createIo(id,shelter,clearing){
 return {id,p:add(shelter,UP,.033),shelter,clearing,goal:shelter,mode:'hidden',
  trust:[0,0,0],curiosity:.75+ioRng()*.55,charge:.20+.17*ioRng(),fear:0,
  desire:0,recipient:-1,velocity:[0,0,0],next:0,lit:false,glow:0,search:0,phase:ioRng()*tau}
}
function seedIo(){
 for(let i=0;i<500&&ioColony.length<36;i++){
  const c=i===0?point(.07,-.27):point(ioRng()*10.8-5.4,ioRng()*10.8-5.4)
  if(wet(c)||solid(c,.085)||ioColony.some(a=>dist(a.clearing,c)<1.17))continue
  const trees=nearby(c,.66).filter(o=>o.kind==='fir'||o.kind==='broad').sort((a,b)=>dist(a.p,c)-dist(b.p,c))
  for(const tree of trees){
   const d=dist(tree.p,c)
   if(d>.72)break
   const shelter=snap(add(tree.p,add(c,tree.p,-1),(tree.radius+.028)/d))
   if(solid(shelter,.012)||wet(shelter))continue
   ioColony.push(createIo(ioColony.length,shelter,c));break
  }
 }
}
seedIo()
// Trace toward the same moon drawn in the sky. Use crown envelopes and the height field.
function moonlit(p){
 const [sx,sy,sz]=skyNow.disk
 if(sz>=-.055)return false
 const len=Math.hypot(sx,sy)||1,dx=-sx/len,dy=-sy/len,rise=-sz/len
 const end=min(4,(1.55-p[2])/rise)
 for(let d=.015;d<end;d+=.03){
  const x=p[0]+dx*d,y=p[1]+dy*d,z=p[2]+rise*d
  if(Math.abs(x)>EDGE||Math.abs(y)>EDGE)break
  if(z<groundZ(x,y))return false
  if(d>.015&&Math.floor((d-.015)/.03+.5)%5!==0)continue
  for(const o of nearby([x,y],.36)){
   const u=o.p[0]-p[0],v=o.p[1]-p[1],along=u*dx+v*dy
   const r=o.kind==='broad'?.143*o.size:o.kind==='fir'?.105*o.size:o.radius
   const side=Math.abs(u*dy-v*dx)
   if(side>r||along< -r)continue
   const z0=p[2]+max(0,along-sqrt(max(0,r*r-side*side)))*rise-o.p[2]
   if(z0>=o.height)continue
   if(side<=o.radius&&along>=-o.radius)return false
   if(o.kind==='broad'&&p[2]+(along+r)*rise>o.p[2]+.112*o.size)return false
   if(o.kind==='fir'&&z0<o.height*(1-.58*side/r)&&p[2]+(along+r)*rise>o.p[2]+.06*o.size)return false
  }
 }
 return true
}
function ioClear(p,q){
 const d=dist(p,q)
 for(let t=.025;t<d;t+=.035)if(solid(add(p,add(q,p,-1),t/d),.012))return false
 return true
}
function findLight(a){
 let best=a.clearing,score=-Infinity
 for(let i=0;i<7;i++){
  const ang=a.phase+(a.search+i)*2.4
  const q=i?point(a.clearing[0]+.28*cos(ang),a.clearing[1]+.28*sin(ang)):a.clearing
  if(solid(q,.025)||wet(q))continue
  const value=(moonlit(add(q,UP,.092))?3:0)+(ioClear(a.p,q)?.6:0)-dist(a.p,q)
  if(value>score){score=value;best=q}
 }
 a.search+=7
 return best
}
function fleeIo(a,from,who,violent){
 const dir=Math.atan2(a.p[1]-from[1],a.p[0]-from[0])
 for(const angle of [0,.6,-.6,1.2,-1.2,1.55,-1.55]){
  const q=point(a.p[0]+.36*cos(dir+angle),a.p[1]+.36*sin(dir+angle))
  if(ioClear(a.p,q)&&!solid(q,.02)){a.goal=q;break}
 }
 if(a.fear<=0){
  if(who>=0)a.trust[who]*=violent?.12:.54
  if(dist(a.p,pos)<.6)cue('ioFlee',a.p)
 }
 a.fear=violent?6:3.4;a.mode='flee';a.recipient=-1;a.next=0
}
function ioMoving(){return walking||jumpTime>=0||direction().some(Boolean)}
function ioThink(a,players,dt){
 const night=skyNow.disk[2]<-.055
 a.fear=max(0,a.fear-dt);a.next-=dt
 let nearest=0,d=dist(players[0].p,a.p)
 for(let i=0;i<players.length;i++){
  const b=players[i],gap=dist(a.p,b.p)
  if(gap<d){nearest=i;d=gap}
  const danger=b.alarm&&gap<.68||b.shots.some(s=>dist(s,a.p)<.13)
  if(a.mode!=='hidden'&&(danger||b.moving&&gap<.4)){
   if(a.fear<=0||a.mode!=='flee')fleeIo(a,b.p,b.slot,danger)
   a.recipient=-1;return
  }
 }
 if(life&&dist(a.p,enemy)<.32&&a.mode!=='hidden'){
  if(!a.fear)fleeIo(a,enemy,-1,true)
  return
 }
 if(a.fear>0)return
 a.recipient=-1
 if(!night){
  a.mode=dist(a.p,a.shelter)<.033?'hidden':'hide';a.goal=a.shelter;a.lit=false
  a.charge=max(0,a.charge-dt*.0006)
  return
 }
 if(a.next<=0){
  a.lit=moonlit(a.p)
  if(!a.lit&&a.charge<.67)a.food=findLight(a)
  a.next=.32+.18*ioRng()
 }
 a.charge=clamp(a.charge+dt*(a.lit?.058:-.002),0,1)
 const b=players[nearest],safe=d<.69&&!b.moving&&!b.alarm&&ioClear(a.p,b.p)
 if(safe)a.trust[b.slot]=min(1,a.trust[b.slot]+dt*.155*a.curiosity)
 if(a.charge<.19)a.hungry=true
 if(a.charge>.58)a.hungry=false
 if(a.hungry||a.charge<.44&&a.mode!=='share'){
  a.mode=a.lit?'feed':'seek';a.goal=a.lit?a.p:(a.food||a.clearing)
 }else if(safe&&dist(b.p,a.clearing)<1.1){
  const familiar=a.trust[b.slot]>.67
  const radius=familiar?.123:.25
  const angle=Math.atan2(a.p[1]-b.p[1],a.p[0]-b.p[0])
  a.goal=point(b.p[0]+radius*cos(angle),b.p[1]+radius*sin(angle))
  a.mode=familiar?'approach':'watch'
  if(familiar&&d<.175&&b.energy<100&&b.online){
   a.mode='share';a.recipient=b.slot;a.charge=max(0,a.charge-dt*.115)
  }
 }else{
  const ang=time*.34+a.phase
  a.goal=point(a.clearing[0]+.12*cos(ang),a.clearing[1]+.12*sin(ang))
  a.mode='wander'
 }
}
function ioFly(a,dt){
 const d=dist(a.goal,a.p),speed=min(d*3,a.mode==='flee'?.53:a.mode==='approach'?.13:.091)
 const velocity=scale(add(a.goal,a.p,-1),speed/max(.001,d))
 const gain=1-Math.exp(-dt*(a.mode==='flee'?16:6))
 for(let i=0;i<2;i++)a.velocity[i]+=(velocity[i]-a.velocity[i])*gain
 const next=add(a.p,a.velocity,dt)
 if(!solid(next,.012))a.p=next
 else{
  const turn=a.id%2?1:-1
  const side=add(a.p,[-a.velocity[1]*turn,a.velocity[0]*turn,0],dt)
  if(!solid(side,.012))a.p=side
  else a.goal=a.clearing
 }
 const z=groundZ(a.p[0],a.p[1])+(a.mode==='hidden'?.028:.094+.011*sin(time*2.5+a.phase))
 a.p[2]+=(z-a.p[2])*(1-Math.exp(-dt*9))
 const brightness=a.mode==='hidden'?0:(.38+.62*a.charge)*(1-.89*skyNow.light)
 a.glow+=(brightness-a.glow)*(1-Math.exp(-dt*4))
}
function updateIo(dt){
 ioAlarm=max(0,ioAlarm-dt)
 const moving=ioMoving(),guest=coop&&!hostMode
 if(!guest){
  const players=[{slot:0,p:pos,moving,alarm:ioAlarm>0,shots:shots.map(s=>s.p),energy,online:hp>0&&batteryIndex>=0}]
  for(const peer of net.players.values())if(peer.hp>0)players.push({...peer,online:peer.batteryIndex>=0})
  for(const a of ioColony){
   const near=players.some(b=>dist(b.p,a.p)<1.8||dist(b.p,a.clearing)<1.8)
   a.elapsed=(a.elapsed||0)+dt
   if(near||a.elapsed>=.8){
    const step=a.elapsed;a.elapsed=0
    ioThink(a,players,step)
    if(near)ioFly(a,dt)
    else for(let j=0;j<8;j++)ioFly(a,step/8)
   }
  }
 }
 const list=guest?ioRemote:ioColony
 const friend=list.find(a=>a.recipient===net.self&&dist(pos,a.p)<.18)
 const sharing=friend&&!moving&&!ioAlarm&&energy<100&&hp>0&&batteryIndex>=0
 if(sharing&&!ioRate)cue('ioBond',friend.p)
 ioRate=sharing?1.25:0
 energy=min(100,energy+dt*ioRate)
 ioVisitor=sharing?friend:null
}
function ioPacket(){
 return ioColony.filter(a=>a.glow>.01).map(a=>[a.id,...a.p,a.glow,a.recipient])
}
function receiveIo(data){
 ioRemote=Array.isArray(data)?data.slice(0,36).filter(r=>Array.isArray(r)&&r.length===6&&r.every(Number.isFinite)&&r.slice(1,4).every(v=>Math.abs(v)<8)).map(([id,x,y,z,glow,recipient])=>({id,p:[x,y,z],glow:clamp(glow,0,1),recipient,phase:id*2.4})):[]
}
