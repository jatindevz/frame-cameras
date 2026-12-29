// Studio lighting in view space. Metal follows the long softboxes as the body turns.
export const vertexShader = `
attribute vec4 finish;
attribute vec2 detail;
varying vec3 vN,vP,obj;
varying vec4 paint;
varying vec2 st,options;
void main(){
 vec4 p=modelViewMatrix*vec4(position,1.);
 gl_Position=projectionMatrix*p;
 vP=p.xyz;
 vN=normalMatrix*normal;
 obj=position;
 paint=finish;
 st=uv;
 options=detail;
}`
export const fragmentShader = `
precision highp float;
varying vec3 vN,vP,obj;
varying vec4 paint;
varying vec2 st,options;
uniform sampler2D atlas;
uniform vec3 gel;
uniform vec2 mount;
uniform float separation;
uniform float mode;
float noise(vec2 p){
 vec3 a=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));a+=dot(a,a.yzx+33.33);
 return fract((a.x+a.y)*a.z);
}
float box(vec2 p,vec2 r,float blur){
 vec2 v=abs(p)-r;
 return 1.-smoothstep(0.,blur,max(v.x,v.y));
}
float peak(float x,float w){return 1.-smoothstep(0.,w,abs(x));}
vec3 optics(vec2 uv,vec3 view){
 vec2 q=(uv-.5)*2.;
 float r=length(q);
 vec2 p=q+view.xy*.27;
 float d=length(p);
 float a=atan(p.y,p.x);
 vec3 c=vec3(.028,.037,.057);
 c+=vec3(.09,.06,.115)*smoothstep(.3,1.,d);
 c*=.70+.30*cos(d*69.);
 c+=vec3(.08,.18,.19)*peak(d-.66,.072);
 c+=vec3(.22,.06,.25)*peak(length(q+view.xy*.44)-.56,.15);
 c+=vec3(.045,.083,.093)*(.5+.5*cos(a*8.+d*5.));
 c*=.44+.56*smoothstep(.27,.33,d);
 c=mix(c,vec3(.016,.02,.03),1.-smoothstep(.258,.276,d));
 vec2 k=q+view.xy*.56;
 float s=length(k);
 vec2 bend=k*(1.+.62*s*s);
 vec2 b=mat2(.91,.415,-.415,.91)*bend;
 c+=vec3(.078,.24,.31)*box(b-vec2(-.32,.65),vec2(.52,.155),.22);
 c+=vec3(.31,.4,.43)*box(b-vec2(-.45,.78),vec2(.28,.09),.04);
 c+=vec3(.12,.18,.28)*box(b-vec2(-.04,.78),vec2(.07,.09),.04);
 c+=vec3(.11,.06,.23)*box(b-vec2(.34,-.47),vec2(.36,.14),.18);
 c+=vec3(.10,.19,.14)*peak(length(b-vec2(.28,-.28))-.17,.17);
 c+=vec3(.34,.26,.5)*peak(length(k+vec2(.16,-.29)),.13);
 c+=vec3(.55,.65,.65)*peak(length(k+vec2(.21,-.36)),.04);
 c+=vec3(.07,.26,.34)*peak(length(q+view.xy*.09)-.85,.035);
 c+=gel*.72*peak(d-.69,.065)*smoothstep(.03,.55,p.x-.8*p.y);
 c+=gel*.46*box(b-vec2(.62,-.42),vec2(.056,.25),.22);
 c*=1.-.85*smoothstep(.76,1.,r);
 return c;
}
void main(){
 float kind=paint.a;
 vec3 c=paint.rgb;
 float grit=noise(floor((obj.xy+obj.z*vec2(.21,.93))*280.))-.5;
 vec3 V=normalize(-vP),N=normalize(vN);
 if(kind==4.){
  gl_FragColor=vec4(optics(st,vec3(dot(V,normalize(dFdx(vP))),0.,0.)+vec3(N.xy*-1.,0.)),1.);
  return;
 }
 if(kind==5.){
   vec4 glyph=texture2D(atlas,st);
   if(glyph.a<.38)discard;
   c*=glyph.rgb;
 }
 if(kind==2.){
  vec2 co=vec2(obj.x+obj.z*.846,obj.y+obj.z*.49)*36.;
  float grain=noise(floor(co));
  vec2 m=fract(co)-.5;
  float pebble=smoothstep(.09,.48,length(m));
  c*=.84+grain*.25-.24*pebble;
  N=normalize(N+vec3(m*.31*grain,.0)+vec3(grit*.08));
 }
 float knob=0.;
 if(kind==6.||kind==9.){
  float x=st.x*options.y;
  float lod=1.-smoothstep(.37,1.,fwidth(x));
  float t=6.283185*x;
  knob=sin(t)*lod;
  vec3 tangent=normalize(dFdx(vP)*dFdy(st.y)-dFdy(vP)*dFdx(st.y));
  N=normalize(N+tangent*knob*.55);
  c*=.85+.15*cos(t)*lod;
 }
 vec3 R=reflect(-V,N);
 float fres=pow(1.-max(0.,dot(N,V)),3.);
 vec3 key=normalize(vec3(-.43,.8,.63));
 float diffuse=.62+.33*max(dot(N,key),0.)+.12*N.y+.085*max(0.,N.z);
 float rim=peak(R.x+.91,.18)+peak(R.x-.93,.085);
 float white=box(R.xy-vec2(-.55,.43),vec2(.16,.31),.20);
 float band=peak(R.y-.8,.20)+.64*peak(R.y+.76,.12);
 float light=.3*rim+.35*band+.38*white+.33*fres;
 float slope=R.x*.55+R.y-.016*obj.x;
 if(kind==1.||kind==9.){
  float spec=.755+.18*N.y+.105*R.x+.23*peak(slope-.37,.23)-.31*peak(slope+.31,.25);
  spec+=.33*rim+band*.44+.32*white+.12*fres;
  spec+=.063*grit+.022*(noise(vec2(floor(obj.y*740.),floor(obj.x*2.)))-.5);
  c=c*spec+vec3(light*.085);
 }else if(kind==7.){
  c=c*(.8+.47*R.y)+vec3(.13,.19,.24)*white+vec3(.14,.16,.2)*peak(st.x+st.y*.36-.39,.23)+.42*fres;
 }else if(kind==8.){
  c*=.84+.15*cos(st.x*163.)+.09*cos(st.y*102.);
  c+=.08*white;
 }else{
  float spec=kind==2.?.17:kind==3.?.42:kind==6.?.34:kind==5.?.035:.24;
  c=c*diffuse+vec3(.95,.98,1.)*light*spec;
  c+=grit*(kind==2.?.041:.018);
 }
 // The lens casts a soft contact shadow on the body and nested barrel flanges.
 if(mode<.5 && obj.z>.3){
   vec2 l=obj.xy-mount;
   float dist=length(l);
   float sh=1.-smoothstep(.93,1.45,length(l-vec2(.095,-.13)));
   c*=1.-sh*.57*(1.-separation);
 }
 // Reflections of the colored backdrop and a narrow, warm strip light.
 vec3 edge=mix(gel,vec3(.39,.53,1.),separation);
 float flicker=peak(R.x-.62-R.y*.38,.16);
 float edgeReflect=peak(R.x-.77,.21)+.85*peak(R.y+.8,.34)+1.25*fres;
 float sheen=kind==2.?.28:kind==5.?0.:kind==1.||kind==9.?1.:.57;
 c*=.93+.073*max(N.y,0.);
 c*=vec3(1.)-(1.-edge)*(.125*sheen+.042*max(0.,N.x));
 c+=edge*edgeReflect*.34*sheen;
 c+=vec3(1.,.86,.69)*flicker*.23*sheen*peak(R.y-.47,.58);
 c*=options.x;
 gl_FragColor=vec4(clamp(c,0.,1.),1.);
}`
