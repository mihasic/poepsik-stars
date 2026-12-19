import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {create,step,bot,koGoal,HZ,maxPacks,radius,visibleTo,concealed,halfWidth,halfDepth} from './game.js'
const $=q=>document.querySelector(q), panel=$('aside')
const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,100)
camera.position.set(0,32,17);camera.lookAt(0,0,0)
const renderer=new T.WebGLRenderer({antialias:true})
document.body.append(renderer.domElement)
renderer.setPixelRatio(Math.min(devicePixelRatio,2))
function resize(){
 const aspect=innerWidth/innerHeight
 const w=T.MathUtils.clamp(16*aspect,15,30),h=w/aspect
 Object.assign(camera,{left:-w/2,right:w/2,top:h/2,bottom:-h/2})
 camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)
}
onresize=resize;resize()
scene.background=new T.Color(0x195775)
scene.add(new T.HemisphereLight(0xfffaff,0xb2c0fa,1.9))
const sun=new T.DirectionalLight(0xffefd7,2)
sun.position.set(-5,10,3);scene.add(sun)
const colors=[0x148aff,0xff415d], materials=new Map(), shapes=new Map()
function mesh(parent,geo,color,x,y,z){
 if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color}))
 const m=new T.Mesh(geo,materials.get(color))
 m.position.set(x,y,z);parent.add(m);return m
}
function box(parent,c,x,y,z,w,h,d){
 const key=[w,h,d].join()
 if(!shapes.has(key))shapes.set(key,new RoundedBoxGeometry(w,h,d,2,.12))
 return mesh(parent,shapes.get(key),c,x,y,z)
}
import {terrain} from './terrain.js'
terrain(scene,box)
const ring=mesh(scene,new T.RingGeometry(radius-.1,radius+.1,80),0xffffff,0,.03,0)
ring.rotation.x=-Math.PI/2
ring.material=new T.MeshBasicMaterial()
import {hero} from './heroes.js'
// Share the curved casing across pickups and flying rounds.
const sausage=new T.Group()
function centerline(x){
 return .92*x*x-.1
}
function stripe(count,radius,color,point){
 const path=new T.CatmullRomCurve3(Array.from({length:count},(_,i)=>point(i/(count-1))))
 mesh(sausage,new T.TubeGeometry(path,32,radius,10),color,0,0,0)
}
const casing=0xd94320
stripe(9,.205,casing,t=>{
 const x=t-.5
 return new T.Vector3(x,0,centerline(x))
})
for(const x of [-.5,.5])mesh(sausage,new T.SphereGeometry(.205,14,10),casing,x,0,centerline(x))
function healthPickup(){
 const root=new T.Group(),food=sausage.clone()
 scene.add(root);root.add(food)
 const halo=mesh(root,new T.RingGeometry(.69,.75,40),0xffb21b,0,.03,0)
 halo.rotation.x=-Math.PI/2
 food.rotation.y=.48
 food.position.y=.38
 return root
}
const packs=Array.from({length:maxPacks},healthPickup)
let state=create(),playing=false,acc=0,last=0
const models=state.players.map(p=>hero(p,scene,mesh,colors[p.team])),balls=[]
function round(){
 const food=sausage.clone()
 food.scale.setScalar(.54)
 const trail=mesh(food,new T.SphereGeometry(.21,10,8),colors[0],-.78,0,.14)
 trail.scale.x=1.65
 scene.add(food)
 return {food,trail}
}
const keys=new Set()
let mouseAim=null
let firing=false
const sticks=new Map()
const keyboardHint='WASD / arrows move • Mouse fire • Space shoot'
const touchHint='Left drag to move　 •　 Right drag to aim and fire'
$('footer').textContent=matchMedia('(pointer:coarse)').matches?touchHint:keyboardHint
onpointerdown=e=>{
 if(!playing)return
 if(e.pointerType==='mouse'){
  if(e.button===0)firing=true
  $('footer').textContent=keyboardHint
  return
 }
 else {
 $('footer').textContent=touchHint
 const pad=document.createElement('div')
 pad.className='stick'
 pad.innerHTML='<i></i>'
 pad.style.left=e.clientX+'px'
 pad.style.top=e.clientY+'px'
 document.body.append(pad)
 sticks.set(e.pointerId,{pad,left:e.clientX<innerWidth/2,x:e.clientX,y:e.clientY,u:0,v:0})}
 onpointermove(e)
}
onpointermove=e=>{
 const a=sticks.get(e.pointerId)
 if(a){a.u=(e.clientX-a.x)/40;a.v=(e.clientY-a.y)/40
 const r=28/Math.max(1,Math.hypot(a.u,a.v))
 a.pad.firstChild.style.transform='translate('+a.u*r+'px,'+a.v*r+'px)'
 }
 else if(playing&&e.pointerType==='mouse'&&!state.players[0].dead){
  // Read motion only. Camera scrolling and clicks never supply an aim vector.
  const dx=e.movementX,dz=e.movementY
  if(dx||dz)mouseAim={dx,dz}
 }
}
onpointerup=onpointercancel=e=>{sticks.get(e.pointerId)?.pad.remove();sticks.delete(e.pointerId);if(e.pointerType==="mouse")firing=false}
function command(){
 const down=(key,arrow)=>Number(keys.has(key)||keys.has(arrow))
 const x=down('KeyD','ArrowRight')-down('KeyA','ArrowLeft')
 const z=down('KeyS','ArrowDown')-down('KeyW','ArrowUp')
 if(state.players[0].dead||keys.has('Space')||sticks.size||(!firing&&(x||z)))mouseAim=null
 const input={x,z,fire:firing}
 if(firing&&mouseAim)Object.assign(input,mouseAim)
 for(const a of sticks.values()){
  if(a.left){input.x=a.u;input.z=a.v}
  else {input.dx=a.u;input.dz=a.v;input.fire=Math.hypot(a.u,a.v)>.15}
 }
 if(keys.has("Space"))return {x:input.x,z:input.z,fire:true}
 return input
}
const modes=$('#modes')
const title=$('h1').cloneNode(true)
const selectedMode=()=>modes.querySelector(':checked').value
modes.onchange=()=>{
 $('#objective').textContent=selectedMode()==='ko'
  ? 'First team to '+koGoal+' KOs wins.'
  : 'Hold the ring for 30 seconds to win.'
}
function stop(){
 if(!playing)return
 playing=false;mouseAim=null;keys.clear();sticks.forEach(a=>a.pad.remove());sticks.clear();firing=false
 $('#home').hidden=state.winner<0
 panel.hidden=false;$('#pause').hidden=true
 $('h1').textContent=['VICTORY','DEFEAT'][state.winner]||'PAUSED'
 $('#play').textContent=state.winner<0?'RESUME':'PLAY AGAIN'
}
onblur=stop;$('#pause').onclick=stop
onkeydown=e=>{if(playing&&(e.code==='Space'||e.code.startsWith('Arrow')))e.preventDefault();$('footer').textContent=keyboardHint;if(e.code==='Escape')stop();else keys.add(e.code)}
onkeyup=e=>keys.delete(e.code)
$('#home').onclick=()=>{
 document.body.classList.add('intro')
 $('h1').replaceWith(title.cloneNode(true))
 $('#home').hidden=true
 $('#play').textContent='Start'
 $('#play').focus()
}
$('#play').onclick=()=>{
 if(state.winner>=0)state=create()
 state.mode=selectedMode()
 ring.visible=state.mode==='control'
 document.body.classList.remove('intro')
 panel.hidden=true;$('#pause').hidden=false;playing=true;acc=0
}
function frame(now){
 if(playing)acc+=Math.min(.1,(now-last)/1000)*HZ
 last=now
 while(playing&&acc>=1){
  step(state,state.players.map(p=>p.id?bot(state,p):command()))
  acc--
  if(state.winner>=0)stop()
 }
 const me=state.players[0]
 packs.forEach((root,i)=>{
  const pack=state.packs[i]
  root.visible=!!pack
  if(pack)root.position.set(pack.x,.012*Math.sin(state.tick*.06+i),pack.z)
 })
 const meter=$('#ammo')
 meter.hidden=!playing
 meter.textContent='AMMO  '+me.ammo
 const limitX=Math.max(0,halfWidth-camera.right+1)
 const limitZ=Math.max(0,halfDepth-camera.top*1.132+1)
 camera.position.x=T.MathUtils.clamp(me.x,-limitX,limitX)
 camera.position.z=17+T.MathUtils.clamp(me.z,-limitZ,limitZ)
 for(const p of state.players){
  models[p.id](p,state.tick,visibleTo(me,p))
 }
 balls.forEach(b=>b.food.visible=false)
 state.shots.forEach((s,i)=>{
  const {food,trail}=balls[i]??=round()
  food.visible=true
  food.position.set(s.x,.4,s.z)
  food.rotation.y=Math.atan2(-s.dz,s.dx)
  trail.material=materials.get(colors[s.team])
 })
 const {owner,score,players}=state
 ring.material.color.set(colors[owner]??(owner===-2?0xffd343:0xffffff))
 document.querySelectorAll('b').forEach((el,i)=>el.textContent=state.mode==='ko'?score[i]:Math.floor(score[i]/HZ))
 $('small').textContent=players[0].dead?'RETURN IN '+Math.ceil(players[0].dead/HZ):concealed(me)?'HIDDEN • '+['CONTESTED','NEUTRAL','BLUE','CORAL'][owner+2]:state.mode==='ko'?'FIRST TO '+koGoal+' KOs':['CONTESTED','HOLD FOR 30s','BLUE CONTROL','CORAL CONTROL'][owner+2]
 renderer.render(scene,camera)
 requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
