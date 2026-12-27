import {hardware,plants,portalTrim} from './detail.js'
import {T,rand,canvas,group,mesh,geo,box,cyl,beam,lit,mat,batch,quad,softTex} from './lib.js'
import {road,base,terrain,wall,grade,edge,flat,R,factor,first,len,last,sections,gapSize,finish,pads,clamp,checkpoints} from './physics.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {pavement} from './road.js'
let logo=canvas(1024,256,(c,w,h)=>{
 c.fillStyle='#0b0e16';c.fillRect(0,0,w,h);c.fillStyle='#fff';c.font='italic 1000 166px Arial';c.fillText('SKY',120,187);c.fillStyle='#ff9d37';c.fillText('DROP',460,187)
})
let brand=lit(0xffffff,{map:logo,side:T.DoubleSide})
let lime=lit(0xffad4b),white=lit(0xffedd4),orange=lit(0xfc631b),cyan=lit(0x99f5ff),black=0x1a2230,dash=lit(0x232839)
function patch(p,m,x,s,w,l,y=.036){
 let a=x-w/2,b=x+w/2,t=s+l
 return quad(p,m,[a,terrain(a,s)+y,-s],[b,terrain(b,s)+y,-s],[b,terrain(b,t)+y,-t],[a,terrain(a,t)+y,-t])
}
export function circuit(scene){
 const metal=hardware();let deck=pavement(),rail=group(scene),surface=[],facades=group(scene)
 let ss=[[-18,first],...Array.from({length:sections},(_,j)=>[first+j*len,first+(j+1)*len-gapSize]),[last,1130],[1130,finish+34]]
 let cols=[]
 for(let d of [-1,1])for(let j=1;j<=18;j++){
  let theta=Math.acos(1-(R-Math.sqrt(R*R-(edge-flat)**2))/R)*j/18
  cols.push([d*(flat+R*Math.sin(theta)),d*(flat+R*theta)])
 }
 for(let j of [-flat,-2,0,2,flat])cols.push([j,j])
 cols.sort((a,b)=>a[0]-b[0])
 for(let [a,b] of ss){
   let pos=[],uv=[],idx=[],clr=[],N=cols.length
   let stations=[a]
   for(let s=a;s<b;){
    let step=a<0?(s<-1?Math.min(-s,8):1.33):a===last?2.08:a>1100?5:(s-a<20||s-a>len-gapSize-13?1.3:Math.min(len-gapSize-12-(s-a),7.3))
    s=Math.min(b,s+step);stations.push(s)
   }
   let L=stations.length-1
   for(let j=0;j<=L;j++){
     let s=stations[j]
     for(let k=0;k<N;k++){
      let [x,u]=cols[k],h=terrain(x,s)
      pos.push(x,h,-s);uv.push(.5+u/(cols.at(-1)[1]*2),s/29.2)
      let y=1-.17*Math.exp(-Math.pow((Math.abs(x)-3.15)/1.35,2))-.24*Math.pow(Math.abs(x)/edge,10)
      clr.push(y,y,y)
      if(j&&k){let n=j*N+k;idx.push(n-N-1,n-N,n,n-N-1,n,n-1)}
     }
   }
   let g=geo(pos,idx,uv);g.setAttribute('color',new T.Float32BufferAttribute(clr,3))
   surface.push(g)
   let face=[],ix=[]
   for(let [x] of cols){
    let n=face.length/3
    face.push(x,terrain(x,a),-a,x,road(a)-.5,-a)
    if(n)ix.push(n-2,n-1,n,n,n-1,n+1)
   }
   mesh(facades,geo(face,ix),black)
   for(let d of [-1,1]){
     let x=d*edge,lastPt
     for(let s=Math.max(a+1,28);s<b-1.6;s+=6.4){
       patch(rail,white,2.67*d,s,.09,1.24,.04)
       patch(rail,lime,2.81*d,s,.11,.56,.044)
     }
     for(let j=0;j<=Math.ceil((b-a)/3.5);j++){
       let s=a+j*(b-a)/Math.ceil((b-a)/3.5),h=terrain(x,s)
       box(rail,metal.steel,.124,1.23,.144,x,h+.535,-s)
       if(lastPt)for(let h1 of [.12,.56,1.12])beam(rail,h1>1?0x242838:h1<.2?lime:metal.steel,[x,h+h1,-s],[x,lastPt[1]+h1,lastPt[2]],.143,.112)
       if(j%4==0)box(rail,white,.162,.22,.17,x,h+.9,-s)
       lastPt=[x,h,-s]
     }
     if(a>=first&&a<last+1){
       let x1=d*4.66
       box(rail,lime,1.55,.105,.08,x1,road(a)+.37,-a+.055)
       box(rail,orange,.275,1.49,.15,d*(edge-.09),terrain(d*edge,a)-.64,-a+.08)
     }
   }
   if(a>=first&&a<last){
     for(let j=-5;j<5;j++)patch(rail,(j%2)?white:orange,(j+.5)*.5,b-.68,.5,.66,.023)
   }
 }
 for(let d of [-1,1]){
   for(let j=0;j<3;j++){
    let s=9+j*16,x=d*5.39,y=terrain(x,s)
    box(rail,metal.steel,.21,4.85,.24,x,y+2.42,-s)
    for(let k=0;k<4;k++)box(rail,0x3d4451,.31,.08,.31,x,y+.22+1.29*k,-s)
    box(rail,metal.rail,.47,.92,.47,x,y+.48,-s)
    beam(rail,black,[x,y+3.95,-s],[x-d*.8,y+4.72,-s],.082)
    box(rail,white,.085,4.2,.26,x-d*.046,y+2.55,-s)
    beam(rail,black,[x,y+4.62,-s],[x-d*1.75,y+4.95,-s],.23,.2)
    beam(rail,lime,[x,y+4.56,-s+.09],[x-d*1.75,y+4.89,-s+.09],.1,.085)
   }
   for(let j=0;j<18;j++){
    let s=-12+j*2.52,x=d*4.88
    for(let m of [0,1,2]){
      let h=[.38,.64,.14][m]
      beam(rail,[metal.rail,j%5?lime:white,0x485165][m],[x,terrain(x,s)+h,-s],[x,terrain(x,s+2.52)+h,-s-2.52],m?.55:.52,m?.073:.71)
    }
    if(j%4===0){
      let board=box(rail,brand,.045,.45,1.83,x-d*.29,terrain(x,s)+.395,-s)
      board.rotation.x=Math.atan(grade(s))
    }
   }
   for(let s=1128;s<finish;s+=12){
    let x=d*5.43
    box(rail,metal.steel,.37,5,.41,x,base(s)+2.5,-s)
    box(rail,cyan,.13,3.92,.431,x,base(s)+2.86,-s);box(rail,metal.rail,.54,.95,.52,x,base(s)+.49,-s)
   }
 }
 for(let j=-11;j<11;j++)for(let k=0;k<2;k++)patch(rail,(j+k)%2?white:dash,j*.235+.1175,5+k*.45,.235,.45)
 let padMaps=[0,1,2].map((n)=>lit(0xffffff,{map:canvas(512,1024,(c,w,h)=>{
   c.fillStyle=['#108da2','#b92052','#e56611'][n];c.fillRect(0,0,w,h)
   for(let j=0;j<1024;j+=13)for(let k=0;k<512;k+=13){c.fillStyle='#1717334f';c.fillRect(k,j,9,9)}
   for(let d of [0,472]){
    c.fillStyle='#27303c';c.fillRect(d,0,40,h)
    for(let j=0;j<32;j++){
      c.fillStyle='#606872';c.fillRect(d+4,32*j+1,32,30)
      c.fillStyle='#171b24';c.fillRect(d+6,32*j+4,28,24)
      c.fillStyle='#ffa537';c.fillRect(d+10,32*j+7,20,7)
      c.fillStyle='#dddfe0';c.fillRect(d+10,32*j+18,20,5)
    }
   }
   c.fillStyle='#fff';c.fillRect(7,0,8,h);c.fillRect(497,0,8,h)
   for(let j=0;j<4;j++){
    c.beginPath();c.moveTo(37,j*256+171);c.lineTo(256,j*256+32);c.lineTo(475,j*256+171);c.lineTo(475,j*256+234);c.lineTo(256,j*256+95);c.lineTo(37,j*256+234);c.fill()
   }
 }),side:T.DoubleSide}))
 pads.forEach(([x,s],i)=>{for(let j=0;j<5;j++){
   let a=s+j*2,b=a+2
   let m=patch(rail,padMaps[i%3],x,a,2.15,2,.067)
   m.geometry.setAttribute('uv',new T.Float32BufferAttribute([0,j/5,1,j/5,1,(j+1)/5,0,(j+1)/5],2))
 }})
 for(let s of checkpoints.slice(1)){
   for(let d of [-1,1]){
     let x=d*5.11,h=terrain(x,s)
     box(rail,black,.59,5.9,.6,x,h+2.9,-s)
     box(rail,lime,.33,5.64,.63,x,h+2.9,-s)
     box(rail,white,1.21,.14,.6,x,h+5.88,-s)
   }
 }
 plants(rail)
 for(let n=0;n<surface.length;n+=3){
  let o=mesh(scene,mergeGeometries(surface.slice(n,n+3)),deck)
  o.receiveShadow=true;o.renderOrder=1
 }
 batch(facades)
 // Keep the long safety rail in sections, so only nearby spans enter the shadow map.
 let zones=[]
 for(let o of [...rail.children]){
    let z=o.position.z
    if(o.geometry?.attributes?.position&&z===0)z=o.geometry.attributes.position.getZ(0)
    let i=Math.max(0,Math.floor(-z/375))
    if(!zones[i])zones[i]=group(scene)
    zones[i].add(o)
 }
 for(let zone of zones){
   if(!zone)continue
   batch(zone,true)
   zone.traverse(o=>{if(o.isMesh)o.castShadow=true})
 }
 let portal=group(scene,0,base(finish)+5.3,-finish)
 for(let [r,t,m] of [[12,1.29,metal.gate],[10.8,.17,cyan],[13.2,.12,lime],[11.12,.16,white]]){
   mesh(portal,new T.TorusGeometry(r,t,12,128),m)
 }
 portalTrim(portal,metal,cyan,white);let spin=group(portal)
 for(let j=0;j<48;j++){
   let o=group(spin);o.rotation.z=j*Math.PI/24
   box(o,j%4===0?lime:cyan,.34,j%4?.66:1.67,.14,0,12,1.55)
 }
 batch(spin)
 let swirl=mesh(portal,new T.CircleGeometry(10.83,100),new T.ShaderMaterial({
 uniforms:{t:{value:0}},vertexShader:`varying vec2 v;void main(){v=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec2 v;uniform float t;void main(){float r=length(v)*2.;float a=atan(v.y,v.x);
 float f=.45+.55*sin(55.*r+t*5.+sin(a*5.+r*9.+t)*1.42);
 vec3 col=mix(vec3(.155,.13,.33),vec3(.02,.81,1.),r)+f*.15+.92*pow(r,10.)+.68*exp(-r*5.);
 gl_FragColor=vec4(col,1.);}`}))
 for(let j=0;j<3;j++){
  let m=mesh(portal,new T.TorusGeometry(3.6+j*2.55,.083,6,80),white,0,0,.18)
 }
 return t=>{spin.rotation.z=t*.61;swirl.material.uniforms.t.value=t}
}
