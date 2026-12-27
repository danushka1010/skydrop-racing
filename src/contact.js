import {cars,grade,clamp} from './physics.js'
// Separating axes in the local tangent plane. Positive s faces down the course.
export function contact(a,b){
 if(a.wait||b.wait||a.done||b.done||Math.abs(a.x-b.x)>5.7||Math.abs(a.s-b.s)>5.7)return null
 const m=a.model||cars[a.level],n=b.model||cars[b.level],slope=grade((a.s+b.s)*.5)
 const stretch=Math.hypot(1,slope)
 const height=(b.y-a.y-slope*(b.s-a.s))/stretch
 if(height>m[8]-.14||height<.14-n[8])return null
 let ax=Math.sin(a.yaw),az=Math.cos(a.yaw),bx=Math.sin(b.yaw),bz=Math.cos(b.yaw)
 let da=(m[6]-m[7])*.5,db=(n[6]-n[7])*.5
 const x=b.x-a.x+bx*db-ax*da,z=(b.s-a.s)*stretch+bz*db-az*da
 let depth=Infinity,X=0,Z=0
 for(let [u,v] of [[ax,az],[az,-ax],[bx,bz],[bz,-bx]]){
   let ra=(m[6]+m[7]+.11)*.5*Math.abs(u*ax+v*az)+(m[5]+.025)*.5*Math.abs(u*az-v*ax)
   let rb=(n[6]+n[7]+.11)*.5*Math.abs(u*bx+v*bz)+(n[5]+.025)*.5*Math.abs(u*bz-v*bx)
   let q=u*x+v*z,pen=ra+rb-Math.abs(q)
   if(pen<=0)return null
   if(pen<depth){depth=pen;X=u*(q<0?-1:1);Z=v*(q<0?-1:1)}
 }
 const closing=(a.vx-b.vx)*X+(a.v-b.v)*stretch*Z
 const force=Math.max(0,closing)*1.21
 const kick=clamp((z*X-x*Z)*force*.007,-.17,.17)
 const mass=g=>g.level===4?2.45:1+.054*(g.level||0)
 const wa=mass(b)/(mass(a)+mass(b))
 function move(g,part){
  const ds=(depth+.006)*part*Z/stretch,dv=force*part*Z/stretch
  g.x+=part*(depth+.006)*X;g.s+=ds;g.y+=ds*slope
  g.vx+=part*force*X;g.v+=dv;g.vy+=dv*slope
  g.yaw=clamp(g.yaw+kick*part,-1,1)
  g.rr=(g.rr||0)+clamp(part*X*force*.055,-.74,.74)
 }
 move(a,-wa);move(b,1-wa)
 return {speed:Math.max(closing,0),side:Math.abs(X)>.35?Math.sign(X):Math.sign(x),depth}
}
