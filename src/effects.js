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
  let l=c.createBiquadFilter();l.frequency.value=620;src.connect(l);l.connect(this.wind);this.wind.connect(m);src.start()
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
 update(enabled,speed,rpm,gas,level,air){
  if(!this.ctx)return
  let t=this.ctx.currentTime,set=(n,v)=>n.setTargetAtTime(v,t,.065)
  set(this.master.gain,enabled?.56:0)
  set(this.wind.gain,Math.min(.59,speed*.006))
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
