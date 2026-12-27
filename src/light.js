import * as T from 'three'
import skySrc from './assets/sky.jpg'
import normSrc from './assets/norm.jpg'
import gritSrc from './assets/asphalt.jpg'
import plateSrc from './assets/metal_plate.jpg'
import timberSrc from './assets/rough_wood.jpg'
export let sky,grit,normal,plate,timber
export let sunDir=new T.Vector3(-.286,.079,-.955).normalize()
export let sunUniform={value:sunDir}
export async function prepare(){
 const loader=new T.TextureLoader()
 ;[sky,grit,normal,plate,timber]=await Promise.all([skySrc,gritSrc,normSrc,plateSrc,timberSrc].map(src=>loader.loadAsync(src)))
 for(let t of [sky,grit,normal]){t.wrapS=T.RepeatWrapping;t.wrapT=T.RepeatWrapping;t.anisotropy=t==sky?2:8;t.colorSpace=T.NoColorSpace}
 sky.wrapT=T.ClampToEdgeWrapping
 for(let t of [plate,timber]){t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;t.colorSpace=T.SRGBColorSpace}
}
export const skyGL=`
uniform sampler2D horizon;
uniform vec3 sunDir;
vec3 skybox(vec3 d,float blur){
 float h=max(-.015,d.y);
 vec2 tex=vec2(atan(d.z,d.x)*.159155+.3962,.514+asin(clamp(h,-.99,.999))*.252);
 vec3 c=texture2DLodEXT(horizon,tex,blur).rgb;
 c=c*c/max(vec3(.05),vec3(1.)-c*c);
 float l=max(dot(d,sunDir),0.);
 float r=exp(-max(0.,h)*5.8);
 vec3 shade=mix(vec3(.45,.68,1.08),vec3(1.31,.62,.41),r);
 vec3 x=c*shade*.87+vec3(1.,.31,.087)*(.62*pow(l,16.)+1.05*pow(l,170.)+4.0*pow(l,1800.));
 return x;
}
vec3 film(vec3 x){ vec3 c=max(vec3(0.),x-.008);return clamp(c*(2.51*c+.03)/(c*(2.43*c+.59)+.14),0.,1.); }
`.replace('texture2DLodEXT','textureLod')
export const skyUniforms=()=>({horizon:{value:sky},sunDir:sunUniform})
// Prefilter the radiance once. A low sun also illuminates metal at grazing angles.
export function environment(renderer){
 const s=new T.Scene(),g=new T.SphereGeometry(15,36,18)
 s.add(new T.Mesh(g,new T.ShaderMaterial({side:T.BackSide,uniforms:skyUniforms(),vertexShader:'varying vec3 v;void main(){v=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:skyGL+`
 varying vec3 v;
 void main(){vec3 d=normalize(v);vec3 c=skybox(d,1.8);
 float ground=smoothstep(-.025,.028,d.y);
 vec3 asphalt=vec3(.038,.044,.063)+vec3(.14,.092,.045)*smoothstep(-.26,-.04,d.y);
 c=mix(asphalt,c,ground);c+=vec3(4.,1.8,.81)*pow(max(0.,dot(d,sunDir)),180.);
 gl_FragColor=vec4(c,1.);}`})))
 let pm=new T.PMREMGenerator(renderer),out=pm.fromScene(s,0,.1,100,{size:256})
 g.dispose();s.children[0].material.dispose();pm.dispose();return out.texture
}
