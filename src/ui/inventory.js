function art(kind){
 const rect=(x,y,w,h,c,r=2)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+c+'"/>'
 const iron='#879791',dark='#283333',white='#d6d9c7',tone='currentColor'
 let pieces=''
 if(kind==='shield')pieces='<path d="M48 5L73 15V30Q71 48 48 59Q25 48 23 30V15Z" fill="#174758" stroke="#68eaff" stroke-width="4"/><path d="M48 16V46M35 29H61" stroke="#aaffff" stroke-width="5"/>'
 else if(kind==='g0'||kind==='g1'){
 const heavy=kind==='g1'
 pieces=rect(10,28,76,16,dark)+rect(17,24,44,21,iron)+rect(22,21,36,19,white)+rect(24,42,13,12,dark)+rect(51,42,12,10,iron)+rect(61,27,23,5,tone)+rect(81,23,9,20,dark)+rect(84,23,4,20,tone)+rect(33,15,18,6,iron)+rect(26,27,18,5,dark)+rect(27,28,12,3,tone)
 if(heavy)pieces+=rect(58,20,18,26,iron)+rect(62,22,3,22,dark)+rect(69,22,3,22,dark)
 }else if(kind[0]==='a'){
 for(let x of [23,41,59])pieces+=rect(x,12,15,39,iron,5)+rect(x+2,16,11,26,tone)+rect(x,38,15,13,dark)+rect(x,42,15,3,iron)
 }else if(kind.startsWith('solar')){
 pieces=rect(8,14,80,36,iron)+rect(10,16,76,32,dark)
 for(let x=11;x<85;x+=15)for(let y of [17,33])pieces+=rect(x,y,13,14,'#497aae',0)+rect(x+1,y,2,14,'#7297d4',0)
 pieces+=rect(44,11,8,42,white)
 }else if(kind==='scanner'){
 pieces='<circle cx="48" cy="32" r="23" fill="#173e41" stroke="currentColor" stroke-width="3"/><path d="M48 10v44M26 32h44M48 32l15-15" stroke="currentColor" stroke-width="2"/><circle cx="39" cy="21" r="4" fill="white"/>'
 }else if(kind==='claw'){
  pieces=rect(15,20,36,26,iron)+rect(43,16,31,7,tone)+rect(43,42,31,7,tone)+rect(69,20,6,8,white)+rect(69,36,6,8,white)+rect(24,27,18,12,dark)
 }else if(kind==='repair'){
 pieces=rect(20,16,56,37,iron)+rect(24,20,48,29,dark)+rect(44,23,8,23,tone)+rect(36,31,24,7,tone)

 }else if(kind.startsWith('battery')){
 pieces=rect(11,16,70,34,white,5)+rect(81,24,6,17,iron)+rect(15,20,62,26,dark)
 for(let x of [19,33,47,61])pieces+=rect(x,23,11,20,tone)
 }else{
 pieces=rect(24,8,48,48,iron)+rect(27,11,42,42,dark)+rect(35,19,26,26,tone)+rect(40,24,16,16,dark)
 for(let x=30;x<70;x+=8)pieces+=rect(x,5,4,11,white)+rect(x,48,4,11,white)
 }
 return '<svg aria-hidden="true" viewBox="0 0 96 64" style="color:var(--tone)"><g transform="rotate(-9 48 32)">'+pieces+'</g></svg>'
}
const batteries=[{name:'Energía B1',charge:76,rate:8},{name:'Energía B2',charge:100,rate:12}]

let batteryIndex=0,service=false,confirmPull=false,previewRanges=null
function toggleSolar(){
 if(batteryIndex<0||service){notice('Paneles no disponibles');return}
 panels=!panels;cue(panels?'panel':'fold')
}
function powerSwitch(){
 shieldOn=false
 if(batteryIndex<0)return
 service=!service;cue(service?'off':'on');confirmPull=false
 if(service){releasePart();panels=false;wing=0;vx=vy=0}
}
function removePack(){
 if(batteryIndex<0)return
 if(!service&&!confirmPull){confirmPull=true;return}
 eject(5+batteryIndex,2);batteries[batteryIndex].charge=energy
 batteryIndex=-1;panels=false;wing=0;energy=0;confirmPull=false
 if(!service){hp=0;menu('end','Batería extraída en marcha')}
}
function installPack(i){
 if(!service||batteryIndex!==-1||!batteries[i]||!dock(5+i))return
 batteryIndex=i;energy=batteries[i].charge
}

