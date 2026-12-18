// Procedural audio. Create the context only in response to a player gesture.
let sound=null
const mix={master:65,effects:80,ambient:45}
try{
 const saved=JSON.parse(localStorage.getItem('onirik.audio')||'{}')
 for(const key in mix)if(Number.isFinite(saved[key]))mix[key]=clamp(saved[key],0,100)
}catch{}
function mixLevels(){
 if(!sound)return
 const {ctx,master,effects,ambient}=sound,t=ctx.currentTime
 master.gain.setTargetAtTime(document.hidden?0:mix.master/100,t,.025)
 effects.gain.setTargetAtTime(mix.effects/100,t,.025)
 ambient.gain.setTargetAtTime(modal.open||net.paused?0:mix.ambient/100,t,.16)
}
function audioSettings(page){
 for(const [key,name] of [['master','Volumen general'],['effects','Efectos'],['ambient','Ambiente']]){
  const label=document.createElement('label'),input=document.createElement('input'),out=document.createElement('output')
  label.textContent=name;input.type='range';input.min=0;input.max=100;input.value=mix[key];out.textContent=mix[key]+'%'
  input.oninput=()=>{mix[key]=+input.value;out.textContent=input.value+'%';mixLevels();try{localStorage.setItem('onirik.audio',JSON.stringify(mix))}catch{}}
  input.onchange=()=>cue('switch')
  label.append(out,input);page.append(label)
 }
}
function unlockAudio(){
 if(sound){if(sound.ctx.state==='suspended')sound.ctx.resume().catch(()=>{});return}
 const Audio=window.AudioContext||window.webkitAudioContext
 if(!Audio)return
 try{
  const ctx=new Audio(),master=ctx.createGain(),effects=ctx.createGain(),ambient=ctx.createGain()
  const limiter=ctx.createDynamicsCompressor()
  effects.connect(master);ambient.connect(master);master.connect(limiter);limiter.connect(ctx.destination)
  master.gain.value=0;ambient.gain.value=0
  const noise=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate),samples=noise.getChannelData(0)
  for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
  const wind=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),air=ctx.createGain()
  wind.buffer=noise;wind.loop=true;filter.frequency.value=410;air.gain.value=.12
  wind.connect(filter);filter.connect(air);air.connect(ambient);wind.start()
  sound={ctx,master,effects,ambient,filter,air,noise,last:{},nextNature:0,nextUpdate:0,paused:null,partner:0}
  sound.samples={}
  for(const [key,data] of Object.entries(kenneyClips)){
   const bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0))
   ctx.decodeAudioData(bytes.buffer).then(buffer=>sound.samples[key]=buffer).catch(()=>{})
  }
  mixLevels();ctx.resume().catch(()=>{})
 }catch{sound=null}
}
document.addEventListener('pointerdown',unlockAudio,true)
document.addEventListener('keydown',unlockAudio,true)
document.addEventListener('click',e=>{if(e.target.closest?.('button'))cue('ui')},true)
document.addEventListener('visibilitychange',()=>{
 if(!sound)return
 mixLevels()
 if(document.hidden)sound.ctx.suspend().catch(()=>{})
 else unlockAudio()
})
// Each layer is a waveform, start/end frequency, duration, gain and delay.
const metalEvents={land:['medium',.32,.84],dock:['light',.23,1.1],hit:['medium',.28,1],collapse:['heavy',.55,.72]}
const bank={
 collapse:[['sine',105,31,.38,.44]],
 ioBond:[['sine',523,529,.42,.09],['sine',784,792,.48,.068,.13],['sine',1046,1054,.65,.044,.25]],
 ioFlee:[['sine',924,321,.23,.054],['sine',1386,481,.21,.029,.02]],
 ui:[['sine',840,610,.055,.07]],open:[['sine',360,510,.11,.09],['sine',690,720,.08,.05,.06]],
 close:[['sine',490,260,.095,.09]],switch:[['noise',3800,1100,.04,.14],['triangle',700,490,.065,.07]],
 soilImpact:[['noise',920,160,.13,.17],['sine',103,39,.19,.23],['triangle',245,115,.095,.055,.025],['noise',1650,540,.06,.06,.054]],
 splash:[['noise',4300,450,.23,.18],['sine',210,490,.09,.06,.04]],
 jump:[['triangle',120,570,.16,.11],['noise',1600,340,.18,.12]],
 land:[['sine',142,36,.23,.33],['noise',2200,230,.17,.28]],
 pulse:[['triangle',1010,106,.15,.26],['noise',4800,370,.105,.24],['sine',145,49,.15,.3]],
 arc:[['sawtooth',295,45,.23,.12],['noise',2950,120,.25,.38],['sine',119,32,.34,.4]],
 melee:[['noise',460,2800,.15,.19],['triangle',215,61,.16,.15]],
 impact:[['noise',3500,480,.11,.27],['triangle',910,420,.12,.09]],
 hit:[['noise',2700,370,.19,.3],['sine',215,52,.24,.28]],
 down:[['noise',2600,100,.56,.42],['triangle',410,38,.5,.21],['sine',106,28,.65,.4]],
 off:[['triangle',430,55,.48,.13]],on:[['triangle',110,510,.29,.1],['sine',720,775,.16,.08,.23]],
 reload:[['noise',2400,530,.12,.21],['triangle',265,540,.09,.08,.14]],
 dock:[['noise',1950,260,.12,.21],['sine',196,82,.115,.22],['triangle',540,680,.08,.07,.08]],
 eject:[['noise',3400,300,.23,.23],['triangle',570,152,.16,.12]],
 scan:[['sine',460,1380,.32,.105],['sine',1200,730,.25,.06,.24]],
 repair:[['triangle',280,430,.17,.1],['sine',550,820,.19,.1,.13]],
 panel:[['triangle',135,370,.47,.063],['noise',1950,550,.42,.07],['noise',2100,320,.08,.13,.35]],
 fold:[['triangle',340,105,.38,.08],['noise',1600,290,.17,.13,.27]],
 blast:[['noise',1850,65,.58,.65],['sine',134,31,.55,.55],['noise',440,70,.7,.32,.07]],
 low:[['sine',540,480,.14,.085],['sine',540,480,.14,.085,.24]],
 bird:[['sine',1750,2580,.16,.042],['sine',2190,1700,.15,.036,.19]],
 insect:Array.from({length:4},(_,i)=>['sine',3380,3500,.048,.017,i*.085])
}
function footSurface(p){
 if(p.material)return p.material
 if(wet(p))return 'water'
 if(p[2]<-.109)return 'sand'
 const [x,y]=p,r=.012
 const dx=groundZ(x+r,y)-groundZ(x-r,y)
 const dy=groundZ(x,y+r)-groundZ(x,y-r)
 return Math.hypot(dx,dy)>2*r*.69?'stone':'grass'
}
function footfall(legs,group,bad){
 if(!sound||document.hidden||!mix.master)return
 const {ctx,last,samples,effects}=sound
 const now=ctx.currentTime
 const key=bad?'enemyStep':'playerStep'
 if(ctx.state!=='running'||now-(last[key]??-1)<.155)return
 last[key]=now
 for(const leg of legs){
  if(leg.k*leg.j!==group)continue
  const p=leg.point,distance=dist(pos,p)
  if(distance>1.5)continue
  const surface=footSurface(p)
  const level=(bad?.65:1)*(.84+Math.random()*.16)
  if(surface==='water'){
   cue('splash',p,.21*level)
   continue
  }
  const variant=(leg.variant??0)+1+Math.floor(Math.random()*2)
  leg.variant=variant%3
  const buffer=samples[surface+leg.variant]
  if(!buffer)continue
  const source=ctx.createBufferSource(),gain=ctx.createGain(),filter=ctx.createBiquadFilter()
  source.buffer=buffer
  source.playbackRate.value=(surface==='sand'?.77:.91)+Math.random()*.1
  filter.type='lowpass'
  filter.frequency.value=surface==='stone'?1700:2600
  gain.gain.value=level*(surface==='stone'?.047:.066)/(1+distance*3)
  source.connect(filter);filter.connect(gain)
  if(ctx.createStereoPanner){
   const pan=ctx.createStereoPanner()
   pan.pan.value=clamp(dot(relative(p),right)/max(.3,distance),-.8,.8)
   gain.connect(pan);pan.connect(effects)
  }else gain.connect(effects)
  source.start(now+Math.random()*.022)
 }
}
function cue(name,p=null,volume=1,nature=false){
 if(!sound||document.hidden||!mix.master||!bank[name])return
 const {ctx,last,noise}=sound,t=ctx.currentTime
 if(ctx.state!=='running'||t-(last[name]??-10)<(.045))return
 const distance=p?dist(pos,p):0
 if(distance>2)return
 last[name]=t
 const bus=nature?sound.ambient:sound.effects
 const pan=p&&ctx.createStereoPanner?ctx.createStereoPanner():null
 if(pan){pan.pan.value=clamp(dot(relative(p),right)/max(.28,distance),-.9,.9);pan.connect(bus)}
 const pitch=.96+.08*Math.random()
 const metal=metalEvents[name]
 if(metal&&sound.samples[metal[0]]){
  const sample=ctx.createBufferSource(),gain=ctx.createGain()
  sample.buffer=sound.samples[metal[0]]
  sample.playbackRate.value=metal[2]*pitch
  gain.gain.value=metal[1]*volume/(1+distance*2.8)
  sample.connect(gain);gain.connect(pan||bus);sample.start()
 }
 for(const [wave,f0,f1,length,amp,delay=0] of bank[name]){
  const start=t+delay,end=start+length,g=ctx.createGain()
  let source,freq
  if(wave==='noise'){
   source=ctx.createBufferSource();source.buffer=noise
   const filter=ctx.createBiquadFilter();filter.type='bandpass';filter.Q.value=.75
   source.connect(filter);filter.connect(g);freq=filter.frequency
  }else{
   source=ctx.createOscillator();source.type=wave;freq=source.frequency;source.connect(g)
  }
  freq.setValueAtTime(f0*pitch,start);freq.exponentialRampToValueAtTime(f1*pitch,end)
  g.gain.setValueAtTime(0,start);g.gain.linearRampToValueAtTime(amp*volume/(1+distance*2.8),start+.006)
  g.gain.exponentialRampToValueAtTime(.00005,end);g.connect(pan||bus)
  source.start(start);source.stop(end+.01)
 }
}
function soundFrame(){
 if(!sound)return
 const t=sound.ctx.currentTime,paused=modal.open||net.paused
 if(paused!==sound.paused){sound.paused=paused;mixLevels()}
 if(net.players.size!==sound.partner){
  cue(net.players.size>sound.partner?'on':'off')
  sound.partner=net.players.size
 }
 if(t<sound.nextUpdate)return
 sound.nextUpdate=t+.2
 sound.filter.frequency.setTargetAtTime(290+skyNow.light*220+sin(t*.49)*75,t,.45)
 sound.air.gain.setTargetAtTime((wet(pos)?.22:.12)+.035*sin(t*.73),t,.4)
 if(t>sound.nextNature){
  sound.nextNature=t+3+Math.random()*5
  cue(skyNow.light>.5?'bird':'insect',null,1,true)
 }
}
