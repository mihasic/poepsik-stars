export const randomId=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('')
export const isPlayerId=id=>typeof id==='string'&&/^[a-f0-9]{32}$/.test(id)

// Merge by maximum, so duplicates and out-of-order peer updates are harmless.
export function merge(rows,incoming,self){
 const scores=new Map(rows)
 if(Array.isArray(incoming)&&incoming.length<=101){
  for(const entry of incoming){
   if(!Array.isArray(entry))continue
   const [id,n]=entry
   if(isPlayerId(id)&&id!==self&&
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
