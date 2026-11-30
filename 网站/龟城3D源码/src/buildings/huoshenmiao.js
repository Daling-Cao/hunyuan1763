import * as THREE from 'three';
import { courtyardTemple } from './courtyardTemple.js';
import { box, cyl, columnsRect, beamRect } from '../parts.js';
import { gableRoof } from '../roof.js';
import { at, hall } from './yongansi.js';

// 浑源城图确定门—中殿—后殿的轴线。细部为北方地方庙宇类比，非原貌实测。
// 参照：山西大学赵家庄火神庙调查、新密市政府南关火神庙介绍。
// 庙前社戏见韩众城地方史；台的位置、形式及两侧配房均为设计推定。
const core = courtyardTemple({
  id: 'huoshenmiao', name: '火神庙', plaque: '火神廟',
  half: 16.5, north: -25, south: 23, hallZ: -5.5, hallDepth: 3.5, rear: true,
  courtDesc: '依据浑源乾隆城图保留门、殿、后部小殿与围院。',
});
function build(M, L) {
  const { layers } = core.build(M, L);
  const grey = { ...M, tile: M.tileGrey, ridge: M.ridgeGrey, eaveEdge: M.eaveGrey };
  function layer(name, desc, fn) {
    const group = new THREE.Group(); group.name = name; fn(group);
    layers.push({ group, name, desc });
  }
  // 前出廊与拜殿的组合仅参照新密实例；尺寸、屋面接法为本项目推定。
  layer('中殿前拜廊（类比推定）', '参考新密南关火神庙的前廊、拜殿，补入开放拜廊；不是浑源实测构件。', g => {
    g.add(box(14.2, .45, 3.2, M.stone, 0, .225, .45));
    for (const x of [-6.3, -2.1, 2.1, 6.3]) {
      g.add(cyl(.24, 3.5, M.column, x, .45, 1.7));
      g.add(cyl(.37, .22, M.stone, x, .45, 1.7));
    }
    g.add(box(13.1, .32, .28, M.beamRaw, 0, 3.8, 1.7));
    for (const x of [-6.3,-2.1,2.1,6.3]) g.add(box(.24,.25,3.6,M.beamRaw,x,3.65,.2));
    g.add(at(gableRoof({half:7.15,w:2.05,y0:4.05,y1:5.15,axis:'x',thick:.18},grey),0,0,.3));
  });
  layer('木格窗与门额（推定）', '增加可见的窗框、棂条和门额，纹样与色彩为类比设计。', g => {
    for (const x of [-4.8,4.8]) {
      g.add(box(3.2,1.9,.12,M.door,x,2.85,-1.7));
      for (const y of [1.86,3.84]) g.add(box(3.4,.14,.18,M.beamRaw,x,y,-1.55));
      for (const dx of [-1.62,1.62]) g.add(box(.14,2.12,.18,M.beamRaw,x+dx,2.85,-1.55));
      for(let j=-6;j<=6;j++)g.add(box(.055,1.8,.1,M.beamRaw,x+j*.23,2.85,-1.5));
      for(let j=-2;j<=2;j++)g.add(box(3.1,.055,.1,M.beamRaw,x,2.85+j*.32,-1.41));
    }
  });
  for(const side of [-1,1]) {
    layer(`${side<0?'西':'东'}侧配房（类比推定）`, '借鉴北方地方庙宇的侧向配房，非浑源城图可确认的单体；门朝院心。', g => {
      const h=hall({hx:5,hz:2.3,bx:3,bz:2,base:.6,colH:3.1,r:.24,doors:[[1],[]],doorMat:M.door,solid:e=>!(e.ang===0&&e.i===1),roofM:grey},M);
      g.add(at(h,side*12.2,0,9,side<0?Math.PI/2:-Math.PI/2));
    });
  }
  layer('殿内供案（陈设推定）', '以供案表现祭祀空间，未补入缺乏浑源依据的特定火神塑像。', g => {
    g.add(box(4.1,.22,1.15,M.beamRaw,0,1.95,-6.8));
    for(const x of [-1.7,1.7])for(const z of [-7.18,-6.42])g.add(box(.19,.9,.19,M.beamRaw,x,1.45,z));
    for(const x of [-1.3,1.3]){g.add(cyl(.13,.24,M.stone,x,2.06,-6.8));g.add(cyl(.065,.42,M.column,x,2.3,-6.8));}
  });
  layer('庙前戏台台基（位置推定）', '地方史记有火神庙前戏台；这里用庙外朝北的台基表现社戏，位置、尺寸和建造年代均未获确证。', g => {
    g.add(box(11.2,1.2,6.2,M.brick,0,.6,35));
    g.add(box(11.6,.18,6.6,M.stone,0,1.29,35));
    for(let i=0;i<4;i++)g.add(box(2.4,(4-i)*.3,.4,M.stone,0,(4-i)*.15,31.6-i*.4));
  });
  layer('庙前戏台木架与灰瓦顶（形式推定）', '参照北方传统戏台作简化表达；没有将外地戏台的年代、匾额或装饰当作浑源史实。', g => {
    const p=new THREE.Group();
    p.add(columnsRect(4.8,2.35,3,1,1.38,3.35,.24,M));
    p.add(beamRect(4.8,2.35,3,1,4.35,.35,.28,M));
    p.add(box(9.1,2.65,.24,M.door,0,2.85,2.35));
    for(const x of [-4.8,4.8])p.add(box(.24,2.65,2.4,M.door,x,2.85,1.2));
    p.add(gableRoof({half:5.25,w:3.2,y0:4.9,y1:6.65,axis:'x',thick:.2},grey));g.add(at(p,0,0,35));
  });
  // 原核心说明不再声称没有附加类比细节。
  layers[7].desc='主体灰瓦坡顶采用北方庙宇常见形式；具体屋架、尺度、脊饰均属推定，并非浑源原构测绘。';
  return { layers };
}
export default { ...core, build, era:'乾隆城图布局；地方史与外地实例类比复原',
  walkStart:[9,0,42], footprint:[-17.5,-26,17.5,39],
  cam:{near:[49,42,78],targetY:2,explode:[65,100,120],explodeTargetY:25},shadowR:48 };
