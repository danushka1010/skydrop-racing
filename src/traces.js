import {T,lit,box,softTex,rand} from './lib.js'
import {clamp,gap,terrain,grade} from './physics.js'
export function traces(scene){
 const marks=new T.InstancedMesh(new T.BoxGeometry(.12,.006,1),lit(0x211d18,{transparent:true,opacity:.29,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}),168)
 let i=0,j=0,t=0,last=[],v=new T.Vector3(),o=new T.Object3D(),blur=softTex()
 marks.frustumCulled=false;marks.count=0;scene.add(marks)
 const smoke=Array.from({length:26},()=>{
 let p=new T.Sprite(new T.SpriteMaterial({map:blur,transparent:true,color:0xeee8db,opacity:0,depthWrite:false}));p.visible=false;scene.add(p);return p})
 const jets=Array.from({length:4},()=>{
 let p=new T.Sprite(new T.SpriteMaterial({map:blur,transparent:true,color:0x4cbfff,opacity:.9,depthWrite:false,blending:T.AdditiveBlending}))
 scene.add(p);return p})
 return function render(g,car,dt){
  let skid=(g.brake||g.drift>3.5)&&g.ground&&g.speed>6&&!gap(g.s)&&!g.wait
  if(g.s<.1){marks.count=0;i=0}
  t-=dt
  if(!skid)last=[]
  for(let d of [-1,1]){
    let x=d*(g.level===4?.946:g.model[5]/2-.248)
    let p=jets[d<0?0:2],q=jets[d<0?1:3]
    p.visible=q.visible=g.boost>.04&&(d<0||g.level>0)
    if(p.visible){
     let b=g.model[7]+.17-g.damage*.09
     p.position.copy(car.root.localToWorld(v.set(x,g.level===4?.015:-.331,b)))
     q.position.copy(car.root.localToWorld(v.set(x,g.level===4?.018:-.328,b+.086+rand()*.117)))
     p.scale.setScalar(.27+rand()*.13);q.scale.setScalar(.23+rand()*.09)
     q.material.color.setHex(rand()>.5?0xc8ffff:0xffad61)
    }
    if(!skid||t>0)continue
    let point=car.root.localToWorld(new T.Vector3(d*(g.model[5]/2-.14),-.54,g.model[4]/2))
    point.y=terrain(point.x,-point.z)+.027
    if(last[d]&&point.distanceTo(last[d])<5){
     o.position.copy(point).lerp(last[d],.5);o.lookAt(point);o.scale.z=point.distanceTo(last[d])+.08;o.updateMatrix()
     marks.setMatrixAt(i,o.matrix);i=(i+1)%168;marks.count=Math.min(168,marks.count+1);marks.instanceMatrix.needsUpdate=true
    }
    last[d]=point
    let a=smoke[j++%smoke.length]
    a.visible=true;a.position.copy(point);a.life=.52
  }
  if(t<=0)t=.033
  for(let p of smoke)if(p.visible){
    p.life-=dt;p.position.y+=dt*1.24;p.position.x+=dt*(rand()-.5)
    p.scale.setScalar(.45+(.52-p.life)*3);p.material.opacity=Math.max(0,p.life*.78);p.visible=p.life>0
  }
 }
}
