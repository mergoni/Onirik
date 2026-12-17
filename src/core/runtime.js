const $=s=>document.querySelector(s),c=$('canvas'),g=c.getContext('2d'),pi=Math.PI,{sin,cos,sqrt,max,min}=Math
let W,H,R,Y,renderScale=1
try{
 const stored=Number(localStorage.getItem('onirik.scale'))
 if([.65,.8,1].includes(stored))renderScale=stored
}catch{}
function displaySettings(page){
 const label=document.createElement('label'),select=document.createElement('select')
 label.textContent='Resolución 3D'
 for(const [factor,name] of [[1,'100% · Nítida'],[.8,'80% · Equilibrada'],[.65,'65% · Rendimiento']]){
  select.add(new Option(name,String(factor),false,renderScale===factor))
 }
 select.onchange=()=>{
  renderScale=Number(select.value)
  try{localStorage.setItem('onirik.scale',String(renderScale))}catch{}
  resize();render()
 }
 label.append(select);page.append(label)
}
function resize(){
 W=innerWidth;H=innerHeight;let d=min(devicePixelRatio,1.35)*renderScale
 c.width=W*d;c.height=H*d;c.style.width=W+'px';c.style.height=H+'px';g.setTransform(d,0,0,d,0,0)
 R=min(W*.45,H*.389);Y=H*.47
}
resize()
