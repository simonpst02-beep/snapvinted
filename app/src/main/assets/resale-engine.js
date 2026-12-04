(function(){
"use strict";
function resaleModel(title) {
 const t=String(title||"").normalize("NFD").replace(/\p{M}/gu,"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
 const m=t.match(/\b(?:apple )?iphone (se|xr|xs|x|[0-9]{1,2})(?:\s+(pro max|pro|plus|mini|air|e|max))?\b/);
 const s=t.match(/\b(?:samsung )?(?:galaxy )?(s[0-9]{2})(?:\s*(ultra|plus|fe|edge|e|lite))?\b/);
 const mac=t.match(/\bmacbook (air|pro)\b/);
 const dyson=t.match(/\bdyson v\s*([0-9]{1,2})(?:\s+(absolute|animal|detect|origin|outsize|total clean|motorhead))?\b/);
 let key,query,flags=[];
 if(m){
   if(m[1]==="se" || (m[1]==="x"&&!m[2]))return null;
   key="iphone:"+m[1]+":"+(m[2]||"standard");query="iPhone "+m[1]+(m[2]?" "+m[2]:"");
 }else if(s){
   if(/\bs[0-9]{2}\s*\+/.test(String(title||"").toLowerCase()))s[2]="plus";
   key="galaxy:"+s[1]+":"+(s[2]||"standard");query="Samsung Galaxy "+s[1]+(s[2]?" "+s[2]:"");
 }else if(/\b(?:nintendo )?switch 2\b/.test(t)){key="switch:2";query="Nintendo Switch 2";
 }else if(/\b(?:nintendo )?switch oled\b|\boled nintendo switch\b/.test(t)){key="switch:oled";query="Nintendo Switch OLED";
 }else if(/\b(?:nintendo )?switch lite\b/.test(t)){key="switch:lite";query="Nintendo Switch Lite";
 }else if(/\bnintendo switch\b/.test(t)){key="switch:standard";query="Nintendo Switch";
 }else if(/\bxbox series [sx]\b/.test(t)){
   const v=t.match(/\bxbox series ([sx])\b/)[1];
   const vv=v==="x"&&/\b(?:digital|numerique|sans lecteur)\b/.test(t)?" digital":"";
   key="xbox:"+v+vv;query="Xbox Series "+v+vv;
 }else if(/\b(?:ps5|playstation 5)\b/.test(t)){
   const variant=t.match(/\b(pro|slim)\b/)?.[1]||"original";
   const disc=/\b(?:digital|numerique|sans lecteur)\b/.test(t)?"digital":/\b(?:standard|avec lecteur|disc edition|disque)\b/.test(t)?"disc":"";
   if(!disc&&variant!=="pro")return null;
   key="ps5:"+variant+":"+disc;query="PS5 "+(variant==="original"?"":variant+" ")+disc;
 }else if(mac){
   const ref=t.match(/\ba[0-9]{4}\b/)?.[0], chip=t.match(/\bm[1-5]\b/)?.[0];
   if(!ref&&!chip)return null;
   const cpu=chip?(chip+(t.match(/\bm[1-5] (pro|max)\b/)?.[1]?" "+t.match(/\bm[1-5] (pro|max)\b/)[1]:"")):"";
   key="macbook:"+mac[1]; query="MacBook "+mac[1]+" "+(cpu||ref);
   if(ref)flags.push(["ref",ref]); if(cpu)flags.push(["chip",cpu]);
   const inches=t.match(/\b(13|14|15|16)\s*(?:pouces|inch)\b/)?.[1]; if(inches)flags.push(["screen",inches]);
 }else if(dyson){
   key="dyson:v"+dyson[1]; query="Dyson V"+dyson[1]+(dyson[2]?" "+dyson[2]:"");
   if(dyson[2])flags.push(["kit",dyson[2]]);
 }else if(/\b(?:sage|breville)\b/.test(t)&&/\bbarista (express impress|express|touch impress|touch|pro)\b/.test(t)){
   const variant=t.match(/\bbarista (express impress|express|touch impress|touch|pro)\b/)[1];
   const brand=/\bsage\b/.test(t)?"sage":"breville";
   key=brand+":barista:"+variant;query=brand+" Barista "+variant;
 }else if(/\b(?:de ?longhi|delonghi)\b/.test(t)&&/\b(ecam|etam|esam|ec)\s*[0-9]/.test(t)){
   const ref=t.match(/\b(ecam|etam|esam|ec)\s*(\d{2,5})(?:\s+(\d{1,3}))?(?:\s*([a-z]{1,3}))?\b/);
   if(!ref||(!ref[3]&&!ref[4]))return null;
   const code=ref.slice(1).filter(Boolean).join("");
   key="delonghi:"+code;query="De Longhi "+ref.slice(1).filter(Boolean).join(" ");
 }else{
   // Do not guess from a brand, damaged component or vague category alone.
   return null;
 }
 const size=t.match(/\b(\d{1,4})\s*(go|gb|to|tb)\b/g)||[];
 if(/^(iphone|galaxy|macbook|xbox)/.test(key)){
  const capacities=size.map(x=>{const i=x.match(/(\d+)\s*(go|gb|to|tb)/);return +i[1]*(/to|tb/.test(i[2])?1024:1);});
  if(/^(iphone|galaxy)/.test(key)&&capacities.length===0)return null;
  if((/^macbook/.test(key)||/^xbox/.test(key))&&capacities.length===0)return null;
  if(capacities.length){const storage=Math.max(...capacities);flags.push(["storage",String(storage)]);if(/^iphone|^galaxy/.test(key))query+=" "+storage+" Go";}
  if(/^macbook/.test(key)&&capacities.length>1)flags.push(["ram",String(Math.min(...capacities))]);
 }
 return {key,query:query.trim(),flags};
}
function resaleAskingSample(source,list){
 const type=resaleModel(source.title);
 const seen=new Set(),prices=[];
 for(const item of list||[]){
  const title=String(item.title||"");
  if(!title||item.itemId===source.itemId&&source.itemId||
     !Array.isArray(item.buyingOptions)||!item.buyingOptions.includes("FIXED_PRICE")||
     String(item.conditionId??"")!=="3000"||
     !/\bEUR\b/.test(String(item.price?.currency||"")))continue;
  const normalized=title.normalize("NFD").replace(/\p{M}/gu,"").toLowerCase();
  if(/\b(lot|pack|bundle|hs|pour pieces|parts only|for parts|broken|defectueux|defectueuse|casse|cassee|a reparer|sans batterie|sans ecran|icloud bloque|coque|housse|ecran seul|carte mere|chargeur seul|boite vide|accessoire seul|batterie seule|tete seule|tube seul|en panne|bloque|ne fonctionne pas|ne s allume pas)\b/.test(normalized.replace(/['’]/g," ")))continue;
  if(/^\s*(manette|telecommande|chargeur|adaptateur|cable|support|batterie|ecran|boite|moteur|brosse|moulin|piece)\b/.test(normalized))continue;
  const candidate=resaleModel(title);
  if(type){
    if(!candidate||candidate.key!==type.key)continue;
    const wanted=new Map(type.flags),actual=new Map(candidate.flags);
    // Keep distinct configurations separate, even when both refer to the same product family.
    if([...wanted].some(([name,value])=>actual.get(name)!==value))continue;
    if(/^macbook/.test(type.key)&&(!wanted.has("ram")||!actual.has("ram")))continue;
    if(/^dyson/.test(type.key)&&wanted.get("kit")!==actual.get("kit"))continue;
  }else if(!source.epid || String(item.epid||"")!==String(source.epid))continue;
  if(source.epid&&item.epid&&String(item.epid)!==String(source.epid))continue;
  const value=Number(item.price?.value);
  if(!Number.isFinite(value)||value<=0)continue;
  const id=item.itemId||[title.toLowerCase(),item.seller?.username||"",value].join("|");
  if(seen.has(id))continue;
  seen.add(id);prices.push(value);
 }
 return prices;
}

function resaleRequest(source,market="EBAY_FR"){
 const model=resaleModel(source.title),epid=source.epid?String(source.epid):"";
 if(!model&&!epid)return null;
 return {key:"asking-v2:"+JSON.stringify([market,epid,model?.key||"",model?.flags||[]]),...(epid?{epid}:{query:model.query})};
}
function resaleEstimateFromListings(source,list){
 const prices=resaleAskingSample(source,list).sort((a,b)=>a-b);
 const median=values=>values.length%2?values[(values.length-1)/2]:(values[values.length/2-1]+values[values.length/2])/2;
 const mid=median(prices);
 const kept=prices.filter(v=>v>=mid*.5&&v<=mid*2);
 if(kept.length<3)return {value:null,count:kept.length};
 function quant(q){const p=(kept.length-1)*q,b=Math.floor(p);return kept[b]+(kept[Math.min(b+1,kept.length-1)]-kept[b])*(p-b);}
 return {value:median(kept),count:kept.length,min:kept[0],max:kept[kept.length-1],spread:kept.length>=4?quant(.75)/quant(.25):kept[kept.length-1]/kept[0],rejected:prices.length-kept.length,source:"asking"};
}

globalThis.SpyResale=Object.freeze({resaleRequest,resaleEstimateFromListings});
})();
