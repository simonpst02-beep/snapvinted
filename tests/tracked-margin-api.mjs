import assert from "node:assert/strict";
const initial={id:"fixture",t:"Console test",achatPrev:86,reventePrev:200,margePrev:72,piecesPrev:30,fraisPrev:12,pieces:""};
async function api(path,method="GET",body) {
  const r=await fetch("http://127.0.0.1:8103"+path,{method,headers:body?{"Content-Type":"application/json"}:{},body:body?JSON.stringify(body):undefined});
  const data=await r.json(); assert.equal(r.ok,true,JSON.stringify({path,status:r.status,data})); return data;
}
const post=x=>api("/api/tracked","POST",x);
const importItems=(...suivi)=>api("/api/import/backup?replace=1","POST",{app:"spyebay",version:1,suivi});
const check=(x,parts=30,fee=12,actual="")=>assert.deepEqual([x.piecesPrev,x.fraisPrev,x.pieces],[parts,fee,actual]);
check(await post(initial));check((await api("/api/tracked"))[0]);check((await api("/api/sync")).tracked[0]);
const {piecesPrev,fraisPrev,...legacy}=initial;
check(await post({...legacy,pieces:0}),30,12,0);
check((await api("/api/sync")).tracked[0],30,12,0);
check(await api("/api/tracked/fixture","PATCH",{pieces:""}),30,12);
await importItems({...legacy,pieces:0});check((await api("/api/sync")).tracked[0],30,12,0);
await importItems({...initial,piecesPrev:0,fraisPrev:0,pieces:0});check((await api("/api/sync")).tracked[0],0,0,0);
await importItems({...legacy,reventePrev:202});check((await api("/api/sync")).tracked[0],null,null);
console.log("M710 tracking POST, GET, PATCH, sync, legacy and current backup verified");
