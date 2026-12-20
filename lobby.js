import {create,step,bot,HZ} from './game.js'

export function lobby(){
 const seats=Array(4).fill(null),waiting=new Set()
 let game,timer,last,acc
 function send(p,data){
  try{if(p.socket.readyState===1)p.socket.send(JSON.stringify(data))}catch{}
 }
 function status(){
  const roster=seats.map(p=>p&&{id:p.id,ready:p.ready})
  for(const p of [...seats,...waiting])if(p)send(p,{type:'lobby',slot:seats.indexOf(p),roster,busy:!!game})
 }
 function idle(p){
  clearTimeout(p.timeout)
  if(!p.ready)p.timeout=setTimeout(()=>p.socket.close(1000,'Ready timeout'),60000)
 }
 function join(p){
  if(game||!seats.includes(null)||seats.some(q=>q?.id===p.id))return
  waiting.delete(p)
  const count=team=>seats.filter((q,i)=>q&&i%2===team).length
  const side=count(0)<=count(1)?0:1
  seats[seats[side]?side+2:side]=p
  idle(p)
  status()
 }
 function tick(){
  const now=Date.now()
  acc+=Math.min(100,now-last)*HZ/1000
  last=now
  while(acc>=1){
   acc--
   step(game,seats.map((p,i)=>{
    if(!p)return bot(game,game.players[i])
    if(now-p.at>250)return {}
    const input=p.tap||p.input
    p.tap=null
    return input
   }))
   const done=game.winner>=0
   if(done||game.tick%4===0){
    for(const p of seats)if(p&&(done||!(p.socket.bufferedAmount>65536)))send(p,{type:'frame',game})
   }
   if(done){
    clearInterval(timer)
    game=null
    for(const q of seats)if(q)idle(q)
    status()
    return
   }
  }
 }
 return socket=>{
  if(waiting.size>=16)return socket.close(1008,'Lobby full')
  const p={socket,ready:false,at:0}
  waiting.add(p)
  let count=0,since=Date.now()
  p.timeout=setTimeout(()=>socket.close(1008,'No identity'),10000)
  socket.addEventListener('close',()=>{
   clearTimeout(p.timeout)
   waiting.delete(p)
   const i=seats.indexOf(p)
   if(i<0)return
   seats[i]=null
   if(game)game.humans[i]=false
   if(!seats.some(Boolean)){clearInterval(timer);game=null}
   status()
  })
  socket.addEventListener('message',({data})=>{
   const now=Date.now()
   if(now-since>=1000){count=0;since=now}
   if(++count>100||typeof data!=='string'||data.length>16000)return socket.close(1008,'Invalid traffic')
   let m
   try{m=JSON.parse(data)}catch{return}
   if(!p.id){
    if(typeof m?.id!=='string'||!/^([a-f0-9]{32})$/.test(m.id))return socket.close(1008,'Invalid ID')
    clearTimeout(p.timeout)
    p.id=m.id
    join(p)
    if(waiting.has(p))status()
    return
   }
   const i=seats.indexOf(p)
   if(i<0){if(m?.type==='join')join(p);return}
   if(m?.type==='peer'&&Number.isInteger(m.to)&&seats[m.to]&&m.to!==i){
    send(seats[m.to],{type:'peer',from:i,payload:m.payload})
   }else if(!game&&m?.type==='ready'){
    p.ready=!p.ready
    idle(p)
    const players=seats.filter(Boolean)
    if(players.length>=2&&players.every(q=>q.ready)){
     game=create()
     game.humans=seats.map(Boolean)
     game.events=seats.map(()=>({}))
     for(const q of players){q.ready=false;q.at=0;q.tap=null}
     last=now;acc=0
     timer=setInterval(tick,1000/HZ)
    }
    status()
   }else if(game&&m?.type==='input'){
    const {x=0,z=0,dx=0,dz=0}=m
    if(![x,z,dx,dz].every(n=>Number.isFinite(n)&&Math.abs(n)<=10000))return
    p.at=now
    p.input={x,z,dx,dz,fire:m.fire===true&&!m.tap}
    if(m.tap)p.tap={x,z,dx,dz,fire:m.fire===true,auto:m.auto===true}
   }
  })
 }
}
