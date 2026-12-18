const veins=[]
let copper=0,activeVein=-1,nextDrill=0
function addVein(rock){
 const p=add(rock.p,UP,rock.height-.003)
 veins.push({id:veins.length,p,rock,left:8,progress:0})
}
// The clearing next to the workshop is reserved during forest generation.
const sampleRock={p:point(.38,-.29),type:'rock',kind:'rock',size:1,tint:.42,height:.096,radius:.046}
const sampleCell=cell(.38,-.29)
if(!bins.has(sampleCell))bins.set(sampleCell,[])
bins.get(sampleCell).push(sampleRock)
addVein(sampleRock)
for(const objects of chunks.values()){
 for(const rock of objects)if(rock.type==='rock'&&rock.tint>.42)addVein(rock)
}
function pickVein(eye,ray,limit){
 let result=null
 const length2=dot(ray,ray)
 for(const vein of veins){
  if(!vein.left||dist(pos,vein.p)>1.3||!sees(vein.p))continue
  const delta=add(vein.p,eye,-1)
  const depth=dot(delta,ray)/length2
  if(depth<=.03||depth>limit)continue
  const offset=add(delta,ray,-depth)
  if(dot(offset,offset)>.045**2)continue
  result={id:vein.id,depth}
  limit=depth
 }
 return result
}
function miningClear(start,v){
 const delta=add(v.p,start,-1),length=magnitude(delta)
 if(length>1.2)return false
 for(let d=.02;d<length;d+=.018){
  const p=add(start,delta,d/length)
  if(p[2]<groundZ(p[0],p[1]))return false
  if(nearby(p,.1).some(o=>o!==v.rock&&dist(p,o.p)<o.radius&&p[2]<o.p[2]+o.height))return false
 }
 return true
}
function extract(v,dt){
 if(!v.left)return
 v.progress+=dt/.55
 if(v.progress>=1){
  v.progress-=1
  v.left--;copper++
  if(!v.left)v.progress=0
  cue('dock',v.p,.45)
 }
}
function updateMining(dt){
 activeVein=-1
 if(fire&&mounts[slot]===4&&!depleted&&energy>0&&!held){
  const v=veins[aim().vein?.id]
  if(v&&miningClear(turretFrame()(0,55,116),v)){
   activeVein=v.id
   energy=max(0,energy-dt*.65)
   if(time>=nextDrill){cue('arc',null,.11);nextDrill=time+.19}
   if(!coop||hostMode)extract(v,dt)
  }
 }
 if(coop&&hostMode)for(const peer of net.players.values()){
  const v=veins[peer.mining]
  if(v&&Number.isInteger(peer.mining)&&peer.mounts.includes(4)&&peer.energy>0&&peer.hp>0&&miningClear(add(peer.p,UP,.078+peer.height),v))extract(v,dt)
 }
}
function miningHint(){
 const v=veins[aim().vein?.id]
 if(!v)return 'Apunta a los cristales de cobre'
 if(!miningClear(turretFrame()(0,55,116),v))return 'Acércate o despeja la trayectoria'
 return v.left+' Cu · '+(activeVein===v.id?Math.floor(v.progress*100)+' %':'Mantén clic izquierdo')
}
function miningTool(f){
 block(f,0,10,116,22,34,20,0x374351)
 block(f,0,26,116,19,21,17,0xe78d32)
 for(const k of [-1,1])block(f,k*8,41,116,6,24,12,0x273337)
 block(f,0,44,116,10,20,9,0xffce68)
}
function miningBeam(start,v){
 if(!v||!v.left)return
 branch(frameAt([0,0,0]),start,v.p,.002,.004,0xffdc76,6)
 const f=frameAt(v.p)
 for(let j=0;j<9;j++){
  const t=(time*3+j*.37)%1
  block(f,.05*t*cos(j*7),.05*t*sin(j*7),.12*t-.13*t*t,.004,.004,.004,0xffab36)
 }
}
function drawMining(){

 for(const v of veins){
  if(!v.left||dist(v.p,pos)>2.6||!sees(v.p))continue
  const f=frameAt(v.p)
  for(let i=0;i<Math.ceil(v.left/2);i++){
   const a=i*2.4,r=i?.027:0
   const crystal=(x,y,z)=>f(x+r*cos(a),y+r*sin(a),z)
   tube(crystal,-.034,.055,.018,.014,0xcf682b,5)
   tube(crystal,.021,.018,.014,0,0xffce65,5)
  }
 }
 if(activeVein>=0&&fire&&mounts[slot]===4)miningBeam(turretFrame()(0,55,116),veins[activeVein])
 for(const peer of net.players.values())if(Number.isInteger(peer.mining)&&peer.mining>=0)miningBeam(add(peer.p,UP,.078+peer.height),veins[peer.mining])
}
