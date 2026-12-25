const $=id=>document.getElementById(id),g=$('c').getContext('2d'),W=640,H=360,M=16,GOAL=500*M;
// Level: fester Seed, damit beide Spieler dieselbe Welt sehen
let seed=7;const rnd=(a,b)=>a+(seed=(seed*16807)%2147483647)/2147483647*(b-a);
const plats=[{x:0,y:0,w:W,type:'ground'}],haz=[];
{let y=0,x=280,w=100,dir=1,i=0;
while(-y<GOAL-60){const d=-y/GOAL,z=Math.min(3,d*4|0);i++;
  y-=rnd(36,44)+d*12;const nw=Math.round(rnd(84,110)-d*50),gap=rnd(8,28)+d*38;
  let nx=dir>0?x+w+gap:x-gap-nw;
  if(nx<20||nx+nw>W-20){dir=-dir;nx=dir>0?x+w*.5+gap:x+w*.5-gap-nw}
  x=Math.max(20,Math.min(W-20-nw,nx));w=nw;
  const p={x,y,w,type:'solid',bx:x},r=rnd(0,1);
  if(i%14===0){p.x=p.bx=x=Math.max(20,Math.min(W-180,x-40));p.w=w=150; // Raststelle mit Hindernis
    haz.push(z%2?{k:'saw',x:x+75,y:y-7,amp:45,sp:1.4+z*.3}:{k:'pipe',x:x+60,y:y-30,w:30})}
  else if(z===1&&r<.45){p.type='move';p.amp=40;p.sp=rnd(.8,1.3)}
  else if(z===1&&r<.65)haz.push({k:'steam',x:x+w/2,y,off:rnd(0,3)});
  else if(z===2)p.type=r<.35?'ice':r<.65?'crumble':r<.8?'move':'solid';
  else if(z===3)p.type=r<.25?'blink':r<.45?'belt':r<.65?'move':r<.8?'crumble':'solid';
  if(p.type==='move'&&!p.amp){p.amp=35+z*8;p.sp=rnd(1,1.7)}
  p.off=rnd(0,6);p.dir=rnd(0,1)<.5?-1:1;plats.push(p)}
plats.push({x:0,y:y-44,w:W,type:'goal'});}
const goalY=plats.at(-1).y;

let ws,mode=null,id=0,me,mate,T=0,t0=0,done=0,keys={};
const spawn=i=>({x:290+i*40,y:0,vx:0,vy:0,ground:true,slide:0,face:1,peak:0,fall:false,hurt:0,on:null,air:false,run:0});
function start(m,i=0){mode=m;id=i;me=spawn(i);mate=m==='duo'?spawn(1-i):null;t0=performance.now();done=0;plats.forEach(p=>p.broke=p.gone=0);$('menu').hidden=true;document.activeElement.blur()}
function menu(msg=''){mode=null;$('menu').hidden=false;$('msg').textContent=msg;if(ws){ws.onclose=null;ws.close();ws=null}}
function connect(first){menu('Verbinde…');ws=new WebSocket(location.origin.replace(/^http/,'ws'));
  ws.onopen=()=>ws.send(JSON.stringify(first));ws.onclose=()=>menu('Verbindung verloren.');
  ws.onmessage=e=>{const m=JSON.parse(e.data);
    if(m.t==='room')$('msg').textContent='Dein Code: '+m.code+' (warte auf Partner)';
    if(m.t==='start')start('duo',m.id);if(m.t==='error')menu(m.msg);if(m.t==='left')menu('Dein Partner ist weg.');
    if(m.t==='s'&&mate){Object.assign(mate,m.p);if(id===1&&Math.abs(T-m.T)>.15)t0=performance.now()-m.T*1000}}}
$('solo').onclick=()=>{menu();start('solo')};
$('create').onclick=()=>connect({t:'create'});
$('join').onclick=()=>connect({t:'join',code:$('code').value.trim()});
onkeydown=e=>{if(e.code==='Escape')return menu();if(!mode)return;if(!e.repeat)keys[e.code+'!']=1;keys[e.code]=1};
onkeyup=e=>keys[e.code]=0;onblur=()=>keys={};

