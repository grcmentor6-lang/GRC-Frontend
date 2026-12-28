// The shader of hall.tsx, from the owner's landing design (28 Dec 2026). R size, M pointer, T time, Z where the sheet of
// light stands. rack() draws one rack front (u along the hall, v up it); scene() is one ray into the hall.
export const HALL_VERTEX = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
export const HALL_FRAGMENT = `precision highp float;uniform vec2 R,M;uniform float T,Z;
const vec3 IND=vec3(.26,.18,.86),CYA=vec3(.43,.35,1.),AMB=vec3(1.,.42,.06),RED=vec3(1.,.07,.05);
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1.,0.)),f.x),mix(h1(i+vec2(0.,1.)),h1(i+vec2(1.,1.)),f.x),f.y);}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
vec3 tone(vec3 c){c=max(c,0.);return clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.);}
float bar(float x,float a,float b,float s){return smoothstep(a-s,a+s,x)*(1.-smoothstep(b-s,b+s,x));}
vec3 rack(vec2 p,float dz,float s,out float gl){float W=1.18;float id=floor(p.x/W);float x=fract(p.x/W)*W;float y=p.y;float px=.0012*dz+.001;vec3 c=vec3(.014,.017,.026);gl=.25;
 float fr=bar(x,.045,W-.045,px)*bar(y,.09,2.32,px);float ins=bar(x,.12,W-.12,px)*bar(y,.17,2.24,px);c=mix(c,vec3(.050,.058,.082),fr);c=mix(c,vec3(.010,.012,.020),ins);
 float done=1.-smoothstep(-.05,.05,(id+.5)*W-Z);
 float U=.0862;float r=floor((y-.17)/U);float yy=fract((y-.17)/U)*U;float kk=h1(vec2(r,id*3.1+s));float ty=h1(vec2(r*.37+2.,id+s*5.));
 float un=bar(yy,.007,U-.007,px)*bar(x,.14,W-.14,px)*ins;float lv=smoothstep(.0,.03,yy)*(1.-smoothstep(.05,U,yy));vec3 un_c=vec3(.026,.030,.044)*(.7+.7*lv)*(.7+.6*kk);
 float lod=1.-smoothstep(5.,11.,dz);if(ty<.45){float g=smoothstep(.35,.65,abs(fract(x*62.)-.5)*2.);un_c*=mix(.7,mix(.45,1.35,g),lod);}else if(ty<.78){float q=fract((x-.14)/.112);un_c*=mix(1.,.55+.75*bar(q,.06,.94,.03),lod);un_c+=vec3(.02,.024,.034)*bar(q,.12,.30,.03)*bar(yy,.02,.066,.004)*lod;}else{vec2 g=fract(vec2(x*46.,yy*46.))-.5;un_c*=mix(.75,.35+smoothstep(.25,.36,length(g))*1.0,lod);}
 c=mix(c,un_c,un);
 float cx=floor((x-.16)/.030);float lx=fract((x-.16)/.030)-.5;float ly=(yy-.043)/.030;float led=smoothstep(.30+px*14.,.12,length(vec2(lx,ly)))*step(0.,cx)*step(cx,3.+floor(kk*9.))*un*step(.28,ty);
 float bl=h1(vec2(cx+r*17.,id*5.+s*3.));float fl=.35+.65*step(.45,fract(T*(1.+bl*5.)+bl*9.));float bad=step(.62,h1(vec2(cx*3.+r,id+s*11.)));vec3 lc=mix(mix(vec3(.25,.30,.45),mix(AMB,RED,step(.93,h1(vec2(cx*3.+r,id+s*11.)))),bad),mix(CYA,vec3(.12,1.,.62),step(.55,bl)),done);
 c+=lc*led*fl*(3.2+3.6*bad*(1.-done));
 float st=bar(x,W-.105,W-.085,px)*bar(y,.20,2.21,px);vec3 sc=mix(AMB*.55,mix(IND*1.3+.05,CYA,.55),done);float pul=mix(.45+.35*sin(T*2.2+id),.95,done);c+=sc*st*2.2*pul;gl=.35+.4*fr;
 c+=sc*.020*fr*exp(-abs(x-W+.095)*4.)*pul;return c;}
vec3 floorC(vec2 p,float dz){float px=.002*dz+.002;vec2 g=abs(fract(p/.6)-.5)*.6;float e=1.-smoothstep(.004,.008+px,.3-max(g.x,g.y));vec3 c=vec3(.020,.024,.036)*(.85+.3*h1(floor(p/.6)));c*=1.-.6*e;float vent=step(.72,h1(floor(p/.6)+7.))*step(abs(p.x),.6);vec2 h=fract(p*22.)-.5;c*=1.-.55*vent*(1.-smoothstep(.22,.30+px*8.,length(h)))*(1.-smoothstep(3.,8.,dz));return c;}
vec3 ceilC(vec2 p,float dz){vec3 c=vec3(.010,.012,.019);float x=abs(p.x);float tray=bar(x,.72,1.12,.01);c+=vec3(.018,.021,.03)*tray*(.6+.4*step(.5,fract(p.y*5.)));float li=bar(x,-.1,.055,.006+.002*dz)*bar(fract(p.y/2.36),.10,.90,.01);c+=vec3(.70,.82,1.)*li*2.6;return c;}
vec3 scene(vec3 ro,vec3 rd,out float t,out vec3 n,out float gl){float X=1.42,H=2.62;float tx=(sign(rd.x)*X-ro.x)/rd.x,ty=((rd.y>0.?H:0.)-ro.y)/rd.y;t=min(tx,ty);vec3 p=ro+rd*t;vec3 c;gl=0.;
 if(tx<ty){float s=rd.x>0.?1.:2.;c=rack(vec2(p.z,p.y),t,s,gl);n=vec3(-sign(rd.x),0.,0.);float li=.30+.9*exp(-pow(p.y-2.6,2.)*.9);c+=c*vec3(.7,.85,1.2)*li*1.2;if(p.y>2.36)c=vec3(.006,.008,.014);}
 else if(rd.y>0.){c=ceilC(vec2(p.x,p.z),t);n=vec3(0.,-1.,0.);}else{c=floorC(vec2(p.x,p.z),t);n=vec3(0.,1.,0.);gl=1.;}
 float zd=p.z-Z;vec3 sc=mix(IND,CYA,.6);c+=(c*9.+.012)*sc*exp(-abs(zd)*5.)*1.2;c+=sc*exp(-abs(zd)*70.)*1.6;return c;}
void main(){vec2 u=(gl_FragCoord.xy*2.-R)/R.y;vec3 ro=vec3(M.x*.34,1.34+M.y*.22+.015*sin(T*.8),T*.30);vec3 rd=normalize(vec3(u.x*.70,u.y*.70-.02,1.));rd.xz=rot(-M.x*.10)*rd.xz;rd.xy=rot(.012*sin(T*.3))*rd.xy;
 float t,gl,g2,t2;vec3 n,n2v;vec3 c=scene(ro,rd,t,n,gl);vec3 p=ro+rd*t;vec3 fg=vec3(.010,.016,.040)+IND*.012;
 if(gl>.9){float rn=(n2(p.xz*vec2(9.,9.))-.5)*.006;vec3 r=reflect(rd,normalize(n+vec3(rn,0.,rn)));vec3 q=scene(p+n*.002,r,t2,n2v,g2);q=mix(fg,q,exp(-(t+t2)*.085));float f=.16+.80*pow(1.-max(dot(-rd,n),0.),3.);c+=q*f;}
 else if(gl>.2){vec3 r=reflect(rd,n);vec3 q=scene(p+n*.002,r,t2,n2v,g2);c+=q*(.035+.45*pow(1.-max(dot(-rd,n),0.),4.))*gl;}
 float a=exp(-t*.085);c=mix(fg*1.6+vec3(.02,.05,.12)*smoothstep(8.,40.,t),c,a);
 float ts=(Z-ro.z)/rd.z;if(ts>0.&&ts<t){vec3 s=ro+rd*ts;vec3 sc=mix(IND,CYA,.55);vec2 g=abs(fract(s.xy*vec2(7.,7.))-.5);float gd=smoothstep(.46,.5,max(g.x,g.y));float edge=max(exp(-abs(abs(s.x)-1.42)*14.),max(exp(-abs(s.y)*14.),exp(-abs(s.y-2.62)*14.)));float ln=exp(-abs(s.y-1.3-1.2*sin(T*1.7))*26.);c+=sc*(.055+.10*gd+.55*edge+.55*ln)*exp(-ts*.06)*(.7+.3*n2(s.xy*3.+T));}
 for(int i=0;i<10;i++){float z=.5+float(i)*.75+h1(gl_FragCoord.xy)*.75;if(z>t)break;vec3 s=ro+rd*z;float lz=abs(s.z-Z);c+=mix(IND,CYA,.5)*.030*exp(-lz*1.7);c+=vec3(.5,.65,1.)*.0032*exp(-abs(s.x)*2.5)*s.y;}
 c=tone(c*1.15);c=pow(c,vec3(.4545));c=mix(c,c*c*(3.-2.*c),.72);vec2 v=gl_FragCoord.xy/R;c*=.72+.28*pow(16.*v.x*v.y*(1.-v.x)*(1.-v.y),.3);c+=(h1(gl_FragCoord.xy+fract(T))-.5)/100.;gl_FragColor=vec4(c,1.);}`;
