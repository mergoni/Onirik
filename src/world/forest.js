const tiles=[]
// Index the rendered faces once per sector, including lazy meadow geometry.
const footCells=new Map()
const indexedMeadows=new Set()
function indexSupports(start,material){
 for(let i=start;i<vertices.length;i+=27){
  const [x,y,z]=vertices.slice(i,i+3)
  const dx=vertices[i+9]-x,dy=vertices[i+10]-y,dz=vertices[i+11]-z
  const ex=vertices[i+18]-x,ey=vertices[i+19]-y,ez=vertices[i+20]-z
  const det=dx*ey-dy*ex
  if(Math.abs(det)<1e-9)continue
  const face={x,y,z,dz,ez,ux:ey/det,uy:-ex/det,vx:-dy/det,vy:dx/det,material}
  const left=Math.floor(Math.min(x,x+dx,x+ex)*16),right=Math.floor(Math.max(x,x+dx,x+ex)*16)
  const top=Math.floor(Math.min(y,y+dy,y+ey)*16),bottom=Math.floor(Math.max(y,y+dy,y+ey)*16)
  for(let a=left;a<=right;a++)for(let b=top;b<=bottom;b++){
   const key=a*512+b
   if(!footCells.has(key))footCells.set(key,[])
   footCells.get(key).push(face)
  }
 }
}
function footSupport(x,y){
 const result=[x,y,groundZ(x,y)]
 const faces=footCells.get(Math.floor(x*16)*512+Math.floor(y*16))
 if(!faces)return result
 for(const f of faces){
  const u=(x-f.x)*f.ux+(y-f.y)*f.uy,v=(x-f.x)*f.vx+(y-f.y)*f.vy
  if(u<0||v<0||u+v>1)continue
  const z=f.z+u*f.dz+v*f.ez
  if(z>result[2]){result[2]=z;result.material=f.material}
 }
 return result
}
function foothold(center,q){
 const support=footSupport(q[0],q[1])
 if(!support.material||support[2]-center[2]<.027)return support
 // Keep the ankle below the hip when the face is too high to step onto.
 for(let i=1;i<=12;i++){
  const t=i/16
  const candidate=footSupport(q[0]+(center[0]-q[0])*t,q[1]+(center[1]-q[1])*t)
  if(!candidate.material||candidate[2]-center[2]<.024)return candidate
 }
 return snap(center)
}
// Separate deterministic scenery stream. Drawing extra detail never changes enemy spawns.
function groveRandom(x,y){
 let state=(Math.imul(x+37,198491317)^Math.imul(y+81,6542989))>>>0
 return ()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296}
}
function branch(f,a,b,r,end,color,n=5){
 const delta=add(b,a,-1),axis=unit(delta)
 const side=unit(cross(axis,Math.abs(axis[2])>.92?[0,1,0]:UP)),other=cross(axis,side)
 const local=(x,y,z)=>f(a[0]+side[0]*x+other[0]*y+axis[0]*z,a[1]+side[1]*x+other[1]*y+axis[1]*z,a[2]+side[2]*x+other[2]*y+axis[2]*z)
 tube(local,0,magnitude(delta),r,end,color,n)
 return local
}
function crag(f,x,y,z,w,d,h,colors,rng){
 const n=6,phase=rng()*pi,skew=(rng()-.5)*.56
 let prev
 for(let k=0;k<3;k++){
  const ring=[]
  for(let i=0;i<n;i++){
   const a=phase+i*tau/n+k*.26,r=[.76,1,.68][k]*(.84+.25*rng())
   ring.push(f(x+w*(r*cos(a)+skew*(k-1)),y+d*r*sin(a),z+h*([-.82,-.08,.65][k]+.23*rng())))
  }
  if(prev)for(let i=0;i<n;i++){
   const j=(i+1)%n
   triangle(prev[i],prev[j],ring[i],colors[k-1]);triangle(ring[i],prev[j],ring[j],colors[k-1])
  }
  prev=ring
 }
 const tip=f(x+skew*w,y,z+h)
 for(let i=0;i<n;i++)triangle(prev[i],prev[(i+1)%n],tip,colors[2])
}
function firTier(f,z,r,h,col,phase){
 const top=f(0,0,z+h),ring=[]
 for(let i=0;i<12;i++){
  const a=phase+tau*i/12,w=i%2?r*.68:r
  ring.push(f(w*cos(a),w*sin(a),z+(i%2?.013:-.006)+.005*sin(a*3)))
 }
 for(let i=0;i<12;i++)triangle(ring[i],ring[(i+1)%12],top,col)
}
function forestModel(o,rng){
 const f=frameAt(o.p,[cos(o.tint*37),sin(o.tint*37),0],o.size)
 const bark=0x614437,wood=0xc99156
 if(o.type==='rock'){
  const stone=o.tint>.45?[0x424e58,0x778087,0xb5b2a5]:[0x505660,0x858789,0xcabfae]
  crag(f,0,0,.021,.056,.049,.049+.055*o.tint,stone,rng)
  if(o.tint>.58)crag(f,.036,-.023,.009,.031,.032,.036,stone,rng)
  return
 }
 if(o.kind==='stump'){
  tube(f,-.025,.075,.037,.026,bark,8);tube(f,.05,.002,.022,.022,wood,8)
  tube(f,.052,.001,.013,.013,0xab7041,7)
  for(let i=0;i<3;i++)branch(f,[0,0,.03],[.052*cos(i*2),.052*sin(i*2),-.009],.014,.006,bark)
  return
 }
 if(o.kind==='snag'){
  branch(f,[0,0,-.028],[.014,0,.144],.025,.014,bark)
  branch(f,[.014,0,.14],[-.025,.01,.262],.015,.005,0x77523d)
  for(let i=0;i<5;i++){
   const a=i*2.4,z=.069+.024*i,b=[cos(a)*.066,sin(a)*.066,z+.044]
   branch(f,[.007,0,z],b,.009,.004,bark,4)
   branch(f,b,[b[0]*1.21,b[1]*1.21,b[2]+.046],.004,.001,bark,4)
  }
  return
 }
 if(o.kind==='broad'){
  tube(f,-.03,.19,.027,.013,bark,7)
  const leaves=o.tint>.76?[0x326139,0x63953e,0x98bb4c]:[0x356939,0x77a83f,0xb3cf56]
  for(let i=0;i<3;i++){
   const a=i*2.1,x=.058*cos(a),y=.058*sin(a),z=.18+.036*i
   branch(f,[0,0,.098],[x,y,z],.013,.008,bark,5)
   crag(f,x,y,z,.082,.077,.074,leaves,rng)
  }
  crag(f,0,0,.285,.092,.088,.075,leaves,rng)
  return
 }
 const tall=o.tint<.28,h=tall?.46:.34
 tube(f,-.039,h*.89,.026,.007,0x563b30,7)
 const colors=tall?[0x123f36,0x19523f,0x216247,0x34774f,0x508c53]:[0x244e32,0x356b38,0x4c853e,0x699c42,0x91b84e]
 for(let i=0;i<5;i++){
  const z=h*(tall?.33:.19)+h*(tall?.118:.145)*i
  firTier(f,z,(tall?.105:.095)-i*.013,h*.29,colors[i],o.tint*25+i*.85)
 }
}
function meadow(x,y,rng){
 const key=x*20+y,register=!indexedMeadows.has(key)
 indexedMeadows.add(key)
 const stones=[0x535c60,0x808689,0xb9b4a4]
 for(let i=0;i<295;i++){
  const px=x+rng(),py=y+rng(),p=point(px,py)
  if(wet(p)||deckDistance(px,py)<.012)continue
  const damp=p[2]<-.105
  const patch=.5+.24*sin(15*px+sin(py*9))+.24*cos(18*py+px*7)
  if(i<5&&!damp&&Math.hypot(px,py)>.33){
   const f=frameAt(p)
   const first=vertices.length
   crag(f,0,0,.003,.012,.009,.009,stones,rng)
   if(register)indexSupports(first,'stone')
   continue
  }
  if(i===6&&!damp&&Math.hypot(px,py)>.46&&!solid(p,.10)){
   const f=frameAt(p),a=tau*rng(),dx=.081*cos(a),dy=.081*sin(a)
   const za=groundZ(px-dx,py-dy)-p[2]+.012,zb=groundZ(px+dx,py+dy)-p[2]+.012
   const start=[-dx,-dy,za],end=[dx,dy,zb]
   const first=vertices.length
   branch(f,start,end,.018,.016,0x68422d,7)
   const ext=scale(unit(add(end,start,-1)),.001)
   branch(f,end,add(end,ext),.013,.013,0xd8a262,7)
   branch(f,start,add(start,ext,-1),.015,.015,0xc38a4b,7)
   branch(f,[0,0,(za+zb)*.5],[dy*.33,-dx*.33,(za+zb)*.5+.024],.006,.003,0x65402d)
   if(register)indexSupports(first,'wood')
   continue
  }
  if(patch<.19&&rng()<.77)continue
  const size=(.009+.021*patch)*(.6+.68*rng())*(damp?1.7:1)
  const green=damp?0x66854b:patch>.66?0x82b74d:rng()<.5?0x55973f:0x98c854
  for(let j=0;j<6;j++){
   const a=j*2.4+px*23,b=.019*rng(),cx=px+cos(a)*b,cy=py+sin(a)*b
   const w=.003+.002*rng(),sx=sin(a)*w,sy=cos(a)*w,z=groundZ(cx,cy)-.002
   triangle([cx-sx,cy+sy,z],[cx+sx,cy-sy,z],[cx+.009*cos(a),cy+.009*sin(a),z+size*(.65+.5*rng())],green)
   // Mark only blade tips for the vertex wind pass.
   vertices[vertices.length-3]*=-1
  }
 }
}
function testPlatform(){
 const f=frameAt([0,-.22,deckZ])
 block(f,0,0,-.012,.56,.198,.025,0x253337)
 for(const sign of [-1,1]){
  block(f,0,sign*.094,.0015,.55,.005,.002,0x73868a)
  for(let i=-2;i<=2;i++)block(f,i*.11,sign*.094,.003,.035,.004,.002,0xffb759)
 }
 const accents=[0x5de4dd,0x63bbff,0xffb342,0xff8065,0xffbc52]
 testBays.forEach(({x},i)=>{
  block(f,x,0,.001,.105,.174,.002,0x425255)
  block(f,x,0,.002,.10,.112,.002,0x233136)
  for(const sign of [-1,1]){
   block(f,x+sign*.048,0,.003,.002,.11,.001,0x637879)
   block(f,x,sign*.056,.003,.098,.002,.001,0x637879)
  }
  block(f,x,.07,.003,.061,.004,.002,accents[i])
 })
}
function landscape(){
 footCells.clear();indexedMeadows.clear()
 for(let y=-EDGE;y<EDGE;y++)for(let x=-EDGE;x<EDGE;x++){
  const rng=groveRandom(x,y)
  for(let j=0;j<16;j++)for(let i=0;i<16;i++){
   const a=x+i*STEP,b=y+j*STEP
   quad(point(a,b),point(a+STEP,b),point(a+STEP,b+STEP),point(a,b+STEP),0x8ccc68)
  }
  if(x===0&&y===-1)testPlatform()
  const firstObject=vertices.length/9
  if(x===0&&y===-1){
   const start=vertices.length
   forestModel(sampleRock,groveRandom(0,-1))
   indexSupports(start,'stone')
  }
  for(const o of chunks.get(x*20+y)||[]){
   const start=vertices.length
   forestModel(o,rng)
   if(o.type==='rock')indexSupports(start,'stone')
   // Encode standing trees separately from grass tips and rock geometry.
   if(o.type==='tree'){
    for(let i=start+8;i<vertices.length;i+=9)vertices[i]=-1-vertices[i]
   }
  }
  const buffer=gl.createBuffer(),count=upload(buffer,gl.STATIC_DRAW)
  tiles.push({x,y,buffer,count,firstObject,grass:null,center:point(x+.5,y+.5)})
 }
}
// Conservative bounding spheres keep sectors that intersect the camera frustum.
function drawTerrain(focal){
 const sx=W*.5/focal,sy=H*centerY()/focal
 for(const tile of tiles){
  if(tile.grass&&dist(tile.center,pos)>3.6){gl.deleteBuffer(tile.grass);tile.grass=null}
  const [x,y,z]=project(tile.center,tilt),d=cameraDistance-z,r=1.22
  if(d+r<0||d-r>5.4||Math.abs(x)>d*sx+r*Math.hypot(1,sx)||Math.abs(y)>d*sy+r*Math.hypot(1,sy))continue
  draw(tile.buffer,tile.count)
  if(dist(tile.center,pos)<2.45){
   if(!tile.grass){
    const saved=vertices;vertices=[]
    meadow(tile.x,tile.y,groveRandom(tile.x,tile.y))
    tile.grass=gl.createBuffer()
    tile.blades=upload(tile.grass,gl.STATIC_DRAW)
    vertices=saved
   }
   draw(tile.grass,tile.blades)
  }
 }
}
