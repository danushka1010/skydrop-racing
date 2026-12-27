export const clamp=(x,a,b)=>Math.max(a,Math.min(x,b)),mix=(a,b,t)=>a+(b-a)*t,smooth=x=>(x=clamp(x,0,1),x*x*(3-2*x))
export const cars=[
// name, colour, terminal speed, thrust, wheelbase, width, front, rear, roof, grip, length of rear glass
 ['Riva 82',0xff5a0c,32,4.3,2.43,1.79,1.93,1.9,1.46,1,.34],
 ['Dune XR',0xffb30c,36,5,2.6,2.13,1.83,1.81,1.58,1.13,.32],
 ['Vega RS',0x27a8ff,40,5.8,2.63,1.89,2.2,2.18,1.36,1.08,.64],
 ['Raid 4X',0x02baa7,45,6.95,3,2.23,2.5,2.43,1.83,1.18,.41],
 ['КАМАЗ 07',0x7635ec,47,7.4,3.07,2.47,2.792,2.768,2.653,1.09,.5],
 ['Bison V8',0xffbe05,49,7.8,2.78,1.99,2.45,2.25,1.31,1.05,.74],
 ['Kairo GT',0x9b52ff,59,9.4,2.69,1.97,2.31,2.22,1.29,1.19,.81],
 ['Sierra S',0xff1734,70,11.8,2.63,2.02,2.33,2.18,1.16,1.29,.92],
 ['Apex X',0xbdff14,83,14.9,2.79,2.1,2.45,2.31,1.09,1.4,1.08]
]
export const finish=1330, endSlope=1140, len=59,gapSize=10,sections=15,first=55,last=first+len*sections, R=3.275,flat=2.5,edge=5.71
export function base(s){
 let a=clamp(s,0,42), b=clamp(s-960,0,180)
 return 635-.25*Math.min(s,0)-.25*a-.33*a*a/84-.58*clamp(s-42,0,918)-.58*(b-b*b/360)
}
export function section(s){
 return s<first?-1:s>=last?sections:Math.floor((s-first)/len)
}
export function gap(s){
 return s>=first&&s<last&&(s-first)%len>=len-gapSize
}
export function road(s){
 let j=section(s)
 if(j<0||j>=sections)return base(s)
 let u=(s-first)%len
 return base(s)+(j?-.92*(1-smooth(u/20)):0)+(j%3==2?.59:.41)*Math.pow(clamp((u-(len-gapSize-12))/12,0,1),2)
}
export function grade(s){
 return (base(s+.2)-base(s-.2))*2.5
}
export function factor(s){return smooth((s-14)/28)*(1-smooth((s-1000)/110))}
export function wall(x,s){
 let dx=clamp(Math.abs(x)-flat,0,edge-flat)
 return (R-Math.sqrt(R*R-dx*dx))*factor(s)
}
export const terrain=(x,s)=>road(s)+wall(x,s)
export const pads=[[0,28],[3.35,124],[-3.25,301],[2.95,478],[-3.2,655],[3.3,832],[0,1050],[0,1160],[0,1242]].map(([x,s])=>[x*.5,s])
export const checkpoints=[0,first+len*5+8,first+len*10+8,1022,1155]
export const DT=1/120
export class Run{
 constructor(level,callback){
  this.level=level;this.model=cars[level];this.emit=callback;this.time=0;this.best=0;this.airTime=0;this.jumps=0;this.hits=0;this.pads=0;this.cp=0;this.retries=0;this.damage=0
  this.props=[]
  for(let i=0;i<sections;i++){
    let s=first+i*len+30,x=[-4.2, -1.4, 3.25, .25, -3.6, 1.3, 4, -.5,-4.4,1.15,-2.25,3.7,-4.4,1.65,3.6][i]
    x*=level%2?-.5:.5
    let type=i%3==0?'barrel':'crate'
    for(let j=0;j<(i%3==0?2:3);j++){
      this.props.push({x:x+(j-(type==='barrel'?.5:1))*1.14,s:s+j*.26,type})
    }
    if(i%3==1&&i!==13)this.props.push({x,s:s+.26,type,h:1.02})
    for(let j=0;j<3;j++)this.props.push({x:x+Math.sign(x)*.45*j,s:s-5-j*2.8,type:'cone'})
  }
  for(let s=1130;s<finish;s+=20)for(let d of [-1,1])this.props.push({x:3.42*d,s,type:'cone'})
  this.reset(true)
 }
 reset(start=false){
  let s=checkpoints[this.cp], slope=grade(s)
  Object.assign(this,{x:0,y:road(s)+.54*Math.hypot(1,slope),s,vx:0,vy:0,v:0,yaw:0,steer:0,pitch:Math.atan(slope),roll:0,pr:0,rr:0,air:0,ground:true,boost:0,crash:0,wait:0,done:false,rumble:0,brake:false,spin:0,dist:[0,0,0,0],drift:0})
  if(!start){this.time+=2;this.retries++;this.damage*=.48;this.flat=0;this.flatTime=0;this.emit('return')}
  for(let a of this.props)if(a.s>s)a.broken=false
 }
 railHit(){
  const side=Math.sign(this.x),out=Math.abs(this.vx)
  if(out>1.7)this.impact(Math.min(.39,.027*out),side)
  const risk=(out-2.65)*.145+Math.max(0,this.speed-32)*.009+(this.ground?0:.21)
  if(out>2.65&&(risk>=1||Math.random()<risk)){
   this.vx=side*Math.max(6.7,out*.96)
   this.vy=Math.max(this.vy,this.v*grade(this.s)+7.8)+1.6
   this.ground=false;this.fall()
  }else{
   this.vx*=-.39;this.yaw*=-.32
  }
 }
 get speed(){return Math.hypot(this.v,this.vx,this.vy)}
 impact(force,side=0){
  this.damage=Math.min(1,this.damage+force);this.rumble=Math.min(.32,this.rumble+force*.95);this.emit('hit',force,side)
  
 }
 fall(){
  if(!this.wait){this.wait=1.35;this.emit('fall')}
 }
 step(dt,k){
  if(this.done)return
  this.time+=dt
  if(this.wait>0){this.wait-=dt;this.y+=this.vy*dt;this.vy-=9.81*dt;this.s+=this.v*dt;this.x+=this.vx*dt;this.roll+=dt*2.3;this.pitch-=dt*.9;if(this.wait<=0)this.reset();return}
  const m=this.model,sp=this.speed, s=this.s, x=this.x
  this.best=Math.max(this.best,sp);this.rumble*=Math.exp(-7*dt)
  if(this.flat&&((this.flatTime-=dt)<=0)){this.flat=0;this.emit('repair')}
  let turn=(k.right?1:0)-(k.left?1:0),hand=k.hand, brake=k.back
  this.steer=mix(this.steer,turn+(this.flat||0)*.26,1-Math.exp(-dt*8))
  this.brake=brake||hand
  let normal=0,fx=0,fs=0,fy=0,torqueP=0,torqueR=0,count=0
  const cy=Math.cos(this.yaw),sy=Math.sin(this.yaw),cp=Math.cos(this.pitch),sr=Math.sin(this.roll)
  for(let i=0;i<4;i++){
   let a=(i<2?1:-1)*m[4]*.5,b=(i%2?1:-1)*(m[5]*.5-.14)
   let wx=x+a*cp*sy+b*cy*Math.cos(this.roll),ws=s+a*cp*cy-b*sy
   this.dist[i]=.1
   if(Math.abs(wx)>edge||gap(ws)||ws< -16) continue
   let wy=this.y+a*Math.sin(this.pitch)+b*sr, h=terrain(wx,ws)
   let gx=(wall(wx+.04,ws)-wall(wx-.04,ws))/.08
   let gs=gap(ws-.12)||gap(ws+.12)?grade(ws):(terrain(wx,ws+.12)-terrain(wx,ws-.12))/.24
   let inv=1/Math.hypot(gx,gs,1), travel=.54-(wy-h)*inv
   this.dist[i]=clamp(-travel,this.level===1?-.19:-.135,this.level===1?.15:.108)
   if(travel<-.105)continue
   let vel=inv*(this.vy+a*this.pr+b*this.rr-this.v*gs-this.vx*gx)
   let force=clamp(9.2+(this.level===1?158:this.level===4?163:this.level===3?182:210)*travel-(this.level===1?15:this.level===4?18:19)*vel+Math.max(0,travel-.11)*530,0,260)/4
   if(force>.08)count++
   normal+=force;fy+=force*inv;fx-=gx*force*inv;fs-=gs*force*inv
   torqueP+=a*force;torqueR+=b*force
  }
  let slope=grade(s),on=count>0,grip=on?clamp(normal/8,.2,1.35):0
  let pitchBase=Math.atan(slope), bank=Math.atan((wall(x+.12,s)-wall(x-.12,s))/.24)
  if(on){
    if(this.air>.115){
      let force=Math.max(0,(slope*this.v+Math.tan(bank)*this.vx-this.vy)*Math.cos(pitchBase))
      this.rumble=clamp(force*.013,.02,.28)
      if(this.air>.24){this.jumps++;this.airTime+=this.air}
      if(this.air>.19){
        const angle=Math.abs(this.pitch-pitchBase)+Math.abs(this.roll-bank)*.68
        const loss=Math.min(.19,Math.max(0,angle-.23)*.21)
        this.v*=1-loss;this.vx*=1-loss;this.pr*=.58;this.rr*=.58
      }
      this.emit('land',force,this.air)
      if(force>13)this.impact((force-13)*.026)
    }
    this.air=0
  }else this.air+=dt
  this.ground=on
  let throttle=k.gas?1:0,acc=throttle*m[3]
  // The suspension already supplies gravity. Ease off engine braking and
  // drag downhill, and retain momentum across gaps.
  const hill=on&&!brake&&!hand&&this.v>=0?clamp(-slope/Math.hypot(1,slope),0,.55):0
  let target=m[2]*(this.flat?.69:1),drag=(m[3]+4.45)/(target*target)
  drag*=on?1-.66*hill:.23
  if(this.boost>0){acc+=10;drag*=.42;this.boost-=dt}
  if(brake)acc=this.v>.45?-17:this.v> -6?-5:0
  if(hand)acc-=Math.sign(this.v)*8
  if(!throttle&&!brake)acc-=Math.min(Math.max(0,this.v)*.32,3)*(1-1.65*hill)
  let drive=acc*grip, tyreAngle=this.steer*(.415/(1+sp*.061+sp*sp*.00073))*(hand?1.65:1)
  let forward=cy*this.v+sy*this.vx, slip=cy*this.vx-sy*this.v
  let yawRate=clamp(tyreAngle*forward/(m[4]*(this.level===4?1.6:1.43)),-1.22,1.22)
  this.yaw+=((yawRate*(on?1:.19))-(on?(hand?.78:3.15):.45)*this.yaw)*dt
  this.yaw=clamp(this.yaw,-1.04,1.04)
  let side=clamp(-slip*(hand?1.68:9.3),-16*m[9],16*m[9])*grip
  this.drift=Math.abs(slip)
  let gslope=Math.cos(pitchBase)
  this.vx+=(fx+sy*drive+cy*side-this.vx*drag*sp*.72)*dt
  this.v+=(fs+(cy*drive+5.6*hill)*gslope-sy*side-this.v*drag*sp)*dt
  this.vy+=(fy-9.81+(drive+5.6*hill)*Math.sin(pitchBase)-this.vy*drag*sp)*dt
  let pa=torqueP*.59+(pitchBase-this.pitch)*(on?45:7)-this.pr*(on?4:2.8)+(on?drive*.24:((k.back?1:0)-throttle*.14)*.92)
  let ra=torqueR*1.15+(bank-this.roll)*(on?46:6)-this.rr*(on?5:2.7)+(on?side*.75:turn*1.15)
  if(!on){
    const gain=Math.min(1,this.air*4.5)*(this.level===4?.8:1)
    const tilt=(brake?1:0)-throttle*.56
    pa=(pitchBase-this.pitch)*3.6-this.pr*2.55+tilt*7.4*gain
    ra=-this.roll*4.2-this.rr*2.9-turn*9.8*gain
  }
  this.pr=clamp(this.pr+pa*dt,-1.55,1.55);this.rr=clamp(this.rr+ra*dt,-3,3)
  this.pitch+=this.pr*dt;this.roll+=this.rr*dt
  this.spin-=Math.sign(this.v)*sp*dt/(this.level===4?.568:this.level===1?.431:this.level===3?.468:.333)
  this.x+=this.vx*dt;this.s+=this.v*dt;this.y+=this.vy*dt
  if(!gap(this.s)&&Math.abs(this.x)<edge-.2&&this.y>road(this.s)-.85){
    let min=terrain(this.x,this.s)+.31
    if(this.y<min){this.y=min;this.vy=Math.max(this.vy,this.v*slope+this.vx*Math.tan(bank)-1)}
  }
  if(Math.abs(this.x)>edge-m[5]*.5&&Math.abs(this.x)<edge+1&&this.y<terrain(edge,this.s)+1.3&&!gap(s)&&this.vx*x>0){
    this.railHit()
    if(this.wait)return
  }
  if(this.y<base(this.s)-2.5||Math.abs(this.x)>edge+2||this.s< -15)this.fall()
  for(let [px,ps] of pads)if(s<ps+3&&this.s>=ps+3&&Math.abs(x-px)<1.73&&this.y<road(s)+2.9){
    this.boost=1.32;this.v+=3.5;this.vy+=3.5*slope;this.pads++;this.emit('boost')
  }
  for(let obj of this.props){
    if(obj.broken||Math.abs(obj.s-this.s)>2.18||Math.abs(obj.x-this.x)>(obj.type=='cone'?1.12:1.42)||this.y>terrain(obj.x,obj.s)+1.48+(obj.h||0))continue
    obj.broken=true
    this.emit('break',obj)
    if(obj.type!='cone'){
      this.hits++;let side=Math.sign(obj.x-this.x)
      this.v*=.82;this.vy*=.82;this.vx-=side*1.2
      this.impact(clamp(sp*.00129,.021,.093),side)
    }
  }
  if(this.cp<checkpoints.length-1&&this.s>=checkpoints[this.cp+1]&&!this.wait&&Math.abs(this.x)<edge){this.cp++;this.emit('save')}
  if(this.s>=finish&&!this.wait&&Math.abs(x)<edge&&this.y>base(finish)-1){this.done=true;this.emit('finish')}
 }
}

