// Check the staircase, landing, threshold and nearby corridor with Embree.
#include <embree4/rtcore.h>
#include <cstdio>
#include <cstdlib>
#include <vector>
#include <cmath>
#include <algorithm>
#include <cstdint>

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
RTCScene scene;
inline bool visible(V p,V v,unsigned mask){
 RTCRay ray={p.x,p.y,p.z,.00015f,v.x,v.y,v.z,0,.99998f,mask,0,0};
 rtcOccluded1(scene,&ray);
 return ray.tfar>=0;
}

int main(){
 constexpr int N=228000;
 int n,v,f;
 FILE* in=fopen("study/scene.bin","rb");
 if(!in || fread(&n,4,1,in)!=1 || fread(&v,4,1,in)!=1 || fread(&f,4,1,in)!=1)return 2;
 vector<Node> nodes(v);
 vector<Tri> tri(f);
 vector<unsigned char> masks(n);
 FILE* mf=fopen("study/visibility.bin","rb");
 if(!mf||fread(masks.data(),1,n,mf)!=size_t(n))return 2;
 fclose(mf);
 auto device=rtcNewDevice("threads=2");
 scene=rtcNewScene(device);
 int a=0,b=0;
 for(int i=0;i<n;i++){
  Part k;
  if(fread(&k,sizeof(Part),1,in)!=1 || a+k.count>v || b+k.faces>f)return 2;
  if(fread(&nodes[a],sizeof(Node),k.count,in)!=k.count||
     fread(&tri[b],sizeof(Tri),k.faces,in)!=k.faces)return 2;
  if(k.kind!=3 && k.kind!=4){
   auto mesh=rtcNewGeometry(device,RTC_GEOMETRY_TYPE_TRIANGLE);
   rtcSetSharedGeometryBuffer(mesh,RTC_BUFFER_TYPE_VERTEX,0,RTC_FORMAT_FLOAT3,&nodes[a],0,sizeof(Node),k.count);
   rtcSetSharedGeometryBuffer(mesh,RTC_BUFFER_TYPE_INDEX,0,RTC_FORMAT_UINT3,&tri[b],0,sizeof(Tri),k.faces);
   rtcSetGeometryMask(mesh,masks[i]);
   rtcCommitGeometry(mesh);rtcAttachGeometryByID(scene,mesh,i);rtcReleaseGeometry(mesh);
  }
  a+=k.count;b+=k.faces;
 }
 fclose(in);rtcCommitScene(scene);
 // Eye positions, in world metres. Test each with the corresponding
 // visibility mask and exclude only recognised exterior window openings.
 int leaks=0;
 vector<V> pos={{-2.88,4.43,.535},
    {-2.50,4.43,1.56},
    {-3.04,4.43,1.04},
    {-3.01,4.2,2.15},
    {-2.96,3.38,3.06},
    {-3.83,2.90,3.55},
    {-3.60,2.3,2.76},
    {-3.44,1.62,2.f},
    {-2.87,1.48,2.24},
    {-2.36,1.48,1.34},
    {-3.10,1.48,1.64},
    {-4.82,4.43,.52},
    {-3.91,4.43,.01},
    {-1.68,1.48,1.61},
    {-4.5,1.60,1.7},
    {-1.51,1.48,1.58},
    {-1.0,1.48,1.63},
    {-3.06,4.43,.79},
    {-3.13,4.43,.5},
    {-3.26,4.43,.228},
    {-2.62,4.43,.5},
    {-2.41,4.43,.23},
    {-2.61,4.43,.67},
    {-4.81,1.60,2.81},
    {-4.735,4.43,1.265},
    {-4.78,4.43,2.49},
    {-3.88,1.48,-1.89},
    {-3.19,1.48,-3.19},
    {-3.68,1.48,8.52},
    {-4.25,1.48,7.97},
    {-3.22,1.48,4.69}};
 for(int j=0;j<pos.size();j++){
  auto p=pos[j];
  bool above=p.y-1.48>2.08, nearStair=p.x<-1.62&&p.z>.79&&p.z<4.36;
  unsigned mask=(above?4:1)*(nearStair?2:1);
  vector<V> free;
  for(int i=0;i<N;++i){
   float y=2.f*(i+.5f)/N-1,r=sqrtf(1-y*y),a=i*2.39996323f;
   V d={r*cosf(a),y,r*sinf(a)};
   if(!visible(p,d*19.f,mask))continue;
   auto window=[&](int axis,float value,float xmin,float xmax,float ymin,float ymax){
     float t=axis==0?(value-p.x)/d.x:(value-p.z)/d.z;
     if(t<0)return false;
     V q=p+d*t;
     float x=axis==0?q.z:q.x;
     return x>=xmin&&x<=xmax&&q.y>=ymin&&q.y<=ymax;};
   if(window(0,-6.009,2.355,2.931,1.105,2.243)||window(0,-6.009,2.355,2.931,3.935,5.073)||window(0,-5.93,4.90,5.56,.86,2.30)||
      window(2,9.024,-5.375,-3.065,.584,2.315)||window(2,-4.72,-5.38,-2.63,3.06,5.29)||window(2,-3.863,-1.46,1.38,.14,2.4)||
      window(2,-3.95,-5.19,-2.10,.14,2.45)||window(2,8.05,1.02,2.23,.92,2.4)||window(2,8.49,-1.23,.27,.71,2.38))continue;
   free.push_back(d);
  }
  printf("site%d | %.3f %.3f %.3f | %d",j,p.x,p.y,p.z,(int)free.size());
  for(int k=0;k<min(4,(int)free.size());k++){
   auto d=free[free.size()*k/4];printf(" | %.3f %.3f %.3f",d.x,d.y,d.z);}
  printf("\n");
  leaks+=free.size();
 }
 rtcReleaseScene(scene);
 rtcReleaseDevice(device);
 printf("%zu rays, %d unexpected exterior sightlines\n",pos.size()*N,leaks);
 return leaks?1:0;
}
