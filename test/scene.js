// шапка: холм, дверь, вещи на траве, радио
{
const $=byId, el=make, st=$('stage');
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const R={"tv": 0.9182, "telegram": 1.0033, "tiktok": 0.93, "itch": 1.09, "radio": 1.0625, "note": 0.8216, "polaroid": 0.7568, "cart": 0.94, "clover": 0.8259, "shell": 0.9793, "n-d": 0.68, "n-r": 0.555, "n-i": 0.43, "n-s": 0.6, "n-t": 0.65, "n-i2": 0.43, "n-c": 0.585, "n-k": 0.66};
const LH=62.7;

// ---- миры
const HILL={W:1774,H:1182,top:354,d:[1011,568,1137,859],ax:.57,ay:.8};
const D={"pool-wide": [0.4632, 0.4359, 0.5319, 0.6064], "yard-wide": [0.481, 0.5224, 0.5841, 0.7712], "pool-tall": [0.417, 0.4825, 0.572, 0.6108], "yard-tall": [0.4289, 0.562, 0.6165, 0.7136]};
const WORLDS=[
  {id:'day',  flash:'#050509'},
  {id:'night',flash:'#fff6dc'},
  {id:'pool', flash:'#030405'},
  {id:'yard', flash:'#dff4ff'},
];
// окна хрущёвки: [горит, узкое, x0,y0,x1,y1], ещё три горящих и одно тёмное как образцы
const WIN={"wide":[[1,0,0.0236,0.5557,0.0727,0.6189],[0,0,0.2925,0.5561,0.3393,0.6189],[1,0,0.3812,0.5563,0.4273,0.6189],[0,0,0.6437,0.5567,0.6895,0.6189],[0,0,0.8161,0.557,0.8624,0.6188],[1,0,0.9017,0.5572,0.9482,0.6188],[0,0,0.118,0.4335,0.1658,0.4954],[1,1,0.2164,0.4409,0.244,0.4887],[1,0,0.2948,0.4344,0.3411,0.496],[1,0,0.4698,0.4354,0.5147,0.4966],[1,0,0.8127,0.4372,0.8584,0.4978],[1,1,0.2195,0.3215,0.2468,0.3683],[0,0,0.2971,0.3154,0.3428,0.3758],[0,0,0.4701,0.3169,0.5145,0.377],[0,0,0.6406,0.3184,0.6854,0.3782],[1,1,0.7345,0.3259,0.7608,0.372],[0,0,0.8093,0.3199,0.8545,0.3793],[0,0,0.1264,0.1969,0.173,0.2564],[0,1,0.2226,0.2046,0.2495,0.2505],[0,0,0.2993,0.199,0.3445,0.2582],[1,0,0.4704,0.201,0.5144,0.2599],[1,1,0.7319,0.2107,0.758,0.2559],[0,0,0.806,0.2051,0.8507,0.2634],[1,0,0.1305,0.0824,0.1766,0.1408],[0,1,0.2256,0.0903,0.2522,0.1353],[1,0,0.3014,0.085,0.3462,0.1431],[0,0,0.4707,0.0876,0.5142,0.1454],[0,0,0.6376,0.0902,0.6814,0.1477],[1,1,0.7295,0.098,0.7553,0.1423],[1,0,0.8028,0.0927,0.847,0.15]],"wideD":[[0.4701,0.3169,0.5145,0.377],[0.4704,0.201,0.5144,0.2599],[0.3014,0.085,0.3462,0.1431],[0.2948,0.4344,0.3411,0.496]],"tall":[[0,0,0.0883,0.579,0.1777,0.6187],[1,0,0.2557,0.5792,0.3431,0.6187],[0,0,0.7495,0.5795,0.8361,0.6186],[1,0,0.0952,0.5028,0.183,0.5413],[1,0,0.4233,0.5035,0.5075,0.5417],[0,0,0.1018,0.4291,0.1882,0.4664],[0,0,0.4246,0.4302,0.5073,0.4673],[0,0,0.7415,0.4313,0.8252,0.4682],[1,1,0.9155,0.436,0.9653,0.4645],[0,0,0.1083,0.3578,0.1932,0.394],[1,0,0.4258,0.3593,0.5072,0.3953],[1,1,0.9089,0.3656,0.9579,0.3932],[1,0,0.1145,0.2886,0.198,0.3239],[0,0,0.427,0.2905,0.5071,0.3256],[0,0,0.7339,0.2924,0.815,0.3273],[1,1,0.9026,0.2973,0.9507,0.3241]],"tallD":[[0.4246,0.4302,0.5073,0.4673],[0.4258,0.3593,0.5072,0.3953],[0.1145,0.2886,0.198,0.3239],[0.0952,0.5028,0.183,0.5413]]};
// край холма по фотке, через каждые 5% ширины
const EDGE=[939,927,912,899,882,867,852,840,835,831,830,833,840,849,855,869,887,904,915,929,942];
let hill=[0,0,1], pic={};
let wi=0, phone=false, vw=0, vh=0, S=1;
const world=()=>WORLDS[wi];
function loadScene(id){const p=$('p-'+id),k=(phone?'tall':'wide'),src=`${id}-${k}.jpg`;let m=p.querySelector('img');if(!m)p.append(m=el('img',{className:'pic',alt:''}));if(!m.src.endsWith(src))m.src=src}
let door=[0,0,0,0];
function place(){
  vw=st.clientWidth;vh=st.clientHeight;phone=vw<641;
  const s=Math.max(vw/HILL.W,vh/HILL.H)*1.03,x=(vw-HILL.W*s)*(phone?.57:.5),y=(vh-HILL.H*s)*.8;
  for(const id of['day','night'])Object.assign($('p-'+id).querySelector('.pic').style,{left:x+'px',top:y+HILL.top*s+'px',width:HILL.W*s+'px'});
  bobAt(x,y,s);hill=[x,y,s];
  const id=world().id;
  if(id==='day'||id==='night')door=HILL.d.map((v,i)=>i%2?y+v*s:x+v*s);
  if(started)for(const q of['pool','yard']){
    loadScene(q);const a=phone?.5:1.5,ih=Math.max(vh,vw/a)*1.04,iw=ih*a,d=D[q+(phone?'-tall':'-wide')],cx=(d[0]+d[2])/2;
    const X=Math.min(0,Math.max(vw-iw,phone?vw*.5-iw*cx:(vw-iw)/2)),Y=(vh-ih)*.62;
    Object.assign($('p-'+q).querySelector('img').style,{left:X+'px',top:Y+'px',width:iw+'px',height:ih+'px'});
    pic[q]=[X,Y,iw,ih];
    if(q===id)door=d.map((v,i)=>i%2?Y+v*ih:X+v*iw);
  }
  Object.assign($('door').style,{left:door[0]+'px',top:door[1]+'px',width:door[2]-door[0]+'px',height:door[3]-door[1]+'px'});
  $('zoom').style.transformOrigin=`${(door[0]*.42+door[2]*.58)}px ${(door[1]+door[3])/2}px`;
  S=phone?vw/360:vw/860;
  things.forEach(size);
  windows();
  const c=$('fx'),q=Math.min(devicePixelRatio||1,1.5);c.width=vw*q;c.height=vh*q;fx.setTransform(q,0,0,q,0,0);
}
let started=false;

// ---- предметы
// где стоит (центр в % и ширина): телефон x,y,w, комп x,y,w
const NICK=[['d',44],['r',36],['i',26],['s',37],['t',38],['i2',26],['c',38],['k',41]],NW=NICK.reduce((q,l)=>q+l[1]-3,3);
let nx0=0;
const T=[
  {k:'clover',spin:72,p:[12,15,72,8,18,96],a:42,label:'Клевер',act:e=>burst(e)},
  ...NICK.map(([c,w],i)=>{const o={k:'n-'+c,letter:i,cols:6,rows:4,ax:(nx0+w/2)/NW-.5,p:[61,15,238,33,18,336],a:0,label:'dristick'};nx0+=w-3;return o}),
  {k:'tv',p:[17,69,88,14.5,64,132],a:38,g:1,label:'YouTube',url:'https://www.youtube.com/@dristidev16'},
  {k:'cart',p:[43,84,68,33,79,100],a:38,g:1,label:'Игры',act:()=>goTab('games')},
  {k:'radio',p:[81,81,100,84,74,140],a:34,g:1,label:'Радио',act:t=>radio(t)},
];
let ptr={x:0,y:0,on:false}, sx=0, sy=0;
const things=T.map((d,n)=>{
  const t={...d,n,x:0,y:0,vx:0,vy:0,ang:0,va:0,ph:n*1.7,jelly:0,f:-1,pop:calm?1:-9};
  {const m=new Image();m.onload=m.onerror=()=>{if(t.pop<0)t.pop=-n*.07};m.src=d.k?d.k+'.webp':d.cover}
  const e=t.e=d.url?el('a',{className:'t',href:d.url,draggable:false}):el('button',{className:'t',type:'button'});
  if(d.g)e.append(t.s=el('s'));
  const i=t.i=el('i');if(d.k){i.style.backgroundImage=`url(${d.k}.webp)`;if(d.spin)i.style.backgroundSize='900% 800%';if(d.cols)i.style.backgroundSize='600% 400%'}
  if(d.letter>=0){e.tabIndex=-1;e.className+=' let'}else if(d.g)e.className+=' g';
  if(d.k==='tv')i.append(t.tv=el('b'));
  e.append(i);e.setAttribute('aria-label',d.label);e.title=d.label;
  $('things').append(e);
  if(d.letter>=0){e.onpointerdown=()=>kick(t,1);return t}
  let g=null,moved=false;
  e.onpointerdown=v=>{if(v.button)return;try{e.setPointerCapture(v.pointerId)}catch(x){}g={px:v.clientX,py:v.clientY,ox:t.x,oy:t.y,t:v.timeStamp};moved=false};
  e.onpointermove=v=>{
    if(!g)return;const dx=v.clientX-g.px,dy=v.clientY-g.py;if(Math.hypot(dx,dy)>8)moved=true;if(!moved)return;
    t.held=true;e.style.zIndex=5;const x=g.ox+dx,y=g.oy+dy,q=Math.max(.004,(v.timeStamp-g.t)/1000);g.t=v.timeStamp;
    if(d.k==='cart')ready(t);
    t.va+=(x-t.x)*.5;t.vx+=((x-t.x)/q-t.vx)*.5;t.vy+=((y-t.y)/q-t.vy)*.5;t.x=x;t.y=y};
  e.onpointerup=e.onpointercancel=v=>{if(g&&t.held&&v.timeStamp-g.t>90)t.vx=t.vy=0;if(d.k==='cart'&&t.held&&insert(t)){g=null;t.held=false;e.style.zIndex='';return}if(t.held&&t.g)t.floor=Math.max(0,Math.min(t.y,vh-t.cy-t.h*.45));g=null;t.held=false;e.style.zIndex=''};
  e.onclick=v=>{if(moved){v.preventDefault();moved=false;return}if(d.act){v.preventDefault();d.act(t)}};
  e.ondragstart=()=>false;
  return t;
});
function size(t){const p=t.p,o=phone?0:3,r=R[t.k];let w=p[o+2]*S;const full=w;if(t.letter>=0)w=w/NW*LH*r;t.w=w;t.h=w/r;t.cx=p[o]/100*vw+(t.ax||0)*full;t.cy=p[o+1]/100*vh;Object.assign(t.i.style,{width:w+'px',height:t.h+'px'});t.e.style.width=w+'px';}
function move(t,dt){
  if(!t.g||world().id==='pool'){ // клевер и буквы на пружинке, в бассейне вещи плавают
    const k=t.g?14:60,f=Math.exp(-dt*(t.g?1.6:5));t.vx+=-t.x*k*dt;t.vy+=-t.y*k*dt;t.vx*=f;t.vy*=f;t.x+=t.vx*dt;t.y+=t.vy*dt;t.floor=0;return}
  const fl=t.floor||0;
  if(t.y<fl||t.vy<0)t.vy+=2300*dt;
  t.x+=t.vx*dt;t.y+=t.vy*dt;
  const a=t.w*.4-t.cx,b=vw-t.w*.4-t.cx;if(t.x<a||t.x>b){t.x=Math.max(a,Math.min(b,t.x));t.va-=t.vx*.4;t.vx*=-.5;if(Math.abs(t.vx)>80)sfx('thud')}
  if(t.y>=fl){t.y=fl;
    if(t.vy>150){t.jelly=Math.min(1.1,t.vy/1100);sfx('thud');dust(t.cx+t.x,t.cy+t.y+t.h*.45,Math.min(16,t.vy/70|0));t.vy*=-.34;t.vx*=.7}
    else{t.vy=0;t.vx*=Math.exp(-dt*9)}}
}
// буква крутится вокруг своей оси и всегда возвращается лицом
let allT=0;
function kick(t,dir){
  const n=performance.now();if(calm||n-(t.kt||0)<140)return;t.kt=n;t.va+=dir*760;t.vy-=150;t.jelly=.35;note(t.letter);
  if(n-allT>5000&&things.every(q=>!(q.letter>=0)||n-(q.kt||0)<2600)){allT=n;setTimeout(()=>shower(),250)}
}
function hop(){if(calm||document.hidden)return;things.forEach(t=>{if(t.letter>=0)setTimeout(()=>{t.vy-=95},t.letter*70)})}
setInterval(hop,9000);
function step(t,dt,now){
  if(!t.held)move(t,dt);
  const amp=!calm&&t.g&&world().id==='pool'?3:0;
  const bx=calm?0:Math.sin(now*.5+t.ph*2)*amp*.4,by=Math.sin(now*.8+t.ph)*amp;
  if(t.spin){ // полный оборот примерно за 8 секунд, пальцем можно раскрутить
    if(!t.held)t.va+=((calm?0:46)-t.va)*Math.min(1,dt*1.1);const edge=1+1.6*Math.sin(t.ang*Math.PI/180)**6;t.ang+=t.va*dt*(t.held?3:edge);
    const st=360/t.spin,u=(((t.ang/st)%t.spin)+t.spin)%t.spin,f=Math.round(u)%t.spin;let rest=(u-Math.round(u))*st;
    if(f!==t.f){t.f=f;t.i.style.backgroundPosition=`${f%9/8*100}% ${(f/9|0)/7*100}%`}
    pose(t,rest,now,dt,bx,by);return}
  if(t.letter>=0){
    const goal=Math.round(t.ang/360)*360;t.va+=(goal-t.ang)*dt*26;t.va*=Math.exp(-dt*(Math.abs(t.va)<300?4.5:1.5));t.ang+=t.va*dt;
    const u=((t.ang/15)%24+24)%24,q=Math.round(u),f=q%24;
    if(f!==t.f){t.f=f;t.i.style.backgroundPosition=`${f%6/5*100}% ${(f/6|0)/3*100}%`}
    pose(t,(u-q)*15,now,dt,0,0);return}
  const goal=0; // стоят спокойно, пока не тронешь
  t.va+=(goal-t.ang)*dt*9;t.va*=Math.exp(-dt*3.2);t.ang+=t.va*dt*3;t.ang=Math.max(-t.a,Math.min(t.a,t.ang));
  // кадр рендера + доворот между кадрами
  const u=(t.ang/t.a+1)*8,f=Math.max(0,Math.min(16,Math.round(u))),rest=(u-f)*t.a/8;
  if(t.k&&f!==t.f){t.f=f;t.i.style.backgroundPosition=`${f%4/3*100}% ${(f>>2)*25}%`}
  pose(t,t.k?rest:t.ang,now,dt,bx,by);
}
function pose(t,rot,now,dt,bx,by){
  t.jelly*=Math.exp(-dt*2.6);const j=calm?0:Math.sin(now*26)*t.jelly*.16;
  const shake=t.playing&&!calm?Math.sin(now*17)*1.1:0;
  t.i.style.transform=`perspective(900px) rotateY(${rot.toFixed(2)}deg) rotateZ(${(shake+Math.max(-14,Math.min(14,t.vx*.012))).toFixed(2)}deg) scale(${(1+j).toFixed(3)},${(1-j).toFixed(3)})`;
  if(t.s){const h=Math.max(0,(t.floor||0)-t.y);t.s.style.transform=`translateY(${h.toFixed(1)}px) scale(${(1/(1+h/160)).toFixed(3)})`}
  if(t.pop<1)t.pop=Math.min(1,t.pop+dt*1.6);t.e.style.opacity=Math.max(0,t.pop);const q=1;
  t.e.style.transform=`translate(${(t.cx-t.w/2+t.x+bx+sx*(t.g?7:3)).toFixed(1)}px,${(t.cy-t.h/2+t.y+by+sy*(t.g?4:2)).toFixed(1)}px) scale(${t.pop<1?q.toFixed(3):1})`;
}

// ---- частицы
const fx=$('fx').getContext('2d'),rnd=Math.random,parts=[],leaf=new Image();leaf.src='clover.png';
function seed(){parts.length=0;const id=world().id,n=id==='yard'?(phone?110:200):0;for(let i=0;i<n;i++)parts.push({x:rnd()*vw,y:rnd()*vh,r:rnd(),p:rnd()*6.3})}
const rain=[];
function shower(){sfx('boing');for(let i=0;i<(phone?46:80);i++)rain.push({x:rnd()*vw,y:-20-rnd()*vh*.9,vx:rnd()*40-20,vy:60+rnd()*80,a:rnd()*6,w:rnd()*6-3,s:(.3+rnd()*.6)*S*(phone?.62:1)})}
function burst(t){sfx('boing');t.jelly=1;t.va+=900;for(let i=0;i<34;i++){const a=rnd()*6.28,v=120+rnd()*330;rain.push({x:t.cx,y:t.cy,vx:Math.cos(a)*v,vy:Math.sin(a)*v-160,a:rnd()*6,w:rnd()*8-4,s:(.35+rnd()*.6)*S*(phone?.62:1)})}}
// всякая мелочь: травинки, снег, круги на воде, ноты, самолётик, звезда
const bits=[],rings=[],notes=[],words=[];let plane=null,star=null;
const BIT={day:['#6f9a2e','#4c7a22','#93b84a'],night:['#33491b','#23330f','#4a6326'],yard:['#fff','#dfe6f5','#c9d2ea'],pool:['#d8fbf6','#a5e3dc','#fff']};
function dust(x,y,n){if(calm)return;const c=BIT[world().id];for(let i=0;i<n;i++)bits.push({x:x+(rnd()-.5)*50*S,y,vx:(rnd()-.5)*220,vy:-70-rnd()*190,l:1,c:c[rnd()*3|0],z:2+(rnd()*3|0)})}
function px(rows,pal){const c=el('canvas',{width:rows[0].length,height:rows.length}),g=c.getContext('2d');rows.forEach((r,y)=>[...r].forEach((k,x)=>{if(pal[k]){g.fillStyle=pal[k];g.fillRect(x,y,1,1)}}));return c}
const PLANE=px(['kk..................','kwkkk...............','.kwwwkkk............','.kwwwwwwkkk.........','..kwwwwwwwwkkk......','..kgggwwwwwwwwkkk...','...kbbggggwwwwwwwkk.','...kwwbbbbggggwwwwwk','....kwwwwwkkkkkkkkk.','....kwwkkk..........','.....kk.............'],{k:'#0a0f14',w:'#fbfbf4',g:'#c3ccd2',b:'#8c9aa3'});
const NOTE=[px(['..kkkkk','..kgggk','..kkkkk','..k...k','..k...k','.kk..kk','kgk.kgk','kkk.kkk'],{k:'#0a1204',g:'#7ccb35'}),px(['..kk.','..kgk','..kkk','..k..','.kk..','kgk..','kkk..'],{k:'#0a1204',g:'#7ccb35'})];
function say(x,y,s){words.push({x,y,s,l:1})}
function water(x,y){ // точка на воде или нет
  const p=pic.pool;if(!p)return 0;const u=(x-p[0])/p[2],v=(y-p[1])/p[3],h=phone?.519:.485;
  return v>.645&&Math.abs(u-.5)<(phone?3.43:1.144)*(v-h)-.01?v-h:0}
function drop(x,y,k){const q=water(x,y);if(q)rings.push({x,y,r:0,m:(phone?300:420)*q*k,s:q/(phone?.94:1.375)*1.15,l:1})}
let nextDrop=2,nextNote=0,nextStar=5,nextWin=3;
function extras(dt,now){
  const id=world().id;
  if(!calm){
    if(id==='pool'&&(nextDrop-=dt)<0){nextDrop=.7+rnd()*2.2;for(let i=0;i<9;i++){const x=rnd()*vw,y=vh*(.6+rnd()*.4);if(water(x,y)){drop(x,y,.45);break}}}
    if(id==='night'&&(nextStar-=dt)<0){nextStar=7+rnd()*9;shoot(rnd()*vw*.7,rnd()*vh*.25)}
    if(id==='yard'&&(nextWin-=dt)<0){nextWin=1.5+rnd()*3;const w=wins[rnd()*wins.length|0];w&&flip(w)}
    if(playing&&(nextNote-=dt)<0&&rt){nextNote=.75;rt.jelly=Math.max(rt.jelly,.3);notes.push({x:rt.cx+rt.x+(rnd()-.5)*rt.w*.5,y:rt.cy+rt.y-rt.h*.35,p:rnd()*6,l:1,k:rnd()<.5?0:1})}
  }
  fx.lineWidth=1.4;
  for(let i=rings.length;i--;){const r=rings[i];r.l-=dt/1.7;if(r.l<=0){rings.splice(i,1);continue}r.r=(1-r.l*r.l)*r.m;fx.strokeStyle='#eafffb';
    for(const k of[1,.62]){fx.globalAlpha=r.l*.75*k;fx.beginPath();fx.ellipse(r.x,r.y,r.r*k,r.r*k*r.s,0,0,7);fx.stroke()}}
  fx.globalAlpha=1;
  for(let i=bits.length;i--;){const b=bits[i];b.l-=dt/.8;if(b.l<=0){bits.splice(i,1);continue}b.vy+=640*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;fx.globalAlpha=Math.min(1,b.l*2);fx.fillStyle=b.c;fx.fillRect(b.x|0,b.y|0,b.z,b.z)}
  fx.globalAlpha=1;fx.imageSmoothingEnabled=false;
  for(let i=notes.length;i--;){const b=notes[i];b.l-=dt/2.8;if(b.l<=0){notes.splice(i,1);continue}b.y-=34*dt;const c=NOTE[b.k],z=phone?2:2.5;fx.globalAlpha=Math.min(1,b.l*2.5);fx.drawImage(c,b.x+Math.sin(now*2.2+b.p)*9,b.y,c.width*z,c.height*z)}
  fx.globalAlpha=1;
  if(plane){const p=plane;p.t+=dt;
    // летит, делает петлю и улетает за край
    const lp=p.t>.7&&p.t<1.9?(p.t-.7)/1.2:0,sp=(phone?170:290);p.a=-.14+Math.sin(p.t*2)*.10-lp*Math.PI*2;p.x+=Math.cos(p.a)*sp*dt;p.y+=Math.sin(p.a)*sp*dt;const z=phone?2:2.6;
    fx.save();fx.translate(p.x,p.y);fx.rotate(p.a+.16);fx.drawImage(PLANE,-PLANE.width/2*z,-PLANE.height/2*z,PLANE.width*z,PLANE.height*z);fx.restore();if(p.x>vw+60||p.y<-80||p.t>12)plane=null}
  if(star){star.t+=dt*1.5;const t=star.t;if(t>1.3)star=null;else{const h=Math.min(1,t),q=Math.max(0,t-.35),L=vw*.34,x=star.x,y=star.y,g=fx.createLinearGradient(x+L*q,y+L*.36*q,x+L*h,y+L*.36*h);g.addColorStop(0,'#fff0');g.addColorStop(1,'#fff');fx.strokeStyle=g;fx.lineWidth=1.8;fx.beginPath();fx.moveTo(x+L*q,y+L*.36*q);fx.lineTo(x+L*h,y+L*.36*h);fx.stroke()}}
  fx.font=`bold ${phone?15:17}px Verdana,"DejaVu Sans",sans-serif`;fx.textAlign='center';fx.lineJoin='round';
  for(let i=words.length;i--;){const w=words[i];w.l-=dt/1.3;if(w.l<=0){words.splice(i,1);continue}w.y-=26*dt;fx.globalAlpha=Math.min(1,w.l*3);fx.lineWidth=4;fx.strokeStyle='#000';fx.strokeText(w.s,w.x,w.y);fx.fillStyle='#fff';fx.fillText(w.s,w.x,w.y)}
  fx.globalAlpha=1;
}
function shoot(x,y){star={x,y,t:0};sfx('star')}

// ---- клеверы на холме, поляна одна на всех
let field=[],mine=[],total=0,shade=null;
function leafs(){ // уменьшенные листики заранее, днём и ночью, чтобы не тормозило
  const m=q=>{const k=el('canvas',{width:61,height:71}),g=k.getContext('2d');g.filter=q;g.drawImage(leaf,0,0,61,71);return k};
  shade={day:m('none'),night:m('brightness(.5) saturate(.8)')};
}
const born=(p,t)=>({x:p[0],y:p[1],w:p[2],r:p[3]*Math.PI/180,t,key:p.join()});
// сервер прислал поляну: новые вырастают на глазах
window.poliana=f=>{
  const was=new Map(field.concat(mine).map(p=>[p.key,p])),first=!field.length,now=performance.now();
  field=f.c.map((p,i)=>was.get(p.join())||born(p,first?now+300+Math.random()*1400:now+i*90));
  field.sort((a,b)=>a.y-b.y);total=f.n;mine=mine.filter(p=>!f.c.some(q=>q.join()===p.key)&&now-p.t<9e4);count();
};
function count(){const n=total+mine.length;$('count').textContent=n?'на поляне '+n+' '+plural(n,'клевер','клевера','клеверов'):''}
function meadow(now){
  if(!shade){if(!leaf.complete||!leaf.naturalWidth)return;leafs()}
  const id=world().id,k=shade[id];if(!k)return;const ms=performance.now(),[X,Y,s]=hill;
  fx.globalAlpha=busy?Math.max(0,1-(ms-goT)/500):Math.min(1,(ms-goT)/900);
  for(const l of[field,mine])for(const p of l){
    const t=(ms-p.t)/600;if(t<=0)continue;
    // вылезает из травы с подпрыгом
    const g=t>=1||calm?1:1+Math.pow(2,-9*t)*Math.sin((t*9-.75)*2.09)*1,x=X+p.x*s,y=Y+p.y*s;if(x<-40||x>vw+40)continue;
    const w=p.w*s*g,h=w*71/61;fx.save();fx.translate(x,y);fx.rotate(p.r+(calm?0:Math.sin(now*1.7+p.x*.05)*.07));fx.drawImage(k,-w*.62,-h*.96,w,h);fx.restore();
  }
  fx.globalAlpha=1;
}
function grow(x,y){
  const X=(x-hill[0])/hill[2],Y=(y-hill[1])/hill[2],e=X/HILL.W*20,i=Math.floor(e),k=EDGE[i]+(EDGE[i+1]-EDGE[i])*(e-i);if(!(Y>k+4))return false;
  const p=[X|0,Y|0,Math.round((42+(Y-k)*.16)*(phone?1.15:1)*(.8+rnd()*.4)),Math.round(rnd()*30-8)];
  const n=born(p,performance.now());mine.push(n);dust(x,y,6);sfx('pop');count();
  // не приняли, значит вянет
  if(works)ask('/field','POST',{x:p[0],y:p[1],w:p[2],r:p[3]}).catch(e=>{mine=mine.filter(q=>q!==n);count();say(x,y-20,e.message)});
  return true;
}

// ---- окна
let wins=[],winK='';
function windows(){
  const k=phone?'tall':'wide',p=pic.yard;if(!p)return;const b=$('wins');
  if(winK!==k){winK=k;b.replaceChildren();wins=WIN[k].map(r=>{const e=el('i');b.append(e);return{r,e,on:!!r[0],was:!!r[0]}})}
  Object.assign(b.style,{left:p[0]+'px',top:p[1]+'px',width:p[2]+'px',height:p[3]+'px'});
  for(const w of wins)look(w);
}
function look(w){
  const [,small,a,b,c,d]=w.r,p=pic.yard,W_=(c-a)*p[2],H_=(d-b)*p[3],e=w.e;
  e.style.cssText=`left:${a*100}%;top:${b*100}%;width:${(c-a)*100}%;height:${(d-b)*100}%`;e.classList.toggle('show',w.on!==w.was||!!w.bob);
  if(small)e.style.background=w.on?'#fbe3c2':'#110d18';
  else{const D=WIN[winK+'D'],s=w.on?D[1+(w.n||0)%3]:D[0],kx=W_/(s[2]-s[0]),ky=H_/(s[3]-s[1]);e.style.background=`url(yard-${winK}.jpg) ${-s[0]*kx}px ${-s[1]*ky}px/${kx}px ${ky}px`}
  e.replaceChildren();if(w.bob&&w.on)e.append(el('b'));
}
function flip(w,mine){w.on=!w.on;if(w.on)w.n=rnd()*3|0;w.bob=w.on&&!w.r[1]&&rnd()<(mine?.22:.05);look(w);if(mine)sfx('click')}

// ---- тык по картинке
$('view').addEventListener('click',v=>{
  if(v.target.closest('button')||busy)return;const r=st.getBoundingClientRect(),x=v.clientX-r.left,y=v.clientY-r.top,id=world().id;
  if(id==='day'||id==='night'){if(grow(x,y))return;if(id==='night')shoot(x,y);else if(!plane){plane={x,y,t:0,a:0};sfx('paper')}return}
  if(id==='pool'){
    const p=pic.pool,u=(x-p[0])/p[2],w=(y-p[1])/p[3],D=phone?[.72,.65,.97,.75]:[.585,.645,.69,.76];
    if(u>D[0]&&u<D[2]&&w>D[1]&&w<D[3]){say(x,y-22,'кря');sfx('quack');drop(p[0]+(D[0]+D[2])/2*p[2],p[1]+D[3]*p[3],1.1);return}
    if(water(x,y)){drop(x,y,1);dust(x,y,5);sfx('drop')}return}
  const p=pic.yard,u=(x-p[0])/p[2],w=(y-p[1])/p[3];let best=null,bd=1;
  for(const q of wins){const c=q.r,m=Math.max(Math.abs(u-(c[2]+c[4])/2)/(c[4]-c[2]),Math.abs(w-(c[3]+c[5])/2)/(c[5]-c[3]));if(m<.8&&m<bd){bd=m;best=q}}
  if(best)flip(best,true);else if(w>(phone?.83:.69)){dust(x,y,14);sfx('snow')}
});

// ---- картридж можно вставить в телик, там игра
let hot=false,inT=false;
const tele=()=>things.find(q=>q.tv);
function over_(t){const v=tele();return Math.abs(t.cx+t.x-v.cx-v.x)<v.w*.62&&Math.abs(t.cy+t.y-v.cy-v.y)<v.h*.62}
function ready(t){const v=tele(),h=over_(t);if(h!==hot){hot=h;v.jelly=.5;if(h)sfx('click')}v.tv.className='on'}
function insert(t){
  const v=tele(),ok=over_(t);hot=false;if(!ok){v.tv.className='';return false}
  play(t);return true;
}
function play(t){
  if(inT||!window.igra)return;inT=true;const v=tele();v.tv.className='on';sfx('thud');v.jelly=.9;
  const r=()=>v.tv.getBoundingClientRect(),run=()=>{igra(r());setTimeout(()=>{inT=false;v.tv.className='';if(t){t.x=t.y=t.vx=t.vy=t.floor=0;t.e.style.visibility='';t.jelly=.6}},900)};
  if(!t||calm){run();return}
  const dx=v.cx+v.x-t.cx-t.x,dy=v.cy+v.y-t.cy-t.y;
  t.i.animate([{transform:t.i.style.transform||'none',opacity:1},{transform:`translate(${dx}px,${dy-v.h*.1}px) scale(.55)`,opacity:1,offset:.7},{transform:`translate(${dx}px,${dy}px) scale(.2)`,opacity:0}],{duration:420,easing:'ease-in'}).onfinish=()=>{t.e.style.visibility='hidden';run()};
}
window.igraOn=()=>{scrollTo({top:0,behavior:'instant'});play(null)};

// ---- телик иногда ловит помехи
function noise_(){const t=tele();if(calm||inT||!t||Math.abs(t.ang)>7)return;t.tv.className=rnd()<.35?'on bob':'on';setTimeout(()=>{t.tv.className=''},260+rnd()*320)}
(function again(){setTimeout(()=>{if(seen&&!document.hidden)noise_();again()},4500+rnd()*7000)})();

function paint(dt,now){
  fx.clearRect(0,0,vw,vh);const id=world().id;
  for(const p of parts){
    if(id==='yard'){const z=.4+p.r;p.y+=dt*z*62;p.x+=dt*(Math.sin(now*.7+p.p)*16-12*z);if(p.y>vh+6){p.y=-6;p.x=rnd()*(vw+60)}if(p.x<-6)p.x=vw+6;fx.globalAlpha=.35+p.r*.6;fx.fillStyle='#fff';fx.beginPath();fx.arc(p.x,p.y,.9+z*1.5,0,7);fx.fill()}
  }
  meadow(now);extras(dt,now);
  fx.imageSmoothingEnabled=true;fx.imageSmoothingQuality='high';fx.globalAlpha=1;
  for(let i=rain.length;i--;){const p=rain[i];p.vy+=620*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.a+=p.w*dt;if(p.y>vh+60){rain.splice(i,1);continue}fx.save();fx.translate(p.x,p.y);fx.rotate(p.a);fx.scale(p.s,p.s);fx.drawImage(leaf,-30,-35);fx.restore()}
}

// ---- дверь
let busy=false,goT=-1e4;
async function go(){
  if(busy)return;busy=true;goT=performance.now();clearBob();plane=star=null;rings.length=0;
  const z=$('zoom'),f=$('flash'),th=$('things');f.style.background=world().flash;sfx('door');
  const next=(wi+1)%4,nid=WORLDS[next].id;started=true;
  if(nid==='pool'||nid==='yard'){loadScene(nid);try{await $('p-'+nid).querySelector('img').decode()}catch(e){}}
  if(!calm){
    th.animate([{opacity:1,transform:'none'},{opacity:0,transform:'scale(1.7)'}],{duration:900,easing:'ease-in',fill:'forwards'});
    f.animate([{opacity:0},{opacity:0,offset:.5},{opacity:1}],{duration:1400,fill:'forwards'});
    await z.animate([{transform:'scale(1)'},{transform:'scale(9)'}],{duration:1400,easing:'cubic-bezier(.6,0,.9,.4)'}).finished;
  }
  $('p-'+world().id).classList.remove('on');wi=next;for(const t of things)if(t.g)t.x=t.y=t.vx=t.vy=t.floor=0;$('p-'+nid).classList.add('on');st.dataset.w=nid;place();seed();scape();
  if(!calm){
    z.animate([{transform:'scale(1.35)'},{transform:'scale(1)'}],{duration:2200,easing:'cubic-bezier(.1,.7,.2,1)'});
    f.animate([{opacity:1},{opacity:0}],{duration:1500,fill:'forwards'});
    th.animate([{opacity:0,transform:'scale(.75)'},{opacity:1,transform:'none'}],{duration:1500,delay:250,easing:'cubic-bezier(.2,1.2,.4,1)',fill:'both'}).finished.then(a=>a.cancel());
    th.getAnimations().slice(0,-1).forEach(a=>a.cancel());
  }
  if(nid==='night')bobSoon(5000);
  // следующее место грузим заранее
  setTimeout(()=>{for(const q of['pool','yard'])loadScene(q);place()},1500);
  busy=false;goT=performance.now();
}
$('door').onclick=go;

// ---- Боб
const bob=$('bob'),SPOTS=[[770,832],[1270,858],[690,834]];let bobT=0,bobN=0,geo=null;
function bobAt(x,y,s){geo=[x,y,s];const [a,b]=SPOTS[bobN%3],w=(phone?118:132)*s,h=w*174/194;Object.assign(bob.style,{left:x+a*s-w/2+'px',top:y+b*s-h*.93+'px',width:w+'px',height:h+'px'})}
function bobSoon(ms){clearTimeout(bobT);bobT=setTimeout(()=>{if(world().id==='night')bob.classList.add('up')},ms)}
function clearBob(){clearTimeout(bobT);bob.classList.remove('up','run')}
bob.onclick=()=>{
  if(!bob.classList.contains('up'))return;
  bob.classList.add('run');bob.classList.remove('up');sfx('thud');bobN++;
  if(bobN%3===0){ // поймал три раза
    setTimeout(()=>{$('big').classList.add('on');sfx('growl');setTimeout(()=>{$('big').classList.remove('on');goTab('games')},1700)},700);bobSoon(14000)
  }else bobSoon(3000+rnd()*2500);
  setTimeout(()=>{bob.classList.remove('run');bobAt(...geo)},260);
};

// ---- звук: всё синтезируется в браузере
let ac,master,rev,scapeNode,playing=false,timer,chord=0,rt=null;
const CH=[[48,55,59,64,67],[45,52,55,60,64],[41,48,52,57,60],[43,50,55,59,62]],BOX=[72,74,76,79,81,84,86,88];
const hz=m=>440*2**((m-69)/12);
function initAudio(){
  if(ac)return;ac=new (window.AudioContext||window.webkitAudioContext)();master=ac.createGain();master.gain.value=.0;master.connect(ac.destination);
  rev=ac.createConvolver();const n=ac.sampleRate*3.4|0,b=ac.createBuffer(2,n,ac.sampleRate);for(let c=0;c<2;c++){const d=b.getChannelData(c);for(let i=0;i<n;i++)d[i]=(rnd()*2-1)*(1-i/n)**2.6}rev.buffer=b;const g=ac.createGain();g.gain.value=.55;rev.connect(g).connect(master);
}
function noiseBuf(s=2){const n=ac.sampleRate*s|0,b=ac.createBuffer(1,n,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=rnd()*2-1;return b}
function tone(f,t,len,vol,type='sine',cut=1600,wet=1){
  const o=ac.createOscillator(),g=ac.createGain(),l=ac.createBiquadFilter(),w=ac.createOscillator(),wg=ac.createGain();
  o.type=type;o.frequency.value=f;w.frequency.value=.35+rnd()*.5;wg.gain.value=f*.006;w.connect(wg).connect(o.frequency); // плывёт, как старая кассета
  l.type='lowpass';l.frequency.value=cut;const at=len>2?len*.3:.008;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+at);g.gain.exponentialRampToValueAtTime(.0004,t+len);
  o.connect(l).connect(g);g.connect(master);if(wet)g.connect(rev);o.start(t);w.start(t);o.stop(t+len+.1);w.stop(t+len+.1)
}
function bar(){
  const t=ac.currentTime+.1,c=CH[chord++%4],dark=world().id==='night'||world().id==='yard'?-3:0;
  for(const m of c){tone(hz(m+dark),t,8.5,.035,'triangle',900);tone(hz(m+dark)*1.004,t,8.5,.022,'sawtooth',520)}
  for(let i=0;i<8;i++)if(rnd()<.55)tone(hz(BOX[rnd()*8|0]+dark),t+i*.75+rnd()*.05,2,.045,'sine',4000);
}
function scape(){
  if(!playing)return;scapeNode?.stop();const id=world().id,s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain(),l=ac.createOscillator(),lg=ac.createGain();
  s.buffer=noiseBuf(4);s.loop=true;f.type='bandpass';f.frequency.value={day:420,night:300,pool:170,yard:560}[id];f.Q.value=id==='yard'?2.2:.7;g.gain.value={day:.05,night:.03,pool:.12,yard:.10}[id];l.frequency.value=.09;lg.gain.value=f.frequency.value*.45;l.connect(lg).connect(f.frequency);s.connect(f).connect(g).connect(master);s.start();l.start();
  const every=setInterval(()=>{if(!playing)return;const t=ac.currentTime;if(id==='night'&&rnd()<.6)for(let i=0;i<5;i++)tone(4300+rnd()*60,t+i*.07,.05,.008,'sine',9000,0);if(id==='pool'&&rnd()<.6){const p=700+rnd()*900;tone(p,t,.5,.05,'sine',5000)}if(id==='day'&&rnd()<.3)for(let i=0;i<3;i++)tone(2300+rnd()*900,t+i*.13,.1,.010,'sine',9000)},900);
  scapeNode={stop(){s.stop();l.stop();clearInterval(every)}}
}
function radio(t){
  initAudio();ac.resume();rt=t;playing=!playing;t.playing=playing;t.e.classList.toggle('on',playing);t.e.setAttribute('aria-pressed',playing);t.jelly=.5;
  master.gain.cancelScheduledValues(ac.currentTime);master.gain.linearRampToValueAtTime(playing?.9:0,ac.currentTime+(playing?1.5:.4));
  clearInterval(timer);if(playing){scape();bar();timer=setInterval(bar,6000)}else{scapeNode?.stop();scapeNode=null}
}
document.addEventListener('visibilitychange',()=>{if(ac&&playing)document.hidden?ac.suspend():ac.resume()});
function sfx(k){
  if(!playing)return;const t=ac.currentTime;
  const hiss=(len,f0,f1,v)=>{const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();s.buffer=noiseBuf(len);f.type='lowpass';f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(f1,t+len);g.gain.setValueAtTime(v,t);g.gain.linearRampToValueAtTime(0,t+len);s.connect(f).connect(g);g.connect(master);g.connect(rev);s.start()};
  if(k==='door'){hiss(1.5,120,3200,.30);tone(55,t+1.3,1.6,.4,'sine',300)}
  if(k==='paper')hiss(.22,5000,1500,.12);
  if(k==='boing'){tone(520,t,.4,.08);tone(780,t+.07,.5,.06)}
  if(k==='thud')tone(70,t,.5,.4,'sine',300);
  if(k==='pop'){tone(330+rnd()*60,t,.09,.12,'sine',3000);tone(660+rnd()*200,t+.05,.12,.07,'sine',3000)}
  if(k==='key')tone(hz([72,74,76,79,81,84][rnd()*6|0]),t,.12,.035,'triangle',4200);
  if(k==='drop'){tone(620+rnd()*300,t,.35,.10,'sine',5000);tone(980+rnd()*300,t+.06,.3,.06,'sine',5000)}
  if(k==='star')for(let i=0;i<6;i++)tone(2600-i*230,t+i*.05,.5,.012,'sine',9000);
  if(k==='click'){hiss(.03,6000,3000,.16);tone(180,t,.05,.1,'square',900,0)}
  if(k==='snow')hiss(.25,2600,700,.14);
  if(k==='blow')hiss(.55,900,3800,.22);
  if(k==='quack')for(const d of[0,.17]){tone(310,t+d,.13,.10,'sawtooth',1500,0);tone(420,t+d,.09,.06,'square',1700,0)}
  if(k==='growl'){tone(48,t,1.8,.3,'sawtooth',260);tone(51,t,1.8,.3,'sawtooth',220)}
}

const PENTA=[60,62,64,67,69,72,74,76];
function note(i){if(playing)tone(hz(PENTA[i]+12),ac.currentTime,1.1,.09,'triangle',3600)}
window.sfx=sfx;

// ---- запуск
addEventListener('pointermove',e=>{const r=st.getBoundingClientRect(),ox=ptr.x,was=ptr.on;ptr={x:e.clientX-r.left,y:e.clientY-r.top,on:true};
  // провёл по нику пальцем или мышкой, и буквы крутятся
  if(ptr.y<vh*.5&&!things.some(t=>t.held))for(const t of things)if(t.letter>=0&&Math.abs(ptr.x-t.cx)<t.w*.42&&Math.abs(ptr.y-t.cy)<t.h*.5){if(t!==over){over=t;kick(t,was&&ptr.x<ox?-1:1)}return}
  over=null},{passive:true});
addEventListener('pointerup',e=>{if(e.pointerType!=='mouse')ptr.on=false});
document.documentElement.addEventListener('pointerleave',()=>{ptr.on=false});
let last=0,over=null;
function frame(ms){
  requestAnimationFrame(frame);const dt=Math.min(.05,(ms-last)/1000||.016),now=ms/1000;last=ms;if(document.hidden||!seen)return;
  const gx=calm?0:ptr.on?(ptr.x/vw-.5)*2:0,gy=calm?0:ptr.on?(ptr.y/vh-.5)*2:0;
  sx+=(-gx-sx)*dt*3;sy+=(-gy-sy)*dt*3;
  $('view').style.transform=`translate(${(sx*7).toFixed(1)}px,${(sy*4).toFixed(1)}px)`;
  for(const t of things)step(t,dt,now);
  paint(dt,now);
}
place();seed();if(pull.field)poliana(pull.field);
const sizer=new ResizeObserver(()=>{place();seed()});sizer.observe(st);
let seen=true;new IntersectionObserver(e=>{seen=e[0].isIntersecting}).observe(st);
requestAnimationFrame(frame);
addEventListener('load',()=>setTimeout(()=>{started=true;place()},2500));
}