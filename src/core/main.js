onresize=()=>{resize();centerMouse();render()}
if(gl){
 scene.addEventListener('webglcontextlost',e=>{e.preventDefault();suspend()})
 scene.addEventListener('webglcontextrestored',()=>{
  tiles.length=0;locations.clear();vertices=[]
  setup();sightDirty=atlasDirty=true;render()
 })
}
respawn()
render()
menu('start')

let last=performance.now(),fpsStart=last,frames=0
function simulate(dt){
 if(modal.open||dt<=0||(desktop()&&!locked())||net.paused||(coop&&!hostMode&&!net.ready))return
 const steps=Math.ceil(dt*90),step=dt/steps
 for(let i=0;i<steps&&!modal.open;i++){
  cameraStep(step);followTerrain(step);tick(step)
  if(gl){advanceRig(pos,false,step);if(life&&dist(pos,enemy)<1.8)advanceRig(enemy,true,step)}
 }
}
function frame(now){
 soundFrame()
 if(!modal.open&&!document.hidden&&(!desktop()||locked()||!started)){
  const dt=clamp((now-last)/1000,0,.05)
  simulate(dt)
  lampFade+=((headlights()?1:0)-lampFade)*(1-Math.exp(-dt*10))
  render()
  frames++
  if(now-fpsStart>=500){
   $('#fps').textContent=Math.round(frames*1000/(now-fpsStart))+' FPS'
   fpsStart=now;frames=0
  }
 }else{fpsStart=now;frames=0}
 last=now;requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
