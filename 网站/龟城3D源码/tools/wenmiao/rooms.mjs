import {page,box,ball,line,post,frame,pi,sides,lathe,label,wood,red,gold,ink,bronze,rand} from './craft.mjs';
const jade='#285852',paper='#e3cc99', blue='#263d4c',rim='#b07c38';
function table(w,d,h,c=wood){
 box(0,h-.049,0,w,.098,d,c);
 box(0,h-.116,0,w-.048,.039,d-.028,rim);
 box(0,h-.177,0,w-.15,.095,d-.09,c);
 for(const s of sides){
   for(const k of sides){
     const u=s*(w/2-.117),v=k*(d/2-.077);
     box(u,(h-.126)/2,v,.093,h-.126,.095,c);
     box(u,.048,v,.113,.087,.11,rim);
     box(u-s*.074,h-.24,v,.206,.068,.07,c,[0,0,s*.55]);
   }
   box(s*(w/2-.117),.182,0,.066,.059,d-.122,c);
 }
 box(0,.205,-d/2+.088,w-.25,.048,.053,c);
}
function tablet(i,x,y,z,s=1){
 frame(x,y,z,0,()=>{
   box(0,.046,0,.56,.092,.35,wood);
   box(0,.11,0,.48,.055,.31,gold);
   box(0,.165,0,.411,.073,.254,red);
   box(0,.735,0,.304,1.08,.111,red);
   box(0,1.295,0,.322,.054,.14,gold);
   box(0,1.34,0,.264,.05,.101,red);
   label(i,0,.741,.058,.29,1.066);
 },s);
}
function candle(x,y,z){
 lathe(x,y,z,[[0,0],[.122,0],[.12,.025],[.06,.051],[.037,.16],[.056,.18],[.038,.226],[.035,.312],[.136,.349],[.14,.383],[0,.37]],gold,16,'metal');
 post([x,y+.37,z],[x,y+.69,z],.05,.046,'#bb2117',12);
 lathe(x,y+.69,z,[[0,0],[.025,.032],[.019,.063],[0,.128]],'#ffca62',8,'light');
}
function censer(x,y,z){
 lathe(x,y,z,[[0,.079],[.146,.079],[.244,.143],[.257,.224],[.21,.304],[.264,.326],[.264,.35],[.19,.347],[.182,.271],[0,.27]],bronze,24,'metal');
 lathe(x,y,z,[[.257,.18],[.265,.207],[.257,.232]],gold,24,'metal');
 for(let i=0;i<3;i++)frame(x,y,z,i*2*pi/3,()=>post([0,0,.19],[0,.13,.142],.031,.045,bronze));
 for(const s of sides)line([[x+s*.21,y+.19,z],[x+s*.32,y+.27,z],[x+s*.305,y+.416,z],[x+s*.228,y+.318,z]],.02,gold);
 for(let i=-1;i<=1;i++)post([x+.04*i,y+.27,z],[x+.067*i,y+.68,z],.006,.005,'#8e4a27',5);
}
function offerings(w){
 table(w,.86,.96,red);
 censer(0,.96,0);
 for(const s of sides){
   candle(s*(w/2-.23),.96,0);
   const x=s*w*.234;
   lathe(x,.96,.04,[[0,0],[.13,0],[.06,.09],[.058,.16],[.18,.21],[.21,.246],[0,.238]],bronze,18,'metal');
   for(let j=0;j<5;j++)ball(x+Math.sin(j*1.57)*.087,1.258+(j===4?.081:0),.04+Math.cos(j*1.57)*.08,.061,.061,.061,s>0?'#ab4624':'#d19f3b',8);
 }
}
function shrine(ids,w,s=.86){
 table(w,.88,.94,red);
 const h=1.38+s*1.44;
 box(0,(h+.94)/2,-.37,w-.12,h-.94,.135,'#471c15');
 for(let j=0;j<ids.length;j++){
    const x=(j-(ids.length-1)/2)*(w-.26)/ids.length;
    tablet(ids[j],x,.94,0,s);
 }
 for(const k of sides){
    box(k*(w/2-.095),(h+.94)/2,.29,.12,h-.94,.13,red);
    for(const y of [1,h-.11])box(k*(w/2-.095),y,.29,.145,.06,.142,gold);
 }
 box(0,h,0,w+.09,.145,1,jade);box(0,h+.098,0,w+.19,.055,1.06,gold);
 for(let i=0;i<w*3;i++)box((i+.5)*w/Math.ceil(w*3)-w/2,h,.515,.067,.067,.033,gold,[0,0,pi/4]);
}
export function mainAltar(){
 frame(0,1.5,-13.68,0,()=>{
   box(0,2.4,-.9,3.8,3.2,.18,'#531915');
   for(const k of sides){
     box(k*2.2,2.61,.71,.43,3.93,.085,wood);
     for(const side of sides)box(k*2.2+side*.213,2.61,.73,.021,3.93,.056,gold);
     for(let i=0;i<6;i++)box(k*(1.015+i*.128),2.394,-.77,.035,3,.04,rim);
     for(const h of [1.01,1.28,3.58,3.85])box(k*1.3,h,-.75,.93,.039,.037,rim);
   }
   for(let i=0;i<3;i++)box(0,3.98+i*.148,.193,4.42+i*.18,.152,1.13+i*.071,[gold,jade,red][i]);
   for(let i=-9;i<=9;i++)box(i*.22,4.106,.812,.106,.106,.047,gold,[0,0,pi/4]);
   box(0,4.74,.65,3.78,.76,.14,wood);
   box(0,.986,0,2.63,.18,1.04,red);box(0,1.095,0,2.7,.05,1.1,gold);
   // 云头绦环板
   for(let i=-4;i<=4;i++)line([[i*.45-.2,.41,.92],[i*.45-.19,.52,.935],[i*.45,.68,.94],[i*.45+.19,.52,.935],[i*.45+.2,.41,.92]],.022,rim,8);
 });
 frame(0,1.5,-10.88,0,()=>offerings(4.1));
 for(const s of sides){
    // 东一颜子、东二子思，西一曾子、西二孟子。十二哲列于外围。
    frame(s*5.36,1.5,-11.64,-s*pi/2,()=>{
      shrine(s>0?[2,3]:[5,4],3.89,1.28);
      frame(0,0,1.3,0,()=>offerings(3.1));
    });
    frame(s*11.87,1.5,-10.2,-s*pi/2,()=>{
      const list=s>0?[6,8,10,12,14,16]:[17,15,13,11,9,7];
      for(let j=0;j<3;j++)frame((j-1)*2.65,0,0,0,()=>shrine(list.slice(j*2,j*2+2),2.44,1.03));
      frame(0,0,1.35,0,()=>offerings(4.1));
    });
    frame(5.5*s,1.5,-6.84,0,()=>music(s>0));
 }
}
export function master(){tablet(1,0,2.62,-13.56,1.96)}
function music(bells){
 for(const s of sides){
   box(s*1.47,1.14,0,.136,2.28,.136,red);
   box(s*1.47,.102,0,.37,.204,1.05,wood);
   ball(s*1.47,2.38,0,.123,.16,.12,gold);
   for(const y of [.23,.96,2.23])box(s*1.47,y,0,.16,.077,.166,gold);
 }
 for(const y of [1.18,2.17]){
   box(0,y,0,3.55,.137,.16,red);
   box(0,y+.078,0,3.61,.028,.168,gold);
   for(let j=0;j<8;j++){
     const x=(j-3.5)*.341,h=y-.26;
     post([x,h-.04,0],[x,y,0],.014,.014,gold,6);
     if(bells){
       const l=.39-.018*j+(y<2?.084:0);
       lathe(x,h,0,[[.03,0],[.03,-.05],[.093,-.07],[.117,-.13],[.12,-l+.055],[.144,-l],[.12,-l],[.09,-.14]],bronze,14,'metal');
       for(const q of [-l+.07,-.125])lathe(x,h,0,[[.122,q],[.125,q+.023]],gold,14,'metal');
     }else{
       box(x-.056,h-.13,0,.106,.336,.056,jade,[0,0,-.42]);
       box(x+.067,h-.082,0,.098,.225,.056,jade,[0,0,.71]);
     }
   }
 }
}
function book(x,y,z,i){
 const w=.41+rand()*.04;
 box(x,y+.031,z,w,.049,.294,paper);
 for(const v of [.005,.059])box(x,y+v,z,w+.01,.009,.303,i%4?blue:'#7b5b3b');
 box(x+.13,y+.066,z-.023,.062,.005,.196,paper);
}
function desk(){
 table(1.48,.69,.8);
 box(0,.805,0,.61,.009,.43,paper);
 page();
 for(let i=0;i<3;i++)book(.474,.8+i*.065,-.076,i+1);
 box(-.484,.825,.093,.198,.05,.143,ink);
 lathe(-.5,.8,-.138,[[0,0],[.069,0],[.075,.174],[.062,.174],[.06,.08]],wood,10);
 for(let j=-1;j<2;j++)post([-.5,.89,-.14],[-.5+j*.104,1.23,-.145+j*.044],.008,.012,ink,6);
 frame(0,0,.76,0,()=>table(.68,.341,.435));
}
function books(n){
 const w=n*.584+.18;
 box(0,1.11,-.236,w,2.22,.056,wood);
 for(const s of sides)box(s*(w-.083)/2,1.1,0,.083,2.2,.55,wood);
 for(let i=0;i<5;i++){
   const h=.112+i*.407;
   box(0,h,0,w,.054,.55,wood);
   for(let j=0;j<n;j++){
     let x=(j-(n-1)/2)*.584;
     const amount=2+Math.floor(rand()*4);
     for(let k=0;k<amount;k++)book(x,h+.027+k*.065,0,j+k+i);
   }
 }
 box(0,2.196,0,w+.11,.126,.61,red);
 label(29+Math.floor(rand()*9),0,1.599,.287,.097,.38);
}
export function school(){
 frame(0,.9,-36,0,()=>{
   for(const s of sides){
     for(const x of [1.76,4.36,6.96])for(const z of [-.85,1.06,2.94])frame(s*x,0,z,pi,desk);
     frame(s*6.92,0,-3.82,0,()=>books(5));
   }
   box(0,.085,-2.99,5.25,.17,2.01,wood);
   frame(0,.17,-2.83,0,desk);
   box(0,2.37,-4.41,1.09,2.66,.111,wood);
   label(39,0,2.37,-4.349,.94,2.51);
 });
 for(const s of sides){
   frame(s*26.5,.5,-36,-s*pi/2,()=>{
     for(let j=-2;j<=2;j++){
        frame(j*2.54,0,-2.32,0,()=>books(3));
        if(j)frame(j*2.54,0,0,0,desk);
     }
   });
   frame(15.6*s,.6,-36.6,0,()=>{desk();frame(0,0,-2.4,0,()=>books(6))});
 }
}
export function library(){
 frame(0,5.41,-67.2,0,()=>{
    for(let i=-2;i<=2;i++)frame(i*1.86,0,-1.89,0,()=>books(2));
    for(const s of sides){
      frame(4.61*s,0,.24,-s*pi/2,()=>books(5));
      frame(2.6*s,0,.23,0,desk);
    }
 });
 for(let i=-1;i<=1;i++)frame(4.2*i,.14,-66.5,0,()=>{frame(0,0,-2.7,0,()=>books(4));desk()});
}
export function wings(){
 for(const s of sides){
    frame(s*26.5,.5,-5,-s*pi/2,()=>{
      for(let j=-4;j<=4;j++)frame(j*2.82,0,-1.78,0,()=>{
         shrine(Array(5).fill(j*s<=0?18:19),2.55,.68);
         if(j%3===0)frame(0,0,1.37,0,()=>offerings(2.36));
      });
    });
    frame(s*18.8,.9,-10,0,()=>{music(s>0);frame(0,0,-1.92,0,()=>books(5))});
 }
}
export function east(){
 for(const [x,y,z,a,ids] of [[64,.6,-13,0,[24,22,20,21,23]],[72.3,.5,-1,-pi/2,[25,25,25]],[64,.5,12,pi,[26,26,26]]]){
   frame(x,y,z,a,()=>{
      frame(0,0,-1.36,0,()=>shrine(ids,4.95,1.09));
      frame(0,0,.27,0,()=>offerings(2.9));
   });
 }
}
export function towers(){
 for(const [y,z,id] of [[4.49,40,38],[5.44,20,27]])frame(50,y,z,0,()=>{frame(0,0,-.88,0,()=>shrine([id],1.53,.73));frame(0,0,.22,0,()=>offerings(2))});
}
export function residences(){
 for(const [x,z,r] of [[56,-40,15.2],[-47,-22,10.8]]){
    frame(x,.5,z-15,0,()=>{desk();for(const k of sides)frame(k*3.94,0,-2,0,()=>books(5))});
    for(const k of sides)frame(x+k*r,.5,z,-k*pi/2,()=>{
       desk();box(-3.78,.261,-.81,3.57,.524,2.21,'#8e7460');
       box(-3.78,.56,-.81,3.49,.077,2.15,'#baa073');
       box(-4.88,.689,-.81,.59,.19,1.73,blue);
    });
 }
}
