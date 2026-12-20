import * as T from 'three'

const profiles=[
 {face:0xffcb87,fur:0x763814,accent:0xffc530},
 {face:0xffd9a1,fur:0x572818,accent:0xffa4de},
 {face:0xffdfae,fur:0xae5624,accent:0x58ffef},
 {face:0xe9a76e,fur:0x49221c,accent:0xffc32b}
]
const ink=0x182137,white=0xfff6e1
const sphere=new T.SphereGeometry(1,16,12)
const cylinder=new T.CylinderGeometry(1,1,1,14)
function joint(parent,x,y,z){
 const group=new T.Group()
 group.position.set(x,y,z);parent.add(group)
 return group
}

const metals=new Map()
function finish(original,skin){
 if(skin==='standard')return original
 const base=original.color.getHex()
 if(base===ink)return original
 const shade=base===profiles[0].fur?'dark':base===white||base===profiles[0].face?'light':'mid'
 const key=skin+shade
 if(!metals.has(key)){
  const palette=skin==='gold'?{dark:0x9b5006,mid:0xe9a414,light:0xffdd70}:{dark:0x536073,mid:0xadbed0,light:0xe8f4ff}
  metals.set(key,new T.MeshPhongMaterial({color:palette[shade],specular:0xffffff,shininess:25}))
 }
 return metals.get(key)
}

