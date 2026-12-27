import {T} from './lib.js'
import {skyUniforms,skyGL,grit,normal} from './light.js'
export let pavementCache,horizonCache
export function bake(renderer){
 let camera=new T.OrthographicCamera(-1,1,1,-1,0,1)
 let geo=new T.PlaneGeometry(2,2)
 const draw=(w,h,frag,uniforms,repeat,mips)=>{
  const target=new T.WebGLRenderTarget(w,h,{depthBuffer:false,generateMipmaps:mips,minFilter:mips?T.LinearMipMapLinearFilter:T.LinearFilter})
  if(repeat){target.texture.wrapS=target.texture.wrapT=T.RepeatWrapping;target.texture.anisotropy=8}
  let mat=new T.ShaderMaterial({uniforms,depthWrite:false,depthTest:false,vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=vec4(position,1.);}',fragmentShader:'varying vec2 st;'+frag})
  let quad=new T.Mesh(geo,mat)
  renderer.setRenderTarget(target);renderer.render(quad,camera);renderer.setRenderTarget(null);mat.dispose()
  return target.texture
 }
 pavementCache=draw(2048,2048,`uniform sampler2D normals,asphalt;
 void main(){
 vec3 gravel=texture2D(asphalt,st).rgb;
 gl_FragColor=vec4(texture2D(normals,st).rg,gravel.r,gravel.g);}`,{normals:{value:normal},asphalt:{value:grit}},true,true)
 horizonCache=draw(1536,1536,skyGL+`
 void main(){
 vec2 q=(st-.5)*2.96;
 vec3 d=vec3(q.x,1.-dot(q,q),q.y);
 d=normalize(d);
 vec3 env=skybox(d,3.4);
 env=mix(vec3(.048,.064,.11),env,smoothstep(-.06,.07,d.y));
 float sun=max(dot(d,sunDir),0.);
 gl_FragColor=vec4(sqrt(env*.105),.27*pow(sun,210.)+.72*pow(sun,1730.));}`,skyUniforms(),false,false)
 geo.dispose();grit.dispose();normal.dispose()
}
