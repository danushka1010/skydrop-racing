import {T,group,mesh,box,lit,softTex,rand} from './lib.js'
import {cars,Run,DT,finish,clamp,smooth,grade,terrain,gap,road,mix,base,wall,edge} from './physics.js'
import {buildCar} from './garage.js'
import {world} from './world.js'
import {circuit} from './track.js'
import {obstacles,updateProps} from './props.js'
import {traces} from './traces.js'
import {aircraft} from './jet.js'
import {multiplayer} from './network.js'
import {rivals,dent,ram} from './rivals.js'
import {Motor,tunnel,airflow} from './effects.js'
import {bake} from './cache.js'
import {mirror} from './road.js'
import {environment,prepare,timber,plate} from './light.js'
async function launch(){
 await prepare()
let $=id=>document.getElementById(id),fmt=t=>[Math.floor(t/60),Math.floor(t%60),Math.floor(t*100%100)].map(n=>String(n).padStart(2,'0')).join(':').replace(/:(\d\d)$/,'.$1')
let save={level:0,unlocked:0,laps:0,times:[],sound:true,quality:2,cam:0}
try{Object.assign(save,JSON.parse(localStorage.skyDrop_v3||'{}'))}catch{}
if(!save.version||save.version<4){
 let map=[0,2,4,5,6,7],old=save.times;save.level=map[save.level]||0;save.unlocked=map[save.unlocked]||0;save.times=[];old.forEach((t,i)=>save.times[map[i]]=t);save.version=4
}
if(save.version===4){
 save.times.splice(4,0,null);if(save.level>=4)save.level++;if(save.unlocked>=4)save.unlocked++;save.version=5
}
function store(){try{localStorage.skyDrop_v3=JSON.stringify(save)}catch{}}
let keys={},vehicles=[],game,car,running=false,paused=false,transition=0,phase=0,now=0,flash=0,notice=0,viewAngle=0,dragging=false,motor=new Motor(),respawn=0
let renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance',alpha:false})
document.body.prepend(renderer.domElement)
let scene=new T.Scene(),camera=new T.PerspectiveCamera(58,1,.16,11800)
scene.background=new T.Color(0xc8e5ff);scene.fog=new T.FogExp2(0xe8b9ae,.000566)
let env=environment(renderer);scene.environment=env;scene.environmentIntensity=.77
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;let sun=new T.DirectionalLight(0xffbd83,3.55);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{top:22,bottom:-22,left:-22,right:22,near:1,far:174});sun.shadow.normalBias=.021;sun.shadow.bias=-.00016;sun.shadow.camera.updateProjectionMatrix()
scene.add(sun,sun.target)
scene.add(new T.HemisphereLight(0xa9c5fa,0xc09a8c,.81))
bake(renderer)
let animateRing=circuit(scene),animateSky=world(scene),warp=tunnel(),props=group(scene)
warp.scene.environment=env
let shadowTex=softTex()
function shade(w,h,opacity){
 let o=mesh(scene,new T.PlaneGeometry(w,h),lit(0x160c10,{map:shadowTex,transparent:true,depthWrite:false,opacity,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}))
 o.rotation.order='YXZ';return o
}
let sh=shade(3.9,7.3,.89),sh2=shade(3,5.6,.59)
let debris=[],materials=[lit(0xffb051),lit(0xfff6ab),lit(0xeab374,{map:timber}),lit(0xffefb6,{map:timber}),lit(0xff6b1a,{map:plate}),lit(0x848792,{map:plate})]
let pieces=materials.map(m=>{let o=new T.InstancedMesh(new T.BoxGeometry(),m,180);o.count=0;o.frustumCulled=false;scene.add(o);return o})
function scatter(x,y,s,num,type){
 for(let j=0;j<num;j++){
  let a=rand()*6.28,r=rand()*5+.5,size=type?.13+.25*rand():.053
  let o=new T.Object3D();o.position.set(x,y,-s);o.scale.set(size,size*.55,size*2.3);o.pool=pieces[(type==1?2:type==2?4:0)+(j%2)]
  debris.push({o,vx:r*Math.cos(a),vy:rand()*6+1,v:game.v*.56+r*Math.sin(a),life:(type?1.1:.31)+rand()*.38})
 }
}
function message(txt,sec=1.2){$('banner').textContent=txt;notice=sec}
function event(evt,a,b){
 if(evt==='break'){
  a.mesh.visible=false
  if(net.online)net.send({broken:[game.level,game.props.indexOf(a),round]})
  scatter(a.x,terrain(a.x,a.s)+.6,a.s,a.type=='cone'?4:12,a.type=='crate'?1:2)
  motor.fx(1100,90,.31,.34,true)
 }else if(evt==='hit'){
  car.dent(game.damage,b);scatter(game.x+b*.8,game.y,game.s,8,0)
  motor.fx(118,32,.41,.25)
 }else if(evt==='land'){
  if(a>1)motor.fx(93,35,Math.min(.37,a*.036),.22)
  if(b>.74)message('ПОЛЁТ  +'+b.toFixed(2)+' С',.84)
 }else if(evt==='boost'){
  message('УСКОРЕНИЕ',.95);motor.fx(230,1920,.45,1.24,true)
 }else if(evt==='save'){message('ТОЧКА СОХРАНЕНА',.94);motor.fx(618,982,.041,.2)}
 else if(evt==='fall'){message('СХОД С ТРАССЫ',1.27)}
 else if(evt==='return'){message('ВОЗВРАТ  +2 С');if(net.online)game.x=net.host?-1.55:1.55;respawn=.41;flash=.69;car.dent(game.damage,0);snapCamera()}
 else if(evt==='finish'){
   returning=false
   $('result').textContent='ОБРАТНЫЙ ПОЛЁТ   /   1 330 М'
   $('newName').textContent='Falcon S9'
   $('stats').textContent='Вернись в золотое кольцо над стартом'
   traffic.hide();sh.visible=sh2.visible=false
   for(let p of pieces)p.visible=false
   document.body.classList.remove('aiming')
   transition=.0001;phase=0;dragging=false;viewAngle=orbitPitch=0
   $('hud').style.opacity=0;motor.fx(85,3200,.81,1.35,true);motor.fx(42,349,.26,1.68)
 }
}
let streaks=traces(scene),wind=airflow(scene)
let traffic=rivals(scene,camera,motor,scatter,message)
let flight=aircraft(scene,camera,message,motor,land,orbitView),returning=false,opponent='на старте',round=0
function snapshot(){
 let g=flight.active?flight:game
 let mode=transition&&phase<3?2:flight.active?1:0
 let p=[mode,game.level,g.x,g.y,g.s,g.yaw,g.pitch,g.roll,g.v,g.vx,g.vy,g.spin,g.steer,g.damage,g.flat,g.flatIndex,g.wait,round]
 if(paused||game.done||!running)p[8]=p[9]=p[10]=0
 return p.map(n=>Math.round((Number(n)||0)*1000)/1000)
}
function ondata(a){
 if(a.p){
  if(!Array.isArray(a.p)||a.p.length!==18||!a.p.every(n=>Number.isFinite(n)&&Math.abs(n)<100000))return
  const [mode,level,x,y,s,yaw,pitch,roll,v,vx,vy,spin,steer,damage,flat,flatIndex,wait,lap]=a.p
  if(!Number.isInteger(level)||!cars[level]||damage<0||damage>1)return
  let pos={level,x,y,s,yaw,pitch,roll,v,vx,vy,spin,steer,damage,flat,flatIndex,wait}
  opponent=(mode===1?'Полёт':mode===2?'Портал':cars[level][0])+'  /  '+Math.max(0,Math.round(mode===1?s:finish-s))+' м'
  flight.follow(mode===1?pos:null);traffic.receive(mode===0?pos:null)
 }
 if(Array.isArray(a.ram)&&a.ram[1]===game.level&&[1,-1].includes(a.ram[0])&&!game.done&&!flight.active&&!game.wait&&!transition){ram(game,a.ram[0]);message('УДАР ИСТРЕБИТЕЛЯ',1.2)}
 if(Array.isArray(a.hit)&&!flight.active&&!game.done&&!game.wait&&!transition){
   let [side,index,target]=a.hit
   if(Math.abs(side)!==1||!Number.isInteger(index)||index< -1||index>3||target!==game.level)return
   dent(game,Number(side),index)
   if(index>=0){message('ПРОБИТА ШИНА',1.1);motor.fx(450,39,.47,.31,true)}
 }
 if(Array.isArray(a.broken)&&a.broken[0]===game.level&&a.broken[2]===round){
   let item=game.props[a.broken[1]]
   if(item&&Number.isInteger(a.broken[1])&&!item.broken){
    item.broken=true;scatter(item.x,terrain(item.x,item.s)+.58,item.s,6,item.type==='crate'?1:2)
   }
 }
}
const net=multiplayer((host,initial)=>{
 paused=false;$('menu').hidden=true;keys={};round=0;opponent='на старте'
 traffic.network(true,obj=>net.send(obj));start(initial);$('tip').hidden=true
},()=>{
 paused=false;$('menu').hidden=true;keys={};round=0;traffic.network(false,()=>{});flight.follow(null);start(save.level)
},ondata,snapshot)
let toLevel=0
function nextCar(){
 toLevel=game.level===4&&!net.online&&save.unlocked<4?save.unlocked+1:(game.level+1)%cars.length
 if(toLevel===game.level)toLevel=5
 return toLevel
}
function land(){
 returning=true
 let next=nextCar()
 let pb=!save.times[game.level]||game.time<save.times[game.level]
 if(pb)save.times[game.level]=game.time
 save.laps++;round++;if(!net.online)save.level=next
 save.unlocked=Math.max(save.unlocked,next);store()
 $('result').textContent=(next?'Новая машина':'Новый круг')+'   /   0'+(next+1)+'  из  09'
 $('newName').textContent=cars[next][0]
 $('stats').textContent=fmt(game.time)+'   ·   '+Math.round(game.best*3.6)+' км/ч   ·   Кольца  '+flight.score+'/3'+(pb?'   ·   Рекорд!':'')
 transition=.0001;phase=0;dragging=false;viewAngle=orbitPitch=0
 $('hud').style.opacity=0;motor.fx(85,3200,.81,1.35,true);motor.fx(42,349,.26,1.68)
}

