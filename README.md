# Lipp 的个人主页

[浏览个人站](https://lippchan-cloud.github.io/) · [GitHub](https://github.com/lippchan-cloud)

一座像素风格的深夜湖畔小站。页面用原生 HTML、CSS 和 JavaScript 编写，插画和字体均在本地加载。打开右上角的音乐开关，可以听到浏览器实时合成的旋律，在「关于我」旁切歌或调整音量。

## [Builder 的产品课](https://lippchan-cloud.github.io/product/)

五章互动课程围绕摄影师交付样片的模拟案例，涵盖用户访谈、机会估算、方案取舍、原型测试和发布复盘。练习和笔记保存在当前浏览器，可导出 Markdown。打开主页的「Builder 产品课」或直接浏览 `product/index.html`。

## [学习笔记](https://lippchan-cloud.github.io/notes/)

通过虚构案例练习产品和工程判断。每篇保留决策、反例和下次要验证的问题，复练时对照前一次的选择。页面为静态 HTML，按时间倒序维护在 `notes/index.html`。

## [游戏](https://lippchan-cloud.github.io/#games)

| 游戏 | 玩法 | 开始游戏 |
| --- | --- | --- |
| [一剑千山](https://lippchan-cloud.github.io/qianshan/) | 武侠生存肉鸽，登录可挑战得分与存活双榜 | [在线试玩](https://lippchan-cloud.github.io/qianshan/) · [备用入口](https://150.158.83.85/qianshan/) |
| [风灯群岛](https://lippchan-cloud.github.io/windpost/) | 500 种精灵、三只组队、八岛探索与三种结局，支持游客和账号存档 | [在线试玩](https://150.158.83.85/windpost/) |
| [一竿山水](https://lippchan-cloud.github.io/fishing/) | 台钓与路亚，18 处钓场，256 种鱼 | [在线试玩](https://lippchan-cloud.github.io/fishing/) · [备用入口](https://150.158.83.85/fishing/) |
| [赤线追击](https://lippchan-cloud.github.io/redline/) | 3D 漂移竞速，支持改键和手机触控 | [在线试玩](https://lippchan-cloud.github.io/redline/) · [备用入口](https://150.158.83.85/redline/) |
| [灰烬之钟](https://github.com/lippchan-cloud/ashbell) | 中世纪 3D 动作 RPG，支持离线和云存档 | [下载 macOS 或 Windows 版](https://github.com/lippchan-cloud/ashbell/releases/latest) |
| [裂空对决](https://github.com/lippchan-cloud/breakrush) | 单人或双人街机格斗 | [在线试玩](https://lippchan-cloud.github.io/breakrush/) · [下载](https://github.com/lippchan-cloud/breakrush/releases/latest) |
| [星陨战线](https://github.com/lippchan-cloud/starfall) | 纵版弹幕射击，首章 20 关免登录 | [在线试玩](https://150.158.83.85/starfall/) · [本地运行包](https://github.com/lippchan-cloud/starfall/releases/latest) |
| [三国 · 烽火行](https://github.com/lippchan-cloud/sanguo-wind) | v1.1.0 借将与空战，60 关像素动作 RPG | [在线试玩](https://150.158.83.85/sanguo-wind/) · [下载](https://github.com/lippchan-cloud/sanguo-wind/releases/latest) |

### 一剑千山

用 WASD、方向键或拖动屏幕移动。技能自动释放，靠近掉落物即可拾取。击败高手后拾取宝箱，领悟本局的第一重神功。Q 冲刺、空格跳跃、E 释放法阵、R 吸血，需先获得对应神功。点暂停可提前收剑结算。

两个入口共用《一剑千山》的账号和双榜，登录状态在各自的标签页内保留。游客可直接玩，成绩保存在本机，开局前登录才可上榜。详见[武学、计分与维护说明](docs/qianshan/README.md)。

### 风灯群岛

点地面行走，点精灵发起对决，也可用方向键和空格。读信并赢两场野外对决后挑战本岛守灯灵。打开出战伙伴页，喂食甜果、查看进化所需的元素材料。家园每天能收到一封伙伴来信，错过的日子不会重置进度。

个人站的 `windpost/` 入口会跳转到游戏服务器。首次可以直接游玩，注册保留游客进度。登录已有账号会载入对应存档。游客档依赖当前浏览器 Cookie，暂不支持密码找回。

### 一竿山水

按住水面瞄准，松开抛竿，也可以用空格键。台钓等浮漂明显下沉时提竿。路亚按住收饵，看到咬钩提示后松开再按下。中鱼后交替按住和松开，将张力维持在绿区。图鉴会列出偏好的天气、时段和鱼饵。按设置中的「沉浸垂钓」可以隐藏操作面板。

进度保存在当前浏览器。个人站和备用入口分别存档，在设置中导出和导入 JSON 可以接续进度。鱼种、体重与习性按游戏平衡设计，鱼类插画按体型复用。

游戏位于 `fishing/`，原生 ES 模块无需构建。用下方 HTTP 服务预览，访问 [本机钓场](http://127.0.0.1:4371/fishing/)。使用 Node 22.7 或更高版本运行 `node --test docs/fishing.test.mjs`，覆盖图鉴可达性、遛鱼与失败条件、升级和存档校验。插画由 imagegen 生成，湖畔声景由 Sound 生成，操作音效由 Web Audio 实时合成。

## [实用工具](https://lippchan-cloud.github.io/#tools)

- [OrbitDesk](https://github.com/lippchan-cloud/orbitdesk) 可编辑高驰 NOMAD 表盘、预览限色效果和回看本地训练记录。[下载 Apple 芯片 Mac 版](https://github.com/lippchan-cloud/orbitdesk/releases/latest)
- [BiliAudio](https://github.com/lippchan-cloud/BiliAudio) 将已获授权的 B 站视频保存为 MP3 或 M4A，支持分集选择和增量下载。[下载 macOS 或 Windows 版](https://github.com/lippchan-cloud/BiliAudio/releases/latest)

只在主页展示访客可以直接使用的项目。更新时，用新浏览器会话验证试玩流程，确认下载链接对应当前发行版的系统与芯片，并检查手机上的导航、下载菜单和安装说明。没有可用入口的项目先从主页移除，保留源仓库。

## 本地浏览

直接打开 `index.html` 即可，也可以在仓库根目录启动本地服务。

```sh
python3 -m http.server 4371 --bind 127.0.0.1
```

打开 [本地预览](http://127.0.0.1:4371/)。个人介绍和项目卡片在 `index.html` 中维护，布局和动画位于 `style.css` 与 `site.js`，电台曲谱及播放器位于 `radio.js`。网站通过 GitHub Pages 从 `main` 分支根目录发布。

## 素材

主题插画使用 imagegen 生成。字体使用 Jersey 10、Space Grotesk 和 IBM Plex Mono，授权文件保存在 [assets/fonts](assets/fonts/)。
