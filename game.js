const $=id=>document.getElementById(id),g=$('c').getContext('2d',{alpha:false}),W=640,H=360,M=16,GOAL=500*M,TAU=Math.PI*2;
$('menu').style.background='linear-gradient(#172a45e6,#172a4555)';
// Fester Seed, damit beide Spieler dieselbe Welt sehen
let seed=7;const rnd=(a,b)=>a+(seed=(seed*16807)%2147483647)/2147483647*(b-a);
const hash=n=>Math.abs(Math.sin(n*91.7)*43758.5)%1;
const plats=[{x:0,y:0,by:0,w:W,type:'ground'}],haz=[];
{let y=0,x=280,w=100,dir=1,i=0,h=0;
const MIX=[['solid','solid','solid','spring','lift','move'],['move','lift','solid','spring','belt','steam','fan'],['ice','ice','crumble','move','icicle','fan','lift','spring'],['blink','belt','move','crumble','lift','fan','icicle','spring']];
const BIG=[['pipe','saw'],['saw','mace','pipe'],['mace','pipe','laser'],['laser','mace','saw']];
while(-y<GOAL-60){const d=-y/GOAL,z=Math.min(3,d*4|0);i++;
  y-=rnd(36,44)+d*12;let nw=Math.round(rnd(84,110)-d*48);const gap=rnd(8,28)+d*36;
  let nx=dir>0?x+w+gap:x-gap-nw;
  if(nx<20||nx+nw>W-20){dir=-dir;nx=dir>0?x+w*.5+gap:x+w*.5-gap-nw}
  x=Math.max(20,Math.min(W-20-nw,nx));w=nw;
  const p={x,y,w,type:'solid',off:rnd(0,6),dir:rnd(0,1)<.5?-1:1};
  if(i%9===0){p.x=x=Math.max(20,Math.min(W-180,x-35));p.w=w=150;const k=BIG[z][h++%BIG[z].length];
    haz.push({k,x:k==='pipe'?x+60:x+75,y:k==='pipe'?y-30:k==='saw'?y-7:k==='mace'?y-72:y-14,w:k==='pipe'?30:150,amp:48,sp:1.3+z*.25,off:rnd(0,3)})}
  else if(i>3){const t=MIX[z][rnd(0,MIX[z].length)|0];
    if(t==='steam'||t==='icicle')haz.push({k:t,x:x+w/2,y,off:rnd(0,3)});
    else if(t==='fan')haz.push({k:t,x:p.dir>0?14:W-14,y:y-16,dir:p.dir,off:rnd(0,4)});
    else p.type=t}
  p.bx=p.x;p.by=p.y;p.amp=p.type==='lift'?14:35+z*8;p.sp=rnd(.8,1.3)+z*.15;plats.push(p)}
plats.push({x:0,y:y-44,by:y-44,w:W,type:'goal'});}
const goalY=plats.at(-1).y;

let F=1,ws,mode=null,id=0,me,mate,T=0,t0=0,done=0,keys={},parts=[],cam=-H+40,shake=0;
const spawn=i=>({x:290+i*40,y:0,vx:0,vy:0,ground:true,slide:0,face:1,peak:0,fall:false,hurt:0,on:null,limit:110,sq:0,was:true,run:0});
function start(m,i=0){mode=m;id=i;me=spawn(i);mate=m==='duo'?spawn(1-i):null;t0=performance.now();done=0;cam=-H+40;parts=[];plats.forEach(p=>p.broke=0);$('menu').hidden=true;document.activeElement.blur()}
function send(m){ws&&ws.readyState===1&&ws.send(JSON.stringify(m))}
function lobbyUI(inside,canStart=false){$('create').hidden=$('list').hidden=inside;$('go').hidden=!canStart}
function menu(msg=''){mode=null;send({t:'leave'});lobbyUI(false);$('menu').hidden=false;$('msg').textContent=msg}
function connect(){ws=new WebSocket(location.origin.replace(/^http/,'ws'));
  ws.onclose=()=>{menu('Verbindung zum Server wird neu aufgebaut…');setTimeout(connect,2000)};
  ws.onopen=()=>$('msg').textContent='';
  ws.onmessage=e=>{const m=JSON.parse(e.data);
    if(m.t==='list'){$('list').textContent=m.l.length?'':'Noch keine offene Lobby.';
      for(const num of m.l){const b=document.createElement('button');b.textContent='Lobby '+num+' beitreten';b.onclick=()=>send({t:'join',n:num});$('list').append(b)}}
    if(m.t==='lobby'){lobbyUI(true,m.host&&m.players===2);
      $('msg').textContent='Lobby '+m.n+': '+(m.players<2?'Warte auf einen Mitspieler…':m.host?'Dein Partner ist da!':'Du bist drin. Warte, bis der Ersteller startet.')}
    if(m.t==='start')start('duo',m.id);if(m.t==='left')menu('Dein Partner ist weg.');
    if(m.t==='s'&&mate){Object.assign(mate,m.p);if(id===1&&Math.abs(T-m.T)>.15)t0=performance.now()-m.T*1000}}}
