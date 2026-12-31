import {box,ball,line,post,frame,pi,sides,lathe,label,wood,gold,stone,red,rand} from './craft.mjs';
function leaf(){
 for(let i=0;i<7;i++)box((i-3)*.18,2.34,0,.177,3.17,.112,i%3?'#694236':'#634032');
 for(const s of sides)box(s*.6,2.34,.066,.059,3.17,.037,'#513428');
 for(let i=0;i<7;i++){
   const h=1+i*.439;
   box(0,h,-.086,1.26,.096,.06,wood);
   for(let j=-2;j<=2;j++)ball(j*.245,h,.062,.032,.032,.021,'#a47b46',7);
 }
}
export function gate(){
 for(const s of sides){
   for(const j of sides){
     const x=s*4.4+j*.63;
     frame(x,0,19.112,0,leaf);
     const X=s*4.4+j*.179;
     ball(X,2.086,19.184,.13,.14,.045,'#83623a');
     line(Array.from({length:17},(_,i)=>[X+.092*Math.cos(pi*i/8),2.005+.092*Math.sin(pi*i/8),19.24]),.016,'#b38853',16);
   }
   frame(s*1.41,0,18.48,pi*s/2,leaf);
   for(const z of [18.8,19.2]){
     for(let i=0;i<28;i++){
       let x=s*(i+.5)*.24;
       line([[x-.12,8.19,z],[x,8.28,z],[x+.12,8.19,z]],.031,'#ad9c84',5);
     }
     box(0,8.065,z,13.7,.061,.071,'#82766a');
   }
   line([[s*6.53,8.09,19],[s*6.93,8.32,19],[s*7.18,8.66,19],[s*7.24,8.89,19]],.126,'#867764');
   ball(s*6.92,8.38,19,.25,.135,.18,'#8e816b');
   for(let i=0;i<7;i++)ball(s*(6.73+i*.074),8.49+i*.066,19,.069,.112,.087,'#998873',7);
 }
 box(0,4.61,22.94,.72,1.43,.178,wood);
 label(0,0,4.61,23.036,.64,1.34);
 for(const k of sides){
   box(.35*k,4.61,23.04,.082,1.48,.085,gold);
   box(0,4.61+.705*k,23.04,.84,.084,.085,gold);
   for(const j of sides)ball(.36*k,4.61+j*.7,23.04,.102,.107,.064,gold);
   for(let j=0;j<3;j++){
     const x=k*(2.2+2.2*j);
     box(x,4.93,22.99,.63,.084,.51,wood);
   }
   for(let i=0;i<57;i++){
      const x=-7+i*.25;
      post([x,5.468,19+4.687*k],[x,5.468,19+4.807*k],.104,.104,'#807664',12);
      post([x,5.468,19+4.804*k],[x,5.468,19+4.825*k],.065,.065,'#aa9b80',8);
      post([x,5.26,19+4.65*k],[x,5.26,19+4.713*k],.071,.071,wood,8);
   }
 }
}
export function archive(){
 for(const x of [-4.2,0,4.2]){
  for(let i=0;i<21;i++){
    const a=pi*(i+.5)/21;
    box(x+Math.cos(a)*1.478,2.24+Math.sin(a)*1.478,-62.47,.37,.211,.144,i%2?'#736958':'#837e70',[0,0,a]);
  }
  for(const s of sides)for(let i=0;i<9;i++)box(x+s*1.488,.255+i*.233,-62.47,.371,.224,.15,'#847d6f');
 }
 for(let i=-16;i<=16;i++){
   const x=i*.385;
   box(x,4.25,-62.411,.236,.19,.272,'#675f53');
   box(x,4.39,-62.37,.314,.11,.364,'#938c7a');
 }
}
export function jing(){
 label(28,0,2.9,-52.46,.65,2.28);
 for(const s of sides){
   for(const j of [1,2]){
    frame(s*(j*1.81+.77),.9,-52.59,0,()=>{
      box(0,.176,0,1.3,.35,.625,'#736d60');box(0,1.55,0,.91,2.4,.285,'#565552');
      box(0,2.811,0,1.08,.188,.39,stone);box(0,2.963,0,.92,.123,.36,'#736d60');
      for(const k of sides)box(k*.403,1.55,.152,.036,2.26,.034,stone);
    });
   }
 }
}
// 侧向硬山屋面用连续筒瓦与圆瓦当补出檐口的厚度
export function tiles(w,d,y,rise,material='#625e55'){
 const n=Math.ceil(w*2/.276);
 for(const s of sides)for(let i=0;i<n;i++){
   const x=(i+.5)*w*2/n-w;
   const points=[0,.25,.5,.75,1].map(t=>[x,y+rise*(.3*t+.7*t*t),s*d*(1-t)]);
   line(points,.067,material,5,5);
   post([x,y,s*d],[x,y,s*(d+.048)],.079,.079,'#948b79',9);
 }
}

