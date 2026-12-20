import {leaderboard,randomId} from './leaderboard.js'
import {guardPinch} from './pinch.js'
import {prices,wardrobe,balance,equip} from './shop.js'
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {create,sausageScale,aimRange,fieldScale,matchOver,shotStats,trophyPath,trophyResult,step,bot,huntGoal,eatInterval,koGoal,superGoal,HZ,maxPacks,radius,visibleTo,concealed,halfWidth,halfDepth} from './game.js'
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
const colors=[0x148aff,0xff415d,0x68d82c,0xa65aff,0xff8822,0x00c5b0,0xff62bd,0xffd323,0x894834,0xe9efff], materials=new Map(), shapes=new Map()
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
const field=new T.Group()
scene.add(field)
terrain(field,box)
const ring=mesh(field,new T.RingGeometry(radius-.1,radius+.1,80),0xffffff,0,.03,0)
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
 root.scale.setScalar(sausageScale)
 scene.add(root);root.add(food)
 const halo=mesh(root,new T.RingGeometry(.69,.75,40),0xffb21b,0,.03,0)
 halo.rotation.x=-Math.PI/2
 food.rotation.y=.48
 food.position.y=.38
 return root
}
const packs=Array.from({length:maxPacks},healthPickup)
let state=create(),playing=false,acc=0,last=0
const modelSets=new Map(),balls=[]
function modelsFor(match){
 const solo=match.mode==='solo'
 if(!modelSets.has(solo)){
  const group=new T.Group()
  scene.add(group)
  modelSets.set(solo,{group,models:match.players.map(p=>hero(p,group,mesh,colors[p.team]))})
 }
 for(const [key,set] of modelSets)set.group.visible=key===solo
 return modelSets.get(solo).models
}
let models=modelsFor(state)
function round(){
 const food=sausage.clone()
 const trail=mesh(food,new T.SphereGeometry(.21,10,8),colors[0],-.78,0,.14)
 trail.scale.x=1.65
 scene.add(food)
 return {food,trail}
}
const keys=new Set()
let mouseAim=null
let firing=false
const sticks=new Map()
let pendingShot=null
const guide=new T.Mesh(new T.PlaneGeometry(.18*sausageScale,1),new T.MeshBasicMaterial({
 color:0xfffaac,transparent:true,opacity:.85,depthTest:false
}))
guide.rotation.order='YXZ'
guide.rotation.x=-Math.PI/2
guide.renderOrder=10
scene.add(guide)
function showAim(me){
 guide.visible=false
 if(!playing||me.dead)return
 for(const a of sticks.values()){
  if(a.left||!a.aim)continue
  const {dx,dz}=a.aim
  const range=aimRange(state.mode,me,dx,dz)
  const offset=range/(2*Math.hypot(dx,dz))
  guide.position.set(me.x+dx*offset,.2,me.z+dz*offset)
  guide.rotation.y=Math.atan2(dx,dz)
  guide.scale.y=range
  guide.visible=range>0
 }
}
const controls=$('#controls')
guardPinch(document,()=>playing)
const touchDevice=matchMedia('(pointer:coarse)')
function releaseStick(id){
 const stick=sticks.get(id)
 if(!stick)return
 stick.pad.firstChild.style.transform=''
 stick.pad.style.cssText=''
 sticks.delete(id)
}
const keyboardHint='WASD / arrows move • Mouse fire • Space auto-aim'
const touchHint='Left: move • Right: tap to auto-fire or drag and release'
$('footer').textContent=touchDevice.matches?touchHint:keyboardHint
onpointerdown=e=>{
 if(!playing||e.target.closest?.('#pause,#fs'))return
 if(e.pointerType==='mouse'){
  if(e.button===0)firing=true
  $('footer').textContent=keyboardHint
  return
 }
 controls.hidden=false
 $('footer').textContent=touchHint
 const left=e.clientX<innerWidth/2
 const pad=$(left?'#move':'#fire')
 if([...sticks.values()].some(a=>a.pad===pad))return
 const rect=pad.getBoundingClientRect()
 let x=rect.left+rect.width/2,y=rect.top+rect.height/2
 // Keep drag-anywhere controls for touches outside the resting pads.
 if(Math.hypot(e.clientX-x,e.clientY-y)>rect.width/2){
  x=e.clientX;y=e.clientY
  pad.style.left=x-rect.width/2+'px'
  pad.style.top=y-rect.height/2+'px'
 }
 sticks.set(e.pointerId,{pad,left,x,y,startX:e.clientX,startY:e.clientY,u:0,v:0})
 onpointermove(e)
}
onpointermove=e=>{
 const a=sticks.get(e.pointerId)
 if(a){
 if(!a.left&&Math.hypot(e.clientX-a.startX,e.clientY-a.startY)>8)a.dragged=true
 a.u=(e.clientX-a.x)/40;a.v=(e.clientY-a.y)/40
 if(a.dragged&&Math.hypot(a.u,a.v)>.15)a.aim={dx:a.u,dz:a.v*1.132}
 const r=28/Math.max(1,Math.hypot(a.u,a.v))
 a.pad.firstChild.style.transform='translate('+a.u*r+'px,'+a.v*r+'px)'
 }
 else if(playing&&e.pointerType==='mouse'&&!state.players[localId].dead){
  // Read motion only. Camera scrolling and clicks never supply an aim vector.
  const dx=e.movementX,dz=e.movementY
  if(dx||dz)mouseAim={dx,dz}
 }
}
onpointercancel=e=>{
 releaseStick(e.pointerId)
 if(e.pointerType==='mouse')firing=false
}
onpointerup=e=>{
 const a=sticks.get(e.pointerId)
 if(a&&!a.left&&playing&&!state.players[localId].dead){
  onpointermove(e)
  pendingShot=a.aim?{...a.aim,fire:true}:{auto:true}
 }
 onpointercancel(e)
}
function command(){
 const down=(key,arrow)=>Number(keys.has(key)||keys.has(arrow))
 const x=down('KeyD','ArrowRight')-down('KeyA','ArrowLeft')
 const z=down('KeyS','ArrowDown')-down('KeyW','ArrowUp')
 if(state.players[localId].dead||pendingShot||sticks.size||(!firing&&(x||z)))mouseAim=null
 const input={x,z,fire:firing}
 if(firing&&mouseAim)Object.assign(input,mouseAim)
 for(const a of sticks.values()){
  if(a.left){input.x=a.u;input.z=a.v}
  else input.fire=false
 }
 if(pendingShot){
  const shot=pendingShot
  pendingShot=null
  return {x:input.x,z:input.z,...shot}
 }
 return input
}
const modes=$('#modes')
const title=$('h1').cloneNode(true)
const selectedMode=()=>modes.querySelector(':checked').value
modes.onchange=()=>{
 const mode=selectedMode()
 $('.mode').textContent=mode==='solo'?'RELAY BAY • 10 PLAYERS':'RELAY BAY • 2v2'
 $('#objective').textContent={
  solo:'One life. Be the last one standing.',
  hunt:'Pak als team '+huntGoal+' worstjes. Elke 10 seconden eet je je voorraad op.',
  ko:'First team to '+koGoal+' KOs wins.',
  control:'Hold the ring for 30 seconds to win.'
 }[mode]
}
const trophyKey='poepsik-stars.trophies'
const winsKey='poepsik-stars.winStreak'
const pathKey='poepsik-stars.rewardedSteps'
let trophies=0,wins=0,claimed=0
try{
 const savedSteps=Number(localStorage.getItem(pathKey))
 if(Number.isSafeInteger(savedSteps)&&savedSteps>0)claimed=savedSteps
 const savedWins=Number(localStorage.getItem(winsKey))
 if(Number.isSafeInteger(savedWins)&&savedWins>0)wins=savedWins
 const saved=Number(localStorage.getItem(trophyKey))
 if(Number.isSafeInteger(saved))trophies=Math.max(0,saved)
 if(saved<0)localStorage.setItem(trophyKey,'0')
}catch{} // Keep playing with an in-memory total when storage is disabled.
const wardrobeKey='poepsik-stars.wardrobe'
let skins=wardrobe()
try{skins=wardrobe(JSON.parse(localStorage.getItem(wardrobeKey)))}catch{}
const skinNames={standard:'Standaard',silver:'Zilveren Poepsik',gold:'Gouden Poepsik'}
const formatCoins=n=>n.toLocaleString('nl-NL')
for(const id of ['silver','gold']){
 const card=document.createElement('article')
 card.innerHTML=`${skinNames[id]}
  <svg class="${id}" viewBox="0 0 120 156" aria-hidden="true"><use href="#poepsikArt"/></svg>
  <img class="coin" src="./poepsik-coin.svg" alt="munten"> ${formatCoins(prices[id])}
  <button data-skin="${id}"></button>`
 $('#shopShelf').append(card)
}
function updateShop(){
 const coins=balance(trophyPath(trophies,claimed).coins,skins)
 $('#coins').textContent=$('#shopCoins').textContent=formatCoins(coins)
 $('#resultSkin').setAttribute('class',skins.selected)
 for(const button of document.querySelectorAll('[data-skin]')){
  const id=button.dataset.skin
  const owned=skins.owned.includes(id)
  const active=skins.selected===id
  button.disabled=active||(!owned&&prices[id]>coins)
  button.textContent=id==='standard'?'Standaard':active?'Gekozen':owned?'Kies':'Koop'
  button.setAttribute('aria-label',skinNames[id]+' • '+button.textContent)
 }
}
$('#shop').addEventListener('click',event=>{
 const id=event.target.dataset.skin
 if(!id)return
 const next=equip(trophyPath(trophies,claimed).coins,skins,id)
 if(next===skins)return
 const bought=!skins.owned.includes(id)
 skins=next
 updateShop()
 $('#shopStatus').textContent=skinNames[id]+(bought?' gekocht en gekozen!':' gekozen!')
 try{localStorage.setItem(wardrobeKey,JSON.stringify(skins))}
 catch{$('#shopStatus').textContent+=' Alleen deze sessie.'}
})
function showTrophies(result=null){
 const path=trophyPath(trophies,claimed)
 if(path.earned){
  claimed=path.steps
  try{localStorage.setItem(pathKey,String(claimed))}catch{}
 }
 updateShop()
 $('#coinReward').hidden=!path.earned
 $('#earnedCoins').textContent='+'+path.earned
 $('#nextMilestone').textContent=path.next
 $('#remaining').textContent='Nog '+(path.next-trophies)+(path.next-trophies===1?' trofee':' trofeeën')
 $('#pathProgress').value=Math.max(0,trophies-(path.next-100))
 const change=result?.change??null
 const streak=$('#winStreak')
 streak.hidden=!wins
 streak.textContent='🔥 '+wins+' op rij'+(result?.bonus?' (incl. +'+result.bonus+' bonus)':'')
 $('#trophyTotal').textContent=trophies
 const delta=$('#trophyChange')
 delta.hidden=change===null
 if(change===null)return
 delta.textContent=(change>=0?'+':'')+change
 delta.classList.toggle('loss',change<0)
}
showTrophies()
function bellyNumber(selector,count){
 const number=$(selector)
 number.textContent=count||''
 number.style.fontSize=Math.min(32,68/String(count).length)+'px'
}
function stop(){
 if(session)return leaveOnline()
 if(!playing)return
 playing=false;pendingShot=null;mouseAim=null;keys.clear();controls.hidden=true;for(const id of sticks.keys())releaseStick(id);firing=false
 const result=trophyResult(state,trophies,wins)
 const finished=result!==null
 if(finished){
  trophies+=result.change
  bellyNumber('#previousBelly',wins)
  wins=result.wins
  bellyNumber('#belly',wins)
  $('#streakTitle').textContent=wins?'Winreeks: '+wins:'Geen winreeks'
  try{
   localStorage.setItem(trophyKey,String(trophies))
   localStorage.setItem(winsKey,String(wins))
  }catch{}
 }
 showTrophies(result)
 $('#home').hidden=!finished
 $('#placement').hidden=!finished||state.mode!=='solo'
 if(!$('#placement').hidden)$('#placement').textContent=`#${state.stats.place} / ${state.players.length}`
 $('#stats').hidden=!finished
 $('aside p').hidden=finished
 const {misses,accuracy}=shotStats(state.stats)
 $('#hits').textContent=state.stats.hits
 $('#misses').textContent=misses
 $('#accuracy').textContent=accuracy+'%'
 $('#kills').textContent=state.stats.kills
 $('#deaths').textContent=state.stats.deaths
 panel.hidden=false;$('#pause').hidden=true
 $('h1').textContent=!finished?'PAUSED':state.winner===0?'VICTORY':'DEFEAT'
 $('#play').textContent=!finished?'RESUME':'PLAY AGAIN'
}
onblur=()=>{
 if(!session)return stop()
 clearInput()
 session.send({type:'input'})
}
$('#pause').onclick=stop
onkeydown=e=>{
 if(!playing)return
 if(e.code==='Space'||e.code.startsWith('Arrow'))e.preventDefault()
 $('footer').textContent=keyboardHint
 if(e.code==='Escape')stop()
 else if(e.code==='Space'){
  if(!e.repeat&&!state.players[localId].dead)pendingShot={auto:true}
 }else keys.add(e.code)
}
onkeyup=e=>keys.delete(e.code)
$('#home').onclick=()=>{
 showTrophies()
 document.body.classList.add('intro')
 $('h1').replaceWith(title.cloneNode(true))
 $('#home').hidden=true
 $('#placement').hidden=true
 $('#stats').hidden=true
 $('aside p').hidden=false
 $('#play').textContent='Start'
 $('#play').focus()
}
const fsBtn=$('#fs'),fsTip=$('#fs-tip')
const isStandalone=()=>navigator.standalone===true||matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches
const fsSupported=()=>Boolean(document.documentElement.requestFullscreen||document.documentElement.webkitRequestFullscreen)
const isFullscreen=()=>Boolean(document.fullscreenElement||document.webkitFullscreenElement)
let userExitedFs=false,fsTipTimer=null
function syncFsBtn(){
 if(isStandalone()){fsBtn.hidden=true;return}
 fsBtn.hidden=!fsSupported()&&!touchDevice.matches
 const active=isFullscreen()
 fsBtn.textContent=active?'⤡':'⛶'
 fsBtn.setAttribute('aria-label',active?'Exit fullscreen':'Fullscreen')
}
async function enterFullscreen(){
 try{
  const el=document.documentElement
  if(el.requestFullscreen)await el.requestFullscreen()
  else if(el.webkitRequestFullscreen)await el.webkitRequestFullscreen()
 }catch{}
}
async function toggleFullscreen(){
 if(isFullscreen()){
  userExitedFs=true
  try{
   if(document.exitFullscreen)await document.exitFullscreen()
   else if(document.webkitExitFullscreen)await document.webkitExitFullscreen()
  }catch{}
 }else if(fsSupported()){
  userExitedFs=false
  await enterFullscreen()
 }else{
  fsTip.hidden=false
  clearTimeout(fsTipTimer)
  fsTipTimer=setTimeout(()=>fsTip.hidden=true,4500)
 }
}
fsBtn.onclick=toggleFullscreen
document.addEventListener('fullscreenchange',syncFsBtn)
document.addEventListener('webkitfullscreenchange',syncFsBtn)
syncFsBtn()
$('#openShop').onclick=()=>{
 $('#shopStatus').textContent='Alleen het uiterlijk verandert.'
 $('#shop').showModal()
}
$('#play').onclick=()=>{
 if(touchDevice.matches&&fsSupported()&&!isFullscreen()&&!isStandalone()&&!userExitedFs)enterFullscreen()
 if(matchOver(state)||state.mode!==selectedMode()){
  state=create(undefined,selectedMode())
  models=modelsFor(state)
 }
 startGame()
}
function startGame(){
 const solo=state.mode==='solo'
 $('#arena').textContent=solo?'SOLO':state.mode==='hunt'?'WORSTJESJACHT • '+huntGoal:'RELAY BAY'
 document.querySelectorAll('header b').forEach(el=>el.hidden=solo)
 const scale=fieldScale(state.mode)
 field.scale.set(scale,1,scale)
 ring.visible=state.mode==='control'
 document.body.classList.remove('intro')
 controls.hidden=!touchDevice.matches
 panel.hidden=true;$('#pause').hidden=false;playing=true;acc=0
}
function timedBanner(selector,duration){
 const banner=$(selector)
 let lastEvent,timer
 return eventTick=>{
  if(lastEvent===eventTick)return
  lastEvent=eventTick
  clearTimeout(timer)
  banner.hidden=!eventTick
  if(eventTick)timer=setTimeout(()=>banner.hidden=true,duration)
 }
}
const showSuperHit=timedBanner('#superHit',1000)
const showTriple=timedBanner('#triple',2000)
function frame(now){
 if(session&&playing)onlineFrame(now)
 else if(playing)acc+=Math.min(.1,(now-last)/1000)*HZ
 last=now
 while(playing&&acc>=1){
  step(state,state.players.map(p=>p.id?bot(state,p):command()))
  acc--
  if(matchOver(state))stop()
 }
 const me=state.players[localId]
 showAim(me)
 packs.forEach((root,i)=>{
  const pack=state.packs[i]
  root.visible=!!pack
  if(pack)root.position.set(pack.x,.012*Math.sin(state.tick*.06+i),pack.z)
 })
 $('#duel').hidden=!(playing&&state.mode==='solo'&&state.tick<state.duelUntil)
 const meter=$('#ammo')
 meter.hidden=!playing
 const progress=me.charge>=superGoal?'READY':Math.round(100*me.charge/superGoal)+'%'
 meter.textContent='HP '+me.hp+' • AMMO '+me.ammo+' • SUPER '+progress+(me.power>1?' • ×'+me.power:'')
 showSuperHit((state.events?.[localId]||state).superHitUntil)
 showTriple((state.events?.[localId]||state).tripleAt)
 const scale=fieldScale(state.mode)
 const limitX=Math.max(0,halfWidth*scale-camera.right+1)
 const limitZ=Math.max(0,halfDepth*scale-camera.top*1.132+1)
 camera.position.x=T.MathUtils.clamp(me.x,-limitX,limitX)
 camera.position.z=17+T.MathUtils.clamp(me.z,-limitZ,limitZ)
 for(const p of state.players){
  models[p.id](p,state.tick,visibleTo(me,p),p.id===localId?skins.selected:'standard',p.id===localId)
 }
 balls.forEach(b=>b.food.visible=false)
 state.shots.forEach((s,i)=>{
  const {food,trail}=balls[i]??=round()
  food.visible=true
  food.scale.setScalar(sausageScale*(s.charged ? .9 : .54))
  food.position.set(s.x,.2,s.z)
  food.rotation.y=Math.atan2(-s.dz,s.dx)
  trail.material=materials.get(colors[s.team])
 })
 const {owner,score,players}=state
 ring.material.color.set(colors[owner]??(owner===-2?0xffd343:0xffffff))
 if(state.mode==='solo'){
  const alive=players.filter(p=>!p.dead).length
  $('small').textContent=alive+' LEFT'+(concealed(me)&&!me.dead?' • HIDDEN':'')
 }else{
  document.querySelectorAll('header b').forEach((el,i)=>el.textContent=state.mode==='control'?Math.floor(score[i]/HZ):score[i])
  const status=$('small')
  if(me.dead)status.textContent='RETURN IN '+Math.ceil(me.dead/HZ)
  else if(state.mode==='hunt'){
   const seconds=Math.ceil((eatInterval-state.tick%eatInterval)/HZ)
   const distance=q=>Math.hypot(q.x-me.x,q.z-me.z)
   const nearest=state.packs.reduce((a,b)=>!a||distance(b)<distance(a)?b:a,null)
   const arrow=nearest?'→↘↓↙←↖↑↗'[(Math.round(Math.atan2(nearest.z-me.z,nearest.x-me.x)*4/Math.PI)+8)%8]:''
   status.textContent=arrow+' 🌭 • '+me.carried+' OP ZAK • ETEN IN '+seconds+'s'
  }else{
   const objective=state.mode==='ko'?'FIRST TO '+koGoal+' KOs':['CONTESTED','HOLD FOR 30s','BLUE CONTROL','CORAL CONTROL'][owner+2]
   status.textContent=(concealed(me)?'HIDDEN • ':'')+objective
  }
 }
 renderer.render(scene,camera)
 requestAnimationFrame(frame)
}
requestAnimationFrame(frame)

