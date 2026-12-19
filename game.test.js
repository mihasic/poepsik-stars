import test from 'node:test'
import assert from 'node:assert/strict'
import {create,aimRange,matchOver,shotStats,trophyPath,trophyChange,trophyResult,step,bot,goal,HZ} from './game.js'

test('control does not stack and contesting freezes progress',()=>{
 const s=create()
 for(const i of [0,2])Object.assign(s.players[i],{x:0,z:0})
 step(s,[])
 s.players[1].x=0
 step(s,[])
 assert.equal(s.owner,-2)
 assert.deepEqual(s.score,[1,0])
})
test('cover stops movement and shots',()=>{
 const s=create()
 Object.assign(s.players[0],{x:-6,z:0})
 Object.assign(s.players[1],{x:-6,z:-4})
 for(let i=0;i<120;i++)step(s,[{z:-1,dz:-1,fire:true}])
 assert.ok(s.players[0].z>=-1.33)
 assert.equal(s.players[1].hp,10)
})
test('eliminated fighters return at full health',()=>{
 const s=create()
 Object.assign(s.players[1],{x:-14,z:1,hp:1})
 step(s,[{dx:1,fire:true}])
 for(let i=0;i<6;i++)step(s,[])
 assert.equal(s.players[1].dead,150)
 for(let i=0;i<150;i++)step(s,[])
 assert.equal(s.players[1].hp,10)
 assert.equal(s.players[1].x,15)
})
test('bot match finishes and commands replay from JSON snapshots',()=>{
 const s=create(42), replay=JSON.parse(JSON.stringify(s)), reached=new Set()
 for(let i=0;i<300*HZ&&s.winner<0;i++){
  const commands=s.players.map(p=>bot(s,p))
  step(s,commands)
  step(replay,commands)
  for(const p of s.players)if(Math.hypot(p.x,p.z)<2.6)reached.add(p.id)
 }
 assert.equal(reached.size,4)
 assert.equal(s.score[s.winner],goal)
 step(s,[])
 assert.deepEqual(s,replay)
})
test('ammo refills up to three and one sausage boosts even a healthy fighter',()=>{
 const s=create(5),p=s.players[0]
 for(let i=0;i<HZ-1;i++)step(s,[])
 assert.equal(p.ammo,3)
 step(s,[])
 assert.ok(s.players.every(q=>q.ammo===3))
 s.packs.push({x:p.x,z:p.z})
 step(s,[])
 assert.equal(p.hp,p.maxHp)
 assert.equal(p.hp,15)
 s.packs.push({x:p.x,z:p.z})
 p.hp-=2
 step(s,[])
 assert.equal(p.hp,p.maxHp-2)
 assert.equal(s.packs.length,3)
 assert.equal(p.ammo,3)
})

test('Team KO ignores ring control and ends on the fifth elimination',()=>{
 const s=create(42)
 s.mode='ko'
 Object.assign(s.players[2],{x:0,z:0})
 for(let i=1;i<=5;i++){
  Object.assign(s.players[1],{x:-14,z:1,hp:1,dead:0})
  step(s,[{dx:1,fire:true}])
  for(let i=0;i<6;i++)step(s,[])
  assert.deepEqual(s.score,[i,0])
  assert.equal(s.winner,i===5?0:-1)
  if(i<5)for(let tick=0;tick<150;tick++)step(s,[])
 }
})

test('solo has ten independent competitors and no respawns',()=>{
 const s=create(42,'solo')
 assert.equal(s.players.length,10)
 assert.equal(new Set(s.players.map(p=>p.team)).size,10)
 Object.assign(s.players[2],{x:-33,z:0,hp:1})
 step(s,[{dx:1,fire:true}])
 for(let i=0;i<180;i++)step(s,[])
 assert.ok(s.players[2].dead)
 assert.equal(matchOver(s),false)
 Object.assign(s.players[4],{x:-33,z:0})
 s.players[0].hp=1
 step(s,{4:{dx:-1,fire:true}})
 for(let i=0;i<6;i++)step(s,[])
 assert.ok(s.players[0].dead)
 assert.equal(matchOver(s),true)
 assert.equal(s.winner,-1)
})

test('solo awards victory to the last surviving fighter',()=>{
 const s=create(2,'solo')
 while(s.tick<60*HZ&&s.winner<0)step(s,s.players.map(p=>bot(s,p)))
 const survivors=s.players.filter(p=>!p.dead)
 assert.equal(survivors.length,1)
 assert.equal(s.winner,survivors[0].id)
 assert.equal(matchOver(s),true)
})

