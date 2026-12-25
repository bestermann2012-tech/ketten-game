const http=require('http'),fs=require('fs'),path=require('path'),{WebSocketServer}=require('ws');
const files={'/':['index.html','text/html; charset=utf-8'],'/game.js':['game.js','text/javascript']};
const server=http.createServer((q,r)=>{const f=files[q.url.split('?')[0]];if(!f){r.writeHead(404);return r.end()}
  r.writeHead(200,{'Content-Type':f[1],'Cache-Control':'no-cache'});fs.createReadStream(path.join(__dirname,f[0])).pipe(r)});
const rooms=new Map(),send=(w,m)=>w&&w.readyState===1&&w.send(JSON.stringify(m));
new WebSocketServer({server,maxPayload:1024}).on('connection',ws=>{
  ws.alive=true;ws.on('pong',()=>ws.alive=true);
  const leave=()=>{const room=rooms.get(ws.code);if(!room)return;room.forEach(p=>{if(p!==ws){send(p,{t:'left'});p.code=null}});rooms.delete(ws.code);ws.code=null};
  ws.on('message',d=>{let m;try{m=JSON.parse(d)}catch{return}if(!m)return;
    if(m.t==='create'){leave();let c;do c=Math.random().toString(36).slice(2,6).toUpperCase().padEnd(4,'X');while(rooms.has(c));rooms.set(c,[ws]);ws.code=c;send(ws,{t:'room',code:c})}
    else if(m.t==='join'){leave();const c=String(m.code).toUpperCase(),room=rooms.get(c);
      if(!room||room.length>1)return send(ws,{t:'error',msg:room?'Der Raum ist voll.':'Diesen Code gibt es nicht.'});
      room.push(ws);ws.code=c;room.forEach((p,i)=>send(p,{t:'start',id:i}))}
    else if(m.t==='s')(rooms.get(ws.code)||[]).forEach(p=>p!==ws&&send(p,m))});
  ws.on('close',leave);ws.on('error',()=>{})
});
setInterval(()=>server.emit('ping'),3e4);
server.on('ping',()=>{for(const room of rooms.values())room.forEach(w=>{if(!w.alive)return w.terminate();w.alive=false;w.ping()})});
server.listen(process.env.PORT||3000,()=>console.log('läuft'));
