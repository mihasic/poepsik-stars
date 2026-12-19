import test from 'node:test'
import assert from 'node:assert/strict'
import {create,step,bot,goal,HZ} from './game.js'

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
 assert.ok(s.players[0].z>=-1.161)
 assert.equal(s.players[1].hp,3)
})
test('eliminated fighters return at full health',()=>{
 const s=create()
 Object.assign(s.players[1],{x:-14,z:1,hp:1})
 step(s,[{dx:1,fire:true}])
 step(s,[])
 step(s,[])
 assert.equal(s.players[1].dead,150)
 for(let i=0;i<150;i++)step(s,[])
 assert.equal(s.players[1].hp,3)
 assert.equal(s.players[1].x,15)
})
test('bot match finishes and commands replay from JSON snapshots',()=>{
 const s=create(42), replay=JSON.parse(JSON.stringify(s)), reached=new Set()
 for(let i=0;i<180*HZ&&s.winner<0;i++){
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
test('ammo stacks every second and sausages only heal injured fighters',()=>{
 const s=create(5),p=s.players[0]
 for(let i=0;i<HZ-1;i++)step(s,[])
 assert.equal(p.ammo,3)
 step(s,[])
 assert.ok(s.players.every(q=>q.ammo===4))
 s.packs.push({x:p.x,z:p.z})
 step(s,[])
 assert.equal(p.hp,p.maxHp)
 assert.equal(s.packs.length,4)
 p.hp-=2
 step(s,[])
 assert.equal(p.hp,p.maxHp-1)
 assert.equal(s.packs.length,3)
 assert.equal(p.ammo,4)
})

test('Team KO ignores ring control and ends on the fifth elimination',()=>{
 const s=create(42)
 s.mode='ko'
 Object.assign(s.players[2],{x:0,z:0})
 for(let i=1;i<=5;i++){
  Object.assign(s.players[1],{x:-14,z:1,hp:1,dead:0})
  step(s,[{dx:1,fire:true}])
  step(s,[])
  step(s,[])
  assert.deepEqual(s.score,[i,0])
  assert.equal(s.winner,i===5?0:-1)
  if(i<5)for(let tick=0;tick<150;tick++)step(s,[])
 }
})
