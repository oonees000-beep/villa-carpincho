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
/* Los ocho animales de CapiBlast: cada bloque es una sola forma (cubo blando) con orejas, hocico y colores fundidos.  bloques ANIMAL CARA TAMAÑO > rgba */
static float smn(float a,float b,float k,float*w){float h=cl(.5f+.5f*(b-a)/k,0,1);*w=1-h;return b+(a-b)*h-k*h*(1-h);}
static int A,M;static const float HX=.481f,HY=.438f,HZ=.31f;
static float caja(V p,float x,float y,float z,float r){V q=v(fabsf(p.x)-x+r,fabsf(p.y)-y+r,fabsf(p.z)-z+r);float a=len(v(fmaxf(q.x,0),fmaxf(q.y,0),fmaxf(q.z,0)));return a+fminf(fmaxf(q.x,fmaxf(q.y,q.z)),0)-r;}
static float man(float x,float y,float a,float b,float s){float d=sqrtf(x*x/(a*a)+y*y/(b*b));return ss(1+s,1-s,d);}/* mancha ovalada de borde suave */
static void pega(float*d,V*c,int col,float t,float k,V nc,float a,float b){float w;*d=smn(*d,t,k,&w);if(col)*c=mixv(*c,nc,ss(a,b,w));}
/* dónde van los ojos de cada uno: separación, alto, tamaño */
static const float OJ[8][3]={{.270f,.135f,.082f},{.225f,.085f,.090f},{.235f,.375f,.088f},{.265f,.095f,.082f},{.235f,.105f,.084f},{.180f,.085f,.080f},{.200f,.080f,.098f},{.215f,.060f,.078f}};
static float mapa(V p,V*col){V c=v(0,0,0);int C=col!=0;float ax=fabsf(p.x);V s=v(ax,p.y,p.z);float fr=ss(.12f,.26f,p.z);
  float d=caja(p,HX,HY,HZ,.165f);d-=.012f*(1-cl(p.x*p.x*3.f+p.y*p.y*3.f,0,1));
  if(A==0){if(C){c=hex(0xc58249);c=mixv(c,hex(0xd99a60),ss(.0f,.42f,p.y)*.6f);}
    pega(&d,&c,C,ell(sub(s,v(.315f,.415f,.02f)),v(.115f,.115f,.085f)),.06f,hex(0xb5723c),.4f,.8f);if(C)c=mixv(c,hex(0x7a4526),man(ax-.315f,p.y-.440f,.058f,.058f,.25f)*ss(.05f,.09f,p.z));
    pega(&d,&c,C,ell(sub(p,v(0,-.165f,.255f)),v(.275f,.185f,.170f)),.10f,hex(0x85502f),.30f,.62f);if(C)c=mixv(c,hex(0xa86a40),man(p.x,p.y+.045f,.16f,.05f,.8f)*fr*.6f);}
  if(A==1){if(C)c=mixv(hex(0xffc41f),hex(0xffdc4f),ss(-.3f,.35f,p.y));
    for(int i=-1;i<=1;i++)pega(&d,&c,C,cap(p,v(i*.035f,.40f,.04f),v(i*.095f,.525f-.03f*abs(i),.02f),.045f,.022f),.05f,hex(0xffa81c),.4f,.8f);
    pega(&d,&c,C,ell(sub(p,v(0,-.055f,.33f)),v(.118f,M==4?.062f:.055f,.125f)),.022f,hex(0xff9426),.35f,.65f);}
  if(A==2){if(C)c=mixv(hex(0x57b534),hex(0x7dd64e),ss(-.35f,.4f,p.y));
    pega(&d,&c,C,ell(sub(s,v(.235f,.365f,.12f)),v(.165f,.165f,.165f)),.10f,hex(0x7dd64e),.2f,.9f);if(C)c=mixv(c,hex(0xdcf6a6),man(p.x,p.y+.42f,.36f,.21f,.10f)*fr);}
  if(A==3){if(C)c=mixv(hex(0xff8db0),hex(0xffb0c8),ss(-.3f,.4f,p.y));
    {V q=sub(s,v(.335f,.445f,.08f));q=rz(q,.62f);q=rx(q,-.35f);pega(&d,&c,C,ell(q,v(.118f,.165f,.060f)),.055f,hex(0xf7779e),.35f,.8f);}
    pega(&d,&c,C,ell(sub(p,v(0,-.075f,.30f)),v(.165f,.120f,.125f)),.045f,hex(0xf8769c),.3f,.75f);if(C)c=mixv(c,hex(0xa83a60),man(ax-.058f,p.y+.070f,.027f,.046f,.14f)*ss(.36f,.39f,p.z));}
  if(A==4){if(C){c=mixv(hex(0xff8a24),hex(0xffa945),ss(-.3f,.35f,p.y));}
    pega(&d,&c,C,ell(sub(s,v(.315f,.415f,.02f)),v(.120f,.120f,.085f)),.06f,hex(0xf57f1d),.4f,.8f);if(C)c=mixv(c,hex(0xfff0d8),man(ax-.315f,p.y-.440f,.062f,.062f,.22f)*ss(.05f,.09f,p.z));
    pega(&d,&c,C,ell(sub(s,v(.085f,-.150f,.27f)),v(.150f,.118f,.115f)),.055f,hex(0xfff3e0),.25f,.60f);pega(&d,&c,C,ell(sub(p,v(0,-.075f,.375f)),v(.056f,.038f,.040f)),.02f,hex(0xef5570),.35f,.7f);
    if(C){V n=hex(0x4a2616);float t=0;t=fmaxf(t,ss(.004f,-.004f,ax-.034f*ss(.13f,.36f,p.y))*ss(.15f,.17f,p.y));{float u=fabsf(ax-.120f)-.026f*ss(.22f,.38f,p.y);t=fmaxf(t,ss(.004f,-.004f,u)*ss(.235f,.25f,p.y));}
      for(int i=0;i<2;i++){float y=p.y+.02f+.125f*i-.22f*(ax-.40f),u=fabsf(y)-.030f*ss(.315f,.46f,ax);t=fmaxf(t,ss(.004f,-.004f,u)*ss(.31f,.33f,ax));}c=mixv(c,n,t*(p.z>-.1f));}}
  if(A==5){if(C){c=mixv(hex(0x3673dc),hex(0x5b9bfa),ss(-.35f,.4f,p.y));float b=fmaxf(man(ax-.170f,p.y-.045f,.215f,.245f,.05f),fmaxf(man(p.x,p.y+.32f,.36f,.36f,.05f),man(p.x,p.y+.10f,.33f,.14f,.10f)));c=mixv(c,hex(0xfffaf2),b*fr);}
    pega(&d,&c,C,cap(p,v(0,.40f,.02f),v(.045f,.515f,.0f),.05f,.022f),.06f,hex(0x3673dc),.4f,.8f);pega(&d,&c,C,ell(sub(p,v(0,-.055f,.33f)),v(.100f,.050f,.115f)),.022f,hex(0xffa326),.35f,.65f);}
  if(A==6){float w;d=caja(sub(p,v(0,.03f,0)),HX,HY-.03f,HZ,.235f);if(C)c=mixv(hex(0x9a5ce6),hex(0xbf8cff),ss(-.3f,.4f,p.y));
    for(int i=0;i<5;i++){float x=-.368f+.184f*i;pega(&d,&c,C,ell(sub(p,v(x,-.345f,.10f)),v(.103f,.105f,.225f)),.045f,hex(0x9352df),.45f,.95f);if(C)c=mixv(c,hex(0xe9d3ff),man(p.x-x,p.y+.365f,.036f,.036f,.2f)*ss(.24f,.29f,p.z));}(void)w;
    if(C)c=mixv(c,hex(0xdcbcff),fmaxf(man(p.x-.30f,p.y-.285f,.052f,.044f,.2f),fmaxf(man(p.x-.375f,p.y-.185f,.030f,.026f,.2f),man(p.x+.335f,p.y-.265f,.038f,.032f,.2f)))*fr);}
  if(A==7){if(C)c=mixv(hex(0xe9e2ee),hex(0xffffff),ss(-.35f,.2f,p.y));
    pega(&d,&c,C,ell(sub(s,v(.320f,.415f,.02f)),v(.128f,.122f,.09f)),.05f,hex(0x3d3545),.35f,.7f);if(C){float a=.5f,x=ax-.222f,y=p.y-.050f,X=x*cosf(a)-y*sinf(a),Y=x*sinf(a)+y*cosf(a);(void)Y;c=mixv(c,hex(0x3d3545),man(x*cosf(a)+y*sinf(a),-x*sinf(a)+y*cosf(a),.122f,.158f,.05f)*fr);(void)X;}
    pega(&d,&c,C,ell(sub(p,v(0,-.090f,.320f)),v(.056f,.036f,.045f)),.02f,hex(0x2b2330),.35f,.65f);}
  if(C){/* cachetes, fundidos en la piel */static const float CH[8][2]={{.395f,-.075f},{.345f,-.085f},{.350f,-.045f},{.370f,-.085f},{.0f,0},{.330f,-.105f},{.355f,-.070f},{.360f,-.140f}};if(CH[A][0]>0)c=mixv(c,A==1?hex(0xff9350):hex(0xff7d92),man(ax-CH[A][0],p.y-CH[A][1],.078f,.050f,.55f)*fr*.85f);*col=c;}
  return d;}
