import {T,mat,lit,canvas,group,mesh,geo,box,beam,cyl,quad,batch,softTex} from './lib.js'
import {kamaz} from './kamaz.js'
import {tyreMap,alloyRim} from './detail.js'
import {cars,clamp,mix} from './physics.js'
const dark=mat(0x10141c,{roughness:.42,metalness:.26,side:T.DoubleSide}),seal=mat(0x080b10,{roughness:.78,side:T.DoubleSide}),chrome=mat(0xc9d1d8,{metalness:.83,roughness:.21}),alloy=mat(0x51596a,{metalness:.74,roughness:.26}),glass=new T.MeshPhysicalMaterial({color:0x1c3245,metalness:.48,roughness:.13,side:T.DoubleSide,transparent:true,opacity:.86,clearcoat:1,clearcoatRoughness:.06,depthWrite:false}),red=mat(0x8d0100,{metalness:.33,roughness:.22,emissive:0x440000}),amber=lit(0xff9925),lamp=lit(0xe7fcff),soft=softTex()
function wetPaint(m,isGlass){
 m.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 panelPoint,worldPt;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\npanelPoint=position;worldPt=(modelMatrix*vec4(position,1.)).xyz;')
  s.fragmentShader='varying vec3 panelPoint,worldPt;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 N = normalize(inverseTransformDirection(normal,viewMatrix));
   vec3 eyeDir = normalize(worldPt-cameraPosition);
   vec3 R=reflect(eyeDir,N);
   float fres=pow(1.-abs(dot(N,eyeDir)),3.);
   vec3 ray=vec3(R.x,R.y+0.22*R.z,R.z);
   float high=clamp(ray.y*1.41+.4,0.,1.);
   vec3 env=mix(vec3(.009,.011,.023),mix(vec3(.79,.46,.27),vec3(.13,.23,.46),high),smoothstep(-.23,.03,ray.y));
   float band=ray.y+.23*sin(worldPt.y*2.8+R.x*2.)-.03;
   float streak=exp(-abs(band)*53.)+exp(-abs(band-.23)*77.)*.4;
   float gloss=(.74+.26*cos(worldPt.z*2.+R.z*21.))*streak;
   float occlusion=smoothstep(.065,.98,panelPoint.y);
   if(${isGlass?'true':'false'}){
    outgoingLight=outgoingLight*.42+env*(.16+.46*fres)+vec3(1.,.62,.32)*gloss*.24;
   }else{
    float fleck=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    outgoingLight=outgoingLight*(.62+.29*occlusion+.055*fleck)+env*(.042+.42*fres)*occlusion+vec3(1.,.55,.26)*gloss*.34*occlusion;
    outgoingLight+=diffuseColor.rgb*vec3(.6,.43,.42)*(.17+.76*high)*occlusion;
   }
   #include <opaque_fragment>`)
 }
}
wetPaint(glass,true)
let grille=mat(0xffffff,{roughness:.62,map:canvas(1024,256,(c,w,h)=>{
 c.fillStyle='#0a0d12';c.fillRect(0,0,w,h)
 for(let i=0;i<53;i++)for(let j=0;j<15;j++){
 c.beginPath();for(let k=0;k<6;k++){let a=k*Math.PI/3;c.lineTo(i*20+(j%2)*10+Math.sin(a)*10,j*17+Math.cos(a)*10)}
 c.closePath();c.strokeStyle='#39414a';c.lineWidth=2;c.stroke()
 }
})})
const plateFor=(id)=>mat(0xffffff,{map:canvas(512,112,(c,w,h)=>{
 c.fillStyle='#141920';c.fillRect(0,0,w,h);c.fillStyle='#f7f3de';c.fillRect(6,6,w-12,h-12);c.fillStyle='#1848a4';c.fillRect(6,6,52,100);c.fillStyle='white';c.font='bold 24px Arial';c.fillText('SD',14,90);c.font='900 88px Arial';c.fillStyle='#151822';c.fillText(['SKY  082','VGA  207','V 8   003','KRO  400','SRS  550','APX  900'][id],72,87)
})})
const tyreAtlas=canvas(1024,1536,(c,w,h)=>{
  c.fillStyle='#ffffff';c.fillRect(0,0,w,h);c.drawImage(tyreMap().image,0,0);c.drawImage(alloyRim().image,0,256)
 })
 const rubber=mat(0xffffff,{roughness:.83}),wallPrint=mat(0xffffff,{roughness:.73,side:T.DoubleSide})
 const wheelMat=new T.MeshStandardMaterial({map:tyreAtlas,vertexColors:true,side:T.DoubleSide,metalness:1,roughness:1})
