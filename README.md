# 方块搬家 WorldPort 1.4

离线转换单个基岩版存档。保留备份，选择目标，打开存档 ZIP，导出 .mcworld。Android 8+ 请选择有写入权限的子文件夹，iOS 15+ 需自行重签，电脑用 Java 8+ 运行 java -jar WorldPort.jar，输出在原文件旁。

网易手游 3.10 对应基岩版 1.21.130，依据[版本对照表](https://mcdevdoc.nekoawa.com/docs/docs/scripts/modapi/version_table)。这是固定预设。最新版交给游戏升级。可选 26.52 或手动指定版本。先阅读[需求和限制](docs/DETAILS.md)。

## 从源码构建

在仓库根目录运行以下命令，结果在 build 下。推荐 JDK 17 或 21。

- bash build.sh desktop
- bash build.sh android 需要 Android SDK 平台 35、Build Tools 35.0.0、zip 和 ANDROID_HOME。设置 KEYSTORE 为自己的签名库路径可生成签名包。未设置时只生成 unsigned.apk。
- bash build.sh ios 需要 macOS、完整 Xcode、npm。下载 zip.js 2.7.57 后打包，产物需重签。应用内不需要联网。
- 桌面命令行 java -jar build/WorldPort.jar input.zip output.mcworld netease 。请指定全新输出路径，已有同名文件会被覆盖。最后一个参数也可用 26.52。

MIT 许可。zip.js 单独遵循 ios/LICENSE.zip.js。非官方工具，仅处理有权转换的存档。
