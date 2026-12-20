import {WebSocketServer} from 'ws'
import {lobby} from './lobby.js'

function attach({httpServer}){
 const server=new WebSocketServer({noServer:true,maxPayload:16000})
 const connect=lobby()
 httpServer.on('upgrade',(req,socket,head)=>{
  if(req.url!=='/stars-v1')return
  if(req.headers.origin?.split('://')[1]!==req.headers.host)return socket.destroy()
  server.handleUpgrade(req,socket,head,ws=>{
   ws.on('error',()=>ws.terminate())
   connect(ws)
  })
 })
}
export default {plugins:[{name:'stars',configureServer:attach,configurePreviewServer:attach}]}