static float arco(float x,float y,float w,float h,float g){/* trazo curvo: ancho, flecha, grosor */float m=9,ax=-w,ay=0;for(int i=1;i<=18;i++){float u=-1+i/9.f,bx=u*w,by=h*(1-u*u),dx=bx-ax,dy=by-ay,t=cl(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy),0,1),ex=x-ax-dx*t,ey=y-ay-dy*t;m=fminf(m,ex*ex+ey*ey);ax=bx;ay=by;}return ss(g+.004f,g-.004f,sqrtf(m));}
/* ojos y boca: dibujados sobre la superficie, sin sombra */
static V gesto(V p,V r){if(p.z<.06f)return r;V n=hex(0x24130e),b=v(1,1,1);const float*o=OJ[A];float t=o[2]*(A==2||A==6?1.06f:1.24f);
  for(int s=-1;s<=1;s+=2){float x=p.x-s*o[0],y=p.y-o[1];V tr=(A==7&&(M==3||M==4))?b:n;
    if(M==3){r=mixv(r,tr,arco(x,y+.02f,t*.95f,-.045f,.0165f));continue;}if(M==4){r=mixv(r,tr,arco(x,y+.035f,t*.98f,.082f,.0185f));continue;}
    float dx=(M==1?-1:M==2?1:0)*t*.26f,dy=M==5?-.012f:0;if(A==2||A==6){r=mixv(r,n,man(x,y,t*1.36f+.016f,t*1.40f+.016f,.05f));r=mixv(r,b,man(x,y,t*1.36f,t*1.40f,.04f));dx*=1.5f;}else if(A==7)r=mixv(r,b,man(x,y,t*1.02f,t*1.16f,.06f));
    float e=A==7?.80f:1;r=mixv(r,n,man(x-dx,y-dy,t*.90f*e,t*1.08f*e,.045f));r=mixv(r,mixv(n,hex(0x8a4a2c),.75f),man(x-dx,y-dy+t*.42f*e,t*.55f*e,t*.42f*e,.75f)*.8f);r=mixv(r,b,man(x-dx+t*.27f*e,y-dy-t*.42f*e,t*.33f*e,t*.36f*e,.12f));r=mixv(r,b,.9f*man(x-dx-t*.36f*e,y-dy+t*.42f*e,t*.15f*e,t*.16f*e,.2f));
    if(M==5){float a=s*.32f,X=x*cosf(a)+(y-t*1.75f)*sinf(a),Y=-x*sinf(a)+(y-t*1.75f)*cosf(a);if(A!=2)r=mixv(r,A==7?hex(0x3d3545):n,arco(X,Y,t*.85f,.012f,.0145f));}}
  static const float BO[8][2]={{-.235f,.075f},{0,0},{-.075f,.175f},{-.255f,.066f},{-.180f,.070f},{0,0},{-.110f,.075f},{-.165f,.064f}};float w=BO[A][1],y0=BO[A][0];
  if(A==1||A==5){float ww=A==1?.112f:.094f;if(M==4){float in=man(p.x,p.y+.118f,ww*.80f,.066f,.07f)*ss(-.066f,-.078f,p.y);r=mixv(r,n,man(p.x,p.y+.118f,ww*.80f+.015f,.081f,.06f)*ss(-.058f,-.070f,p.y));r=mixv(r,hex(0x9c2436),in);r=mixv(r,hex(0xff7f93),in*man(p.x,p.y+.170f,.05f,.034f,.12f));}else r=mixv(r,mixv(n,hex(0xb4510c),.45f),arco(p.x,p.y+(M==5?.076f:.062f),ww*.78f,M==5?.020f:-.016f,.0085f));return r;}
  if(M==4){float W=w*(A==2?.95f:1.05f),H=A==2?.125f:.098f,y=p.y-y0-.018f;float f=ss(.004f,-.004f,y)*man(p.x,y,W,H,.05f),g=ss(.018f,.010f,y)*man(p.x,y,W+.016f,H+.016f,.05f);r=mixv(r,n,g);r=mixv(r,hex(0x9c2436),f);r=mixv(r,hex(0xff7f93),f*man(p.x,y+H*.95f,W*.62f,H*.48f,.10f));}
  else if(M==5)r=mixv(r,n,arco(p.x,p.y-y0+.035f,w*.72f,.048f,.0125f));
  else if(A==2||A==6)r=mixv(r,n,arco(p.x,p.y-y0+.0f,w,-.062f*(A==2?1:.75f),.0135f));
  else{float x=fabsf(p.x)-w*.5f;r=mixv(r,n,arco(x,p.y-y0,w*.5f,-.034f,.0118f));}
  if(A==2){r=mixv(r,mixv(n,hex(0x3c8a22),.4f),man(fabsf(p.x)-.040f,p.y-.055f,.012f,.016f,.2f));}
  if(A==0)r=mixv(r,n,man(fabsf(p.x)-.085f,p.y+.075f,.030f,.021f,.12f));
  if(M==5&&A!=2){float x=p.x-o[0]-t*.75f,y=p.y-o[1]+t*1.45f;float k=ss(.05f,-.02f,y);float W=.024f*(.35f+.65f*k);r=mixv(r,n,man(x,y,W+.010f,.052f,.08f));r=mixv(r,hex(0x7fd4ff),man(x,y,W,.041f,.08f));r=mixv(r,b,man(x+.006f,y+.012f,.006f,.012f,.3f));}
  return r;}
