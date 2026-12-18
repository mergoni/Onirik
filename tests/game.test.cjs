const test=require('node:test')
const assert=require('node:assert/strict')
const vm=require('node:vm')
const fs=require('node:fs')
const path=require('node:path')
const base=path.resolve(__dirname,'..')
const html=fs.readFileSync(path.join(base,'index.html'),'utf8')
const assets=Array.from(html.matchAll(/(?:src|href)="([^"]+)"/g),m=>m[1])

function loadGame(){
 const stub=new Proxy({getParameter:()=>2048,FRAMEBUFFER_COMPLETE:1,checkFramebufferStatus:()=>1,style:{setProperty(){}},dataset:{},classList:{add(){},toggle(){},remove(){}},open:false,showModal(){this.open=true},close(){this.open=false},addEventListener(){},querySelectorAll:()=>[]},{get:(t,k)=>t[k]??(()=>stub)})
 const document={body:stub,createElement:()=>stub,addEventListener:stub.addEventListener,querySelector:()=>stub,querySelectorAll:()=>[]}
 const ctx=vm.createContext({location:{hash:'',protocol:'file:'},crypto,console,document,window:stub,innerWidth:1200,innerHeight:850,devicePixelRatio:1,requestAnimationFrame(){},performance,AbortSignal,matchMedia:()=>({matches:false}),setTimeout,clearTimeout,setInterval,clearInterval,btoa,atob,assert})
 for(const f of assets.filter(f=>f.endsWith('.js')))vm.runInContext(fs.readFileSync(path.join(base,f),'utf8'),ctx,{filename:f})
 return ctx
}

test('La página local carga todos los scripts en orden',()=>{
 const ctx=loadGame()
 vm.runInContext(`
 assert.equal(screenName,'start')
 assert(gl&&sunMap);const morning=sunMap.dx;skyNow=skyState(15);updateSunMap();assert.notEqual(sunMap.dx,morning)
 startPlay();keys.add('w');tick(.02)
 assert(time>0)
 menu('p');const savedTime=time;tick(.03);assert.equal(time,savedTime)
 backMenu();assert(!modal.open)
 // Regression: small simulation steps must accumulate acceleration while aiming.
 const origin=pos
 for(const fps of [60,30,90,120,144,240]){
  for(const deployed of [false,true]){
   panels=deployed;precision=true;pos=origin;vx=vy=0
   keys.add('s')
   for(let i=0;i<fps/2;i++)simulate(1/fps)
   assert(dot(add(pos,origin,-1),down)>.007,'backward at '+fps+' FPS, panels '+deployed)
   keys.delete('s');keys.add('w')
   for(let i=0;i<fps/2;i++)simulate(1/fps)
   assert(vy<0)
   keys.delete('w');keys.add('s')
   for(let i=0;i<fps/2;i++)simulate(1/fps)
   assert(vy>0,'reverse from forward motion')
   keys.clear()
  }
 }
 pos=origin;vx=vy=0;panels=precision=false
 // Jump IK: load, fold, plant and resume walking at multiple rates.
 for(const fps of [30,60,144]){
  for(const moving of [false,true]){
   const dt=1/(fps*Math.ceil(90/fps))
   pos=origin;rigs[0]={};vx=vy=0;ready=0
   if(moving){keys.add('w');keys.add('shift')}
   advanceRig(pos,false,dt)
   const battery=energy
   press(' ');press(' ')
   assert.equal(energy,battery-1.5)
   let loaded=false,tucked=false,landed=false,peak=0
   for(let i=0;i<1/dt;i++){
    tick(dt);advanceRig(pos,false,dt)
    const rig=rigs[0]
    peak=Math.max(peak,height)
    if(jumpTime>=0&&jumpTime<jumpPrep&&rig.bounce<-5)loaded=true
    if(height>.017&&rig.legs.every(l=>dist(l.home,l.point)>.008&&l.lift>0)){
     if(!tucked){vertices=[];bot(pos,false);assert(vertices.every(Number.isFinite));vertices=[]}
     tucked=true
    }
    if(jumpTime<0&&rig.bounce<-3&&rig.legs.every(l=>l.lift===0&&Math.abs(l.point[2]-groundZ(l.point[0],l.point[1]))<1e-7))landed=true
   }
   assert(loaded&&tucked&&landed,'jump phases at '+fps)
   assert(peak>.018&&peak<.0181)
   assert.equal(height,0);assert.equal(jumpTime,-1)
   assert.equal(walking,moving)
   keys.clear()
  }
 }
 pos=origin;vx=vy=0;rigs[0]={}
 const charge=energy,parts=loose.size
 damage(100);assert.equal(life,0);assert.equal(energy,charge);assert.equal(loose.size,parts)
 for(let i=0;i<810;i++)tick(.01)
 assert.equal(life,100);assert(dist(enemy,pos)>1.7)
 fitSide(0,SHIELD);assert(loose.has(0)&&!loose.has(SHIELD))
 powerSwitch();removePack();installPack(0);assert.equal(batteryIndex,0)
 `,ctx)
})

