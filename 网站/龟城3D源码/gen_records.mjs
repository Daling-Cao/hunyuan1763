// 从 数据/*.csv 生成 网站/records.js（历任长官与知州全表、天灾与祥异年表、兵燹与抗战纪事）
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const DATA = path.join(ROOT, '数据');
const SITE = path.join(ROOT, '网站');

function parseCSV(text) {
  const lines = text.replace(/^\uFEFF/, '').trim().split(/\r?\n/);
  const headers = lines[0].split(',');
  return lines.slice(1).filter(Boolean).map(line => {
    const cols = [];
    let cur = '', inQ = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') { inQ = !inQ; continue; }
      if (ch === ',' && !inQ) { cols.push(cur.trim()); cur = ''; continue; }
      cur += ch;
    }
    cols.push(cur.trim());
    return Object.fromEntries(headers.map((h, idx) => [h.trim(), cols[idx] ?? '']));
  });
}

// 1. 天灾与祥异（数据/天灾.csv）
const disasters = parseCSV(fs.readFileSync(path.join(DATA, '天灾.csv'), 'utf8')).map(r => ({
  year: Number(r.year),
  era: r.era,
  type: r.type,
  summary: r.summary,
  sources: r.sources,
  note: r.note,
}));

// 2. 重点人物故事卡（数据/长官.csv + 05_历任长官.md 校正补充）
const rawOfficials = parseCSV(fs.readFileSync(path.join(DATA, '长官.csv'), 'utf8'));
const correctionMap = {
  '董锡': { title: '知州', origin: '浙江会稽', degree: '监生', start: '1490（弘治三年）', story: '才性廉明，练达百废，振兴扩建学宫，纂修弘治《浑源州志》，升宗人府经历。', badge: '🏛 修志兴学' },
  '张述龄': { start: '万历间', story: '刊刻万历《恒岳志》，缮完学宫、文昌阁、魁星楼，种官道树；去任后士民塑像于文昌阁祀之。', badge: '🏗 营建修志' },
  '张崇德': { origin: '辽东籍昌黎', degree: '贡生', start: '1658（顺治十五年）', story: '问民疾苦、捐俸救荒、设义仓积谷、于沙河两侧创顺成街通贸易、纂顺治《州志》《恒岳志》、奏请荣尔奇入祀名宦。', badge: '🏛 灾后重建' },
};
const notableOfficials = rawOfficials
  .filter(r => r.dynasty !== '当代' && r.story)
  .map(r => {
    const fix = correctionMap[r.name] || {};
    let badge = fix.badge || '';
    if (!badge) {
      if (/殉|被害|牺牲|死其官/.test(r.story)) badge = '🛡 忠烈殉职';
      else if (/修.*志|纂/.test(r.story)) badge = '🏛 纂修方志';
      else if (/祈雨|祷雨/.test(r.story)) badge = '💧 祈雨恤民';
      else if (/营建|修葺|重修/.test(r.story)) badge = '🏗 城池营建';
      else if (/讲论|讲学|教严/.test(r.story)) badge = '📚 兴学育才';
      else if (/作乱|伪/.test(r.title + r.story)) badge = '⚠ 战乱纪事';
      else badge = '⭐ 循吏政绩';
    }
    return {
      dynasty: r.dynasty,
      name: r.name,
      title: fix.title || r.title,
      origin: fix.origin || r.origin,
      degree: fix.degree || r.degree,
      tenure: fix.start || (r.start && r.end ? `${r.start}—${r.end}` : r.start || '年代待详'),
      story: fix.story || r.story,
      badge,
      sources: r.sources,
    };
  });

// 补充乾隆志识读新发现的重要官员（陈渊、杨健、原孕岱、完自成、李敦）
notableOfficials.push(
  { dynasty: '明', name: '陈渊', title: '知州', origin: '湖广巴陵', degree: '举人', tenure: '永乐二十年（1422）', story: '主持将浑源土城增高一丈，并浚深双重护城壕。', badge: '🏗 增筑州城', sources: '乾隆州志卷二、卷五' },
  { dynasty: '明', name: '李敦', title: '学正', origin: '明初', degree: '儒官', tenure: '永乐十二年（1414）前后', story: '教学严而有法，永乐甲午科乡试浑源一科考中四名举人，州志称皆其严教之功。', badge: '📚 一科四举', sources: '乾隆州志卷五' },
  { dynasty: '明', name: '杨健', title: '知州', origin: '山东青城', degree: '监生', tenure: '弘治间', story: '立仓积贮粮食以备凶年荒岁。', badge: '🌾 立仓备荒', sources: '乾隆州志卷五' },
  { dynasty: '明', name: '原孕岱', title: '知州', origin: '陕西三原', degree: '贡生', tenure: '崇祯间', story: '自捐俸禄买地扩建学宫，建「云路」「大成」「腾蛟起凤」三座牌坊。', badge: '🏗 捐俸扩学', sources: '乾隆州志卷五' },
  { dynasty: '清', name: '完自成', title: '知州', origin: '辽东', degree: '贡生', tenure: '顺治九年（1652）', story: '事亲至孝，牧民仁慈，浑源百姓传唱「青天爱日」之谣，后升汝宁知府。', badge: '⭐ 青天爱日', sources: '乾隆州志卷五' },
);

