import mist from './maps/mist.jpg'
import tide from './maps/tide.jpg'
import * as T from 'three'
import oak from './maps/wood_floor_diff_2k.jpg'
import oakN from './maps/wood_floor_nor_gl_2k.jpg'
import oakR from './maps/wood_floor_rough_1k.jpg'
import veneer from './maps/veneer.jpg'
import veneerN from './maps/smoked_walnut_veneer_nor_gl_1k.jpg'
import hide from './maps/brown_leather_nor_gl_1k.jpg'
import skyline from './maps/sky.jpg'
import hills from './maps/hills.jpg'
import district from './maps/district.jpg'
import avenue from './maps/avenue.jpg'
import facade from './maps/facade.jpg'
import foliage from './maps/foliage.jpg'
const exterior={skyline,foliage,hills,district,avenue,facade}
const paths={mist,tide,oak,oakN,oakR,veneer,veneerN,hide,...exterior}
const cache={}
export function map(id){
 if(!cache[id]){
  const t=typeof window==='undefined'?new T.Texture():new T.TextureLoader().load(paths[id])
  t.name=id;t.colorSpace=['oak','veneer','tide','mist',...Object.keys(exterior)].includes(id)?T.SRGBColorSpace:T.NoColorSpace
  t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8
  if(id in exterior)t.wrapS=t.wrapT=T.ClampToEdgeWrapping
  cache[id]=t
 }
 return cache[id]
}
