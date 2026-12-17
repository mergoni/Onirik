// Additive camera-facing halo with depth testing; the opaque sphere sits in the world.
function visibleIo(){
 return (coop&&!hostMode?ioRemote:ioColony).filter(a=>a.glow>.025&&dist(a.p,pos)<1.65&&sees(a.p))
}
function ioLight(list){
 let closest=null
 for(const a of list)if(!closest||dist(a.p,pos)<dist(closest.p,pos))closest=a
 if(closest)gl.uniform4f(loc('ioSource'),...closest.p,closest.glow)
 else gl.uniform4f(loc('ioSource'),0,0,0,0)
}
function ioBodies(list){
 for(const a of list){
  const f=frameAt(a.p),r=.012*(.86+.14*sin(time*3+a.phase))*min(1,a.glow*4)
  for(let i=-3;i<3;i++){
   const b=i*pi/6,e=b+pi/6
   tube(f,r*sin(b),r*(sin(e)-sin(b)),r*cos(b),r*cos(e),0x59ffff,12)
  }
  for(let j=0;j<4;j++){
   const ang=time*(1.3+j*.21)+a.phase+j*1.57
   block(f,.021*cos(ang),.021*sin(ang),.014*sin(ang*1.72),.002,.002,.002,0x59ffff)
  }
  if(a.recipient>=0){
   const receiver=a.recipient===net.self?pos:net.players.get(a.recipient)?.p
   if(!receiver)continue
   const end=add(receiver,UP,.078)
   for(let j=0;j<9;j++){
    const t=(j/9+time*.83)%1
    const q=add(a.p,add(end,a.p,-1),t)
    q[2]+=.026*sin(t*pi)
    block(frameAt(q),0,0,0,.003,.003,.003,0x59ffff)
   }
  }
 }
}
function ioHalos(list){
 if(!list.length)return
 const up=add(scale(down,-cos(tilt)),UP,-sin(tilt))
 for(const a of list){
  const strength=a.glow*(.9+.1*sin(time*3+a.phase))
  for(const [x,y] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]){
   const p=add(add(a.p,right,x*.067),up,y*.067)
   vertices.push(...p,0,0,1,(1+x)/2,(1+y)/2,strength)
  }
 }
 gl.uniform1f(loc('auraPass'),1)
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.depthMask(false)
 draw(dynamicMesh,upload(dynamicMesh,gl.DYNAMIC_DRAW))
 gl.depthMask(true);gl.disable(gl.BLEND);gl.uniform1f(loc('auraPass'),0)
}
