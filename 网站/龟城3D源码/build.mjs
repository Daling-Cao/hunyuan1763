// Node.js 完整打包脚本（无需安装 Python 即可运行：node build.mjs [可选建筑id...] 或 node build.mjs --skip-glb）
// 用法：
//   node build.mjs              导出全部精细建筑 GLB + 民居预制 GLB + 打包 龟城3D.html
//   node build.mjs yuanjuesita  只重导指定建筑 GLB + 更新预制资产与 龟城3D.html
//   node build.mjs --bundle-only 只重打 hist.js、people-data.js、民居资产与 龟城3D.html（保留现有建筑 GLB）
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
process.chdir(root);
const siteDir = path.resolve(root, '..');
const siteModels = path.join(siteDir, 'models');
const distDir = path.join(root, 'dist');
const distModels = path.join(distDir, 'models');
fs.mkdirSync(distModels, { recursive: true });

const args = process.argv.slice(2);
const bundleOnly = args.includes('--bundle-only');
const onlyIds = args.filter(a => !a.startsWith('--'));

const run = (script, extra = []) => {
  console.log('▸ node', script, ...extra);
  execFileSync(process.execPath, [script, ...extra], { stdio: 'inherit', cwd: root });
};

// 1. 先把网站现有已验证的建筑 GLB 同步一份到 dist/models，确保部分导出或 --bundle-only 时 GLB_VER 完整一致
if (fs.existsSync(siteModels)) {
  const tpl = fs.readFileSync(path.join(root, 'template.html'), 'utf8');
  const wmMatch = tpl.match(/wenmiao-site-loader-([a-f0-9]+)\.js/);
  const wmRev = wmMatch ? wmMatch[1] : '';
  for (const f of fs.readdirSync(siteModels)) {
    const src = path.join(siteModels, f);
    if (!fs.statSync(src).isFile()) continue;
    if (f.startsWith('wenmiao')) {
      if (wmRev && f.includes(wmRev)) fs.copyFileSync(src, path.join(distModels, f));
      continue;
    }
    if (f.endsWith('.glb') || f.endsWith('.offline.js') || f === 'gate-site-loader.js' || /^gate-.*\.embedded\.js$/.test(f)) {
      fs.copyFileSync(src, path.join(distModels, f));
    }
  }
}

// 1b. 预制资产（prebuilt/）：文庙是照片引导、在 Blender 里精修的模型，不能由源码重新生成，
//     仓库里直接附带 GLB 和加载器；离线副本 .embedded.js 由这里从 GLB 生成。
const prebuilt = path.join(root, 'prebuilt');
if (fs.existsSync(prebuilt)) {
  for (const f of fs.readdirSync(prebuilt)) {
    if (!/\.(glb|js)$/.test(f)) continue;
    const dst = path.join(distModels, f);
    if (!fs.existsSync(dst)) fs.copyFileSync(path.join(prebuilt, f), dst);
    const m = f.match(/^(wenmiao-site-[a-f0-9]+)\.glb$/);
    const emb = m && path.join(distModels, m[1] + '.embedded.js');
    if (emb && !fs.existsSync(emb)) {
      const b64 = fs.readFileSync(path.join(prebuilt, f)).toString('base64');
      fs.writeFileSync(emb, `window.__HUNYUAN_WENMIAO_DATA_URL="data:model/gltf-binary;base64,${b64}";\n`, 'utf8');
    }
  }
}

// 1c. 永安寺实物照片贴图：prebuilt/yongansi/*.webp → dist/models/yongansi/，并打一份双击打开时用的离线副本
const yaPhotos = path.join(prebuilt, 'yongansi');
if (fs.existsSync(yaPhotos)) {
  const out = path.join(distModels, 'yongansi'), all = {};
  fs.mkdirSync(out, { recursive: true });
  for (const f of fs.readdirSync(yaPhotos).filter(f => f.endsWith('.webp')).sort()) {
    const buf = fs.readFileSync(path.join(yaPhotos, f));
    fs.writeFileSync(path.join(out, f), buf);
    all[f.slice(0, -5)] = 'data:image/webp;base64,' + buf.toString('base64');
  }
  fs.writeFileSync(path.join(distModels, 'yongansi-photo.offline.js'), `window.hunyuanYonganPhoto=${JSON.stringify(all)};\n`, 'utf8');
}

// 2. 导出精细建筑 GLB（跳过由定制加载器接管的 wenmiao，除非显式指定 wenmiao）
if (!bundleOnly) {
  if (onlyIds.length) {
    run('export_glb.mjs', onlyIds);
  } else {
    const { DETAILED } = await import('./src/registry.js');
    const ids = DETAILED.map(d => d.id).filter(id => id !== 'wenmiao');
    run('export_glb.mjs', ids);
  }
}

// 2b. 四座城门的离线副本和加载器（城门 GLB 变了才需要重新生成）
if (!bundleOnly || !fs.existsSync(path.join(distModels, 'gate-site-loader.js'))) run('gen_gate_cache.mjs', [distModels]);

// 3. 历史数据、人物素材、城基与民居预制模型
run('gen_hist.mjs');
run('pack_people.mjs');
run('export_minju.mjs');

// 4. 复制共享环境与夜景脚本到 dist
for (const asset of ['hunyuan-environment.js', 'hunyuan-night.js', 'hunyuan-lighting-preview.js']) {
  const src = path.join(siteDir, asset);
  if (fs.existsSync(src)) fs.copyFileSync(src, path.join(distDir, asset));
}

// 5. 计算所有 GLB 指纹（与网站/models 完全对齐）
const h = crypto.createHash('sha1');
for (const f of fs.readdirSync(distModels).sort()) {
  if (f.endsWith('.glb')) h.update(fs.readFileSync(path.join(distModels, f)));
}
const ver = h.digest('hex').slice(0, 10);

// 6. 打包 bundle.js 并合成 dist/龟城3D.html
run('bundle.mjs');
const peopleVer = fs.readFileSync(path.join(distDir, 'people-ver.txt'), 'utf8').trim();
const js = fs.readFileSync(path.join(distDir, 'bundle.js'), 'utf8')
  .replace(/<\/script>/g, '<\\/script>')
  .replace('__GLBVER__', ver)
  .replace('__PEOPLEVER__', peopleVer);
const mp = 'data:image/jpeg;base64,' + fs.readFileSync(path.join(root, 'map.jpg')).toString('base64');
let t = fs.readFileSync(path.join(root, 'template.html'), 'utf8').replace('__MAP__', mp);
const i = t.indexOf('__JS__');
t = t.slice(0, i) + js + t.slice(i + 6);
fs.writeFileSync(path.join(distDir, '龟城3D.html'), t, 'utf8');
console.log(`✓ dist/龟城3D.html 已生成（${Math.floor(t.length / 1024)} KB，GLB_VER=${ver}，PEOPLE_VER=${peopleVer}）`);