// 浑源本土历史人物（来自 05_历任长官.md 第五节）
const locals = [
  { era: '金末元初', name: '刘祁（1203—1250）', role: '史学家 · 《归潜志》作者', story: '浑源人，御史刘从益之子。亲历金都汴京之围，回乡隐居玉泉山「归潜堂」撰成《归潜志》十四卷，元修《金史》多采其书。', src: '《金史》；《归潜志》' },
  { era: '元初', name: '高定', role: '永安军节度使', story: '致仕归乡后捐资重建传法正宗殿等殿宇，永安寺即因他的官职「永安军节度使」得名。', src: '乾隆州志；国保档案' },
  { era: '清道光', name: '栗毓美（1778—1840）', role: '东河总督 · 治河名臣', story: '浑源城内栗家巷人。首创「抛砖筑坝法」以砖代埽治理黄河，卒于河防任上，百姓尊称「河神」，林则徐亲撰墓志铭。', src: '《清史稿》；林则徐墓志' },
  { era: '清末民初', name: '田应璜（1865—1927）', role: '民国国会参议院副议长', story: '浑源蔡村镇海村人，字子琮，光绪甲午科举人。历任湖北来凤、恩施知县；民国元年起任国会参议院议员，1918年当选参议院副议长，1916年任山西大学校长，1926年署理内务总长。', src: '维基百科；山西大学历任校长' },
];

// 3. 乾隆志卷五知州全表（89人）
const roster = parseCSV(fs.readFileSync(path.join(DATA, '知州全表_乾隆志.csv'), 'utf8')).map(r => ({
  dynasty: r['朝代'].split('·')[0],
  name: r['姓名'],
  raw: r['原文(籍贯/出身/任期)'],
  tenure: r['任期'] || (r['原文(籍贯/出身/任期)'].includes('見名宦') ? '见名宦传' : ''),
  deed: r['事迹'],
}));
// 补入纂修者桂敬顺及乾隆后修志知州
roster.push(
  { dynasty: '清', name: '桂敬順', raw: '江蘇泰興人 生員 乾隆二十二/二十三年任', tenure: '乾隆二十三年起', deed: '乾隆二十八年（1763）纂修《渾源州志》十卷、卷首十七圖' },
  { dynasty: '清', name: '孔廣培', raw: '浙江蕭山人 同治四年（1865）任', tenure: '同治四年起', deed: '同治九年（1870）增刊州志，重修渾源州城' },
  { dynasty: '清', name: '賀澍恩', raw: '光緒六年（1880）任', tenure: '光緒六年起', deed: '丁戊奇荒後纂《渾源州續志》十卷（1881）' },
);

// 4. 烽火与兵防纪事（来自 06_战争与烽火.md 与 10_乾隆州志原文识读.md）
const wars = [
  { year: '311', title: '拓跋鲜卑入驻崞山', tag: '古代边塞', text: '西晋并州刺史刘琨将崞县（今浑源西）等五县之地让予代公拓跋猗卢，换取援军；北魏建国后此地成为平城京畿门户。', src: '《晋书》；《魏书》' },
  { year: '936', title: '燕云割让与宋辽界山', tag: '古代边塞', text: '后晋割燕云十六州入辽，浑源属辽应州，南侧恒山诸口与磁窑峡成为宋辽百余年对峙前线。', src: '《辽史》；地方军事史' },
  { year: '1422—1574', title: '明代增壕与万历包砖', tag: '城防营造', text: '永乐间调安东中屯卫官军2446员驻守，知州陈渊增高城墙一丈；万历二年（1574）侍郎吴兑疏请砖石包砌，设垛口707、敌台17、楼橹11。', src: '乾隆《浑源州志》卷二、卷四' },
  { year: '1648—1649', title: '姜瓖之变与戊子兵燹', tag: '明清易代', text: '大同总兵姜瓖反清，浑源守备唐虎附乱害死知州荣尔奇；顺治六年（1649）三月清军破城，西门楼焚毁，全州人口由明末12,121口骤降至3,205口。', src: '乾隆州志；曾伟论文' },
  { year: '清代定制', title: '二十五汛与营库火器', tag: '清代兵制', text: '清代于乱岭关、磁窑、枪峰岭、王庄堡等设25处汛防；营储毒虎炮20位、三眼铳89杆、鸟枪54杆，张崇德捐俸储火药八百斤于衙库。', src: '乾隆《浑源州志》卷四兵制' },
  { year: '1937.09—11', title: '西门炮火与乱岭关伏击', tag: '抗日战争', text: '1937年9月中旬日军炮轰平川门（西门）占领县城；11月27日八路军晋察冀军区第一支队于浑源—广灵间乱岭关设伏，歼敌二百余人。', src: '大同日报《烽火恒山》' },
  { year: '1941—1944', title: '枪风岭围困战与二岭地道', tag: '抗日战争', text: '民兵以地雷与断水战术围困城东南枪风岭日军据点，迫敌弃堡夜逃；二岭村构筑三千余米抗日地道。1944年8月县委书记穆岳牺牲，1945年浑源解放。', src: '大同党史与文保资料' },
];

const out = `// 由 龟城3D源码/gen_records.mjs 自动从 ../数据/*.csv 与 ../资料/ 生成
window.HY_RECORDS = ${JSON.stringify({ disasters, notableOfficials, locals, roster, wars }, null, 2)};
`;
fs.writeFileSync(path.join(SITE, 'records.js'), out, 'utf8');
console.log(`✓ 网站/records.js 已生成：天灾 ${disasters.length} 条，名宦良吏 ${notableOfficials.length} 人，乡贤 ${locals.length} 人，知州全表 ${roster.length} 人，兵防战事 ${wars.length} 条`);
