let hostMode=false,coop=false,nickname=''
function cleanNick(value){
 return typeof value==='string'?value.replace(/[^\p{L}\p{N} _-]/gu,'').trim().slice(0,16):''
}
try{nickname=cleanNick(localStorage.getItem('onirik.nick'))}catch{}
const net={players:new Map(),self:0,seq:0,events:[],generation:0,joined:false,ready:false,paused:false}
const netID=Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('')
function localState(){
 const dir=facing(pos,false)
 return {mining:activeVein,shield:shieldOn,flash:time<shieldFlash,nick:nickname,blast:lastBlast,p:pos,angle:Math.atan2(dir[0],dir[1]),moving:ioMoving(),alarm:ioAlarm>0,mounts:[...mounts],batteryIndex,drops:Array.from(loose.values(),o=>({id:o.id,p:o.p,a:o.a,carried:o===held})),hp,energy,wing,height,jumpTime,light:headlights(),paused:modal.open&&screenName!=='end',shots:shots.slice(-8).map(o=>o.p)}
}
function stateOfValley(){
 return {copper,ore:veins.map(v=>[v.left,v.progress]),ios:ioPacket(),enemy,enemyAxis,life,level,worldHours,cycleMinutes,generation:net.generation}
}
function queueAction(kind,id){
 if(net.events.length<64&&!net.paused)net.events.push({n:++net.seq,kind,id,g:net.generation})
}
function acceptGuest(link,events){
 const player=net.players.get(link.slot)
 for(const e of events){
  if(e.n<=link.ack)continue
  link.ack=e.n
  if(!player||player.hp<=0)continue
  if(e.kind==='hit'&&e.g===net.generation&&[22,48,24,35].includes(e.id)&&dist(player.p,enemy)<(e.id===48||e.id===24?2.45:1.35))damage(e.id)

 }
}

function applyValley(w){
 receiveIo(w.ios)
 if(Number.isSafeInteger(w.copper)&&Array.isArray(w.ore)){
  copper=w.copper
  veins.forEach((v,i)=>{
   const state=w.ore[i]
   if(Array.isArray(state)&&state.every(Number.isFinite)&&state.length===2){
    v.left=clamp(state[0],0,8);v.progress=clamp(state[1],0,1)
   }
  })
 }
 if(!net.joined){
  const origin=net.players.get(0).p
  for(let j=(net.self-1)*8;j<net.self*8;j++){
   const p=point(origin[0]+.17*cos(j*.4),origin[1]+.17*sin(j*.4))
   if(!solid(p)&&![...net.players.values()].some(other=>dist(p,other.p)<.11)){pos=p;break}
  }
  rigs[0]={};net.joined=true
 }
 if(net.generation!==w.generation)rigs[1]={}
 if(net.joined&&w.life<life)cue(w.life?'impact':'down',w.enemy)
 if(Array.isArray(w.enemyAxis)&&w.enemyAxis.length===3&&w.enemyAxis.every(Number.isFinite)&&Math.hypot(w.enemyAxis[0],w.enemyAxis[1])>.5)enemyAxis=unit([w.enemyAxis[0],w.enemyAxis[1],0])
 net.generation=w.generation;enemy=w.enemy;life=w.life;worldHours=w.worldHours;cycleMinutes=w.cycleMinutes;level=w.level;skyNow=skyState(worldHours%24)

}
