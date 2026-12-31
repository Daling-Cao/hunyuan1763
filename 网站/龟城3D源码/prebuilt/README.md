# 预制资产

这里的文件**不能由源码重新生成**，所以直接放进仓库。`build.mjs` 读取母版和照片，在 `dist/models/` 生成网站资产及离线副本。

| 文件 | 说明 |
|---|---|
| `wenmiao-site-047634370011.glb` | 文庙（学宫）精修模型。先由代码生成，再参照现场照片在 Blender 里校正屋顶和比例（2026-11-11，v6）。约 16 MB |
| `wenmiao-site-loader-047634370011.js` | 文庙模型的加载器：HTTP 下读 GLB，`file://` 下读 `.embedded.js` 离线副本 |
| `yongansi/*.webp` | 永安寺实物照片贴图 35 张（Patrick20242023，CC BY-SA 4.0，经校正拼接，见 `CREDITS.md`） |

`047634370011` 是文庙 V6 母版。`node build.mjs wenmiao` 执行 `tools/wenmiao/build.mjs` 增补建筑、庭院和陈设，以成品内容生成新版本号，同时更新两个页面、加载器和 `.embedded.js`。更换母版时先用 `tools/wenmiao/check.mjs` 复查节点与坐标。不要用 `export_glb.mjs wenmiao` 覆盖成品。

许可：CC BY-SA 4.0（见仓库根目录 `LICENSE-CONTENT.md`）。