function choose(i){
 if(car)car.root.removeFromParent()
 car=vehicles[i]??=buildCar(i)
 car.root.renderOrder=-6;car.root.scale.setScalar(1);car.dent(0,0);car.root.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});scene.add(car.root)
}
function start(i,rolling=false){
 keys.bank=keys.climb=0;flight.stop();$('flight').hidden=true;$('hud').classList.remove('air','faded');$('goal').textContent='До портала'
 if(!rolling){document.body.classList.remove('aiming');phase=0;transition=0;$('hud').style.opacity=1;$('transition').style.opacity=0;flash=0}
 if(!net.online){if(i!==4||save.unlocked>=4)save.level=i;store()}
 game=new Run(i,event);choose(i);obstacles(props,game)
 if(net.online)game.x=net.host?-1.55:1.55
 debris=[]
 if(rolling){game.v=8+i;game.vy=grade(0)*game.v}
 traffic.init(game,car)
 running=rolling;respawn=0;notice=0
 $('stage').textContent='0'+(i+1)+' / 09'
 $('model').textContent=cars[i][0]
 $('segments').innerHTML=cars.map((c,j)=>'<i class="'+(j<=i?'on':'')+'"></i>').join('')
 $('keys').style.opacity=rolling?0:1
 $('tip').hidden=rolling
 orbitPitch=0;viewAngle=rolling?0:-.62;staging=rolling?0:1;snapCamera()
}
let rush=0,kick=0,camPitch=0,camYaw=0,camLift=0,staging=1
let orbitPitch=0,orbitX=0,orbitY=0
function orbitMove(e){
 const dx=e.clientX-orbitX,dy=e.clientY-orbitY
 orbitX=e.clientX;orbitY=e.clientY
 viewAngle+=dx*.009
 orbitPitch=Math.max(-.48,Math.min(1.08,orbitPitch-dy*.0065))
}
function orbitView(g,plane=false){
 if(!orbitPitch&&(!plane||!viewAngle))return
 const p=camera.position,cx=g.x,cy=g.y+(plane?0:g.level===4?.95:.18),cz=-g.s
 const x=p.x-cx,z=p.z-cz,h=p.y-cy,flatDist=Math.hypot(x,z),radius=Math.hypot(flatDist,h)
 const old=Math.atan2(h,flatDist),angle=Math.atan2(x,z)-(plane?viewAngle:0)
 const elevation=Math.max(-.92,Math.min(1.43,old+orbitPitch))
 const dist=Math.cos(elevation)*radius
 p.x=cx+Math.sin(angle)*dist;p.z=cz+Math.cos(angle)*dist
 const floor=Math.abs(p.x)<edge&&!gap(-p.z)?terrain(p.x,-p.z)+.48:-Infinity
 p.y=Math.max(cy+Math.sin(elevation)*radius,floor)
 if(plane)camera.rotateOnWorldAxis(camera.up,-viewAngle)
 const change=Math.atan2(p.y-cy,dist)-old
 camera.rotateX(-change+Math.min(.135,Math.max(0,change-orbitPitch)*.45))
}
function snapCamera(){camPitch=Math.atan(grade(game.s));camYaw=game.yaw;camLift=game.y}
function driveCamera(dt,intro=0){
 if(running)staging*=Math.exp(-dt*4.3)
 let g=game,v=g.speed,far=save.cam===1,close=save.cam===2
 rush=mix(rush,running?smooth((v-7)/56):0,1-Math.exp(-dt*4.3))
 kick=mix(kick,g.boost>0?1:0,1-Math.exp(-dt*(g.boost>0?10:4)))
 let slope=Math.atan(grade(g.s+10))
 camPitch=mix(camPitch,slope,1-Math.exp(-dt*5.4));camYaw=mix(camYaw,g.yaw*.62,1-Math.exp(-dt*6.1));camLift=mix(camLift,g.y,1-Math.exp(-dt*16))
 if(!dragging&&running)viewAngle*=Math.exp(-dt*5.4)
 let angle=camYaw+viewAngle+intro*.86
 let truck=g.level===4
 let back=(truck?2.68:0)+(-.23*staging)+(far?8.6:close?4.02:6.05)+-.46*rush+.58*kick+intro*1.54
 let up=(truck?1.94:g.level===3?.55:0)+(-1.06*staging)+(far?3.27:close?.81:1.68-.38*smooth(v/24))+intro*.53-(close?.07:.23)*rush
 let rise=Math.max(0,camLift-g.y+g.vy*.057)*.37
 let zz=back*Math.cos(camPitch)+up*Math.sin(camPitch),yy=up*Math.cos(camPitch)-back*Math.sin(camPitch)
 let dx=-Math.sin(angle)*zz,dz=Math.cos(angle)*zz
 let cy=g.y+yy+rise
 cy=Math.max(cy,terrain(g.x+dx,g.s-dz)+.94)
 camera.position.set(g.x+dx,cy,-g.s+dz)
 let focus=far?6:close?3.7:4.1
 let focusH=g.y+(truck?1.05:0)+Math.sin(camPitch)*focus+(-.02+staging*1.07)
 if(g.wait)focusH=Math.max(focusH,base(g.s)-2)
 camera.lookAt(g.x+Math.sin(angle)*focus,focusH,-g.s-Math.cos(angle)*focus)
 orbitView(g)
 camera.rotateZ(g.roll*.081-(g.steer*.021*clamp(v/35,0,1)))
 camera.position.y+=g.rumble*(rand()-.5)+(.008*rush+.006*kick)*Math.sin(now*43)
 camera.rotateZ(-g.steer*rush*.024)
 wind(dt,camera,running&&Math.abs(viewAngle)<.45?v:0,g.boost>0,g.yaw*.5)
 let fov=(far?61:close?66:56)+18*rush+8*kick+intro*11
 camera.fov=mix(camera.fov,fov,1-Math.exp(-dt*5))
 camera.updateProjectionMatrix()
}
function positionCar(){
 let g=game,o=car.root
 o.position.set(g.x,g.y-(g.flat?.048:0),-g.s)
 o.rotation.set(g.pitch,-g.yaw,g.roll-(g.flat||0)*.063,'YXZ')
 car.wheels.forEach(({pivot,wheel,r},j)=>{
  pivot.scale.y=g.flat&&g.flatIndex===j?.62:1;pivot.position.y=r*pivot.scale.y-g.dist[j];pivot.rotation.y=j<2?-g.steer*.39:0
  wheel.rotation.y=-g.spin
 })
 car.glows.forEach(o=>o.material.opacity=g.brake?.97:.55)
 car.stop.color.setHex(g.brake?0xffaf8f:0xff482c)
 let h=terrain(g.x,g.s),height=Math.max(0,g.y-h-.56),d=grade(g.s)
 if(!gap(g.s)&&!gap(g.s-.2)&&!gap(g.s+.2))d=(road(g.s+.2)-road(g.s-.2))/.4
 for(let [o,m] of [[sh,.93],[sh2,.66]]){
  o.visible=!gap(g.s)&&Math.abs(g.x)<edge&&g.y>h-.08
  o.position.set(g.x-(o===sh?.18:0),h+.042,-g.s)
  o.rotation.set(Math.atan(d)-Math.PI/2,-g.yaw*.7,0,'YXZ')
  o.material.opacity=m*.64/(1+height*.75)
 }
}
let rpmBars=Array.from({length:16},()=>$('rpm').appendChild(document.createElement('i')))
function hud(){
 let g=game,v=g.speed
 let gear=clamp(Math.floor(v/(g.model[2]*.225))+1,1,6),rpm=clamp(v/(g.model[2]*.225)*.54+.43-(gear-1)*.54,.13,1)
 if(v<6)rpm=.15+v*.103
 let p=clamp(g.s/finish*100,0,100)+'%'
 $('left').textContent=Math.ceil(Math.max(0,finish-g.s)).toLocaleString('ru-RU')+' м'
 $('progress').style.width=p;$('progress').style.setProperty('--p',p)
 $('speed').textContent=Math.round(v*3.6);$('gear').textContent=v<.2?'N':g.v<0?'R':gear
 rpmBars.forEach((o,i)=>o.className=i/16<rpm?(i>12?'hot':'on'):'')
 $('clock').textContent=fmt(g.time)
 $('health').style.width=g.damage*100+'%';$('health').style.background=g.damage>.7?'#ff6634':''
 $('hp').textContent=Math.round(g.damage*100)+'%'
 $('banner').style.opacity=notice>0?1:0
 if(running)$('keys').style.opacity=0
 motor.update(save.sound&&!paused&&running,v,rpm,keys.gas,g.level,!g.ground,g.boost>0)
}
function particles(dt){
   for(let o of pieces)o.count=0
   for(let i=debris.length-1;i>=0;i--){
    let a=debris[i],o=a.o
    o.position.x+=dt*a.vx;o.position.y+=dt*a.vy;o.position.z-=dt*a.v;a.vy-=dt*13;o.rotation.x+=dt*8;o.rotation.y+=dt*11
    a.life-=dt;if(a.life<0){debris.splice(i,1)}else if(o.pool.count<180){o.updateMatrix();o.pool.setMatrixAt(o.pool.count++,o.matrix)}
   }
   for(let o of pieces){o.visible=o.count>0;if(o.visible)o.instanceMatrix.needsUpdate=true}
}
function flyFrame(dt){
 if(!dragging)viewAngle*=Math.exp(-dt*5.4)
 game.time+=dt
 let count=Math.max(1,Math.ceil(dt/DT))
 for(let j=0;j<count;j++){
  flight.fly(dt/count,keys)
  if(!flight.active||returning&&transition&&phase===0)break
  traffic.airTraffic(flight,dt/count)
 }
 if(!flight.active)return
 particles(dt)
 sun.target.position.set(flight.x,flight.y,-flight.s+10);sun.position.copy(sun.target.position).add(new T.Vector3(-42,37,-69))
 animateSky(now,camera);animateRing(now)
 let f=flight,p=clamp(100-f.s/finish*100,0,100)+'%'
 $('left').textContent=Math.ceil(Math.max(0,f.s))+' м'
 $('progress').style.width=p;$('progress').style.setProperty('--p',p)
 $('speed').textContent=Math.round(f.v*Math.hypot(1,grade(f.s))*3.6)
 $('gear').textContent=keys.hand?'ФОРСАЖ':'S9';$('clock').textContent=fmt(game.time)
 $('banner').style.opacity=notice>0?1:0
 motor.update(save.sound&&!paused,f.v,1.16+f.v*.006,keys.gas,6,true,keys.hand,true)
 wind(dt,camera,f.v,keys.hand,-f.dx*.003,true)
 renderer.render(scene,camera)
}
function portal(dt){
 transition+=dt
 let t=transition
 if(phase===0){
   phase=1;flash=.99;$('hud').classList.add('faded')
   warp.scene.add(returning?flight.root:car.root)
 }
 if(t<2.04){
   if(t>=.97&&phase===1){
     phase=2
     if(returning){flight.stop();choose(toLevel);warp.scene.add(car.root)}
     else{car.root.removeFromParent();warp.scene.add(flight.root)}
     flash=1
     motor.fx(1120,62,.67,1.19,true);motor.fx(145,49,.48,.84)
   }
   let angle=smooth(t/1.96)*Math.PI*2
   let radius=5.53+Math.sin(t*Math.PI*.5)*1.26
   let jet=returning?phase===1:phase===2,obj=jet?flight.root:car.root
   obj.position.set(0,(jet?.1:-.51)+Math.sin(t*3)*.13,0)
   obj.rotation.set(-.035,angle,(jet?.27:.045)*Math.sin(t*4))
   obj.scale.setScalar((jet?.365:1)*(1-.46*Math.exp(-Math.pow((t-.97)/.127,2))))
   if(!jet)for(let w of car.wheels)w.wheel.rotation.y+=dt*17
   warp.update(t)
   camera.position.set(Math.sin(t*3.3)*.72,1.12,radius)
   camera.lookAt(0,.42,0);camera.fov=61+18*Math.exp(-Math.pow((t-.97)/.27,2));camera.updateProjectionMatrix()
   $('transition').style.opacity=smooth((t-1.03)/.28)
   renderer.render(warp.scene,camera);return
 }
 if(phase===2){
  phase=3;flash=1
  if(returning)start(toLevel,true)
  else{
    traffic.sortie();flight.reset();$('flight').hidden=false;$('hud').classList.add('air');$('goal').textContent='До старта'
    $('model').textContent='Falcon S9';$('keys').style.opacity=0
    message('W — ГАЗ  ·  ЗАЖМИ SHIFT ДЛЯ ТАРАНА',3.45)
  }
  $('hud').classList.remove('faded');$('hud').style.opacity=1
 }
 $('transition').style.opacity=1-smooth((t-2.48)/.64)
 if(t>=3.16){transition=0;phase=0}
}

