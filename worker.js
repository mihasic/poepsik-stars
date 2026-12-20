import {DurableObject} from 'cloudflare:workers'
import {lobby} from './lobby.js'

export default {
 fetch(request,env){
  if(new URL(request.url).pathname!=='/stars-v1'||request.headers.get('Upgrade')?.toLowerCase()!=='websocket')
   return new Response('WebSocket required',{status:400})
  if(request.headers.get('Origin')!==env.GAME_ORIGIN)return new Response('Forbidden',{status:403})
  return env.ARENA.getByName('public').fetch(request)
 }
}
export class Arena extends DurableObject {
 connect=lobby()
 fetch(){
  const [client,server]=Object.values(new WebSocketPair())
  server.accept()
  this.connect(server)
  return new Response(null,{status:101,webSocket:client})
 }
}