$('solo').onclick=()=>{menu();start('solo')};
$('create').onclick=()=>send({t:'create'});
$('go').onclick=()=>send({t:'go'});
connect();
onkeydown=e=>{if(e.code==='Escape')return menu();if(!mode)return;if(!e.repeat)keys[e.code+'!']=1;keys[e.code]=1};
onkeyup=e=>keys[e.code]=0;onblur=()=>keys={};

const active=p=>!(p.type==='blink'&&(T+p.off)%3.4>2.2)&&!(p.broke&&T-p.broke>.6&&T-p.broke<4);
const puff=(x,y,c,n,s=1)=>{while(n--&&parts.length<150)parts.push({x,y,c,vx:(Math.random()-.5)*2*s,vy:-Math.random()*s,life:25})};
function hit(vx,vy){if(me.hurt>0)return;me.vx=vx*1.6;me.vy=vy*1.4;me.fall=false;me.limit=1e9;me.slide=0;me.hurt=40;me.ground=false;shake=10;puff(me.x,me.y-10,'#ff6b5e',12,2)}
const ball=z=>{const a=Math.sin(T*z.sp+z.off)*1.1;return[z.x+Math.sin(a)*60,z.y+Math.cos(a)*60]};
const drop=z=>{const c=(T+z.off)%2.6;return c<1.4?z.y-110:z.y-110+(c-1.4)**2*180};
const hammer=z=>{const a=Math.sin(T*1.8+z.off)*.9;return[z.x+15+Math.sin(a)*70,z.y-61+Math.cos(a)*70,a]};
const pipeAt=h=>haz.find(z=>{if(z.k!=='pipe')return false;const[x,y]=hammer(z);return Math.abs(me.x-x)<19&&me.y-h<y+9&&me.y>y-9});
function step(){
  T=(performance.now()-t0)/1000;const p=me,k=keys;
  const near=plats.filter(q=>q.type==='ground'||Math.abs(q.by-p.y)<420);
  for(const q of near){if(q.broke&&T-q.broke>=4)q.broke=0;q.dx=q.dy=0;
    if(q.type==='move'){const n=Math.max(12,Math.min(W-12-q.w,q.bx+Math.sin(T*q.sp+q.off)*q.amp));q.dx=n-q.x;q.x=n}
    if(q.type==='lift'){const n=q.by+Math.sin(T*q.sp+q.off)*q.amp;q.dy=n-q.y;q.y=n}}
  if(p.ground&&p.on){p.x+=p.on.dx;p.y+=p.on.dy;if(p.on.type==='belt')p.x+=p.on.dir*.9}
  const dir=(k.KeyD?1:0)-(k.KeyA?1:0),ice=p.on&&p.on.type==='ice';
  if(dir)p.face=dir;
  if(k['KeyS!']&&p.ground&&!p.slide){p.slide=34;p.vx=p.face*4.2}
  if(p.slide){p.slide--;p.vx*=.975;puff(p.x-p.face*8,p.y,'#fbeedb',p.slide%4?0:2);if(!p.slide&&pipeAt(18))p.slide=1}
  else if(p.hurt<20){const a=p.ground?(ice?.07:.6):.3;p.vx+=Math.max(-a,Math.min(a,dir*2.4-p.vx))}
  const taut=mate&&Math.hypot(mate.x-p.x,mate.y-p.y)>86;let held=false;
  if(k['KeyW!']&&(p.ground||(taut&&mate.ground&&p.vy>-1))){p.vy=-6.6;p.ground=false;p.slide=0;puff(p.x,p.y,'#fbeedb',6)}
  keys['KeyW!']=keys['KeyS!']=0;
  p.vy=Math.min(9,p.vy+.35);const oy=p.y;p.x+=p.vx;p.y+=p.vy;
  if(mate){const dx=mate.x-p.x,dy=mate.y-p.y,d=Math.hypot(dx,dy);
    if(d>90){const share=p.ground===mate.ground?.5:p.ground?.08:1,c=Math.min(d-90,12)*share,nx=dx/d,ny=dy/d;
      p.x+=nx*c;p.y+=ny*c;const v=p.vx*nx+p.vy*ny;if(v<0){p.vx-=v*nx*share;p.vy-=v*ny*share}
      if(mate.ground&&ny<-.5){held=true;p.fall=false}}}
  p.x=Math.max(18,Math.min(W-18,p.x));
  p.ground=false;p.on=null;
  if(p.vy>=0)for(const q of near){
    if(p.fall&&q.type!=='ground')continue;
    if(active(q)&&p.x+5>q.x&&p.x-5<q.x+q.w&&oy<=q.y+4&&p.y>=q.y){p.y=q.y;p.vy=0;p.ground=true;p.on=q;p.limit=110;
      if(q.type==='crumble'&&!q.broke)q.broke=T;
      if(q.type==='spring'&&Math.abs(p.x-q.x-q.w/2)<17){p.vy=-9.5;p.ground=false;p.limit=200;q.boing=T;puff(p.x,p.y,'#8ff0c0',10)}break}}
  if(p.y>0){p.y=0;p.vy=0;p.ground=true;p.limit=110}
  if(p.ground||held||p.vy<-7){p.peak=p.y;p.fall=false}else{p.peak=Math.min(p.peak,p.y);if(p.y-p.peak>p.limit)p.fall=true}
  if(p.on&&p.on.type==='goal'&&!done&&(!mate||mate.y<=goalY+4))done=T;
  if(p.hurt)p.hurt--;
  const h=p.slide?9:18,touch=(x,y,r)=>Math.abs(p.x-x)<r+5&&p.y>y-r&&p.y-h<y+r;
  for(const z of haz){if(Math.abs(z.y-p.y)>160)continue;
    if(z.k==='saw'){const x=z.x+Math.sin(T*z.sp)*z.amp;if(touch(x,z.y,9))hit(p.x<x?-5:5,-4)}
    if(z.k==='mace'){const[x,y]=ball(z);if(touch(x,y,9))hit(p.x<x?-6:6,-4)}
    if(z.k==='icicle'&&touch(z.x,drop(z),6))hit(-p.face*3,2);
    if(z.k==='laser'&&(T+z.off)%3<1.1&&Math.abs(p.x-z.x)<60&&p.y>z.y&&p.y-h<z.y)hit(-p.face*5,-3);
    if(z.k==='fan'&&(T+z.off)%4<2&&Math.abs(p.y-8-z.y)<26&&Math.abs(p.x-z.x)<360)p.x+=z.dir*.9;
    if(z.k==='steam'&&(T+z.off)%3<1&&Math.abs(p.x-z.x)<10&&p.y<=z.y+1&&p.y>z.y-50)hit((p.x<z.x?-1:1)*3.5,-6)}
  const ham=pipeAt(h);if(ham)hit(p.x<hammer(ham)[0]?-5:5,-3.5);
}

