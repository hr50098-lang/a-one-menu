// the sync loop, with the Sheet replaced by a stub that behaves like the real one
const fs=require('fs');
const D=require('./db'), C=require('./core'), A=require('./api'), {syncOnce}=require('./sync');
const f='/tmp/aone-sync.db'; [f,f+'-wal',f+'-shm'].forEach(x=>{try{fs.unlinkSync(x)}catch(e){}});
D.open(f);
D.db.prepare("INSERT INTO users (user,name,role,salt,hash,active,created) VALUES ('admin','المدير','admin','s','"+C.hash('s','123456')+"',1,0)").run();
D.set('MENU_JSON', JSON.stringify({sections:[{items:[{name:'بيتزا صيامي',desc:'ريد روص خضار شرمب',price:230}]}]}));
const ok=[]; const bad=[];
const chk=(n,c,x)=>(c?ok:bad).push(n+(c?'':' → '+JSON.stringify(x)));
const adm=A.login({user:'admin',pw:'123456'});
A.shopset({token:adm.token,closed:false});
A.shiftstart({token:adm.token});

// stub: the Sheet gives row 41 to the first order it accepts, and refuses nothing
let calls=[];
let nextRow=41;
const cloud=async(action,body)=>{calls.push({action,row:body.row,cid:body.cid}); if(action==='order'){return {ok:true,row:nextRow,id:'#'+nextRow};} return {ok:true};};

(async()=>{
  const o=A.order({token:adm.token,mode:'pickup',name:'عميل',items:[{name:'بيتزا صيامي — ريد روص خضار شرمب',qty:1}]});
  chk('local order has a cid', !!D.db.prepare('SELECT cid FROM orders WHERE row=?').get(o.row).cid, null);
  let r=await syncOnce({cfg:()=>({sheetUrl:'x'}),cloud});
  chk('order pushed', calls.filter(c=>c.action==='order').length===1, calls);
  chk('sheet row stored', D.db.prepare('SELECT sheet_row FROM orders WHERE row=?').get(o.row).sheet_row===41, D.db.prepare('SELECT sheet_row FROM orders WHERE row=?').get(o.row));
  // pay it locally: the status must go to the sheet's row, not ours
  A.status({token:adm.token,row:o.row,status:'سداد',pay:'كاش'});
  calls=[];
  r=await syncOnce({cfg:()=>({sheetUrl:'x'}),cloud});
  const st=calls.find(c=>c.action==='status');
  chk('status sent to the sheet row', !!st && st.row===41, calls);
  chk('outbox empty', r.left===0, r);
  // a second push of the same cid is not a new order
  const dup=A.order({token:adm.token,mode:'pickup',items:[{name:'بيتزا صيامي — ريد روص خضار شرمب',qty:1}],cid:D.db.prepare('SELECT cid FROM orders WHERE row=?').get(o.row).cid});
  chk('same cid is the same local order', dup.dup===true && dup.row===o.row, dup);
  // a status for an order the Sheet has not seen yet waits instead of going to a wrong row
  const o2=A.order({token:adm.token,mode:'pickup',items:[{name:'بيتزا صيامي — ريد روص خضار شرمب',qty:1}]});
  A.status({token:adm.token,row:o2.row,status:'سداد',pay:'كاش'});
  calls=[];
  const cloud2=async(action,body)=>{calls.push({action,row:body.row}); if(action==='order') return {ok:true,row:0}; return {ok:true};};
  const r2=await syncOnce({cfg:()=>({sheetUrl:'x'}),cloud:cloud2});
  chk('status waits for a sheet row', r2.left>0 && !calls.some(c=>c.action==='status'), {calls,left:r2.left});
  console.log('PASS '+ok.length);
  if(bad.length){console.log('FAIL '+bad.length); bad.forEach(x=>console.log('  - '+x)); process.exit(1);}
})();
