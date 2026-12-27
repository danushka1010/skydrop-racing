import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
export {T}
export let seed=95827
export const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
export function canvas(w,h,draw,repeat=false){
 let c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h)
 let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8
 if(repeat)t.wrapS=t.wrapT=T.RepeatWrapping
 return t
}
const cache=new Map
export function mat(c,opts={}){
 if(c.isMaterial)return c
 if(!Object.keys(opts).length&&cache.has(c))return cache.get(c)
 let m=new T.MeshStandardMaterial({color:c,...opts})
 if(!Object.keys(opts).length)cache.set(c,m)
 return m
}
export const lit=(c,o={})=>new T.MeshBasicMaterial({color:c,...o})
export function put(parent,obj,x=0,y=0,z=0){
 parent.add(obj);obj.position.set(x,y,z);return obj
}
export const group=(p,...v)=>put(p,new T.Group,...v)
export const mesh=(p,g,m,...v)=>put(p,new T.Mesh(g,mat(m)),...v)
const cube=new T.BoxGeometry
export function box(p,m,w,h,d,x,y,z,r=0){
 let o=mesh(p,r?new RoundedBoxGeometry(w,h,d,2,r):cube,m,x,y,z)
 if(!r)o.scale.set(w,h,d)
 return o
}
let cylinders={}
export function cyl(p,m,rt,rb,h,x,y,z,n=24){
 let key=[rt,rb,h,n].join()
 return mesh(p,cylinders[key]??=new T.CylinderGeometry(rt,rb,h,n),m,x,y,z)
}
export function beam(p,m,a,b,w,h=w){
 let v=new T.Vector3(...b),u=new T.Vector3(...a),o=box(p,m,w,h,u.distanceTo(v),...u.clone().lerp(v,.5).toArray())
 o.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),v.sub(u).normalize());return o
}
export function geo(pos,idx,uv){
 let g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));if(idx)g.setIndex(idx)
 if(uv)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();return g
}
export function quad(p,m,a,b,c,d){
 return mesh(p,geo([...a,...b,...c,...d],[0,1,2,0,2,3],[0,0,1,0,1,1,0,1]),m)
}
let parts=new T.MeshStandardMaterial({vertexColors:true,roughness:1,metalness:1,side:T.DoubleSide})
parts.onBeforeCompile=s=>{
 s.vertexShader='attribute vec2 metal;varying vec2 finishMetal;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfinishMetal=metal;')
 s.fragmentShader='varying vec2 finishMetal;\n'+s.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=finishMetal.y;').replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=finishMetal.x;')
}
export function batch(p,colorize=false){
 p.updateWorldMatrix(true,true)
 let inv=p.matrixWorld.clone().invert(),list=new Map(),vc=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 p.traverse(o=>{
  if(!o.isMesh)return
  let g=o.geometry.clone();if(!g.index){let idx=new Uint16Array(g.attributes.position.count);for(let k=0;k<idx.length;k++)idx[k]=k;g.setIndex(new T.BufferAttribute(idx,1))}
  g.applyMatrix4(new T.Matrix4().multiplyMatrices(inv,o.matrixWorld))
  if(!g.attributes.uv)g.setAttribute('uv',new T.BufferAttribute(new Float32Array(g.attributes.position.count*2),2));let m=o.material
  if(colorize&&m.isMeshStandardMaterial&&!m.map&&(colorize!==2||!m.isMeshPhysicalMaterial)){
   let colors=new Float32Array(g.attributes.position.count*3)
   for(let j=0;j<colors.length;j+=3)m.color.toArray(colors,j)
   g.setAttribute('color',new T.BufferAttribute(colors,3))
   if(colorize===2){
     const mr=new Float32Array(g.attributes.position.count*2)
     for(let j=0;j<mr.length;j+=2){mr[j]=m.metalness;mr[j+1]=m.roughness}
     g.setAttribute('metal',new T.BufferAttribute(mr,2));m=parts
   }else m=vc
  }
  if(!list.has(m))list.set(m,[])
  list.get(m).push(g)
 })
 p.clear()
 for(let [m,a] of list)mesh(p,mergeGeometries(a),m)
 return p
}
export function environment(renderer){
 let tex=canvas(1024,512,(c,w,h)=>{
  let g=c.createLinearGradient(0,0,0,h)
  ;[[0,'#4175ab'],[.36,'#98caff'],[.46,'#fafaff'],[.52,'#fffdec'],[.54,'#293145'],[.65,'#67645d'],[1,'#292b2e']].forEach(a=>g.addColorStop(...a))
  c.fillStyle=g;c.fillRect(0,0,w,h)
  for(let i=0;i<80;i++){c.fillStyle=rand()<.5?'#303944':'#647380';c.fillRect(rand()*w,224+rand()*42,4+rand()*20,48)}
  c.fillStyle='#fff';for(let i=0;i<8;i++)c.fillRect(rand()*w,105+rand()*110,80+rand()*230,5+rand()*18)
 })
 tex.mapping=T.EquirectangularReflectionMapping
 let pm=new T.PMREMGenerator(renderer),out=pm.fromEquirectangular(tex)
 tex.dispose();pm.dispose();return out.texture
}
export function softTex(){
 return canvas(128,128,(c,w,h)=>{let g=c.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'#fff');g.addColorStop(.38,'#ffffffbd');g.addColorStop(.8,'#ffffff30');g.addColorStop(1,'#fff0');c.fillStyle=g;c.fillRect(0,0,w,h)})
}