const R=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
const C=(x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,TAU);g.fill()};
const cache={},pre=(key,size,paint)=>{if(!cache[key]){const c=document.createElement('canvas');c.width=c.height=size;paint(c.getContext('2d'),size/2);cache[key]=c}return cache[key]};
const glow=(x,y,r,col)=>g.drawImage(pre(col,64,(c,h)=>{const q=c.createRadialGradient(h,h,0,h,h,h);q.addColorStop(0,col);q.addColorStop(1,'transparent');c.fillStyle=q;c.fillRect(0,0,h*2,h*2)}),x-r,y-r,r*2,r*2);
function sprite(p,i,cy){
  if(p.ground&&!p.was){p.sq=9;puff(p.x,p.y,'#fbeedb',7)}p.was=p.ground;p.sq=Math.max(0,p.sq-F);
  const run=p.ground&&Math.abs(p.vx)>.3;if(run)p.run+=.22*F;
  const s=run?Math.sin(p.run):0,air=!p.ground,up=air&&p.vy<0,b=run?-Math.abs(Math.cos(p.run)):air?0:Math.sin(T*3+i)>.3?1:0;
  const vest=i?'#4f7d8c':'#8a6f78',coat=i?'#2f4f63':'#70505c',hair='#f7ecd9',skin='#f2ae6c';
  const l=air?(up?-3:0):Math.max(0,s)*-3,r=air?(up?-1:-3):Math.max(0,-s)*-3,arm=air?-6:s*3;
  const P=[[-4+s*3,-5+l,3,5,coat],[1-s*3,-5+r,3,5,coat],[-7-arm*.3,-10+b+arm*.5,3,5,'#6e3b48'],
    [-4,-11+b,9,7,vest],[-1,-11+b,3,5,'#fbeedb'],[-4,-6+b,9,2,coat],[4+arm*.3,-10+b-arm*.5,3,5,'#fbeedb'],
    [-5,-19+b,11,8,skin],[-6,-22+b,12,5,hair],[-7,-19+b,4,7,hair],[-3,-23+b,6,2,hair],[3,-19+b,3,3,hair]];
  g.save();g.translate(p.x,p.y-cy);g.scale(p.face<0?-1:1,1);
  const q=p.sq/40;if(p.slide)g.scale(1.3,.55);else g.scale(1+q-(air?.08:0),1-q+(air?.1:0));
  const flap=Math.sin(T*14+i*2);
  for(let j=0;j<5;j++)R(-6-j*3,-13+b+(air?p.vy*j*.3:j*(run?0:1.4))+flap*j*.4,4,3,i?'#57c4b8':'#d9534f');
  for(const[x,y,w,h]of P)R(x-1,y-1,w+2,h+2,'#1b1530');
  for(const a of P)R(...a);
  if((T+i)%3.3>.12){R(-1,-16+b,1,3,'#4a2233');R(3,-16+b,1,3,'#4a2233')}
  g.restore()}