const platX=(p,t)=>p.type==='move'?Math.max(12,Math.min(W-12-p.w,p.bx+Math.sin(t*p.sp+p.off)*p.amp)):p.x;
const active=p=>!(p.type==='blink'&&(T+p.off)%3.4>2.2)&&!(p.broke&&T-p.broke>.6&&T-p.broke<4);
function hit(vx,vy){if(me.hurt>0)return;me.vx=vx;me.vy=vy;me.hurt=40;me.ground=false}
function step(){
  T=(performance.now()-t0)/1000;const p=me,k=keys;
  for(const q of plats){if(q.broke&&T-q.broke>=4)q.broke=0;if(q.type==='move'){const n=platX(q,T);q.dx=n-q.x;q.x=n}}
  if(p.ground&&p.on){if(p.on.type==='move')p.x+=p.on.dx;if(p.on.type==='belt')p.x+=p.on.dir*.9}
  const dir=(k.KeyD?1:0)-(k.KeyA?1:0),ice=p.on&&p.on.type==='ice';
  if(dir)p.face=dir;
  if(k['KeyS!']&&p.ground&&!p.slide){p.slide=34;p.vx=p.face*4.2}
  if(p.slide){p.slide--;p.vx*=.975;if(!p.slide&&pipeAt(18))p.slide=1}
  else if(p.hurt<20){const a=p.ground?(ice?.07:.6):.3;p.vx+=Math.max(-a,Math.min(a,dir*2.4-p.vx))}
  let held=false,taut=false;
  if(mate)taut=Math.hypot(mate.x-p.x,mate.y-p.y)>86;
  if(k['KeyW!']&&(p.ground||(taut&&mate.ground&&p.vy>-1))){p.vy=-6.6;p.ground=false;p.slide=0}
  keys['KeyW!']=keys['KeyS!']=0;
  p.vy=Math.min(9,p.vy+.35);const oy=p.y;p.x+=p.vx;p.y+=p.vy;
  if(mate){ // Kette: wer in der Luft hängt, wird stärker gezogen als wer steht
    const dx=mate.x-p.x,dy=mate.y-p.y,d=Math.hypot(dx,dy),L=90;
    if(d>L){const share=p.ground===mate.ground?.5:p.ground?.08:1,c=Math.min(d-L,12)*share,nx=dx/d,ny=dy/d;
      p.x+=nx*c;p.y+=ny*c;const v=p.vx*nx+p.vy*ny;if(v<0){p.vx-=v*nx*share;p.vy-=v*ny*share}
      if(mate.ground&&ny<-.5){held=true;p.fall=false}}}
  p.x=Math.max(18,Math.min(W-18,p.x));
  p.ground=false;p.on=null;
  if(p.vy>=0)for(const q of plats){
    if(p.fall&&q.type!=='ground')continue;
    if(active(q)&&p.x+5>q.x&&p.x-5<q.x+q.w&&oy<=q.y+2&&p.y>=q.y){p.y=q.y;p.vy=0;p.ground=true;p.on=q;
      if(q.type==='crumble'&&!q.broke)q.broke=T;break}}
  if(p.on&&p.on.type==='goal'&&!done&&(!mate||mate.y<=goalY+4))done=T;
  if(p.y>0){p.y=0;p.vy=0;p.ground=true}
  if(p.ground||held){p.peak=p.y;p.fall=false}else{p.peak=Math.min(p.peak,p.y);if(p.y-p.peak>110)p.fall=true}
  if(p.hurt)p.hurt--;
  const h=p.slide?9:18;
  for(const z of haz){
    if(z.k==='saw'){const sx=z.x+Math.sin(T*z.sp)*z.amp;if(Math.abs(p.x-sx)<11&&p.y>z.y-9&&p.y-h<z.y+9)hit(p.x<sx?-5:5,-4)}
    if(z.k==='steam'&&(T+z.off)%3<1&&Math.abs(p.x-z.x)<10&&p.y<=z.y+1&&p.y>z.y-50)hit((p.x<z.x?-1:1)*3.5,-6)}
  if(pipeAt(h))hit(-p.face*5,-2.5);
  p.air=!p.ground;if(p.ground&&Math.abs(p.vx)>.3)p.run++;
}
function pipeAt(h){return haz.some(z=>z.k==='pipe'&&me.x+5>z.x&&me.x-5<z.x+z.w&&me.y-h<z.y+18&&me.y>z.y+10)}

const R=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))};
const HEAD=['....kkkk....','..kkhhhhk...','.khhhhhhhk..','khhhhhhhhhk.','.khhshhhhk..','.khsesseshk.','..kssssssk..','..kwwvvwwk..','.kwkvvvvkwk.','.kgkvvvvkgk.','.kkkbbbbkkk.','..kpppppk...'];
const LEGS=[['..kppkppk...','..kwwkwwk...','..kbbkbbk...','.kbbbkbbbk..'],['.kppk.kppk..','.kww...kwwk.','kbbk...kbbk.','kbbk....kkk.']];
function sprite(p,i,cx,cy){const C={k:'#1b1530',h:'#f7ecd9',s:'#f2ae6c',e:'#4a2233',w:'#fbeedb',v:i?'#4f7d8c':'#8a6f78',g:'#6e3b48',b:i?'#2f4f63':'#70505c',p:'#6b6b73'};
  const rows=HEAD.concat(LEGS[p.air?1:(p.run/6|0)%2]);
  g.save();g.translate(Math.round(p.x-cx),Math.round(p.y-cy));if(p.face<0)g.scale(-1,1);if(p.slide)g.scale(1.3,.55);
  rows.forEach((row,y)=>[...row].forEach((c,x)=>C[c]&&R(x-6,y-16-2,1.05,y===15?3:1.05,C[c])));g.restore()}