test('Arco sube, cae y causa daño de área',()=>{
 vm.runInContext(`
 startPlay()
 bins.clear()
 mounts[0]=1;slot=0;precision=true;centerMouse()
 enemy=point(4,4)
 attack(false)
 const grenade=shots[0]
 assert(grenade.heavy)
 let peak=grenade.p[2]
 for(let i=0;i<300&&shots.length;i++){
  fly(.01)
  peak=Math.max(peak,grenade.p[2])
 }
 assert(peak>grenade.origin[2])
 assert.equal(shots.length,0)
 assert.equal(blasts.length,1)
 enemy=snap(add(grenade.p,right,.21))
 explode(grenade)
 assert.equal(life,76)
 assert.equal(cleanNick('  Io_42! '),'Io_42')
 `,loadGame())
})

test('Io busca luz lunar, se acerca, comparte energía, huye y se refugia',()=>{
 vm.runInContext(`
 startPlay()
 const a=ioColony[0]
 const advance=seconds=>{for(let i=0;i<seconds*60;i++){time+=1/60;updateIo(1/60)}}
 skyNow=skyState(12);energy=42;advance(2)
 assert.equal(a.mode,'hidden');assert(!moonlit(a.p))
 skyNow=skyState(0)
 assert(moonlit(add(a.clearing,UP,.092)))
 assert(!moonlit(a.p))
 advance(7)
 assert.equal(a.mode,'share');assert(energy>42&&ioRate===1.25)
 assert(a.trust[0]>.67&&a.trust[1]===0)
 receiveIo(ioPacket());assert(ioRemote.some(o=>o.id===a.id&&o.recipient===0))
 const old=energy,oldTrust=a.trust[0],d=dist(a.p,pos)
 keys.add('s');advance(.5)
 assert.equal(ioRate,0);assert.equal(energy,old)
 assert.equal(a.mode,'flee');assert(a.trust[0]<oldTrust&&dist(a.p,pos)>d)
 keys.clear();advance(6)
 attack(true);advance(.1);assert.equal(a.mode,'flee');assert.equal(ioRate,0)
 skyNow=skyState(12);advance(24)
 assert.equal(a.mode,'hidden');assert(a.glow<.025)
 `,loadGame())
})
test('Tres jugadores, pausa, salida y reutilización de plaza',()=>{
 const game=()=>{
  const ctx=loadGame()
  const run=code=>vm.runInContext(code,ctx)
  run(`
   startPlay()
   const timers=[]
   setInterval=fn=>timers.push(fn)
   function connect(host){
    if(!rtc)rtc={host,links:new Map(),output:'ABC'}
    const handlers={}
    const c={on:(k,f)=>handlers[k]=f,close(){},send(data){this.packet=data},handlers}
    rtcBind(rtc,c)
    handlers.open?.()
    return c
   }
  `)
  return run
 }
 const host=game(),one=game(),two=game()
 const a=host('connect(true)'),b=host('connect(true)')
 const x=one("nickname='Luna';connect(false)"),y=two("nickname='Sol';connect(false)")
 one('timers[0]()');two('timers[0]()')
 a.handlers.data(x.packet);b.handlers.data(y.packet)
 host('timers.forEach(fn=>fn())')
 x.handlers.data(a.packet);y.handlers.data(b.packet)
 for(const run of [host,one,two])run('assert.equal(net.players.size,2);render()')
 one("assert.equal(net.players.get(2).nick,'Sol')")
 two("assert.equal(net.players.get(1).nick,'Luna')")
 one('modal.open=true;timers[0]()')
 a.handlers.data(x.packet)
 host('assert(net.paused)')
 a.handlers.close()
 host('assert(!net.paused);assert.equal(net.players.size,1);timers[1]()')
 y.handlers.data(b.packet)
 two('assert.equal(net.players.size,1);assert.equal(net.self,2)')
 host('connect(true);assert.equal(rtc.links.size,2);connect(true);assert.equal(rtc.links.size,2)')
})

