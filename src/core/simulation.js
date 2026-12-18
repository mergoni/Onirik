const jumpPrep=.105,jumpSpeed=.19,jumpFlight=2*jumpSpeed
let jumpTime=-1
function advanceJump(dt){
 if(jumpTime<0)return
 const previous=jumpTime
 jumpTime+=dt
 if(jumpTime<jumpPrep)return
 if(previous<jumpPrep)cue('jump')
 const t=jumpTime-jumpPrep
 height=max(0,t*(jumpSpeed-.5*t))
 v=jumpSpeed-t
 if(t>=jumpFlight){
  jumpTime=-1;height=0;v=0
  cue(wet(pos)?'splash':'land')
 }
}
let depleted=false
function checkBattery(){
 if(energy<=0&&!depleted){
  shieldOn=false
  depleted=true
  cue('off')
  if(jumpTime>=0&&jumpTime<jumpPrep)jumpTime=-1
 }
 if(depleted&&energy>=1){depleted=false;cue('on')}
 if(depleted){vx=vy=0;walking=false}
}
let nextWarning=0
function tick(dt){
 if(modal.open)return
 if(!started)return
 checkBattery()
 
 stepParts(dt)
 time+=dt;worldHours+=dt*24/(cycleMinutes*60);skyNow=skyState(worldHours%24);cool-=dt;hit-=dt;ready-=dt;fly(dt)
 if(reload>0){reload=max(0,reload-dt);if(!reload){cue('dock');let a=gun(),n=min(a.max-a.ammo,a.reserve);a.ammo+=n;a.reserve-=n}}
 let [x,y]=direction(),water=wet(pos),run=keys.has('shift')&&!precision
 const speed=!depleted?.145*(run?1.52:precision?.64:1)*(panels?.36:1)*(water?.48:1):0
 const gain=1-Math.exp(-dt*(height>0?2.4:(x||y)?3.9:6.2))
 vx+=(x*speed-vx)*gain;vy+=(y*speed-vy)*gain
 const pace=Math.hypot(vx,vy)
 // Only trim residual braking velocity. Aiming can start below this threshold.
 const driving=speed>0&&(x!==0||y!==0)
 walking=driving?pace>0:pace>.004
 // Steering follows actual travel, including braking.
 const facingGoal=(precision||fire||held)?aim().angleToCursor:walking?Math.atan2(vx,vy):heading
 const error=facingGoal-heading
 const turn=Math.atan2(sin(error),cos(error))*(smoothing?1-Math.exp(-(precision?1650:1000)*dt/smoothing):1)
  if(!depleted)heading+=precision||held?clamp(turn,-2.8*dt,2.8*dt):fire?turn:clamp(turn,-4.2*dt,4.2*dt)

 wing=max(0,min(1,wing+(panels?4:-4)*dt))
 if(walking)move(vx/pace,vy/pace,dt*pace)
 else vx=vy=0
 advanceJump(dt)
 energy=min(100,max(0,energy+dt*(solarRate()-(shieldOn?.35:0)-(walking?(water?1.6:.58)*(run?1.75:1):.065))))

 updateMining(dt)
 if(gun()&&fire)attack(false)
 if(!life&&(!coop||hostMode)){
  respawnDelay-=dt
  if(respawnDelay<=0)respawn()
 }
 if(life>0){
 if(!coop||hostMode)guardStep(dt)
 if(dist(enemy,pos)<.155&&hit<=0&&clearPathTo(pos)){takeHit()}
 }
 checkBattery()
 updateIo(dt)
 checkBattery()
 if(energy>17)nextWarning=0
 if(energy>0&&energy<=15&&time>=nextWarning){
  cue('low',null,.72)
  nextWarning=time+25
 }
 if(hp<=0)pause('Robot desconectado')
}
