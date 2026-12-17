// The camera rotates around the global Z axis.
const scene=$('#scene');let gl=scene.getContext('webgl',{alpha:true,antialias:true})
// The camera follows the local tangent frame, including across the poles.
// Orbit measured from the vertical. The optical axis stays level with the travel heading.
const baseTilt=-71*pi/180,zoomDefault=1.15,zoomMin=.72,zoomMax=2.45
let tilt=baseTilt,desiredTilt=tilt,yawLeft=0,desiredZoom=zoomDefault
let cameraDistance=.58,fov=58
let aimBlend=0,aimProgress=0,kick=0,hitFlash=0
let lookUp=0
const centerY=()=>.57+.145*clamp((-tilt-.58)/.68,0,1)+.085*aimBlend+lookUp
const shoulderOffset=()=>-.205*aimBlend*cameraDistance
function followTerrain(dt){
 aimProgress=clamp(aimProgress+(precision?4.2:-3.6)*dt,0,1)
 aimBlend=aimProgress*aimProgress*(3-2*aimProgress)
 kick*=Math.exp(-16*dt)
 hitFlash=max(0,hitFlash-dt)
 const orbit=.58*Math.pow(zoomDefault/zoom,.69)
 const boom=orbit+(clamp(orbit*.78,.425,.55)-orbit)*aimBlend
 const speed=clamp(Math.hypot(vx,vy)/.2204,0,1)
 fov+=(58+3*speed-(12+3*speed)*aimBlend+kick*1.6-fov)*(1-Math.exp(-22*dt))
 let safe=desiredTilt-kick*.012
 for(let i=1;i<=8;i++){
  const d=boom*i/8,x=pos[0]+down[0]*d,y=pos[1]+down[1]*d
  const rise=groundZ(x,y)-pos[2]+.085*i/8
  safe=max(safe,-pi/2+Math.atan2(rise,d))
 }
 // Continue pitching the view when terrain stops the camera boom.
 const extra=clamp(safe-desiredTilt,0,.26)
 lookUp+=(min(.20,Math.tan(extra)*lensPixels()/H)-lookUp)*(1-Math.exp(-22*dt))
 const response=precision||fire?30:16
 tilt+=(safe-tilt)*(1-Math.exp(-response*dt))
 cameraDistance=boom
}
function cameraStep(dt){
 const tracking=precision||fire

 const gain=1-Math.exp(-(tracking?36:16)*dt),a=yawLeft*gain
 if(tracking&&gl)centerMouse()
 if(tracking)smoothSight(dt)
 yawLeft-=a;zoom+=(desiredZoom-zoom)*gain
 if(Math.abs(a)>1e-10){
  right=unit(add(scale(right,cos(a)),down,sin(a)))
  down=unit(cross(UP,right))
  const x=vx,y=vy
  vx=x*cos(a)+y*sin(a);vy=y*cos(a)-x*sin(a)
  heading+=a
 }
}