test('Las patas detectan rocas y troncos sin cambiar la altura del suelo',()=>{
 vm.runInContext(`
 startPlay()
 render()
 const found=new Set()
 for(const faces of footCells.values())for(const f of faces){
  if(found.has(f.material))continue
  const det=f.ux*f.vy-f.uy*f.vx
  const x=f.x+(f.vy-f.uy)/(3*det),y=f.y+(f.ux-f.vx)/(3*det)
  const ground=point(x,y),support=footSupport(x,y)
  if(support.material!==f.material||support[2]-ground[2]<.004||support[2]-ground[2]>.026)continue
  const center=point(x-.045,y+.045)
  center[2]=ground[2]
  assert.equal(foothold(center,ground)[2],support[2])
  assert.equal(footSurface(support),f.material)
  assert.deepEqual(point(x,y),ground)
  found.add(f.material)
 }
 assert(found.has('stone')&&found.has('wood'))
 `,loadGame())
})
test('Rayo integrado, acople con F y cambio seguro de batería',()=>{
 vm.runInContext(`
 startPlay()
 precision=true
 centerMouse()
 tilt=-.92
 aimBlend=1
 cameraDistance=.45
 fov=46
 function place(id){
  const o=loose.get(id)
  o.p=add(aim().ground,UP,.014)
  assert.equal(nearestModule()?.id,id)
 }
 assert(loose.has(4))
 place(SHIELD)
 press('x');assert.equal(held.id,SHIELD)
 press('2');press('r');render();press('f')
 assert.equal(mounts[1],SHIELD);assert(!held&&loose.has(1))
 press('e');render();assert(shieldOn)
 place(6);press('x');press('f')
 assert.equal(batteryIndex,1);assert(!service&&hp===100&&loose.has(5))
 place(2);press('1');press('f');assert.equal(mounts[0],2)
 `,loadGame())
})
test('Selección de los cinco puestos desde el inicio sin apuntar',()=>{
 vm.runInContext(`
 startPlay()
 for(const bay of testBays){
  const o=loose.get(bay.id)
  const axis=unit([bay.x,bay.y,0])
  down=scale(axis,-1);right=cross(down,UP)
  assert.equal(precision,false)
  assert.equal(nearestModule(),o)
  assert.equal(groundZ(bay.x,bay.y),deckZ)
 }
 down=[0,1,0];right=[1,0,0]
 const selected=nearestModule()
 press('x');assert.equal(held,selected)
 stepParts(.01);press('f')
 assert.equal(mounts[slot],selected.id)
 down=[0,-1,0]
 assert.equal(nearestModule(),null)
 `,loadGame())
})
test('Multitool extrae cobre, se detiene al soltar y agota la veta',()=>{
 vm.runInContext(`
 startPlay()
 press('f')
 assert.equal(mounts[slot],4)
 centerMouse()
 const axis=unit([.38,-.29,0])
 down=scale(axis,-1);right=cross(down,UP)
 let found=false
 for(let i=25;i<86;i++){
  tilt=-i*pi/180
  if(aim().vein?.id===0){found=true;break}
 }
 assert(found)
 fire=true
 for(let i=0;i<60;i++)updateMining(.01)
 assert.equal(copper,1)
 render()
 fire=false;updateMining(1)
 assert.equal(activeVein,-1);assert.equal(copper,1)
 fire=true
 for(let i=0;i<500;i++)updateMining(.01)
 assert.equal(copper,8);assert.equal(veins[0].left,0)
 `,loadGame())
})
