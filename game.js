export const HZ=60, goal=30*HZ, radius=2.6
export const halfWidth=20, halfDepth=13, fighterRadius=.17
export const fieldScale=mode=>mode==='solo'||mode==='hunt'?2:1
export const bushes=[
 [-10,1,4,3],[10,-1,4,3],[-5,-4,4,2],[5,4,4,2],
 [-2,3.7,2,2],[2,-3.7,2,2],[-14,-6,5,3],[14,6,5,3],
 [-9,8,4,3],[9,-8,4,3],[0,-9,5,2],[0,9,5,2]
]
export function concealed(p){
 return !p.reveal && fieldFor(p.mode).bushes.some(([x,z,w,h])=>Math.abs(p.x-x)<=w/2&&Math.abs(p.z-z)<=h/2)
}
export function visibleTo(viewer,p){
 return !p.dead && (viewer.team===p.team || !concealed(p) ||
  (!viewer.dead && Math.hypot(viewer.x-p.x,viewer.z-p.z)<=2))
}
export const walls=[[-6,-2,4,1],[6,2,4,1],[-4,3,1,3],[4,-3,1,3],[-1,-5,2,1],[1,5,2,1],[-13,5,1,5],[13,-5,1,5],[-10,-6,1,4],[10,6,1,4],[-5,8,4,1],[5,-8,4,1],[-16,-3,3,1],[16,3,3,1]]
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b))
const length=Math.hypot
export const superGoal=5
function spawn(id,mode){
 const maxHp=10
 const sign=id%2?1:-1
 const scale=fieldScale(mode)
 return {id,mode,team:id%2,x:sign*scale*(id<2?15:16),z:sign*scale*(id<2?-1:2.5),ammo:maxAmmo,streak:0,charge:0,power:1,carried:0,vx:0,vz:0,maxHp,hp:maxHp,reveal:0,dead:0,cool:0,dx:-sign,dz:0}
}
export const huntGoal=30,eatInterval=10*HZ,maxPacks=10
function eat(p,count){
 if(p.power===1){p.maxHp+=5;p.hp+=5}
 p.power*=2**count
}
const maxAmmo=3
// Keep randomness in match state so snapshots replay the same drops.
function random(s){
 s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0
 return s.seed/4294967296
}
function drop(s){
 const sites=[]
 for(const side of [-1,1]){
  for(const [x,z] of [[13,0],[9,3],[7,0],[5,-5],[3,0],[2,2.4],[6,6],[1,-3.3]]){
   const scale=fieldScale(s.mode)
   const spot={x:side*x*scale,z:side*z*scale}
   if([...s.packs,...s.players.filter(p=>!p.dead)].every(q=>length(q.x-spot.x,q.z-spot.z)>1.6))sites.push(spot)
  }
 }
 if(sites.length)s.packs.push(sites[Math.floor(random(s)*sites.length)])
 s.nextDrop=s.tick+(s.mode==='hunt'?HZ:Math.round(HZ*(4+random(s)*2)))
}
export const koGoal=5
const soloStarts=[[-17,0],[-15,-10],[-5,-10],[5,-11],[15,-10],[17,0],[15,10],[5,10],[-5,11],[-15,10]]
export function matchOver(s){
 return s.winner>=0 || (s.mode==='solo' && !!s.players[0].dead)
}
export function shotStats({fired,hits}){
 return {misses:fired-hits,accuracy:fired?Math.round(100*hits/fired):0}
}
export function trophyPath(total,claimed=0){
 const steps=Math.max(claimed,Math.floor(total/100))
 return {steps,coins:steps*500,earned:(steps-claimed)*500,next:(steps+1)*100}
}
export function trophyChange(s,total=Infinity){
 if(!matchOver(s))return null
 const reward=s.mode==='solo'?(6-s.stats.place)*2:(s.winner===s.players[0].team?5:-2)
 return reward < -total ? 0-total : reward
}
export function trophyResult(s,total,previousWins){
 const base=trophyChange(s,total)
 if(base===null)return null
 const won=s.mode==='solo'?s.stats.place<=3:s.winner===s.players[0].team
 const wins=won?previousWins+1:0
 const bonus=won?Math.min(previousWins,10):0
 return {wins,bonus,change:base+bonus}
}
export function create(seed=Math.floor(Math.random()*2**32),mode='control'){
 const scale=fieldScale(mode)
 const players=mode==='solo'
  ? soloStarts.map(([x,z],id)=>({...spawn(id,mode),team:id,x:x*scale,z:z*scale,dx:-Math.sign(x)}))
  : [0,1,2,3].map(id=>spawn(id,mode))
 const s={seed,mode,packs:[],tick:0,players,stats:{fired:0,hits:0,kills:0,deaths:0},shots:[],score:[0,0],owner:-1,winner:-1}
 for(let i=0;i<(mode==='hunt'?maxPacks:3);i++)drop(s)
 return s
}
function overlap(p,[x,z,w,h]){
 return [p.x-clamp(p.x,x-w/2,x+w/2),p.z-clamp(p.z,z-h/2,z+h/2)]
}
// Route around expanded wall corners so a fighter's whole body fits.
function navigation(walls){
 function clear(a,b,padding=fighterRadius){
  for(const [x,z,w,h] of walls){
   const u=w/2+padding,v=h/2+padding
   if(Math.min(a.x,b.x)>x+u||Math.max(a.x,b.x)<x-u||
      Math.min(a.z,b.z)>z+v||Math.max(a.z,b.z)<z-v)continue
   const dx=b.x-a.x,dz=b.z-a.z
   if(Math.abs(dx*(z-a.z)-dz*(x-a.x))<=Math.abs(dx)*v+Math.abs(dz)*u)return false
  }
  return true
 }
 const corners=walls.flatMap(([x,z,w,h])=>[-1,1].flatMap(i=>[-1,1].map(j=>
  ({x:x+i*(w/2+.5),z:z+j*(h/2+.5)}))))
 const gap=(a,b)=>length(a.x-b.x,a.z-b.z)
 const routes=corners.map(a=>corners.map(b=>clear(a,b)?gap(a,b):Infinity))
 for(let k=0;k<corners.length;k++)
  for(const row of routes)
   for(let j=0;j<row.length;j++)row[j]=Math.min(row[j],row[k]+routes[k][j])
 function steer(p,goal){
  let next=goal
  if(!clear(p,goal)){
   let best=Infinity
   const ends=corners.map(c=>clear(c,goal)?gap(c,goal):Infinity)
   corners.forEach((c,i)=>{
    const start=gap(p,c)
    if(start>=best||!clear(p,c))return
    for(let j=0;j<ends.length;j++){
     const cost=start+routes[i][j]+ends[j]
     if(cost<best){best=cost;next=c}
    }
   })
  }
  return {x:next.x-p.x,z:next.z-p.z}
 }
 return {steer,clear}
}
function layout(scale){
 const resize=items=>items.map(rect=>rect.map(n=>n*scale))
 const obstacles=resize(walls)
 return {walls:obstacles,bushes:resize(bushes),...navigation(obstacles)}
}
const fields={1:layout(1),2:layout(2)}
const fieldFor=mode=>fields[fieldScale(mode)]
export const sausageScale=.5
const shotRadius=.13*sausageScale,pickupRadius=.85*sausageScale
const shotSpeed=7.5/HZ,shotLife=10/shotSpeed
function blocked(mode,point){
 const obstacles=fieldFor(mode).walls
 return obstacles.some(w=>length(...overlap(point,w))<shotRadius)
}
export function aimRange(mode,p,dx,dz){
 const size=length(dx,dz)
 if(!size)return 0
 for(let i=1;i<=shotLife;i++){
  const t=i*shotSpeed/size
  if(blocked(mode,{x:p.x+t*dx,z:p.z+t*dz}))return (i-1)*shotSpeed
 }
 return shotLife*shotSpeed
}
function autoAim(s,p){
 let nearest=null,best=Infinity
 for(const q of s.players){
  if(q.team===p.team||!visibleTo(p,q))continue
  const dx=q.x-p.x,dz=q.z-p.z,d=length(dx,dz)
  if(d>=best||d>shotLife*shotSpeed+fighterRadius+shotRadius)continue
  if(d>0&&aimRange(s.mode,p,dx,dz)+fighterRadius+shotRadius<d)continue
  nearest=d?{dx,dz}:{dx:p.dx,dz:p.dz}
  best=d
 }
 return nearest
}
function botTarget(s,p,distance,clear){
 const me=s.players[0]
 const soloBot=s.mode==='solo'&&p.id!==0
 const opponents=s.players.filter(q=>q.team!==p.team&&visibleTo(p,q))
  .sort((a,b)=>distance(a)-distance(b))
 if(!soloBot)return opponents[0]
 const rivals=opponents.filter(q=>q.id!==0)
 if(!visibleTo(p,me))return rivals[0]
 // Only two bots can seek the player. A nearby fight takes priority over searching.
 const gap=q=>length(q.x-me.x,q.z-me.z)
 const seekers=s.players.filter(q=>q.id!==0&&!q.dead&&visibleTo(q,me))
  .sort((a,b)=>gap(a)-gap(b)||a.id-b.id).slice(0,2)
 const seeking=seekers.includes(p)
 const inRange=q=>distance(q)<=10&&clear(p,q,shotRadius)
 const rival=rivals.find(inRange)
 if(!seeking)return rival??rivals[0]
 if(rival&&(!inRange(me)||distance(rival)<=distance(me)))return rival
 return me
}
export function bot(s,p){
 if(p.dead)return {}
 const {steer,clear}=fieldFor(s.mode)
 const distance=q=>length(q.x-p.x,q.z-p.z)
 const target=botTarget(s,p,distance,clear)
 const t=s.tick/90+p.id*2
 let destination=s.mode==='solo'&&target ? target : {x:1.55*Math.cos(t),z:1.55*Math.sin(t)}
 if(s.packs.length&&(s.mode==='hunt'||(p.power===1&&p.hp<=3))){
  destination=s.packs.slice().sort((a,b)=>distance(a)-distance(b))[0]
 }
 const move=dodge(s,p,clear)??steer(p,destination)
 if(!target||distance(target)>10)return move
 // Estimate flight time again after projecting the target's movement.
 let ticks=distance(target)/shotSpeed
 const aim={}
 for(let i=0;i<3;i++){
  aim.x=target.x+target.vx*ticks
  aim.z=target.z+target.vz*ticks
  ticks=distance(aim)/shotSpeed
 }
 const dx=aim.x-p.x,dz=aim.z-p.z
 const error=.04*Math.sin(t*4)
 return {...move,dx:dx-error*dz,dz:dz+error*dx,fire:ticks<=shotLife&&clear(p,aim,shotRadius)}
}

