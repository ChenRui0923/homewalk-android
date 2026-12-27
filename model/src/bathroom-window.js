import {kit, std} from './assets.js'

// A single casement on both floors. X and Z are facade coordinates, Y is
// referenced to finished tile, including the 120 mm step into the public WC.
export function bathroomWall(group, {tile,frame,stone}, floor, ceiling, front, rear){
 const {box}=kit(group)
 const za=2.355,zb=2.931,sill=floor+.985,head=sill+1.138
 const midZ=(za+zb)/2,midY=(sill+head)/2
 const infill=(a,b,c,d)=>box(.185,d-c,b-a,-5.9525,(c+d)/2,(a+b)/2,tile)
 // Match the edge grids at the jambs to avoid cracks on mobile GPUs.
 for(const [y0,y1] of [[floor,sill],[sill,head],[head,ceiling]]){
   infill(front,za,y0,y1)
   infill(zb,rear,y0,y1)
   if(y0!==sill)infill(za,zb,y0,y1)
 }
 box(.207,.018,zb-za+.004,-5.942,sill,midZ,stone,.002)
 for(const z of [za+.022,zb-.022])box(.056,head-sill,.044,-6.009,midY,z,frame)
 for(const y of [sill+.028,head-.022])box(.056,.044,zb-za-.088,-6.009,y,midZ,frame)
 const sash=std(0x282a2c,.37,.24)
 for(const z of [za+.057,zb-.057])box(.043,head-sill-.094,.026,-5.996,midY+.003,z,sash)
 for(const y of [sill+.063,head-.057])box(.043,.026,zb-za-.14,-5.996,y,midZ,sash)
 box(.036,.044,.021,-5.957,floor+1.459,za+.05,frame,.004)
 box(.016,.122,.023,-5.937,floor+1.42,za+.05,frame,.006)
}
