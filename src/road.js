import {T,canvas,rand,group,box,batch,lit} from './lib.js'
import {cars,road,grade,terrain,wall,clamp,finish} from './physics.js'
import {pavementCache,horizonCache} from './cache.js'
import {skyUniforms,skyGL,grit,normal} from './light.js'
let reflectMap=new T.WebGLRenderTarget(640,360,{depthBuffer:true,generateMipmaps:false})
let frame={value:new T.Vector4()},az={value:new T.Vector2()}
let plane=new T.Vector3(),matrix=new T.Matrix4()
const mirrorScene=new T.Scene(),mirrors=group(mirrorScene),cache=new Map()
mirrors.matrixAutoUpdate=false
function silhouette(i,slot){
 let code=slot*10+i
 if(cache.has(code))return cache.get(code)
 let [name,c,v,t,wb,w,f,b,H]=cars[i],body=group(mirrors)
 let paint=new T.MeshStandardMaterial({color:new T.Color(c).multiplyScalar(.19)}),coal=new T.MeshStandardMaterial({color:0x060810})
 let h=H*.6
 box(body,paint,w,h-.17,b+f,0,h*.5-.44,(b-f)*.5,.115)
 box(body,coal,w*.86,H-h,f*.95,0,(h+H)*.5-.54,.057,.106)
 box(body,coal,w-.12,.26,b+f-.09,0,-.29,(b-f)*.5)
 let tail=new T.MeshStandardMaterial({color:0xff2b12})
 for(let d of [-1,1]){
  box(body,tail,.486,.15,.14,d*(w*.5-.32),h-.62,b+.045)
  for(let e of [-1,1])box(body,coal,.26,.4,.52,d*(w*.5-.12),-.345,e*wb*.5)
 }
 batch(body,true);body.children[0].material=lit(0xffffff,{vertexColors:true})
 cache.set(code,body);return body
}
export function mirror(renderer,camera,g,hero,rivals){
 let s=g.s,dy=grade(s),dx=(wall(g.x+.06,s)-wall(g.x-.06,s))/.12
 plane.set(-dx,1,dy).normalize()
 let {x,y,z}=plane,d=-(x*g.x+y*terrain(g.x,s)-z*s)
 matrix.set(1-2*x*x,-2*x*y,-2*x*z,-2*x*d,-2*y*x,1-2*y*y,-2*y*z,-2*y*d,-2*z*x,-2*z*y,1-2*z*z,-2*z*d,0,0,0,1)
 mirrors.matrix.copy(matrix);mirrors.matrixWorldNeedsUpdate=true
 for(let c of cache.values())c.visible=false
 function update(i,slot,real){
  let body=silhouette(i,slot)
  body.visible=true;body.position.copy(real.position);body.quaternion.copy(real.quaternion)
 }
 update(g.level,0,hero.root)
 for(let r of rivals)if(r.car.root.visible&&Math.abs(r.g.s-s)<68)update(r.n,1+r.n,r.car.root)
 frame.value.set(g.x,s,g.brake?1:.32,g.boost>0?1:0)
 az.value.set(Math.sin(g.yaw),Math.cos(g.yaw))
 renderer.setRenderTarget(reflectMap)
 renderer.setClearColor(0x000000,0);renderer.render(mirrorScene,camera)
 renderer.setRenderTarget(null)
}
function markings(){
 return canvas(2048,2048,(c,w,h)=>{
  c.fillStyle='#828282';c.fillRect(0,0,w,h)
  for(let k=0;k<30;k++){
    let x=526+rand()*975,dx=(rand()-.5)*424,y=rand()*2430
    for(let d of [-57,57]){
      c.lineWidth=14;c.strokeStyle='rgba(9,12,17,'+(.04+rand()*.16)+')'
      c.beginPath();c.moveTo(x+d,y);c.bezierCurveTo(x+d,y-272,x+d+dx,y-359,x+d+dx,y-924);c.stroke()
    }
  }
  for(let flip of [false,true]){
   c.save();if(flip){c.translate(w,0);c.scale(-1,1)}
   c.fillStyle='#363b47';c.fillRect(0,0,171,h)
   c.fillStyle='#e26931';c.fillRect(139,0,88,h)
   c.fillStyle='#fff3db';c.fillRect(232,0,7,h)
   c.fillRect(625,0,10,h);c.fillStyle='#cda561';c.fillRect(609,0,6,h)
   for(let j=0;j<32;j++){
    c.fillStyle='#282a33'
    c.beginPath();c.moveTo(139,j*64);c.lineTo(226,j*64-23);c.lineTo(226,j*64+6);c.lineTo(139,j*64+29);c.fill()
    c.fillStyle='#6a6d76';c.fillRect(249,j*64,340,2)
    c.fillStyle='#eeeadd';c.fillRect(603,64*j,6,14)
    if(j%4===0){c.fillStyle='#d0c8b9';c.fillRect(892,64*j,6,72)}
   }
   for(let j=0;j<8;j++){
    c.fillStyle='#efe9cf';c.fillRect(650,j*256,38,6);c.fillRect(650,j*256,6,76)
   }
   c.restore()
  }
 },true)
}
export function pavement(){
 let m=new T.MeshLambertMaterial({map:markings(),vertexColors:true,side:T.FrontSide})
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,skyUniforms(),{rock:{value:pavementCache},bumpRoad:{value:horizonCache},refCars:{value:reflectMap.texture},frameData:frame,az})
  s.vertexShader='varying vec3 posR,normR;varying vec4 clipR;\n'+s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
    posR=position;normR=normal;clipR=gl_Position;`)
  s.fragmentShader=skyGL+`
   varying vec3 posR,normR;varying vec4 clipR;
   uniform sampler2D rock,bumpRoad,refCars;
   uniform vec4 frameData;uniform vec2 az;
   `+s.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 eye=posR-cameraPosition;
    float dist=length(eye);
    vec3 ray=eye/dist;
    vec2 tile=vMapUv*vec2(2.85,5.7);
    vec3 grain=texture2D(rock,tile).brg;
    vec2 relief=grain.gb*2.-1.;
    float p=texture2D(rock,tile*.136+relief*.016).b;
    float wet=1.-smoothstep(.28,.53,p);
    vec3 n=normalize(normR+vec3(relief.x,0.,-relief.y)*mix(.29,.048,wet));
    vec3 reflected=reflect(ray,n);
    float edge=abs(vMapUv.x-.5);
    float fres=pow(clamp(1.-abs(dot(n,ray)),0.,1.),3.);
    float h=clamp(reflected.y,-.16,1.);
    float q=2./(sqrt(4.-3.*h*h)+h);
    vec4 lut=texture2D(bumpRoad,.5+reflected.xz*(q/2.96));
    vec3 env=mix(vec3(.048,.064,.11),lut.rgb*lut.rgb*9.52381,smoothstep(-.16,-.075,reflected.y));
    float mirrorAmt=(.034+.335*fres)*(.69+wet*.66);
    vec3 base=outgoingLight*pow(grain.r*2.45,2.)*.51*vec3(.71,.84,1.11);
    vec3 spec=env*mirrorAmt+vec3(1.,.44,.13)*(lut.a*2.51)*wet;
    float off=abs(abs(posR.x)-2.86);
    float strip=exp(-off*1.7)*(.74+.26*sin(posR.z*.89));
    spec+=vec3(.29,.08,.012)*strip*(.83+relief.x+wet);
    vec2 uv=clipR.xy/clipR.w*.5+.5;
    vec4 carRef=texture2D(refCars,uv+relief*vec2(.026,.093)*(1.19-.49*wet));
    vec2 dp=vec2(posR.x-frameData.x,posR.z+frameData.y);
    vec2 local=vec2(dot(dp,vec2(az.y,az.x)),dot(dp,vec2(-az.x,az.y)));
    float mask=(1.-smoothstep(23.,55.,dist))*(1.-smoothstep(.235,.38,edge));
    spec=mix(spec,carRef.rgb*.27,carRef.a*mask*(.48+wet*.39));
    float streak=abs(abs(local.x+relief.x*.13)-.63);
    float lamp=exp(-5.6*streak-abs(local.y-2.62)*1.29)*smoothstep(1.68,2.04,local.y);
    spec+=vec3(1.,.016,.005)*lamp*frameData.z*(.58+wet+.38*relief.y);
    spec+=vec3(.012,.32,1.)*frameData.w*lamp;
    float portal=exp(-abs(1330.+posR.z)*.041);
    float ring=exp(-.27*abs(abs(posR.x+relief.x*1.54)-6.32));
    spec+=vec3(.002,.43,.76)*portal*(.29+ring)*(.92+wet+relief.y);
    float under=clamp(min((1.25-abs(local.x))*2.25,(2.45-abs(local.y))*2.4),0.,1.);
    outgoingLight=film((base+spec)*(1.-.78*under));
    #include <opaque_fragment>`)
 }
 return m
}
