const fs=require('fs'),path=require('path');
const NM='/home/claude/build/node_modules/';
const OUT=process.argv[2];
const wc=require(NM+'world-countries');
const sel=wc.filter(x=>x.unMember||['PS','VA'].includes(x.cca2));
function cont(x){
  if(x.region==='Americas') return x.subregion==='South America'?'SA':'NA';
  return {Africa:'AF',Europe:'EU',Asia:'AS',Oceania:'OC'}[x.region];
}
// Picture hints (emoji) for many countries
const HINTS={DZ:'🐪🏜️🌴',FR:'🗼🥖🧀',JP:'🗻🍣🌸',BR:'⚽🦜🌴',US:'🗽🦅🍔',CA:'🍁🫎🏒',CN:'🐼🏯🥟',IN:'🐘🐅🍛',EG:'🐫🔺🏺',IT:'🍕🍝🛵',GB:'💂☕🎡',DE:'🥨🚗🏰',ES:'💃🥘☀️',MA:'🐪🫖🕌',TN:'🏛️🫒🏖️',SA:'🐪🕋🌴',TR:'🕌🧿☕',RU:'🐻❄️🪆',AU:'🦘🐨🏄',KR:'🍜🎤🏯',MX:'🌮🌵🪅',AR:'⚽🐄💃',CH:'🏔️🧀⌚',GR:'🏛️🫒⛵',NL:'🌷🚲🧀',BE:'🍫🧇🍟',SE:'🫎❄️🛶',NO:'🏔️🐟⛷️',KE:'🦒🦓🦁',ZA:'🦁🐧🏉',NG:'🦁🥁⚽',PT:'⛵🐟⚽',CU:'🎺🚗🏝️',PE:'🦙🏔️🌽',CL:'🌋🍇🏔️',CO:'☕🦜🌺',NZ:'🥝🐑🏉',TH:'🐘🛕🌶️',ID:'🌋🐒🏝️',VN:'🍜🛶🌾',PS:'🫒🍊🕌',SN:'🥁🌍🏖️',GH:'🍫🥁⚽',ET:'☕🦁🏃',MG:'🐒🌴🦎',QA:'⚽🏜️🏙️',AE:'🏙️🐪🏜️',IE:'☘️🐑🌈',MR:'🐪🏜️🐟',LY:'🏜️🐪🏛️',ML:'🏜️🥁🐫',NE:'🏜️🐪🦒',PK:'🏏🏔️🍛',PH:'🏝️🥭🐠',IR:'🧶🕌🌹',IQ:'🌴🏛️🫓',FI:'🦌❄️🧖',DK:'🧱🚲🧜',PL:'🥟🏰🌲',UA:'🌻🌾🥟',JM:'🏃🎵🏝️',SY:'🏛️🫒🕌',LB:'🌲🥙🏖️',JO:'🏜️🐪🏛️',CM:'⚽🦍🌴',CI:'🍫🐘⚽',TZ:'🦒🏔️🦓',VE:'🌊🦜⛰️',BO:'🦙⛰️🧂',UY:'⚽🐄🧉',PY:'🧉🌳⚽',KP:'🏯⛰️❄️',MN:'🐎⛺🦅',NP:'🏔️🙏🐐',AT:'🎻⛷️🏔️',HU:'🌶️🏰🛁',CZ:'🏰🍺🎻',HR:'🏖️⚽⛵',IS:'🌋❄️🐴',SO:'🐪🏖️🐟',SD:'🐪🏜️🌾',KW:'🏜️🛢️🏙️',OM:'🏜️🐪⛵',YE:'🏰☕🐪',BH:'🏝️🦪🏎️',MY:'🌴🐒🏙️',SG:'🦁🌆🍜',LK:'🐘🍵🏝️',BD:'🐅🌾🚣',AF:'⛰️🐎🍇',FJ:'🏝️🐠🥥',PG:'🦜🌴🥥',HT:'🌴🥁🏝️',DO:'⚾🏝️🌴',PA:'🚢🌴🦥',CR:'🦥🌋🌺'};
// first packs: very distinct + familiar
const ORDER=['DZ','JP','BR','CA','FR','US','EG','GB','CN','IN','SA','AU',
'IT','DE','ES','MA','TR','KR','MX','ZA','RU','AR','TN','GR',
'CH','SE','KE','PS','NG','PT','QA','AE','NZ','CU','PE','NL',
'BE','NO','TH','CO','IE','SN','MR','LY','PK','ID','UA','JM',
'GH','CL','PL','FI','DK','IR','IQ','SY','LB','JO','CM','CI'];
const rest=sel.map(x=>x.cca2).filter(c=>!ORDER.includes(c));
// rest: bigger countries first, tiny last
const byCode=Object.fromEntries(sel.map(x=>[x.cca2,x]));
rest.sort((a,b)=>byCode[b].area-byCode[a].area);
const order=[...ORDER,...rest];
const LOOK=[['ID','MC','PL','SG'],['IE','IT','CI','MX'],['RO','TD','AD','MD'],['NL','LU','PY','HR','FR'],['AU','NZ','FJ','TV'],['NO','IS','DK','SE','FI'],['SN','ML','GN','CM'],['VE','CO','EC'],['SI','SK','RU','RS'],['AT','LV','LB','PE'],['BE','DE'],['SY','EG','IQ','YE'],['JO','PS','SD','KW','AE'],['HN','NI','SV','AR','GT'],['TN','TR'],['BH','QA'],['GH','BO','LT','ET'],['US','LR','MY'],['JP','BD','PW'],['CU','UY','GR'],['KE','SS','MW']];
const countries=order.map((c,i)=>{const x=byCode[c];return{
 c, n:x.ccn3, k:cont(x), area:Math.round(x.area), ll:x.latlng,
 en:x.name.common, fr:x.translations.fra.common, ar:x.translations.ara.common,
 h:HINTS[c]||'', o:i }});
const OV={CD:{fr:'République démocratique du Congo',ar:'جمهورية الكونغو الديمقراطية',en:'Democratic Republic of the Congo'},CG:{fr:'République du Congo'},SZ:{fr:'Eswatini'}};
for(const c of countries)Object.assign(c,OV[c.c]||{});
fs.mkdirSync(OUT,{recursive:true});
fs.writeFileSync(path.join(OUT,'countries.json'),JSON.stringify({countries,look:LOOK}));
console.log(countries.length,'countries', Object.entries(countries.reduce((a,c)=>(a[c.k]=(a[c.k]||0)+1,a),{})));
