import {T,group,box,lit,softTex,batch} from './lib.js'
import {Run,grade,terrain,clamp,mix,gap,cars as garage} from './physics.js'
import {buildCar} from './garage.js'
import {contact} from './contact.js'
const $=id=>document.getElementById(id)
const vec=(...v)=>new T.Vector3(...v)
export function dent(g,side,i){
 if(i>=0){
  g.flat=i%2?1:-1;g.flatIndex=i;g.flatTime=8;g.vx+=g.flat*1.3
 }else g.impact(.092,side)
}
export function rivals(scene,camera,motor,scatter,message){
 function spawn(n){
  let car=buildCar(n)
  car.root.renderOrder=-4;scene.add(car.root)
  car.root.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}})
  return {car,n,touch:0}
 }
 const bots=[1,2,3].map(spawn),remote=[],gun=group(scene)
 box(gun,0x202534,.079,.087,.329,0,0,0,.012)
 box(gun,0x464b55,.078,.043,.325,0,.031,0,.008)
 box(gun,0x141924,.069,.171,.099,0,-.109,.092,.014).rotation.x=-.23
 for(let j=0;j<5;j++)box(gun,0x12151a,.081,.037,.008,0,.031,.06+j*.019)
 box(gun,0xff5a16,.019,.017,.018,0,.057,-.137)
 batch(gun,true)
 const blast=new T.Sprite(new T.SpriteMaterial({map:softTex(),color:0xffcc58,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
 gun.add(blast);blast.position.set(0,.016,-.214);blast.scale.set(.7,.53,1)
 let line=box(scene,lit(0xffeb84,{transparent:true,opacity:.91,depthWrite:false,blending:T.AdditiveBlending}),.016,.016,1)
 let cd=0,reload=0,ammo=12,shot=0,marker=0,game,hero,timer=0,online=false,peer=null,send=()=>{},pressed=null
 const pointer=new T.Vector2(0,.17),ray=new T.Raycaster()
 ray.far=155
 function aim(e){pointer.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2)}
 function fire(e){if(e)aim(e);if(cd<=0&&ammo>0&&!game.done&&!game.wait)pressed=pointer.clone()}
 function place(r,s,x,v){
  let g=r.g=new Run(game.level,(evt,val,d)=>{if(evt==='hit')r.car.dent(r.g.damage,d)})
  g.model=[...game.model];g.model.splice(4,5,...garage[r.n].slice(4,9))
  g.props=[];g.x=x;g.s=s;g.y=terrain(x,s)+.58;g.v=v;g.vy=v*grade(s);g.pitch=Math.atan(grade(s))
  r.lane=x;r.touch=0;r.car.dent(0,0);r.car.root.visible=!online
 }
 function init(g,c){
  game=g;hero=c
  for(let r of bots)place(r,Math.min(1327,g.s+[0,11,22,36][r.n]),[0,-3.12,2.9,-.65][r.n],g.v)
  ammo=12;shot=cd=reload=marker=0;pressed=null
  gun.visible=blast.visible=line.visible=false
 }
 function hide(){
  for(let r of bots)r.car.root.visible=false
  gun.visible=blast.visible=line.visible=false;pressed=null
 }
 function network(active,fn){
  hide();online=active;send=fn
  if(peer)peer.car.root.visible=false
  peer=null
 }
 function receive(p){
  if(!online)return
  if(!p){if(peer)peer.car.root.visible=false;peer=null;return}
  if(!peer||p.level!==peer.n){
    if(peer)peer.car.root.visible=false
    peer=remote[p.level]??=spawn(p.level);peer.g={...p,model:garage[p.level],dist:[0,0,0,0]};peer.last=-1
  }
  peer.dest=p;peer.age=0
  peer.car.root.visible=true
  for(let k of ['flat','flatIndex','damage','steer','yaw','pitch','roll','v','vy','vx','spin','wait'])peer.g[k]=p[k]
  if(peer.last!==p.damage){peer.car.dent(p.damage,p.flat||0);peer.last=p.damage}
 }
 function follow(dt){
  if(!peer)return
  let g=peer.g,p=peer.dest
  peer.age+=dt
  for(let [k,v] of [['x','vx'],['s','v'],['y','vy']]){
    let target=p[k]+p[v]*Math.min(.2,peer.age)
    g[k]=Math.abs(target-g[k])>9?target:mix(g[k]+(peer.age<.2?p[v]*dt:0),target,1-Math.exp(-dt*12))
  }
  pose(peer)
 }
 function bump(r,dt){
  r.touch-=dt
  let g=r.g,h=contact(game,g)
  if(h&&h.speed>1.25&&r.touch<=0){
   let f=clamp(h.speed*.007,.022,.19)
   game.impact(f,h.side)
   if(!online)g.impact(f,-h.side)
   r.touch=.28
  }
 }
 function step(dt){
  timer+=dt;cd-=dt;shot-=dt;marker-=dt
  if(reload>0){reload-=dt;if(reload<=0)ammo=12}
  if(online){if(peer&&peer.age<.5)bump(peer,dt);return}
  for(let r of bots){
   let g=r.g,ds=g.s-game.s
   if(g.done)continue
   if(g.wait){g.step(dt,{});if(!g.wait)g.x=r.lane;continue}
   let max=game.model[2],target=clamp(game.v*(.81+.047*r.n)+.16*(12-ds),6,max*1.08)*(g.flat?.64:1)
   let x=r.lane+Math.sin(timer*.55+2.8*r.n)*1.34
   for(let other of bots){
    if(other===r)continue
    let gap=other.g.s-g.s
    if(gap>0&&gap<8&&Math.abs(g.x-other.g.x)<2.3)x+=Math.sign(g.x-other.g.x)*2.6
   }
   let err=clamp(x,-4.2,4.2)-g.x
   g.steer=clamp(err*.345-g.vx*.12-g.yaw*1.39+(g.flat||0)*.23,-1,1)
   g.step(dt,{gas:g.v<target})
   for(let a of game.props){
    if(a.broken||Math.abs(a.s-g.s)>2.15||Math.abs(a.x-g.x)>(a.type==='cone'?1.07:1.34)||g.y>terrain(a.x,a.s)+1.49+(a.h||0))continue
    a.broken=true;a.mesh.visible=false
    scatter(a.x,terrain(a.x,a.s)+.51,a.s,6,a.type==='crate'?1:2)
    if(a.type!=='cone'){g.v*=.87;g.vy*=.87;g.vx-=Math.sign(a.x-g.x)*1.2;g.impact(.026,Math.sign(a.x-g.x))}
   }
   if(g.ground){
    let diff=clamp((target-g.v)*1.12,-8,6)*dt
    g.v+=diff;g.vy+=grade(g.s)*diff
   }
   bump(r,dt)
  }
  for(let i=0;i<bots.length;i++)for(let j=i+1;j<bots.length;j++)contact(bots[i].g,bots[j].g)
 }
 function pose({g,car}){
   car.root.position.set(g.x,g.y-(g.flat?.049:0),-g.s)
   car.root.rotation.set(g.pitch,-g.yaw,g.roll-(g.flat||0)*.066,'YXZ')
   car.wheels.forEach(({pivot,wheel,r},j)=>{
    let f=g.flat&&g.flatIndex===j?.62:1
    pivot.scale.y=f;pivot.position.y=r*f-g.dist[j];wheel.rotation.y=-g.spin;pivot.rotation.y=j<2?-g.steer*.36:0
   })
 }
 const current=()=>online?(peer?[peer]:[]):bots
 function draw(keys,active){
  if(!online)for(let r of bots){r.car.root.visible=true;pose(r)}
  let ret=$('reticle')
  ret.style.left=(pointer.x*.5+.5)*100+'%';ret.style.top=(.5-pointer.y*.5)*100+'%'
  ret.className=marker>0?'hit':'';ret.hidden=!active
  $('weapon').hidden=!active
  $('shots').textContent=game.flat?'Шина · '+Math.ceil(game.flatTime)+' с':''
  gun.visible=active&&(pressed||shot>-.42);blast.visible=line.visible=active&&shot>0
  if(!active)pressed=null
  if(gun.visible){
    let origin=hero.root.localToWorld(vec(-game.model[5]*.59,game.model[8]-.84,-.046))
    gun.position.copy(origin)
    if(pressed){
     camera.updateMatrixWorld();ray.setFromCamera(pressed,camera)
     let hit=null,rival
     for(let r of current()){
      if(!r.car.root.visible)continue
      r.car.root.updateMatrixWorld(true)
      let a=ray.intersectObject(r.car.root,true).find(a=>a.object.isMesh)
      if(a&&(!hit||a.distance<hit.distance)){hit=a;rival=r}
     }
     let end=hit?hit.point:ray.ray.at(155,vec())
     for(let d=1;d<(hit?.distance||155);d+=.65){
       let p=ray.ray.at(d,vec()),s=-p.z
       if(Math.abs(p.x)<11.4&&!gap(s)&&s>=-16&&s<1340&&p.y<terrain(p.x,s)){hit=null;end=p;break}
     }
     cd=.182;shot=.067;ammo--;if(!ammo)reload=1.22
     motor.fx(1860,102,.68,.125,true);motor.fx(163,45,.45,.11)
     if(hit){
      marker=.16
      let r=rival,g=r.g,side=Math.sign(r.car.root.worldToLocal(end.clone()).x)||1
      let wheel=r.car.wheels.findIndex(({pivot})=>pivot.getObjectById(hit.object.id))
      if(online)send({hit:[side,wheel,r.n]})
      else dent(g,side,wheel)
      scatter(end.x,end.y,-end.z,5,0)
      if(wheel>=0){message('ШИНА ПРОБИТА',.91);motor.fx(432,36,.42,.26,true)}
     }
     let dir=end.clone().sub(origin).normalize(),begin=origin.clone().addScaledVector(dir,.23)
     gun.quaternion.setFromUnitVectors(vec(0,0,-1),dir)
     line.position.copy(begin).lerp(end,.5);line.scale.z=begin.distanceTo(end)
     line.quaternion.setFromUnitVectors(vec(0,0,1),dir)
     line.visible=blast.visible=true;pressed=null
    }
  }
  $('ammo').textContent=reload>0?'Зарядка…':String(ammo).padStart(2,'0')+' / 12'
 }
 return {init,step,draw,aim,fire,network,receive,follow,hide,get cars(){return current()}}
}