const ZONES=[['Kesselwerk','#f3ae69','#c5825f','#665a78'],['Dampfschacht','#d98a6a','#a35f5e','#4d4a6b'],['Frostgipfel','#c98fc4','#8d68ad','#6e3b3b'],['Sternenuhr','#27305a','#3d4578','#6a5a8c']];
function draw(){
  const cy=Math.min(-H+40,Math.max(goalY-200,me.y-220)),d=Math.min(.999,-me.y/GOAL),z=d*4|0,[name,sky,far,metal]=ZONES[z];
  R(0,0,W,H,sky);
  for(let i=0;i<14;i++){const x=(i*173)%W,y=((i*131-cy*.3)%440+440)%440-40;
    if(z<2){g.strokeStyle=far;g.lineWidth=8;g.setLineDash([8,5]);g.beginPath();g.arc(x,y,20+i%3*10,0,7);g.stroke();g.setLineDash([])}
    else if(z===2)for(let j=0;j<5;j++)R(x-j*12,y+j*8,24+j*24,8,far);
    else R(x,y,3,3,'#fbeedb')}
  if(z===2)for(let i=0;i<60;i++)R((i*97+Math.sin(T+i)*20+W)%W,(i*53+T*30)%H,2,2,'#fff');
  for(let y=-((cy%24)+24)%24;y<H;y+=24)for(const x of[0,W-12]){R(x,y,12,23,'#172a45');R(x+4,y+9,4,4,metal)}
  for(const q of plats){const y=q.y-cy,x=q.x;if(y<-30||y>H+10)continue;
    if(!active(q))continue;const sh=q.broke?Math.sin(T*60)*2:0;
    R(x+sh,y,q.w,11,'#1b1530');R(x+1+sh,y+1,q.w-2,9,{ice:'#bfe8f2',crumble:'#9b6a4f',move:'#c5825f',blink:'#e8d36f',goal:'#e8d36f'}[q.type]||metal);
    if(z===2&&q.type!=='ice')R(x+sh,y,q.w,3,'#fbeedb');
    for(let i=6;i<q.w-4;i+=16)R(x+i+sh+(q.type==='belt'?((T*q.dir*30)%16):0),y+4,q.type==='belt'?6:3,3,'#1b1530')}
  for(const h of haz){const y=h.y-cy;if(y<-60||y>H+60)continue;
    if(h.k==='pipe'){R(h.x+12,y-60,6,60,'#1b1530');R(h.x,y,h.w,18,'#1b1530');R(h.x+2,y+2,h.w-4,14,'#d9534f')}
    if(h.k==='saw'){g.save();g.translate(h.x+Math.sin(T*h.sp)*h.amp,y);g.rotate(T*8);for(let i=0;i<4;i++){g.rotate(Math.PI/4);R(-9,-9,18,18,i%2?'#cfd3dc':'#8b90a3')}R(-3,-3,6,6,'#1b1530');g.restore()}
    if(h.k==='steam'){const c=(T+h.off)%3;R(h.x-9,y-3,18,4,'#1b1530');
      if(c<1)for(let i=0;i<9;i++)R(h.x-6+Math.sin(T*20+i)*4,y-8-i*5,12,7,'#fbeedb');else if(c>2.5)R(h.x-3,y-8,6,4,'#fbeedb')}}
  if(mate){const a=me,b=mate,sag=Math.max(0,90-Math.hypot(a.x-b.x,a.y-b.y))*.4;
    for(let i=0;i<=14;i++){const s=i/14;R(a.x+(b.x-a.x)*s-2,a.y+(b.y-a.y)*s-8+Math.sin(s*Math.PI)*sag-cy,4,3,i%2?'#cfd3dc':'#1b1530')}
    sprite(mate,1-id,0,cy)}
  sprite(me,id,0,cy);
  g.font='700 16px "Pixelify Sans",monospace';R(18,8,230,24,'#172a45cc');g.fillStyle='#fbeedb';g.fillText(`${Math.max(0,-me.y/M|0)} m / 500 m   ${name}`,26,25);
  if(done){R(120,140,400,60,'#172a45');g.fillStyle='#f3ae69';g.fillText(`Geschafft in ${done/60|0} min ${done%60|0} s! Esc fürs Menü`,160,175)}
}
let last=performance.now(),acc=0,n=0;
function loop(now){requestAnimationFrame(loop);acc=Math.min(100,acc+now-last);last=now;if(!mode)return;
  while(acc>=1000/60){step();acc-=1000/60;
    if(mate&&++n%3===0&&ws&&ws.readyState===1){const{x,y,face,ground,slide,air,run}=me;ws.send(JSON.stringify({t:'s',T,p:{x,y,face,ground,slide,air,run}}))}}
  draw()}
requestAnimationFrame(loop);