let session=null,localId=0,storage
const lobbyPanel=$('#lobby'),ready=$('#ready'),network=$('#network')
function clearInput(){
 pendingShot=null;mouseAim=null;keys.clear();firing=false
 for(const id of sticks.keys())releaseStick(id)
}
function endOnline(){
 playing=false;controls.hidden=true;$('#pause').hidden=true
 clearInput()
 localId=0;state=create();models=modelsFor(state)
 $('#pause').textContent='Ⅱ'
 $('#pause').setAttribute('aria-label','Pause')
 panel.hidden=false
 document.body.classList.add('intro')
 if(!lobbyPanel.open)lobbyPanel.showModal()
}
function leaveOnline(){
 const old=session
 session=null
 old?.link?.close()
 endOnline()
 lobbyPanel.close()
}
$('#leave').onclick=leaveOnline
lobbyPanel.oncancel=leaveOnline
function renderBoard({rows,id}){
 const top=rows.slice(0,10)
 if(!top.some(([key])=>key===id))top.push([id,new Map(rows).get(id)||0])
 $('#leaders').textContent=top.map(([key,n])=>(key===id?'YOU   ':key.slice(0,6))+'   '+n).join('\n')
}
$('#online').onclick=async()=>{
 const s=session={send:m=>s.link?.send(m)}
 lobbyPanel.showModal()
 $('#roster').textContent=''
 ready.hidden=true
 network.textContent='Connecting…'
 const failed=()=>$('#leaders').textContent='Storage unavailable'
 let db
 try{db=await(storage??=leaderboard(renderBoard))}
 catch{failed();storage=null}
 if(s!==session)return
 function disconnect(reason){
  if(session!==s)return
  endOnline()
  ready.hidden=true
  network.textContent=reason||'Disconnected. Leave and try again.'
 }
 function receive(m){
  if(session!==s)return
  if(m.type==='lobby'){
   s.slot=m.slot
   const waiting=m.slot<0
   ready.hidden=m.busy||waiting&&(m.roster.every(Boolean)||m.roster.some(p=>p?.id===db?.board.id))
   ready.textContent=waiting?'Join':m.roster[m.slot].ready?'Unready':'Ready'
   ready.onclick=()=>s.send({type:waiting?'join':'ready'})
   network.textContent=(s.result||'')+(m.busy?'Match in progress':waiting?'Waiting for a seat':'2+ players • Ready within 60s')
   $('#roster').textContent=m.roster.map((p,i)=>(i%2?'Coral':'Blue ')+'  '+(!p?'Bot':(i===m.slot?'YOU   ':p.id.slice(0,6))+(p.ready?' ✓':''))).join('\n')
   return
  }
  if(m.type!=='frame')return
  const g=m.game
  if(g.winner>=0){
   const won=g.winner===s.slot%2
   s.result=won?'Victory! • ':'Defeat • '
   if(won&&db)db.update([],true).then(()=>s.link.broadcast()).catch(failed)
   endOnline()
   return
  }
  if(!playing){
   s.result=''
   localId=s.slot
   state=g;models=modelsFor(g)
   lobbyPanel.close()
   $('#pause').textContent='Leave'
   $('#pause').setAttribute('aria-label','Leave match')
   startGame()
   s.next=0
  }
  s.previous=state
  s.target=g
  s.received=performance.now()
  state={...g,players:g.players.map(p=>({...p}))}
 }
 try{
  const [{joinRoom},{mesh}]=await Promise.all([import('trystero'),import('./mesh.js')])
  if(session!==s)return
  const urls=['wss://relay.primal.net','wss://relay.snort.social','wss://relay.nostr.net']
  const room=joinRoom({appId:'poepsik-stars',relayConfig:{urls,redundancy:urls.length}},'control-v2')
  s.link={close:()=>room.leave()}
  const {peerId}=await room.getSelf()
  if(session!==s)return
  s.link=mesh(room,peerId,db?.board.id||randomId(),receive,disconnect,interrupted=>{
   if(interrupted){
    endOnline()
    s.result='Host left • '
   }
   ready.hidden=true
   network.textContent='Joining lobby…'
  },db&&{
   rows:()=>db.board.rows,
   receive:rows=>db.update(rows).then(changed=>{if(changed)s.link.broadcast()}).catch(failed)
  })
 }catch{
  s.link?.close()
  disconnect('Could not start peer connections. Leave and try again.')
 }
}
function onlineFrame(now){
 const s=session
 if(now>=s.next){
  const tap=!!pendingShot
  s.send({type:'input',tap,...command()})
  s.next=now+30
 }
 const t=Math.max(0,Math.min(1,(now-s.received)*HZ/4000))
 for(const p of state.players){
  const a=s.previous.players[p.id],b=s.target.players[p.id]
  if(a.dead||b.dead)continue
  p.x=a.x+(b.x-a.x)*t
  p.z=a.z+(b.z-a.z)*t
 }
}
