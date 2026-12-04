import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";
import { resaleRequest, resaleEstimateFromListings } from "../backend/resale-engine.mjs";
import { resaleEstimate } from "../backend/ebay-watcher.mjs";

const row=(title,value,id,conditionId="3000",buyingOptions=["FIXED_PRICE"],extra={})=>({itemId:id,title,price:{value,currency:"EUR"},conditionId,buyingOptions,...extra});
const iphone={title:"Apple iPhone 12 128 Go écran cassé HS",itemId:"buy-i12"};
const iphoneListings=[
 row("iPhone 12 128GB noir",150,"1"),
 row("Apple iPhone 12 128 Go",160,"2"),
 row("iPhone 12 128GB débloqué",170,"3"),
 row("iPhone 12 Pro 128 Go",230,"4"),
 row("iPhone 12 64 Go",110,"5"),
 row("Coque iPhone 12 128 Go",10,"6"),
 row("iPhone 12 128 Go",370,"7","1000"),
 row("iPhone 12 128 Go",45,"8","3000",["AUCTION"]),
 row("iPhone 12 128 Go",46,"9","3000",["FIXED_PRICE"],{price:{value:46,currency:"GBP"}}),
 row("iPhone 12 128 Go cassé",50,"buy-i12"),
 row("iPhone 12 128GB noir",150,"1")
];
const kits={title:"Dyson V11 Absolute HS"};
const kitListings=[
 row("Dyson V11 Absolute",170,"1"),
 row("Aspirateur Dyson V11 Absolute",185,"2"),
 row("Dyson V11 Absolute occasion",195,"3"),
 row("Brosse Dyson V11 Absolute",45,"4"),
 row("Dyson V11 Animal",140,"5")
];
test("three comparable used fixed-price listings only, without duplicates",()=>{
 const r=resaleEstimateFromListings(iphone,iphoneListings);
 assert.deepEqual([r.value,r.count,r.min,r.max,r.source],[160,3,150,170,"asking"]);
 assert.notEqual(resaleRequest(iphone).key,resaleRequest({title:"iPhone 12 64 Go"}).key);
 assert.notEqual(resaleRequest(iphone).key,resaleRequest(iphone,"EBAY_DE").key);
 assert.equal(resaleRequest({title:"iPhone 12 sans stockage indiqué"}),null);
 assert.equal(resaleEstimateFromListings(iphone,iphoneListings.slice(0,2)).value,null);
});
test("appliance packs and variants are not mixed",()=>{
 const r=resaleEstimateFromListings(kits,kitListings);
 assert.deepEqual([r.value,r.count,r.min,r.max],[185,3,170,195]);
 assert.notEqual(resaleRequest({title:"Sage Barista Express HS"}).key,resaleRequest({title:"Sage Barista Express Impress HS"}).key);
});
test("WebView and M710 use identical results and cache keys",async()=>{
 const code=await readFile(new URL("../app/src/main/assets/resale-engine.js",import.meta.url),"utf8");
 const web=vm.runInNewContext(code+";globalThis.SpyResale;");
 for(const [item,rows] of [[iphone,iphoneListings],[kits,kitListings]]){
  assert.equal(JSON.stringify(web.resaleRequest(item)),JSON.stringify(resaleRequest(item)));
  assert.equal(JSON.stringify(web.resaleEstimateFromListings(item,rows)),JSON.stringify(resaleEstimateFromListings(item,rows)));
 }
});
test("M710 only requests used fixed-price offers; no fallback to new or stale keys",async()=>{
 const saved={...process.env};
 process.env.EBAY_CLIENT_ID="fixture";process.env.EBAY_CLIENT_SECRET="fixture";process.env.EBAY_MARKETPLACE="EBAY_FR";
 const requests=[],queries=[],original=globalThis.fetch;
 globalThis.fetch=async url=>{
  const u=new URL(url);requests.push(u);
  return new Response(JSON.stringify(u.pathname.includes("oauth2")?{access_token:"fixture",expires_in:3600}:{itemSummaries:iphoneListings}));
 };
 try{
  const result=await resaleEstimate({query:async(sql,params)=>{queries.push({sql,params});return{rowCount:0,rows:[]};}},iphone,{requests:0});
  assert.equal(result.value,160);
  const listings=requests.filter(u=>u.pathname.includes("/search"));
  assert.equal(listings.length,1);
  assert.match(listings[0].searchParams.get("filter"),/conditionIds:\{3000\}/);
  assert.match(listings[0].searchParams.get("filter"),/buyingOptions:\{FIXED_PRICE\}/);
  assert.match(queries[0].params[0],/^asking-v2:/);
  assert.equal(queries[1].params[1],160);
 }finally{
  globalThis.fetch=original;
  for(const name of ["EBAY_CLIENT_ID","EBAY_CLIENT_SECRET","EBAY_MARKETPLACE"]){if(name in saved)process.env[name]=saved[name];else delete process.env[name];}
 }
});
