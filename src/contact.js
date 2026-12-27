import {cars,grade,clamp} from './physics.js'
const pairs=new WeakMap()
export function contact(a,b){
 let group=pairs.get(a)
 if(!group)pairs.set(a,group=new WeakMap())
 let old=group.get(b)
 if(a.wait||b.wait||a.done||b.done||Math.abs(a.x-b.x)>15||Math.abs(a.s-b.s)>17){group.delete(b);return null}
 const m=a.model||cars[a.level],n=b.model||cars[b.level]
 const slope=grade((a.s+b.s)*.5),stretch=Math.hypot(1,slope)
 const ds=b.s-a.s,dy=b.y-a.y
 const height=(dy-slope*ds)/stretch
 const ax=Math.sin(a.yaw),az=Math.cos(a.yaw),bx=Math.sin(b.yaw),bz=Math.cos(b.yaw)
 const da=(m[6]-m[7])*.5,db=(n[6]-n[7])*.5
 const x=b.x-a.x+bx*db-ax*da,z=(ds+slope*dy)/stretch+bz*db-az*da
 const point={x,z,height}
 group.set(b,point)
 if(!old||Math.abs(old.z-z)>14||Math.abs(old.x-x)>8||Math.abs(old.height-height)>5)old=point
 let enter=0,exit=1,X=0,Z=0,depth=Infinity,hitX=0,hitZ=0,push=0
 for(const [u,v] of [[ax,az],[az,-ax],[bx,bz],[bz,-bx]]){
  const ra=(m[6]+m[7]+.16)*.5*Math.abs(u*ax+v*az)+(m[5]+.09)*.5*Math.abs(u*az-v*ax)
  const rb=(n[6]+n[7]+.16)*.5*Math.abs(u*bx+v*bz)+(n[5]+.09)*.5*Math.abs(u*bz-v*bx)
  const q=u*x+v*z,start=old.x*u+old.z*v,d=q-start,r=ra+rb
  if(Math.abs(d)<1e-7){if(Math.abs(q)>=r)return null}
  else{
   const from=(-r-start)/d,to=(r-start)/d,first=Math.min(from,to)
   exit=Math.min(exit,Math.max(from,to))
   if(first>enter){enter=first;const sign=d>0?-1:1;hitX=u*sign;hitZ=v*sign;push=r-q*sign}
   if(exit<enter)return null
  }
  const pen=r-Math.abs(q)
  if(pen<depth){depth=pen;X=q<0?-u:u;Z=q<0?-v:v}
 }
 if(enter>0){X=hitX;Z=hitZ;depth=push}
 if(depth<=0)return null
 const h=old.height+(height-old.height)*(enter>0?enter:1)
 if(h>m[8]+.09||h< -n[8]-.09)return null
 const closing=(a.vx-b.vx)*X+(a.v-b.v)*stretch*Z
 const force=Math.min(96,Math.max(0,closing)*1.39)
 const kick=clamp((z*X-x*Z)*force*.009,-.2,.2)
 const mass=g=>g.level===4?2.45:1+.054*(g.level||0)
 const wa=mass(b)/(mass(a)+mass(b))
 function move(g,part){
  const ds=(depth+.025)*part*Z/stretch,dv=force*part*Z/stretch
  g.x+=part*(depth+.025)*X;g.s+=ds;g.y+=ds*slope
  g.vx+=part*force*X;g.v+=dv;g.vy+=dv*slope
  g.yaw=clamp(g.yaw+kick*part,-1,1)
  g.rr=(g.rr||0)+clamp(part*X*force*.055,-.74,.74)
 }
 move(a,-wa);move(b,1-wa)
 point.x+=X*(depth+.025);point.z+=Z*(depth+.025)
 return {speed:Math.max(closing,0),side:Math.abs(X)>.35?Math.sign(X):Math.sign(x),depth}
}
