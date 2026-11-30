import { makeMaterials } from './kit.js';
import { openKangDemo } from './kangdemo.js';
// 单独的「火炕讲解」页面（可以放在网站上给孩子看）
openKangDemo(makeMaterials(), { L: 2.7, W: 1.85, standalone: true });
window.__ready = true;