test('Solo and Worstjesjacht have twice the width and depth of Control and Team KO',()=>{
 for(const mode of ['solo','control','ko','hunt']){
  const s=create(42,mode)
  const p=s.players[0]
  const large=mode==='solo'||mode==='hunt'
  Object.assign(p,{x:18,z:12})
  for(let i=0;i<1200;i++)step(s,[{x:1,z:1}])
  assert.equal(p.x,(large?40:20)-.17)
  assert.equal(p.z,(large?26:13)-.17)
 }
})

test('each mode replenishes spent ammo without exceeding three',()=>{
 for(const mode of ['solo','control','ko','hunt']){
  const s=create(42,mode)
  step(s,[{fire:true}])
  assert.equal(s.players[0].ammo,2)
  while(s.tick<HZ)step(s,[])
  assert.equal(s.players[0].ammo,3)
  for(let i=0;i<3*HZ;i++)step(s,[])
  assert.ok(s.players.every(p=>p.ammo===3))
 }
})

test('personal stats count final hits and deaths across respawns and reset each match',()=>{
 for(const mode of ['control','ko','solo','hunt']){
  const s=create(42,mode)
  const [me,enemy,ally,other]=s.players
  function eliminate(shooter,victim,x){
   Object.assign(shooter,{x,z:0})
   Object.assign(victim,{x:x+1,z:0,hp:1})
   step(s,{[shooter.id]:{dx:1,fire:true}})
   for(let i=0;i<6;i++)step(s,[])
   assert.ok(victim.dead)
  }
  eliminate(ally,other,1)
  assert.deepEqual(s.stats,{fired:0,hits:0,kills:0,deaths:0})
  eliminate(me,enemy,-3)
  assert.deepEqual(s.stats,{fired:1,hits:1,kills:1,deaths:0})
  for(let i=0;i<150;i++)step(s,[])
  const rival=mode==='solo'?s.players[4]:enemy
  eliminate(rival,me,-3)
  assert.equal(s.stats.kills,1)
  assert.equal(s.stats.deaths,1)
  if(mode==='solo')assert.equal(s.stats.place,8)
  else assert.equal(s.stats.place,undefined)
  if(mode!=='solo'){
   for(let i=0;i<150;i++)step(s,[])
   eliminate(me,enemy,-3)
   assert.deepEqual(s.stats,{fired:2,hits:2,kills:2,deaths:1})
  }
  assert.deepEqual(create(42,mode).stats,{fired:0,hits:0,kills:0,deaths:0})
 }
})

test('solo placement runs from tenth to first and stays fixed after elimination',()=>{
 for(let place=1;place<=10;place++){
  const s=create(42,'solo')
  for(const p of s.players.slice(Math.max(2,place)))p.dead=1
  const victim=place===1?1:0
  Object.assign(s.players[victim],{x:1,z:0,hp:1})
  Object.assign(s.players[1-victim],{x:0,z:0})
  step(s,{[1-victim]:{dx:1,fire:true}})
  for(let i=0;i<6;i++)step(s,[])
  assert.equal(matchOver(s),true)
  assert.equal(s.stats.place,place)
  assert.equal(trophyChange(s),[10,8,6,4,2,0,-2,-4,-6,-8][place-1])
 }
})

test('auto aim picks the closest exposed opponent, ignoring allies, bushes and walls',()=>{
 const s=create(42)
 const [me,enemy,ally,other]=s.players
 Object.assign(me,{x:-6,z:0})
 Object.assign(ally,{x:-5,z:0})
 Object.assign(enemy,{x:-6,z:-3,reveal:10})
 Object.assign(other,{x:1,z:0})
 assert.equal(aimRange(s.mode,me,0,-1),1.375)
 assert.equal(aimRange(s.mode,me,1,0),10)
 step(s,[{auto:true}])
 assert.equal(s.shots[0].dx,1)
 Object.assign(enemy,{x:-10,z:1,reveal:0})
 me.cool=0
 step(s,[{auto:true}])
 assert.equal(s.shots[1].dx,1)
 enemy.reveal=10
 me.cool=0
 step(s,[{auto:true}])
 assert.ok(s.shots[2].dx<0)
})

test('auto aim saves ammo when nobody is in range',()=>{
 for(const mode of ['solo','control','ko','hunt']){
  const s=create(42,mode)
  step(s,[{auto:true}])
  assert.equal(s.players[0].ammo,3)
  assert.equal(s.shots.length,0)
 }
})

