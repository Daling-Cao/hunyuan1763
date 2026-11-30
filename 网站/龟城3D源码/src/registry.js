// 龟城 3D 重建 · 建筑名录
// ---------------------------------------------------------------
// 城里每一座古建筑都有一个 id（在 city.js 里定义位置和示意体块）。
// 某座建筑「精细重建」完成后：
//   1. 在 buildings/ 下新建一个文件（照 gulou.js 的样子写），
//   2. 在下面 import 进来，放进 DETAILED 列表。
// 主程序会自动：去掉它在城里的示意体块、换成精细模型、
// 让「拆解 / 逐层搭建 / 剖开」这些按钮对它生效，并在名录里标成「已重建」。
// ---------------------------------------------------------------
import gulou from './buildings/gulou.js';
import dongmen from './buildings/dongmen.js';
import ximen from './buildings/ximen.js';
import nanmen from './buildings/nanmen.js';
import beijige from './buildings/beijige.js';
import zhonglou from './buildings/zhonglou.js';
import paifang from './buildings/paifang.js';
import yongansi from './buildings/yongansi.js';
import yuanjuesita from './buildings/yuanjuesita.js';
import wenmiao from './buildings/wenmiao.js';
import chenghuangmiao from './buildings/chenghuangmiao.js';
import yuhuangge from './buildings/yuhuangge.js';
import huoshenmiao from './buildings/huoshenmiao.js';
import mashenmiao from './buildings/mashenmiao.js';
import zhouzhi from './buildings/zhouzhi.js';
import dusi from './buildings/dusi.js';
import guanshu from './buildings/guanshu.js';
import cangfang1 from './buildings/cangfang1.js';
import cangfang2 from './buildings/cangfang2.js';
import qingyuanlou from './buildings/qingyuanlou.js';

export const DETAILED = [gulou, dongmen, ximen, nanmen, beijige, zhonglou, paifang, yongansi, yuanjuesita, wenmiao, chenghuangmiao, yuhuangge, huoshenmiao, mashenmiao, zhouzhi, dusi, guanshu, cangfang1, cangfang2, qingyuanlou];

// 名录显示顺序与分组（没列进来的会排在最后）
export const GROUPS = [
  { title: '城楼与城墙', ids: ['ximen', 'dongmen', 'nanmen', 'beijige', 'xiguan'] },
  { title: '街市', ids: ['weststreet', 'gulou', 'zhonglou', 'paifang', 'qingyuanlou'] },
  { title: '寺庙', ids: ['yongansi', 'yuanjuesita', 'yuanjuesi', 'wenmiao', 'chenghuangmiao', 'yuhuangge', 'huoshenmiao', 'mashenmiao'] },
  { title: '官署', ids: ['zhouzhi', 'ruxue', 'dusi', 'guanshu', 'cangfang1', 'cangfang2'] },
];
