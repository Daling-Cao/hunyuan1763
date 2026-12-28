# 预制资产

这里的文件**不能由源码重新生成**，所以直接放进仓库。`build.mjs` 构建时会把它们复制到 `dist/models/`，并自动生成离线副本。

| 文件 | 说明 |
|---|---|
| `wenmiao-site-047634370011.glb` | 文庙（学宫）精修模型。先由代码生成，再参照现场照片在 Blender 里校正屋顶和比例（2026-11-11，v6）。约 16 MB |
| `wenmiao-site-loader-047634370011.js` | 文庙模型的加载器：HTTP 下读 GLB，`file://` 下读 `.embedded.js` 离线副本 |
| `yongansi/*.webp` | 永安寺实物照片贴图 35 张（Patrick20242023，CC BY-SA 4.0，经校正拼接，见 `CREDITS.md`） |

文件名里的 `047634370011` 是模型版本号，`template.html` 里引用的是同一个版本号。换新的文庙模型时，三处一起改。

许可：CC BY-SA 4.0（见仓库根目录 `LICENSE-CONTENT.md`）。
