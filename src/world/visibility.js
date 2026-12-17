// Polar visibility buffer and a persistent terrain exploration atlas.
const rays=512,visibility=new Float32Array(rays),polar=new Uint8Array(rays)
const atlas=new Uint8Array(512*512),tau=2*pi
let lastFog=-1,lastAngle=99,lastDay=false,atlasDirty=false
const rayIndex=a=>Math.floor((a/tau+1.5)*rays)%rays
const mapIndex=v=>clamp(Math.floor((v+EDGE)*512/12),0,511)
function known(p){return atlas[mapIndex(p[1])*512+mapIndex(p[0])]>0}

function sees(p){
 const d=dist(pos,p)
 if(d<.145)return true
 return d<visibility[rayIndex(Math.atan2(dot(relative(p),right),dot(relative(p),down)))]-.012
}
function updateSight(force=false){
 if(!force&&time-lastFog<.032&&Math.abs(heading-lastAngle)<.018&&day()===lastDay)return
 lastFog=time;lastAngle=heading;lastDay=day()
 const radius=.98+.70*skyNow.light
 for(let i=0;i<rays;i++){
  const facing=cos((i+.5)*tau/rays-pi-heading)
  const t=min(1,max(0,(facing+.56)/.51))
  visibility[i]=.375+(radius-.375)*t*t*(3-2*t)
 }
 for(const o of nearby(pos,radius+.1)){
  if(dist(pos,o.p)>radius+.1)continue

  if(o.kind==='stump')continue
   const r=o.size*(o.type==='tree'?.034:.044),d=dist(pos,o.p)
  if(d<r+.045)continue
  const a=Math.atan2(dot(relative(o.p),right),dot(relative(o.p),down)),i=rayIndex(a)
  const w=Math.ceil(Math.asin(r/d)*rays/tau)
  for(let j=-w;j<=w;j++){
   const k=(i+j+rays)%rays
   visibility[k]=min(visibility[k],max(.205,d+r*.86))
  }
 }
 // A ridge conceals lower ground beyond its crest.
 const eyeHeight=pos[2]+.105+height
 for(let i=0;i<rays;i++){
  const a=(i+.5)*tau/rays-pi,s=sin(a),c=cos(a)
  const dx=right[0]*s+down[0]*c,dy=right[1]*s+down[1]*c
  let horizon=-Infinity
  for(let d=.10;d<visibility[i];d+=.055){
   const h=groundZ(pos[0]+dx*d,pos[1]+dy*d)-eyeHeight
   if(d>.24&&h+.065<horizon*d){visibility[i]=d;break}
   horizon=max(horizon,h/d)
  }
 }
 for(let i=0;i<rays;i++)polar[i]=Math.round(visibility[i]*255/1.75)
 sightDirty=true
 const cx=mapIndex(pos[0]),cy=mapIndex(pos[1]),span=Math.ceil(radius*512/12)
 for(let y=max(0,cy-span);y<=min(511,cy+span);y++)for(let x=max(0,cx-span);x<=min(511,cx+span);x++){
  const k=y*512+x
  if(!atlas[k]&&sees([(x+.5)*12/512-6,(y+.5)*12/512-6,0])){atlas[k]=255;atlasDirty=true}
 }
}

let sightTex,memoryTex,sightDirty=true
function fogTexture(index,w,h,bytes,name){
 const tex=gl.createTexture()
 gl.activeTexture(gl.TEXTURE0+index);gl.bindTexture(gl.TEXTURE_2D,tex)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,index?gl.CLAMP_TO_EDGE:gl.REPEAT)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
 for(const key of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,key,gl.LINEAR)
 gl.texImage2D(gl.TEXTURE_2D,0,gl.LUMINANCE,w,h,0,gl.LUMINANCE,gl.UNSIGNED_BYTE,bytes)
 gl.uniform1i(loc(name),index)
 return tex
}
function applyFog(){
 gl.uniform3fv(loc('east'),right);gl.uniform3fv(loc('south'),down);gl.uniform3fv(loc('upward'),pos)
 if(atlasDirty){
  gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,memoryTex)
  gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,512,512,gl.LUMINANCE,gl.UNSIGNED_BYTE,atlas)
  atlasDirty=false
 }
 if(!sightDirty)return
 sightDirty=false
 gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,sightTex)
 gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,rays,1,gl.LUMINANCE,gl.UNSIGNED_BYTE,polar)
}
