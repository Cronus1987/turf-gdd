// Turf Pilot send-reminders, PART 3 of 3. Paste parts 1, 2 and 3 one after another.
s=[],a=u=>!pt(e,u.zoneId??0),i=e.inputs.filter(a),c=e.primo.filter(a);for(let u of e.plan||[]){let l=an(t,u);if(!(l.date<
w(o,-r)||l.date>w(o,n))){if(u.kind==="PGR"){if(c.some(d=>vt(d.zoneId??0,u.zoneId??0)&&d.date>=u.date&&d.date<=tn(u)))continue}else if(sn(
u,i,l.date))continue;s.push({item:u,date:l.date,basis:l.basis})}}return s.sort((u,l)=>u.date.localeCompare(l.date))}function me(t,e){
let n=t.map(o=>({...o,plan:null})),r=[];for(let o of e){let s=et(o.item).categories,a=n.find(i=>!i.plan&&i.date&&s.includes(
j(i.entry.category).name)&&vt(i.entry.zoneId??0,o.item.zoneId??0)&&Math.abs(ft(i.date,o.date))<=14);a?a.plan=o:r.push(o)}
return{dues:n,planned:r}}function pe(t,e){let n=t.category||et(t).categories[0]||"OTHER",r=t.rate>0?t.rate:t.nKg>0&&rn(t.
nKg,t.npk)||0;return{id:Ce(),date:e,form:t.form||X.GRANULAR,category:n,product:t.product||"",rate:r,rateUnit:t.rate>0?t.
rateUnit:r>0?"g/m\xB2":t.rateUnit,npk:t.npk||"",notes:t.notes||"",reminderMode:it.NONE,intervalDays:0,reminderDone:!1,zoneId:t.
zoneId??v,photos:[],productId:t.productId||0}}var ge=[{id:"sandy",label:"Sandy",awc:.08,note:"Drains fast and holds little, so it needs smaller, more frequent waterin\
gs."},{id:"loam",label:"Loam",awc:.15,note:"Holds a medium amount of water. The usual garden soil."},{id:"clay",label:"C\
lay",awc:.18,note:"Holds the most water. Water slowly or in two goes so it soaks in rather than running off."}],ln=t=>ge.
find(e=>e.id===t)||ge[1];var cn=2,un=60;function dn(t,e){let n=H(t),r=ln(e&&e.soil),o=n?.8:.6,s=n?100:150,a=r.awc*s;return{cool:n,soil:r,kc:o,rootMm:s,
taw:a,raw:a*.5}}var Ot=t=>t.rain!=null&&t.rain>=cn&&(t.src!==T.FORECAST||t.rainProb==null||t.rainProb>=un);function ye(t,e,n,r=14){
if(!t.hasWeather)return null;let o=dn(e.settings,n),s=t.today,a=n&&n.waterDays||[],i=n&&n.sprinklerMmHr>0?n.sprinklerMmHr:
0,c=new Map;for(let p of e.water)c.set(p.date,(c.get(p.date)||0)+(p.mm||0));let u=n&&L(e,`water-z${n.id}`),l=u&&!e.water.
some(p=>p.date>=u.on&&p.mm>0)?u.date||w(u.on,1):null,d=p=>!l||p>=l,f=p=>Math.max(0,Math.min(o.taw,p)),h=o.raw*.5;for(let p=w(
s,-28);p<s;p=w(p,1)){let g=t.day(p);h=f(h-(c.get(p)||0)+(g.et0||0)*o.kc-(Ot(g)?g.rain:0))}let m=h,M=[],x=t.forecastEnd&&
t.forecastEnd<w(s,r-1)?t.forecastEnd:w(s,r-1);for(let p=s;p<=x;p=w(p,1)){let g=t.day(p);if(g.src===T.NORMAL)break;let D=c.
get(p)||0,k={date:p,mm:0,minutes:null,logged:D,held:null,rain:Ot(g)?g.rain:0,rainProb:g.rainProb??null,depletion:h};if(D>
0)h=f(h-D);else if(h>=o.raw&&d(p)&&(!a.length||a.includes(V(p))||u&&p===u.date)){let y=0,R=null;for(let S=0;S<=2;S++){let E=t.
day(w(p,S));E.src!==T.NORMAL&&Ot(E)&&(y+=E.rain,R=R||E.date)}y>0&&h-y<o.raw?k.held={rain:y,date:R}:(k.mm=Math.max(1,Math.
ceil(h-y)),k.minutes=i?Math.round(k.mm/i*60):null,h=0)}h=f(h+(g.et0||0)*o.kc-k.rain),M.push(k)}return{...o,depletion:m,fullPct:o.
taw>0?Math.round((1-m/o.taw)*100):100,days:M,rate:i,allowed:a}}var we=t=>t>=90?`${Math.floor(t/60)} h ${t%60?`${t%60} min`:""}`.trim():`${t} min`;var ke=7,Me={water:0,mow:1,pgr:2,input:3,plan:4,warn:5},hn={HEAT:"the heat",FROST:"frost",COLD:"slow growth"},yt=t=>`${U.
dowShort(t)} ${+t.slice(8)}`,fn=t=>t.length<=1?t.join(""):`${t.slice(0,-1).join(", ")} and ${t[t.length-1]}`,Gt=t=>{let e=t.
filter(Boolean);return e.length>1?`${e.join(". ")}.`:e[0]||""},mn=t=>t.charAt(0).toLowerCase()+t.slice(1);function pn(t,e,n){
let r=t.settings,o=n.slice(0,10),s=new ut(e,r,o),a=P(t),i=a.map(m=>m.id),c=new Map(a.map(m=>[m.id,r.stressAlerts?G.forecast(
s,K(t,m).settings):[]])),u=ne(e,r,14,n).filter(m=>m.light!==$.NONE),l=m=>m===v||!i.includes(m)?i:[m],d=(m,M,x)=>{for(let p of M){
let g=m&&G.clash(m,x,c.get(p));if(g)return g}return null},f=s.forecastEnd?w(s.forecastEnd,-G.AFTER_DAYS):null;return{all:t,
wx:e,s:r,today:o,e:s,zones:a,ids:i,windows:u,covered:l,clash:d,wait:(m,M,x)=>{let p=d(m,M,x);if(!p)return null;for(let g=x;f&&
g<=f;g=w(g,1))if(!d(m,M,g))return{day:p,date:g};return{day:p,date:null}},multi:tt(t)}}var Lt=t=>t.heat?`${Math.round(t.tMax)}\
\xB0C is forecast`:"frost is forecast",gn=t=>t.charAt(0).toUpperCase()+t.slice(1);function yn(t){let e=t.windows.filter(
a=>a.date===t.today);if(!e.length)return null;let n=e.filter(a=>!a.passed),r=n.find(a=>a.light===$.GREEN),o=n.find(a=>a.
light===$.AMBER);if(r)return`Good spray window ${r.label}`;if(o)return`Spray with care ${o.label}`;let s=oe(t.windows);return(n.
length?"Not spraying weather today":"Today's spray windows have passed")+(s?`, so try ${s.date===w(t.today,1)?"tomorrow":
`${yt(s.date)} in the`} ${s.morning?"morning":"evening"}`:"")}function xe(t){if(!t)return null;let e=t.product.packUnit||
"kg";return t.left<=1e-9?"None left in the shed":`Only ${gt(t.left,e)} left and this needs ${gt(t.need,e)}`}function wn(t,e){
let{today:n}=t,r=L(t.all,e.keys[0]),o=!!(r&&r.date)&&e.kind!=="water",s=o?r.date:e.due,a=s<n?n:s,i=e.hold&&o?t.clash(e.hold,
e.zones,a):null,c=e.hold&&!o?t.wait(e.hold,e.zones,a):null,u=c&&c.date?c.date:a,l=[];o&&l.push(`Moved from ${yt(r.on)}`),
i&&l.push(gn(Lt(i))),c?l.push(c.date?`Due ${s<=n?"now":yt(s)}, but ${Lt(c.day)}, so wait`:`Hold off: ${Lt(c.day)} and th\
ere's no clear day yet`):!o&&s<n&&e.showLate&&l.push(`Due since ${U.pretty(s)}`);let d=u===n;d&&!c&&e.spray&&l.push(yn(t)),
l.push(d?e.todayNote:e.nextNote,e.stock);let{stock:f,todayNote:h,nextNote:m,showLate:M,due:x,...p}=e;return{...p,date:u,
detail:Gt(l),moved:o,waitDue:c&&c.date?s:null,hold:e.hold||null,held:!!(c&&!c.date),late:!!(c&&c.date)&&s<=w(n,ke)}}function Mn(t){
let e=[],n=!1,r=Ct(t.all,[])[0];for(let o of t.zones){let s=K(t.all,o),a=t.e.cycle(s);if(!a.last)continue;let i=`pgr-${a.
last.id}-z${o.id}`,c=L(t.all,i);if(c&&!c.date&&(a=t.e.cycle({...s,primo:[{...a.last,date:c.on}]})),a.paused){n=!0;continue}
a.predicted&&e.push({kind:"pgr",keys:[i],due:a.predicted,zones:[o.id],hold:O.PGR,spray:!0,showLate:!0,stock:xe(r),name:"\
PGR"})}return{out:e,paused:n}}function kn(t,e){let{all:n,e:r,today:o}=t,s=[],a=l=>xe(Ct(n,[l]).find(d=>String(d.product.
id)===String(l.productId))),i=r.activeDues(Vt(n,v)).map(l=>{let d=L(n,`input-${l.entry.id}`);return d&&!d.date?{...l,date:r.
due({...l.entry,date:d.on}).date}:l}),c=fe(r,n,14,400).filter(l=>{let d=L(n,`plan-${l.item.id}`);return!(d&&!d.date)&&(l.
date>=w(o,-14)||d&&d.date>=w(o,-14))}),u=me(i,c);for(let l of u.dues){if(!l.date)continue;let d=l.entry.zoneId??0,f=l.entry.
form===X.LIQUID;s.push({kind:"input",keys:[`input-${l.entry.id}`,...l.plan?[`plan-${l.plan.item.id}`]:[]],due:l.date,zones:t.
covered(d),zoneId:d,hold:G.holdOf(l.entry.category,l.entry.form),spray:f,showLate:!0,stock:a(l.entry),name:l.entry.product,
log:{entry:l.entry,item:l.plan?l.plan.item:null}})}for(let l of u.planned){let d=l.item,f=d.zoneId??0,h=t.covered(f),m=d.
kind==="PGR";if(m&&e.some(p=>p.zones.some(g=>h.includes(g))))continue;let M=pe(d,o),x=L(n,`plan-${d.id}`);s.push({kind:"\
plan",keys:[`plan-${d.id}`],due:x&&x.date?x.date:l.date,zones:h,zoneId:f,hold:m?O.PGR:G.holdOf(M.category,M.form),spray:m||
M.form===X.LIQUID,showLate:!m,stock:m?null:a(M),name:m?"PGR window":d.product||et(d).label,window:m,log:{entry:null,item:d}})}
return s}function xn(t){let{all:e,e:n,s:r,today:o}=t,s=[];for(let a of t.zones){let i=ie(n,K(e,a),ae(e,a));if(!i.last)continue;
let c=`mow-${i.last.id}-z${a.id}`,u=L(e,c),l=!r.mowReminderSmart&&r.mowReminderDays>0,d=l?w(i.last.date,r.mowReminderDays):
i.next;if(u&&!u.date&&(d=w(u.on,l?r.mowReminderDays:Math.max(1,Math.round(i.intervalDays??7)))),!d)continue;let f=i.raiseToMm??
i.targetMm;s.push({kind:"mow",keys:[c],due:d,zones:[a.id],height:f,name:"Mow",todayNote:`Cut at ${C(f,0)} mm${i.raiseToMm!=
null?`, higher than usual for ${hn[i.stress]}`:""}`})}return s}function bn(t){let e=[];for(let n of t.zones){let r=K(t.all,
n),o=ye(t.e.forSettings(r.settings),r,n),s=o&&o.days.find(l=>l.mm>0);if(!s)continue;let a=`water-z${n.id}`,i=L(t.all,a),
c=i&&i.date===s.date&&i.on<s.date?`Moved from ${yt(i.on)}`:null,u=s.minutes?`About ${we(s.minutes)}`:null;e.push({kind:"\
water",keys:[a],due:s.date,zones:[n.id],mm:s.mm,name:"Water",todayNote:Gt([c,u&&`${u} at ${C(o.rate,1)} mm/h`]),nextNote:Gt(
[c,u])})}return e}function Dn(t,e){let n=new Map,r=[];for(let o of e){if(!["pgr","mow","water"].includes(o.kind)){r.push(
o);continue}let s=[o.kind,o.date,o.waitDue?"wait":o.detail,o.height??"",o.mm??""].join("|"),a=n.get(s);if(a){if(o.waitDue!==
a.waitDue){let i=o.waitDue<a.waitDue?o:a;a.waitDue=i.waitDue,a.detail=i.detail.replace(/^Due (?!now|from)/,"Due from ")}
a.keys.push(...o.keys),a.zones.push(...o.zones),a.late=a.late||o.late}else{let i={...o,keys:[...o.keys],zones:[...o.zones]};
n.set(s,i),r.push(i)}}return r.flatMap(o=>o.kind==="pgr"&&o.date===t.today&&o.zones.length>1&&o.zones.length<t.ids.length?
o.zones.map((s,a)=>({...o,zones:[s],keys:[o.keys[a]]})):[o])}function Sn(t,e){let n=e.date===t.today,r=e.zones.length===
t.ids.length,o=fn(e.zones.map(f=>qt(t.all,f))),s;if(e.kind==="water")s=`Water ${t.multi&&!r?`${o} `:""}${C(e.mm,0)} mm`;else if(e.
kind==="mow")s=`Mow ${t.multi?o:"the lawn"}${n?"":` at ${C(e.height,0)} mm`}`;else if(e.kind==="pgr")s=n?t.multi&&!r?`PG\
R on ${o}`:"PGR is due":`PGR${t.multi?` on ${o}`:""}`;else{let f=t.multi&&!r?` on ${o}`:"";s=n?`${e.name}${f} is ${e.window?
"open":"due"}`:`${e.name}${f}${e.window?" opens":t.multi&&r?", all zones":""}`}let a=t.multi&&!r?e.zones[0]:v,{name:i,zoneId:c,
window:u,waitDue:l,...d}=e;return{...d,title:s,log:{entry:null,item:null,...e.log||{},zoneId:c??a,zones:t.multi&&!r?e.zones:
[v]}}}function $n(t,e){let{s:n,e:r,today:o}=t,s=[];if(!r.hasWeather)return s;let a=(c,u,l,d,f="")=>s.push({kind:"warn",keys:[
c],date:o,title:u,detail:l,why:f,icon:d}),i=r.day(w(o,1));if(n.weatherAlerts&&i.src!==T.NORMAL&&(i.tMin!=null&&i.tMin<=(n.
stressAlerts?n.frostC??I.frostC:1)&&a(`frost-${i.date}`,"Frost likely tomorrow",`Low of ${Math.round(i.tMin)}\xB0C. Keep of\
f the lawn until it thaws.`,"frost"),i.tMax!=null&&i.tMax>=38&&a(`heat-${i.date}`,"Very hot tomorrow",`High of ${Math.round(
i.tMax)}\xB0C. Water early and don't spray in the heat.`,"heat"),i.rain!=null&&i.rain>=10&&e.some(c=>c.kind==="pgr"&&c.date<=
w(o,3))&&a(`rain-${i.date}`,"Heavy rain tomorrow",`${Math.round(i.rain)} mm is forecast. PGR is due, so time it around t\
he rain.`,"rain")),n.diseaseAlerts!==!1)for(let c of re(t.all,t.wx,o))L(t.all,c.key)||a(c.key,c.title,c.todo,"disease",c.
why);return s}function An(t){let e=Mn(t),n=[...bn(t),...xn(t),...e.out,...kn(t,e.out)].map(s=>wn(t,s)),r=Dn(t,n).map(s=>Sn(t,s)).sort(
(s,a)=>s.date<a.date?-1:s.date>a.date?1:Me[s.kind]-Me[a.kind]),o=r.filter(s=>s.date>t.today&&(s.date<=w(t.today,ke)||s.moved||
s.late));return{today:[...r.filter(s=>s.date===t.today),...$n(t,r)],next:o,paused:e.paused}}function En(t){let{all:e,s:n,e:r}=t,o=[];if(n.inputNotify)for(let[s,a]of ee(e)){let i=s.packUnit||"kg";a.status===Z.OUT?
o.push({key:Nt(s,a),title:`Out of ${s.name}`,detail:"Tap Bought more on the product once you have restocked"}):a.status===
Z.LOW&&o.push({key:Nt(s,a),title:`Running low: ${s.name}`,detail:`${gt(Math.max(0,a.left),i)} left in the shed`})}if(n.soilAlerts&&
r.hasWeather){let s=r.soilTiming(n.latitude);s&&s.active&&s.alertKey&&o.push({key:s.alertKey,title:s.title,detail:s.body})}
return o}function be(t,e,n,r){let o=pn(t,e,n),{s}=o,{today:a,next:i}=An(o),c=y=>y.kind==="pgr"?s.primoNotify:y.kind==="w\
ater"?s.waterNotify!==!1:y.kind==="mow"?s.mowReminderSmart||s.mowReminderDays>0:y.kind==="warn"?!0:s.inputNotify,u=a.filter(
c),l=u.filter(y=>y.kind!=="warn"&&!y.held),d=u.filter(y=>y.held),f=u.filter(y=>y.kind==="warn"),h=En(o).filter(y=>!r.has(
y.key)),m=[...f.filter(y=>!r.has(y.keys[0])),...h];if(!l.length&&!m.length)return null;let M=y=>y.title.replace(/ is due$|, all zones$/,
""),x=y=>y.detail?`${M(y)}: ${mn(y.detail)}`:y.title,p,g=[],D=null;l.length?(p=l.length>2?`${l.length} lawn jobs today`:
`Today: ${l.length===1?l[0].title:l.map(M).join(", ")}`,g=l.length===1?[l[0].detail]:l.map(x)):(D=m[0],p=D.title,g=[D.detail]),
g.push(...d.map(x),...[...f,...h].filter(y=>y!==D).map(y=>y.title));let k=i.filter(y=>y.date===w(o.today,1)&&c(y));return k.
length&&g.push(`Tomorrow: ${k.map(M).join(", ")}`),{title:p,body:g.filter(Boolean).map(y=>`${y.replace(/\.$/,"")}.`).join(
" "),keys:[`today-${o.today}`,...f.map(y=>y.keys[0]),...h.map(y=>y.key)]}}var De={zone:"zones",product:"products",primo:"primo",mow:"mows",input:"inputs",water:"water",plan:"plan",mark:"marks"};function Se(t){let e=Qt();for(let n of t)n.deleted||(n.kind==="settings"?e.settings={...I,...n.data}:De[n.kind]&&e[De[n.
kind]].push(n.data));return e}var B=new TextEncoder;function wt(t){let e=t instanceof Uint8Array?t:new Uint8Array(t),n="";for(let r of e)n+=String.fromCharCode(
r);return btoa(n).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")}function $e(t){for(t=t.replace(/-/g,"+").replace(
/_/g,"/");t.length%4;)t+="=";let e=atob(t),n=new Uint8Array(e.length);for(let r=0;r<e.length;r++)n[r]=e.charCodeAt(r);return n}
var nt=(...t)=>{let e=t.reduce((o,s)=>o+s.length,0),n=new Uint8Array(e),r=0;for(let o of t)n.set(o,r),r+=o.length;return n};
async function ot(t,e){let n=await crypto.subtle.importKey("raw",t,{name:"HMAC",hash:"SHA-256"},!1,["sign"]);return new Uint8Array(
await crypto.subtle.sign("HMAC",n,e))}async function Ae(){let t=await crypto.subtle.generateKey({name:"ECDSA",namedCurve:"\
P-256"},!0,["sign","verify"]),e=new Uint8Array(await crypto.subtle.exportKey("raw",t.publicKey)),n=await crypto.subtle.exportKey(
"jwk",t.privateKey);return{publicKey:wt(e),privateJwk:JSON.stringify({kty:n.kty,crv:n.crv,x:n.x,y:n.y,d:n.d})}}async function Rn(t,e,n){
let r=new URL(t).origin,o=wt(B.encode(JSON.stringify({typ:"JWT",alg:"ES256"}))),s=wt(B.encode(JSON.stringify({aud:r,exp:Math.
floor(Date.now()/1e3)+12*3600,sub:n}))),a=await crypto.subtle.importKey("jwk",{...JSON.parse(e.privateJwk),ext:!0},{name:"\
ECDSA",namedCurve:"P-256"},!1,["sign"]),i=new Uint8Array(await crypto.subtle.sign({name:"ECDSA",hash:"SHA-256"},a,B.encode(
`${o}.${s}`)));return`vapid t=${o}.${s}.${wt(i)}, k=${e.publicKey}`}async function _n(t,e){let n=$e(t.p256dh),r=$e(t.auth),
o=await crypto.subtle.generateKey({name:"ECDH",namedCurve:"P-256"},!0,["deriveBits"]),s=new Uint8Array(await crypto.subtle.
exportKey("raw",o.publicKey)),a=await crypto.subtle.importKey("raw",n,{name:"ECDH",namedCurve:"P-256"},!1,[]),i=new Uint8Array(
await crypto.subtle.deriveBits({name:"ECDH",public:a},o.privateKey,256)),c=await ot(r,i),u=(await ot(c,nt(B.encode("WebP\
ush: info\0"),n,s,new Uint8Array([1])))).slice(0,32),l=crypto.getRandomValues(new Uint8Array(16)),d=await ot(l,u),f=(await ot(
d,nt(B.encode("Content-Encoding: aes128gcm\0"),new Uint8Array([1])))).slice(0,16),h=(await ot(d,nt(B.encode("Content-Enc\
oding: nonce\0"),new Uint8Array([1])))).slice(0,12),m=await crypto.subtle.importKey("raw",f,"AES-GCM",!1,["encrypt"]),M=nt(
typeof e=="string"?B.encode(e):e,new Uint8Array([2])),x=new Uint8Array(await crypto.subtle.encrypt({name:"AES-GCM",iv:h},
m,M)),p=new Uint8Array(21+s.length);return p.set(l,0),new DataView(p.buffer).setUint32(16,4096),p[20]=s.length,p.set(s,21),
nt(p,x)}async function Ee(t,e,n,r,o=86400){let s=await _n({p256dh:t.p256dh,auth:t.auth},JSON.stringify(e)),a=await fetch(
t.endpoint,{method:"POST",headers:{Authorization:await Rn(t.endpoint,n,r),TTL:String(o),"Content-Encoding":"aes128gcm","\
Content-Type":"application/octet-stream",Urgency:"normal"},body:s});try{await a.text()}catch{}return a.status}function Q(t,e=200){return new Response(JSON.stringify(t),{status:e,headers:{"Content-Type":"application/json"}})}async function Tn(t){
let e=await de(t.latitude,t.longitude),n={latitude:t.latitude,longitude:t.longitude,recent:e.days,hourly:e.hours,archive:[],
timezone:e.timezone};try{n.archive=await he(t.latitude,t.longitude,w(e.today,-3*365),w(e.today,-6))}catch{}return n}var Nn=[
/^fcm\.googleapis\.com$/,/^(web\.push|[a-z0-9-]+\.push)\.apple\.com$/,/^updates\.push\.services\.mozilla\.com$/,/^[a-z0-9.-]+\.notify\.windows\.com$/,
/^android\.googleapis\.com$/];function Cn(t){try{let e=new URL(t);return e.protocol==="https:"&&Nn.some(n=>n.test(e.hostname))}catch{
return!1}}function vn(t){try{let e=JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS")||"{}");if(e.default)return e.default}catch{}
return Deno.env.get("SUPABASE_ANON_KEY")||t.headers.get("apikey")||""}async function On(t,e){let{key:n}=t||{},r=(Deno.env.
get("SUPABASE_URL")||"").replace(/\/$/,""),o=vn(e);if(typeof n!="string"||n.length<32)return Q({error:"forbidden"},403);
if(!r||!o)return Q({error:"function is missing SUPABASE_URL or its API key"},500);let s={apikey:o,"Content-Type":"applic\
ation/json"};o.startsWith("sb_")||(s.Authorization=`Bearer ${o}`);let a=async(l,d={})=>{let f=await fetch(`${r}/rest/v1/\
rpc/${l}`,{method:"POST",headers:s,body:JSON.stringify({k:n,...d})}),h=await f.text();if(!f.ok)throw new Error(`${l}: ${f.
status} ${h}`);return h?JSON.parse(h):null},i;try{i=await a("cron_vapid")}catch(l){if(/forbidden/.test(l.message))return Q(
{error:"forbidden"},403);throw l}if(!i||!i.publicKey||!i.privateJwk){let l=await Ae();i=await a("cron_vapid",{pub:l.publicKey,
priv:l.privateJwk})}let c=await a("cron_jobs")||[],u=[];for(let l of c){let d=l.subs||[];if(!d.length)continue;let f={...I,
...l.settings||{}},h=d.find(S=>S.tz)?.tz||"Australia/Sydney",m=mt(h),M=l.requests||[],x=M.filter(S=>S.kind==="test"),p=M.
filter(S=>S.kind==="check"),g=l.last_daily!==m.slice(0,10)&&+m.slice(11,13)>=f.notifyHour,D=[],k=null,y=null,R=async S=>{
let E=0;for(let N of d){if(!Cn(N.endpoint)){await a("cron_drop_sub",{ep:N.endpoint}),u.push("dropped non-push endpoint");
continue}try{let b=await Ee(N,S,i,N.origin||"mailto:turf-pilot@example.invalid");b===404||b===410?await a("cron_drop_sub",
{ep:N.endpoint}):b>=200&&b<300?E++:u.push(`push ${b}`)}catch(b){u.push(`push error ${b.message}`)}}return E};if(x.length&&
await R({title:"Turf Pilot",body:"Notifications are working.",tag:`test-${Date.now()}`}),g||p.length)try{let S=await a("\
cron_user_data",{uid:l.user_id}),E=new Set(S.notified||[]),N=Se(S.records||[]);N.settings={...f,...N.settings};let b=await Tn(
N.settings),_=be(N,b,mt(b.timezone||h),E),W=_&&(p.length||!E.has(_.keys[0]));W&&await R({title:_.title,body:_.body,tag:_.
keys[0]})>0&&D.push(..._.keys.filter(F=>!E.has(F))),u.push(`${l.user_id}: ${W?"summary":"nothing to send"}`),g&&(y=m.slice(
0,10))}catch(S){k=String(S.message||S),u.push(k)}(x.length||p.length||y||k||D.length)&&await a("cron_done",{uid:l.user_id,
keys:D,daily:y,req_ids:M.map(S=>S.id),err:k})}return Q({ok:!0,users:c.length,log:u})}Deno.serve(async t=>{if(t.method!==
"POST")return Q({error:"POST only"},405);let e={};try{e=await t.json()}catch{}try{return await On(e,t)}catch(n){return Q(
{error:String(n.message||n)},500)}});
