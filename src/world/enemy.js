let home=null,chaseUntil=0,restUntil=0,enemyAxis=[0,1,0]
function respawn(){
 const partners=[...net.players.values()].filter(p=>p.hp>0)
 for(let i=0;i<420;i++){
  const a=rand()*2*pi,r=1.85+rand()*(i<96?.6:i<160?1.8:4.5)
  const p=point(pos[0]+r*cos(a),pos[1]+r*sin(a))
  if(solid(p,.095)||wet(p)||partners.some(other=>dist(p,other.p)<1.85))continue
  home=enemy=p;life=100;rigs[1]={};chaseUntil=restUntil=0
  enemyAxis=[-cos(a),-sin(a),0]
  return
 }
 life=0;respawnDelay=1
}
function clearPathTo(p){
 const gap=dist(p,enemy)
 for(let d=.035;d<gap;d+=.035){
  const q=add(enemy,add(p,enemy,-1),d/gap)
  if(solid(q,.012)||groundZ(q[0],q[1])>q[2]+.065)return false
 }
 return true
}
function guardStep(dt){
 const partners=[...net.players.values()].filter(p=>p.hp>0)
 const target=partners.reduce((best,other)=>dist(other.p,enemy)<dist(best,enemy)?other.p:best,pos)
 const gap=dist(target,enemy),away=dist(enemy,home)
 if(chaseUntil&&(time>=chaseUntil||gap>.72||away>.56||!clearPathTo(target))){
  chaseUntil=0;restUntil=time+7
 }
 if(!chaseUntil&&time>=restUntil&&away<.12&&gap<.46&&clearPathTo(target))chaseUntil=time+4
 const goal=chaseUntil?target:home,d=dist(enemy,goal)
 if(d<(chaseUntil?.13:.01))return
 enemyAxis=[(goal[0]-enemy[0])/d,(goal[1]-enemy[1])/d,0]
 const speed=chaseUntil?.15:.105
 enemy=slide(enemy,enemyAxis[0]*dt*speed,enemyAxis[1]*dt*speed)
}
