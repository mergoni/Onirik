let program,dynamicMesh,vertices=[],zoom=zoomDefault
const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a]
const scale=(a,n)=>a.map(x=>x*n)
const colorCache=new Map()
function triangle(a,b,c,color){
 let n=cross(add(b,a,-1),add(c,a,-1))
 if(dot(n,n)<1e-18)return
 n=unit(n)
 let rgb=colorCache.get(color)
 if(!rgb){rgb=[color>>16&255,color>>8&255,color&255].map(x=>x/255);colorCache.set(color,rgb)}
 for(let p of [a,b,c])vertices.push(...p,...n,...rgb)
}
function quad(a,b,c,d,col){triangle(a,b,c,col);triangle(a,c,d,col)}
function frameAt(p,axis=[0,1,0],s=1){
 const u=unit(cross(axis,UP)),v=cross(UP,u)
 return (x,y,z)=>[p[0]+(u[0]*x+v[0]*y)*s,p[1]+(u[1]*x+v[1]*y)*s,p[2]+z*s]
}

function block(f,x,y,z,w,d,h,col){
 let ring=k=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>f(x+i*w/2,y+j*d/2,z+k*h/2))
 let a=ring(-1),b=ring(1)
 quad(...a.reverse(),col);a.reverse();quad(...b,col)
 for(let i=0;i<4;i++){let j=(i+1)%4;quad(a[i],a[j],b[j],b[i],col)}
}
function tube(f,z,h,r,t,col,n=8){
 let at=(i,a,b)=>f(a*cos(2*pi*i/n),a*sin(2*pi*i/n),b)
 for(let i=0;i<n;i++){
 let a=at(i,r,z),b=at(i+1,r,z),c=at(i+1,t,z+h),d=at(i,t,z+h)
 quad(a,b,c,d,col);triangle(f(0,0,z+h),d,c,col)
 }
}
