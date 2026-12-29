#define SCALE 1.94
#define MAXSTEPS 105
#define STEP .92
#define GRAIN .021
void camera(inout vec3 ro,inout vec3 rd){
 ro.xy=spin(.45)*ro.xy;rd.xy=spin(.45)*rd.xy;
 ro.yz=spin(.96+.12*sin(t))*ro.yz;rd.yz=spin(.96+.12*sin(t))*rd.yz;
}
vec3 frame(vec3 p,int i){
 if(preset==1){
  p.xy=spin(.32*sin(t*2.+float(i)*2.))*p.xy;
  p.xz=spin(float(i+1)*t)*p.xz;return p;
 }
 if(preset==2){p.xy=spin(float(i)*pi/3.)*p.xy;
  p.yz=spin(-.52+.13*cos(t))*p.yz;p.xz=spin(t*(i==1?-1.:1.))*p.xz;return p;
 }
 if(preset==3){
  p.xy=spin(t+float(i)*1.0472)*p.xy;
  p.yz=spin(-.33+.22*cos(3.*t+float(i)))*p.yz;
  p.xz=spin(t*(i==1?3.:-2.))*p.xz;return p;
 }
 if(i==0){p.xz=spin(t)*p.xz;}
 if(i==1){p.xy=spin(.94+.68*sin(t))*p.xy;p.xz=spin(-t)*p.xz;}
 if(i==2){p.yz=spin(-1.1+.78*cos(t))*p.yz;p.xz=spin(2.*t)*p.xz;}
 return p;
}
vec2 scene(vec3 p){
 float d0=length(p)-.425;
 if(preset==1){
  d0=length(p)-.27;
  for(int j=0;j<3;j++){
   float a=2.*t+float(j)*tau/3.;
   vec3 q=vec3(cos(a)*.302,sin(a)*.302,.14*cos(2.*a-t));
   d0=mixD(d0,length(p-q)-.167,.185);
  }
 }
 if(preset==2)d0=box(p,vec3(.203))-.086;
 if(preset==3)d0=tube(p,vec2(.311,.106));
 vec2 h=vec2(d0,4.);
 for(int i=0;i<3;i++){
 vec3 q=frame(p,i);
 float r=1.25-float(i)*.293;
 
 float d=ring(q,r,.069,.115)-.016;
 float f=ring(q,r,.084,.027)-.006;
 float g=ring(q,r,.035,.135)-.006;
 h=nearD(h,vec2(d,float(i)+1.));
 h=nearD(h,vec2(f,float(i)+5.));
 h=nearD(h,vec2(g,float(i)+8.));
 }
 return h;
}
vec3 background(vec2 uv){
vec3 bg=mix(vec3(.036,.045,.059),vec3(.225,.251,.268),smoothstep(-1.2,1.65,uv.y-.51*uv.x));
if(layers.x<.5)return vec3(.062,.066,.084);
 bg-=.052*exp(-sq((uv.y+.777)*17.)-sq(uv.x*2.55));
 vec2 samplePos=uv*12.+vec2(.12*sin(t+uv.y*2.),.18*cos(t-uv.x));
 vec2 cell=floor(samplePos);
 float dotSize=rnd(cell);
 vec2 sparkle=vec2(rnd(cell.yx+3.3),rnd(cell+41.63))*.68+.16;
 bg+=vec3(.11,.117,.14)*step(.75,dotSize)*exp(-length(fract(samplePos)-sparkle)*39.)*smoothstep(.65,.96,length(uv));
 return bg;
}
float occlusion(vec3,vec3);
float shadow(vec3,vec3);
vec3 shade(vec3 p,vec3 n,vec3 rd,float id){
 float ao=occlusion(p,n);
 vec3 ref=reflect(rd,n);
 vec3 key=normalize(vec3(.52,1.,-.75));
 float l=sat(dot(n,key))*.75+.16;
 vec3 mat=vec3(.245,.28,.317);float b=.12;
 if(id==4.){
  float f=pow(1.-sat(dot(-rd,n)),3.);
  vec3 body=vec3(.97,.082,.003)*(.23+l+.85*f);
  body+=studio(ref,.01)*vec3(.47,.18,.055);
  body+=vec3(.93,.10,.01)*pow(sat(sin(126.*p.y)),16.)*.38;
  if(preset==1)body=vec3(.02,.18,.29)*(.32+l+f)+studio(ref,.015)*vec3(.38,.64,.94);
  if(preset==2)body=vec3(.54,.28,.06)*(.62+l+f)+studio(ref,.04)*vec3(.8,.48,.12);
  if(preset==3)body=vec3(.72,.066,.52)*(.64+l+f)+studio(ref,.014)*vec3(.82,.44,.97);
  return film(body*ao);
 }
 int i=int(mod(id-1.,3.));
 if(id>4.) i=int(mod(id-5.,3.));
 vec3 q=frame(p,i);
 float a=atan(q.x,q.z);
 float r=length(q.xz)-(1.25-float(i)*.293);
 float ringLine=abs(q.y);
 float f=rnd(vec2(floor(r*1160.),floor(ringLine*990.)));
 if(id>4.5&&id<7.5){mat=vec3(.055,.067,.081);
 float teeth=pow(sat(.5+.5*cos(160.*a)),3.);
 mat*=.36+teeth*1.6;
 b=.07;
 }
 if(id>7.5){
 mat=vec3(.038,.049,.06);
 float tick=abs(fract(a*80./tau+.5)-.5);
 float major=abs(fract(a*10./tau+.5)-.5);
 if(tick<.067&&(r>-.004||major<.011))mat=vec3(.64,.66,.63);
 if(major<.011&&r<-.004)mat=vec3(1.,.16,.01);
 if(abs(a)<.066)mat=vec3(.93,.15,.008);
 b=.15;
 }
 if(id==2.)mat=vec3(.75,.36,.106);
 if(id==3.)mat=vec3(.47,.52,.59);
 if(preset==1 && id==2.)mat=vec3(.203,.459,.59);
 if(preset==2 && id==1.)mat=vec3(.61,.45,.29);
 if(preset==3 && id==2.)mat=vec3(.37,.204,.484);
 float glint=pow(sat(dot(ref,key)),9.);
 float s=shadow(p+n*.004,key);
 vec3 env=studio(ref,b)*.58+vec3(l*.39+.093);
 vec3 color=mat*(env*(.4+.6*s)+glint*.41)*(.88+.23*f);
 color+=vec3(1.,.145,.008)*.62*pow(sat(dot(n,-normalize(p))),4.)*exp(-2.6*(length(p)-.45));
 if(id>7.5&&abs(a)<.066)color+=vec3(.72,.078,.0);
 return film(color*ao*ao);
}
vec3 finishColor(vec3 c,vec2 uv,vec3 ro,vec3 rd,float z){
 if(layers.z<.5)return c;
 float r=length(uv),a=fract(atan(uv.x,uv.y)/tau+1.);
 float w=2./min(size.x,size.y);
 float line=1.-smoothstep(.0016,.0016+w,abs(r-.843));
 vec3 accent=preset==1?vec3(.44,.84,.98):preset==2?vec3(.98,.75,.32):preset==3?vec3(.89,.51,.98):vec3(1.,.51,.19);
 float dotD=length(uv-.843*vec2(sin(tau*amount),cos(tau*amount)));
 c=mix(c,a<amount?accent:c+.19,line);
 c+=.42*accent*exp(-dotD*59.);
 c=mix(c,vec3(1.),1.-smoothstep(.009,.009+w,dotD));
 return c;
}
