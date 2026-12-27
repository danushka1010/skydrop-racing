import {T,canvas,group,mesh,mat,lit,box,cyl,beam,quad,geo,batch,rand,softTex} from './lib.js'
import {plate,timber} from './light.js'
import {terrain,grade} from './physics.js'
export function hardware(){
 let m=new T.MeshPhongMaterial({color:0x98a8bd,shininess:51,map:plate,specularMap:plate})
 let skin=canvas(1024,256,(c,w,h)=>{
  let grad=c.createLinearGradient(0,0,0,256)
  for(let [k,s] of [[0,'#383f4a'],[.11,'#657084'],[.14,'#24242c'],[.6,'#464952'],[.93,'#161a20'],[1,'#393d46']])grad.addColorStop(k,s)
  c.fillStyle=grad;c.fillRect(0,0,w,h)
  c.fillStyle='#16181a';c.fillRect(19,49,986,158)
  c.fillStyle='#393c43';c.fillRect(23,53,978,150)
  for(let i=0;i<2;i++){
   c.fillStyle='#f3a739';c.fillRect(55+i*821,65,96,125)
   for(let j=0;j<3;j++){
    c.fillStyle='#111820';c.fillRect(55+i*821,71+j*42,96,14)
   }
  }
  for(let j=0;j<6;j++){
   for(let i=0;i<28;i++){
    c.fillStyle='#131921';c.fillRect(176+i*24,74+j*19,20,11)
   }
  }
  for(let j=0;j<7000;j++){
   c.fillStyle=rand()<.5?'#ede5e320':'#08090c2e';c.fillRect(rand()*w,rand()*h,rand()*8,1)
  }
  for(let x of [13,265,517,769,1010])for(let y of [16,239]){
   c.fillStyle='#101826';c.beginPath();c.arc(x,y,9,0,6.3);c.fill()
   c.fillStyle='#acacaa';c.beginPath();c.arc(x,y-2,6,0,6.3);c.fill()
  }
 },true)
 let rail=new T.MeshPhongMaterial({map:skin,shininess:24,specularMap:skin})
 let gateMap=plate.clone();gateMap.repeat.set(32,3);gateMap.needsUpdate=true
 let gate=mat(0xb1b9d0,{map:gateMap,bumpMap:gateMap,bumpScale:.007,roughness:.42,metalness:.63})
 return {steel:m,rail,gate}
}
export function plants(rail){
 let bark=mat(0xb79778,{map:timber,roughness:.86})
 let leaf=mat(0x91a567,{map:canvas(256,1024,(c,w,h)=>{
  let g=c.createLinearGradient(0,0,256,0)
  g.addColorStop(0,'#699661');g.addColorStop(.48,'#416631');g.addColorStop(.5,'#b0c75e');g.addColorStop(.53,'#88b759');g.addColorStop(1,'#527231')
  for(let k=0;k<54;k++){
   let t=k/54,s=Math.sin(Math.PI*t)**.62
   for(let d of [-1,1]){
    let y=1024-1024*t,l=s*(94+rand()*34)
    c.fillStyle=g;c.beginPath();c.moveTo(128,y);c.lineTo(128+d*l,y-59);c.lineTo(128+d*l*.84,y-27);c.lineTo(128,y+25);c.fill()
   }
  }
  c.fillStyle='#a4bc64';c.fillRect(126,0,4,1024)
 }),side:T.DoubleSide,alphaTest:.51})
 for(let d of [-1,1])for(let i=0;i<5;i++){
  let x=d*4.72,z=-1146-36*i,y=terrain(x,-z),h=5.1+rand()*1.8
  cyl(rail,0x263042,.94,.73,.78,x,y+.35,z,16)
  cyl(rail,0xd7b299,.954,.94,.085,x,y+.73,z,16)
  cyl(rail,0x241814,.87,.88,.05,x,y+.78,z,16)
  cyl(rail,bark,.12,.215,h,x,y+h*.5,z,12)
  for(let j=0;j<18;j++){
   let a=j*2.41,L=2.2+rand()*1.5,H=2.6-j*.21,pts=[],uv=[],ix=[]
   for(let k=0;k<=7;k++){
    let t=k/7,xx=x+L*t*Math.cos(a),yy=y+h+t*(H+2.7)-t*t*3.42,zz=z+L*t*Math.sin(a)
    for(let side of [-1,1]){
     pts.push(xx+.48*side*Math.sin(a),yy+side*.1,zz-.48*side*Math.cos(a));uv.push((side+1)*.5,t)
    }
    if(k)ix.push(2*k-2,2*k-1,2*k,2*k-1,2*k+1,2*k)
   }
   mesh(rail,geo(pts,ix,uv),leaf)
  }
 }
}
export function portalTrim(p,m,cyan,white){
 let out=group(p)
 for(let j=0;j<32;j++){
   let a=group(out);a.rotation.z=j*Math.PI/16
   box(a,m.rail,1.94,.59,.26,0,12,1.28)
   for(let d of [-1,1]){
    box(a,0x202332,.16,1.94,.46,d*1.085,12,1.08)
    box(a,d===1?white:cyan,1.47,.047,.056,0,12+d*.51,1.24)
   }
 }
 batch(out,true)
}
export function tyreMap(){
 return canvas(1024,256,(c,w,h)=>{
  c.fillStyle='#37383c';c.fillRect(0,0,w,h)
  for(let j=0;j<20000;j++){
    c.fillStyle=rand()<.5?'#fff1':'#0002';c.fillRect(rand()*w,rand()*h,1,2)
  }
  for(let y of [45,98,158,211]){
   c.fillStyle='#080a0e';c.fillRect(0,y-4,w,8);c.fillStyle='#585862';c.fillRect(0,y+4,w,1)
  }
  for(let x=-54;x<1050;x+=32)for(let d of [-1,1]){
   c.strokeStyle='#101115';c.lineWidth=6;c.beginPath();c.moveTo(x,128+d*117);c.lineTo(x+12,128+d*61);c.lineTo(x+38,128+d*5);c.stroke()
  }
 },true)
}
export function alloyRim(){
 return canvas(1024,1024,(c,w,h)=>{
   c.fillStyle='#17191c';c.fillRect(0,0,w,h)
   c.translate(512,512)
   for(let r of [392,402,418,480,490,496]){
    c.beginPath();c.arc(0,0,r,0,6.29);c.strokeStyle='#393c3e';c.lineWidth=4;c.stroke()
   }
   for(let j=0;j<2;j++){
    c.save();c.rotate(Math.PI*j-.74)
    c.font='italic 900 46px Arial';c.fillStyle='#b2aaa0';c.textAlign='center'
    for(let ch of 'SKYDROP  •  RS'){c.fillText(ch,0,-433);c.rotate(.11)}
    c.restore()
   }
 })
}
