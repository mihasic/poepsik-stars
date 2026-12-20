import {lobby} from './lobby.js'

// Each browser advertises its arrival. Prefer an active match, then the
// earliest arrival, breaking ties by peer ID. Only the host runs the lobby.
export function mesh(room,self,id,receive,disconnect,reset,scores){
 const wire=room.makeAction('stars')
 const me={type:'hello',since:Date.now(),busy:false}
 const candidates=new Map([[self,me]]),clients=new Map()
 let host,connect,closed=false,playing=false
 function sendTo(target,message){
  if(!closed)wire.send(message,{target}).catch(()=>{}) // Peer may already have left.
 }
 let watchdog
 function shutdown(){
  if(closed)return
  clearTimeout(watchdog)
  closed=true
  for(const client of clients.values())client.drop()
  room.leave().catch(()=>{})
 }
 function deliver(message){
  if(closed)return
  if(message.type==='close'){
   shutdown()
   disconnect(message.reason)
   return
  }
  if(message.type==='lobby'){
   if(!Array.isArray(message.roster)||message.roster.length!==4||
    message.roster.some(p=>p!==null&&typeof p?.id!=='string')||
    !(message.slot===-1||Number.isInteger(message.slot)&&message.roster[message.slot]))return
   playing=message.busy&&message.slot>=0
   if(host===self&&me.busy!==message.busy){
    me.busy=message.busy
    sendTo(undefined,me)
   }
  }
  if(message.type==='frame'){
   const g=message.game
   if(!playing||g?.mode!=='control'||!Array.isArray(g.players)||g.players.length!==4||
    !g.players.every((p,i)=>p?.id===i&&Number.isFinite(p.x)&&Number.isFinite(p.z))||
    !Array.isArray(g.shots)||g.shots.length>256||g.shots.some(s=>!s)||
    !Array.isArray(g.packs)||!Array.isArray(g.score))return
  }
  clearTimeout(watchdog)
  if(playing&&host!==self)watchdog=setTimeout(()=>{
   shutdown()
   disconnect('Host stopped responding. Leave and try again.')
  },12000)
  receive(message)
 }
 // Adapt local and remote participants to the same lobby transport.
 function accept(peerId,message){
  let client=clients.get(peerId)
  if(!client){
   if(!message?.id)return
   const reply=m=>peerId===self?deliver(m):sendTo(peerId,m)
   client=new EventTarget()
   client.readyState=1
   client.send=data=>reply(JSON.parse(data))
   client.drop=()=>{
    if(!clients.delete(peerId))return
    client.readyState=3
    client.dispatchEvent(new Event('close'))
   }
   client.close=(_,reason)=>{
    client.drop()
    reply({type:'close',reason})
   }
   clients.set(peerId,client)
   connect(client)
  }
  if(client.readyState===1)client.dispatchEvent(new MessageEvent('message',{data:JSON.stringify(message)}))
 }
 function send(message){
  if(closed)return
  if(host===self)accept(self,message)
  else sendTo(host,{type:'command',message})
 }
 function elect(){
  if(closed||playing&&candidates.has(host))return
  const [next]=[...candidates].sort(([a,x],[b,y])=>
   Number(y.busy)-Number(x.busy)||x.since-y.since||(a<b?-1:1))[0]
  if(next===host)return
  clearTimeout(watchdog)
  if(host&&host!==self)sendTo(host,{type:'withdraw'})
  if(host)reset(playing)
  playing=false
  host=next
  for(const client of clients.values())client.drop()
  if(host===self)connect=lobby()
  send({id})
 }
 wire.onMessage((m,{peerId})=>{
  if(closed||!m)return
  if(m.type==='hello'&&Number.isSafeInteger(m.since)&&typeof m.busy==='boolean'){
   candidates.set(peerId,m)
   elect()
  }else if(m.type==='scores')scores?.receive(m.rows)
  else if(m.type==='withdraw')clients.get(peerId)?.drop()
  else if(m.type==='command'&&host===self)accept(peerId,m.message)
  else if(peerId===host&&['lobby','frame','close'].includes(m.type))deliver(m)
 })
 room.onPeerJoin(({peerId})=>{
  sendTo(peerId,me)
  broadcast(peerId)
 })
 room.onPeerLeave(({peerId})=>{
  candidates.delete(peerId)
  clients.get(peerId)?.drop()
  elect()
 })
 function broadcast(target){
  if(scores)sendTo(target,{type:'scores',rows:scores.rows()})
 }
 elect()
 return {send,close:shutdown,broadcast}
}
