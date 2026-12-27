// Island stools face +Z. The rear lip and the seat are a single carved board.
import { wood, piece, shell, outline } from './alcove.js'

const { cos, sin, PI } = Math

function profile(x,z,h){
  const u=x/.211, v=z/.179
  const rise=.081*((1-v)*.5)**6 + .022*v*v + .008*u*u*(1+v)*.5
  return .613+rise+h*(1-.12*v*v)
}

function saddle(){
  // Concentric contours cover both faces. They tighten around the bent rim
  // so the underside follows the back instead of closing it with a flat cap.
  const rings=[]
  function contour(s,h){
    rings.push(outline(.422,.358,.058,14).map(([x,z])=>{
      x*=s; z*=s
      const u=x/.211, v=z/.179
      // A softly scrolled back, thinner on its trailing edge.
      return [x*(1+.032*v),profile(x,z,h),z+.006+.016*u*u*(1-v)*.5]
    }))
  }
  const scales=[.09,.26,.46,.62,.74,.84,.91,.95]
  for(const s of scales) contour(s,-.025)
  for(const [s,h] of [[.978,-.023],[.993,-.019],[1,-.013],[.997,-.008],[.987,-.003],[.969,0]]) contour(s,h)
  for(const s of scales.reverse()) contour(s,0)
  return shell(rings,(x,y,z)=>[x+.35,(z-y*.32)/.53])
}

// A rounded stretcher with broad tenon shoulders at both ends.
function rail(length,flat=false){
  const L=length/2
  return shell([[-L,.026],[.006-L,.018],[.015-L,.013],[.033-L,.011],
    [L-.033,.011],[L-.015,.013],[L-.006,.018],[L,.026]].map(([y,r])=>
      outline(flat ? r*2 : .021, flat ? .021 : r*2,.009,1).map(([x,z])=>[x,y,z])
    ),(x,y,z)=>[y,(x+z)/.28])
}

export function createBarChair(){
  const parts=[saddle()]
  const railHeight=.204
  const spread=(y,s)=>s*(.206-.096*y)
  const depth=(y,s)=>s*(.211-.19*y)
  for(const front of [-1,1]){
    for(const side of [-1,1]){
      const rings=[[0,.012],[.002,.014],[.018,.014],[.50,.018],[.56,.019],
        [.57,.019,.34],[.58,.021,.67],[.59,.025,.90],[.60,.033,1]].map(([y,r,blend=0])=>
          Array.from({length:16},(_,i)=>{
            const t=i*PI/8
            const x=spread(y,side)+r*cos(t), z=depth(y,front)+r*sin(t)
            const surface=profile(x,z-.006-.016*(x/.211)**2*(1-z/.179)*.5,-.021)
            return [x,y+(surface-y)*blend,z]
          }))
      parts.push(shell(rings,(x,y,z)=>[y+.23*front,(x+z+.055*y*(side+front))/.35]))
    }
    parts.push(rail(2*spread(railHeight,1)).rotateX(PI/2).rotateY(PI/2)
      .translate(0,railHeight,depth(railHeight,front)))
  }
  parts.push(rail(2*depth(railHeight,1),true).rotateX(PI/2).translate(0,railHeight,0))
  const finish=wood().clone()
  finish.color.setHex(0x866154)
  return piece('黑胡桃木马鞍吧椅',[finish,parts])
}
