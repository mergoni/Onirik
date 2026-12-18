const keys=new Set(),modal=$('dialog')
const guns=[{name:'Pulso',ammo:12,max:12,reserve:24,delay:.19,power:22,reach:.68},{name:'Arco · Lanzagranadas',ammo:5,max:5,reserve:10,delay:.82,power:48,reach:1.65}]
let slot=0,reload=0,ready=0,vx=0,vy=0,mx=W/2,my=H/2,goalX=mx,goalY=my,precision=false,fire=false,heading=Math.PI,screenName=''
const gun=()=>guns[mounts[slot]]
const lensPixels=()=>H/(2*Math.tan(fov*pi/360))
const focalSize=()=>lensPixels()/cameraDistance

let sensitivity=1,smoothing=95
try{
 const cfg=JSON.parse(localStorage.getItem('onirik.aim')||'{}')
 if(cfg.s>=.4&&cfg.s<=2)sensitivity=+cfg.s
 if(cfg.t>=0&&cfg.t<=280)smoothing=+cfg.t
}catch{}
function sliders(body){
 for(const [name,value,low,high,step] of [['Sensibilidad',sensitivity,.4,2,.05],['Suavizado del cuerpo',smoothing,0,280,5]]){
 let label=document.createElement('label'),input=document.createElement('input'),out=document.createElement('output')
 label.textContent=name;input.type='range';input.min=low;input.max=high;input.step=step;input.value=value
 function update(){
 if(low){sensitivity=+input.value;out.textContent=Math.round(sensitivity*100)+'%'}
 else{smoothing=+input.value;out.textContent=smoothing+' ms'}
 }
 input.oninput=()=>{update();try{localStorage.setItem('onirik.aim',JSON.stringify({s:sensitivity,t:smoothing}))}catch{}}
 label.append(out,input);body.append(label);update()
 }
}
// Intersect the perspective ray with the height field. The local
// tangent components give the heading independently of camera foreshortening.
function aim(){
 const angle=gl?tilt:0,F=gl?focalSize():R,cy=gl?H*centerY():Y
 const px=mx-W/2,py=my-cy,sy=sin(angle),cz=cos(angle)
 let target=null,vein=null
 let x=px/F,t=py/F,limited=false
 if(gl){
  const u=x/cameraDistance,v=t/cameraDistance
  const eye=add(add(add(pos,right,-shoulderOffset()),down,-cameraDistance*sy),UP,cameraDistance*cz)
  const ray=add(add(scale(right,u),down,v*cz+sy),UP,v*sy-cz)
  const sample=d=>{
   const a=d*u-shoulderOffset(),b= -cameraDistance*sy+d*(v*cz+sy)
   return cameraDistance*cz+d*(v*sy-cz)+pos[2]-groundZ(pos[0]+right[0]*a+down[0]*b,pos[1]+right[1]*a+down[1]*b)
  }
  let lo=.02,hi=.07
  while(hi<4.5&&sample(hi)>0){lo=hi;hi+=.05}
  if(hi>=4.5)limited=true
  for(let i=0;i<13;i++){let mid=(lo+hi)/2;if(sample(mid)>0)lo=mid;else hi=mid}
  x=hi*u-shoulderOffset();t=-cameraDistance*sy+hi*(v*cz+sy)
  // Converge only on a direct intersection with the same sphere used by fly().
  let depth=hi
  if(life&&mounts[slot]===0){
   const offset=add(add(enemy,UP,.055),eye,-1)
   const along=dot(offset,ray)/dot(ray,ray)
   const closest=add(offset,ray,-along)
   const chord=hitRadius(mounts[slot]===1)**2-dot(closest,closest)
   if(chord>=0&&along>cameraDistance*.65){
    depth=min(depth,along-Math.sqrt(chord/dot(ray,ray)))
   }
  }
  if(mounts[slot]===4){
   vein=pickVein(eye,ray,depth)
   if(vein)depth=vein.depth
  }
  target=add(eye,ray,depth)

 }
 const ground=snap(add(add(pos,right,x),down,t))
 limited=limited||Math.abs(ground[0])>EDGE||Math.abs(ground[1])>EDGE
 const offset=relative(target||ground)
 const side=dot(offset,right),forward=dot(offset,down)
 const angleToCursor=Math.hypot(side,forward)<.012?heading:Math.atan2(side,forward)
 return {ground,vein,target:target||ground,angleToCursor,x:px,y:py,cy,limited}
}
