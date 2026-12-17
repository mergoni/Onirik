const iceConfig={iceServers:[{urls:'stun:stun.l.google.com:19302'}]}
let rtc=null,rtcMessage='Crea una sala o introduce el código de tu compañero.'
function rtcRefresh(){
 if(screenName==='coop'&&modal.open){rtcPanel();$('#resume').textContent=returnPage==='start'&&(rtc?.connected||rtc?.host&&rtc.output)?'Continuar':returnPage?'Volver':'Continuar'}
}
function rtcStop(s,message='Sala cerrada.'){
 if(rtc!==s)return
 rtc=null
 clearTimeout(s.timeout)
 for(const link of s.links.values()){clearInterval(link.timer);clearTimeout(link.timeout);link.channel.close();link.pc?.close()}
 s.pc?.close();s.peer?.destroy()
 const guest=coop&&!hostMode
 coop=false;hostMode=false;net.players.clear();net.self=0;net.ready=net.paused=false
 net.events=[];net.joined=false
 rtcMessage=message;updateConnection();rtcRefresh()
 if(guest)location.reload()
}
function rtcPanel(){
 const body=$('#body'),s=rtc
 body.innerHTML=''
 let target=body
 const note=t=>{const el=document.createElement('p');el.className='note';el.textContent=t;target.append(el)}
 function button(label,fn){
  const b=document.createElement('button');b.textContent=label;b.className='action';b.style.margin='4px'
  b.onclick=fn;target.append(b)
 }
 function field(value,hint){
  const el=document.createElement(value.length>20?'textarea':'input')
  el.className='invite';el.style.width='100%';el.placeholder=hint;el.value=value;el.readOnly=!!value
  el.spellcheck=false;el.maxLength=32000;target.append(el)
  if(value)button('Copiar',async()=>{el.select();try{await navigator.clipboard.writeText(value)}catch{document.execCommand('copy')}})
  return el
 }
 const nick=field('', 'Tu apodo')
 nick.maxLength=16
 nick.value=nickname
 nick.setAttribute('aria-label','Tu apodo')
 nick.oninput=()=>{
  nickname=cleanNick(nick.value);updateConnection()
  try{localStorage.setItem('onirik.nick',nickname)}catch{}
 }
 note(s?s.message:rtcMessage)
 if(!s){
  button('Crear sala',()=>rtcStart(true))
  const code=field('','Código de 10 caracteres')
  button('Unirme',()=>{
   const id=code.value.trim().toLowerCase()
   if(/^[a-f0-9]{10}$/.test(id))rtcStart(false,id)
   else{code.setCustomValidity('Revisa el código de 10 caracteres');code.reportValidity();code.oninput=()=>code.setCustomValidity('')}
  })
  const advanced=document.createElement('details')
  advanced.innerHTML='<summary>Conexión manual</summary>'
  body.append(advanced)
  target=advanced
  note('Internet · PeerJS conecta a los jugadores. Comparte el código solo en privado. Si falla, intercambien una invitación y una respuesta manuales.')
  button('Crear invitación manual',()=>rtcStart(true,'',true))
  const invite=field('','Pega la invitación manual')
  button('Responder invitación',()=>rtcStart(false,invite.value.trim(),true))
  return
 }
 const roster=document.createElement('div')
 roster.id='roster'
 body.append(roster)
 updateConnection()
 if(s.host&&s.manual&&!s.output&&s.links.size<2&&!s.pc){
  button('Invitar a otro jugador',()=>manualInvite(s))
 }
 if(s.output&&(!s.connected||s.host)){
  field(s.output,'')
  if(s.manual&&s.host){
   const answer=field('','Pega la respuesta del invitado')
   button('Conectar',async()=>{
    try{await s.pc.setRemoteDescription(rtcDescription(answer.value.trim(),'answer'));if(rtc!==s)return;for(const link of s.links.values())if(!link.open)link.timeout=setTimeout(link.fail,30000);s.output='';s.message='Conectando…';rtcRefresh()}
    catch{answer.setCustomValidity('Respuesta inválida');answer.reportValidity();answer.oninput=()=>answer.setCustomValidity('')}
   })
  }
 }
 button(s.connected?(s.host?'Cerrar sala':'Salir y reiniciar'):'Cancelar',()=>rtcStop(s))
}
function rtcDescription(value,type){
 const d=JSON.parse(atob(value))
 if(d.type!==type||typeof d.sdp!=='string')throw Error()
 return {type,sdp:d.sdp}
}

