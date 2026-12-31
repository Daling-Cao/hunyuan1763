2026-12-26 圆觉寺塔第一轮精修已同步到本地网站的龟城3D.html、models/yuanjuesita.*、圆觉寺塔.html。独立预览在源码目录用 node preview-yuanjue.mjs 重新生成。Chrome HTTP 和 file 模式验证通过，5 项现有测试通过。docs/yuanjue 中 old 和 final 为同机位截图。
待核实：实测剖面及各层尺寸、砖雕造像与题记、原壁画残迹。尚未更新 Godot。下一步先核对照片及玩家视角性能。
2026-12-26 第二轮精修已同步到本地网站。砖雕高度场在 src/buildings/yuanjue-relief.js；新增左右龛、力士、狮子、塔心壁画和八面切换。Chrome 检查 40 种切换组合。新模型含院落约66.5万三角形，需继续在城市环境评估性能。
2026-12-26 第三轮塔心室彩画已同步本地网站。七壁和藻井分别使用 yuanjue-mural.js 与 yuanjue-ceiling.js 内嵌 WebP，预览页壁画、细看支持方向键逐面切换。Chrome 离线验证七面及藻井，项目 5 项测试通过。
2026-12-26 第四轮按用户外墙特写重塑力士和方形花板，同步网站及独立预览。3D打印/圆觉寺塔 包含 4 个独立 U1 工程、STL、实网格渲染和说明。Snapmaker Orca 2.4.3 已逐个切片，尚未实打。
2026-12-27 永安寺大殿精修已同步本地网站：龟城3D.html、永安寺.html、hist.js、models/yongansi.*、models/yongansi/、models/yongansi-photo.offline.js。备份在 网站/龟城3D源码/备份/永安寺精修前_20261227。截图在 docs/yongansi。预览页经 HTTP 和 file 模式验证，主页面验证了白天步行进殿，5 项测试通过。
待办：天王殿、配殿、朵殿、戏台仍是旧的估算模型；未在真实显卡和手机上测性能；未更新 Godot。
2026-12-28 圆觉寺塔和永安寺精修提交到 GitHub main，由服务器 server-deploy.sh 上线。访问统计（统计服务、tongji.js、隐私.html）没有提交，隐私页的负责人信息还没填。

## 2026-12-31 文庙复原说明

首页地图第 5 点可直达图文页和泮池。龟城与文庙独立页使用同一份说明，支持看此处、通读全部。首次构建在 网站/龟城3D源码 运行 node build.mjs，再运行 npm test。模型 25 层、28 个预览视角。网站需同步 index.html、龟城3D.html、文庙.html、文庙复原说明.html、hist.js 和 dist/models 下同版模型及离线数据。参考 docs/wenmiao/复原说明.md。
