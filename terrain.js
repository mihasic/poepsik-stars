import * as T from 'three'
import {walls,bushes,halfWidth,halfDepth,radius} from './game.js'

export function terrain(scene,box){
 const width=halfWidth*2,depth=halfDepth*2
 const canvas=document.createElement('canvas')
 canvas.width=width*48;canvas.height=depth*48
 const g=canvas.getContext('2d')
 g.scale(48,48);g.translate(halfWidth,halfDepth)
 let seed=73
 const rand=()=>((seed=Math.imul(seed,16807)>>>0)/4294967296)
 function oval(x,z,w,d,c){
  g.fillStyle=c;g.beginPath();g.ellipse(x,z,w,d,0,0,Math.PI*2);g.fill()
 }
 g.fillStyle='#78bd78';g.fillRect(-halfWidth,-halfDepth,width,depth)
 for(let i=0;i<350;i++)oval(rand()*width-halfWidth,rand()*depth-halfDepth,rand()*2,rand()*1.5,'#488b6b18')
 for(const [size,color] of [[3.5,'#adca77'],[3.1,'#e1c080'],[2.8,'#efd298']]){
  g.strokeStyle=color;g.lineWidth=size;g.lineCap='round'
  g.beginPath()
  g.moveTo(-17,1);g.bezierCurveTo(-10,1,-9,-.6,0,0)
  g.bezierCurveTo(9,.6,10,-1,17,-1)
  g.moveTo(-13,-9);g.bezierCurveTo(-4,-9,4,9,13,9)
  g.stroke()
 }
 for(let i=0;i<5500;i++){
  const x=rand()*width-halfWidth,z=rand()*depth-halfDepth
  oval(x,z,.025+rand()*.07,.04,rand()<.5?'#fff5b845':'#34573822')
 }
 for(let i=0;i<230;i++){
  const x=rand()*width-halfWidth,z=rand()*depth-halfDepth
  if(Math.abs(z)<2.2||Math.abs(z-x*.8)<2.5)continue
  for(let j=-1;j<2;j++){
   g.fillStyle='#448856';g.beginPath();g.moveTo(x-.045,z)
   g.lineTo(x+j*.18,z-.12-rand()*.13);g.lineTo(x+.045,z);g.fill()
  }
  if(i%3===0)oval(x,z-.21,.075,.075,i%2?'#fff9db':'#ffaf72')
 }
 oval(0,0,3.15,3.15,'#976852')
 oval(0,0,3.05,3.05,'#ffe0ab')
 oval(0,0,radius,radius,'#be835a')
 for(let i=0;i<24;i++){
  const a=i*Math.PI/12
  oval(Math.cos(a)*2.87,Math.sin(a)*2.87,.075,.075,'#be835a')
 }
 g.save();g.rotate(Math.PI/4);g.strokeStyle='#ffda9577';g.lineWidth=.2
 g.strokeRect(-.65,-.65,1.3,1.3);g.restore()
 g.shadowColor='#25384a88';g.shadowBlur=14;g.shadowOffsetX=10;g.shadowOffsetY=14
 for(const [x,z,w,d] of [...walls,...bushes]){
  g.fillStyle='#296545';g.beginPath();g.roundRect(x-w/2,z-d/2,w,d,.18);g.fill()
 }
 const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace
 const ground=new T.Mesh(new T.PlaneGeometry(width,depth),new T.MeshBasicMaterial({map:texture}))
 ground.rotation.x=-Math.PI/2;scene.add(ground)
 box(scene,0x33797d,0,-.55,0,width+.4,1,depth+.4)
 const leaves=[]
 for(const [x,z,w,d] of bushes){
  for(let i=0;i<w*3;i++)for(let j=0;j<d*3;j++){
   const h=.29+rand()*.24
   leaves.push([x-w/2+(i+.5)/3,z-d/2+(j+.5)/3,h])
  }
 }
 const batch=new T.InstancedMesh(new T.IcosahedronGeometry(1),new T.MeshStandardMaterial({flatShading:true}),leaves.length)
 const matrix=new T.Matrix4(), color=new T.Color()
 leaves.forEach(([x,z,h],i)=>{
  batch.setMatrixAt(i,matrix.makeScale(.32,h,.32).setPosition(x,.025,z))
  batch.setColorAt(i,color.setHSL(.23+rand()*.12,.64,.29+rand()*.13))
 })
 scene.add(batch)
 for(const [x,z,w,d] of walls){
  box(scene,0x4c4561,x,.43,z,w,.86,d)
  box(scene,0x776889,x,.83,z,w+.04,.25,d+.04)
  for(let i=0;i<Math.max(w,d);i++){
   const u=x+(w>1?i-(w-1)/2:0),v=z+(d>1?i-(d-1)/2:0)
   box(scene,i%2?0xa9a0b7:0xb8aec1,u,1,v,.98,.29,.98)
   box(scene,0xe3ced0,u-.13,1.15,v-.28,.47,.02,.08)
  }
 }
}
