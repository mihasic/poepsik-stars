export const randomId=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('')

// Merge by maximum, so duplicates and out-of-order peer updates are harmless.
export function merge(rows,incoming,self){
 const scores=new Map(rows)
 if(Array.isArray(incoming)&&incoming.length<=101){
  for(const entry of incoming){
   if(!Array.isArray(entry))continue
   const [id,n]=entry
   if(typeof id==='string'&&/^[a-f0-9]{32}$/.test(id)&&id!==self&&
      Number.isSafeInteger(n)&&n>0&&n<=1000000)
    scores.set(id,Math.max(scores.get(id)||0,n))
  }
 }
 return [...scores].sort(([a,x],[b,y])=>y-x||a.localeCompare(b)).filter(([id],i)=>i<100||id===self)
}

export async function leaderboard(render){
 const db=await new Promise((resolve,reject)=>{
  const req=indexedDB.open('stars-online',1)
  req.onupgradeneeded=()=>req.result.createObjectStore('board')
  req.onsuccess=()=>resolve(req.result)
  req.onerror=()=>reject(req.error)
 })
 let board
 function update(incoming=[],win=false){
  return new Promise((resolve,reject)=>{
   const tx=db.transaction('board','readwrite')
   const store=tx.objectStore('board'),read=store.get('public')
   let next,changed
   read.onsuccess=()=>{
    const old=read.result||{id:randomId(),rows:[]}
    const {id,rows}=old
    if(win){
     const scores=new Map(rows)
     scores.set(id,(scores.get(id)||0)+1)
     old.rows=[...scores]
    }
    next={id,rows:merge(old.rows,incoming,id)}
    changed=!read.result||win||JSON.stringify(rows)!==JSON.stringify(next.rows)
    if(changed)store.put(next,'public')
   }
   tx.onabort=()=>reject(tx.error)
   tx.oncomplete=()=>{board=next;render(board);resolve(changed)}
  })
 }
 await update()
 return {get board(){return board},update}
}

// One ordered data channel per pair. Relay through the lobby if ICE cannot connect.
export function peers(send,db,failed){
 const links=new Map()
 function push(link){
  const payload={scores:db.board.rows}
  if(link.channel?.readyState==='open')link.channel.send(JSON.stringify(payload))
  else if(link.relay)link.signal(payload)
 }
 function broadcast(){for(const link of links.values())push(link)}
 function receive(rows){
  db.update(rows).then(changed=>{if(changed)broadcast()}).catch(failed)
 }
 function roster(slot,players){
  for(const [i,l] of links)if(slot<0||players[i]?.id!==l.id){
   links.delete(i);clearTimeout(l.timer);l.pc?.close()
  }
  if(slot<0)return
  players.forEach((p,i)=>{
   if(!p||i===slot||links.has(i))return
   const link={id:p.id,signal:payload=>send({type:'peer',to:i,payload})}
   links.set(i,link)
   link.timer=setTimeout(()=>{link.relay=true;push(link)},3000)
   if(!globalThis.RTCPeerConnection)return
   const pc=link.pc=new RTCPeerConnection()
   function bind(channel){
    link.channel=channel
    channel.onopen=()=>push(link)
    channel.onmessage=({data})=>{
     if(typeof data!=='string'||data.length>12000)return
     try{receive(JSON.parse(data).scores)}catch{}
    }
   }
   pc.onicecandidate=({candidate})=>{if(candidate)link.signal({candidate})}
   if(slot<i){
    bind(pc.createDataChannel('wins'))
    pc.setLocalDescription().then(()=>link.signal({description:pc.localDescription})).catch(()=>{})
   }else pc.ondatachannel=e=>bind(e.channel)
  })
 }
 async function signal({from,payload}){
  const link=links.get(from)
  if(!link||!payload)return
  if(payload.scores)return receive(payload.scores)
  const pc=link.pc
  if(!pc)return
  try{
   if(payload.description){
    await pc.setRemoteDescription(payload.description)
    if(payload.description.type==='offer'){
     await pc.setLocalDescription()
     link.signal({description:pc.localDescription})
    }
   }else if(payload.candidate)await pc.addIceCandidate(payload.candidate)
  }catch{} // Relay fallback remains available.
 }
 return {roster,signal,broadcast,close:()=>roster(-1,[])}
}
