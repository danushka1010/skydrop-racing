import {T,group,box,cyl,mat,lit,mesh,beam,batch,quad,geo,softTex,canvas} from './lib.js'
import {base,grade,clamp,mix,finish,terrain,gap,edge} from './physics.js'
function airframe(){
 const shell=new T.Group(),navy=mat(0x182636,{metalness:.59,roughness:.34}),silver=mat(0x8396a0,{metalness:.63,roughness:.31}),gold=mat(0xff951a,{metalness:.32}),iron=mat(0x3f4c5b,{metalness:.71}),hot=lit(0xfff5cd),blue=lit(0x18bcff)
 const glass=mat(0x254269,{metalness:.84,roughness:.12}),soft=softTex()
 function hull(x,rows,m){
  let pos=[],ix=[],n=28
  for(let [z,y,w,h] of rows){
    let k=pos.length/3
    for(let j=0;j<n;j++){
      let a=j*2*Math.PI/n
      pos.push(x+w*Math.cos(a),y+h*Math.sin(a),z)
      if(k){let u=k+j,v=k+(j+1)%n;ix.push(u-n,v-n,u,u,v-n,v)}
    }
  }
  mesh(shell,geo(pos,ix),m)
 }
 hull(0,[[-7.3,0,.01,.01],[-5.2,0,.47,.51],[-3,.04,.77,.69],[0,.04,.94,.89],[3,.04,.87,.61],[5.7,0,.21,.19],[6.2,.05,0,0]],silver)
 hull(0,[[-5.1,.35,.13,.09],[-3.3,.68,.54,.56],[-2.5,.71,.61,.62],[-1.5,.74,.46,.43],[.8,.76,.06,.02]],glass)
 let stripe=lit(0xffffff,{side:T.DoubleSide,map:canvas(512,138,(c,w,h)=>{c.fillStyle='#172534';c.fillRect(0,0,w,h);c.font='italic 900 113px Arial';c.fillStyle='#ffb630';c.fillText('S / 09',84,109)})})
 for(let d of [-1,1]){
  hull(d*.887,[[-3.5,-.11,.04,.04],[-2.45,-.02,.64,.48],[-.76,.01,.75,.656],[2.89,.03,.734,.714],[4.79,0,.559,.557]],iron)
  box(shell,navy,1.04,.52,.77,d*.99,-.19,-2.63,.112)
  function wing(m,...p){quad(shell,m,...p.map(([x,y,z])=>[d*x,y,z]))}
  wing(silver,[.73,.21,-2.77],[5.67,.02,2.08],[5.62,.03,3.11],[.71,.24,2.48])
  wing(navy,[1.32,.27,1.49],[5.6,.067,2.69],[5.62,.053,3.13],[1.32,.27,2.56])
  wing(gold,[1.15,.273,-2.36],[5.72,.06,2.06],[5.66,.06,2.37],[1.15,.274,-1.88])
  wing(stripe,[2.05,.245,1.42],[3.91,.16,1.89],[3.91,.16,1.36],[2.05,.245,.89])
  for(let j=0;j<3;j++)beam(shell,iron,[d*(2.4+j*.85),.18-j*.031,-.53+j*.84],[d*(2.4+j*.85),.186-j*.031,2.7],.021)
  wing(iron,[.94,.07,2.58],[3.46,-.03,4.98],[3.33,-.03,5.84],[.87,.09,5.14])
  wing(gold,[1.23,.102,5.02],[3.38,.012,5.58],[3.33,.014,5.84],[1.23,.11,5.28])
  wing(navy,[.94,.34,.53],[1.89,2.86,3.62],[1.9,2.77,4.64],[.99,.34,4.22])
  wing(gold,[1.76,2.48,3.16],[1.905,2.89,3.62],[1.918,2.8,4.64],[1.76,2.48,4.54])
  beam(shell,silver,[d*.96,.37,.52],[d*1.9,2.86,3.62],.085)
  beam(shell,iron,[d*5.62,.03,1.61],[d*5.62,.03,3.29],.127)
  box(shell,lit(d===1?0x4dffd5:0xff2c15),.148,.148,.214,d*5.62,.03,3.32)
  for(let j=0;j<8;j++)box(shell,navy,.42,.06,.065,d*.91,.677,j*.113-.56)
  for(let [z,r,m] of [[4.71,.595,navy],[4.85,.574,silver],[5,.558,iron],[5.11,.51,navy],[5.17,.46,blue],[5.207,.341,hot]])cyl(shell,m,r,r,.151,d*.887,0,z,40).rotation.x=Math.PI/2
  for(let j=0;j<20;j++){
   let a=j*Math.PI/10
   box(shell,iron,.054,.061,.36,d*.887+.563*Math.sin(a),.563*Math.cos(a),4.922).rotation.z=-a
  }
 }
 batch(shell,2)
 for(let d of [-1,1]){
  let glow=new T.Sprite(new T.SpriteMaterial({map:soft,color:0x3acfff,blending:T.AdditiveBlending,depthWrite:false}))
  glow.position.set(d*.887,0,5.51);glow.scale.set(3,3,1);shell.add(glow)
  let flame=mesh(shell,new T.ConeGeometry(.399,3.34,24),lit(0x60cfff,{transparent:true,opacity:.46,blending:T.AdditiveBlending,depthWrite:false}),d*.887,0,6.86)
  flame.rotation.x=Math.PI/2;flame.name='burner'
 }
 return shell
}
export function aircraft(scene,camera,message,motor,complete,orbitView){
 const root=airframe(),gates=group(scene),rings=[]
 let ghost=null,thrust=0,clock=0
 const plumes=root.children.filter(o=>o.name==='burner')
 let f={root,active:false,s:finish,x:48,h:0,v:0,dx:0,dy:0,score:0}
 for(let [s,x,h] of [[1020,38,0],[711,-26,15],[377,21,-8],[0,0,0]]){
   let o=group(gates,x,base(s)+65+h,-s),r=s?29:34,color=lit(s?0x5eeeff:0xffb21e)
   o.rotation.x=-Math.atan(-grade(s))
   for(let [a,b,m] of [[r+1.6,1.53,0x26344a],[r,.58,color],[r+3,.25,color],[r+.66,.17,lit(0xffffff)]])mesh(o,new T.TorusGeometry(a,b,9,96),m)
   for(let j=0;j<48;j++){
    let p=group(o);p.rotation.z=j*Math.PI/24
    box(p,color,.82,j%6?.98:4.6,1,0,r+1.57,-1.36)
   }
   batch(o,true);rings.push({o,x,h,s,r})
 }
 function reset(retry=false){
  Object.assign(f,{s:retry?340:finish,x:retry?0:48,dx:0,dy:0,h:0,v:retry?53:0,active:true,bounce:0,low:false,boosted:false})
  if(!retry)f.score=0
  gates.visible=root.visible=true;root.scale.setScalar(1);scene.add(root)
  for(let r of rings)r.o.visible=r.s<f.s
 }
 function stop(){f.active=false;gates.visible=false;root.removeFromParent()}
 function follow(p){
  if(!p){if(ghost)ghost.visible=false;return}
  if(!ghost){ghost=root.clone();scene.add(ghost)}
  ghost.visible=true;ghost.scale.setScalar(1)
  ghost.position.set(p.x,p.y,-p.s);ghost.rotation.set(p.pitch,-p.yaw,p.roll,'YXZ')
 }
 function fly(dt,k){
  let turn=(+!!k.left- +!!k.right)||(k.bank||0)
  let lift=(+!!k.up- +!!k.down)||(k.skim?0:k.climb||0)
  if(k.hand&&!f.boosted)motor.fx(170,1490,.59,.64,true)
  f.boosted=!!k.hand;clock+=dt
  thrust=mix(thrust,k.hand?1:k.gas?.34:.04,1-Math.exp(-dt*9))
  for(let o of plumes){
   o.scale.y=.56+thrust*1.65+.09*Math.sin(clock*71)
   o.position.z=5.20+1.67*o.scale.y
   o.material.opacity=.24+.53*thrust
  }
  f.v=mix(f.v,k.hand?166:k.back?40:k.gas?110:f.v>1?72:0,1-Math.exp(-dt*1.87))
  let a=Math.min(1,f.v*.052),prev=f.s
  let skim=k.skim&&!lift,low=clamp((-f.h-29)/31,0,1)
  let strafe=turn*(56-36*low)*a
  if(skim&&!turn)strafe=clamp(-f.x*3,-54,54)*a
  f.dx=mix(f.dx,strafe,1-Math.exp(-dt*(5.4+low*4)));f.x=clamp(f.x+f.dx*dt,-169,169)
  let vertical=skim?clamp((-63.95-f.h)*4.8,-56,30):lift?lift*49:0
  if(!skim&&f.low&&!lift)vertical=clamp(-f.h*3,-44,57)
  if(skim)f.low=true
  if(lift||f.h>-.7&&!skim)f.low=false
  f.dy=mix(f.dy,vertical*a,1-Math.exp(-dt*7.7));f.h=clamp(f.h+f.dy*dt,-64,95)
  if(f.h<=-64||f.h>=95)f.dy=0
  f.s-=f.v*dt
  let ground=base(f.s),under=Math.abs(f.x)<edge&&!gap(f.s)?terrain(f.x,f.s):ground
  f.bounce*=Math.exp(-dt*4.8)
  f.y=Math.max(ground+65+f.h,under+1)+f.bounce
  f.clearance=f.y-under
  f.pitch=Math.atan2(-grade(f.s)*f.v+f.dy,Math.max(30,Math.hypot(f.v,f.dx)));f.yaw=-Math.PI-Math.atan2(f.dx,Math.max(35,f.v));f.roll=f.dx*.014*(1-.55*low)
  root.position.set(f.x,f.y,-f.s);root.rotation.set(f.pitch,-f.yaw,f.roll,'YXZ')
  let ang=Math.atan(-grade(f.s-9)),dy=Math.sin(ang),dz=Math.cos(ang)
  let trail=18-2.45*clamp(f.v/110,0,1)+thrust*1.4
  let up=6+low*1.35+thrust*.45
  const lookYaw=Math.atan2(f.dx,Math.max(54,f.v))*.77
  const lookPitch=ang+(f.pitch-ang)*.69
  const forwardX=Math.sin(lookYaw),forwardZ=Math.cos(lookYaw)
  const ahead=Math.cos(lookPitch),rise=Math.sin(lookPitch)
  const reach=trail*ahead+up*rise
  camera.position.set(f.x-forwardX*reach,f.y+up*ahead-trail*rise,-f.s-forwardZ*reach)
  const backS=-camera.position.z
  if(Math.abs(camera.position.x)<edge&&!gap(backS))camera.position.y=Math.max(camera.position.y,terrain(camera.position.x,backS)+1.6)
  camera.position.y+=Math.sin(clock*49)*thrust*.041
  camera.lookAt(f.x+forwardX*15*ahead,f.y+15*rise+2.7,-f.s+forwardZ*15*ahead)
  orbitView(f,true);camera.rotateZ(-f.roll*.19);camera.fov=58+Math.min(19,f.v*.152)+7.2*thrust;camera.updateProjectionMatrix()
  for(let r of rings)if(prev>r.s&&f.s<=r.s){
    let ok=Math.hypot(f.x-r.x,f.h-r.h)<r.r
    r.o.visible=false
    if(r.s===0){
      if(ok){complete();return}
      message('МИМО КОЛЬЦА  ·  ЕЩЁ ПОПЫТКА',1.5);reset(true);return
    }
    if(ok){f.score++;motor.fx(450,1210,.21,.36);message('КОЛЬЦО  '+f.score+' / 3',.7)}
  }
  let target=rings.find(r=>r.s<f.s)||rings.at(-1),diff=f.x-target.x
  document.getElementById('bearing').textContent='↕ '+Math.round(f.clearance)+' м   ·   '+(Math.abs(diff)<10?'◆':diff>0?'▶ '+Math.round(diff)+' м':'◀ '+Math.round(-diff)+' м')+'   ·   '+(target.s?'КОЛЬЦО':f.h< -28?'СТАРТ  ↑ ВЫШЕ':f.h>28?'СТАРТ  ↓ НИЖЕ':'СТАРТ')+'   '+Math.ceil(f.s-target.s)+' м'
 }
 stop()
 return Object.assign(f,{reset,stop,fly,follow})
}
