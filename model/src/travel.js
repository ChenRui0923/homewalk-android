import {touches} from './placement.js'
import {kitchenBay} from './kitchen.js'
import {stairLegal,stairHeight} from './stairs.js'
export const views=[
 [-.91,2.24,-.285,-.098,0],
 [-1.26,-2.32,-1.176,-.481,0],
 [-2.04,-3.095,Math.PI/2,-.108,0],
 [-.435,.54,Math.PI+.178,-.255,0],
 [1.48,4.21,-1.685,-.098,0],
 [-2.345,1.345,2.145,-.2,0],
 [-3.045,.69,.55,-.2,0],
 [-2.66,4.835,2.34,-.216,0],
 [-3.16,-.30,.27,-.185,2.95],
 [-4.86,1.825,Math.PI-.1,-.23,.12],
 [-4.65,1.10,2.8,-.161,2.95],
 [-3.23,7.15,.79,-.14,0],
 [-3.43,-.98,2.51,-.095,2.95],
 [.82,4.54,2.18,-.086,0],
 [-2.96,.535,1.478,-.356,2.95],
 [-5.04,.548,-1.533,-.27,2.95],
 [-.54,-2.38,-.115,-.117,0],
 [-.793,5.485,2.962,-.146,0]
]
export const rooms=['客厅','窗边','洗衣区','餐厨','玄关','楼梯','阳台侧卧室','餐厅旁卧室','二楼主卧','公卫','二楼主卫','卧室书桌','楼梯口玻璃','冰箱高柜','二楼门口','回望房门','窗外街景','冰箱旁白墙']
export const inside=(a,b,r,all)=>all.some(bounds=>{
 const [l,h,t,k]=bounds
 return a>l-r&&a<h+r&&b>t-r&&b<k+r&&(!bounds.shape||touches(bounds.shape,a,b,r))
})
export function walk(a,b,y,r,rects,upper){
 const shaft=a<=-2.19&&b>=1.08&&b<=4.04&&!(a< -4.21&&y>2.3)
 if(shaft){
  if(!stairLegal(a,b,y,r))return false
  if(y>2.3&&a< -3.18&&b<2.2)return false
 }else if(y>2.35){
  if(a< -5.86+r||a> -2.19-r||b< -4.68+r||b>4.04-r||inside(a,b,r,upper))return false
 }else{
  const bay=a>=kitchenBay.right+r&&a<=kitchenBay.left-r
  const recess=a>=-5.49+r && a<=-2.95-r
  const limit=bay?kitchenBay.origin+kitchenBay.back:(a< -2.19?(recess?8.97:8.25):7.93)
  if(a< -5.86+r||a>4.44-r||b< -3.795+r||b>limit-r)return false
  if(a>2.0375-r&&(b<3.82+r||b>5.09-r))return false
  if(a< -2.04&&b>-.01&&b<1.08&&a> -2.19)return false
  if(inside(a,b,r,rects))return false
 }
 return Math.abs(stairHeight(a,b,y)-y)<.26
}
export function where(x,z,y,yaw){
 if(y>2.5&&z<1.08){
   if(z>.09&&x< -3.58&&Math.sin(yaw)<-.65)return 15
   if(z>.12&&x> -3.30)return 14
   if(z>.15||z> -1.52&&Math.cos(yaw)<-.22)return 12
   return 8
 }
 if(y>2.5&&x< -4.21)return 10
 if(x>2.01||x>1.16&&z>3.82&&z<4.90&&-Math.sin(yaw)>.65)return 4
 if(x< -2.18&&z>=-2.36){
   if(z<1.08)return 6
   if(z>4.04)return z>5.1&&Math.cos(yaw)>.14&&Math.sin(yaw)>.10?11:7
   return x< -4.12?9:5
 }
 if(z>5.18&&x> -1.45&&x<.18&&Math.cos(yaw)<-.61)return 17
 if(x> -1.75&&x<1.14&&z>4.03&&Math.sin(yaw)>.32)return 13
 if(z< -2.14&&x> -1.82&&Math.cos(yaw)>.57)return 16
 return z< -2.205?(x< -1.935?2:1):(z>3.58||z>1.8&&Math.cos(yaw)<-.3||z>.5&&Math.abs(x)<1.3&&Math.cos(yaw)<-.87)?3:0
}