// Preview the actual triangles of the player, independent of the game camera.
function preview(){
 const canvas=$('#model'),ctx=canvas.getContext('2d')
 const old=vertices,ranges=[]
 vertices=[];previewRanges=ranges
 let data
 try{bot(pos,false);data=vertices}finally{vertices=old;previewRanges=null}
 const axis=facing(pos,false),side=cross(axis,UP)
 // Orthographic isometric projection, fixed relative to the chassis.
 const eye=unit(add(side,axis,-1)),across=cross(eye,UP)
 const up=1/sqrt(3),flat=sqrt(2/3)
 function screenPoint(world){
  const v=scale(add(world,pos,-1),1/legUnit),z=v[2]-53-height/.00089,front=dot(v,eye)
  return [480+dot(v,across)*2.85,407+(front*up-z*flat)*2.85,front*flat+z*up]
 }
 const tris=[]
 for(let n=0;n<data.length;n+=27){
  let depth=0,points=[]
  for(let j=n;j<n+27;j+=9){
   const [x,y,d]=screenPoint(data.slice(j,j+3))
   depth+=d;points.push([x,y])
  }
  const normal=data.slice(n+3,n+6),shade=.67+.39*Math.abs(dot(normal,add(scale(UP,.8),eye,.6)))
  const rgb=data.slice(n+6,n+9).map(v=>Math.round(255*v*shade))
  if(ranges.some(([i,start,end])=>i===bay&&n>=start&&n<end)){
   for(let k=0;k<3;k++)rgb[k]=Math.round(rgb[k]*.62+[202,245,117][k]*.38)
  }
  tris.push({depth,points,color:'rgb('+rgb.join(',')+')'})
 }
 ctx.clearRect(0,0,canvas.width,canvas.height)
 for(const t of tris.sort((a,b)=>a.depth-b.depth)){
  ctx.beginPath();for(const p of t.points)ctx.lineTo(...p);ctx.closePath()
  ctx.fillStyle=ctx.strokeStyle=t.color;ctx.lineWidth=.75;ctx.fill();ctx.stroke()
 }
 const body=chassis(rigs[0],axis,rigs[0].bounce+height/.00089),base=frameAt(pos,axis,.00089)
 const pins=[[44,2,83],[-44,2,83],[0,-40,78]].map(q=>screenPoint(base(...body(...q))))
 const left=pins[0][0]<=pins[1][0]?0:1
 let wires=''
 pins.forEach(([x,y],i)=>{
  const pin=$('#pin'+i),port=$('#port'+i)
  const start=i===2?480:i===left?198:762
  if(i!==2){port.style.left=i===left?'3%':'auto';port.style.right=i===left?'auto':'3%'}
  pin.style.left=x/9.6+'%';pin.style.top=y/8+'%'
  pin.style.zIndex=i===bay?2:1
  const color=i===bay?'#d5ed87':'#b2ceca'
  const mid=i===2?650:190
  wires+='<path d="M'+start+' '+(i===2?730:95)+' V'+mid+' L'+x+' '+y+'" stroke="'+color+'" stroke-width="'+(i===bay?3:2)+'" fill="none" opacity="'+(i===bay?1:.62)+'"/>'
 })
 $('.wire').innerHTML=wires

}

