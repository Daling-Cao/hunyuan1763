// 打包 src/main.js → dist/bundle.js（build.py 调用）
// 民居样板/ 里的代码也 import 'three'：一律从本文件夹的 node_modules 解析，整页只打一份 three
import { build } from 'esbuild';
const root = process.cwd();
const oneThree = { name: 'one-three', setup(b) {
  b.onResolve({ filter: /^three(\/|$)/ }, async a => a.resolveDir === root || a.pluginData === 'x' ? undefined : b.resolve(a.path, { resolveDir: root, kind: a.kind, pluginData: 'x' }));
} };
await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'iife', outfile: 'dist/bundle.js', plugins: [oneThree], logLevel: 'warning' });