const ZONES=[['Kesselwerk','#7a4a62','#f3ae69','#c5825f','#665a78'],['Dampfschacht','#4a3658','#d98a6a','#8f5263','#4d4a6b'],['Frostgipfel','#6a5aa8','#f0b0c8','#8d68ad','#6e4450'],['Sternenuhr','#0d1233','#3d3a78','#2a2f66','#6a5a8c']];
function gear(x,y,r,a,col){r=Math.round(r);const size=r*2+12,img=pre(col+r,size,(c,h)=>{c.translate(h,h);c.fillStyle=col;for(let i=0;i<4;i++){c.fillRect(-r-5,-4,r*2+10,8);c.rotate(Math.PI/4)}c.beginPath();c.arc(0,0,r,0,TAU);c.fill();c.fillStyle='#0002';c.beginPath();c.arc(0,0,r*.35,0,TAU);c.fill()});
  g.save();g.translate(x,y);g.rotate(a);g.drawImage(img,-size/2,-size/2);g.restore()}
function background(cy,z){const[,a,b,far]=ZONES[z],sky=pre('sky'+z,H,c=>{const q=c.createLinearGradient(0,0,0,H);q.addColorStop(0,a);q.addColorStop(1,b);c.fillStyle=q;c.fillRect(0,0,H,H)});g.drawImage(sky,0,0,W,H);
  if(z>1){C(500,70,z>2?26:40,'#fff3d6');glow(500,70,110,'#fff3d655')}
  for(const[speed,gapY,alpha]of[[.15,130,.35],[.35,170,.7]]){g.globalAlpha=alpha;const off=cy*speed;
    for(let n=Math.floor(off/gapY)-1;n*gapY-off<H+90;n++){const y=n*gapY-off,h=hash(n+speed*50),x=h*W;
      if(z<2){gear(x,y,18+h*26,T*(n%2?.3:-.3),far);const tx=(x+300)%W;R(tx,y+20,34,gapY,far);R(tx-4,y+20,42,8,far);
        for(let j=0;j<4;j++)R(tx+13,y+38+j*24,8,10,'#ffd98a')}
      else if(z===2)for(let j=0;j<9;j++){R(x-j*16,y+j*9,32+j*32,10,far);if(j<3)R(x-j*16,y+j*9,32+j*32,4,'#fbeedb')}
      else{gear(x,y,30+h*30,T*(n%2?.2:-.2),far);for(let j=0;j<12;j++)R(hash(n*13+j)*W,y+hash(n+j*7)*gapY,2,2,'#fbeedb')}}}
  g.globalAlpha=1;
  for(let i=0;i<28;i++){const x=(hash(i)*W+Math.sin(T+i)*18+W)%W,y=((hash(i+99)*H+T*(z===2?35:-12)-cy*.6)%H+H)%H;g.globalAlpha=.5;R(x,y,2,2,z===2?'#fff':'#ffd98a')}g.globalAlpha=1;
  for(let y=-((cy%32)+32)%32-32;y<H;y+=32)for(const x of[0,W-13]){R(x,y,13,31,'#172a45');R(x+2,y+2,9,3,'#ffffff22');R(x+5,y+14,3,3,far);
    const n=Math.floor((y+cy)/32);if(n%6===0){const lx=x?x-5:x+18;glow(lx,y+10,26,'#ffd98a66');R(lx-3,y+6,6,9,'#ffd98a');R(lx-4,y+4,8,3,'#1b1530')}}}
