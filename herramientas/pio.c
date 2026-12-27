#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
typedef struct{float x,y,z;}V;
static V v(float a,float b,float c){V r={a,b,c};return r;}
static V add(V a,V b){return v(a.x+b.x,a.y+b.y,a.z+b.z);}static V sub(V a,V b){return v(a.x-b.x,a.y-b.y,a.z-b.z);}static V mul(V a,float k){return v(a.x*k,a.y*k,a.z*k);}
static float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}static float len(V a){return sqrtf(dot(a,a));}static V nor(V a){return mul(a,1/len(a));}
static V mixv(V a,V b,float t){return add(mul(a,1-t),mul(b,t));}
static float cl(float x,float a,float b){return x<a?a:x>b?b:x;}static float ss(float a,float b,float x){x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x);}
static V hex(int h){V c=v((h>>16&255)/255.f,(h>>8&255)/255.f,(h&255)/255.f);return v(powf(c.x,2.2f),powf(c.y,2.2f),powf(c.z,2.2f));}
static float ell(V p,V r){float a=len(v(p.x/r.x,p.y/r.y,p.z/r.z)),b=len(v(p.x/(r.x*r.x),p.y/(r.y*r.y),p.z/(r.z*r.z)));return b<1e-6?-r.x:a*(a-1)/b;}
static float cap(V p,V a,V b,float r0,float r1){V pa=sub(p,a),ba=sub(b,a);float h=cl(dot(pa,ba)/dot(ba,ba),0,1);return len(sub(pa,mul(ba,h)))-(r0+(r1-r0)*h);}
static V rx(V p,float a){float c=cosf(a),s=sinf(a);return v(p.x,p.y*c-p.z*s,p.y*s+p.z*c);}static V ry(V p,float a){float c=cosf(a),s=sinf(a);return v(p.x*c+p.z*s,p.y,-p.x*s+p.z*c);}static V rz(V p,float a){float c=cosf(a),s=sinf(a);return v(p.x*c-p.y*s,p.x*s+p.y*c,p.z);}
static float ALA,VUE;static int GUI;
static float smn(float a,float b,float k,float*w){float h=cl(.5f+.5f*(b-a)/k,0,1);*w=1-h;return b+(a-b)*h-k*h*(1-h);}
/* pintura del cuerpo: todo sobre una misma superficie */
static V pinta(V p){
  V am=hex(0xffcf2e),ma=hex(0x9a5b32),bl=hex(0xfff8ea),an=hex(0x4a2a1c);
  V q=p;float back=ss(-.02f,.05f,-(q.z)+.04f+.55f*(q.y-.05f)*(q.y<.45f)+ .10f*fabsf(q.x)-.13f);V c=mixv(am,ma,back);
  float y=q.y,az=atan2f(fabsf(q.x),q.z);/* 0 adelante, pi atras */
  float cab=ss(-1.f+1.345f,.385f,y-.05f*cosf(az));/* cabeza */ if(cab>0){
    float base=.40f+.05f*cosf(az);V h=bl;/* garganta blanca */
    float l0=.600f-.05f*az*az*.25f,l1=.795f-.035f*az;/* antifaz */ float nuca=ss(2.0f,2.35f,az);
    float gar=ss(1.35f,1.55f,az);h=mixv(bl,ma,gar);
    h=mixv(h,an,ss(l0-.012f,l0+.012f,y)*(1-ss(l1-.012f,l1+.012f,y))*1.f);
    float ce=ss(l1-.012f,l1+.012f,y);float l2=l1+.115f-.02f*az;h=mixv(h,mixv(bl,ma,nuca),ce);
    float co=ss(l2-.012f,l2+.012f,y);h=mixv(h,an,co);
    float cr=ss(.03f,-.0f,len(v(q.x/1.0f,0,(q.z-.02f)*.62f))-.13f)*ss(.95f,1.0f,y);h=mixv(h,am,cr);(void)base;
    c=mixv(c,h,cab);}
  return c;}
