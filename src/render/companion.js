function drawPartner(p){
 if(p.hp<=0)return
 const companionRig=p.rig
 let remotePos=companionRig.position||p.p
 if(dist(remotePos,p.p)>.5)remotePos=p.p
 remotePos=companionRig.position=snap(add(remotePos,add(p.p,remotePos,-1),.38))
 if(dist(remotePos,pos)>4)return
 const dir=[sin(p.angle),cos(p.angle),0],angle=Math.atan2(dot(dir,right),dot(dir,down))
 const restore=[pos,heading,wing,energy,height,rigs[0],mounts[0],mounts[1],fire,precision,manualLight,batteryIndex,depleted]
 try{
  depleted=p.energy<=0;pos=remotePos;heading=angle;wing=p.wing;energy=p.energy;height=p.height;rigs[0]=companionRig
  mounts[0]=p.mounts[0];mounts[1]=p.mounts[1];fire=precision=false;manualLight=p.light;batteryIndex=p.batteryIndex??0
  const elapsed=Number.isFinite(p.jumpTime)?clamp(p.jumpTime,-1,jumpPrep+jumpFlight):-1
  const now=performance.now()
  const dt=clamp((now-(companionRig.lastFrame??now-16))/1000,.001,.05)
  companionRig.lastFrame=now
  advanceRig(pos,false,dt,elapsed);bot(pos,false,p.drops.find(o=>o.carried)||null)
  const f=frameAt(pos,down)
  block(f,0,0,.145+height,.084,.006,.008,0x183437)
  block(f,0,0,.151+height,.084*clamp(p.hp/100,0,1),.006,.006,p.slot===2?0xffbe72:0x54ffff)
  for(const q of p.shots||[])block(frameAt(q),0,0,0,.014,.014,.014,0x54ffff)
 }finally{
  ;[pos,heading,wing,energy,height,rigs[0],mounts[0],mounts[1],fire,precision,manualLight,batteryIndex,depleted]=restore
 }
}
