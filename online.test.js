import {mesh} from './mesh.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {merge} from './leaderboard.js'
import {lobby} from './lobby.js'

const id=n=>String(n).padStart(32,'0')
test('scores converge despite replays, malformed rows and forged local updates',()=>{
 const a=[[id(1),5],[id(2),2]],b=[[id(2),7],[id(1),3]]
 const combined=merge(a,b,id(0))
 assert.deepEqual(combined,merge(b,a,id(0)))
 assert.deepEqual(merge(combined,[...b,null,['fake',9],[id(3),-1],[id(0),100]],id(0)),combined)
 assert.equal(merge([],Array.from({length:101},(_,i)=>[id(i),1]),id(999)).length,100)
})

class Client extends EventTarget {
 readyState=1
 send(data){this.last=JSON.parse(data)}
 post(msg){this.dispatchEvent(new MessageEvent('message',{data:JSON.stringify(msg)}))}
 close(){this.readyState=3;this.dispatchEvent(new Event('close'))}
}
test('single lobby enforces capacity, fills a vacated seat',t=>{
 const connect=lobby()
 const clients=Array.from({length:5},(_,i)=>{
  const c=new Client()
  connect(c);c.post({id:id(i)})
  return c
 })
 t.after(()=>clients.forEach(c=>c.close()))
 assert.deepEqual(clients.map(c=>c.last.slot),[0,1,2,3,-1])
 clients[1].close()
 clients[4].post({type:'join'})
 assert.equal(clients[4].last.slot,1)
})
test('ready starts one shared simulation, ignores forged state, bots replace leavers',async t=>{
 const connect=lobby()
 const a=new Client(),b=new Client()
 t.after(()=>{a.close();b.close()})
 connect(a);a.post({id:id(1)})
 connect(b);b.post({id:id(2)})
 a.post({type:'ready'})
 assert.equal(a.last.busy,false)
 b.post({type:'ready'})
 assert.equal(a.last.busy,true)
 a.post({type:'input',x:1,winner:1})
 b.close()
 await new Promise(resolve=>setTimeout(resolve,200))
 assert.equal(a.last.type,'frame')
 assert.equal(a.last.game.winner,-1)
 assert.ok(a.last.game.players[0].x>-15)
 assert.deepEqual(a.last.game.humans,[true,false,false,false])
})
test('a complete match reports the same winner and reopens the lobby',t=>{
 t.mock.timers.enable({apis:['Date','setInterval','setTimeout'],now:100000})
 const connect=lobby()
 const a=new Client(),b=new Client()
 for(const [i,c] of [a,b].entries()){
  connect(c);c.post({id:id(i)})
  c.send=data=>{
   const m=JSON.parse(data)
   if(m.game?.winner>=0)c.win=m.game.winner
   c.last=m
  }
  c.post({type:'ready'})
 }
 for(let i=0;i<6000&&a.win===undefined;i++)t.mock.timers.tick(100)
 assert.ok([0,1].includes(a.win))
 assert.equal(a.win,b.win)
 assert.equal(a.last.busy,false)
 a.close();b.close()
})

test('peers elect a host, share scores, keep late arrivals waiting and regroup after host loss',t=>{
 t.mock.timers.enable({apis:['Date','setInterval','setTimeout'],now:100000})
 const peers=new Map(),queue=[]
 function flush(){
  while(queue.length)queue.shift()()
 }
 function join(peerId,n){
  const peer={frames:[],scores:[]}
  const action={
   onMessage:fn=>peer.receive=fn,
   async send(data,{target}){
    for(const [key,p] of peers)if(key!==peerId&&(!target||target===key)){
     const copy=structuredClone(data)
     queue.push(()=>p.receive(copy,{peerId}))
    }
   }
  }
  const room={
   makeAction:()=>action,
   onPeerJoin:fn=>peer.join=fn,
   onPeerLeave:fn=>peer.leave=fn,
   async leave(){
    peers.delete(peerId)
    for(const p of peers.values())p.leave({peerId})
   }
  }
  peer.link=mesh(room,peerId,id(n),m=>{
   if(m.type==='frame')peer.frames.push(m.game.tick)
   else peer.lobby=m
  },assert.fail,interrupted=>peer.interrupted=interrupted,{
   rows:()=>[[id(n),n]],receive:rows=>peer.scores.push(...rows)
  })
  t.after(peer.link.close)
  peers.set(peerId,peer)
  for(const [key,p] of peers)if(p!==peer){
   p.join({peerId})
   peer.join({peerId:key})
  }
  flush()
  return peer
 }
 const a=join('a',1),b=join('b',2)
 assert.deepEqual(a.scores,[[id(2),2]])
 assert.equal(a.lobby.slot,0)
 assert.equal(b.lobby.slot,1)
 for(const p of [a,b])p.link.send({type:'ready'})
 flush()
 t.mock.timers.tick(200)
 flush()
 assert.ok(a.frames.length>0)
 assert.deepEqual(a.frames,b.frames)
 const c=join('0',3)
 assert.equal(c.lobby.slot,-1)
 assert.equal(c.lobby.busy,true)
 a.link.close()
 flush()
 assert.equal(b.interrupted,true)
 assert.equal(b.lobby.busy,false)
 assert.deepEqual(b.lobby.roster,c.lobby.roster)
 assert.notEqual(b.lobby.slot,c.lobby.slot)
})