const TOP={ice:'#bfe8f2',crumble:'#b57f5c',move:'#e09a66',lift:'#7fb5c9',blink:'#e8d36f',goal:'#ffd94a',spring:'#57c48a'};
function platform(q,cy,z){if(!active(q))return;
  if(q.type==='ground'){const y=-cy;R(0,y,W,H,'#3b2b45');R(0,y,W,5,'#e09a66');R(0,y+5,W,3,'#1b1530');for(let i=0;i<W;i+=32){R(i,y+8,2,H,'#1b1530');R(i+8,y+15,4,4,'#8f5263')}return}const y=q.y-cy,x=q.x+(q.broke?Math.sin(T*60)*2:0),w=q.w,metal=ZONES[z][4];
  if(q.type==='move'){R(q.bx-q.amp,y+5,q.amp*2+w,1,'#1b153066')}
  if(q.type==='lift')for(const lx of[x+6,x+w-8])for(let j=8;j<y+40&&j<H;j+=7)R(lx,y-j,2,4,'#1b1530aa');
  R(x+4,y+6,w,11,'#0003');R(x,y,w,12,'#1b1530');R(x+1,y+1,w-2,10,TOP[q.type]||metal);R(x+1,y+1,w-2,2,'#ffffff55');R(x+1,y+8,w-2,3,'#0003');
  for(let i=6;i<w-4;i+=14){R(x+i,y+4,3,3,'#1b1530');R(x+i,y+4,1,1,'#fff8')}
  if(q.type==='belt')for(let i=0;i<w-8;i+=12)R(x+2+((i+T*q.dir*30)%(w-8)+w-8)%(w-8),y+3,6,2,'#ffd94a');
  if(q.type==='solid'&&w>55){R(x+8,y+12,4,7,'#1b1530');R(x+w-12,y+12,4,7,'#1b1530');
    if(z===2)for(let i=4;i<w-4;i+=11){R(x+i,y+11,4,3+hash(i+q.by)*6,'#dff4fa')}}
  if(z===2&&q.type!=='ice')for(let i=0;i<w;i+=8)R(x+i,y-1,8,3+(i%16?1:0),'#fbeedb');
  if(q.type==='spring'){const s=T-q.boing<.25?5:0;for(let j=0;j<3;j++)R(x+w/2-9,y-2-j*(2+s/3),18,1,'#cfd3dc');R(x+w/2-12,y-8-s,24,3,'#d9534f')}
  if(q.type==='goal'){glow(320,y-30,120,'#ffd94a88');R(318,y-60,4,60,'#1b1530');for(let i=0;i<8;i++)R(322+i*5,y-60+Math.sin(T*6+i)*3,5,20,i%2?'#1b1530':'#fbeedb')}}