export function paving(x,y,z,w,d,n,m){
 const a=w/n,b=d/m;
 for(let i=0;i<n;i++)for(let j=0;j<m;j++){
   const c=['#99948c','#a49d92','#a29b91','#9f9b93','#99938b'][rand()*5|0];
   box(x+(i-(n-1)/2)*a,y-.014,z+(j-(m-1)/2)*b,a-.011,.044,b-.011,c,null,.18);
 }
}
export function hall(){
 box(0,4.28,-17.04,27.23,3.52,.087,'#eee8d8');
 for(const s of sides){
   box(s*13.54,4.28,-10,.087,3.52,14.32,'#eee8d8');
   box(s*13.54,2.51,-10,.136,.092,14.32,'#766b5c');
   box(0,6.53,-10+s*7.17,27.4,1.02,.16,'#b69c7b');
   box(s*13.56,6.53,-10,.18,1.02,14.35,'#68533c');
   for(let j=-49;j<=49;j++){
     let x=j*.274;
     post([x,6.79,-10+s*10.46],[x,7.23,-10+s*7.17],.086,.092,'#724b34',8);
     if(Math.abs(x)<10.3)post([x,7.23,-10+s*7.17],[x,8.35,-10+s*4.1],.083,.095,'#70442f',7);
     if(Math.abs(x)<6.6)post([x,8.35,-10+s*4.1],[x,10.79,-10],.095,.095,'#70442f',7);
   }
 }
 box(0,2.51,-17.045,27.28,.092,.135,'#766b5c');
}

// 参照现状月台方炉的轮廓。避开未核实的现代文字，耳、足与回纹按形制补足。
export function terrace(){
 paving(0,1.5,3.06,13.07,5.92,16,8);
 frame(0,1.505,3.31,0,()=>{
   const c='#4b4d40',rim='#817356';
   for(const s of sides){
     for(const k of sides){
       post([s*.66,0,k*.317],[s*.54,.47,k*.246],.061,.101,c,8);
       ball(s*.655,.076,k*.312,.088,.058,.084,rim);
     }
     box(s*.818,.721,0,.048,.563,.85,c);
     line([[s*.794,.932,0],[s*.957,1.016,0],[s*.989,1.305,0],[s*1.058,1.378,0],[s*1.144,1.323,0]],.064,c,15,8);
     box(0,.728,s*.407,1.63,.559,.054,c);
     for(const y of [.5,.937])box(0,y,s*.445,1.641,.032,.024,rim);
     for(let i=-5;i<=5;i++)box(i*.142,.862,s*.442,.086,.086,.016,rim,[0,0,pi/4]);
   }
   box(0,.41,0,1.51,.13,.78,c);
   box(0,.933,0,1.606,.038,.795,'#817768');
   for(const s of sides){
     box(0,1.012,s*.428,1.8,.084,.093,c);
     box(s*.855,1.012,0,.093,.084,.864,c);
   }
   for(let j=0;j<13;j++){
     let x=rand()-.5,z=rand()*.46-.23;
     post([x,.93,z],[x+.032,1.15+.18*rand(),z],.006,.005,'#8e411e',5);
   }
 });
}
