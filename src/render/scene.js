// Distant silhouettes stay behind the depth-tested valley.
const nightStars=Array.from({length:440},()=>[rand()*tau,rand()*.87,rand()])
function drawHorizon(){
 const {light,warm,disk}=skyNow,f=lensPixels(),h=H*centerY()+f*cos(tilt)/sin(tilt)
 const yaw=Math.atan2(right[1],right[0])
 function tint(n,d,w){
  return 'rgb('+n.map((v,i)=>Math.round((v+(d[i]-v)*light)*(1-warm)+w[i]*warm)).join(',')+')'
 }
 const sky=g.createLinearGradient(0,h-f*.63,0,h+f*.11)
 sky.addColorStop(0,tint([5,10,28],[89,162,191],[69,67,121]))
 sky.addColorStop(.65,tint([18,33,60],[164,210,224],[219,110,94]))
 sky.addColorStop(1,tint([48,66,92],[184,221,215],[255,199,111]))
 g.fillStyle=sky;g.fillRect(0,0,W,H)
 if(h< -H*.3)return
 if(light<.94){
  for(const [a,el,size] of nightStars){
   const rel=a-yaw+worldHours*pi/12
   if(cos(rel)<.32)continue
   const x=W/2+Math.tan(rel)*f,y=h-el*f
   if(x<0||x>W||y<0||y>H)continue
   g.globalAlpha=(1-light)*(1-warm)*(.68+.22*sin(time*1.6+a*81))
   oval(x,y,.5+size,.5+size,'#e6f5ff')
  }
  g.globalAlpha=1
 }
 for(const sign of [1,-1]){
  const dir=scale(disk,sign),along=dot(dir,down),depth=dir[2]*cos(tilt)-along*sin(tilt)
  if(depth>=-.05||dir[2]<-.08)continue
  const x=W/2+dot(dir,right)*f/-depth,y=H*centerY()+(along*cos(tilt)+dir[2]*sin(tilt))*f/-depth
  const r=f*(sign===1?.034:.026)
  if(y<-r*8||x<-r*8||x>W+r*8)continue
  const glow=g.createRadialGradient(x,y,0,x,y,8*r)
  glow.addColorStop(0,sign===1?'#ffe2a5ed':'#abcaff99');glow.addColorStop(1,'#fff2c100')
  g.fillStyle=glow;g.fillRect(0,0,W,H)
  oval(x,y,r,r,sign===1?'#fff6ce':'#e1ecff')
  if(sign<0)for(let j=0;j<4;j++)oval(x+sin(4*j)*r*.6,y+cos(j)*r*.6,r*.12,r*.11,'#c6d6ee')
 }
 const colors=[tint([48,64,87],[175,196,196],[195,123,104]),tint([34,50,75],[146,172,174],[142,93,98]),tint([22,38,59],[120,153,155],[95,73,89])]
 for(let layer=0;layer<3;layer++){
  g.beginPath();g.moveTo(0,H)
  for(let x=0;x<W+10;x+=9){
   const a=yaw+Math.atan((x-W*.5)/f)+layer*2.7
   const ridge=.065*sin(6*a)+.028*cos(15*a)+.013*sin(34*a)+.005*cos(81*a)
   g.lineTo(x,h+f*(layer*.058-.10+ridge))
  }
  g.lineTo(W,H);g.closePath();g.fillStyle=colors[layer];g.fill()
 }
 const mist=g.createLinearGradient(0,h-.05*f,0,h+.22*f)
 mist.addColorStop(0,'#a7b9c000');mist.addColorStop(1,tint([27,41,62],[199,214,199],[216,132,88]))
 g.fillStyle=mist;g.fillRect(0,0,W,H)
}
function drawWorld(){
 if(scene.width!==c.width||scene.height!==c.height){
 scene.width=c.width;scene.height=c.height;scene.style.width=W+'px';scene.style.height=H+'px'
 }
 drawHorizon()
 updateSunMap()
 gl.clearColor(0,0,0,0)

 gl.viewport(0,0,scene.width,scene.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
 const basis=[[1,0,0],[0,1,0],[0,0,1]].flatMap(v=>{
 const y=dot(v,down);return [dot(v,right),y*cos(tilt)+v[2]*sin(tilt),v[2]*cos(tilt)-y*sin(tilt)]})
 gl.uniformMatrix3fv(loc('view'),false,new Float32Array(basis))
 const distance=cameraDistance,focal=lensPixels()
 const target=0,eyeY=target*sin(tilt),eyeZ=target*cos(tilt)+distance
 gl.uniform2f(loc('eye'),eyeY,eyeZ)
 gl.uniform1f(loc('cameraDistance'),distance)
 gl.uniform3f(loc('lens'),2*focal/W,2*focal/H,1-2*centerY())
 gl.uniform1f(loc('shoulder'),shoulderOffset())
 gl.uniform1f(loc('robotHeight'),height+.061+(rigs[0].bounce||0)*legUnit)
 gl.uniform1f(loc('daylight'),skyNow.light)
 gl.uniform1f(loc('twilight'),skyNow.warm)
 gl.uniform3fv(loc('sunDir'),skyNow.disk)
 gl.uniform1f(loc('lampPower'),lampFade)
 gl.uniform3fv(loc('headDir'),facing(pos,false))
 gl.uniform1f(loc('clock'),time)
 gl.uniform1f(loc('scenery'),1)
 const lights=visibleIo()
 ioLight(lights)
 applyFog()
 drawTerrain(focal)
 gl.uniform1f(loc('scenery'),0)
 if(life&&sees(enemy))bot(enemy,true)
 const selection=!held&&!fire&&!modal.open&&!net.paused?nearestModule():null
 const markerPart=$('#partFocus')
 markerPart.hidden=true
 if(selection&&!precision){
  const [x,y,z]=project(add(selection.p,UP,.041),tilt)
  const scale=focal/max(.01,distance-z)
  const px=W/2+(x+shoulderOffset())*scale,py=H*centerY()+y*scale
  if(z<distance&&px>0&&px<W&&py>0&&py<H){
   markerPart.hidden=false
   markerPart.textContent=partName(selection.id)
   markerPart.style.left=clamp(px,90,W-90)+'px'
   markerPart.style.top=max(36,py)+'px'
  }
 }
 for(const o of loose.values())drawLoose(o,o===selection)
 for(const peer of net.players.values()){
  for(const o of peer.drops)drawLoose(o)
  drawPartner(peer)
 }
 bot(pos,false)
 drawMining()
 drawShots()
 ioBodies(lights)
 draw(dynamicMesh,upload(dynamicMesh,gl.DYNAMIC_DRAW))
 drawShields()
 ioHalos(lights)
 let marker=$('#marker');marker.hidden=true
 let [x,y,z]=project(add(enemy,UP,.05),tilt)

 const factor=focal/max(.001,eyeZ-z)
 if(life&&sees(enemy)&&(eyeZ<=z||Math.abs(x)*factor>W*.46||Math.abs((centerY()-.5)*H+(y-eyeY)*factor)>H*.42)){
 let a=Math.atan2(dot(relative(enemy),down),dot(relative(enemy),right))
 marker.hidden=false;marker.textContent='➤'
 Object.assign(marker.style,{left:W/2+R*cos(a)+'px',top:H/2+R*sin(a)+'px',transform:'translate(-50%,-50%) rotate('+a+'rad)',color:life?'#ff6357':'#83ffff'})
 }
 if(hit>1.15)scene.style.filter='sepia(1) saturate(4)';else scene.style.filter=''
}

let lastHUD=-Infinity
function render(){
 updateSight()
 if(gl){drawWorld()}else{
 g.fillStyle='#172625';g.fillRect(0,0,W,H)
 g.save();g.translate(W/2,Y)
 for(let j=-28;j<=28;j++)for(let i=-36;i<=36;i++){
  const p=snap(add(add(pos,right,i*.05),down,j*.05))
  if(Math.abs(p[0])>EDGE||Math.abs(p[1])>EDGE)continue
  g.fillStyle=wet(p)?'#307c92':'hsl(94 33% '+(40+p[2]*32)+'%)'
  g.globalAlpha=sees(p)?1:known(p)?.6:.22
  g.fillRect(i*.05*R,j*.05*R,R*.05+1,R*.05+1)
 }
 g.globalAlpha=1
 for(const o of nearby(pos,2)){
  if(!sees(o.p)&&!known(o.p))continue
  const [x,y]=project(o.p)
  oval(x*R,y*R,(o.radius||.026)*R,(o.radius||.026)*R,o.type==='tree'?'#205536':o.type==='rock'?'#859092':'cyan')
 }
 if(life&&sees(enemy)){const [x,y]=project(enemy);g.save();g.translate(x*R,y*R);robot(true);g.restore()}
 for(const b of shots){let [x,y]=project(b.p);oval(x*R,y*R,4,4,'#76ffff')}
 if(lampFade>.001){
  g.save();g.globalAlpha=lampFade*.6;g.rotate(Math.PI/2-heading)
  const beam=g.createLinearGradient(0,0,R,0)
  beam.addColorStop(0,'#ffeab67a');beam.addColorStop(1,'#ffeab600')
  poly(beam,0,-4,R,-R*.39,R,R*.39,0,4);g.restore()
 }
 for(const a of visibleIo()){const [x,y]=project(a.p);oval(x*R,y*R,6,6,'#95ffff')}
 g.translate(0,-height*R);robot(false);g.restore()
 g.fillStyle='rgba(8,18,54,'+(.52*(1-skyNow.light))+')';g.fillRect(0,0,W,H)

 }
 const reticle=$('#reticle')
 reticle.hidden=modal.open||(!precision&&!fire&&gl&&!$('#partFocus').hidden)||(!precision&&!fire&&hitFlash<=0&&!(gl&&started&&(gun()||mounts[slot]===4)))
 surface.style.cursor=locked()?'none':'pointer'
 if(!reticle.hidden){
  reticle.classList.toggle('dot',!precision&&hitFlash<=0)
  const gap=(precision?6:10)+kick*8+Math.hypot(vx,vy)*12
  reticle.classList.toggle('confirmed',hitFlash>0)
  reticle.style.setProperty('--gap',gap+'px')
  Object.assign(reticle.style,{left:mx+'px',top:my+'px',color:hitFlash>0?'#ffba76':time<coverUntil?'#ff6552':reload?'#ffcb68':precision?'#abffff':'white'})
 }
 const now=performance.now()
 if(now-lastHUD<50)return
 lastHUD=now
 drawRadar()
 $('#vitals').classList.toggle('critical',energy<=15)
 document.querySelectorAll('#vitals section').forEach((el,i)=>{let n=max(0,Math.ceil([hp,energy][i]));el.classList.toggle("low",n<=20);el.querySelector("strong").textContent=n+'%';el.querySelector('em').style.width=n+'%'})
 const lamp=$('#lamp'),on=headlights()
 lamp.style.color=on?'#ffe39c':'#a5b0ab'
 lamp.style.background=on?'#ffda731c':'transparent'
 lamp.setAttribute('aria-pressed',String(on))
 const contact=life&&sees(enemy)
 $('#solar').textContent=batteryIndex<0?'Sin panel':panels?skyNow.solar>0?'☀ +'+solarRate().toFixed(1)+'%/s':'Sin sol':'Q · Solar'
 if(ioRate)$('#solar').textContent='Io · +'+ioRate+'%/s'
 $('#status').textContent=hp<=20?'Crítico':contact?'Rival':''
 $('#status').style.color=hp<=20||contact?'#ff8769':''
 $('#clock').textContent=skyNow.text+' · '+skyNow.phase
 $('#goal').textContent='D'+(Math.floor((worldHours+1e-9)/24)+1)+' · '+Math.round(pos[2]*100)+' m'
 $('#tip').textContent=net.paused?pauseLabel():time<until?msg:energy<6?(skyNow.solar>0?'Q · Despliega los paneles al sol':'Sin sol · Tab para cambiar la batería'):desktop()&&!locked()?'Haz clic para jugar · Esc para pausar':!started?'Tab · Inventario     M · Mapa':wet(pos)?'Agua · Mayor consumo':''
 const active=gun(),id=mounts[slot]
 if(!fire&&started&&time>=until&&!net.paused){
  const target=held||nearestModule()
  if(target){
   const side=modules[target.id]?(slot?'derecha':'izquierda'):'batería'
   $('#tip').textContent=partName(target.id)+' · F Acoplar ('+side+') · '+(held?'X Soltar · R Girar':'X Atraer')
  }
 }
 $('#weapon').textContent=(shieldOn?'◇ ESCUDO · ':'')+(slot?'D · ':'I · ')+(modules[id]?.name||'Vacío')
 $('#stance').textContent=precision?'Precisión':ready>0?'Salto '+ready.toFixed(1)+' s':''
 const ammo=id===4?copper+' <small>Cu</small>':active?active.ammo+' <small>/ '+active.max+'</small>':id===3?'+25':id===2?'RADAR':'—'
 if($('#ammo').dataset.value!==ammo){$('#ammo').innerHTML=ammo;$('#ammo').dataset.value=ammo}
 $('#ammo').style.color=!active||active.ammo?'':'#ff8769'
 $('#reserve').textContent=id===4?miningHint():active?(reload?'Recargando…':active.reserve?'Reserva · '+active.reserve:'Sin reserva'):id<0?'Tab · Acoplar':'Clic · Usar'

}

function shieldField(p,axis,h,flash,side,rig){
 const base=frameAt(p,axis,legUnit)
 const body=chassis(rig,axis,(rig.bounce||0)+h/legUnit)
 const sign=side===0?1:-1
 const frame=(x,y,z)=>base(...body(sign*44+x,2+y,83+z))
 // Wrap the grid around a convex front with chamfered corners.
 function vertex(i,j){
  const u=i/20,v=j/10
  const z=v*2-1
  const a=(2*u-1)*(.68-.16*max(0,Math.abs(z)-.6)/.4)
  const radius=78-9*z*z
  const q=frame(radius*sin(a)+sign*11,radius*cos(a)-18,z*64)
  vertices.push(...q,0,0,1,u,v,flash?1:0)
 }
 for(let i=0;i<20;i++)for(let j=0;j<10;j++){
  vertex(i,j);vertex(i+1,j);vertex(i+1,j+1)
  vertex(i,j);vertex(i+1,j+1);vertex(i,j+1)
 }
}
function drawShields(){
 if(shieldOn)shieldField(pos,facing(pos,false),height,time<shieldFlash,mounts.indexOf(SHIELD),rigs[0])
 for(const peer of net.players.values()){
  if(peer.shield&&peer.hp>0&&peer.mounts.includes(SHIELD))
   shieldField(peer.p,[sin(peer.angle),cos(peer.angle),0],peer.height,peer.flash,peer.mounts.indexOf(SHIELD),peer.rig)
 }
 if(!vertices.length)return
 gl.uniform1f(loc('auraPass'),2)
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.depthMask(false)
 draw(dynamicMesh,upload(dynamicMesh,gl.DYNAMIC_DRAW))
 gl.depthMask(true);gl.disable(gl.BLEND);gl.uniform1f(loc('auraPass'),0)
}
