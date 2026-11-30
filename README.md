# 浑源 1763 · Hunyuan 1763

**把乾隆二十八年（1763）《浑源州志》里的浑源州城，一座一座重建成可以在浏览器里走进去的三维古城。**

**Hunyuan 1763** rebuilds the walled city of Hunyuan (浑源, Datong, Shanxi, China) as it appears in the 1763 Qianlong-era county gazetteer, as an interactive 3D website you can explore in any modern browser. See the [English summary](#english-summary) at the end.

在线体验：<https://hunyuan.papasworkshop.online>

---

## 这是什么

浑源是山西大同南面的一座古城，北岳恒山、悬空寺都在县境内。清代的浑源州城因为城墙呈八边形、街巷弯曲，被称作「龟城」。1945 年城墙被拆，许多庙宇、牌楼、城门已经不在了。

这个项目以乾隆《浑源州志》卷首的《州城全图》为底图，参考历代州志、地方学者的研究和现存建筑照片，用程序把整座州城重新「盖」出来：

- **一张会动的古地图**：古图铺在地上，城墙、城门、街巷、二十多座庙宇衙署和上千座民居按图上的位置立起来。
- **每座古建筑都能拆开看**：鼓楼、钟楼、三座城门、文庙、城隍庙、永安寺、圆觉寺塔……每座都按施工顺序分层，可以爆炸拆解、逐层搭建、剖开看内部，每一层都有讲解。
- **能走进城里逛**：第一人称或第三人称在街上走，推门进院子、进屋，碰撞、上下台阶、天黑点灯都有。
- **和浑源当地时间同步**：太阳、月亮按浑源的真实经纬度和时间计算；天气取自 Open-Meteo 的浑源实时天气（晴、雨、雪）。也可以手动固定成白天或夜晚。
- **小游戏**：可选的「游戏」模式里有市井人物、州志跑腿任务、挣钱、买东西、买房。
- **史料网站**：首页有可点击的龟城图解、两千年时间轴、州志十七幅木刻图（含「神川八景」和董锡《神川八咏》）、历任长官与乡贤、灾异年表与边塞烽火。

所有建筑都是**示意复原**：有文献和照片的地方尽量照着做，推测的地方在页面和文档里标明。详见 [史料与考证方法](docs/史料与考证方法.md)。

## 快速开始

### 只想看看

1. 到 [Releases](https://github.com/Daling-Cao/hunyuan1763/releases) 下载最新的 `hunyuan1763-site-*.zip`（里面是做好的整站，包括约 155 MB 的三维模型）。
2. 解压，双击 `启动本地预览.bat`（Windows），或者在解压出的文件夹里运行：
   ```bash
   node server.mjs            # 有 Node.js 时
   python3 -m http.server 8000  # 或者用 Python
   ```
3. 浏览器打开 <http://localhost:8000/index.html>。

直接双击 `index.html` 也能看，三维页面会改为现场生成建筑，打开会慢一些。

### 想改代码、自己构建

需要 Node.js 18 以上（开发时用的是 Node 20/22）。

```bash
git clone https://github.com/Daling-Cao/hunyuan1763.git
cd hunyuan1763/网站/龟城3D源码
npm install
node build.mjs          # 导出全部建筑和民居 GLB，打包出 网站/龟城3D.html 和 网站/models/
cd 民居样板 && node build.mjs && cp dist/*.html ../../   # 民居样板、火炕、树木、街巷规划几个专题页
```

完整的构建流程、每一步生成什么文件、怎样只重建一座建筑，见 [开发指南](docs/开发指南.md)。

## 怎么用

| 操作 | 电脑 | 手机 / 平板 |
|---|---|---|
| 看全城 | 鼠标左键拖动旋转，右键平移，滚轮缩放 | 单指旋转，双指缩放 |
| 找地方 | 左上「🔍 找地方」，可以搜建筑和街巷 | 同左 |
| 看一座建筑 | 单击建筑弹出卡片；双击拆解 | 点建筑 |
| 拆解 / 搭建 | 空格拆解，← → 逐层；底部滑块拖层数 | 卡片里的按钮和滑块 |
| 进城走走 | 右上「🚶 逛城」；WASD 或方向键走，Shift 跑，空格跳，V 换视角，E 开门、对话 | 左半屏虚拟摇杆，右侧 ✋ 开门、跳、换视角按钮 |
| 游戏 | 右上「🎮 游戏」；J 打开任务簿，F 互动 | 同左（按钮） |
| 白天 / 夜晚 | 顶栏「☀ 白天 / 🌙 夜晚 / 🕐 同步」 | 同左 |

网址参数（做链接、截图时有用）：

| 参数 | 作用 |
|---|---|
| `?b=gulou` | 打开时直接飞到某座建筑（id 见 [架构](docs/架构.md#建筑-id)） |
| `&explode=1` / `&cut=1` / `&build=3` | 打开就是拆解 / 剖开 / 搭到第 3 层 |
| `?walkb=yongansi` | 直接在某座建筑门口开始步行 |
| `?walk=x,z,yaw,pitch` | 在指定坐标开始步行 |
| `?scene=weststreet` / `?scene=commerce` | 西关街漫游 / 商业街场景 |
| `?debug=1` | 显示调试按钮和全部标签 |
| `?noglb=1` | 不读预生成的 GLB，全部现场生成（调试建筑代码时用） |

## 仓库结构

```
hunyuan1763/
├─ 网站/                     ← 网站本体（部署时上传这个文件夹）
│  ├─ index.html             首页：龟城图解、时间轴、州志十七图、长官乡贤、灾异年表
│  ├─ 龟城3D.html            三维古城（由 龟城3D源码 构建生成）
│  ├─ 浑源民居样板_院落.html 等  民居、火炕、树木、街巷规划专题页（构建生成）
│  ├─ data.js / records.js / hist.js / commerce.js   首页数据
│  ├─ hunyuan-environment.js 浑源当地时间、日月位置、天气、白天/夜晚切换
│  ├─ hunyuan-night.js       街巷夜景灯光
│  ├─ img/                   州志木刻图（公有领域）
│  ├─ qingyuan/              晴远楼考证页（照片不随仓库发布，见该目录说明）
│  ├─ server.mjs / 启动本地预览.bat   本地预览服务器
│  ├─ models/                ← 构建生成，不在仓库里（Release 包里有）
│  └─ 龟城3D源码/            三维古城全部源码
│     ├─ src/                主程序（three.js）
│     │  ├─ buildings/       每座古建筑一个文件
│     │  └─ …                城市、民居、人物、步行、游戏、夜景、触屏……
│     ├─ 民居样板/           民居建造工具箱和专题页（院落、火炕、树木、街巷数据库）
│     ├─ people/             人物与牲口素材（Quaternius / KayKit，CC0）
│     ├─ template.html       三维页面外壳
│     ├─ build.mjs           一键构建
│     └─ README.md           ★ 开发日志（每次改动的原因和做法，2026-11 起）
├─ 数据/                     结构化史料：时间轴、天灾、知州全表、长官、街巷数据库
├─ 资料/                     考证笔记：沿革、地图疆域、古城文物、天灾、长官、战争、州志原文识读、神川八景诗……
├─ 部署包/deploy.sh          一键部署到自己的 VPS（nginx）
└─ docs/                     项目文档（见下）
```

## 文档

| 文档 | 内容 |
|---|---|
| [docs/架构.md](docs/架构.md) | 整体架构：页面组成、三维程序的模块分工、数据流、资源加载与缓存、夜景与环境系统 |
| [docs/开发指南.md](docs/开发指南.md) | 开发环境、构建流程、怎样新增一座建筑 / 一种院子 / 一条史料、调试与验证、编码规矩 |
| [docs/部署.md](docs/部署.md) | 本地预览、放到 nginx 服务器、deploy.sh 用法、常见 404 问题 |
| [docs/史料与考证方法.md](docs/史料与考证方法.md) | 用了哪些史料、证据分级、有争议的说法怎么处理、图片版权原则 |
| [docs/路线图.md](docs/路线图.md) | 接下来想做的事和长期期望 |
| [网站/龟城3D源码/README.md](网站/龟城3D源码/README.md) | 三维古城的开发日志（按日期记录每次改动） |
| [网站/龟城3D源码/民居样板/README.md](网站/龟城3D源码/民居样板/README.md) | 民居工具箱：剖面数据格式、院落组合、街巷复原规划 |
| [CONTRIBUTING.md](CONTRIBUTING.md) | 怎样参与：纠错、补史料、提代码 |

## 技术栈

- [three.js](https://threejs.org/) 0.170（渲染、CSS2D 标签）、[three-mesh-bvh](https://github.com/gkjohnson/three-mesh-bvh)（步行碰撞）
- [esbuild](https://esbuild.github.io/)（打包成单个 HTML）
- [glTF-Transform](https://gltf-transform.dev/) + [meshoptimizer](https://github.com/zeux/meshoptimizer)（离线导出、压缩 GLB）
- 纯静态网站，不需要后端；游戏存档放在浏览器 localStorage（`hunyuan-game`）
- 天气：[Open-Meteo](https://open-meteo.com/)（免费、无需密钥）

所有建筑、民居、树木、贴图都由代码生成，没有用建模软件手工建模。

## 许可

- **代码**（`.js` `.mjs` `.py` `.sh` `.html` 模板等）：[MIT](LICENSE)
- **内容**（`资料/`、`数据/` 里的考证文字和数据表，页面上的讲解文字，以及代码生成的三维模型）：[CC BY-SA 4.0](LICENSE-CONTENT.md)
- 乾隆《浑源州志》（1763）原书图文属公有领域。
- 第三方素材各按原许可，见 [CREDITS.md](CREDITS.md)。

转载或二次创作请署名「浑源 1763 / Hunyuan 1763」并附仓库链接。

## 致谢

感谢所有整理浑源地方史的学者和写作者，尤其是韩众城先生的浑源古城系列文章，以及公众号「北岳文史研究」。完整名单和来源见 [CREDITS.md](CREDITS.md) 与 [资料/09_来源总表.md](资料/09_来源总表.md)。

如果你是浑源人、熟悉老城，或者手里有老照片、老地图，非常欢迎通过 Issue 告诉我们哪里做错了。

---

## English summary

**Hunyuan 1763** is an open-source, browser-based 3D reconstruction of the walled city of Hunyuan in northern Shanxi, China, based on the city map in the *Hunyuan Zhouzhi* gazetteer printed in 1763 (Qianlong 28).

- Fly over the octagonal "turtle city", click any of 20+ temples, gates and government compounds, explode them layer by layer, watch them being built, or cut them open.
- Walk the streets in first or third person, open doors, enter courtyards and houses; touch controls on phones.
- Sun, moon and weather follow real local time and live weather in Hunyuan (or pin day/night manually).
- An optional game mode with townspeople, errands, money and house buying.
- A history site with an annotated city map, a 2,000-year timeline, the 17 woodblock plates of the gazetteer, officials, and a disaster chronicle.

Everything is procedurally generated with three.js; the whole site is static. Documentation is in Chinese (`docs/`). Code is MIT, content is CC BY-SA 4.0.

Quick start: download the site package from Releases, unzip, run `node server.mjs` (or `python3 -m http.server 8000`), open `http://localhost:8000/index.html`.