function duel(distance=1){
 const s=create(42,'ko')
 s.packs=[]
 Object.assign(s.players[0],{x:-6,z:0})
 Object.assign(s.players[1],{x:-6+distance,z:0})
 return s
}
function shoot(s,dx=1){
 step(s,[{dx,fire:true}])
 for(let i=1;i<HZ;i++)step(s,[])
}
test('five hits load the next attack and a super hit refunds half',()=>{
 const s=duel(),[me,target]=s.players
 for(let i=0;i<5;i++)shoot(s)
 assert.equal(target.hp,5)
 assert.equal(me.charge,5)
 shoot(s)
 assert.equal(target.hp,0)
 assert.equal(me.charge,2.5)
 assert.ok(s.superHitUntil>s.tick)
})
test('a missed super is spent and the next attack is normal',()=>{
 const s=duel(),[me,target]=s.players
 me.charge=5
 shoot(s,-1)
 assert.equal(me.charge,0)
 assert.equal(s.stats.hits,0)
 assert.equal(s.superHitUntil,undefined)
 shoot(s)
 assert.equal(target.hp,9)
})
test('range and sausage bonuses multiply damage but each hit counts once',()=>{
 const s=duel(7),[me,target]=s.players
 shoot(s)
 assert.equal(target.hp,8)
 s.packs.push({x:me.x,z:me.z})
 shoot(s)
 assert.equal(target.hp,4)
 assert.equal(me.charge,2)
 assert.equal(s.stats.hits,2)
 me.charge=5
 shoot(s)
 assert.equal(target.hp,0)
 assert.equal(s.score[0],1)
 assert.equal(s.stats.hits,3)
})

test('solo announces the final two once for two seconds',()=>{
 const s=create(42,'solo')
 for(const p of s.players.slice(3))p.dead=1
 Object.assign(s.players[1],{x:-33,z:0,hp:1})
 step(s,[{dx:1,fire:true}])
 assert.equal(s.duelUntil,undefined)
 while(s.shots.length)step(s,[])
 const end=s.tick+2*HZ
 assert.equal(s.duelUntil,end)
 for(let i=0;i<3*HZ;i++)step(s,[])
 assert.equal(s.duelUntil,end)
})

test('triple KO triggers only on the third personal kill in one life',()=>{
 const s=duel(),[me,enemy]=s.players
 function kill(){
  Object.assign(enemy,{x:-5,z:0,dead:0,hp:1})
  shoot(s)
 }
 kill()
 kill()
 assert.equal(s.tripleAt,undefined)
 Object.assign(enemy,{x:-5,z:0,dead:0})
 me.hp=1
 step(s,{1:{dx:-1,fire:true}})
 for(let i=0;i<160;i++)step(s,[])
 Object.assign(me,{x:-6,z:0})
 kill()
 kill()
 assert.equal(s.tripleAt,undefined)
 kill()
 const event=s.tripleAt
 assert.ok(event>0)
 kill()
 assert.equal(s.tripleAt,event)
})

test('fighters walk 3.75 units and shots travel 7.5 units per second',()=>{
 const s=duel(9)
 step(s,[{dx:1,fire:true}])
 for(let i=1;i<HZ;i++)step(s,[{x:1}])
 assert.equal(s.shots[0].x,1.5)
 step(s,[{x:1}])
 assert.ok(Math.abs(s.players[0].x+2.25)<1e-9)
 assert.equal(aimRange(s.mode,s.players[0],1,0),10)
})

test('each sausage doubles damage until respawn, with HP added only once',()=>{
 const s=duel(),[me,enemy]=s.players
 enemy.hp=50
 for(const power of [2,4,8,16]){
  s.packs.push({x:me.x,z:me.z})
  const before=enemy.hp
  shoot(s)
  assert.equal(before-enemy.hp,power)
  assert.equal(me.hp,15)
 }
 me.hp=1
 step(s,{1:{dx:-1,fire:true}})
 for(let i=0;i<160;i++)step(s,[])
 assert.equal(me.power,1)
 assert.equal(me.hp,10)
})

test('bot leads a moving target across an open lane',()=>{
 const s=duel(4),[me,enemy]=s.players
 me.x=0
 enemy.x=4
 step(s,[{z:1}])
 const attack=bot(s,enemy)
 assert.ok(attack.fire&&attack.dz>0)
 step(s,[{z:1},attack])
 for(let i=0;i<42;i++)step(s,[{z:1}])
 assert.equal(me.hp,9)
})

test('bot sidesteps an incoming shot while able to return fire',()=>{
 const s=duel(5),[,enemy]=s.players
 step(s,[{dx:1,fire:true}])
 for(let i=1;i<25;i++)step(s,[])
 for(let i=0;i<20;i++)step(s,{1:bot(s,enemy)})
 assert.ok(Math.abs(enemy.z)>.47)
 assert.equal(enemy.hp,10)
 assert.ok(enemy.ammo<3)
})