static float mapa(V p,V*col){
  float w;V c;float b=ell(sub(p,v(0,.02f,-.02f)),v(.555f,.49f,.56f)),h=ell(sub(p,v(0,.62f,.07f)),v(.535f,.475f,.505f));float d=smn(b,h,.26f,&w);if(col)c=pinta(p);
  /* cola, sale del cuerpo */ {V q=rx(sub(p,v(0,-.10f,-.50f)),-.42f+VUE*.25f);float t=ell(sub(q,v(0,0,-.30f)),v(.20f,.065f,.40f));d=smn(d,t,.16f,&w);if(col)c=mixv(c,hex(0x7d4526),ss(.3f,.7f,w));}
  /* alas */ {V q=p;q.x=fabsf(q.x);V o=v(.46f,.16f,-.02f);q=sub(q,o);float t;if(VUE<.5f){q=rz(q,.20f);q=rx(q,.42f);t=ell(sub(q,v(.05f,-.10f,-.10f)),v(.115f,.25f,.36f));for(int i=0;i<3;i++){float ww;t=smn(t,ell(sub(q,v(.045f,-.03f-.105f*i,-.40f+.075f*i)),v(.075f,.075f,.23f)),.03f,&ww);}}else{q=rz(q,-ALA);q=ry(q,.18f);float cu=q.x*q.x*.16f;q.y+=cu;t=ell(sub(q,v(.32f,0,.0f)),v(.44f,.085f,.24f));for(int i=0;i<4;i++){float an=-.10f-.36f*i;V u=sub(q,v(.50f-.13f*i,0,-.05f-.035f*i));u=ry(u,an);float ww;t=smn(t,ell(sub(u,v(.27f-.03f*i,0,0)),v(.33f-.035f*i,.05f,.095f)),.035f,&ww);}t*=.8f;}
    d=smn(d,t,VUE<.5f?.035f:.12f,&w);if(col){V a=hex(0xa8653a),e=hex(0x6d3a20);float g=VUE<.5f?ss(-.26f,-.42f,q.z+.25f*q.y):ss(.50f,.72f,q.x-q.z*.9f);a=mixv(a,e,g);c=mixv(c,a,ss(.35f,.65f,w));}}
  /* copete */ {float t=fminf(cap(p,v(0,1.02f,.04f),v(0,1.22f,-.13f),.085f,.032f),cap(p,v(0,1.00f,-.10f),v(0,1.13f,-.30f),.075f,.03f));d=smn(d,t,.09f,&w);if(col)c=mixv(c,hex(0xffc21f),ss(.35f,.7f,w)*ss(1.03f,1.08f,p.y+.25f*(-p.z)*(p.z<0)));}
  /* pico */ {V q=sub(p,v(0,.575f,.52f));float t=cap(q,v(0,0,0),v(0,-.045f,.265f),.118f,.024f);d=smn(d,t,.035f,&w);if(col){V k=hex(0x3b3436);k=mixv(k,hex(0x1d1719),ss(.012f,0,fabsf(q.y+.03f+q.z*.12f)-.006f));c=mixv(c,k,ss(.3f,.6f,w));}}
  /* patas */ if(VUE<.5f)for(int s=-1;s<=1;s+=2){float t=cap(p,v(s*.19f,-.44f,.06f),v(s*.19f,-.63f,.08f),.045f,.04f);for(int i=-1;i<=1;i++){float u=cap(p,v(s*.19f,-.635f,.08f),v(s*.19f+i*.085f,-.65f,.215f-abs(i)*.03f),.042f,.036f);t=fminf(t,u);}if(t<d){d=t;if(col)c=hex(0x4a3c3c);}}
  else for(int s=-1;s<=1;s+=2){float t=cap(p,v(s*.16f,-.42f,-.10f),v(s*.16f,-.52f,-.30f),.05f,.04f);if(t<d){d=t;if(col)c=hex(0x4a3c3c);}}
  /* ojos: apoyados en la cara */ if(1){V q=p;q.x=fabsf(q.x);V e=v(.272f,.700f,.468f);V qq=sub(q,e);if(col&&d<.02f){float g=len(qq);if(!GUI){float in=ss(.142f,.130f,g);c=mixv(c,hex(0xfff8ea),ss(.172f,.162f,g));c=mixv(c,hex(0x140b0a),in);}else{V u=v(cosf(.5f),0,-sinf(.5f));float ex=qq.x*u.x+qq.z*u.z,ey=qq.y+.02f;float f=fabsf(ey-.055f+ex*ex*4.2f);c=mixv(c,hex(0xfff8ea),ss(.030f,.018f,f)*ss(.125f,.112f,fabsf(ex))*ss(.24f,.2f,g));}}}
  if(col)*col=c;return d;}