// One repeatable reaction per bot and shot, independent of the pickup RNG.
function reacts(p,b){
 const roll=(Math.imul(b.reactionSeed+p.id*7919,2654435761)>>>0)/2**32
 return roll<.55&&shotLife-b.life>=15+Math.floor(roll*12)
}

function dodge(s,p,clear){
 let move,nearest=2
 const scale=fieldScale(s.mode)
 for(const b of s.shots){
  if(b.team===p.team||!reacts(p,b))continue
  const x=p.x-b.x,z=p.z-b.z
  const along=x*b.dx+z*b.dz,side=z*b.dx-x*b.dz
  if(along<=0||along>=nearest||along>b.life*shotSpeed||Math.abs(side)>.65)continue
  if(!clear(b,p,shotRadius))continue
  const away=Math.sign(side)||1
  for(const sign of [away,-away]){
   const dx=-b.dz*sign,dz=b.dx*sign
   const end={x:p.x+dx*.75,z:p.z+dz*.75}
   if(Math.abs(end.x)>halfWidth*scale-fighterRadius||Math.abs(end.z)>halfDepth*scale-fighterRadius||!clear(p,end))continue
   move={x:dx,z:dz}
   nearest=along
   break
  }
 }
 return move
}
// One authoritative tick. Missing commands are idle.
export function step(s,inputs){
 if(s.winner>=0)return
 const scale=fieldScale(s.mode)
 const boundaryX=halfWidth*scale,boundaryZ=halfDepth*scale
 const obstacles=fieldFor(s.mode).walls
 s.tick++
 const hunt=s.mode==='hunt'
 if(s.packs.length<(hunt?maxPacks:4)&&s.tick>=s.nextDrop)drop(s)
 for(const p of s.players){
  if(s.mode==='solo'&&p.dead)continue
  if(s.tick%HZ===0&&p.ammo<maxAmmo)p.ammo++
  if(p.dead){if(!--p.dead)Object.assign(p,spawn(p.id,s.mode),{ammo:p.ammo});continue}
  const {x=0,z=0,auto=false}=inputs[p.id]||{}
  let {dx=0,dz=0,fire}=inputs[p.id]||{}
  const oldX=p.x,oldZ=p.z
  const speed=3.75/HZ/Math.max(1,length(x,z))
  p.x=clamp(p.x+x*speed,fighterRadius-boundaryX,boundaryX-fighterRadius)
  p.z=clamp(p.z+z*speed,fighterRadius-boundaryZ,boundaryZ-fighterRadius)
  for(const wall of obstacles){
   const [u,v]=overlap(p,wall),d=length(u,v)
   if(d&&d<fighterRadius){p.x+=u*(fighterRadius/d-1);p.z+=v*(fighterRadius/d-1)}
  }
  p.vx=p.x-oldX
  p.vz=p.z-oldZ
  const index=s.packs.findIndex(q=>length(q.x-p.x,q.z-p.z)<pickupRadius)
  if(index>=0){
   s.packs.splice(index,1)
   if(hunt){
    p.carried++
    s.score[p.team]++
   }else eat(p,1)
  }
  if(hunt){
   if(s.tick%eatInterval===0&&p.carried){
    eat(p,p.carried)
    p.carried=0
   }
   if(s.score[p.team]>=huntGoal){
    s.winner=p.team
    return
   }
  }
  if(auto){
   const target=autoAim(s,p)
   fire=!!target
   if(target){dx=target.dx;dz=target.dz}
  }
  const manual=fire&&(dx||dz)
  const facingX=manual?dx:x,facingZ=manual?dz:z
  const aim=length(facingX,facingZ)
  if(aim){p.dx=facingX/aim;p.dz=facingZ/aim}
  if(p.reveal)p.reveal--
  if(p.cool)p.cool--
  if(fire&&!p.cool&&p.ammo){
   p.ammo--
   if(p.id===0)s.stats.fired++
   p.reveal=HZ
   p.cool=p.id&&!s.humans?.[p.id]?31:17
   const {x,z,dx,dz,team}=p
   const charged=p.charge>=superGoal
   if(charged)p.charge=0
   const reactionSeed=s.seed+Math.imul(s.tick,1664525)+p.id
   s.shots.push({x,z,dx,dz,team,reactionSeed,shooter:p.id,life:shotLife,charged,damage:(charged?5:1)*p.power})
  }
 }
 s.shots=s.shots.filter(b=>{
  if(s.mode==='solo'&&s.winner>=0)return false
  b.x+=b.dx*shotSpeed;b.z+=b.dz*shotSpeed
  if(blocked(s.mode,b))return false
  const p=s.players.find(p=>!p.dead&&p.team!==b.team&&length(p.x-b.x,p.z-b.z)<fighterRadius+shotRadius)
  if(p){
   if(b.shooter===0)s.stats.hits++
   const far=shotLife-b.life+1>=shotLife/2
   p.hp=Math.max(0,p.hp-b.damage*(far?2:1))
   const shooter=s.players[b.shooter]
   shooter.charge=Math.min(superGoal,shooter.charge+(b.charged?superGoal/2:1))
   if(s.events&&b.charged)s.events[b.shooter].superHitUntil=s.tick+HZ
   if(b.charged&&b.shooter===0)s.superHitUntil=s.tick+HZ
   if(!p.hp){
    if(s.events&&!shooter.dead&&++shooter.streak===3)s.events[b.shooter].tripleAt=s.tick
    if(b.shooter===0){
     s.stats.kills++
     if(!s.events&&!shooter.dead&&++shooter.streak===3)s.tripleAt=s.tick
    }
    if(p.id===0)s.stats.deaths++
    p.carried=0
    p.dead=s.mode==='solo'?1:150
    if(s.mode==='solo'){
     const alive=s.players.filter(q=>!q.dead)
     if(p.id===0)s.stats.place=alive.length+1
     if(alive.length===2)s.duelUntil=s.tick+2*HZ
     if(alive.length===1){
      s.winner=alive[0].id
      if(s.winner===0)s.stats.place=1
     }
    }
    if(s.mode==='ko'&&s.winner<0&&++s.score[b.team]>=koGoal)s.winner=b.team
   }
   return false
  }
  return --b.life>0
 })
 if(s.mode!=='control')return
 const teams=new Set(s.players.filter(p=>!p.dead&&length(p.x,p.z)<=radius*scale).map(p=>p.team))
 s.owner=teams.size===1?[...teams][0]:teams.size?-2:-1
 if(s.owner>=0&&++s.score[s.owner]>=goal)s.winner=s.owner
}