export function hero(p,scene,mesh,team){
 const {face,fur,accent}=profiles[p.id%profiles.length]
 const root=joint(scene,0,0,0),body=joint(root,0,0,0)
 const torso=joint(body,0,.8,0)
 const head=joint(torso,0,.76,0)
 // Tilt the face skyward for the overhead camera.
 head.rotation.x=-.74
 function oval(parent,color,x,y,z,w,h,d){
  const part=mesh(parent,sphere,color,x,y,z)
  part.scale.set(w,h,d)
  return part
 }
 function tube(parent,color,x,y,z,r,len){
  const part=mesh(parent,cylinder,color,x,y,z)
  part.scale.set(r,len,r);part.rotation.x=Math.PI/2
  return part
 }
 const shadow=mesh(root,new T.CircleGeometry(.65,32),ink,0,.012,0)
 shadow.rotation.x=-Math.PI/2
 shadow.material=new T.MeshBasicMaterial({color:ink,opacity:.27,transparent:true})
 const teamRing=mesh(root,new T.RingGeometry(.62,.705,40),team,0,.024,0)
 teamRing.rotation.x=-Math.PI/2
 teamRing.material=new T.MeshBasicMaterial({color:team})
 oval(torso,team,0,.08,0,.43,.52,.33)
 oval(torso,accent,0,.39,0,.46,.14,.4)
 oval(torso,white,0,.02,.22,.29,.34,.15)
 oval(torso,0xffbc22,0,.33,.41,.105,.105,.105)
 // A curled monkey tail pokes through the back of the onesie.
 const curl=new T.CatmullRomCurve3([[0,-.17,-.2],[-.25,-.25,-.65],[-.58,.04,-.96],[-.4,.34,-1.15],[-.12,.28,-1.12],[-.14,.11,-1]].map(v=>new T.Vector3(...v)))
 const tail=mesh(torso,new T.TubeGeometry(curl,24,.083,8),fur,0,0,0)
 oval(tail,face,-.14,.11,-1,.088,.088,.088)
 oval(head,team,0,.04,-.07,.675,.655,.615)
 oval(head,fur,0,-.045,.223,.553,.526,.394)
 const legs=[],arms=[]
 for(const side of [-1,1]){
  const leg=joint(body,side*.206,.66,0)
  legs.push(leg)
  oval(leg,team,0,-.22,0,.17,.34,.17)
  oval(leg,team,0,-.49,.09,.19,.16,.28)
  oval(leg,white,0,-.57,.1,.19,.08,.28)
  const arm=joint(torso,side*.43,.24,0)
  arms.push(arm)
  oval(arm,team,side*.04,-.14,0,.19,.29,.2)
  oval(arm,team,side*.07,-.38,.05,.145,.22,.15)
  oval(arm,white,side*.07,-.52,.11,.165,.16,.17)
  // Rounded monkey ears sit below the pointed fabric hood ears.
  oval(head,fur,side*.63,-.07,.18,.232,.245,.144)
  oval(head,face,side*.67,-.07,.287,.143,.154,.064)
  const ear=joint(head,side*.46,.46,-.04)
  ear.rotation.z=-side*.34
  mesh(ear,new T.ConeGeometry(.288,.68,4),team,0,.1,0).rotation.y=Math.PI/4
  mesh(ear,new T.ConeGeometry(.166,.425,4),0xff8e9b,0,.09,.115).rotation.y=Math.PI/4
  oval(head,face,side*.19,.003,.496,.254,.306,.146)
  oval(head,ink,side*.191,.036,.637,.067,.098,.039)
  oval(head,white,side*.177,.073,.669,.023,.029,.015)
 }
 oval(head,face,0,-.19,.555,.355,.231,.183)
 for(const x of [-.055,.055])oval(head,fur,x,-.13,.732,.026,.032,.018)
 const smile=new T.QuadraticBezierCurve3(new T.Vector3(-.133,-.233,.718),new T.Vector3(0,-.347,.748),new T.Vector3(.133,-.233,.718))
 mesh(head,new T.TubeGeometry(smile,10,.017,6),ink,0,0,0)
 // Compact hand-held blaster on the right, with a bright muzzle band.
 const gun=joint(arms[1],.07,-.6,.19)
 tube(gun,ink,0,-.12,0,.135,.55).rotation.x=0
 tube(gun,accent,0,-.36,0,.146,.1).rotation.x=0
 tube(gun,ink,0,-.44,0,.09,.08).rotation.x=0
 // Each hood has its own trim.
 if(p.id===0){
  for(const x of [-.16,0,.16])oval(head,accent,x,.614,.025,.048,.079,.26).rotation.z=-x
 }else if(p.id===1){
  for(const x of [.21,.51])oval(head,accent,x,.46,.31,.162,.13,.087)
  oval(head,white,.36,.46,.37,.09,.09,.08)
 }else if(p.id===2){
  for(const x of [-.28,.28])oval(head,accent,x,.48,-.29,.168,.126,.159)
  oval(head,white,0,.59,-.34,.14,.12,.16)
 }else{
  oval(head,accent,0,.58,0,.105,.138,.38)
  for(const x of [-.23,.23])oval(head,ink,x,.561,-.04,.061,.116,.27)
 }
 oval(root,ink,0,2.77,-.65,.76,.045,.135)
 const bar=oval(root,team,0,2.82,-.65,.69,.04,.09)
 const marker=mesh(root,new T.ConeGeometry(.21,.32,4),0xffcf19,0,3.16,-.65)
 marker.rotation.z=Math.PI
 root.scale.setScalar(.34)
 let previousX=p.x,previousZ=p.z,phase=0
 const parts=[]
 body.traverse(part=>{
  if(part.isMesh)parts.push([part,part.material])
 })
 let current='standard'
 return function update(player,tick,visible,skin='standard',local=p.id===0){
  marker.visible=local
  if(skin!==current){
   for(const [part,original] of parts)part.material=finish(original,skin)
   current=skin
  }
  root.visible=visible
  const distance=Math.hypot(player.x-previousX,player.z-previousZ)
  previousX=player.x;previousZ=player.z
  phase+=distance*5
  const stride=distance>.001?Math.sin(phase):0
  root.position.set(player.x,0,player.z)
  body.rotation.y=Math.atan2(player.dx,player.dz)
  torso.position.y=.8+Math.abs(stride)*.115+.025*Math.sin(tick*.09+p.id)
  tail.rotation.y=.23*stride+.13*Math.sin(tick*.055)
  legs[0].rotation.x=stride*.86;legs[1].rotation.x=-stride*.86
  arms[0].rotation.x=-stride*.64
  arms[1].rotation.x=-Math.PI/2-.23*Math.max(0,1-((p.id?31:17)-player.cool)/7)
  bar.scale.x=.69*player.hp/player.maxHp
  bar.position.x=bar.scale.x-.69
 }
}
