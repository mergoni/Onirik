let atTitle=true,returnPage=''
const bindings=[
 ['Desplazamiento',[['W A S D','Mover'],['Shift','Correr'],['Espacio','Saltar'],['Ratón','Girar cámara'],['Rueda','Acercar / alejar'],['Doble clic central','Centrar cámara']]],
 ['Acción',[['Clic derecho','Mantener para apuntar'],['Clic izquierdo','Disparar o usar módulo'],['R','Recargar'],['V','Golpe cercano']]],
 ['Módulos',[['1 / 2','Lateral izquierdo / derecho'],['F','Acoplar pieza resaltada o sostenida'],['X','Atraer o soltar'],['R','Girar pieza sostenida'],['G','Expulsar módulo']]],
 ['Robot y menús',[['E','Activar o apagar escudo'],['T','Linterna'],['Q','Panel solar'],['Tab','Taller de módulos'],['M','Mapa'],['C','Cooperativo'],['Esc / P','Pausa']]]
]
function actionButton(parent,text,handler,primary=false){
 const b=document.createElement('button')
 b.className=primary?'menuItem primary':'menuItem'
 b.textContent=text
 b.onclick=handler
 parent.append(b)
 return b
}
function startPlay(){
 if(modal.open)modal.close()
 atTitle=false;returnPage='';screenName='';confirmPull=false
 document.body.classList.remove('lobby')
 clearInputs();last=performance.now();started=true
 cue('close')
 if(desktop())captureMouse()
}
function returnToTitle(){
 if(location.hash)location.hash=''
 location.reload()
}
function backMenu(){
 if(service||screenName==='end'||screenName==='start')return
 if(screenName==='coop'&&returnPage==='start'&&(rtc?.connected||rtc?.host&&rtc.output))return startPlay()
 if(returnPage){
  const parent=returnPage
  if(screenName==='coop'&&rtc&&!rtc.connected)rtcStop(rtc)
  menu(parent);return
 }
 if(atTitle)return menu('start')
 startPlay()
}
function closeMenu(){if(modal.open)backMenu()}
function menu(k,end='',parent=''){
 if(screenName==='end'||service)return
 if(modal.open&&screenName===k&&!end)return backMenu()
 release()
 if(k!=='start')cue(end?'off':'open')
 screenName=k;returnPage=parent
 const body=$('#body'),resume=$('#resume')
 body.replaceChildren()
 modal.className=k==='tab'?'inventory':k==='start'?'titleScreen':k==='p'?'pauseScreen':''
 $('#title').textContent=end||({start:'ONIRIK',coop:'Cooperativo',tab:'Taller de módulos',m:'Mapa del valle',p:'Pausa',controls:'Controles',settings:'Ajustes',leave:'¿Salir de la partida?'})[k]
 $('#session').textContent=k==='start'?'':end?'Fin de partida':atTitle?'Inicio':skyNow.text+' · '+skyNow.phase
 $('#hint').textContent=desktop()?'Esc · Volver':''
 resume.disabled=false
 resume.textContent=parent?'Volver':'Continuar'
 resume.onclick=backMenu
 let focus=resume
 const page=id=>()=>menu(id,'',k)
 if(k==='start'||k==='p'){
  const title=k==='start'
  if(!title){
   const stats=document.createElement('div')
   stats.className='summary'
   stats.innerHTML='<div><small>Chasis</small><b>'+Math.ceil(hp)+'%</b></div><div><small>Batería</small><b>'+Math.ceil(energy)+'%</b></div><div><small>Rivales</small><b>'+level+'</b></div>'
   body.append(stats)
  }
  focus=actionButton(body,title?'Jugar en solitario':'Reanudar',startPlay,true)
  actionButton(body,coop?'Sala cooperativa':'Cooperativo',page('coop'))
  actionButton(body,'Controles',page('controls'))
  actionButton(body,'Ajustes',page('settings'))
  if(!title)actionButton(body,'Volver al inicio',page('leave')).classList.add('exit')
 }else if(k==='controls'||k==='settings'){
  const pane=document.createElement('div')
  pane.id='page';body.append(pane)
  if(k==='controls'){
   for(const [name,list] of bindings){
    const tag=document.createElement('h3');tag.textContent=name;pane.append(tag)
    for(const [key,desc] of list){
     const row=document.createElement('div');row.className='bind'
     row.innerHTML='<span>'+desc+'</span><kbd>'+key+'</kbd>';pane.append(row)
    }
   }
  }else{
   pane.innerHTML='<h3>Partida y cámara</h3>'
   sliders(pane);cycleSetting(pane);displaySettings(pane)
   const tag=document.createElement('h3');tag.textContent='Sonido';pane.append(tag)
   audioSettings(pane)
  }
 }else if(k==='leave'){
  body.textContent='Perderás el progreso de esta partida.'+(coop?' Se cerrará tu conexión.':'')
  actionButton(body,'Salir al inicio',returnToTitle).classList.add('exit')
  resume.textContent='Cancelar'
 }else if(end){
  body.textContent='Sobreviviste '+Math.floor(time)+' s · Rivales derrotados: '+level
  resume.textContent='Volver al inicio';resume.onclick=returnToTitle
 }else if(k==='coop')rtcPanel()
 else if(k==='m')body.innerHTML=mapView()
 else if(k==='tab'){bay=slot;inventory()}
 if(!modal.open)modal.showModal()
 modal.scrollTop=0
 if(!service)focus.focus({preventScroll:true})
}
function pause(end=''){
 if(end)return menu('end',end)
 if(!modal.open)return menu('p')
 backMenu()
}
modal.oncancel=e=>{e.preventDefault();if(performance.now()>ignoreEscapeUntil)backMenu()}
