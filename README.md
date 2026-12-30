# Lipp 的个人主页

[浏览个人站](https://lippchan-cloud.github.io/) · [GitHub](https://github.com/lippchan-cloud)

一座像素风格的深夜湖畔小站。页面用原生 HTML、CSS 和 JavaScript 编写，插画和字体均在本地加载。打开右上角的音乐开关，可以听到浏览器实时合成的旋律，在「关于我」旁切歌或调整音量。

## [Builder 的产品课](https://lippchan-cloud.github.io/product/)

五章互动课程围绕摄影师交付样片的模拟案例，涵盖用户访谈、机会估算、方案取舍、原型测试和发布复盘。练习和笔记保存在当前浏览器，可导出 Markdown。打开主页的「Builder 产品课」或直接浏览 `product/index.html`。

## [学习笔记](https://lippchan-cloud.github.io/notes/)

通过虚构案例练习产品和工程判断。每篇保留决策、反例和下次要验证的问题，复练时对照前一次的选择。页面为静态 HTML，按时间倒序维护在 `notes/index.html`。

## 精选项目

- [灰烬之钟 · Ashbell](https://github.com/lippchan-cloud/ashbell) 是用 Rust 制作的中世纪横版动作 RPG。沿着二十座钟楼寻找失踪的弟弟，挑战 200 章冒险与 20 位领主。[下载 macOS 通用版](https://github.com/lippchan-cloud/ashbell/releases/download/v1.0.0/Ashbell-1.0.0-macOS-Universal.pkg) · [下载 Windows x64 版](https://github.com/lippchan-cloud/ashbell/releases/download/v1.0.0/Ashbell-1.0.0-Windows-x64-Setup.exe) · [安装说明](https://github.com/lippchan-cloud/ashbell/releases/tag/v1.0.0)
- [裂空对决 · Break Rush](https://github.com/lippchan-cloud/breakrush) 是一款支持同屏双人对战的街机格斗游戏。可[在线试玩](https://lippchan-cloud.github.io/breakrush/)或[下载 macOS、Windows 和离线版](https://github.com/lippchan-cloud/breakrush/releases/latest)。
- [OrbitDesk](https://github.com/lippchan-cloud/orbitdesk) 是用 Rust 开发的 Mac 训练日志和高驰 NOMAD 表盘工作室。支持拖动图层、限色预览、回看本地记录和蓝牙连接测试。[下载 Apple 芯片版](https://github.com/lippchan-cloud/orbitdesk/releases/download/v0.2.0/OrbitDesk-macOS-arm64.zip) · [安装说明](https://github.com/lippchan-cloud/orbitdesk/releases/tag/v0.2.0)
- [星陨战线 · STARFALL](https://github.com/lippchan-cloud/starfall) 是一款六章 128 关的纵版弹幕射击游戏。可[免登录试玩第一章](https://150.158.83.85/starfall/)或[下载本地运行包](https://github.com/lippchan-cloud/starfall/releases/latest)。
- [三国 · 烽火行](https://github.com/lippchan-cloud/sanguo-wind) 是一款 60 关的像素横版动作 RPG。可[在线试玩](https://150.158.83.85/sanguo-wind/)或[下载 macOS 和 Windows 安装包](https://github.com/lippchan-cloud/sanguo-wind/releases/latest)。

- [BiliAudio](https://github.com/lippchan-cloud/BiliAudio) 在 macOS 和 Windows 上将已获授权的 B 站视频保存为 MP3 或 M4A，支持分集选择和增量下载。
- [copyTools](https://github.com/ITpen4895/copyTools) 管理 macOS 剪贴板历史。
- [workOut](https://github.com/lippchan-cloud/workOut) 记录每日训练与饮食。
- [zenSpendAi](https://github.com/ITpen4895/zenSpendAi) 探索 AI 记账交互。

## 本地浏览

直接打开 `index.html` 即可，也可以在仓库根目录启动本地服务。

```sh
python3 -m http.server 4371 --bind 127.0.0.1
```

打开 [本地预览](http://127.0.0.1:4371/)。个人介绍和项目卡片在 `index.html` 中维护，布局和动画位于 `style.css` 与 `site.js`，电台曲谱及播放器位于 `radio.js`。网站通过 GitHub Pages 从 `main` 分支根目录发布。

## 素材

主题插画使用 imagegen 生成。字体使用 Jersey 10、Space Grotesk 和 IBM Plex Mono，授权文件保存在 [assets/fonts](assets/fonts/)。
