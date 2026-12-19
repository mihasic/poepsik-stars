export const HZ=60, goal=30*HZ, radius=2.6
export const halfWidth=20, halfDepth=13, fighterRadius=.34
export const bushes=[
 [-10,1,4,3],[10,-1,4,3],[-5,-4,4,2],[5,4,4,2],
 [-2,3.7,2,2],[2,-3.7,2,2],[-14,-6,5,3],[14,6,5,3],
 [-9,8,4,3],[9,-8,4,3],[0,-9,5,2],[0,9,5,2]
]
export function concealed(p){
 return !p.reveal && bushes.some(([x,z,w,h])=>Math.abs(p.x-x)<=w/2&&Math.abs(p.z-z)<=h/2)
}
export function visibleTo(viewer,p){
 return !p.dead && (viewer.team===p.team || !concealed(p) ||
  (!viewer.dead && Math.hypot(viewer.x-p.x,viewer.z-p.z)<=2))
}
export const walls=[[-6,-2,4,1],[6,2,4,1],[-4,3,1,3],[4,-3,1,3],[-1,-5,2,1],[1,5,2,1],[-13,5,1,5],[13,-5,1,5],[-10,-6,1,4],[10,6,1,4],[-5,8,4,1],[5,-8,4,1],[-16,-3,3,1],[16,3,3,1]]
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b))
const length=Math.hypot
function spawn(id){
 const maxHp=id===0?5:3
 const sign=id%2?1:-1
 return {id,team:id%2,x:sign*(id<2?15:16),z:sign*(id<2?-1:2.5),ammo:startingAmmo,maxHp,hp:maxHp,reveal:0,dead:0,cool:0,dx:-sign,dz:0}
}
export const maxPacks=4
const startingAmmo=3
// Keep randomness in match state so snapshots replay the same drops.
function random(s){
 s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0
 return s.seed/4294967296
}
function drop(s){
 const sites=[]
 for(const side of [-1,1]){
  for(const [x,z] of [[13,0],[9,3],[7,0],[5,-5],[3,0],[2,2.4],[6,6],[1,-3.3]]){
   const spot={x:side*x,z:side*z}
   if([...s.packs,...s.players].every(q=>length(q.x-spot.x,q.z-spot.z)>1.6))sites.push(spot)
  }
 }
 if(sites.length)s.packs.push(sites[Math.floor(random(s)*sites.length)])
 s.nextDrop=s.tick+Math.round(HZ*(4+random(s)*2))
}
export const koGoal=5
export function create(seed=Math.floor(Math.random()*2**32)){
 const s={seed,mode:"control",packs:[],tick:0,players:[0,1,2,3].map(spawn),shots:[],score:[0,0],owner:-1,winner:-1}
 for(let i=0;i<3;i++)drop(s)
 return s
}
function overlap(p,[x,z,w,h]){
 return [p.x-clamp(p.x,x-w/2,x+w/2),p.z-clamp(p.z,z-h/2,z+h/2)]
}
// Route around expanded wall corners so a fighter's whole body fits.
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
export function bot(s,p){
 if(p.dead)return {}
 const distance=q=>length(q.x-p.x,q.z-p.z)
 if(p.hp===1&&s.packs.length){
  const pack=s.packs.slice().sort((a,b)=>distance(a)-distance(b))[0]
  return {...steer(p,pack),dx:pack.x-p.x,dz:pack.z-p.z}
 }
 const target=s.players.filter(q=>q.team!==p.team&&visibleTo(p,q)).sort((a,b)=>distance(a)-distance(b))[0]
 const t=s.tick/90+p.id*2
 const dx=(target?.x??0)-p.x,dz=(target?.z??0)-p.z
 const d=length(dx,dz)||1
 const error=.16*Math.sin(t*4)
 return {...steer(p,{x:1.55*Math.cos(t),z:1.55*Math.sin(t)}),
 dx:dx/d-error*dz/d,dz:dz/d+error*dx/d,fire:!!target&&d<9&&clear(p,target,.13)}
}
// One authoritative tick. Missing commands are idle.
export function step(s,inputs){
 if(s.winner>=0)return
 s.tick++
 if(s.packs.length<maxPacks&&s.tick>=s.nextDrop)drop(s)
 for(const p of s.players){
  if(s.tick%HZ===0)p.ammo++
  if(p.dead){if(!--p.dead)Object.assign(p,spawn(p.id),{ammo:p.ammo});continue}
  const {x=0,z=0,dx=0,dz=0,fire}=inputs[p.id]||{}
  const speed=5/HZ/Math.max(1,length(x,z))
  p.x=clamp(p.x+x*speed,fighterRadius-halfWidth,halfWidth-fighterRadius)
  p.z=clamp(p.z+z*speed,fighterRadius-halfDepth,halfDepth-fighterRadius)
  for(const wall of walls){
   const [u,v]=overlap(p,wall),d=length(u,v)
   if(d&&d<fighterRadius){p.x+=u*(fighterRadius/d-1);p.z+=v*(fighterRadius/d-1)}
  }
  const index=s.packs.findIndex(q=>length(q.x-p.x,q.z-p.z)<.85)
  if(index>=0&&p.hp<p.maxHp){s.packs.splice(index,1);p.hp++}
  const manual=fire&&(dx||dz)
  const facingX=manual?dx:x,facingZ=manual?dz:z
  const aim=length(facingX,facingZ)
  if(aim){p.dx=facingX/aim;p.dz=facingZ/aim}
  if(p.reveal)p.reveal--
  if(p.cool)p.cool--
  if(fire&&!p.cool&&p.ammo){
   p.ammo--
   p.reveal=HZ
   p.cool=p.id?31:17
   const {x,z,dx,dz,team}=p
   s.shots.push({x,z,dx,dz,team,life:40})
  }
 }
 s.shots=s.shots.filter(b=>{
  b.x+=b.dx*.25;b.z+=b.dz*.25
  if(walls.some(w=>length(...overlap(b,w))<.13))return false
  const p=s.players.find(p=>!p.dead&&p.team!==b.team&&length(p.x-b.x,p.z-b.z)<fighterRadius+.13)
  if(p){
   if(!--p.hp){
    p.dead=150
    if(s.mode==='ko'&&s.winner<0&&++s.score[b.team]>=koGoal)s.winner=b.team
   }
   return false
  }
  return --b.life>0
 })
 if(s.mode==='ko')return
 const teams=new Set(s.players.filter(p=>!p.dead&&length(p.x,p.z)<=radius).map(p=>p.team))
 s.owner=teams.size===1?[...teams][0]:teams.size?-2:-1
 if(s.owner>=0&&++s.score[s.owner]>=goal)s.winner=s.owner
}
