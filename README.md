# 居所漫游 · Android 离线版

公开仓库。安装后直接进入客厅，无需密码或 GitHub 账号，内容全部内置在 APK 里。应用启动时会自动查新版本（6 小时内最多一次），也可以在右上角 ⓘ「漫游说明」弹窗里的「检查更新」手动查，有新版本会提示下载并调起系统安装器。任何人都可以下载 APK 和查看模型，窗外局部可辨认周边建筑。

## 安装和使用

1. 从[发布页](https://github.com/ChenRui0923/homewalk-android/releases/latest)下载签名的 APK，将文件发给家人。手机上在文件管理器中点开 APK。首次覆盖安装时若系统询问，允许该文件管理器（或本应用）安装未知来源应用，安装后可以关闭该权限。
2. 一指拖动画面环视，左下角摇杆移动。点「全部空间」跳转到 18 个导航点或沙发正面，点「精渲」查看 18 张渲染图。点右下角的月亮或太阳，在当前视角切换日夜。右上角 ⓘ 菜单里可以对照冰箱旁白墙的改动、回到客厅，以及**检查更新**。
3. 有新版本时：点「下载并安装」→ 下载完成自动拉起系统安装器 → 覆盖安装即可，数据保留。也可以直接下载新 APK 手动覆盖安装。

漫游时长按家具约 0.4 秒就能选中并拖动，松手保存，划空白处环视。试摆时可直接拖另一件家具。正对沙发时左侧是酒红鼓形几，可换胡桃卷门柜或藤编柜。右侧是胡桃木双门矮柜，可换成圆边几。圆桌默认带动附近餐椅，单独选椅子可以拉开或靠桌归位。通过「精调」或右上角沙发图标打开清单，选择 24 件活动家具，调整位置、角度、颜色与显示状态。A、B 两套方案分别保存在当前设备，精渲图展示默认布置。

点沙发图标后选「客餐厅软装」，在同一视角比较「暮林」「茗木」「松影」和「潮汐」。新版 A 方案默认使用「暮林」。升级后已定制的布局保留在设备上，可手动切换。选「茶桌」看窗边茶席，可分别收起青黛花草桌旗、白瓷壶与茶盘、青瓷茶道筒、竹编茶承。24 件软装可单独显示、隐藏或一键收起。长按边柜、边几、柜上摆件、搭毯、落地灯、画或地毯，点「换款」就能混搭。靠枕、搭毯与台面小件跟随家具。长按矮几、地毯、落地灯或落地树可直接拖动。两个方案分别记住自己的软装选择。旧方案中若有家具占用新增矮几的位置，会优先保留原家具。

客厅的斜阳是模拟光照。挪动、隐藏家具后，窗边投影和落地阴影会跟着调整。精渲展示初始布置，试摆效果请看实时漫游。

最低 Android 8.0，推荐 Android 10 以上，使用支持 WebGL 2 的设备和近期版本的 Android System WebView。若无法启动三维画面，请更新系统 WebView 或系统浏览器后重启应用。

## 应用内更新

- **自动检查**：每次启动时在后台匿名请求 `https://api.github.com/repos/ChenRui0923/homewalk-android/releases/latest`，与当前版本号比较；6 小时内只查一次。没有新版本或网络失败时静默不打扰，有新版本才弹窗，可选择「下载并安装 / 跳过这个版本 / 稍后」。
- **限流兜底**：GitHub API 匿名额度按出口 IP 每小时 60 次，被限流时自动改走 `github.com/.../releases/latest` 的 302 跳转取版本号，再按 `homewalk-android-<tag>.apk` 的命名下载。
- **手动检查**：右上角 ⓘ →「漫游说明」→ 底部「检查更新」。不受 6 小时限制、不受「跳过这个版本」影响，并且一定会给出结果：已是最新、有新版、或检查失败。
- 新版本必须先打 tag 发 Release，应用才有包可下。
- 更新要求：包名 `com.mopi.homewalk` 不变、签名证书与首发一致、`versionCode` 递增（CI 自动取 Actions 运行序号，单调递增）。三者任一不满足，系统会拒绝覆盖安装。

## 发布新版本（GitHub Actions）

发布一个版本只需要打 tag：

```bash
git checkout main && git pull
git tag v1.0.5
git push origin v1.0.5
```

推送 `vX.Y.Z` 标签后，`Homewalk Android` 工作流会：

1. 用标签里的版本号作为 `versionName`，用运行序号作为 `versionCode`；
2. 用仓库 Secrets 里的签名密钥（`KEYSTORE_B64`、`KEYSTORE_PASS`、`KEY_ALIAS=homewalk`、`KEY_PASS`）给 release 包签名；
3. 用 keystore 现算的证书指纹与 `apksigner verify` 输出的 APK 证书指纹比对，不一致直接失败；
4. 跑 `tools/check_apk.py` 检查内置页面（gzip 解压后是完整 HTML、不许混入密文 `.bin`）；
5. 创建 Release `居所漫游 vX.Y.Z`，上传 `homewalk-android-vX.Y.Z.apk` 和 `.sha256`。

也可以手动运行工作流做验证构建：不推送 tag 时产物名带 `-dev.<run>`，只在 Actions 里留存 7 天，不发 Release。未配置签名时只产出 `-unsigned` 包，不能安装。

换签名密钥：直接改上述 4 个 Secrets 即可，工作流里没有写死指纹。但换 key 后已安装用户无法覆盖升级，只能卸载重装。

## 本地构建（可选）

准备 JDK 17 或 21、Android SDK Platform 35、Build Tools 35.0.0 和 Python 3.10+，设置好 `JAVA_HOME` 和 `ANDROID_HOME`，首次构建需要联网下载 Gradle 8.7 和依赖。

- 本地调试：`./gradlew :app:assembleDebug`（Windows 用 `.\gradlew.bat`）。调试签名无法覆盖正式安装包。
- 想离线本地签名发版，可用 `tools/release.py`，把 JKS 和密码文件放在仓库外。一般不需要，直接走上面的 tag 流程即可。

## 离线资源

主页面和对照页位于 `app/src/main/assets/site/`。WebViewAssetLoader 在本机拦截虚拟 HTTPS 地址，同时兼容构建时自动解压的 HTML 和 gzip 资源。禁用外部跳转、网络和本地文件访问。若替换同格式的网页导出文件，运行 `python tools/prepare.py 导出目录` 导入 index.gz 与 compare.gz。导入后请检查菜单、对照页、横竖屏、系统返回键以及断网冷启动。


## 修改模型

从 [model](model/) 修改模型后，先在该目录运行 `npm ci` 和 `node bake/test.js`。模型几何有变化时还需重算光照，并更新相关精渲图。回到仓库根目录，用 `python tools/prepare.py --model` 生成 Android 离线页面。该命令需要 FFmpeg，保留已有的厨房对照页。请一并提交生成的 `app/src/main/assets/site/index.html.gz`，再用新的版本标签发布。

最早的 1.0.0 需手动安装新版一次。1.0.1 支持启动检查，1.0.2 起也可手动检查。若当前网络无法连接 GitHub，可用同签名的新版 APK 直接覆盖安装。
