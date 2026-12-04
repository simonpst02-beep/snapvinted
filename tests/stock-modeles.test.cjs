const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const vm=require("node:vm");
const path=require("node:path");
const asset=process.argv[2]||path.join(__dirname,"new/app/src/main/assets/index.html");
const src=fs.readFileSync(asset,"utf8");
const first=src.indexOf("/* Stock de pièces : modèle/variante");
const last=src.indexOf("function renderStock(){",first);
assert(first>=0&&last>first);
function match(part,stock){
 const context={stock, p:typeof part==="string"?{nom:part}:part};
 context.store={json:()=>stock.map(s=>typeof s==="object"?s:{qte:1,nom:s})};
 return vm.runInNewContext(src.slice(first,last)+"\nenStock(p)?.nom;",context);
}
const cases=[
 ["régression iPhone 12 proposé pour 13","Écran OLED iPhone 13",["Écran OLED iPhone 12"],undefined],
 ["choisit le bon malgré ordre du stock","Écran OLED iPhone 13",["Écran OLED iPhone 12","Écran OLED iPhone13"],"Écran OLED iPhone13"],
 ["normalise accents et variante complète","écran IPHONE 13 PRO MAX",["ecran iPhone 13 Pro","ecran iPhone 13 Pro-Max"],"ecran iPhone 13 Pro-Max"],
 ["Plus ne vaut pas Pro","Écran iPhone 14 Plus",["Écran iPhone 14 Pro"],undefined],
 ["mini ne vaut pas standard","Écran iPhone 12 mini",["Écran iPhone 12"],undefined],
 ["part alternative non certaine","Écran iPhone 12/13",["Écran iPhone 12"],undefined],
 ["stock multi-modèle non certain","Écran iPhone 13",["Écran iPhone 13 ou 14"],undefined],
 ["stock multi-modèle non certain 2","Écran iPhone 13",["Écran iPhone 12 et iPhone 13"],undefined],
 ["recherche concordante", {nom:"Écran OLED",recherche:"ecran iphone 13",recherche_en:"iphone 13 oled screen"},["Écran OLED iPhone 13"],"Écran OLED iPhone 13"],
 ["recherche contradictoire", {nom:"Écran OLED iPhone 12",recherche:"ecran iphone 13"},["Écran OLED iPhone 12"],undefined],
 ["sans modèle, pas de suggestion","Écran OLED",["Écran OLED"],undefined],
 ["ne mélange pas pièce et appareil","Batterie iPhone 13",["Écran iPhone 13"],undefined],
 ["ne mélange pas technologies","Écran OLED iPhone 13",["Écran LCD iPhone 13"],undefined],
 ["ne mélange pas connecteurs","Port HDMI PS5 Slim",["Port USB-C PS5 Slim"],undefined],
 ["ne confond pas Galaxy appareils","Écran Amoled Galaxy A52 4G",["Écran Amoled Galaxy A52 5G","Écran Amoled Galaxy A52 4G"],"Écran Amoled Galaxy A52 4G"],
 ["variante réseau non indiquée","Écran Galaxy A52",["Écran Galaxy A52"],undefined],
 ["variante réseau confirmée par référence","Écran Galaxy A52 SM-A525F",["Écran Galaxy A52 SM-A525F"],"Écran Galaxy A52 SM-A525F"],
 ["référence normalisée dans fiche","Carte mère 820-00840-A",["Logic board 820-00840-A"],"Logic board 820-00840-A"],
 ["références divergentes, modèle même","Port HDMI PS5 CFI-1216A",["Port HDMI PS5 CFI-1116A"],undefined],
 ["référence commune n’annule pas 12 contre 13",{nom:"Écran iPhone 13",reference:"AB-12345"},[{qte:1,nom:"Écran iPhone 12",reference:"AB-12345"}],undefined],
 ["référence fabriquant explicite",{nom:"Écran",reference:"AB-12345"},[{qte:1,nom:"Écran réf. AB-12345"}],"Écran réf. AB-12345"],
 ["ne suppose pas une référence non renseignée","Port HDMI PS5 CFI-1216A",["Port HDMI PS5"],undefined],
 ["ne suppose pas une technologie non renseignée","Écran OLED iPhone 13",["Écran iPhone 13"],undefined],
 ["plusieurs variantes possibles sans référence","Écran iPhone 13",["Écran OLED iPhone 13","Écran LCD iPhone 13"],undefined],
 ["plusieurs révisions possibles sans référence","Port HDMI PS5",["Port HDMI PS5 CFI-1216A","Port HDMI PS5 CFI-1116A"],undefined],
 ["SKU épuisé ignoré","Écran iPhone 13",[{qte:0,nom:"Écran iPhone 13"}],undefined],
 ["soudure générique et désignation exacte","Pâte thermique MX-4",["Pâte thermique MX-6","Pâte thermique MX-4"],"Pâte thermique MX-4"],
 ["désignation générique non identique","Pâte thermique",["Pâte thermique MX-4"],undefined]
];
for(const [name,part,stock,want] of cases)test(name,()=>assert.equal(match(part,stock),want));
