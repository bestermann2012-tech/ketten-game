const http=require('http'),fs=require('fs'),path=require('path'),{WebSocketServer}=require('ws');
const files={'/':['index.html','text/html; charset=utf-8'],'/game.js':['game.js','text/javascript']};
const server=http.createServer((q,r)=>{const f=files[q.url.split('?')[0]];if(!f){r.writeHead(404);return r.end()}
  r.writeHead(200,{'Content-Type':f[1],'Cache-Control':'no-cache'});fs.createReadStream(path.join(__dirname,f[0])).pipe(r)});
const wss=new WebSocketServer({server,maxPayload:1024}),lobbies=new Map();let next=1;
const send=(w,m)=>w.readyState===1&&w.send(JSON.stringify(m));
const list=()=>({t:'list',l:[...lobbies].filter(([,p])=>p.length<2).map(([n])=>n)});
const update=()=>{const m=list();wss.clients.forEach(w=>w.n||send(w,m))};
function leave(ws){const room=lobbies.get(ws.n);if(!room)return;lobbies.delete(ws.n);room.forEach(p=>{p.n=0;if(p!==ws)send(p,{t:'left'})});update()}
const info=n=>lobbies.get(n).forEach((p,i)=>send(p,{t:'lobby',n,host:i===0,players:lobbies.get(n).length}));
wss.on('connection',ws=>{ws.alive=true;ws.on('pong',()=>ws.alive=true);send(ws,list());
  ws.on('message',d=>{let m;try{m=JSON.parse(d)}catch{return}if(!m)return;const room=lobbies.get(ws.n);
    if(m.t==='create'&&!room){ws.n=next++;lobbies.set(ws.n,[ws]);info(ws.n);update()}
    else if(m.t==='join'&&!room){const r=lobbies.get(m.n);if(!r||r.length>1)return send(ws,list());r.push(ws);ws.n=m.n;info(m.n);update()}
    else if(m.t==='go'&&room&&room[0]===ws&&room.length===2)room.forEach((p,i)=>send(p,{t:'start',id:i}));
    else if(m.t==='leave'){leave(ws);send(ws,list())}
    else if(m.t==='s'&&room)room.forEach(p=>p!==ws&&send(p,m))});
  ws.on('close',()=>leave(ws));ws.on('error',()=>{})});
setInterval(()=>wss.clients.forEach(w=>{if(!w.alive)return w.terminate();w.alive=false;w.ping()}),3e4);
server.listen(process.env.PORT||3000,()=>console.log('läuft'));