function pauseLabel(){
 const host=net.players.get(0)
 if(host?.hp<=0)return 'El anfitrión terminó la partida'
 return 'Pausa · '+([...net.players.values()].find(p=>p.paused)?.nick||'Equipo')
}
function updateConnection(){
 const paused=[...net.players.values()].some(p=>p.paused||p.slot===0&&p.hp<=0)
 if(paused&&!net.paused)clearInputs()
 net.paused=paused
 const button=$('#coop'),count=1+net.players.size
 button.title=rtc?[...net.players.values()].map(p=>p.nick+(p.paused?' · Pausa':'')).join(' / ')||'Esperando invitados':'Cooperativo'
 const text=!rtc?'Coop':(paused?'Ⅱ ':rtc.connected||rtc.output?'':'… ')+count+'/3'
 if(button.textContent!==text)button.textContent=text
 button.classList.toggle('online',!!rtc)
 button.classList.toggle('waiting',paused||!!rtc&&!rtc.connected)
 const roster=$('#roster')
 if(!rtc||!roster||screenName!=='coop')return
 const rows=[0,1,2].map(i=>{
  const self=i===(rtc.host?0:net.ready?net.self:1),p=net.players.get(i)
  const name=self?(nickname||'Tú'):p?.nick||'Disponible'
  const status=self?'Tú':!p?'Libre':p.hp<=0?'Sin señal':p.paused?'Pausa':'En línea'
  return [name,status,i===0?'Anfitrión':'Invitado']
 })
 const key=JSON.stringify(rows)
 if(roster.dataset.key===key)return
 roster.dataset.key=key
 roster.replaceChildren()
 for(const [name,status,role] of rows){
  const row=document.createElement('div'),label=document.createElement('b'),badge=document.createElement('small')
  label.textContent=name
  badge.textContent=role+' · '+status
  row.dataset.state=status
  row.append(label,badge);roster.append(row)
 }
}
const vector=a=>Array.isArray(a)&&a.length===3&&a.every(x=>Number.isFinite(x)&&Math.abs(x)<1e5)
function storePlayer(slot,id,p){
 if(!/^[a-f0-9]{32}$/.test(id)||!vector(p.p)||![p.angle,p.hp,p.energy,p.height,p.wing].every(Number.isFinite)||
 !Array.isArray(p.mounts)||p.mounts.length!==2||!p.mounts.every(x=>Number.isInteger(x)&&(x===-1||!!modules[x]))||
 ![-1,0,1].includes(p.batteryIndex)||!Array.isArray(p.drops)||p.drops.length>8||!p.drops.every(o=>Number.isInteger(o.id)&&o.id>=0&&o.id<8&&vector(o.p)&&Number.isFinite(o.a))||
 !Array.isArray(p.shots)||p.shots.length>8||!p.shots.every(vector))throw Error()

 const prior=net.players.get(slot)
 const old=prior?.id===id?prior:null
 const player={...p,slot,id,rig:old?.rig||{},nick:cleanNick(p.nick)||(slot?'Invitado '+slot:'Anfitrión')}
 if(old&&p.shots.length>old.shots.length)cue('pulse',p.p,.7)
 if(old&&p.blast&&vector(p.blast.p)&&Number.isSafeInteger(p.blast.id)&&p.blast.id!==old.blast?.id)showBlast(p.blast.p)
 net.players.set(slot,player)
}
function rtcReceive(link,raw){
 if(typeof raw!=='string'||raw.length>65536)throw Error()
 const r=JSON.parse(raw)
 if(hostMode){
  if(!Array.isArray(r.events)||r.events.length>64||!r.events.every(e=>Number.isSafeInteger(e.n)))throw Error()
  storePlayer(link.slot,r.id,r.player)
  const {rig,...player}=net.players.get(link.slot)
  link.raw={id:r.id,player}
  acceptGuest(link,r.events)
 }else{
  const w=r.world
  if(![1,2].includes(r.slot)||!vector(w.enemy)||![w.generation,w.life,w.level,w.worldHours,w.cycleMinutes,r.ack].every(Number.isFinite)||w.cycleMinutes<=0)throw Error()
  net.self=r.slot
  storePlayer(0,r.id,r.player)
  const other=3-r.slot
  if(r.other)storePlayer(other,r.other.id,r.other.player)
  else net.players.delete(other)
  net.events=net.events.filter(e=>e.n>r.ack)
  applyValley(w)
 }
 link.last=performance.now()
 net.ready=true
 if(!modal.open)started=true
 updateConnection()
}
function rtcBind(s,c){
 const slot=s.host?[1,2].find(i=>!s.links.has(i)):0
 if(rtc!==s||slot===undefined||s.links.has(slot)){c.close();return}
 const link={slot,channel:c,ack:0,pc:s.pc}
 s.links.set(slot,link)
 const on=(name,fn)=>s.manual?c.addEventListener(name,fn):c.on(name,fn)
 function fail(){
  if(rtc!==s||s.links.get(slot)!==link)return
  if(!s.host)return rtcStop(s,'Sala cerrada o completa.')
  s.links.delete(slot)
  clearInterval(link.timer);clearTimeout(link.timeout)
  c.close();link.pc?.close()
  net.players.delete(slot)
  for(const a of ioColony)a.trust[slot]=0
  s.connected=[...s.links.values()].some(l=>l.open)
  if(s.manual&&s.pc===link.pc){s.pc=null;s.output=''}
  s.message='Lugar disponible'
  updateConnection();rtcRefresh()
 }
 link.fail=fail
 on('close',fail);on('error',fail)
 if(!s.manual)link.timeout=setTimeout(fail,30000)
 on(s.manual?'message':'data',e=>{
  if(rtc!==s||!link.open||s.links.get(slot)!==link)return
  try{rtcReceive(link,s.manual?e.data:e)}catch{fail()}
 })
 on('open',()=>{
  if(rtc!==s||link.open||s.links.get(slot)!==link)return
  clearTimeout(s.timeout);clearTimeout(link.timeout)
  link.open=true;s.connected=true;link.last=performance.now()
  coop=true;hostMode=s.host
  if(!hostMode){net.joined=false;net.ready=false}
  if(s.manual){s.pc=null;s.output=''}
  s.message=s.host&&!s.manual?'Comparte el mismo código con ambos invitados.':'Sala conectada'
  updateConnection();rtcRefresh()
  link.timer=setInterval(()=>{
   try{
    if(performance.now()-link.last>15000)return fail()
    if((s.manual?c:c.dataChannel)?.bufferedAmount>32768)return
    const packet={id:netID,player:localState()}
    if(s.host){
     packet.world=stateOfValley();packet.ack=link.ack;packet.slot=slot
     const other=s.links.get(3-slot)
     if(other?.raw)packet.other=other.raw
    }else packet.events=net.events
    c.send(JSON.stringify(packet))
   }catch{fail()}
  },50)
 })
}
async function manualInvite(s){
 const pc=s.pc=new RTCPeerConnection(iceConfig)
 rtcBind(s,pc.createDataChannel('onirik'))
 try{
  await pc.setLocalDescription(await pc.createOffer())
  if(pc.iceGatheringState!=='complete')await new Promise(resolve=>{
   const timer=setTimeout(resolve,6000)
   pc.onicegatheringstatechange=()=>{if(pc.iceGatheringState==='complete'){clearTimeout(timer);resolve()}}
  })
  if(s.pc!==pc||rtc!==s)return
  s.output=btoa(JSON.stringify(pc.localDescription))
  s.message='Comparte esta invitación con el segundo invitado.'
  rtcRefresh()
 }catch{pc.close()}
}
async function rtcStart(host,id='',manual=false){
 if(rtc)return
 const s=rtc={host,manual,links:new Map(),message:'Preparando conexión…'}
 rtcRefresh()
 const fail=()=>rtcStop(s,'No se pudo conectar. Revisa el código, la red o prueba el intercambio manual.')
 const wait=()=>{clearTimeout(s.timeout);s.timeout=setTimeout(fail,30000)}
 wait()
 try{
  if(manual){
   const pc=s.pc=new RTCPeerConnection(iceConfig)
   pc.onconnectionstatechange=()=>{if(s.pc===pc&&pc.connectionState==='failed')fail()}
   if(host)rtcBind(s,pc.createDataChannel('onirik'))
   else{pc.ondatachannel=e=>rtcBind(s,e.channel);await pc.setRemoteDescription(rtcDescription(id,'offer'))}
   await pc.setLocalDescription(host?await pc.createOffer():await pc.createAnswer())
   if(pc.iceGatheringState!=='complete')await new Promise(resolve=>{
    const timer=setTimeout(resolve,6000)
    pc.onicegatheringstatechange=()=>{if(pc.iceGatheringState==='complete'){clearTimeout(timer);resolve()}}
   })
   if(rtc!==s||s.connected)return
   clearTimeout(s.timeout)
   s.output=btoa(JSON.stringify(pc.localDescription))
   s.message=host?'Envía esta invitación en privado y pega aquí la respuesta.':'Envía esta respuesta al anfitrión y espera.'
   rtcRefresh();return
  }
  if(!window.Peer)await new Promise((resolve,reject)=>{
   const script=document.createElement('script')
   script.src='https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js'
   script.onload=resolve;script.onerror=reject;document.head.append(script)
  })
  if(rtc!==s)return
  const code=Array.from(crypto.getRandomValues(new Uint8Array(5)),x=>x.toString(16).padStart(2,'0')).join('')
  const prefix='onirik-v2-'
  const peer=s.peer=new Peer(prefix+code,{secure:true,config:iceConfig})
  peer.on('error',()=>{if(!s.connected&&!s.output)fail()})
  peer.on('disconnected',()=>{if(!s.connected&&!s.output)fail()})
  peer.on('connection',c=>{
   if(!host||s.links.size>=2||rtc!==s){c.close();return}
   rtcBind(s,c)
  })
  peer.on('open',()=>{
   if(rtc!==s)return
   if(host){
    clearTimeout(s.timeout);s.output=code.toUpperCase();s.message='Comparte el código con hasta dos invitados.'
    rtcRefresh()
   }else rtcBind(s,peer.connect(prefix+id,{reliable:true,serialization:'json'}))
  })
 }catch{fail()}
}

