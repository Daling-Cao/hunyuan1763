// 历史商业活动的概略范围；古图没有标出这些店址。
// 原图坐标2000×1377。区域定位依据州志与韩众城地方史，不作为地籍边界。
(() => {
  const map=document.getElementById('mapbox'),card=document.getElementById('card');
  if(!map||!card)return;
  const NS='http://www.w3.org/2000/svg';
  const svg=document.createElementNS(NS,'svg');
  svg.setAttribute('viewBox','0 0 2000 1377');svg.setAttribute('aria-hidden','true');svg.classList.add('commerce-area');
  svg.innerHTML=`<defs><pattern id="tradeHatch" width="20" height="20" patternUnits="userSpaceOnUse" patternTransform="rotate(-35)"><path d="M0 0V20" stroke="#a36a26" stroke-opacity=".16" stroke-width="5"/></pattern></defs>
    <path class="trade-fill" d="M40 590 Q150 535 260 595 L310 800 Q480 1060 700 1235 L1040 1300 L1010 1350 L600 1350 Q240 1220 45 900 Z"/>
    <path d="M40 590 Q150 535 260 595 L310 800 Q480 1060 700 1235 L1040 1300 L1010 1350 L600 1350 Q240 1220 45 900 Z" fill="url(#tradeHatch)"/>
    <path d="M420 690L560 700L700 690L865 690L1000 680L1140 695L1280 690L1440 700L1600 685L1740 670" class="trade-street"/>
    <ellipse cx="1015" cy="656" rx="75" ry="25" class="trade-market"/>
    <path d="M210 760Q305 975 520 1135L850 1295" class="trade-route"/>
    <g class="trade-caption"><rect x="38" y="1080" width="300" height="86" rx="12"/><text x="58" y="1116">西关—木市一带</text><text class="trade-sub" x="58" y="1147">商业活动概略范围</text></g>`;
  map.appendChild(svg);
  const sites=[
    {id:'cityFood',x:490,y:746,name:'城内食肆',type:'普通饭食、饮酒',kind:'food',
      text:'在城内东西大街沿线示意布置普通食肆，门前设桌凳、酒坛，表现居民与行旅吃饭歇脚。具体店址、店名和外观为推定。',
      basis:'地方史记载城内东西大街的沿街商业；饮酒生活另见州志风俗篇。这家店为场景创作，没有原址确证。'},
    {id:'cityCloth',x:750,y:640,name:'布铺',type:'布匹、日用织物',kind:'shop',
      text:'用布卷、柜台和临街门脸表现普通布铺。布铺、米粮铺等分散在立体场景的沿街空地，布局经过避让现有建筑与通道。',
      basis:'具体经营品类与位置是获授权的普通商铺场景推定，不是旧志记载的某家老字号。'},
    {id:'cityGrain',x:1165,y:748,name:'米粮铺',type:'粮食、日常买卖',kind:'shop',
      text:'示意出售粮食的小铺，外摆货箱和盛粮容器。古图没有记录这家店，店址、陈设和规模均为推定。',
      basis:'以城内沿街商业为分布线索，补入普通生活所需的小铺；没有赋予它具体历史店名。'},
    {id:'cityGoods',x:1450,y:748,name:'城内杂货',type:'油盐、杂货',kind:'shop',
      text:'在城内商业街补入油盐、杂货等小本经营门面，与两侧住宅形成日常生活场景。图标只代表附近的示意商铺。',
      basis:'种类与点位为场景推定，不表示该位置存在经过考证的油盐店或杂货老字号。'},
    {id:'cityNoodle',x:1650,y:632,name:'面食铺',type:'普通饭食',kind:'food',
      text:'靠近东段大街示意设置小面食铺，采用单层砖木灰瓦店面，补充街头吃饭、休息的生活内容。',
      basis:'外观、点位及经营内容均为普通商铺的推定表达，没有套用今天的餐馆名称。'},
    {id:'food',x:215,y:960,name:'食肆',type:'吃饭、饮酒',kind:'food',
      text:'用临街小食肆表现旅人和居民吃饭、饮酒的生活。设置桌凳、灶食与酒坛的图示；具体店名、店址及建筑外观均为场景推定。',
      basis:'州志卷七记录宴饮、会饮和节令饮酒；地方史记载西南商贸区铺面、作坊与车马大店。没有找到此处具体酒馆的原址证据。'},
    {id:'inn',x:110,y:790,name:'客店',type:'住宿、歇脚',kind:'inn',
      text:'以传统客店、车马店表现商旅住宿与歇脚，图上用院门和两层房舍作示意。此点不对应一座已确认的历史酒店。',
      basis:'韩众城记述木市街沿线车马大店较多，商贸行旅需要住宿、吃饭；此处只表示适合出现客店的商贸环境。'},
    {id:'shop',x:120,y:590,name:'杂货铺',type:'临街买卖',kind:'shop',
      text:'以柜台、货箱和布幌表现卖日用杂货的小铺，借此说明西关与顺成街一带的商业活动。点位、经营品类与铺面形制均为推定。',
      basis:'乾隆州志卷二明确记载沙河两侧设立市廛、命名顺成街；原文没有给出这家杂货铺。'},
    {id:'stalls',x:480,y:1240,name:'集市摊位',type:'赶集、摆摊',kind:'stall',
      text:'用棚布、货篮和摊架表达定期赶集的场景。摊位可以随集日出现，不表示这里全年固定摆摊。',
      basis:'地方史转引旧志记有西门、顺成街、西关等集市。当前摊位为西南商贸范围内的示意点，不是精确集市边界。'},
    {id:'yamen',x:1010,y:645,name:'州衙前集市',type:'有地点记载',kind:'stall',
      text:'地方史转引顺治州志，记州衙门前有集市，农历逢四开集。圈示范围只表示州衙前方，摊位数量与摆放方式尚无确证。',
      basis:'韩众城《浑源古城的历史传承及遗存（五）》；集日为转引资料，尚未逐条核对顺治原刻本。'},
  ];
  const roof='<path d="M5 24L35 9L65 24L59 27H11Z" fill="#62605a" stroke="#403d35" stroke-width="1.5"/><path d="M14 23L35 14L56 23" fill="none" stroke="#969085" stroke-width="1.5"/>';
  function icon(kind){
    const body=kind==='inn'?'<path d="M15 27H55V57H15Z" fill="#e4d5b6"/><path d="M15 40H55M22 28V40M35 28V40M48 28V40" stroke="#795a3d" stroke-width="2"/><path d="M29 57V44H41V57" fill="#77583a"/><path d="M10 61H60" stroke="#635746" stroke-width="3"/>':
      kind==='stall'?'<path d="M9 24H61L65 33H5Z" fill="#b77b49"/><path d="M13 33V59M57 33V59" stroke="#795a3d" stroke-width="3"/><path d="M13 48H57V55H13Z" fill="#c39561"/><path d="M18 47V39H28V47M39 47V36H50V47" fill="#8b7551" stroke="#675638"/>':
      '<path d="M15 27H55V57H15Z" fill="#e4d5b6"/><path d="M21 57V35H49V57" fill="#72523b"/><path d="M18 46H52V53H18Z" fill="#b48859"/>'+(kind==='food'?'<path d="M25 45Q19 34 27 31M41 45Q47 34 39 31" fill="none" stroke="#e8dbbf" stroke-width="2"/>':'<path d="M23 45V36H32V45M36 45V32H46V45" fill="#d1bc8d"/>');
    return `<svg viewBox="0 0 70 68" aria-hidden="true">${kind==='stall'?'':roof}${body}</svg>`;
  }
  const tools=document.createElement('div');tools.className='commerce-tools';
  tools.innerHTML='<label><input id="commerce-toggle" type="checkbox" checked> 显示商业区域与店铺</label><button type="button" class="commerce-about">范围与史料</button><p>城内大街与衙前集市、城外西关商业范围一并显示。店铺为场景推定；多时期线索不代表1763年同一时点的实测分布。</p><div class="commerce-list"></div><a class="commerce-go3d" href="龟城3D.html?scene=commerce">走进城内商业街 →</a>　<a class="commerce-go3d" href="龟城3D.html?scene=commerce-west">查看城外市井 →</a>';
  map.after(tools);
  const list=tools.querySelector('.commerce-list');
  function references(){return '<div class="src">查阅来源：<br><a href="https://www.shidianguji.com/book/NLG312001067614/chapter/1la73e2709oh0" target="_blank" rel="noopener noreferrer">乾隆《浑源州志》卷二 · 城池</a><br><a href="https://www.shidianguji.com/book/HY4403/chapter/1kshro572uh4i" target="_blank" rel="noopener noreferrer">卷七 · 风俗</a><br><a href="https://www.sohu.com/a/213546376_100016530" target="_blank" rel="noopener noreferrer">韩众城 · 商贸货物集散中心</a><br><a href="https://www.sohu.com/a/208682359_100016530" target="_blank" rel="noopener noreferrer">韩众城 · 古城建筑与民居</a></div>';}
  function show(s){
    document.querySelectorAll('.hs,.commerce-pin,.commerce-list button').forEach(b=>b.classList.remove('on'));
    if(s){document.querySelectorAll(`[data-trade="${s.id}"]`).forEach(b=>b.classList.add('on'));card.innerHTML=`<span class="tag">${s.id==='yamen'?'集市记载 · 范围示意':'店铺场景 · 推定'}</span><h3>${s.name}</h3><div class="when">${s.type}</div><p>${s.text}</p><p class="q">${s.basis}</p>${references()}`;}
    else card.innerHTML='<span class="tag">商业活动分布 · 概略标注</span><h3>城门外的市井生活</h3><div class="when">明清至民国的多时期线索</div><p>赭色区域表示西关、木市与南顺一带的商贸活动范围。城内细线表示东西大街的沿街商业，州衙前另标集市。</p><p>州志明确记录1660年在沙河两侧建屋居住、设立市廛，命名顺成街；清末民国商业街分布的细节主要来自后来的地方史研究。</p><p class="q">古图未画出城外街区的全部尺度与范围，因此虚线边界、路线及食肆、客店、商铺均为概略场景定位。不能当作原址考证或1763年地籍图。</p>'+references();
    if(innerWidth<900)card.scrollIntoView({behavior:'smooth',block:'nearest'});
  }
  for(const [i,s] of sites.entries()){
    const pin=document.createElement('button');pin.type='button';pin.className='commerce-pin';pin.dataset.trade=s.id;
    pin.style.left=s.x/20+'%';pin.style.top=s.y/13.77+'%';pin.innerHTML=icon(s.kind)+`<span>${s.name}</span>`;
    pin.setAttribute('aria-label',s.name+'，'+s.type+'，点击查看依据');pin.title=s.name+' · '+s.type;pin.onclick=()=>show(s);map.appendChild(pin);
    const b=document.createElement('button');b.type='button';b.dataset.trade=s.id;b.textContent=s.name;b.onclick=()=>show(s);list.appendChild(b);
  }
  tools.querySelector('#commerce-toggle').onchange=e=>{const off=!e.target.checked;map.classList.toggle('commerce-hidden',off);list.hidden=off;};
  tools.querySelector('.commerce-about').onclick=()=>show(null);
  // 与建筑热点共享说明卡时清除商业选择状态。
  map.addEventListener('click',e=>{if(e.target.closest('.hs'))document.querySelectorAll('.commerce-pin,.commerce-list button').forEach(b=>b.classList.remove('on'));});
})();
