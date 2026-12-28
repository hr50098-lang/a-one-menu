// demo mode: seeded menu, everything works locally, reset wipes it
const fs=require('fs'), path=require('path'), http=require('http');
const D=require('./db'), C=require('./core'), A=require('./api'), {startServer}=require('./server');
const f='/tmp/aone-demo.db'; [f,f+'-wal',f+'-shm'].forEach(x=>{try{fs.unlinkSync(x)}catch(e){}});
D.open(f);
D.db.prepare("INSERT INTO users (user,name,role,salt,hash,active,created) VALUES ('admin','المدير','admin','s','"+C.hash('s','123456')+"',1,0)").run();
const ok=[], bad=[]; const chk=(n,c,x)=>(c?ok:bad).push(n+(c?'':' → '+JSON.stringify(x)));
chk('seed menu', A.demoseed({}).ok && Object.keys(C.prices()).length>=10, Object.keys(C.prices()).length);
chk('places seeded', A.places().places.length===2, A.places());
const adm=A.login({user:'admin',pw:'123456'});
A.shopset({token:adm.token,closed:false});
A.shiftstart({token:adm.token});
const first=Object.keys(C.prices())[0];
const o=A.order({token:adm.token,mode:'pickup',name:'عرض',phone:'01000000000',items:[{name:first,qty:2}]});
chk('order in demo', o.ok, o);
chk('paid in demo', A.status({token:adm.token,row:o.row,status:'سداد',pay:'كاش'}).ok, null);
const rep=A.report({token:adm.token,from:C.dayStart(C.dayStr(C.now())),to:C.now()+86400000});
chk('report works in demo', rep.ok && rep.summary.total>0, rep.summary);
const st=A.settle({token:adm.token,from:C.dayStart(C.dayStr(C.now())),to:C.now()+86400000});
chk('treasury works in demo', st.ok, st.ok);
chk('outbox has rows (they are simply never pushed in demo)', D.db.prepare('SELECT COUNT(*) c FROM outbox').get().c>0, null);
const r=A.demoReset({});
chk('reset empties the demo', r.ok && D.db.prepare('SELECT COUNT(*) c FROM orders').get().c===0 && D.db.prepare('SELECT COUNT(*) c FROM outbox').get().c===0, null);
chk('reset keeps the menu', Object.keys(C.prices()).length>=10, null);
chk('reset zeroes the treasury', D.db.prepare('SELECT COALESCE(SUM(amount),0) s FROM treasuries').get().s===0, null);
(async()=>{
  const srv=await startServer(path.join(__dirname,'ui'),{demo:true});
  const port=srv.address().port;
  const html=await new Promise((res,rej)=>{http.get({host:'127.0.0.1',port,path:'/dash.html'},x=>{let o='';x.on('data',d=>o+=d);x.on('end',()=>res(o))}).on('error',rej);});
  chk('demo bar injected', html.indexOf('نسخة عرض — البيانات على الجهاز ومفيش مزامنة')>0, null);
  chk('reset button injected', html.indexOf('مسح بيانات العرض')>0, null);
  chk('api still local', html.indexOf('127.0.0.1:'+port+'/exec')>0, null);
  const srv2=await startServer(path.join(__dirname,'ui'),{demo:false});
  const html2=await new Promise((res,rej)=>{http.get({host:'127.0.0.1',port:srv2.address().port,path:'/dash.html'},x=>{let o='';x.on('data',d=>o+=d);x.on('end',()=>res(o))}).on('error',rej);});
  chk('no demo bar in a real install', html2.indexOf('نسخة عرض — البيانات')<0, null);
  srv.close(); srv2.close();
  console.log('PASS '+ok.length);
  if(bad.length){console.log('FAIL '+bad.length); bad.forEach(x=>console.log('  - '+x)); process.exit(1);}
})();
