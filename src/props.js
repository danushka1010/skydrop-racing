import {T,canvas,rand,box,beam,mesh,cyl,group,mat,lit,quad,batch} from './lib.js'
import {terrain,grade} from './physics.js'
import {plate,timber} from './light.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
let atlas,prototypes={}
function freight(){
 let texture=canvas(2048,2048,c=>{
  c.fillStyle='#ede9dd';c.fillRect(0,0,2048,2048)
  c.drawImage(timber.image,0,0,1024,1024)
  c.fillStyle='#f6aa4949';c.fillRect(0,0,1024,1024)
  c.save();c.translate(1024,0)
  let g=c.createLinearGradient(0,0,0,1024)
  for(let [p,f] of [[0,'#612510'],[.06,'#b63a13'],[.17,'#ff7014'],[.35,'#e44d0e'],[.68,'#f8590c'],[.94,'#b22d0e'],[1,'#501b08']])g.addColorStop(p,f)
  c.fillStyle=g;c.fillRect(0,0,1024,1024)
  for(let y of [137,699]){
    c.fillStyle='#e7ebe0';c.fillRect(0,y,1024,169)
    c.fillStyle='#958876';c.fillRect(0,y+160,1024,7)
    for(let x=0;x<1024;x+=4){c.fillStyle=x%8?'#44557719':'#ffffff57';c.fillRect(x,y,1,160)}
  }
  for(let x of [256,768]){
    c.save();c.translate(x,493);c.rotate(Math.PI*.25)
    c.fillStyle='#fff7d9';c.fillRect(-88,-88,176,176);c.fillStyle='#21232c';c.fillRect(-79,-79,158,158)
    c.fillStyle='#ffb533';c.fillRect(-70,-70,140,140)
    c.rotate(-Math.PI*.25);c.fillStyle='#161b25';c.textAlign='center';c.font='900 125px Arial';c.fillText('!',0,47);c.restore()
  }
  c.restore()
  c.save();c.translate(0,1024);c.drawImage(plate.image,0,0,1024,1024);c.restore()
  c.save();c.translate(1024,1024)
  c.fillStyle='#777678';c.fillRect(0,0,1024,1024)
  for(let y=0;y<1024;y++){
    c.fillStyle='rgba(255,255,255,'+rand()*.21+')';c.fillRect(0,y,1024,1)
  }
  c.fillStyle='#1d1e21';c.fillRect(520,22,484,486)
  c.fillStyle='#febb4e';c.fillRect(526,28,472,474)
  c.fillStyle='#191918';c.font='900 112px Arial';c.fillText('SD-07',600,354)
  c.fillRect(590,375,345,14)
  for(let x of [688,835]){
    c.beginPath();c.moveTo(x,52);c.lineTo(x+57,159);c.lineTo(x+20,159);c.lineTo(x+20,235);c.lineTo(x-20,235);c.lineTo(x-20,159);c.lineTo(x-57,159);c.fill()
  }
  for(let k=0;k<66;k++)c.fillRect(582+k*5.6,409,1+rand()*4,50)
  c.restore()
  for(let j=0;j<113000;j++){
   c.fillStyle=j%2?'#00000021':'#ffffff1d';c.fillRect(rand()*2048,rand()*2048,rand()*2.4,rand()*5)
  }
  for(let j=0;j<750;j++){
   c.fillStyle='#21170a38';c.fillRect(rand()*2048,rand()*2048,.8,rand()*47)
  }
 })
 let m=new T.MeshStandardMaterial({map:texture,vertexColors:true,roughness:.49,metalness:.23,side:T.DoubleSide})
 atlas=m
 const raw=new T.Group()
 function use(o,t=3,c=0xffffff,s=1,ox=0,oy=0){
  o.userData={t,c,s,ox,oy};return o
 }
 function pack(name){
  raw.updateMatrixWorld(true)
  let list=[]
  raw.traverse(o=>{
   if(!o.isMesh)return
   let g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()
   g.applyMatrix4(o.matrixWorld)
   let {t,c,s,ox,oy}=o.userData,b=new T.Color(c),colors=[]
   let a=g.attributes.uv
   for(let k=0;k<a.count;k++){
    let u=a.getX(k),v=a.getY(k)
    let tu=t%2, tv=t<2?1:0
    if(t===3){u=.48*u;v=.46*v}
    if(t===4){tu=1;tv=0;u=.525+.46*u;v=.51+.47*v}
    a.setXY(k,(tu+.006+.986*(ox+u*s))*.5,(tv+.006+.986*(oy+v*s))*.5)
    colors.push(b.r,b.g,b.b)
   }
   g.setAttribute('color',new T.Float32BufferAttribute(colors,3));list.push(g)
  })
  prototypes[name]=mergeGeometries(list)
  raw.clear()
 }
 const blk=0x11121a,steel=0xa3a5aa
 use(box(raw,0,1,1,1,0,.5,0),0,0xc09978)
 for(let d of [-1,1]){
  for(let j=0;j<5;j++){
   use(box(raw,0,.193,.91,.032,(j-2)*.197,.5,d*.5),0,0xffedc2,.69,j*.07,.11)
  }
  for(let x of [-.442,.442])use(box(raw,0,.109,.98,.055,x,.5,d*.532),0,0xffdfab,.62,.15,.12)
  for(let y of [.067,.933])use(box(raw,0,.133,1,.06,0,y,d*.531),0,0xffebba,.65,.25,.21).rotation.z=Math.PI/2
  use(box(raw,0,.127,1.07,.048,0,.5,d*.547),0,0xffe5bd,.95).rotation.z=-.785
  for(let y of [.067,.933])for(let x of [-.445,.445]){
   use(box(raw,0,.177,.11,.023,x,y,d*.568),3,steel)
   for(let p of [-1,1])use(cyl(raw,0,.016,.016,.032,x+p*.041,y,d*.58,6),3,0x484545).rotation.x=Math.PI/2
  }
  use(box(raw,0,.232,.232,.012,-.22,.67,d*.538),4)
  for(let y of [.16,.84])use(box(raw,0,.024,.064,1.09,d*.51,y,0),3,steel)
 }
 pack('crate')
 use(cyl(raw,0,.464,.493,1.1,0,.584,0,40),1)
 use(cyl(raw,0,.444,.444,.035,0,1.145,0,36),2,0xe4e6da)
 for(let y of [.051,.417,.723,1.127]){
  let r=.49-.027*y
  use(mesh(raw,new T.TorusGeometry(r,.023,6,36),0,0,y,0),3,y===.051?blk:steel).rotation.x=Math.PI/2
 }
 use(cyl(raw,0,.064,.068,.035,.241,1.183,.21,12),3,0xecc08b)
 use(cyl(raw,0,.035,.039,.039,.241,1.185,.21,12),3,blk)
 pack('barrel')
 use(box(raw,0,.469,.059,.469,0,.032,0),3,0x292a32)
 use(cyl(raw,0,.191,.214,.052,0,.077,0,16),3,0xd84012)
 use(cyl(raw,0,.035,.188,.58,0,.39,0,20),3,0xff4710)
 for(let y of [.304,.496])use(cyl(raw,0,.18-.264*(y-.15),.205-.264*(y-.15),.09,0,y,0,20),3)
 use(cyl(raw,0,.025,.025,.004,0,.681,0,16),3,0x290e04)
 pack('cone')
}
export function obstacles(p,g){
 if(!atlas)freight()
 if(!p.children.length)for(let name in prototypes){
  let o=new T.InstancedMesh(prototypes[name],atlas,80)
  o.name=name;o.count=0;o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false
  o.instanceMatrix.setUsage(T.DynamicDrawUsage)
  p.add(o)
 }
 p.renderOrder=-2
 for(let a of g.props){
   let o=a.mesh=new T.Object3D()
   let angle=Math.atan(grade(a.s))
   o.position.set(a.x,terrain(a.x,a.s)+(a.h||0)*Math.cos(angle),-a.s+(a.h||0)*Math.sin(angle))
   o.rotation.x=Math.atan(grade(a.s))
   o.rotation.y=a.type==='crate'?Math.sin(a.s*13)*.105:0
   o.updateMatrix()
 }
}
export function updateProps(p,g){
 for(let layer of p.children)layer.count=0
 for(let a of g.props){
   if(a.broken||a.s<=g.s-1.79||a.s>g.s+380)continue
   let o=p.children[a.type==='crate'?0:a.type==='barrel'?1:2]
   o.setMatrixAt(o.count++,a.mesh.matrix)
 }
 for(let layer of p.children)layer.instanceMatrix.needsUpdate=true
}