test('control scores up to the edge of the ring',()=>{
 const s=create(42)
 Object.assign(s.players[0],{x:2.6,z:0})
 step(s,[])
 assert.equal(s.owner,0)
 s.players[0].x=2.61
 step(s,[])
 assert.equal(s.owner,-1)
})

test('shots miss just outside the smaller fighter and projectile radii',()=>{
 for(const offset of [.23,.24]){
  const s=duel(2)
  s.players[1].z=offset
  shoot(s)
  assert.equal(s.players[1].hp,offset<.235?9:10)
 }
})

test('Worstjesjacht scores for both teammates immediately and eats together every ten seconds',()=>{
 const s=create(42,'hunt')
 assert.deepEqual(s.players.map(p=>p.team),[0,1,0,1])
 const [me,enemy,ally]=s.players
 const spot=p=>({x:p.x,z:p.z})
 s.packs=[spot(me),spot(ally),spot(enemy)]
 step(s,[])
 s.packs.push(spot(me))
 while(s.tick<10*HZ-1)step(s,[])
 assert.deepEqual(s.score,[3,1])
 assert.equal(me.carried,2)
 assert.equal(me.power,1)
 assert.equal(me.hp,10)
 step(s,[])
 assert.deepEqual(s.players.map(p=>p.carried),[0,0,0,0])
 assert.deepEqual(s.players.map(p=>p.power),[4,2,2,1])
 assert.equal(me.hp,15)
 assert.deepEqual(s.score,[3,1])
 s.packs.push(spot(me))
 while(s.tick<20*HZ)step(s,[])
 assert.equal(me.power,8)
 assert.equal(me.carried,0)
 assert.deepEqual(s.score,[4,1])
})

test('Worstjesjacht keeps team points but clears uneaten sausages on KO',()=>{
 const s=create(42,'hunt')
 const [me,enemy]=s.players
 me.hp=1
 Object.assign(enemy,{x:me.x+1,z:me.z})
 s.packs=[{x:me.x,z:me.z}]
 step(s,{1:{dx:-1,fire:true}})
 for(let i=0;i<6;i++)step(s,[])
 assert.ok(me.dead)
 assert.equal(me.carried,0)
 assert.deepEqual(s.score,[1,0])
})

test('Worstjesjacht bots collect until the first team reaches 30, then play freezes',()=>{
 const s=create(42,'hunt')
 while(!matchOver(s)&&s.tick<120*HZ)step(s,s.players.map(p=>bot(s,p)))
 assert.equal(s.score[s.winner],30)
 assert.ok(s.score[1-s.winner]<30)
 const end=structuredClone(s)
 step(s,[{x:1}])
 assert.deepEqual(s,end)
})

test('Solo reserves the player for two hunters and reassigns a free spot',()=>{
 const s=create(42,'solo')
 const [me,a,b,c,d]=s.players
 for(const p of s.players.slice(5))p.dead=1
 Object.assign(me,{x:0,z:0})
 Object.assign(a,{x:12,z:0})
 Object.assign(b,{x:-12,z:0})
 Object.assign(c,{x:24,z:0})
 Object.assign(d,{x:-24,z:0})
 assert.equal(bot(s,a).x,-12)
 assert.equal(bot(s,b).x,12)
 assert.equal(bot(s,c).x,-12)
 assert.equal(bot(s,d).x,12)
 a.dead=1
 assert.equal(bot(s,c).x,-24)
 assert.equal(bot(s,d).x,12)
})

test('Solo seekers shoot each other when closer, then turn to a nearer player',()=>{
 const s=create(42,'solo')
 s.players.length=3
 const [me,a,b]=s.players
 Object.assign(me,{x:0,z:0})
 Object.assign(a,{x:5,z:0})
 Object.assign(b,{x:5,z:1})
 const first=bot(s,a),second=bot(s,b)
 assert.ok(first.fire&&first.dz>0)
 assert.ok(second.fire&&second.dz<0)
 step(s,[{},first,second])
 for(let i=0;i<10;i++)step(s,[])
 assert.equal(a.hp,9)
 assert.equal(b.hp,9)
 assert.equal(me.hp,10)
 me.x=4.5
 assert.ok(bot(s,a).dx<0)
})

