// Static architectural diffuse light transport. Distances in metres.
// Two radiance gathers after explicit integration of the area emitters.
#include <embree4/rtcore.h>
#include <cstdio>
#include <cstdlib>
#include <vector>
#include <unordered_map>
#include <cmath>
#include <algorithm>
#include <cstdint>
#include <omp.h>
#include <string>
using namespace std;
struct V{
 float x=0,y=0,z=0;
 V operator+(V v)const{return {x+v.x,y+v.y,z+v.z};}
 V operator-(V v)const{return {x-v.x,y-v.y,z-v.z};}
 V operator*(V v)const{return {x*v.x,y*v.y,z*v.z};}
 V operator*(float t)const{return {x*t,y*t,z*t};}
 V cross(V v)const{return {y*v.z-z*v.y,z*v.x-x*v.z,x*v.y-y*v.x};}
 float dot(V v)const{return x*v.x+y*v.y+z*v.z;}
 float len()const{return sqrtf(dot(*this));}
 V unit()const{return *this*(1.f/max(1e-8f,len()));}
};
struct Node{V p,n;float u,v;};
struct Tri{unsigned a,b,c;};
struct Part{unsigned count,faces,kind;V rho;};
struct Emitter{V p,a,b,color;float power,limit;};
const V cold={.81,.91,1},warm={1,.883,.772},neutral={1,.948,.885},white={1,1,1};
vector<Emitter>lights;
void window(float x,float y,float z,float w,float h,float power,bool side=false){
 lights.push_back({{x,y,z},side?V{0,0,w}:V{w,0,0},{0,h,0},cold,power,11});
}
void ceiling(float x,float y,float z,float w,float d,float power,float range=4.75){
 lights.push_back({{x,y,z},{w,0,0},{0,0,d},warm,power,range});
}
void fill(){
 window(-.09,1.28,-3.78,2.62,2.08,11.9);
 window(-3.63,1.26,-3.843,2.80,2.11,10.2);
 window(1.635,1.63,7.91,.98,1.34,5.2);
 window(-.4875,1.54,8.36,1.33,1.51,6.1);
 // A distant warm source, with the window rebate masking the grazing light.
 lights.push_back({{3.94,5.594,14.38},{.19,0,0},{0,.19,0},{1,.847,.68},76,18});
 window(-4.22,1.45,8.91,2.21,1.62,7.1);
 window(-4.21,4.18,-4.56,2.26,2.07,10.6);
 window(-5.94,1.674,2.643,.43,.973,.87,true);
 window(-5.94,4.504,2.643,.43,.973,.87,true);
 window(-5.76,1.59,5.20,.45,1.25,2.6,true);
 ceiling(-4.16,5.26,.42,.8,.5,.45);
 ceiling(-4.15,2.38,-1.64,1.9,.38,.48);
 ceiling(-4.02,2.52,-.42,1.28,1.65,.86);
 ceiling(-4.02,2.47,5.94,1.49,1.87,.78);
 ceiling(-4.0,5.41,-1.,1.15,1.8,.95);
 ceiling(-5.105,5.247,2.51,.33,.95,.69);
 ceiling(-3.18,5.46,2.78,1.31,2.28,1.85);
 ceiling(-3.64,2.49,1.388,.65,.55,.58,2.95);
 ceiling(-2.74,2.03,2.08,.54,.50,.20,1.80);
 ceiling(-3.68,3.67,2.65,.80,.85,.47,3.2);
 ceiling(-4.91,2.408,1.77,.94,.35,.62,2.7);
 ceiling(-4.91,2.42,2.84,.94,.65,.42,2.75);
 ceiling(3.024,2.275,4.514,1.35,.60,.82);
 ceiling(1.62,2.34,6.43,1.25,1.71,.67);
 ceiling(-.39,2.44,6.54,1.40,1.72,.72);
 ceiling(-.04,2.182,-.54,.8,.66,.45);
 ceiling(0,1.94,3.1,.46,.45,.31);
 ceiling(.05,2.39,-2.85,1.49,.32,.18);
 for(float x:{-1.776f,1.776f})for(float z:{-.978f,1.125f,3.228f})ceiling(x,2.59,z,.045,2.04,.136,2.85);
 ceiling(-.02,2.59,-1.826,3.53,.04,.191,2.6);
}
RTCScene scene;
// The two carts are alternatives at one location. Both see the sofa
// and their own shelves, but neither casts a shadow on the other.
inline unsigned geometryMask(unsigned kind){
 // Styling may receive shadows from furniture but must never imprint on
 // the original upholstery or timber when switched off.
 // Keep inactive finishes separate from the default room and each other.
 if(kind>=7)return 32u<<(kind-7);
 return kind==6?16:kind==0?1:kind==4?4:kind==5?8:2;
}
inline unsigned lightingMask(unsigned kind){
 if(kind>=7)return 3u|geometryMask(kind);
 return kind==6?27:kind==0?1:kind==4?7:11;
}
inline bool visible(V p,V v,unsigned mask){
 RTCRay ray={p.x,p.y,p.z,.00015f,v.x,v.y,v.z,0,.99998f,mask,0,0};
 rtcOccluded1(scene,&ray);
 return ray.tfar>=0;
}
float sat(float x){return min(1.f,max(0.f,x));}
float frac(float f){return f-floorf(f);}
int main(int argc,char**argv){
 const auto start=omp_get_wtime();
 int N=argc>1?atoi(argv[1]):48;
 int A=argc>2?atoi(argv[2]):16;
 int n,v,f;FILE* in=fopen("study/scene.bin","rb");
 fread(&n,4,1,in);fread(&v,4,1,in);fread(&f,4,1,in);
 vector<Node> nodes(v);vector<Part>parts(n);vector<int>obj(v);vector<Tri> tri(f);
 vector<unsigned> offset(n),base(n);vector<V>q(v),direct(v),bounce(v),final(v),adj(v);vector<float> ao(v);vector<unsigned>cnt(v);
 auto device=rtcNewDevice("threads=2");scene=rtcNewScene(device);
 int a=0,b=0;
 for(int i=0;i<n;i++){
  Part&k=parts[i];fread(&k,sizeof(Part),1,in);
  base[i]=a;offset[i]=b;
  fread(&nodes[a],sizeof(Node),k.count,in);fread(&tri[b],sizeof(Tri),k.faces,in);
  for(int j=0;j<k.count;j++)obj[a+j]=i;
  if(k.kind!=3){
   auto mesh=rtcNewGeometry(device,RTC_GEOMETRY_TYPE_TRIANGLE);
   rtcSetSharedGeometryBuffer(mesh,RTC_BUFFER_TYPE_VERTEX,0,RTC_FORMAT_FLOAT3,&nodes[a],0,sizeof(Node),k.count);
   rtcSetSharedGeometryBuffer(mesh,RTC_BUFFER_TYPE_INDEX,0,RTC_FORMAT_UINT3,&tri[b],0,sizeof(Tri),k.faces);
   rtcSetGeometryMask(mesh,geometryMask(k.kind));
   rtcCommitGeometry(mesh);rtcAttachGeometryByID(scene,mesh,i);rtcReleaseGeometry(mesh);
  }
  a+=k.count;b+=k.faces;
 }
 fclose(in);rtcCommitScene(scene);
 for(int i=0;i<n;i++)for(int j=0;j<parts[i].faces;j++){
  auto t=tri[offset[i]+j];unsigned a=t.a+base[i],b=t.b+base[i],c=t.c+base[i];
  auto add=[&](int x,int y){V dir=nodes[y].p-nodes[x].p;adj[x]=adj[x]+dir.unit();cnt[x]++;};
  add(a,b);add(b,a);add(b,c);add(c,b);add(c,a);add(a,c);
 }
 fill();
 // Static evening pass: fixed luminaires only. Movable lamps and the tree
 // wash are evaluated live from their current positions in the editor.
 const bool evening=argc>3&&string(argv[3])=="evening";
 if(evening){
   for(auto& l:lights){
     if(l.color.x!=1)l.power*=.016f;
     else if(l.limit>10)l.power=0;
     else l.power*=1.25f;
   }
   ceiling(0,2.2,-.54,.69,.67,.69);
   ceiling(-.64,2.467,-2.85,.18,.15,.53);
   ceiling(.69,2.467,-2.85,.18,.15,.39);
   for(float x:{-1.77f,1.77f})for(float z:{-.98f,1.125f,3.22f})ceiling(x,2.61,z,.08,2.1,.238,2.75);
   ceiling(-.02,2.61,-1.82,3.51,.06,.30,2.6);
 }

 printf("scene %d, %d nodes, %d faces %.1fs\n",n,v,f,omp_get_wtime()-start);fflush(stdout);
 #pragma omp parallel for schedule(dynamic,256)
 for(int i=0;i<v;i++){
  // Movable objects receive light and self-occlusion. Their contact marks
  // travel with them, so never imprint them on the static architecture.
  const unsigned mask=lightingMask(parts[obj[i]].kind);
  auto&nd=nodes[i];const V n=nd.n;
  V d=adj[i]*(1.f/max(cnt[i],1u));d=d-n*d.dot(n);
  const V p=nd.p+n*.0015f+d*.004f;
  q[i]=p;
  V e={};
  for(const auto&l:lights){
   const V v=l.p-p;
   float dist=v.len(),s=sat(2*(1-dist/l.limit));
   if(dist>l.limit||n.dot(v)+.5*(abs(n.dot(l.a))+abs(n.dot(l.b)))<0)continue;
   const float aa=l.a.len(),bb=l.b.len();
   const bool outside=l.color.x!=1;
   float scale=l.power*s*s;
   if(scale/(.08+dist*dist)<.003f)continue;
   float e0=0;
   const int num=outside?A*2:max(4,A/2);
   for(int k=0;k<num;k++){
    V dir=v+l.a*(frac((k+.5f)*.754877666f)-.5f)+l.b*(frac((k+.5f)*.569840291f)-.5f);
    float len=dir.len(),cosine=max(0.f,n.dot(dir))/max(len,.001f);
    if(cosine<=0)continue;
    if(outside)cosine*=sat((aa>0&&l.a.x==0?abs(dir.x):abs(dir.z))/max(len,.001f));
    if(visible(p,dir,mask))e0+=cosine/(.063f+len*len+.056f*(aa*aa+bb*bb));
   }
   e=e+l.color*(scale*e0/num);
  }
  direct[i]=e;
 }
 printf("direct %.2fs\n",omp_get_wtime()-start);fflush(stdout);
 vector<V> hemi(N);
 for(int i=0;i<N;i++){
  float r=sqrtf((i+.5f)/N),a=i*2.39996323f;
  hemi[i]={r*cosf(a),r*sinf(a),sqrtf(1-r*r)};
 }
 // Bilateral relaxation only along connected edges of the same surface.
 auto smooth=[&](vector<V>&buf,int rounds,float weight){
  for(int k=0;k<rounds;k++){
   std::fill(adj.begin(),adj.end(),V{});std::fill(cnt.begin(),cnt.end(),0u);
   for(int i=0;i<n;i++)for(int j=0;j<parts[i].faces;j++){
    auto t=tri[offset[i]+j];unsigned a=t.a+base[i],b=t.b+base[i],c=t.c+base[i];
    auto edge=[&](unsigned a,unsigned b){if(nodes[a].n.dot(nodes[b].n)>.95&&abs(ao[a]-ao[b])<.24){
     adj[a]=adj[a]+buf[b];adj[b]=adj[b]+buf[a];cnt[a]++;cnt[b]++;
    }};
    edge(a,b);edge(b,c);edge(c,a);
   }
   for(int i=0;i<v;i++)if(cnt[i])buf[i]=buf[i]*(1-weight)+adj[i]*(weight/cnt[i]);
  }
 };
 smooth(direct,2,.52);
 for(int pass=0;pass<2;pass++){
  #pragma omp parallel for schedule(dynamic,256)
  for(int i=0;i<v;i++){
   const unsigned mask=lightingMask(parts[obj[i]].kind);
   auto p=q[i],n=nodes[i].n;
   V tangent=n.cross(abs(n.y)<.92?V{0,1,0}:V{0,0,1}).unit(),up=n.cross(tangent);
   V illumination;float occlusion=0;
   int j=pass?1:0;
   int rays=0;
   for(;j<N;j+=pass?3:1){
    const V h=hemi[j],dir=tangent*h.x+up*h.y+n*h.z;
    RTCRayHit hit={};hit.ray={p.x,p.y,p.z,.00035f,dir.x,dir.y,dir.z,0,13,mask,0,0};
    hit.hit.geomID=RTC_INVALID_GEOMETRY_ID;rtcIntersect1(scene,&hit);
    rays++;
    const auto k=hit.hit.geomID;
    if(k==RTC_INVALID_GEOMETRY_ID) continue;
    float dist=hit.ray.tfar;
    occlusion+=.59f/(1+11*dist)+.41f/(1+1.6f*dist);
    const Tri t=tri[offset[k]+hit.hit.primID];
    V* src=direct.data()+base[k];float a=hit.hit.u,b=hit.hit.v;
    V incoming=src[t.a]*(1-a-b)+src[t.b]*a+src[t.c]*b;
    V col=incoming*parts[k].rho;
    illumination=illumination+col*(1.f/(1.f+.17f*max(0.f,col.y-1.4f)));
   }
   if(!pass)ao[i]=max(.01f,1-occlusion/rays);
   bounce[i]=illumination*(.95f/rays);
  }
  smooth(bounce,3,.60);
  for(int i=0;i<v;i++){
   final[i]=final[i]+direct[i];direct[i]=bounce[i];
  }
  printf("bounce %d %.2fs\n",pass+1,omp_get_wtime()-start);fflush(stdout);
 }
 // Filter *both* irradiance and AO in metres, not triangle hops. A dark
 // row of occluded vertices interpolated across a 6 cm grid produced a
 // sawtooth halo. Share samples across tessellation seams, never through a
 // corner, window recess, or the other side of a thin panel.
 for(int i=0;i<v;i++)final[i]=final[i]+bounce[i]*1.4f;
 constexpr float radius=.174f;
 auto cell=[](float a){return int(floorf(a/radius));};
 auto key=[](int x,int y,int z){return x+512*(y+512*z);};
 unordered_map<int,vector<unsigned>> cells;
 auto planar=[&](int i){
  const auto& pt=nodes[i];const auto& part=parts[obj[i]];
  return part.kind==0 && part.count>140 && part.rho.y>.23f &&
    max({abs(pt.n.x),abs(pt.n.y),abs(pt.n.z)})>.9999f;
 };
 vector<float> filtered=ao;
 for(int i=0;i<v;i++)if(planar(i)){
  auto p=nodes[i].p;
  cells[key(cell(p.x),cell(p.y),cell(p.z))].push_back(i);
 }
 const auto& grid=cells;
 #pragma omp parallel for schedule(dynamic,256)
 for(int i=0;i<v;i++){
  bounce[i]=final[i];
  if(!planar(i))continue;
  auto p=nodes[i].p,n=nodes[i].n;
  float sum=0,vis=0;V energy;
  for(int a=-1;a<=1;a++)for(int b=-1;b<=1;b++)for(int c=-1;c<=1;c++){
   auto hit=grid.find(key(cell(p.x)+a,cell(p.y)+b,cell(p.z)+c));
   if(hit==grid.end())continue;
   for(auto j:hit->second){
    V delta=nodes[j].p-p;
    float dd=delta.dot(delta);
    if(dd>=radius*radius||abs(n.dot(delta))>.001f||nodes[j].n.dot(n)<.99995f)continue;
    float w=expf(-dd/(2*.063f*.063f));
    sum+=w;vis+=ao[j]*w;energy=energy+final[j]*w;
   }
  }
  if(sum>0){bounce[i]=energy*(1.f/sum);filtered[i]=vis/sum;}
 }
 vector<unsigned char>out(v*4);
 for(int i=0;i<v;i++){
  auto c=bounce[i];
  auto pack=[](float x){return (unsigned char)(255.f*sqrtf(sat(x*.2f))+.5f);};
  out[i*4]=pack(c.x);out[i*4+1]=pack(c.y);out[i*4+2]=pack(c.z);out[i*4+3]=uint8_t(filtered[i]*255+.5f);
 }
 // Warm luminance fits in one byte per vertex. Both scenes use the same AO.
 if(evening){
   for(int i=0;i<v;i++)out[i]=out[4*i];
   out.resize(v);
 }
 FILE*o=fopen(evening?"study/evening.raw":"study/light.raw","wb");fwrite(out.data(),1,out.size(),o);fclose(o);
 rtcReleaseScene(scene);rtcReleaseDevice(device);
}