function hazard(z,cy){const y=z.y-cy;
  if(z.k==='pipe'){const[hx,hy,a]=hammer(z);g.save();g.translate(z.x+15,y-61);g.rotate(-a);R(-4,0,8,62,'#1b1530');R(-2,0,4,62,'#8b90a3');R(-15,61,30,18,'#1b1530');R(-13,63,26,14,'#d9534f');for(let i=-11;i<13;i+=10)R(i,63,4,14,'#ffd94a');g.restore();C(z.x+15,y-61,6,'#1b1530');C(z.x+15,y-61,2,'#cfd3dc');glow(hx,hy-z.y+y,28,'#ff6b5e44')}
  if(z.k==='saw'){R(z.x-z.amp,y,z.amp*2,2,'#1b1530');const x=z.x+Math.sin(T*z.sp)*z.amp;gear(x,y,7,T*9,'#cfd3dc');C(x,y,2,'#1b1530')}
  if(z.k==='mace'){const[x,by]=ball(z);for(let j=0;j<=8;j++)R(z.x+(x-z.x)*j/8-2,y+(by-z.y)*j/8-2,4,4,j%2?'#cfd3dc':'#1b1530');gear(x,by-cy,7,Math.PI/8,'#1b1530');C(x,by-cy,6,'#8b90a3');R(z.x-6,y-4,12,6,'#1b1530')}
  if(z.k==='icicle'){const iy=drop(z)-cy;R(z.x-8,y-118,16,5,'#1b1530');for(let j=0;j<6;j++)R(z.x-6+j,iy-8+j*3,12-j*2,3,'#dff4fa')}
  if(z.k==='laser'){const c=(T+z.off)%3;for(const x of[z.x-66,z.x+60]){R(x,y-5,7,19,'#1b1530');R(x+2,y-3,3,5,c<1.1||c>2.5&&T*12%2<1?'#ff4d6d':'#5a2a40')}
    if(c<1.1){R(z.x-59,y-2,119,4,'#ff4d6d88');R(z.x-59,y-1,119,2,'#fff')}}
  if(z.k==='fan'){R(z.x-7,y-14,14,28,'#1b1530');gear(z.x,y,5,T*(((T+z.off)%4<2)?20:1),'#8b90a3');
    if((T+z.off)%4<2)for(let i=0;i<12;i++)R(z.x+z.dir*((T*220+i*31)%360),y-20+hash(i)*40,14,1,'#fff7')}
  if(z.k==='steam'){const c=(T+z.off)%3;R(z.x-9,y-4,18,5,'#1b1530');g.globalAlpha=.85;
    if(c<1)for(let i=0;i<9;i++)C(z.x+Math.sin(T*20+i)*3,y-8-i*5,4+i*.6,'#fbeedb');else if(c>2.5)C(z.x,y-7-T*20%5,3,'#fbeedb');g.globalAlpha=1}}