function render(dt){
 let countdown=net.online&&performance.now()<net.until
 if(net.online){
  let remaining=Math.ceil((net.until-performance.now())/1000)
  if(countdown){message('СТАРТ   '+remaining,.5);$('tip').hidden=true}
  else if(!running&&!transition&&!paused){running=true;message('СТАРТ!',.7)}
  traffic.follow(dt)
  $('livenet').textContent='Друг  ·  '+opponent
 }
 if(!paused){
  now+=dt;notice-=dt;flash=Math.max(0,flash-dt*3.69);respawn=Math.max(0,respawn-dt)
  if(transition)portal(dt)
  if(phase!==1&&phase!==2&&flight.active)flyFrame(dt)
  else if(phase!==1&&phase!==2){
   if(running&&!respawn&&!game.done&&!countdown){
    acc+=dt
    while(acc>=DT){game.step(DT,keys);if(!transition||phase===3)traffic.step(DT,keys);acc-=DT;if(game.done)break}
   }
   particles(dt)
   updateProps(props,game)
   sun.target.position.set(game.x,game.y,-game.s-9);sun.position.copy(sun.target.position).add(new T.Vector3(-42,37,-69));positionCar();driveCamera(dt,phase===3?1-smooth((transition-2.04)/1.05):0)
   streaks(game,car,dt);let canAim=running&&!game.wait&&!transition&&!countdown
   document.body.classList.toggle('aiming',canAim);traffic.draw(keys,canAim);animateSky(now,camera);animateRing(now);hud()
   mirror(renderer,camera,game,car,traffic.cars)
   renderer.render(scene,camera)
  }
  $('flash').style.opacity=flash
 }
}
function size(){
 camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
 let ratio=Math.min(Math.max(1.2,devicePixelRatio),[.78,1,2][save.quality],Math.sqrt([900000,2100000,4800000][save.quality]/(innerWidth*innerHeight)))
 sun.castShadow=save.quality>0;renderer.setPixelRatio(ratio);renderer.setSize(innerWidth,innerHeight)
}
function buttons(){
 $('wave').setAttribute('d',save.sound?'M15 8Q19 12 15 16M18 5Q25 12 18 19':'M15 9L21 15M21 9L15 15')
 $('audio').textContent=save.sound?'Включён':'Выключен'
 $('quality').textContent=['Экономная','Стандартная','Максимальная'][save.quality]
 $('cam').textContent=['Обычная','Дальняя','Ближняя'][save.cam]
}
function pause(b){
 if(!$('lobby').hidden)return
 $('restart').disabled=net.online
 if(transition&&b&&phase!==3)return
 paused=b;$('menu').hidden=!b;keys={};dragging=false
 if(b){
   motor.update(false,0,0,false,0,false)
   $('garage').replaceChildren()
   cars.forEach((car,i)=>{
    let o=document.createElement('button');let locked=i!==4&&i>save.unlocked;o.textContent=locked?'🔒 0'+(i+1):car[0];o.disabled=net.online||locked
    if(i===game.level)o.className='sel'
    o.onclick=()=>{start(i);pause(false)}
    $('garage').append(o)
   })
   $('record').textContent='Лучшее время  '+(save.times[game.level]?fmt(save.times[game.level]):'—')+'   /   Спусков  '+save.laps
 }
}
function sound(){motor.start();save.sound=!save.sound;buttons();store();if(!save.sound)motor.update(false,0,0,false,0,false)}
function cam(){orbitPitch=viewAngle=0;save.cam=(save.cam+1)%3;buttons();store()}
$('sound').onclick=$('audio').onclick=sound;$('pause').onclick=()=>pause(true);$('resume').onclick=()=>pause(false)
$('cam').onclick=cam;$('quality').onclick=()=>{save.quality=(save.quality+1)%3;size();buttons();store()}
$('full').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen().catch(()=>{})}
$('restart').onclick=()=>{start(game.level);pause(false)}
function press(k,v){
 if(paused||(!$('lobby').hidden&&v))return
 if(v&&k==='fire'&&!keys.fire&&running&&!transition&&!flight.active)traffic.fire()
 if(v){motor.start();if(!running&&k==='gas'&&!net.online){running=true;$('tip').hidden=true}}
 keys[k]=v
}
const keyMap={ShiftLeft:'skim',ShiftRight:'skim',KeyF:'fire',ArrowUp:'gas',KeyW:'gas',ArrowDown:'back',KeyS:'back',ArrowRight:'right',KeyD:'right',ArrowLeft:'left',KeyA:'left',Space:'hand'}
addEventListener('keydown',e=>{
 if(!$('lobby').hidden){if(e.code==='Escape')$('hideRoom').click();return}
 if(flight.active&&['ArrowUp','ArrowDown'].includes(e.code)){e.preventDefault();press(e.code==='ArrowUp'?'up':'down',true);return}
 if(keyMap[e.code]){e.preventDefault();press(keyMap[e.code],true)}
 if(e.repeat)return
 if(e.code==='Escape'||e.code==='KeyP')pause(!paused)
 if(e.code==='KeyM')sound()
 if(e.code==='KeyC')cam()
 if(e.code==='KeyR'&&!paused&&!transition&&running&&!respawn){if(flight.active){flight.reset();traffic.sortie()}else game.reset()}
})
addEventListener('keyup',e=>{if(e.code==='ArrowUp')keys.up=false;if(e.code==='ArrowDown')keys.down=false;if(keyMap[e.code])press(keyMap[e.code],false)})
addEventListener('blur',()=>{keys={};dragging=false;if(running&&!transition&&!net.online)pause(true)})
for(let o of document.querySelectorAll('[data-key]')){
 o.onpointerdown=e=>{o.setPointerCapture(e.pointerId);press(o.dataset.key,true)}
 o.onpointerup=o.onpointercancel=()=>press(o.dataset.key,false)
}
renderer.domElement.oncontextmenu=e=>e.preventDefault()
renderer.domElement.onpointerdown=e=>{
 renderer.domElement.setPointerCapture(e.pointerId)
 if(flight.active&&e.button===0){steerJet(e);return}
 if(e.button===2||!running||e.pointerType==='touch'){orbitX=e.clientX;orbitY=e.clientY;dragging=true;return}
 if(e.button===0&&!paused&&!transition&&!flight.active)traffic.fire(e)
}
function steerJet(e){
 const axis=v=>Math.sign(v)*Math.min(1,Math.max(0,Math.abs(v)-.038)*3.1)
 keys.bank=axis(.5-e.clientX/innerWidth)
 keys.climb=axis(.5-e.clientY/innerHeight)
 const cue=document.getElementById('flightCue')
 cue.style.left=e.clientX+'px';cue.style.top=e.clientY+'px'
}
renderer.domElement.onpointermove=e=>{
 if(paused)return
 if(dragging)orbitMove(e)
 else if(flight.active)steerJet(e)
 else traffic.aim(e)
}
renderer.domElement.onpointerup=renderer.domElement.onpointercancel=e=>{
 dragging=false
 if(e.pointerType==='touch')keys.bank=keys.climb=0
}
renderer.domElement.onpointerleave=()=>{keys.bank=keys.climb=0}
addEventListener('resize',size)
let acc=0,prev=0
function loop(t){
 if(!running&&!net.online&&!dragging&&!transition&&prev&&t-prev<32){requestAnimationFrame(loop);return}
 let dt=prev?Math.min(.083,Math.max(0,(t-prev)/1000)):1/60
 prev=t;render(dt);requestAnimationFrame(loop)
}
buttons();size();start(save.level);render(.016);$('loading').hidden=true

requestAnimationFrame(loop)
}
launch().catch(e=>{console.error(e);document.getElementById("loading").textContent="Ошибка графики. Открой файл в Chrome или Edge с WebGL 2."})