int main(int n,char**a){A=atoi(a[1]);M=atoi(a[2]);int S=atoi(a[3]);float pit=-.33f,Z=1.4f;V L=nor(v(-.42f,.80f,.70f)),dir=rx(v(0,0,-1),pit),vis=mul(dir,-1);
 float*D=malloc(S*S*4);V*C=malloc(S*S*sizeof(V));
 #pragma omp parallel for schedule(dynamic,8)
 for(int j=0;j<S;j++)for(int i=0;i<S;i++){float x=(i+.5f)/S-.5f,y=.5f-(j+.5f)/S;V o=rx(v(x*Z,y*Z,2),pit);float t=0;int ok=0;for(int k=0;k<130&&t<4;k++){float d=mapa(add(o,mul(dir,t)),0);if(d<.0007f){ok=1;break;}t+=d*.75f;}
  int q=j*S+i;D[q]=ok?t:99;if(!ok)continue;V p=add(o,mul(dir,t)),c;mapa(p,&c);float e=.003f;V nn=nor(v(mapa(add(p,v(e,0,0)),0)-mapa(sub(p,v(e,0,0)),0),mapa(add(p,v(0,e,0)),0)-mapa(sub(p,v(0,e,0)),0),mapa(add(p,v(0,0,e)),0)-mapa(sub(p,v(0,0,e)),0)));
  float nl=dot(nn,L),ao=1;for(int k=1;k<=4;k++){float h=.032f*k;ao-=(h-mapa(add(p,mul(nn,h)),0))*.75f/k;}ao=cl(ao,.4f,1);
  float so=1;for(float u=.03f;u<.7f;){float h=mapa(add(p,mul(L,u)),0);so=fminf(so,9*h/u);if(h<.001f)break;u+=cl(h,.015f,.08f);}so=ss(0,1,cl(so,0,1));
  float luz=(ss(-.10f,.30f,nl)*.72f+ss(.35f,.98f,nl)*.28f)*(.35f+.65f*so);V som=v(c.x*.60f,c.y*.44f,c.z*.46f),r=mixv(som,mul(c,1.10f),luz*(.30f+.70f*ao));
  float ri=powf(1-cl(dot(nn,vis),0,1),2.6f)*ss(.0f,.7f,nn.y);r=add(r,mul(v(1,.95f,.82f),ri*.30f));V hh=nor(add(L,vis));r=add(r,mul(v(1,1,.96f),powf(cl(dot(nn,hh),0,1),46)*.20f+ss(.972f,.990f,dot(nn,nor(v(-.30f,.80f,.62f))))*.16f));
  r=gesto(p,r);C[q]=r;}
 int R=S*.0145f;unsigned char*O=calloc(S*S,4);V K=hex(0x3a2219);
 #pragma omp parallel for schedule(dynamic,8)
 for(int j=0;j<S;j++)for(int i=0;i<S;i++){int q=j*S+i;V c=C[q];int al=0;if(D[q]<90){al=255;float m=0;int r=R*.5f;for(int y=-r;y<=r;y++)for(int x=-r;x<=r;x++){if(x*x+y*y>r*r)continue;int I=i+x,J=j+y;if(I<0||J<0||I>=S||J>=S)continue;float u=D[J*S+I];if(u<90&&D[q]-u>9.f)m=1;}if(m)c=K;}
  else{for(int y=-R;y<=R&&!al;y++)for(int x=-R;x<=R;x++){if(x*x+y*y>R*R)continue;int I=i+x,J=j+y;if(I<0||J<0||I>=S||J>=S)continue;if(D[J*S+I]<90){al=255;break;}}c=K;}
  if(!al)continue;float g[3]={c.x,c.y,c.z};for(int k=0;k<3;k++)O[q*4+k]=255*powf(cl(g[k],0,1),1/2.2f)+.5f;O[q*4+3]=255;}
 fwrite(O,1,S*S*4,stdout);return 0;}
