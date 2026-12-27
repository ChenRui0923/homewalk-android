# 居所漫游 · 模型 3.5

场景采用米制，Y 轴朝上，Z 轴正向通向厨房。实拍与旧平面图有出入时，以实拍空间关系为准。模型用于查看尺度和动线，不能用于施工放样。

| 部位 | 建模值 | 依据 |
| --- | --- | --- |
| 胡桃木岩板圆餐桌 | 直径 1.20 m，高 0.75 m | 业主提供直径，桌高估计 |
| 岛台吧椅 | 两张，各 0.44 × 0.45 × 0.90 m | 参考商品描述估计 |
| 茶区扶手椅、卧室办公椅 | 占地约 0.65 × 0.72 m、0.64 × 0.64 m | 参考实拍和商品描述估计 |
| 二层主卫 | 净空约 1.51 × 2.92 m，淋浴房约 0.94 × 1.02 m | 参考视频 03:00–03:08，一二层复用同一右侧单扇窗 |
| 阳台胡桃木桌 | 1.20 × 0.80 m | 业主提供长宽，桌高 0.745 m 为估计值 |
| 一楼两床 | 床垫宽 1.80 m | 业主提供 |
| 二楼主卧 | 床垫宽 2.00 m | 业主提供 |
| 餐厅旁卧室 | 窗洞宽 2.54 m，向外延伸 0.72 m，床垫侧边至帘线约 1.21 m | 实拍估计 |
| 餐厅旁卧室柜墙 | 洞洞板约 0.99 × 1.485 m，右侧白柜宽约 0.33 m | 实拍估计，隐形门按敞开状态处理 |
| 阳台侧卧室 | 内窗与洗衣区墙面齐平，两侧墙面之间净深 1.54 m | 参考原墙线，不占用洗衣区 |
| 一楼公卫 | 右侧单窗洞约 0.58 × 1.14 m，窗台高出地面约 0.99 m | 按视频和业主反馈估计，淋浴侧为实墙 |
| 二楼主卧 | 窗侧外扩约 0.78 m，床垫侧边至窗帘位置约 1.90 m | 实拍估计 |
| 冰箱旁窗垛 | 转角凸出柜面约 0.22 m，转角至玻璃约 0.80 m | 实拍估计，保留白墙和深窗洞 |
| 厨房 | 水槽台面 0.901 m，灶台台面 0.811 m | 实拍估计，高差 0.09 m |

床边距离按床垫外沿与窗帘基准线的平面距离计，未扣除床头柜和桌子。模型内各床长度均暂取 2 m。

## 家具试摆

点沙发图标打开「家具试摆」，可以直接点模型，也可以从分房间的清单选家具。选择列表项会定位，位置按钮可再次对准。方向键按当前视角平移 5、10 或 25 cm，两侧旋转键每次转 15°。色板只改变选中件的指定材质。每件家具均可隐藏或复位，方案可以整体重置。A、B 两套方案独立写入本机存储，复制会覆盖另一方案。本次打开应用期间最多撤销 40 步。

编号、基准尺寸和朝向在各家具组登记。新增活动件时同步维护 src/editor.js 的房间清单和材质、src/placement.js 的边界与碰撞测试。试摆保持原房间区域，保护主要出入口。移动后的接触阴影跟随家具，环境光使用默认位置的离线结果。精渲图和 Blender 工程保留默认布置。内嵌柜体和固定台面不参加试摆。

## 本地构建

使用 Node.js 20 以上版本。以下命令从 model 目录运行。

```bash
npm ci
node bake/test.js
node bake/check-avatar.js
npm run build
```

输出为 web/index.html。测试从两层分别搜索 18 个导航点，检查三张床、桌面、柜门、厨房和窗外视差。另检查内窗、窗洞、公卫开口、楼梯平台地板及两个沙发扶手的封闭性。Android 使用的打包入口位于仓库根目录，运行 `python tools/prepare.py --model` 即可更新内置页面，保留对照页。

## 改动空间后

`src/bedrooms.js`、`src/laundry.js` 和 `src/kitchen.js` 处理外窗和房间。同步检查 `src/travel.js` 的碰撞边界、`src/light.js` 的镜面反射和 `bake` 内灯光位置。楼梯及过厅还涉及 `src/stairs.js`、`src/room.js` 和 `src/main.js` 的楼层显示逻辑。

几何或材质有变化时，使用 Linux、G++、OpenMP 和 Embree 4 重新计算。若头文件位于系统默认路径，可省略环境变量。

```bash
bash bake/check-stairs.sh
bash bake/compute.sh 96 40
```

楼梯检查从 29 个机位向各个方向发射射线，忽略已知外窗。移动外窗后需复核 `bake/check-stairs.cpp` 中的窗洞边界。重新计算会更新 `src/maps/room.gz`，并导出 Blender 输入文件。只做静态图时也可以执行 `RENDER=1 node bake/bundle.js` 导出当前几何。

## 生成工程和精渲

使用 Blender 4.3、Cycles 和 FFmpeg。支持 Blender 内置的 Open Image Denoise，也可将 oidnDenoise 放入 PATH。以下示例导出工程，重绘阳台桌、水槽和沙发。

```bash
blender -b --python-exit-code 1 -P bake/cycles.py -- --save --views ''
blender -b --python-exit-code 1 -P bake/cycles.py -- --views table,sink,sofa --samples 16 --sizes 1080
for id in table sink sofa; do bash bake/install-still.sh "$id" "$id"; done
```

完整机位见 `bake/cycles.py`，精渲列表见 `build.js`。工程保存在 `study/cycles/Residence.blend`。导出图片后还需重新打包 Android 页面。

## 素材

Three.js 与 fflate 的 MIT 许可随页面打包。纹理包括 Poly Haven 的 CC0 素材 [Wood Floor](https://polyhaven.com/a/wood_floor)、[Smoked Walnut Veneer](https://polyhaven.com/a/smoked_walnut_veneer) 和 [Brown Leather](https://polyhaven.com/a/brown_leather)。仓库不包含原始室内照片、视频或原户型图。部分窗景可辨认周边建筑。
