import fs from 'node:fs'
import { build } from 'esbuild'
const bundle=await build({entryPoints:['src/main.js'],bundle:true,write:false,loader:{'.jpg':'dataurl','.gz':'binary'},format:'iife',minify:true,charset:'utf8',legalComments:'none'})
const js=bundle.outputFiles[0].text.replaceAll(/<\/script/gi,'<\\/script')
const frames=[['living','客厅 · 日',0],['night','客厅 · 夜',0],['sofa','油蜡皮沙发',0],['cabinet','柜灯',0],['olive','橄榄树',0],['table','阳台桌',1],['kitchen','餐厨',3],['sink','水槽',3],['fridge','冰箱墙',13],['corner','窗垛',17],['bed1','阳台侧卧室',6],['bed2','餐厅旁卧室',7],['desk','书桌',11],['landing','梯厅',12],['door','门口',14],['reverse','房门',15],['master','主卧',8],['avenue','窗景',16]]
const pictures=frames.filter(([id])=>fs.statSync('src/stills/'+id+'.jpg',{throwIfNoEntry:false})?.size>0).map(([id,label,spot])=>{
  const data=fs.readFileSync('src/stills/'+id+'.jpg').toString('base64')
  return '<button data-frame="'+id+'" data-scene="'+spot+'" data-file="data:image/jpeg;base64,'+data+'">'+label+'</button>'
}).join('')
const html=fs.readFileSync('src/index.html','utf8')
  .replace('/*STYLES*/',()=>fs.readFileSync('src/style.css','utf8'))
  .replace('/*SCRIPT*/',()=>js)
  .replace('<!-- STILLS -->',()=>pictures)
  .replace('LICENSE_THREE',()=>['three','fflate'].map(pkg=>fs.readFileSync('node_modules/'+pkg+'/LICENSE','utf8')).join('\n'))
fs.mkdirSync('web',{recursive:true})
fs.writeFileSync('web/index.html',html)
