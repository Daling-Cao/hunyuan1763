// =====================================================================
// 所有文字：铺面招牌、幌子、门匾、对联。
// 改这里 = 改默认文字（重新打包后生效）。
// 也可以在预览页里直接点牌子改字（存在这台电脑的浏览器里）；改满意了点「导出文字」，把结果粘回这里。
// 对联写成「上联|下联」。横匾按清代习惯从右往左排。
// =====================================================================
export const TEXTS = {
  'yijin.gate.plaque': '耕读传家',
  'yijin.gate.couplet': '忠厚传家久|诗书继世长',
  'yijin.zheng.couplet': '天增岁月人增寿|春满乾坤福满门',
  'liangjin.gate.plaque': '积善余庆',
  'liangjin.gate.couplet': '门迎百福|户纳千祥',
  'liangjin.chui.plaque': '竹苞松茂',
  'pumian.sign': '德和成',
  'pumian.flag': '杂货',
  'pumian.gate.couplet': '生意兴隆通四海|财源茂盛达三江',
  'sanhe.gate.plaque': '勤俭持家',
  'yaoyuan.gate.couplet': '向阳门第春常在|积善人家庆有余',
  'yaoyuan.yao.couplet': '五谷丰登|六畜兴旺',
  'jie.1.sign': '德和成', 'jie.1.flag': '杂货',
  'jie.2.sign': '恒顺号', 'jie.2.flag': '酒',
  'jie.3.sign': '义和斋', 'jie.3.flag': '茶食',
  'jie.4.sign': '万福堂', 'jie.4.flag': '药',
  'jie.5.sign': '张记铁铺', 'jie.5.flag': '铁',
  'jie.6.sign': '同心店', 'jie.6.flag': '客',
  'dazhai.gate.plaque': '积厚流光',
  'dazhai.gate.couplet': '传家有道惟存厚|处世无奇但率真',
  'dazhai.chui.plaque': '福寿康宁',
  'nongjia.house.couplet': '一门天赐平安福|四海人同富贵春',
  'nongjia.gate.couplet': '向阳门第春常在|积善人家庆有余',
  'nongjia.doufu.flag': '豆腐',
  'chedian.sign': '车马大店', 'chedian.gate.couplet': '未晚先投宿|鸡鸣早看天',
  'type.fanguan.sign': '聚丰楼', 'type.fanguan.flag': '饭',
  'type.chaguan.sign': '清心茶社', 'type.chaguan.flag': '茶',
  'type.dangpu.sign': '裕丰当',
  'type.cufang.sign': '老陈醋坊', 'type.cufang.flag': '醋',
  'type.youfang.sign': '万盛油坊', 'type.youfang.flag': '油',
  'type.ranfang.sign': '德昌染坊', 'type.ranfang.flag': '染',
  // 龟城东西大街两侧的铺子（2026-11-19）：字号都是编的，示意用
  'dajie.bu.sign': '永顺布庄', 'dajie.bu.flag': '布',
  'dajie.liang.sign': '丰裕粮店', 'dajie.liang.flag': '米',
  'dajie.xie.sign': '步云鞋铺', 'dajie.xie.flag': '鞋',
  'dajie.ke.couplet': '未晚先投宿|鸡鸣早看天',
  'muchang.sign': '恒山木厂', 'muchang.flag': '木',
  // 西关街东口玩法用的三家（兵器铺、成衣铺、甲胄铺）
  'xiguan.bingqi.sign': '兵器铺', 'xiguan.bingqi.flag': '兵',
  'xiguan.chengyi.sign': '成衣铺', 'xiguan.chengyi.flag': '衣',
  'xiguan.jiazhou.sign': '甲胄铺', 'xiguan.jiazhou.flag': '甲',
  'type.shrine.text': '天地三界十方万灵真宰',
  'type.tudi.couplet': '土能生白玉|地可出黄金',
};
export const tx = id => ({ id, text: TEXTS[id] ?? '' });
