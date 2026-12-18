const WORLD=1,UP=[0,0,1],EDGE=6,STEP=1/16,N=192
let seed=91
const rand=()=> (seed=seed*16807%2147483647)/2147483647

const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],unit=a=>{let l=sqrt(dot(a,a))||1;return [a[0]/l,a[1]/l,a[2]/l]},dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
const clamp=(x,l,h)=>min(h,max(l,x))
const heights=new Float32Array((N+1)**2)
function elevation(x,y){
 const hill=(u,v,r)=>Math.exp(-((x-u)**2+(y-v)**2)/(r*r))
 return .09*sin(2*x)*cos(1.6*y)+.047*sin(3*y+.6*x)+.014*cos(5*x+4*y)+.39*hill(1.45,-1.15,1.05)+.52*hill(-2.8,2.5,1.55)+.42*hill(3.6,3.8,1.2)-.29*hill(-1.48,-.74,.67)-.34*hill(2.45,1.56,.8)-.29*hill(-3.9,-3.65,1.1)
}
for(let j=0;j<=N;j++)for(let i=0;i<=N;i++)heights[j*(N+1)+i]=elevation(i*STEP-EDGE,j*STEP-EDGE)
// A level foundation with a gradual transition back into the valley.
const deckZ=heights[N/2*(N+1)+N/2]
const deckDistance=(x,y)=>Math.max(Math.abs(x)-.28,Math.abs(y+.22)-.099)
for(let j=0;j<=N;j++)for(let i=0;i<=N;i++){
 const t=clamp((deckDistance(i*STEP-EDGE,j*STEP-EDGE)-STEP)/.18,0,1)
 const index=j*(N+1)+i
 heights[index]=deckZ+(heights[index]-deckZ)*t*t*(3-2*t)
}
// Use the same diagonal as the terrain mesh for the walkable surface.
function groundZ(x,y){
 let u=clamp((x+EDGE)/STEP,0,N-.00001),v=clamp((y+EDGE)/STEP,0,N-.00001)
 const i=u|0,j=v|0,k=i+j*(N+1),a=heights[k],b=heights[k+1],c=heights[k+N+2],d=heights[k+N+1]
 u-=i;v-=j
 return max(-.135,a+(u>v?u*(b-a)+v*(c-b):v*(d-a)+u*(c-d)))
}
const point=(x,y)=>[x,y,groundZ(x,y)],snap=p=>point(p[0],p[1]),wet=p=>p[2]<=-.13499
let right=[1,0,0],down=[0,1,0],pos=point(0,0)
let enemy=point(0,0),hp=100,energy=76,panels=false,wing=0,time=0,level=0,life=100,height=0,v=0,cool=0,hit=0,msg='',until=0,walking=false,started=false
let respawnDelay=0
const bins=new Map(),chunks=new Map()
function cell(x,y){return Math.floor(x*4)*100+Math.floor(y*4)}
function nearby(p,r){
 let out=[]
 for(let i=Math.floor((p[0]-r)*4);i<=Math.floor((p[0]+r)*4);i++)
 for(let j=Math.floor((p[1]-r)*4);j<=Math.floor((p[1]+r)*4);j++){
  const b=bins.get(i*100+j);if(b)out.push(...b)
 }
 return out
}
function solid(p,r=.045){
 return Math.abs(p[0])>EDGE-r||Math.abs(p[1])>EDGE-r||nearby(p,r+.09).some(o=>dist(p,o.p)<o.radius+r)
}
function plant(x,y,type='tree',dense=false){
 const p=point(x,y),size=.78+rand()*.78
 if(wet(p)||dist(pos,p)<.42||Math.hypot(p[0]-.38,p[1]+.29)<.22||solid(p,dense?.041:.075))return
 const o={p,type,size,tint:rand(),radius:size*(type==='tree'?.029:.043)},id=cell(x,y)
 o.kind=type==='rock'?'rock':o.tint<.59?'fir':o.tint<.89?'broad':o.tint<.95?'snag':'stump'
 o.height=size*({rock:.073+.055*o.tint,fir:o.tint<.28?.50:.36,broad:.36,snag:.26,stump:.053})[o.kind]
 if(!bins.has(id))bins.set(id,[])
 bins.get(id).push(o)
 const key=Math.floor(x)*20+Math.floor(y)
 if(!chunks.has(key))chunks.set(key,[])
 chunks.get(key).push(o)
}
for(let [x,y,r] of [[-.78,.08,.42],[.88,.5,.49],[-.54,-1.1,.5],[1.45,-.99,.62],[-1.6,1.23,.77],...Array.from({length:38},()=>[rand()*11-5.5,rand()*11-5.5,.5+rand()*.82])]){
 for(let i=0;i<r*r*130;i++){
  let a=rand()*2*pi,d=r*sqrt(rand()),u=x+d*cos(a),v=y+d*sin(a)
  if(Math.abs(v-.19*sin(u*2))>.12&&Math.abs(u-.21*sin(v*2))>.13)plant(u,v)
 }
}
// Continuous tree lines with traversable gaps.
for(let i=-32;i<=32;i++)if(Math.abs(i)>2&&Math.abs(i-19)>2)plant(i*.112,1.87+.15*sin(i*.33),'tree',true)
for(let i=0;i<380;i++)plant(rand()*11.8-5.9,rand()*11.8-5.9,rand()<.6?'rock':'tree')
function slide(p,x,y){
 const q=[p[0]+x,p[1]+y,0],r=.045
 for(let pass=0;pass<3;pass++){
  for(const o of nearby(q,.14)){
   const d=dist(q,o.p),overlap=o.radius+r-d
   if(overlap>0&&d>0){q[0]+=(q[0]-o.p[0])*overlap/d;q[1]+=(q[1]-o.p[1])*overlap/d}
  }
  q[0]=clamp(q[0],-EDGE+r,EDGE-r);q[1]=clamp(q[1],-EDGE+r,EDGE-r)
  if(!solid(q,r-.00001))return snap(q)
 }
 return p
}
function move(x,y,s){
 pos=slide(pos,(right[0]*x+down[0]*y)*s,(right[1]*x+down[1]*y)*s)
}
const relative=p=>add(p,pos,-1)
function project(p,angle=0){
 const q=relative(p),y=dot(q,down)
 return [dot(q,right),y*cos(angle)+q[2]*sin(angle),q[2]*cos(angle)-y*sin(angle)]
}
