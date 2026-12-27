import {T,group,mesh,batch} from './lib.js'
import model from './kamaz.glb'

// Only the model from the garage is embedded. Its four wheel nodes have independent steering and suspension.
export function kamaz(wetPaint,putGlow){
 const buffer=model.buffer,offset=model.byteOffset
 const len=new DataView(buffer,offset).getUint32(12,true)
 const doc=JSON.parse(new TextDecoder().decode(model.subarray(20,20+len)))
 const root=new T.Group(),chassis=group(root,0,-.54,0),body=group(chassis)
 const wheels=[],glows=[]
 function data(i){
   let a=doc.accessors[i],v=doc.bufferViews[a.bufferView]
   let off=offset+28+len+(v.byteOffset||0)+(a.byteOffset||0)
   return a.type==='SCALAR'?new Uint16Array(buffer,off,a.count):new Float32Array(buffer,off,a.count*3)
 }
 const materials=doc.materials.map(m=>{
  const b=m.pbrMetallicRoughness,paint=['Ultraviolet','Indigo','Lilac','Pearl','Smoke','Stop'].includes(m.name)
  let o=new (paint?T.MeshPhysicalMaterial:T.MeshStandardMaterial)({
   color:new T.Color().fromArray(b.baseColorFactor),metalness:b.metallicFactor,roughness:b.roughnessFactor,
   emissive:new T.Color().fromArray(m.emissiveFactor||[0,0,0]),side:T.DoubleSide
  })
  if(paint&&m.name!=='Stop'){o.clearcoat=1;o.clearcoatRoughness=.09;wetPaint(o,m.name==='Smoke')}
  if(m.emissiveFactor)o.emissiveIntensity=1.52
  return o
 })
 const build=(parent,n)=>{
  for(let p of doc.meshes[n].primitives){
   let g=new T.BufferGeometry()
   g.setAttribute('position',new T.BufferAttribute(data(p.attributes.POSITION).slice(),3))
   g.setAttribute('normal',new T.BufferAttribute(data(p.attributes.NORMAL),3))
   g.setIndex(new T.BufferAttribute(data(p.indices),1))
   mesh(parent,g,materials[p.material])
  }
 }
 build(body,0)
 for(let o of body.children)o.userData.original=o.geometry.attributes.position.array.slice()
 for(let n of doc.nodes.slice(1)){
  let pivot=group(chassis,...n.translation),hub=group(pivot),wheel=group(hub)
  hub.rotation.z=Math.PI/2
  let part=group(wheel);part.rotation.z=-Math.PI/2
  let raw=group(part);raw.quaternion.fromArray(n.rotation)
  build(raw,n.mesh)
  for(let m of raw.children)if(m.material.emissiveIntensity>1)m.material=new T.MeshBasicMaterial({color:m.material.color})
  batch(wheel,2)
  wheels.push({pivot,wheel,r:n.translation[1]})
 }
 for(let d of [-1,1])for(let x of [.661,.954])glows.push(putGlow(body,d*x,1.464,2.725,0xff351b))
 function dent(amount,side){
  for(let o of body.children)if(o.isMesh){
    let p=o.geometry.attributes.position,a=o.userData.original
    for(let i=0;i<p.count;i++){
     let j=i*3,x=a[j],y=a[j+1],z=a[j+2]
     let f=amount*Math.max(0,Math.abs(z)-1.99)*(.68+side*x*.29)
     p.setXYZ(i,x-f*x*.046,y+.063*f*Math.sin(x*9+y*4),z-Math.sign(z)*f*(.19+.06*Math.cos(x*12-y*6)))
    }
    p.needsUpdate=true
  }
 }
 return {root,body,wheels,glows,paint:materials[0],stop:materials[10],dent}
}