function draw(){
  const a=me||{x:320,y:-900-Math.sin(performance.now()/6000)*700};if(!me)T=performance.now()/1000;
  cam+=(Math.min(-H+40,Math.max(goalY-200,a.y-210))-cam)*(1-Math.pow(.85,F));if(a.y-cam>H-30||a.y-cam<20)cam=Math.min(-H+40,a.y-210);
  const cy=cam,z=Math.min(3,Math.max(0,-a.y/GOAL*4|0)),on=y=>y-cy>-130&&y-cy<H+130;
  g.save();if(shake>0){shake-=F;g.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake)}
  background(cy,z);
  for(const q of plats)if(on(q.by))platform(q,cy,Math.min(3,Math.max(0,-q.by/GOAL*4|0)));
  for(const h of haz)if(on(h.y))hazard(h,cy);
  if(mode){if(mate){const sag=Math.max(0,90-Math.hypot(a.x-mate.x,a.y-mate.y))*.4;
      for(let i=0;i<=18;i++){const s=i/18,x=a.x+(mate.x-a.x)*s,y=a.y+(mate.y-a.y)*s-8+Math.sin(s*Math.PI)*sag-cy;R(x-3,y-2,6,5,'#1b1530');R(x-2,y-1,4,3,i%2?'#cfd3dc':'#8b90a3')}
      sprite(mate,1-id,cy)}
    sprite(me,id,cy)}
  parts=parts.filter(p=>(p.life-=F)>0);for(const p of parts){p.x+=p.vx*F;p.y+=p.vy*F;p.vy+=.04*F;g.globalAlpha=p.life/25;R(p.x,p.y-cy,3,3,p.c)}g.globalAlpha=1;
  g.restore();
  if(!mode)return;
  const m=Math.max(0,-me.y/M|0);g.font='700 16px "Pixelify Sans",monospace';R(18,8,230,30,'#172a45dd');R(24,31,218,3,'#ffffff33');R(24,31,218*Math.min(1,-me.y/-goalY),3,'#f3ae69');
  g.fillStyle='#fbeedb';g.fillText(`${m} m / 500 m   ${ZONES[z][0]}`,26,25);
  if(done){R(120,140,400,60,'#172a45');g.fillStyle='#ffd94a';g.fillText(`Geschafft in ${done/60|0} min ${done%60|0} s! Esc fürs Menü`,160,175)}
}
let last=performance.now(),acc=0,n=0,px=0,py=0;
const STEP=1000/60;
// zeichnet den Stand zwischen zwei Physikschritten, der Mitspieler wird weich nachgeführt
function render(){
  if(!mode){me=null;return draw()}
  const b=1-acc/STEP,real={x:me.x,y:me.y,T},moved=plats.filter(q=>q.dx||q.dy).map(q=>[q,q.x,q.y]);
  if(Math.hypot(me.x-px,me.y-py)<30){me.x-=(me.x-px)*b;me.y-=(me.y-py)*b}
  for(const[q]of moved){q.x-=q.dx*b;q.y-=q.dy*b}
  T-=b/60;
  let net;if(mate){net={x:mate.x,y:mate.y};const k=1-Math.pow(.65,F);
    if(mate.rx===undefined||Math.hypot(mate.x-mate.rx,mate.y-mate.ry)>120){mate.rx=mate.x;mate.ry=mate.y}
    mate.rx+=(mate.x-mate.rx)*k;mate.ry+=(mate.y-mate.ry)*k;mate.x=mate.rx;mate.y=mate.ry}
  draw();
  me.x=real.x;me.y=real.y;T=real.T;for(const[q,x,y]of moved){q.x=x;q.y=y}
  if(net){mate.x=net.x;mate.y=net.y}}
function loop(now){requestAnimationFrame(loop);const dt=Math.max(0,Math.min(100,now-last));last=now;F=dt/STEP;acc+=dt;
  // kleine Schwankungen der Bildrate ausgleichen
  if(Math.abs(acc-STEP)<2)acc=STEP;
  while(acc>=STEP){acc-=STEP;if(!mode)continue;px=me.x;py=me.y;step();
    if(mate&&++n%2===0){const{x,y,vx,vy,face,ground,slide}=me;send({t:'s',T,p:{x,y,vx,vy,face,ground,slide}})}}
  render()}
requestAnimationFrame(loop);