function tyre(p,i,x,z,r,w){
 let pivot=group(p,x,r,z),rim=group(pivot),d=Math.sign(x)
 rim.rotation.z=Math.PI/2
 let wheel=group(rim)
 mesh(wheel,new T.CylinderGeometry(r,r,w,48,1,true),rubber)
 let face=-d*w*.5, rr=r*(i<2?.655:.735)
 let prof=[]
 for(let j=0;j<7;j++){let a=Math.PI*j/6;prof.push(new T.Vector2((r+rr)*.5+(r-rr)*.5*Math.cos(a),face-d*.031*Math.sin(a)))}
 mesh(wheel,new T.LatheGeometry(prof,48),seal)
 mesh(wheel,new T.RingGeometry(.02,r,48),seal,0,-face,0).rotation.x=Math.PI/2
 let sideFace=mesh(wheel,new T.RingGeometry(r*.8,r*.968,48),wallPrint,0,face-d*.032,0)
 sideFace.rotation.x=d*Math.PI/2
 cyl(wheel,alloy,rr,rr,.044,0,face,0,40)
 cyl(wheel,seal,rr-.009,rr-.009,.045,0,face-d*.002,0,40)
 cyl(wheel,alloy,rr*.76,rr*.76,.05,0,face-d*.002,0,32)
 let n=[12,6,5,10,5,7][i]
 for(let j=0;j<n;j++){
   let o=group(wheel);o.rotation.y=j*Math.PI*2/n
   box(o,i===0?chrome:i==2?alloy:dark,i==0?.052:.038,.033,rr*.95,0,face-d*.03,rr*.48).rotation.y=.1
   box(o,chrome,.009,.012,rr*.92,.014,face-d*.044,rr*.49).rotation.y=.1
 }
 cyl(wheel,chrome,.057,.057,.032,0,face-d*.04,0)
 cyl(wheel,dark,.037,.037,.034,0,face-d*.042,0)
 for(let j=0;j<5;j++){
  let a=j*1.25664
  cyl(wheel,chrome,.009,.009,.013,.042*Math.cos(a),face-d*.061,.042*Math.sin(a),6)
 }
 for(let j=0;j<2;j++){
  mesh(wheel,new T.RingGeometry(rr-.001+j*.024,rr+.007+j*.024,52),j===0?chrome:dark,0,face-d*(j?.027:.031),0).rotation.x=Math.PI/2
 }
 box(pivot,red,.036,.119,.053,d*(w*.5+.027),.024,rr*.65,.009)
 wheel.traverse(o=>{
   if(!o.isMesh)return
   let g=o.geometry=o.geometry.clone(),uv=g.attributes.uv
   for(let j=0;j<uv.count;j++){
    let u=uv.getX(j),v=uv.getY(j)
    if(o.material===rubber)uv.setXY(j,u,(1281+v*254)/1536)
    else if(o.material===wallPrint)uv.setXY(j,u,(257+v*1022)/1536)
    else uv.setXY(j,.5,.08)
   }
 })
 batch(wheel,2)
 for(let o of wheel.children){wheelMat.onBeforeCompile=o.material.onBeforeCompile;o.material=wheelMat}
 return {pivot,wheel,r}
}
export function buildCar(level){
 if(level===4)return kamaz(wetPaint,putGlow)
 if(level===1||level===3)return offRoad(level)
 let i=[0,0,1,0,0,2,3,4,5][level]
 const [name,color,,power,wb,width,f,b,H,,rear]=cars[level], w=width*.5, race=i>=4,old=i==0,rad=[.311,.325,.355,.34,.347,.358][i]
 let root=new T.Group(), chassis=group(root,0,-.54,0),body=group(chassis),wheels=[],glows=[]
 let paint=new T.MeshPhysicalMaterial({color:[0xf1270b,0x2165e3,0xff960a,0x7836ff,0xeb0929,0xbcef11][i],metalness:.62,roughness:.18,clearcoat:1,clearcoatRoughness:.083,side:T.DoubleSide}), accent=mat(i==2||i==5?0x161922:0xf4f1e5,{side:T.DoubleSide}),stop=lit(0xff3124)
 wetPaint(paint,false)
 let belt=[.935,.91,.924,.878,.772,.717][i], topW=w*[.81,.78,.735,.747,.71,.675][i]
 let roofRear=[1.25,.69,.52,.5,.33,.17][i],roofFront=[-.5,-.38,-.32,-.42,-.54,-.64][i],baseRear=roofRear+rear,baseFront=[-1.12,-1.34,-1.27,-1.33,-1.64,-1.81][i]
 let sideW=z=>w-.028*Math.pow(Math.abs(z)/b,4)-.066*Math.pow(Math.max(0,-z-1.6),2)
 let line=z=>belt+.038*Math.cos(z*.86)-Math.pow(Math.max(0,-z-1.36),2)*(race?.22:.116)
 let arch=z=>{let t=Math.abs(Math.abs(z)-wb/2),R=rad+.052;return t<R?rad+Math.sqrt(R*R-t*t):.185}
 let zs=[-f,b,-wb/2,wb/2,baseFront,baseRear]
 for(let j=-1;j<=1;j+=2)for(let a=0;a<=26;a++)zs.push(j*wb/2+Math.cos(Math.PI*a/26)*(rad+.052))
 for(let z=-f+.025;z<b;z+=.085)zs.push(z)
 zs.sort((a,b)=>a-b)
 let pos=[],idx=[]
 zs.forEach((z,k)=>{
  let W=sideW(z),h=line(z),A=arch(z),bump=Math.exp(-Math.pow((Math.abs(z)-wb/2)/.49,2))
  let low=Math.max(.188,A),shoulder=Math.max(h-.103,low+.025)+bump*.03
  let half=[[W-.052,low],[W-.007,low+.033],[W+.019*bump+.007,mix(low,shoulder,.32)],[W+.026*bump+.009,mix(low,shoulder,.66)],[W+.031*bump+.012,mix(low,shoulder,.87)],[W+.019*bump,shoulder],[W-.014,h-.032+.032*bump],[W-.055,h+.024*bump],[W-.126,h+.026],[W*.56,h+.035],[0,h+.043]]
  let row=[...half,...half.slice(0,10).reverse().map(([x,y])=>[-x,y])]
  for(let [x,y] of row)pos.push(x,y,z)
  if(k)for(let j=0;j<20;j++){let l=(k-1)*21+j;idx.push(l,l+1,l+21,l+1,l+22,l+21)}
 })
 // Body panels run continuously across each wheel opening.
 let shell=geo(pos,idx)
 let norms=shell.attributes.normal
 if(norms.getY(10)<0)for(let j=0;j<norms.count;j++)norms.setXYZ(j,-norms.getX(j),-norms.getY(j),-norms.getZ(j))
 mesh(body,shell,paint)
 box(body,seal,2*w-.27,.24,f+b-.32,0,.294,(b-f)/2,.05)
 let glassW=w-.092
 // Seats, headrests, parcel shelf, dashboard and wheel
 box(body,seal,w*1.83,.057,baseRear-baseFront,0,belt+.048,(baseRear+baseFront)/2)
 for(let d of [-1,1]){
  let x=d*.374,h=H-.131
  box(body,dark,.46,.33,.174,x,h-.214,.336,.074).rotation.x=-.14
  box(body,seal,.283,.189,.147,x,h-.074,.37,.058)
  box(body,alloy,.192,.018,.062,x,h-.167,.461)
 }
 box(body,dark,width*.796,.123,.28,0,belt+.043,baseFront+.26,.05)
 mesh(body,new T.TorusGeometry(.147,.018,8,36),seal,-.385,belt+.135,baseFront+.467).rotation.x=-.54
 box(body,paint,2*topW+.024,.072,roofRear-roofFront+.08,0,H-.036,(roofRear+roofFront)/2,.034)
 box(body,dark,2*topW-.02,.028,roofRear-roofFront+.014,0,H-.074,(roofRear+roofFront)/2)
 for(let sign of [-1,1]){
  let top=sign>0?roofRear:roofFront,base=sign>0?baseRear:baseFront
  let y=line(base)+.028
  quad(body,glass,[-glassW,y,base],[glassW,y,base],[topW,H-.048,top],[-topW,H-.048,top])
  beam(body,seal,[-glassW,y,base],[glassW,y,base],.036)
  beam(body,seal,[-topW,H-.049,top],[topW,H-.049,top],.033)
  if(sign>0){
   for(let j=1;j<8;j++){
    let t=j/9,h=mix(y,H-.048,t),z=mix(base,top,t),q=mix(glassW,topW,t)
    beam(body,alloy,[-q,h+.003,z+.002],[q,h+.003,z+.002],.003)
   }
   if(old||i===3){
    beam(body,seal,[0,y+.016,base+.012],[.41,y+.084,base-.029],.018)
    box(body,seal,.48,.024,.022,.44,y+.09,base-.034)
   }
   box(body,stop,.36,.024,.036,0,H-.072,top+.036)
  }
 }
 for(let d of [-1,1]){
  let a=[d*glassW,line(baseFront)+.028,baseFront],t=[d*topW,H-.048,roofFront],u=[d*topW,H-.048,roofRear],v=[d*glassW,line(baseRear)+.028,baseRear]
  quad(body,glass,a,t,u,v)
  beam(body,paint,a,t,.068);beam(body,paint,u,v,old?.144:.094);beam(body,paint,t,u,.057)
  beam(body,seal,a,v,.04)
  let pillar=old?.42:.21
  beam(body,dark,[d*glassW,belt+.047,pillar],[d*topW,H-.046,pillar],.081,.068)
  for(let sign of [-1,1]){
   let z=sign*wb/2
   wheels.push(tyre(chassis,i,d*(w-.108),z,rad,i<2?.217:.26))
   let p
   for(let j=0;j<=24;j++){
    let a=j*Math.PI/24,zz=z+Math.cos(a)*(rad+.061),pt=[d*(sideW(zz)+.011),rad+Math.sin(a)*(rad+.061),zz]
    if(p)beam(body,old?dark:paint,p,pt,old?.039:.028)
    p=pt
   }
  }
  let len=wb-2*(rad+.06)
  box(body,dark,.087,.106,len,d*(w-.018),.206,0,.017)
  box(body,paint,.094,.034,len,d*(w-.017),.178,0)
  box(body,dark,.018,.019,len-.04,d*(w+.004),.315,0)
  let zp=pillar+.075
  beam(body,dark,[d*(w+.013),.24,zp-.02],[d*(w+.015),belt-.051,zp],.009)
  box(body,old?dark:chrome,.027,.035,.173,d*(w+.02),belt-.112,zp-.149,.009)
  if(old||i===1){
   box(body,dark,.038,.074,len,d*(w+.003),.455,0,.008)
   box(body,chrome,.018,.011,len,d*(w+.026),.435,0)
   box(body,seal,.018,.018,len,d*(w+.021),.536,0)
   box(body,seal,.019,.009,len,d*(w+.021),.562,0)
  }
  if(race)box(body,seal,.057,.206,.49,d*w,.47,.678,.024).rotation.x=-.38
  let mz=baseFront+.32
  beam(body,seal,[d*(w-.07),belt+.047,mz],[d*(w+.145),belt+.097,mz],.042)
  box(body,old?dark:paint,.226,.114,.128,d*(w+.121),belt+.116,mz,.038)
  box(body,chrome,.186,.076,.023,d*(w+.125),belt+.119,mz+.062,.011)
 }
 wheels=[wheels[0],wheels[2],wheels[1],wheels[3]]
 let h=line(b),tail=h-.13
 for(let d of [-1,1]){
  let zp=baseRear+.034
  beam(body,seal,[d*(glassW-.04),line(baseRear)+.037,baseRear+.009],[d*(topW-.04),H-.041,roofRear+.013],.03)
  beam(body,dark,[d*(glassW+.021),belt+.018,baseRear],[d*(glassW+.02),belt+.023,baseFront],.042)
  beam(body,old?dark:paint,[d*(topW-.043),H+.002,roofRear],[d*(topW-.043),H+.002,roofFront],.016)
  if(old) {
   let decal=lit(0xffffff,{map:canvas(1024,160,(c,w,h)=>{
    c.fillStyle='#191a23';c.fillRect(0,0,w,h)
    c.fillStyle='#dd5c2a';c.fillRect(0,127,1024,9)
    c.fillStyle='#f1d5b7';c.fillRect(0,110,1024,6)
    c.font='italic 900 78px Arial';c.fillText('R I V A   /   8 2',300,87)
    for(let j=0;j<4;j++){c.fillStyle=['#b0241a','#ff4422','#ff8422','#ffb47a'][j];c.beginPath();c.moveTo(40+j*51,93);c.lineTo(94+j*51,16);c.lineTo(136+j*51,16);c.lineTo(82+j*51,93);c.fill()}
   })})
   box(body,decal,.008,.12,.82,d*(w+.032),.426,-.307)
   beam(body,seal,[d*.773,h+.049,zp],[d*.801,h+.035,b],.01)
   box(body,red,.024,.025,1.7,d*(w+.016),.472,0)
   box(body,seal,.022,.062,.268,d*(w-.003),.432,1.748)
  }
  if(race){
   beam(body,paint,[d*(topW-.035),H-.041,roofRear],[d*(w-.153),h+.073,b-.115],.113,.081)
   beam(body,dark,[d*(w-.16),h+.058,b-.31],[d*(w-.153),h+.062,baseRear-.1],.036)
   box(body,seal,.557,.113,.067,d*.613,.333,b+.077,.026)
   box(body,grille,.532,.091,.022,d*.613,.338,b+.109)
   box(body,stop,.331,.018,.025,d*.615,.483,b+.104)
  }
 }
 if(race||i===3){
  let len=b-baseRear-.19
  box(body,seal,1.38,.044,len,0,h+.066,baseRear+.046+len/2,.02)
  for(let j=0;j<8;j++){
   let z=baseRear+.059+len*(j/8)
   box(body,dark,1.318,.029,len/10,0,h+.102,z,.011).rotation.x=-.235
   box(body,alloy,1.317,.006,.008,0,h+.115,z+len/20)
  }
  box(body,seal,.096,.027,len,0,h+.113,baseRear+.046+len/2)
 }
 box(body,paint,w*2-.049,h-.22,.241,0,(h+.22)/2,b-.098,.056)
 box(body,dark,w*2-.072,old?.239:.168,.09,0,tail,b+.009,.028)
 box(body,old?dark:paint,w*2+.004,old?.163:.222,.242,0,.414,b-.05,.045)
 box(body,seal,w*2-.047,.117,.212,0,.235,b-.072,.028)
 box(body,old?red:alloy,w*2-.069,.014,.044,0,.384,b+.074)
 box(body,dark,.572,.151,.04,0,old?.594:.399,b+.078,.019)
 box(body,plateFor(i),.496,.107,.015,0,old?.596:.408,b+.104)
 let badge=lit(0xffffff,{map:canvas(512,72,(c,w,h)=>{c.fillStyle='#10141c';c.fillRect(0,0,w,h);c.fillStyle='#edeef1';c.font='italic 800 57px Arial';c.textAlign='center';c.fillText(name.split(' ')[0].toUpperCase().split('').join('  '),256,58)})})
 box(body,grille,width-.129,old?.176:.142,.017,0,tail,b+.06);box(body,badge,.415,.059,.02,0,tail+.013,b+.081)
 for(let d of [-1,1]){
  let x=d*(w-.314)
  if(i===2||i===3){
    for(let j of [0,1]){
     let xx=d*(w-.199-.226*j)
     cyl(body,red,.098,.098,.06,xx,tail,b+.054,32).rotation.x=Math.PI/2
     mesh(body,new T.TorusGeometry(.071,.017,8,32),stop,xx,tail,b+.091)
    }
  }else{
    box(body,red,.49,old?.162:.093,.074,x,tail,b+.054,.023)
    for(let j=0;j<(race?1:2);j++)box(body,stop,.449,.021,.011,x,tail+(race?.013:.029-j*.053),b+.093)
    if(race){
      for(let j=0;j<4;j++)box(body,stop,.026,.059,.012,d*(w-.111-.052*j),tail-.009,b+.097).rotation.z=-d*.44
    }
    if(old){
      box(body,amber,.103,.067,.026,x+d*.178,tail+.039,b+.09)
      box(body,lamp,.095,.051,.021,x-d*.169,tail-.039,b+.09)
      for(let k=0;k<8;k++)box(body,red,.006,.134,.01,x-.204+.058*k,tail,b+.101)
    }
  }
  let flare=putGlow(body,x,tail,b+.15,0xff2710);glows.push(flare)
  box(body,red,.17,.034,.021,d*(w-.22),.333,b+.072)
  if(d<0||!old)for(let j=0;j<(i>=2?2:1);j++){
    let ex=d*(w-.248-.145*j)
    cyl(body,chrome,.069,.073,.201,ex,.211,b+.022,32).rotation.x=Math.PI/2
    cyl(body,seal,.058,.059,.205,ex,.211,b+.025,32).rotation.x=Math.PI/2
  }
  if(!old)for(let j=0;j<3;j++)box(body,seal,.021,.104,.217,d*(.113+j*.083),.192,b-.01)
 }
 if(old){
    box(body,dark,width-.14,.013,.046,0,h+.03,b-.085)
    for(let d of [-1,1]){
     box(body,dark,.08,.021,roofRear-roofFront+.044,d*(topW-.046),H+.004,(roofRear+roofFront)/2,.009)
     box(body,alloy,.083,.025,.022,d*.657,h+.036,b-.16)
     box(body,seal,.341,.092,.027,d*.463,h-.281,b+.027)
     box(body,red,.304,.015,.032,d*.463,h-.275,b+.03)
    }
  }
 if(i==1||i==3||i==5||old){
   let z=old?roofRear+.062:b-.168,y=old?H+.009:h+(i===1?.162:.293)
   for(let d of [-1,1]){
    if(!old)box(body,dark,.047,y-h,.14,d*.531,(y+h)/2,z)
    if(i===5)box(body,seal,width*.48,.024,.141,d*width*.25,y-.062,z+.112,.01)
    if(i>=3)box(body,dark,.042,.153,.33,d*(w-.015),y,z,.02)
   }
   box(body,old?dark:paint,old?topW*2+.1:width,.058,old?.196:.235,0,y,z,.022).rotation.x=-.124
 }else box(body,paint,1.72,.062,.122,0,h+.046,b-.03,.02).rotation.x=-.22
 if(old){
  beam(body,seal,[-.54,H,1],[-.54,H+.247,1.134],.011)
  box(body,paint,1.69,.042,.05,0,h+.028,b-.02)
 }
 let nh=line(-f)
 box(body,grille,w*1.4,.119,.017,0,.328,-f-.054)
 for(let d of [-1,1]){
   box(body,seal,.27,.105,.054,d*w*.843,.322,-f-.028,.02)
   for(let k=0;k<3;k++)box(body,alloy,.22,.009,.022,d*w*.843,.297+.026*k,-f-.056)
 }
 box(body,paint,2*sideW(-f)-.03,nh-.185,.22,0,(nh+.185)/2,-f+.082,.043)
 box(body,seal,w*1.76,.153,.054,0,nh-.126,-f-.016,.021)
 box(body,dark,w*1.45,.117,.04,0,.34,-f-.024,.019)
 box(body,seal,width,.066,.222,0,.177,-f+.008,.017)
 for(let d of [-1,1]){
   box(body,lamp,.425,old?.126:.052,.044,d*(w-.336),nh-.114,-f-.041,.016)
   if(i===2||i===3||i===5){
    box(body,accent,.142,.012,roofRear-roofFront,d*.113,H+.002,(roofRear+roofFront)/2)
    for(let j=0;j<16;j++){
      let z=mix(-f,baseFront,j/16),dz=(baseFront+f)/16
      box(body,accent,.142,.01,dz+.007,d*.113,line(z+dz/2)+.044,z+dz/2).rotation.x=-Math.atan((line(z+dz)-line(z))/dz)
    }
   }
 }
 // Keep a copy of the panel vertices for local dents.
 let sprites=glows.map(g=>{body.remove(g);return g})
 batch(body,2)
 for(let o of sprites)body.add(o)
 let panels=body.children.filter(o=>o.isMesh)
 for(let o of panels)o.userData.orig=o.geometry.attributes.position.array.slice()
 function dent(amount,side){
  let a=amount*.205
  for(let o of panels){
   let src=o.userData.orig,p=o.geometry.attributes.position
   for(let j=0;j<src.length;j+=3){
     let x=src[j],y=src[j+1],z=src[j+2],f1=Math.max(0,Math.abs(z)-1.27)*(.8+side*x*.48)
     let wave=Math.sin(9*x+5*y)*Math.cos(z*6)
     p.array[j+2]=z-Math.sign(z)*a*f1*(.67+wave*.29)
     p.array[j+1]=y+a*f1*wave*.32
     p.array[j]=x-a*x*Math.max(0,side*x)*(.26+.16*wave)
   }
   p.needsUpdate=true
  }
 }
 return {root,wheels,body,dent,glows,stop,paint}
}
function putGlow(p,x,y,z,color){
 let o=new T.Sprite(new T.SpriteMaterial({map:soft,color,transparent:true,opacity:.45,blending:T.AdditiveBlending,depthWrite:false}))
 p.add(o);o.position.set(x,y,z);o.scale.set(.78,.33,1);return o
}
function offRoad(level){
 const buggy=level===1,root=new T.Group(),chassis=group(root,0,-.54,0),body=group(chassis)
 const [,color,,,wb,width,f,b,H]=cars[level],paint=new T.MeshPhysicalMaterial({color,roughness:.22,metalness:.43,clearcoat:1}),stop=lit(0xff4022)
 wetPaint(paint,false)
 const rims=[],glows=[],wheels=[],r=buggy?.431:.468
 const strut=(a,b,w=.058,m=dark)=>beam(body,m,a,b,w)
 let logo=lit(0xffffff,{map:canvas(512,92,(c,w,h)=>{
   c.fillStyle='#12161b';c.fillRect(0,0,w,h);c.fillStyle=buggy?'#ffba18':'#42ded7';c.font='italic 900 69px Arial';c.textAlign='center';c.fillText(buggy?'D U N E   /   02':'R A I D   /   04',256,70)
 })})
 box(body,seal,1.39,.19,f+b-.31,0,.398,(b-f)*.5,.052)
 for(let e of [-1,1])for(let d of [-1,1]){
   let z=e*wb*.5,x=d*(width*.5-.175)
   let t=tyre(chassis,buggy?2:4,x,z,r,.345)
   let lugs=group(t.wheel)
   for(let j=0;j<36;j++){let o=group(lugs);o.rotation.y=j*Math.PI/18;box(o,seal,.058,.34,.028,0,0,r-.002).rotation.z=j%2?.14:-.14}
   batch(lugs);wheels.push(t)
   strut([d*.29,.425,z-.26],[x,.4,z],.069,alloy);strut([d*.29,.42,z+.26],[x,.4,z],.069,alloy)
   strut([d*.48,.924,z],[x,.399,z],.057,chrome)
   for(let k=0;k<7;k++){
    let q=k/12
    let spring=mesh(body,new T.TorusGeometry(.081,.014,5,14),red,mix(d*.48,x,q),mix(.924,.399,q),z)
    spring.rotation.set(Math.PI/2,d*.67,0,'ZXY')
   }
   if(!buggy)box(body,paint,.44,.112,1.17,d*.871,1.053,z,.045)
 }
 for(let d of [-1,1]){
   let x=d*(buggy?.622:.895),top=x*.79
   box(body,seal,.476,.57,.194,d*.337,.956,.325,.08).rotation.x=-.18
   box(body,dark,.33,.236,.177,d*.337,1.286,.395,.052)
   for(let k of [-1,1])strut([d*.337+k*.119,.669,.183],[d*.337+k*.092,1.215,.284],.049,red)
   strut([x,.86,-1],[top,H-.052,-.48],.089)
   strut([top,H-.052,-.48],[top,H-.052,.5],.085)
   strut([top,H-.052,.5],[x,.88,.67],.078)
   strut([x,.863,-1],[x,.85,.69],.076)
   strut([x,.425,-.8],[x,.861,.685],.066)
   strut([x,.448,.69],[x,.867,-.855],.062,paint)
   strut([top,H-.048,.45],[d*.59,.795,b-.12],.073,alloy)
   strut([top,H-.11,.514],[-x,.92,.673],.062)
   strut([x,.536,-.86],[x,.51,.86],.075,chrome)
   if(!buggy){
    box(body,paint,.195,.622,1.86,x,.793,-.03,.05)
    box(body,dark,.021,.042,.225,x*1.124,1.023,.55)
    box(body,paint,.212,.49,1.81,x,.866,1.49,.054)
    box(body,seal,.251,.067,1.79,x,1.129,1.49,.015)
    quad(body,glass,[x,1.07,-1],[top,H-.052,-.48],[top,H-.052,.5],[x,1.07,.68])
   }
 }
 box(body,paint,buggy?1.06:1.62,.088,1.12,0,H,-.014,.033)
 box(body,dark,1.02,.124,.131,0,H+.076,-.51,.021)
 for(let j=-5;j<=5;j++)box(body,lamp,.07,.057,.048,j*.086,H+.08,-.579,.01)
 box(body,paint,buggy?1.01:1.827,buggy?.28:.59,buggy?.93:1.57,0,buggy?.679:.82,buggy?-1.281:-1.691,.072)
 box(body,grille,buggy?.69:1.14,.232,.057,0,.743,-f+.012,.022)
 for(let d of [-1,1]){
  cyl(body,lamp,.103,.103,.111,d*(buggy?.423:.72),.814,-f+.026,24).rotation.x=Math.PI/2
  box(body,dark,.191,.103,.138,d*(buggy?.76:1.026),1.13,-.69,.023)
 }
 if(buggy){
  box(body,alloy,.997,.418,.92,0,.655,1.151,.062)
  for(let j=0;j<7;j++)box(body,dark,.806,.047,.046,0,.884,.882+j*.096)
  for(let d of [-1,1]){
   strut([d*.688,.55,.563],[d*.7,.703,b],.081,paint)
   strut([d*.68,.706,b],[0,.35,b],.076,chrome)
   for(let j=0;j<3;j++)cyl(body,alloy,.083,.083,.331,d*.412,.864,1.132+j*.181,16)
  }
  box(body,paint,1.514,.181,.16,0,.805,b-.033,.03)
  box(body,logo,.766,.134,.032,0,.815,b+.061)
 }else{
  for(let d of [-1,1])quad(body,glass,[-.888,1.047,d<0?-1:.67],[.888,1.047,d<0?-1:.67],[.712,H-.039,d<0?-.48:.5],[-.712,H-.039,d<0?-.48:.5])
  box(body,paint,1.94,.56,.154,0,.833,b-.044,.036)
  box(body,logo,1.17,.211,.036,0,.861,b+.05)
  let spare=group(body,0,1.156,1.499);spare.rotation.x=.27
  cyl(spare,seal,.455,.455,.291,0,0,0,44);cyl(spare,alloy,.268,.268,.3,0,0,0,36)
  for(let d of [-1,1])beam(spare,0xff7916,[-.385,.158,.364*d],[.385,.158,-.364*d],.039)
 }
 box(body,dark,buggy?1.48:2.03,.141,.152,0,.396,b+.024,.035)
 for(let d of [-1,1]){
  let x=d*(buggy?.599:.838),y=buggy?.816:.929
  box(body,red,.201,buggy?.143:.314,.078,x,y,b+.054,.021)
  for(let j of [-1,1])box(body,stop,.156,.03,.031,x,y+j*.036,b+.096)
  glows.push(putGlow(body,x,y,b+.139,0xff3213))
  for(let m of [chrome,seal])cyl(body,m,m===seal?.06:.075,m===seal?.06:.075,m===seal?.379:.368,d*.421,.532,b-.016,16).rotation.x=Math.PI*.5
 }
 batch(body,2)
 for(let o of body.children)o.userData.src=o.geometry.attributes.position.array.slice()
 for(let o of glows)body.add(o)
 function dent(k,side){
  for(let o of body.children)if(o.isMesh){
    let a=o.userData.src,v=o.geometry.attributes.position
    for(let j=0;j<a.length;j+=3){
     let f=k*Math.max(0,Math.abs(a[j+2])-1.12)*(.72+side*a[j]*.33)
     v.array[j+1]=a[j+1]+Math.cos(8*a[j])*.056*f;v.array[j+2]=a[j+2]-Math.sign(a[j+2])*.174*f
    }
    v.needsUpdate=true
  }
 }
 return {root,wheels,glows,stop,body,paint,dent}
}
