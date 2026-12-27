const http=require('http'), fs=require('fs'), path=require('path');
const D=require('./db'), C=require('./core'), {startServer}=require('./server');
const f='/tmp/aone-http.db'; [f,f+'-wal',f+'-shm'].forEach(x=>{try{fs.unlinkSync(x)}catch(e){}});
D.open(f);
D.db.prepare("INSERT INTO users (user,name,role,salt,hash,active,created) VALUES ('admin','المدير','admin','s','"+C.hash('s','123456')+"',1,0)").run();
D.set('MENU_JSON', JSON.stringify({sections:[{items:[{name:'بيتزا صيامي',desc:'ريد صوص خضار شرمب',price:230}]}]}));
D.db.prepare("INSERT INTO places (place,fee) VALUES ('قنا',25)").run();
function post(port, body){return new Promise((res,rej)=>{const d=JSON.stringify(body);const r=http.request({host:'127.0.0.1',port,path:'/exec',method:'POST',headers:{'Content-Type':'text/plain','Content-Length':Buffer.byteLength(d)}},x=>{let o='';x.on('data',c=>o+=c);x.on('end',()=>{try{res(JSON.parse(o))}catch(e){rej(e)}})});r.on('error',rej);r.write(d);r.end();});}
function get(port, p){return new Promise((res,rej)=>{http.get({host:'127.0.0.1',port,path:p},x=>{let o='';x.on('data',c=>o+=c);x.on('end',()=>res(o))}).on('error',rej);});}
(async()=>{
  const srv=await startServer(path.join(__dirname,'ui')); const port=srv.address().port;
  const html=await get(port,'/dash.html');
  console.log('page served:', html.length>1000, 'api rewritten:', html.indexOf('http://127.0.0.1:'+port+'/exec')>0, 'no google api:', html.indexOf('script.google.com')<0);
  const log=await post(port,{action:'login',user:'admin',pw:'123456'});
  console.log('login over http:', log.ok, log.role);
  await post(port,{action:'shopset',token:log.token,closed:false});
  const sh=await post(port,{action:'shiftstart',token:log.token});
  const o=await post(port,{action:'order',token:log.token,mode:'delivery',place:'قنا',rider:'',items:[{name:'بيتزا صيامي — ريد صوص خضار شرمب',qty:1}]});
  console.log('order over http:', o.ok, o.total, o.id);
  const un=await post(port,{action:'nope'});
  console.log('unknown action refused:', un.ok===false && un.error==='unknown');
  const st=await post(port,{action:'shopstate'});
  console.log('shop open:', st.open, 'onShift', st.onShift);
  srv.close();
})();
