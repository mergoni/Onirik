// North-up local map. Repaint at 10 Hz, independently of scene rendering.
const mini=$('#mini').getContext('2d')
let radarTime=-Infinity
function drawRadar(){
 const now=performance.now()
 if(now-radarTime<100)return
 radarTime=now
 const m=mini,scale=83
 m.save();m.translate(124,124)
 m.fillStyle='#101c21';m.fillRect(-124,-124,248,248)
 const xx=p=>(p[0]-pos[0])*scale,yy=p=>(p[1]-pos[1])*scale
 for(let j=-21;j<=21;j++)for(let i=-21;i<=21;i++){
  const x=pos[0]+i*6/scale,y=pos[1]+j*6/scale
  if(Math.abs(x)>EDGE||Math.abs(y)>EDGE||!known([x,y]))continue
  const z=groundZ(x,y)
  m.fillStyle=z<=-.1349?'#398997':z>.16?'#978969':z>.03?'#697959':'#53694e'
  m.fillRect(i*6-3,j*6-3,6,6)
 }
 function dotAt(p,r,color){
  m.fillStyle=color;m.beginPath();m.arc(xx(p),yy(p),r,0,tau);m.fill()
 }
 for(const o of nearby(pos,1.52))if(known(o.p))dotAt(o.p,o.type==='tree'?4:3,o.type==='tree'?'#294a37':'#999989')
 m.strokeStyle='#ffffff25';m.lineWidth=1.5;m.beginPath();m.arc(0,0,76,0,tau);m.stroke()
 const view=Math.atan2(-down[1],-down[0]),half=Math.atan(W/(2*lensPixels()))
 m.beginPath();m.moveTo(0,0);m.arc(0,0,108,view-half,view+half);m.closePath();m.fillStyle='#d7ffed20';m.fill()
 for(const o of loose.values())if(dist(pos,o.p)<1.5)dotAt(o.p,5,'#baffad')
 if(life&&sees(enemy)){dotAt(enemy,9,'#572624');dotAt(enemy,6,'#ff7160')}
 m.fillStyle='#fff';m.font='bold 20px Consolas';m.textAlign='center';m.fillText('N',0,-98)
 for(const peer of net.players.values())if(peer.hp>0&&dist(peer.p,pos)<1.45)dotAt(peer.p,7,peer.slot===2?"#ffbe72":"#4cffff")
 m.rotate(view+pi/2-heading+pi)
 m.beginPath();m.moveTo(0,-15);m.lineTo(10,10);m.lineTo(0,6);m.lineTo(-10,10);m.closePath()
 m.strokeStyle='#102021';m.lineWidth=4;m.stroke();m.fill();m.restore()
}
function mapView(){
 const dots=[...Array.from(loose.values(),o=>[o.p,'#baffad',3]),...(life&&sees(enemy)?[[enemy,'#ff7568',5]]:[]),[pos,'white',4]]
 const mark=(p,col,r)=>'<circle cx="'+(150+25*p[0])+'" cy="'+(150+25*p[1])+'" r="'+r+'" fill="'+col+'"/>'
 let tiles=''
 for(let j=0;j<60;j++)for(let i=0;i<60;i++){
  const p=point(i*.2-5.9,j*.2-5.9)
  if(known(p))tiles+='<rect x="'+i*5+'" y="'+j*5+'" width="5.1" height="5.1" fill="'+(wet(p)?'#398997':p[2]>.16?'#978969':'#607453')+'"/>'
 }
 for(const list of bins.values())for(const o of list)if(known(o.p))tiles+=mark(o.p,'#294a37',1.2)
 return '<svg viewBox="0 0 300 300" style="width:100%;max-height:48vh;background:#0c1515">'+tiles+dots.map(d=>mark(...d)).join('')+'</svg>Blanco · Tú &nbsp; Verde · Módulos &nbsp; Rojo · Rival'
}