test('Solo hunters respect bushes and pursue a player who reveals themselves',()=>{
 const s=create(42,'solo')
 const [me,hunter]=s.players
 for(const p of s.players.slice(2))p.dead=1
 Object.assign(me,{x:-20,z:2})
 Object.assign(hunter,{x:-14,z:2})
 assert.ok(!bot(s,hunter).fire)
 me.reveal=HZ
 assert.ok(bot(s,hunter).fire)
})

test('Solo bots sometimes dodge head-on shots but cannot dodge every shot',()=>{
 let hits=0
 for(let seed=1;seed<=100;seed++){
  const s=create(seed,'solo')
  s.players.length=2
  s.packs=[]
  const [me,enemy]=s.players
  Object.assign(me,{x:0,z:0})
  Object.assign(enemy,{x:5,z:0})
  step(s,[{dx:1,fire:true},bot(s,enemy)])
  while(s.shots.some(b=>b.shooter===0))step(s,{1:bot(s,enemy)})
  if(enemy.hp<10)hits++
 }
 assert.ok(hits>=30&&hits<=60,`Hit ${hits} of 100 shots`)
})

test('smaller sausages require a closer approach to collect',()=>{
 const s=duel()
 const me=s.players[0]
 s.packs.push({x:me.x+.43,z:me.z})
 step(s,[])
 assert.equal(me.power,1)
 step(s,[{x:1}])
 assert.equal(me.power,2)
})

test('team trophies reward wins and deduct losses only for finished matches',()=>{
 for(const mode of ['control','ko','hunt']){
  const s=create(42,mode)
  assert.equal(trophyChange(s),null)
  s.winner=0
  assert.equal(trophyChange(s),5)
  s.winner=1
  assert.equal(trophyChange(s),-2)
 }
 assert.equal(trophyChange(create(42,'solo')),null)
})

test('losses cannot deduct more trophies than the current total',()=>{
 const team=create(42,'ko')
 team.winner=1
 assert.equal(trophyChange(team,0),0)
 assert.equal(trophyChange(team,1),-1)
 assert.equal(trophyChange(team,5),-2)
 const solo=create(42,'solo')
 solo.players[0].dead=1
 solo.stats.place=10
 assert.equal(trophyChange(solo,3),-3)
 assert.equal(trophyChange(solo,0),0)
})

test('win bonuses start on the second win, cap at ten and reset after defeat',()=>{
 const s=create(42,'ko')
 assert.equal(trophyResult(s,20,3),null)
 s.winner=0
 let wins=0
 for(const bonus of [0,1,2,3,4,5,6,7,8,9,10,10,10]){
  const result=trophyResult(s,20,wins)
  wins++
  assert.deepEqual(result,{wins,bonus,change:5+bonus})
 }
 s.winner=1
 assert.deepEqual(trophyResult(s,1,wins),{wins:0,bonus:0,change:-1})
})

test('only Solo podium finishes continue the shared win streak',()=>{
 const s=create(42,'solo')
 s.players[0].dead=1
 for(let place=2;place<=10;place++){
  s.stats.place=place
  const bonus=place<=3?2:0
  assert.deepEqual(trophyResult(s,20,2),{wins:bonus?3:0,bonus,change:12-2*place+bonus})
 }
 s.players[0].dead=0
 s.winner=0
 s.stats.place=1
 assert.deepEqual(trophyResult(s,20,11),{wins:12,bonus:10,change:20})
})

test('trophy path pays 500 per hundred, including existing trophies and overshoots',()=>{
 assert.deepEqual(trophyPath(99),{steps:0,coins:0,earned:0,next:100})
 assert.deepEqual(trophyPath(100),{steps:1,coins:500,earned:500,next:200})
 assert.deepEqual(trophyPath(207,1),{steps:2,coins:1000,earned:500,next:300})
 assert.deepEqual(trophyPath(345),{steps:3,coins:1500,earned:1500,next:400})
})

test('trophy path keeps coins after a loss and never pays twice on a repeat or reload',()=>{
 for(const total of [0,98,100,101]){
  assert.deepEqual(trophyPath(total,1),{steps:1,coins:500,earned:0,next:200})
 }
})

test('accuracy counts only fired rounds and rounds the percentage',()=>{
 const s=duel()
 assert.deepEqual(shotStats(s.stats),{misses:0,accuracy:0})
 shoot(s)
 assert.deepEqual(shotStats(s.stats),{misses:0,accuracy:100})
 shoot(s,-1)
 shoot(s)
 assert.deepEqual(shotStats(s.stats),{misses:1,accuracy:67})
 s.players[0].ammo=0
 step(s,[{dx:1,fire:true}])
 assert.equal(s.stats.fired,3)
})
