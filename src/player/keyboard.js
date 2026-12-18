function direction(){
 const x=+(keys.has('d')||keys.has('arrowright'))-+(keys.has('a')||keys.has('arrowleft')),y=+(keys.has('s')||keys.has('arrowdown'))-+(keys.has('w')||keys.has('arrowup')),n=Math.hypot(x,y)||1
 return [x/n,y/n]
}
function refill(){
 if(!gun())return
 if(!gun().reserve){notice('Sin reserva · Cambia de arma o usa V');return}
 if(!reload&&gun().ammo<gun().max){cue('reload');reload=.95}
}
function press(k){
 if(service||modal.open)return
 if(k==='escape'||k==='p')return pause()
 if(k==='c')return menu('coop')
 if(['tab','m'].includes(k))return menu(k)
 started=true;keys.add(k)
 if(k==='t'){
  manualLight=!lightRequested();cue('switch')
  notice(manualLight?(energy>0?'Linterna encendida':'Batería agotada'):'Linterna apagada')
 }
 if(k==='f')return equipTarget()
 if(k==='x')return manipulate()
 if(k==='e')toggleShield()
 if(k==='q')toggleSolar()
 if(k==='shoot'){fire=true;attack(false)}
 if(k==='1'||k==='2'){const i=+k-1;if(slot!==i){cue('switch');slot=i;reload=0}}
 if(k==='g'&&mounts[slot]>=0){const id=mounts[slot];fitSide(slot,-1);notice(partName(id)+' · Expulsado')}
 if(k==='r'){if(held){held.a+=pi/12;cue('switch')}else refill()}
 if(k===' '&&ready<=0&&energy>=1.5){
 if(jumpTime<0){jumpTime=0;ready=.78;energy-=1.5}
 }
 if(k==='v')attack(true)

}
onkeydown=e=>{

 let k=e.key.toLowerCase()
 if(k==='escape'&&(locked()||performance.now()<ignoreEscapeUntil)){if(modal.open)e.preventDefault();return}
 if(modal.open){
  if(k==='escape'){e.preventDefault();if(!e.repeat)backMenu();return}
  if(e.target?.matches?.('input,textarea,select'))return
  if(k==='p'&&screenName!=='end'&&!atTitle&&!service&&!e.repeat){e.preventDefault();startPlay();return}
  if(!atTitle&&(screenName===k||screenName==='coop'&&k==='c')&&!e.repeat){e.preventDefault();backMenu()}
  return
 }
 if(!locked()&&!e.repeat&&['w','a','s','d'].includes(k)&&!e.ctrlKey&&!e.altKey&&!e.metaKey)captureMouse()
 if(e.ctrlKey||e.metaKey||e.altKey||!['w','a','s','d',' ','f','x','e','q','t','p','c','arrowup','arrowdown','arrowleft','arrowright','shift','g','r','1','2','v','tab','m','escape'].includes(k))return
 e.preventDefault();if(!e.repeat)press(k)
}
onkeyup=e=>keys.delete(e.key.toLowerCase())
document.querySelectorAll('[data-k]').forEach(b=>{
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);press(b.dataset.k)}
 if(b.dataset.k==='shoot'){
  let x,y
  b.addEventListener('pointerdown',e=>{x=e.clientX;y=e.clientY})
  b.onpointermove=e=>{
   if(!b.hasPointerCapture(e.pointerId)||!fire)return
   moveSight(e.clientX-x,e.clientY-y);x=e.clientX;y=e.clientY
  }
 }
 b.onlostpointercapture=()=>{
  keys.delete(b.dataset.k)
  if(b.dataset.k==='shoot'){fire=false;centerMouse()}
 }
})
function suspend(){
 if(modal.open||screenName==='end')return
 if(locked()||lockPending||started||hadLock){
  ignoreEscapeUntil=performance.now()+280
  menu('p')
 }
}
window.addEventListener('blur',suspend)
document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend()})
