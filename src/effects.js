import {T,group,mesh,box,lit,batch,rand,softTex} from './lib.js'
import {clamp} from './physics.js'
export class Motor{
 start(){
  if(this.ctx){if(this.ctx.state==='suspended')this.ctx.resume();return}
  let c=this.ctx=new AudioContext()
  let m=this.master=c.createGain();m.connect(c.destination);m.gain.value=0
  let n=this.noise=c.createBuffer(1,c.sampleRate*2,c.sampleRate),v=n.getChannelData(0)
  for(let j=0;j<v.length;j++)v[j]=rand()*2-1
  this.engine=c.createGain();this.engine.gain.value=0
  let filter=c.createBiquadFilter();filter.type='lowpass';filter.frequency.value=450
  this.filter=filter;this.engine.connect(filter);filter.connect(m)
  this.osc=[1,2.007,.499,3.01].map((f,i)=>{
   let o=c.createOscillator();o.type=i===0?'sawtooth':'triangle'
   let g=c.createGain();g.gain.value=[.37,.29,.51,.145][i];o.connect(g);g.connect(this.engine);o.start();return o
  })
  this.wind=c.createGain();this.wind.gain.value=0;let src=c.createBufferSource();src.buffer=n;src.loop=true
  let l=this.airFilter=c.createBiquadFilter();l.frequency.value=620;src.connect(l);l.connect(this.wind);this.wind.connect(m);src.start()
 }
 fx(hz,end,vol,dur,hiss=false){
  let c=this.ctx;if(!c)return
  let g=c.createGain(),o=hiss?c.createBufferSource():c.createOscillator(),l=c.createBiquadFilter(),t=c.currentTime
  if(hiss){o.buffer=this.noise;o.loop=true;l.type='bandpass';l.Q.value=.62}
  else{l.frequency.value=3000;o.type='sine'}
  let f=hiss?l.frequency:o.frequency;f.setValueAtTime(hz,t);f.exponentialRampToValueAtTime(end,t+dur)
  g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(vol,t+Math.min(.05,dur*.19));g.gain.exponentialRampToValueAtTime(.001,t+dur)
  o.connect(l);l.connect(g);g.connect(this.master);o.start(t);o.stop(t+dur)
 }
 update(enabled,speed,rpm,gas,level,air,boost=false,jet=false){
  if(!this.ctx)return
  let t=this.ctx.currentTime,set=(n,v)=>n.setTargetAtTime(v,t,.065)
  set(this.master.gain,enabled?.56:0)
  let flow=clamp(speed/(jet?145:76),0,1)
  set(this.airFilter.frequency,290+flow*1230+(boost?650:0)+(air?280:0))
  set(this.wind.gain,flow*(air?.65:.52)+(boost?.09:0))
  let f=(37+rpm*133)*(level===2?.76:1+level*.036)
  this.osc.forEach((o,i)=>set(o.frequency,f*[1,2.009,.504,3.008][i]))
  set(this.engine.gain,(gas?.225:.093)*(air?.69:1));set(this.filter.frequency,200+rpm*560)
 }
}
export function tunnel(){
 let scene=new T.Scene()
 scene.background=new T.Color(0x071334);scene.fog=new T.FogExp2(0x126ef7,.018)
 let spin=group(scene),rings=[],lines=[]
 const blue=lit(0x28baff),purple=lit(0x6555ff),white=lit(0xedffff),teal=lit(0x43fff4)
 for(let j=0;j<18;j++){
  let r=mesh(spin,new T.TorusGeometry(7.3,j%3?.052:.16,6,76),[blue,purple,teal][j%3]);rings.push(r)
 }
 for(let j=0;j<114;j++){
  let a=j*2.3999,r=6.24+rand()*2.21
  let b=box(spin,[blue,white,purple,teal][j%4],.014+rand()*.048,.034,rand()*14+1,r*Math.cos(a),r*Math.sin(a),-rand()*114)
  lines.push(b)
 }
 let glow=new T.Sprite(new T.SpriteMaterial({map:softTex(),color:0x53faff,blending:T.AdditiveBlending,fog:false}));glow.position.z=-68;glow.scale.setScalar(60);scene.add(glow)
 scene.add(new T.HemisphereLight(0xffffff,0x449aff,2.8))
 let light=new T.PointLight(0x29ffff,95,18);scene.add(light)
 let rim=new T.PointLight(0xa577ff,73,17);rim.position.set(2,-1,-2);scene.add(rim)
 return {scene,update(t){
    spin.rotation.z=t*.65;light.position.set(-3,3,3+Math.sin(13*t)*3)
    rings.forEach((o,i)=>o.position.z=10-(i*7+1260-t*75)%126)
    lines.forEach((o,i)=>o.position.z=12-(i*19.72+1140-t*143)%114)
 }}
}

// One transparent draw for near-camera rain, with an unobstructed aiming area.
export function airflow(scene){
 let g=new T.BufferGeometry(),p=[],idx=[],u={time:{value:0},power:{value:0},aspect:{value:1},offset:{value:0},boost:{value:0}}
 for(let j=0;j<156;j++){
  let k=j*4;p.push(-1,0,j,1,0,j,-1,1,j,1,1,j);idx.push(k,k+1,k+2,k+1,k+3,k+2)
 }
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(idx)
 const mat=new T.ShaderMaterial({uniforms:u,transparent:true,depthTest:false,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
 vertexShader:`
 uniform float time,power,aspect,offset,boost;
 varying vec2 v;varying float density;
 float hash(float n){return fract(sin(n*1.527+12.7)*18519.54);}
 void main(){
 float i=position.z;
 float cycle=time*(.7+.55*hash(i))+hash(i+56.);
 float n=i+floor(cycle)*156.,t=fract(cycle),a=6.283*hash(n+73.);
 vec2 dir=vec2(cos(a),sin(a));
 vec2 from=vec2(offset,.115);
 vec2 end=dir/max(abs(dir.x),abs(dir.y));
 float r=.40+t*t*.98;
 float len=(.035+.26*power+.15*boost)*(.34+hash(n+23.))*(.42+.58*t);
 vec2 pos=from+(end-from)*(r+position.y*len);
 vec2 normal=normalize(vec2(-(end.y-from.y),(end.x-from.x)*aspect));
 pos+=normal/vec2(aspect,1.)*position.x*(.0014+.0023*hash(n+5.));
 gl_Position=vec4(pos,0.,1.);
 v=position.xy;
 density=smoothstep(.04,.52,t)*(.11+.28*hash(n+8.))*power*(.78+.76*boost);
 }`,
 fragmentShader:`varying vec2 v;varying float density;
 void main(){gl_FragColor=vec4(.83,.93,1.,density*(1.-abs(v.x))*sin(v.y*3.14159));}`})
 let o=new T.Mesh(g,mat);o.frustumCulled=false;o.renderOrder=999;scene.add(o)
 let pulse=0
 return (dt,cam,speed,boost,turn,jet=false)=>{
  pulse+=((boost?1:0)-pulse)*(1-Math.exp(-dt*8))
  let a=clamp((speed-(jet?18:14))/(jet?126:61),0,1)
  u.power.value=Math.min(1,a*(1.5-.5*a)+pulse*.37)
  u.time.value+=dt*(.62+a*2.48+pulse*1.17);u.aspect.value=cam.aspect;u.boost.value=pulse;u.offset.value=clamp(turn,-.24,.24)
  o.visible=speed>11&&u.power.value>.02
 }
}
