const surface=gl?scene:c
surface.oncontextmenu=e=>e.preventDefault()
const locked=()=>document.pointerLockElement===surface
let lockPending=false,hadLock=false,lockEpoch=0,ignoreEscapeUntil=0
const desktop=()=>matchMedia('(pointer:fine)').matches
function centerMouse(){mx=goalX=W/2;my=goalY=H/2}
function moveSight(dx,dy){
 if(gl){
  const gain=sensitivity*(1-.36*aimBlend)*.0035
  yawLeft+=dx*gain
  desiredTilt=clamp(desiredTilt+dy*gain*.83,-103*pi/180,-20*pi/180)
  return
 }
 goalX=clamp(goalX+dx*sensitivity,12,W-12)
 goalY=clamp(goalY+dy*sensitivity,12,H-12)
}
function smoothSight(dt){
 const speed=Math.hypot(goalX-mx,goalY-my)
 const tau=.019-.012*clamp(speed/90,0,1)
 const gain=speed<.08?1:1-Math.exp(-dt/tau)
 mx+=(goalX-mx)*gain;my+=(goalY-my)*gain
}
function captureFailed(epoch){
 if(epoch!==lockEpoch||modal.open||locked())return
 lockPending=false;menu('p')
 const note=document.createElement('p')
 note.className='note'
 note.textContent='El navegador no capturó el ratón. Haz clic en Reanudar para volver a intentarlo.'
 $('#body').prepend(note)
}
function captureMouse(){
 if(modal.open||lockPending||locked())return
 const epoch=++lockEpoch
 lockPending=true
 if(!surface.requestPointerLock)return captureFailed(epoch)
 try{
  const request=surface.requestPointerLock()
  request?.catch(()=>captureFailed(epoch))
  setTimeout(()=>{if(lockPending)captureFailed(epoch)},2200)
 }catch{captureFailed(epoch)}
}
document.addEventListener('pointerlockerror',()=>{if(lockPending)captureFailed(lockEpoch)})
document.addEventListener('pointerlockchange',()=>{
 if(locked()){
  if(modal.open||document.hidden){document.exitPointerLock();return}
  lockPending=false;hadLock=true;started=true;centerMouse()
 }else if(hadLock&&!modal.open){
  suspend()
 }
})
// Consume the first few pixels of each gesture and direction reversal.
const motionAxes=[{sum:0,last:0},{sum:0,last:0}]
function deadband(index,delta,now){
 if(!delta)return 0
 const state=motionAxes[index],threshold=index?10:7
 if(now-state.last>140||state.sum*delta<0)state.sum=0
 state.last=now
 const total=state.sum+max(-160,min(160,delta))
 state.sum=max(-threshold,min(threshold,total))
 return total-state.sum
}
function pointerMotion(e){
 if(modal.open||e.pointerType==='touch')return
 const dx=e.movementX??0,dy=e.movementY??0
 if(!locked())return
 if(net.paused)return
 if(precision||fire){moveSight(dx,dy);return}
 if(!gl)return
 const now=performance.now()
 yawLeft+=deadband(0,dx,now)*.0045*sensitivity
 desiredTilt=max(-86*pi/180,min(-33*pi/180,desiredTilt+deadband(1,dy,now)*.00225*sensitivity))
}
document.addEventListener('mousemove',pointerMotion)
let middleAt=-1000
surface.addEventListener('mousedown',e=>{
 if(modal.open)return
 if(!locked()){e.preventDefault();captureMouse();return}
 if(net.paused)return
 if(e.button===1){
  e.preventDefault()
  if(performance.now()-middleAt<300){
   desiredTilt=baseTilt;desiredZoom=zoomDefault;yawLeft=Math.atan2(sin(pi-heading),cos(pi-heading))
  }
  middleAt=performance.now();return
 }

 started=true
 if(e.button===2){
  desiredZoom=zoom
  centerMouse()
  precision=true;cue('switch',null,.5)
 }
 if(e.button===0){if(mounts[slot]===4){manipulate();return}fire=true;attack(false)}
})
window.addEventListener('mouseup',e=>{
 if(e.button===0){fire=false;if(!precision)centerMouse()}
 if(e.button===2){
  precision=false;motionAxes.forEach(a=>a.sum=0)
  if(locked()&&!fire)centerMouse()
 }
})
surface.onpointercancel=suspend