int main(int n,char**a){int S=atoi(a[1]);ALA=atof(a[2]);VUE=atof(a[3]);GUI=atoi(a[4]);float yaw=atof(a[5]),pit=.20f,Z=3.02f;V F=v(0,0,-1),L=nor(v(-.45f,.85f,.62f));
 float*D=malloc(S*S*4);V*C=malloc(S*S*sizeof(V)),*N=malloc(S*S*sizeof(V));
 #define CAM(p) ry(rx(p,pit),yaw)
 V dir=CAM(F),l=L;l=CAM(l);V vis=mul(dir,-1);
 V brillo[2]; 
 for(int j=0;j<S;j++)for(int i=0;i<S;i++){float x=(i+.5f)/S-.5f,y=.5f-(j+.5f)/S;V o=add(CAM(v(x*Z,y*Z,3)),v(0,.26f,0));float t=0;int ok=0;for(int k=0;k<140&&t<6;k++){float d=mapa(add(o,mul(dir,t)),0);if(d<.0012f){ok=1;break;}t+=d*.7f;}
  int q=j*S+i;D[q]=ok?t:99;if(!ok)continue;V p=add(o,mul(dir,t)),c;mapa(p,&c);float e=.004f;V nn=nor(v(mapa(add(p,v(e,0,0)),0)-mapa(sub(p,v(e,0,0)),0),mapa(add(p,v(0,e,0)),0)-mapa(sub(p,v(0,e,0)),0),mapa(add(p,v(0,0,e)),0)-mapa(sub(p,v(0,0,e)),0)));N[q]=nn;
  float nl=dot(nn,l);float ao=1;for(int k=1;k<=4;k++){float h=.05f*k;ao-=(h-mapa(add(p,mul(nn,h)),0))*.55f/k;}ao=cl(ao,.45f,1);
  float luz=ss(-.10f,.22f,nl)*.8f+ss(.35f,.95f,nl)*.2f;V som=v(c.x*.68f,c.y*.50f,c.z*.46f);V r=mixv(som,mul(c,1.04f),luz*(.35f+.65f*ao));
  float ri=powf(1-cl(dot(nn,vis),0,1),3)*ss(.1f,.6f,nn.y);r=add(r,mul(v(1,.93f,.75f),ri*.16f));V hh=nor(add(l,vis));r=add(r,mul(v(1,1,.95f),powf(cl(dot(nn,hh),0,1),38)*.10f));
  if(!GUI){V qv=p;for(int s=-1;s<=1;s+=2){V g=sub(p,v(s*.272f,.700f,.468f));V u=CAM(v(1,0,0)),w=CAM(v(0,1,0));float gx=dot(g,u),gy=dot(g,w);if(len(g)<.135f){float k=ss(.050f,.040f,sqrtf((gx+.036f)*(gx+.036f)+(gy-.046f)*(gy-.046f)));k=fmaxf(k,.75f*ss(.024f,.016f,sqrtf((gx-.036f)*(gx-.036f)+(gy+.040f)*(gy+.040f))));r=mixv(r,v(1,1,1),k);}}(void)qv;}
  C[q]=r;}
 /* contorno: silueta por afuera y, más fina, donde una parte pasa por delante de otra */
 int R=S*.0115f;unsigned char*O=malloc(S*S*4);V K=hex(0x3a2219);
 for(int j=0;j<S;j++)for(int i=0;i<S;i++){int q=j*S+i;V c=C[q];int al=0;if(D[q]<90){al=255;float m=0;int r=R*.55f;for(int y=-r;y<=r;y++)for(int x=-r;x<=r;x++){if(x*x+y*y>r*r)continue;int I=i+x,J=j+y;if(I<0||J<0||I>=S||J>=S)continue;float u=D[J*S+I];if(u<90&&D[q]-u>.16f)m=1;}if(m)c=K;}
  else{for(int y=-R;y<=R&&!al;y++)for(int x=-R;x<=R;x++){if(x*x+y*y>R*R)continue;int I=i+x,J=j+y;if(I<0||J<0||I>=S||J>=S)continue;if(D[J*S+I]<90){al=255;break;}}c=K;}
  float g[3]={c.x,c.y,c.z};for(int k=0;k<3;k++)O[q*4+k]=al?255*powf(cl(g[k],0,1),1/2.2f)+.5f:0;O[q*4+3]=al;}
 fwrite(O,1,S*S*4,stdout);return 0;}
