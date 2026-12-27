import {T,rand,canvas,group,mesh,geo,box,cyl,beam,lit,batch} from './lib.js'
import {clamp,smooth,mix} from './physics.js'
import {skyGL,skyUniforms} from './light.js'
export function world(scene){
 const noise=canvas(512,512,(c,w,h)=>{
  let d=c.createImageData(w,h)
  for(let i=0;i<d.data.length;i+=4){d.data[i]=rand()*255;d.data[i+1]=rand()*255;d.data[i+2]=rand()*255;d.data[i+3]=255}
  c.putImageData(d,0,0)
 },true)
 noise.colorSpace=T.NoColorSpace;noise.anisotropy=1
 let uniforms={...skyUniforms(),time:{value:0},noise:{value:noise}}
 const vert=`varying vec3 v;void main(){vec4 p=modelMatrix*vec4(position,1.);v=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`
 let sky=mesh(scene,new T.SphereGeometry(9800,40,24),new T.ShaderMaterial({uniforms,vertexShader:vert,depthWrite:false,side:T.BackSide,fragmentShader:skyGL+`
 varying vec3 v;
 uniform sampler2D noise;
 void main(){
  vec3 d=normalize(v-cameraPosition);
  vec3 col=skybox(d,.6);
  float prox=clamp(dot(d,sunDir),0.,1.);
  float disc=smoothstep(.99982,.999865,prox);
  vec2 s=d.xz/(.24+max(0.,d.y))*vec2(.004,.012);
  float curl=texture2D(noise,s*1.4).b;
  vec2 cloudUV=s+curl*.002;
  float coverage=texture2D(noise,cloudUV).r*.42+texture2D(noise,cloudUV*2.3).g*.25+texture2D(noise,cloudUV*5.3).b*.17+texture2D(noise,cloudUV*10.).r*.10+texture2D(noise,cloudUV*22.).g*.06;
  float cloud=smoothstep(.45,.81,coverage)*smoothstep(.018,.21,d.y)*(1.-smoothstep(.988,1.,prox));
  col=film(col*.72)*vec3(1.,.955,.975);
  col=mix(col,mix(vec3(.83,.50,.363),vec3(.19,.16,.23),smoothstep(.42,.79,coverage)),cloud*.58);
  col+=vec3(.19,.045,.012)*pow(prox,11.);
  col+=vec3(.224,.14,.091)*pow(prox,470.)+disc*vec3(.55,.63,.74);
  col=mix(vec3(.79,.568,.482)+vec3(.22,.148,.053)*pow(prox,8.),col,smoothstep(-.06,.075,d.y));
  gl_FragColor=vec4(col,1.);
  #include <colorspace_fragment>
 }`}))
 sky.renderOrder=100
 const water=mesh(scene,new T.PlaneGeometry(11000,11000),new T.ShaderMaterial({uniforms,vertexShader:vert,fragmentShader:skyGL+`
 varying vec3 v;uniform float time;uniform sampler2D noise;
 void main(){
 vec3 eye=v-cameraPosition;float dist=length(eye);vec3 d=eye/dist;
 vec2 s=v.xz*vec2(.00036,.00127);
 vec2 flow=vec2(.00012,.00057)*time;
 vec2 a=texture2D(noise,s+flow).rg-.5;
 vec2 b=texture2D(noise,s*2.47-flow).bg-.5;
 vec2 c=texture2D(noise,s*7.+flow).gr-.5;
 vec2 w=a*.26+b*.20+c*.16;
 vec3 r=reflect(d,normalize(vec3(w.x,1.,w.y)));
 float spec=max(dot(r,sunDir),0.);
 float path=pow(max(0.,dot(normalize(d.xz),normalize(sunDir.xz))),47.);
 float f=pow(1.-abs(d.y),3.);
 vec3 col=mix(vec3(.019,.060,.097),vec3(.252,.194,.205),f);
 col+=vec3(.14,.19,.22)*(a.x*.18+b.x*.23+c.y*.26);
 col+=vec3(1.,.465,.184)*path*(.07+.33*f+w.y*.51);
 col+=vec3(1.,.57,.31)*(pow(spec,68.)*.51+pow(spec,900.)*5.5);
 col=mix(col,vec3(.36,.23,.24),smoothstep(450.,4650.,dist));
 gl_FragColor=vec4(max(vec3(0.),col),1.);
 #include <colorspace_fragment>
 }`}),0,0,-1300)
 water.rotation.x=-Math.PI/2;water.renderOrder=89
 // Mountain ridges get progressively warmer as they recede into haze
 for(let j=0;j<4;j++){
  let pts=[],idx=[],colors=[],phase=rand()*10,rad=2500+j*1080
  for(let k=0;k<=890;k++){
   let a=k/890*5.2-2.6
   let h=226+j*134+52*Math.sin(a*14+phase)+75*Math.sin(a*7+phase*2)+41*Math.sin(25*a+phase)+16*Math.sin(77*a)+rand()*17
   let valley=.34+.51*smooth(Math.abs(a+.26)*2.6);h*=valley
   for(let n=0;n<2;n++){
    let rr=rad+(n?0:-987)+132*Math.cos(8*a)+40*Math.sin(a*44);pts.push(Math.sin(a)*rr,n?h:-4,-1030-Math.cos(a)*rr)
    let col=new T.Color(0xd79684).lerp(new T.Color(0x524866),(.8-j*.18)*(n?1:.65))
    colors.push(col.r,col.g,col.b)
   }
   let v=k*2
   if(v)idx.push(v-2,v-1,v,v-1,v,v+1)
  }
  let g=geo(pts,idx);g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  let mt=new T.ShaderMaterial({vertexColors:true,side:T.DoubleSide,uniforms:{noise:uniforms.noise},vertexShader:`
   varying vec3 shade,v;void main(){shade=color;v=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec3 shade,v;uniform sampler2D noise;void main(){
    vec2 p=(v.xz+vec2(v.y*.49,v.y*1.4))*.000082;
    float a=texture2D(noise,p).r*.44+texture2D(noise,p*2.1).g*.25+texture2D(noise,p*4.7).b*.15+texture2D(noise,p*11.).g*.105+texture2D(noise,p*27.).r*.055;
    vec3 n=normalize(cross(dFdx(v),dFdy(v)));
    vec3 col=shade*(.68+.46*a+.12*abs(n.x));
    col=mix(col,vec3(.675,.377,.306),.45*exp(-v.y*.005));
    gl_FragColor=vec4(col,1.);
    #include <colorspace_fragment>
    }`})
  mesh(scene,g,mt).renderOrder=9
 }
 // Harbour on a staggered coastline, with an illuminated promenade
 const masonry=group(scene),glow=group(scene),steel=0x303543,light=lit(0xffb363),white=lit(0xffead8),ruby=lit(0xff3225)
 let pts=[],indices=[],uv=[],colors=[]
 function slab(x,y,z,w,h,d,c,kind=0){
  const X=x-w/2,Z=z-d/2,xx=x+w/2,zz=z+d/2,H=y+h
  const corners=[[X,Z],[X,zz],[xx,zz],[xx,Z],[X,Z]]
  let hue=new T.Color(c)
  for(let i=0;i<5;i++){
   let n=pts.length/3
   if(i==4){
    pts.push(X,H,Z,X,H,zz,xx,H,zz,xx,H,Z)
    uv.push(-1,-1,-1,-1,-1,-1,-1,-1)
   }else{
    let [a,b]=corners[i],[e,f]=corners[i+1]
    pts.push(a,y,b,e,y,f,e,H,f,a,H,b)
    let l=(i%2?w:d)/42,t=h/74,r=kind?rand():-3
    uv.push(r,0,r+l,0,r+l,t,r,t)
   }
   for(let k=0;k<4;k++){
    let ao=i==4?.78:k<2?.28:.86
    colors.push(hue.r*ao,hue.g*ao,hue.b*ao)
   }
   indices.push(n,n+1,n+2,n,n+2,n+3)
  }
 }
 let windows=canvas(512,1024,(c,w,h)=>{
  c.fillStyle='#0d1626';c.fillRect(0,0,w,h)
  for(let y=0;y<1024;y+=32){
   c.fillStyle='#253046';c.fillRect(0,y,w,3)
   for(let x=0;x<w;x+=16){
    let f=rand()
    c.fillStyle=f<.06?'#ffc78a':f<.12?'#c78d6c':f<.148?'#c3d5ec':f<.59?'#233247':'#182336'
    c.fillRect(x+1,y+6,14,22)
    c.fillStyle='#10112066';c.fillRect(x+2,y+16,13,12)
    if(rand()<.33)c.fillRect(x+9,y+6,5,23)
   }
  }
 },true)
 function waterfront(dir,start,end,offset,count){
  for(let i=start;i<=end;i++){
   let z=-i*54,x0=offset+Math.round(1.7*Math.sin(i*.32)+2.3*Math.sin(i*.18+1.7))*24
   let depth=count*48+38
   slab(dir*(x0+depth*.5),-2,z,depth,7,54,0x34394b);if(i%4===0){slab(dir*(x0-18),-.4,z,54,3,14,0x696370);box(glow,white,1.3,1.3,1.3,dir*(x0-43),3,z)}
   box(glow,light,1.14,.88,53,dir*(x0+4),5.36,z)
   for(let k=0;k<count;k++){
    let x=dir*(x0+46+k*48)
    let a=rand(),b=rand(),core=Math.exp(-((i-(dir<0?28:38))**2/26+(k-2)**2/6))
    let h=9+rand()*24+Math.pow(a,2)*(34+231*core)*(dir<0?1.11:.91)
    let w=22+15*b,d=20+rand()*19
    let c=[0x58566b,0x727580,0x3c5265,0x9e8889,0x606378][Math.floor(rand()*5)]
    slab(x,5,z,w,h,d,c,1)
    slab(x,h+5,z,w*.52,3+rand()*4,d*.48,0x3a475a)
    if(h>78){
      slab(x,h+5,z,w*.79,h*.12,d*.78,c,1)
      let top=5+1.12*h
      box(glow,k%2?white:light,w*.81,1,d*.8,x,top-.8,z)
      if(a>.83){box(masonry,steel,.81,27,.81,x,top+10,z);box(glow,ruby,1.6,1.94,1.6,x,top+24,z)}
      for(let p of [-1,1])box(masonry,0x4b4750,1.42,h,d+.37,x+w*.445*p,h*.5+5,z)
    }
    if(k%2==0)box(glow,light,.78,.16,52,x+20,5.11,z)
   }
  }
 }
 waterfront(-1,9,59,176,14);waterfront(1,14,59,392,9)
 let g=geo(pts,indices,uv);g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 let cityMat=new T.ShaderMaterial({uniforms:{atlas:{value:windows}},vertexColors:true,vertexShader:`
 varying vec3 p,n,shade;varying vec2 st;
 void main(){p=position;n=normal;st=uv;shade=color;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,fragmentShader:`
 varying vec3 p,n,shade;varying vec2 st;uniform sampler2D atlas;
 void main(){
 vec3 delta=p-cameraPosition;
 vec3 r=reflect(normalize(delta),n);
 vec3 glass=texture2D(atlas,st).rgb;
 float gold=pow(max(dot(r,normalize(vec3(-.27,.15,-.96))),0.),24.);
 vec3 face=shade*(.35+.35*max(0.,n.y))*(.63+n.z*-.35);
 if(st.x>=0.)face=face*.47+glass*1.13+vec3(1.,.48,.18)*gold*.49;
 vec3 haze=mix(vec3(.318,.257,.364),vec3(.77,.405,.265),gold);
 float f=1.-exp(-.00073*length(delta));
 gl_FragColor=vec4(mix(face,haze,f*f),1.);
 #include <colorspace_fragment>
 }`})
 mesh(scene,g,cityMat).renderOrder=4
 // Suspension bridge beyond the portal
 for(let z of [-1848,-1880]){
  box(masonry,steel,1580,9,25,0,55,z)
  for(let x of [-263,263]){
   box(masonry,0x622d2b,14,204,14,x,102,z)
   box(masonry,steel,21,15,21,x,7,z)
   box(glow,ruby,3,3,3,x,205,z)
   for(let y=88;y<196;y+=48)box(masonry,0x843627,12,9,37,x,y,-1864)
  }
  for(let d of [-1,1])for(let j=0;j<6;j++){
    let x=d*263,y=j*26+62
    beam(masonry,0xa06143,[x-8,y,z+7],[x+8,y+25,z+7],1.23)
    beam(masonry,0xa06143,[x+8,y,z+7],[x-8,y+25,z+7],1.23)
    box(glow,light,1.43,24,1.27,x+d*6.1,y+12,z+7.04)
   }
  let last
  for(let i=-56;i<=56;i++){
    let x=i*12,y=65+133*(1-Math.abs(Math.abs(x)-263)/336)**2
    let pt=[x,y,z]
    if(last)beam(masonry,0x6b3738,last,pt,2.8)
    box(masonry,steel,.63,y-55,.64,x,(y+55)/2,z)
    box(glow,i%4==0?white:light,1.7,1.7,1.7,x,y+1,z)
    box(glow,light,3,.82,2,x,61,z)
    last=pt
  }
 }
 for(let i=0;i<38;i++){
  let x=rand()*370-132,z=-960-rand()*920,l=6+rand()*30
  if(Math.abs(x)<30)continue
  box(masonry,0x283343,l*.26,l*.12,l,x,.65,z);box(masonry,0x9a9489,l*.24,l*.02,l*.89,x,l*.061+.62,z)
  box(masonry,0x999ba0,l*.21,l*.089,l*.41,x,l*.106,z)
  box(glow,white,l*.21,.43,l*.39,x,l*.119,z)
  box(masonry,0x364155,l*.017,l*.16,l*.017,x,l*.199,z)
  box(masonry,0xced6dd,l*.155,l*.044,l*.214,x,l*.172,z+.56)
  for(let d of [-1,1])box(masonry,0x7b8696,.29,l*.022,l*.7,x+d*l*.115,l*.113,z)
  box(glow,ruby,.56,.63,.56,x,l*.184,z)
  for(let d of [-1,1])beam(masonry,0x9bafbe,[x,.18,z],[x+d*5,.18,z+l*2],1.26,.12)
 }
 batch(masonry,true);batch(glow);masonry.renderOrder=3;glow.renderOrder=3
 return (t,cam)=>{uniforms.time.value=t;sky.position.copy(cam.position)}
}
