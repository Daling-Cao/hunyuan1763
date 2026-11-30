import { build } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));
process.chdir(dir);
const parentRoot = path.resolve(dir, '..');
fs.mkdirSync('dist', { recursive: true });

const oneThree = {
  name: 'one-three',
  setup(b) {
    b.onResolve({ filter: /^three(\/|$)/ }, async a =>
      a.pluginData === 'x' ? undefined : b.resolve(a.path, { resolveDir: parentRoot, kind: a.kind, pluginData: 'x' })
    );
  },
};

const only = process.argv[2];
const MAPJPG = fs.existsSync('../map.jpg') ? 'data:image/jpeg;base64,' + fs.readFileSync('../map.jpg').toString('base64') : '';
for (const [entry, tpl, out] of [
  ['src/preview.js', 'template.html', '浑源民居样板_院落.html'],
  ['src/citytest.js', 'template_city.html', '浑源民居_全城试验.html'],
  ['src/kangpage.js', 'template_kang.html', '火炕讲解.html'],
  ['src/treepage.js', 'template_tree.html', '晋北常见树木.html'],
  ['src/planpage.js', 'template_plan.html', '浑源龟城_街巷复原规划.html'],
]) {
  if (only && !out.includes(only)) continue;
  const r = await build({ absWorkingDir: dir, entryPoints: [entry], bundle: true, minify: true, write: false, format: 'iife', plugins: [oneThree] });
  const js = r.outputFiles[0].text.replace(/<\/script/g, '<\\/script');
  fs.writeFileSync('dist/' + out, fs.readFileSync(tpl, 'utf8').replace('__MAP__', () => MAPJPG).replace('/*BUNDLE*/', () => js));
  console.log('ok', out, (js.length / 1024).toFixed(0), 'KB');
}
