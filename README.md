# 居所漫游 · Android 离线版

家用私有项目。安装后直接进入客厅，无需密码、网络或 GitHub 账号。应用没有申请系统权限，也不会检查更新。持有 APK 的人可以查看和提取整套户型资源，请仅在家人间分享，保持仓库私有。

## 安装和使用

1. 从 [私有发布页](https://github.com/ChenRui0923/homewalk-android/releases/latest) 下载签名的 APK，将文件发给家人。手机上在文件管理器中点开 APK。若系统询问，仅允许可信的文件管理器安装此次应用，安装后可以关闭该权限。
2. 一指拖动画面环视，左下角摇杆移动。点「全部空间」跳转到 18 个视角，点「精渲」查看 11 张渲染图。右上角信息菜单里可以对照冰箱旁白墙的改动，也能回到客厅。
3. 后续直接点开新 APK 覆盖安装，保留旧应用。新版须沿用包名 com.mopi.homewalk 和首发签名，且 versionCode 递增。

最低 Android 8.0，推荐 Android 10 以上，使用支持 WebGL 2 的设备和近期版本的 Android System WebView。若无法启动三维画面，请更新系统 WebView 或系统浏览器后重启应用。

## 本地构建

准备 JDK 17 或 21、Android SDK Platform 35、Build Tools 35.0.0 和 Python 3.10+。设置 JAVA_HOME 和 ANDROID_HOME，首次构建需要联网下载 Gradle 8.7 和依赖。已有页面和模型都在仓库内，无需网站密码。

- 本地调试运行 `./gradlew :app:assembleDebug`，Windows 下使用 `.\gradlew.bat`。调试签名无法覆盖正式安装包。
- 正式发布时，把首发的 JKS 和单行密码文件保存在仓库外。在项目根目录执行以下命令，示例为首发之后的下一版。第三、四个参数按实际路径填写。

```powershell
python tools/release.py 1.0.1 2 "D:\HomewalkKeys\homewalk-release.jks" "D:\HomewalkKeys\签名密码.txt"
```

脚本会构建、执行 Android Lint、检查内置资源并校验签名证书。成功后从 `app/build/` 取出带版本号的 APK 和校验文件。只分享 APK。妥善分开备份密钥与密码，丢失后将无法用原签名升级。

## 离线资源

主页面和对照页位于 `app/src/main/assets/site/`。WebViewAssetLoader 在本机拦截虚拟 HTTPS 地址，同时兼容构建时自动解压的 HTML 和 gzip 资源。禁用外部跳转、网络和本地文件访问。若替换同格式的网页导出文件，运行 `python tools/prepare.py 导出目录` 导入 index.gz 与 compare.gz。导入后请检查菜单、对照页、横竖屏、系统返回键以及断网冷启动。

## GitHub Actions

手动运行工作流会生成构建产物。推送 vX.Y.Z 标签时，仅在私有仓库已配置完整签名且证书与首发一致时自动创建 Release。未配置签名时只检查并生成带 unsigned 标记的未签名包，不能直接安装。首版由本地签名并上传。

可选的 Actions Secrets 为 KEYSTORE_B64（原始 JKS 的 Base64）、KEYSTORE_PASS、KEY_ALIAS（homewalk）、KEY_PASS。默认建议继续本地签名，密钥不进 Git。CI 使用工作流运行序号作为 versionCode，切换发布方式前请确认序号高于上个已分发版本，必要时先手动运行工作流。