function inventory(){
 const body=$('#body')
 $('#hint').textContent=service?'Instala el módulo y enciende el robot':'Selecciona un anclaje sobre el robot · Tab para cerrar'
 $('#resume').disabled=service
 const title=i=>i===2?(batteries[batteryIndex]?.name||'Vacío'):(modules[mounts[i]]?.name||'Vacío')
 const diagram=bayNames.map((name,i)=>{
  const id=i===2?batteryIndex:mounts[i],empty=id<0
  const icon=empty?'':art(i===2?'battery':id===SHIELD?'shield':['g0','g1','scanner','repair','claw'][id])
  const attr=' data-bay="'+i+'" aria-pressed="'+(i===bay)+'" '+(service&&i!==2?'disabled':'')
  return '<button class="port'+(empty?' empty':'')+'" id="port'+i+'"'+attr+'>'+icon+'<span><small>0'+(i+1)+' · '+name+'</small><b>'+title(i)+'</b></span></button>'+
   '<button class="pin" id="pin'+i+'"'+attr+' aria-label="'+name+' · '+title(i)+'">'+(empty?'+':i+1)+'</button>'
 }).join('')
 body.innerHTML='<div class="bench"><div><div class="stand"><div class="diagram"><canvas id="model" width="960" height="800"></canvas><svg class="wire" viewBox="0 0 960 800" aria-hidden="true"></svg>'+diagram+'</div></div><div class="cargo"><span>Chasis <strong>'+Math.ceil(hp)+'%</strong></span><span>Carga <strong>'+Math.ceil(energy)+'%</strong></span></div></div><div id="components"></div></div>'
 const box=$('#components')
 function action(label,fn,cls=''){
  const button=document.createElement('button');button.className=cls;button.textContent=label
  button.onclick=()=>{fn();if(screenName==='tab')inventory()};box.append(button)
 }
 function line(text,cls=''){const el=document.createElement('div');el.className=cls;el.textContent=text;box.append(el)}
 body.querySelectorAll('[data-bay]').forEach(b=>b.onclick=()=>{
  bay=+b.dataset.bay;confirmPull=false;inventory()
 })
 if(bay<2){
  function row(id,label,detail,fn){
   const btn=document.createElement('button')
   btn.className='modrow'+(mounts[bay]===id?' attached':'')
   btn.innerHTML=art(id===SHIELD?'shield':['g0','g1','scanner','repair','claw'][id])+'<span>'+partName(id)+'<small>'+detail+'</small></span><b>'+label+'</b>'
   btn.disabled=!fn
   if(fn)btn.onclick=()=>{fn();inventory()}
   box.append(btn)
  }
  const current=mounts[bay]
  const description=id=>id===SHIELD?"E · Activar o apagar · 3% por golpe":id<2?guns[id].ammo+' / '+guns[id].max+' · Reserva '+guns[id].reserve:['Detecta recursos','+25 de vida · −4 de batería','Levanta y gira módulos'][id-2]
  line('0'+(bay+1)+' / Anclaje '+bayNames[bay].toLowerCase(),'tag')
  if(current>=0)row(current,'Expulsar',description(current),()=>fitSide(bay,-1))
  else line('Disponible para acoplar','note')
  const field=[...loose.values()].filter(o=>modules[o.id]&&accessible(o))
  if(field.length)line('Al alcance · '+field.length,'tag')
  else line('No hay módulos laterales cerca. Busca las marcas verdes en el mapa.','note')
  for(const o of field){
   row(o.id,current<0?'Acoplar':'Cambiar',o===held?'En la pinza':Math.round(dist(pos,o.p)*100)+' m · '+description(o.id),()=>fitSide(bay,o.id))
  }
  line('Cambiar expulsa la pieza anterior al suelo. Con la multiherramienta, apunta con clic derecho, levanta o suelta con el izquierdo y gira con R.','note')
 }else{
  line('03 / Trasero · '+(service?'Apagado':'Encendido'),'tag')
  if(confirmPull){
   line('Retirar el módulo trasero en marcha desconecta la batería. El robot morirá y terminará la partida.','danger')
   action('Cancelar',()=>confirmPull=false)
   action('Extraer y terminar partida',removePack,'danger')
  }else if(batteryIndex>=0){
   const pack=batteries[batteryIndex]
   line(pack.name+' · '+Math.ceil(energy)+'%')
   line('Batería y panel solar compacto en una sola pieza. Recarga hasta '+pack.rate+'%/s al mediodía. Generación de 06:00 a 18:00.','note')
   if(!service)action(panels?'Plegar panel':'Desplegar panel',()=>{toggleSolar();wing=panels?1:0})
   action(service?'Encender robot':'Apagar para mantenimiento',powerSwitch,'action')
   action('Extraer módulo',removePack,service?'':'danger')
   const other=1-batteryIndex
   if(accessible(loose.get(5+other)))line('Al alcance · '+batteries[other].name+' · '+Math.ceil(batteries[other].charge)+'%','note')
  }else{
   line('Instala un módulo de energía para continuar.')
   batteries.forEach((b,i)=>{
    const o=loose.get(5+i)
    if(accessible(o))action('Recoger y acoplar · '+b.name+' · '+Math.ceil(b.charge)+'%',()=>installPack(i))
   })
  }
 }
 preview()
}
