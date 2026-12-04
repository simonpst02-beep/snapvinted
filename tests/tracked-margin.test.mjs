import {readFileSync} from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
const html=readFileSync(new URL("../app/src/main/assets/index.html",import.meta.url),"utf8");
const vmContext=vm.createContext({defs:()=>({fr:13,fx:.35}),String});
vm.runInContext(html.slice(html.indexOf("const montantSuivi="),html.indexOf("function renderSuivi()")),vmContext);
vm.runInContext(html.slice(html.indexOf("function makeServerDeal("),html.indexOf("function removeLocalServerDeal(")),vmContext);
const margin=x=>vm.runInContext("margeReelle",vmContext)(x);
const makeServerDeal=x=>vm.runInContext("makeServerDeal",vmContext)(x);
const candidate={ebay_item_id:"fixture",purchase_price:"80",shipping_price:"6",resale_estimate:"200",repair_estimate:"30",ebay_fee_estimate:"12",net_margin:"72"};
test("M710 importer carries its own repair and fees, not app defaults",()=>{
  const item=makeServerDeal(candidate);
  assert.equal(item.piecesPrev,30);assert.equal(item.fraisPrev,12);assert.equal(item.pieces,"");
  assert.equal(margin(item).m,72);assert.equal(margin(item).estime,true);
});
test("real piece cost 0 replaces estimate, and clearing restores it",()=>{
  const item=makeServerDeal(candidate);
  assert.equal(margin({...item,pieces:0}).m,102);
  assert.equal(margin({...item,pieces:"0"}).m,102);
  assert.equal(margin({...item,pieces:"20,00".replace(",",".")}).m,82);
  assert.equal(margin({...item,pieces:""}).m,72);
});
test("real sale still uses forecast repairs until explicit value entered",()=>{
  const item=makeServerDeal(candidate);
  assert.equal(margin({...item,vente:200,statut:"vendu"}).reel,false);
  assert.equal(margin({...item,vente:200,statut:"vendu"}).m,72);
  assert.equal(margin({...item,vente:200,statut:"vendu",pieces:0}).reel,true);
  assert.equal(margin({...item,vente:200,statut:"vendu",pieces:0}).m,102);
});
test("old untouched forecast keeps original margin, missing values never become NaN",()=>{
  assert.equal(margin({achatPrev:86,reventePrev:200,margePrev:72}).m,72);
  assert.equal(margin({achatPrev:86,reventePrev:200,margePrev:72,achat:0,pieces:0}).m,173.65);
  assert.equal(Number.isFinite(margin({}).m),true);
});
test("manual and M710 both retain costs without conflating real and forecast",()=>{
  assert.match(html,/piecesPrev:arrondirSuivi\(d\.r\),fraisPrev:arrondirSuivi\(d\.f\)/);
  assert.match(html,/"Réparation estimée","Pièces \(coût réel\)","Frais de vente prévus"/);
});
