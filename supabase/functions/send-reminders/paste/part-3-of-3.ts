// Turf Pilot send-reminders, PART 3 of 3. Paste parts 1, 2 and 3 one after another.
s=[],a=u=>!yt(e,u.zoneId??0),i=e.inputs.filter(a),c=e.primo.filter(a);for(let u of e.plan||[]){let l=cn(t,u);if(!(l.date<
w(o,-r)||l.date>w(o,n))){if(u.kind==="PGR"){if(c.some(d=>Lt(d.zoneId??0,u.zoneId??0)&&d.date>=u.date&&d.date<=nn(u)))continue}else if(ln(
u,i,l.date))continue;s.push({item:u,date:l.date,basis:l.basis})}}return s.sort((u,l)=>u.date.localeCompare(l.date))}function ge(t,e){
let n=t.map(o=>({...o,plan:null})),r=[];for(let o of e){let s=nt(o.item).categories,a=n.find(i=>!i.plan&&i.date&&s.includes(
tt(i.entry.category).name)&&Lt(i.entry.zoneId??0,o.item.zoneId??0)&&Math.abs(mt(i.date,o.date))<=14);a?a.plan=o:r.push(o)}
return{dues:n,planned:r}}function ye(t,e){let n=t.category||nt(t).categories[0]||"OTHER",r=t.rate>0?t.rate:t.nKg>0&&an(t.
nKg,t.npk)||0;return{id:Oe(),date:e,form:t.form||j.GRANULAR,category:n,product:t.product||"",rate:r,rateUnit:t.rate>0?t.
rateUnit:r>0?"g/m\xB2":t.rateUnit,npk:t.npk||"",notes:t.notes||"",reminderMode:ct.NONE,intervalDays:0,reminderDone:!1,zoneId:t.
zoneId??C,photos:[],productId:t.productId||0}}var we=[{id:"sandy",label:"Sandy",awc:.08,note:"Drains fast and holds little, so it needs smaller, more frequent waterin\
gs."},{id:"loam",label:"Loam",awc:.15,note:"Holds a medium amount of water. The usual garden soil."},{id:"clay",label:"C\
lay",awc:.18,note:"Holds the most water. Water slowly or in two goes so it soaks in rather than running off."}],un=t=>we.
find(e=>e.id===t)||we[1];var dn=2,hn=60;function fn(t,e){let n=K(t),r=un(e&&e.soil),o=n?.8:.6,s=n?100:150,a=r.awc*s;return{cool:n,soil:r,kc:o,rootMm:s,
taw:a,raw:a*.5}}var Gt=t=>t.rain!=null&&t.rain>=dn&&(t.src!==T.FORECAST||t.rainProb==null||t.rainProb>=hn);function Me(t,e,n,r=14){
if(!t.hasWeather)return null;let o=fn(e.settings,n),s=t.today,a=n&&n.waterDays||[],i=n&&n.sprinklerMmHr>0?n.sprinklerMmHr:
0,c=new Map;for(let g of e.water)c.set(g.date,(c.get(g.date)||0)+(g.mm||0));let u=n&&O(e,`water-z${n.id}`),l=u&&!e.water.
some(g=>g.date>=u.on&&g.mm>0)?u.date||w(u.on,1):null,d=g=>!l||g>=l,f=g=>Math.max(0,Math.min(o.taw,g)),h=o.raw*.5;for(let g=w(
s,-28);g<s;g=w(g,1)){let m=t.day(g);h=f(h-(c.get(g)||0)+(m.et0||0)*o.kc-(Gt(m)?m.rain:0))}let p=h,k=[],M=t.forecastEnd&&
t.forecastEnd<w(s,r-1)?t.forecastEnd:w(s,r-1);for(let g=s;g<=M;g=w(g,1)){let m=t.day(g);if(m.src===T.NORMAL)break;let b=c.
get(g)||0,x={date:g,mm:0,minutes:null,logged:b,held:null,rain:Gt(m)?m.rain:0,rainProb:m.rainProb??null,depletion:h};if(b>
0)h=f(h-b);else if(h>=o.raw&&d(g)&&(!a.length||a.includes(V(g))||u&&g===u.date)){let y=0,E=null;for(let $=0;$<=2;$++){let S=t.
day(w(g,$));S.src!==T.NORMAL&&Gt(S)&&(y+=S.rain,E=E||S.date)}y>0&&h-y<o.raw?x.held={rain:y,date:E}:(x.mm=Math.max(1,Math.
ceil(h-y)),x.minutes=i?Math.round(x.mm/i*60):null,h=0)}h=f(h+(m.et0||0)*o.kc-x.rain),k.push(x)}return{...o,depletion:p,fullPct:o.
taw>0?Math.round((1-p/o.taw)*100):100,days:k,rate:i,allowed:a}}var ke=t=>t>=90?`${Math.floor(t/60)} h ${t%60?`${t%60} min`:""}`.trim():`${t} min`;var be=7,xe={water:0,mow:1,pgr:2,input:3,plan:4,warn:5},pn={HEAT:"the heat",FROST:"frost",COLD:"slow growth"},Mt=t=>`${z.
dowShort(t)} ${+t.slice(8)}`,mn=t=>t.length<=1?t.join(""):`${t.slice(0,-1).join(", ")} and ${t[t.length-1]}`,It=t=>{let e=t.
filter(Boolean);return e.length>1?`${e.join(". ")}.`:e[0]||""},gn=t=>t.charAt(0).toLowerCase()+t.slice(1);function yn(t,e,n,r=[]){
let o=t.settings,s=n.slice(0,10),a=new ht(e,o,s),i=F(t),c=i.map(M=>M.id),u=new Map(i.map(M=>[M.id,o.stressAlerts?I.forecast(
a,B(t,M).settings):[]])),l=oe(e,o,14,n).filter(M=>M.light!==A.NONE),d=M=>M===C||!c.includes(M)?c:[M],f=(M,g,m)=>{for(let b of g){
let x=M&&I.clash(M,m,u.get(b));if(x)return x}return null},h=a.forecastEnd?w(a.forecastEnd,-I.AFTER_DAYS):null,p=M=>{let g=l.
filter(m=>m.date===M);return g.length>0&&!g.some(m=>!m.passed&&m.light!==A.RED)};return{all:t,wx:e,s:o,today:s,e:a,zones:i,
ids:c,windows:l,covered:d,clash:f,wait:(M,g,m,b)=>{let x=f(M,m,b),y=g&&p(b);if(!x&&!y)return null;let E=x?De(x):l.some($=>$.
date===b&&!$.passed)?"it's not spraying weather":"today's spray windows have passed";for(let $=b;h&&$<=h;$=w($,1))if(!f(
M,m,$)&&!(g&&p($)))return{why:E,date:$};return{why:E,date:null}},notified:r,multi:et(t)}}var De=t=>t.heat?`${Math.round(
t.tMax)}\xB0C is forecast`:"frost is forecast",wn=t=>t.charAt(0).toUpperCase()+t.slice(1);function Mn(t){let e=t.windows.
filter(a=>a.date===t.today);if(!e.length)return null;let n=e.filter(a=>!a.passed),r=n.find(a=>a.light===A.GREEN),o=n.find(
a=>a.light===A.AMBER);if(r)return`Good spray window ${r.label}`;if(o)return`Spray with care ${o.label}`;let s=re(t.windows);
return(n.length?"Not spraying weather today":"Today's spray windows have passed")+(s?`, so try ${s.date===w(t.today,1)?"\
tomorrow":`${Mt(s.date)} in the`} ${s.morning?"morning":"evening"}`:"")}function Se(t){if(!t)return null;let e=t.product.
packUnit||"kg";return t.left<=1e-9?"None left in the shed":`Only ${wt(t.left,e)} left and this needs ${wt(t.need,e)}`}function kn(t,e){
let{today:n}=t,r=O(t.all,e.keys[0]),o=!!(r&&r.date)&&e.kind!=="water",s=o?r.date:e.due,a=s<n?n:s,i=e.hold&&o?t.clash(e.hold,
e.zones,a):null,c=(e.hold||e.spray)&&!o?t.wait(e.hold,e.spray,e.zones,a):null,u=c&&c.date?c.date:a,l=[];o&&l.push(`Moved\
 from ${Mt(r.on)}`),i&&l.push(wn(De(i))),c?l.push(c.date?`Due ${s<=n?"now":Mt(s)}, but ${c.why}, so wait`:`Hold off: ${c.
why} and there's no clear day yet`):!o&&s<n&&e.showLate&&l.push(`Due since ${z.pretty(s)}`);let d=u===n;d&&!c&&e.spray&&
l.push(Mn(t)),l.push(d?e.todayNote:e.nextNote,e.stock);let{stock:f,todayNote:h,nextNote:p,showLate:k,reminder:M,due:g,...m}=e;
return{...m,date:u,detail:It(l),moved:o,waitDue:c&&c.date?s:null,hold:e.hold||null,held:!!(c&&!c.date),late:!!(c&&c.date)&&
s<=w(n,be)}}function xn(t){let e=[],n=!1,r=Ot(t.all,[])[0];for(let o of t.zones){let s=B(t.all,o),a=t.e.cycle(s);if(!a.last)
continue;let i=`pgr-${a.last.id}-z${o.id}`,c=O(t.all,i);if(c&&!c.date&&(a=t.e.cycle({...s,primo:[{...a.last,date:c.on}]})),
a.paused){n=!0;continue}a.predicted&&e.push({kind:"pgr",keys:[i],due:a.predicted,zones:[o.id],hold:v.PGR,spray:!0,showLate:!0,
stock:Se(r),name:"PGR"})}return{out:e,paused:n}}function bn(t,e){let{all:n,e:r,today:o}=t,s=[],a=l=>Se(Ot(n,[l]).find(d=>String(
d.product.id)===String(l.productId))),i=r.activeDues(Vt(n,C)).map(l=>{let d=O(n,`input-${l.entry.id}`);return d&&!d.date?
r.due({...l.entry,date:d.on},l.entry):l}),c=me(r,n,14,400).filter(l=>{let d=O(n,`plan-${l.item.id}`);return!(d&&!d.date)&&
(l.date>=w(o,-14)||d&&d.date>=w(o,-14))}),u=ge(i,c);for(let l of u.dues){if(!l.date)continue;let d=l.entry.zoneId??0,f=l.
entry.form===j.LIQUID;s.push({kind:"input",keys:[`input-${l.entry.id}`,...l.plan?[`plan-${l.plan.item.id}`]:[]],due:l.date,
zones:t.covered(d),zoneId:d,hold:I.holdOf(l.entry.category,l.entry.form),spray:f,showLate:!0,reminder:l,stock:a(l.entry),
name:l.entry.product,log:{entry:l.entry,item:l.plan?l.plan.item:null}})}for(let l of u.planned){let d=l.item,f=d.zoneId??
0,h=t.covered(f),p=d.kind==="PGR";if(p&&e.some(g=>g.zones.some(m=>h.includes(m))))continue;let k=ye(d,o),M=O(n,`plan-${d.
id}`);s.push({kind:"plan",keys:[`plan-${d.id}`],due:M&&M.date?M.date:l.date,zones:h,zoneId:f,hold:p?v.PGR:I.holdOf(k.category,
k.form),spray:p||k.form===j.LIQUID,showLate:!p,stock:p?null:a(k),name:p?"PGR window":d.product||nt(d).label,window:p,log:{
entry:null,item:d}})}return s}function Dn(t){let{all:e,e:n,s:r,today:o}=t,s=[];for(let a of t.zones){let i=ce(n,B(e,a),le(
e,a));if(!i.last)continue;let c=`mow-${i.last.id}-z${a.id}`,u=O(e,c),l=!r.mowReminderSmart&&r.mowReminderDays>0,d=l?w(i.
last.date,r.mowReminderDays):i.next;if(u&&!u.date&&(d=w(u.on,l?r.mowReminderDays:Math.max(1,Math.round(i.intervalDays??7)))),
!d)continue;let f=i.raiseToMm??i.targetMm;s.push({kind:"mow",keys:[c],due:d,zones:[a.id],height:f,name:"Mow",todayNote:`\
Cut at ${N(f,0)} mm${i.raiseToMm!=null?`, higher than usual for ${pn[i.stress]}`:""}`})}return s}function Sn(t){let e=[];
for(let n of t.zones){let r=B(t.all,n),o=Me(t.e.forSettings(r.settings),r,n),s=o&&o.days.find(l=>l.mm>0);if(!s)continue;
let a=`water-z${n.id}`,i=O(t.all,a),c=i&&i.date===s.date&&i.on<s.date?`Moved from ${Mt(i.on)}`:null,u=s.minutes?`About ${ke(
s.minutes)}`:null;e.push({kind:"water",keys:[a],due:s.date,zones:[n.id],mm:s.mm,name:"Water",todayNote:It([c,u&&`${u} at\
 ${N(o.rate,1)} mm/h`]),nextNote:It([c,u])})}return e}function $n(t,e){let n=new Map,r=[];for(let o of e){if(!["pgr","mo\
w","water"].includes(o.kind)){r.push(o);continue}let s=[o.kind,o.date,o.waitDue?"wait":o.detail,o.height??"",o.mm??""].join(
"|"),a=n.get(s);if(a){if(o.waitDue!==a.waitDue){let i=o.waitDue<a.waitDue?o:a;a.waitDue=i.waitDue,a.detail=i.detail.replace(
/^Due (?!now|from)/,"Due from ")}a.keys.push(...o.keys),a.zones.push(...o.zones),a.late=a.late||o.late}else{let i={...o,
keys:[...o.keys],zones:[...o.zones]};n.set(s,i),r.push(i)}}return r.flatMap(o=>o.kind==="pgr"&&o.date===t.today&&o.zones.
length>1&&o.zones.length<t.ids.length?o.zones.map((s,a)=>({...o,zones:[s],keys:[o.keys[a]]})):[o])}function An(t,e){let n=e.
date===t.today,r=e.zones.length===t.ids.length,o=mn(e.zones.map(f=>Yt(t.all,f))),s;if(e.kind==="water")s=`Water ${t.multi&&
!r?`${o} `:""}${N(e.mm,0)} mm`;else if(e.kind==="mow")s=`Mow ${t.multi?o:"the lawn"}${n?"":` at ${N(e.height,0)} mm`}`;else if(e.
kind==="pgr")s=n?t.multi&&!r?`PGR on ${o}`:"PGR is due":`PGR${t.multi?` on ${o}`:""}`;else{let f=t.multi&&!r?` on ${o}`:
"";s=n?`${e.name}${f} is ${e.window?"open":"due"}`:`${e.name}${f}${e.window?" opens":t.multi&&r?", all zones":""}`}let a=t.
multi&&!r?e.zones[0]:C,{name:i,zoneId:c,window:u,waitDue:l,...d}=e;return{...d,title:s,log:{entry:null,item:null,...e.log||
{},zoneId:c??a,zones:t.multi&&!r?e.zones:[C]}}}function En(t,e){let{s:n,e:r,today:o}=t,s=[];if(!r.hasWeather)return s;let a=(c,u,l,d,f="")=>s.
push({kind:"warn",keys:[c],date:o,title:u,detail:l,why:f,icon:d}),i=r.day(w(o,1));if(n.weatherAlerts&&i.src!==T.NORMAL&&
(i.tMin!=null&&i.tMin<=(n.stressAlerts?n.frostC??U.frostC:1)&&a(`frost-${i.date}`,"Frost likely tomorrow",`Low of ${Math.
round(i.tMin)}\xB0C. Keep off the lawn until it thaws.`,"frost"),i.tMax!=null&&i.tMax>=38&&a(`heat-${i.date}`,"Very hot \
tomorrow",`High of ${Math.round(i.tMax)}\xB0C. Water early and don't spray in the heat.`,"heat"),i.rain!=null&&i.rain>=10&&
e.some(c=>c.kind==="pgr"&&c.date<=w(o,3))&&a(`rain-${i.date}`,"Heavy rain tomorrow",`${Math.round(i.rain)} mm is forecas\
t. PGR is due, so time it around the rain.`,"rain")),n.diseaseAlerts!==!1)for(let c of ae(t.all,t.wx,o,t.notified))O(t.all,
c.key)||a(c.key,c.title,c.todo,"disease",c.why);return s}function Rn(t){let e=xn(t),n=[...Sn(t),...Dn(t),...e.out,...bn(t,e.out)].map(s=>kn(t,s)),r=$n(t,n).map(s=>An(t,s)).sort(
(s,a)=>s.date<a.date?-1:s.date>a.date?1:xe[s.kind]-xe[a.kind]),o=r.filter(s=>s.date>t.today&&(s.date<=w(t.today,be)||s.moved||
s.late));return{today:[...r.filter(s=>s.date===t.today),...En(t,r)],next:o,paused:e.paused}}function _n(t){let{all:e,s:n,e:r}=t,o=[];if(n.inputNotify)for(let[s,a]of ne(e)){let i=s.packUnit||"kg";a.status===Z.OUT?
o.push({key:vt(s,a),title:`Out of ${s.name}`,detail:"Tap Bought more on the product once you have restocked"}):a.status===
Z.LOW&&o.push({key:vt(s,a),title:`Running low: ${s.name}`,detail:`${wt(Math.max(0,a.left),i)} left in the shed`})}if(n.soilAlerts&&
r.hasWeather){let s=r.soilTiming(n.latitude);s&&s.active&&s.alertKey&&o.push({key:s.alertKey,title:s.title,detail:s.body})}
return o}function $e(t,e,n,r){let o=yn(t,e,n,[...r]),{s}=o,{today:a,next:i}=Rn(o),c=y=>y.kind==="pgr"?s.primoNotify:y.kind===
"water"?s.waterNotify!==!1:y.kind==="mow"?s.mowReminderSmart||s.mowReminderDays>0:y.kind==="warn"?!0:s.inputNotify,u=a.filter(
c),l=u.filter(y=>y.kind!=="warn"&&!y.held),d=u.filter(y=>y.held),f=u.filter(y=>y.kind==="warn"),h=_n(o).filter(y=>!r.has(
y.key)),p=[...f.filter(y=>!r.has(y.keys[0])),...h];if(!l.length&&!p.length)return null;let k=y=>y.title.replace(/ is due$|, all zones$/,
""),M=y=>y.detail?`${k(y)}: ${gn(y.detail)}`:y.title,g,m=[],b=null;l.length?(g=l.length>2?`${l.length} lawn jobs today`:
`Today: ${l.length===1?l[0].title:l.map(k).join(", ")}`,m=l.length===1?[l[0].detail]:l.map(M)):(b=p[0],g=b.title,m=[b.detail]),
m.push(...d.map(M),...[...f,...h].filter(y=>y!==b).map(y=>y.title));let x=i.filter(y=>y.date===w(o.today,1)&&c(y));return x.
length&&m.push(`Tomorrow: ${x.map(k).join(", ")}`),{title:g,body:m.filter(Boolean).map(y=>`${y.replace(/\.$/,"")}.`).join(
" "),keys:[`today-${o.today}`,...f.map(y=>y.keys[0]),...h.map(y=>y.key)]}}var Ae={zone:"zones",product:"products",primo:"primo",mow:"mows",input:"inputs",water:"water",plan:"plan",mark:"marks"};function Ee(t){let e=qt();for(let n of t)n.deleted||(n.kind==="settings"?e.settings={...U,...n.data}:Ae[n.kind]&&e[Ae[n.
kind]].push(n.data));return e}var W=new TextEncoder;function kt(t){let e=t instanceof Uint8Array?t:new Uint8Array(t),n="";for(let r of e)n+=String.fromCharCode(
r);return btoa(n).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")}function Re(t){for(t=t.replace(/-/g,"+").replace(
/_/g,"/");t.length%4;)t+="=";let e=atob(t),n=new Uint8Array(e.length);for(let r=0;r<e.length;r++)n[r]=e.charCodeAt(r);return n}
var ot=(...t)=>{let e=t.reduce((o,s)=>o+s.length,0),n=new Uint8Array(e),r=0;for(let o of t)n.set(o,r),r+=o.length;return n};
async function rt(t,e){let n=await crypto.subtle.importKey("raw",t,{name:"HMAC",hash:"SHA-256"},!1,["sign"]);return new Uint8Array(
await crypto.subtle.sign("HMAC",n,e))}async function _e(){let t=await crypto.subtle.generateKey({name:"ECDSA",namedCurve:"\
P-256"},!0,["sign","verify"]),e=new Uint8Array(await crypto.subtle.exportKey("raw",t.publicKey)),n=await crypto.subtle.exportKey(
"jwk",t.privateKey);return{publicKey:kt(e),privateJwk:JSON.stringify({kty:n.kty,crv:n.crv,x:n.x,y:n.y,d:n.d})}}async function Tn(t,e,n){
let r=new URL(t).origin,o=kt(W.encode(JSON.stringify({typ:"JWT",alg:"ES256"}))),s=kt(W.encode(JSON.stringify({aud:r,exp:Math.
floor(Date.now()/1e3)+12*3600,sub:n}))),a=await crypto.subtle.importKey("jwk",{...JSON.parse(e.privateJwk),ext:!0},{name:"\
ECDSA",namedCurve:"P-256"},!1,["sign"]),i=new Uint8Array(await crypto.subtle.sign({name:"ECDSA",hash:"SHA-256"},a,W.encode(
`${o}.${s}`)));return`vapid t=${o}.${s}.${kt(i)}, k=${e.publicKey}`}async function Nn(t,e){let n=Re(t.p256dh),r=Re(t.auth),
o=await crypto.subtle.generateKey({name:"ECDH",namedCurve:"P-256"},!0,["deriveBits"]),s=new Uint8Array(await crypto.subtle.
exportKey("raw",o.publicKey)),a=await crypto.subtle.importKey("raw",n,{name:"ECDH",namedCurve:"P-256"},!1,[]),i=new Uint8Array(
await crypto.subtle.deriveBits({name:"ECDH",public:a},o.privateKey,256)),c=await rt(r,i),u=(await rt(c,ot(W.encode("WebP\
ush: info\0"),n,s,new Uint8Array([1])))).slice(0,32),l=crypto.getRandomValues(new Uint8Array(16)),d=await rt(l,u),f=(await rt(
d,ot(W.encode("Content-Encoding: aes128gcm\0"),new Uint8Array([1])))).slice(0,16),h=(await rt(d,ot(W.encode("Content-Enc\
oding: nonce\0"),new Uint8Array([1])))).slice(0,12),p=await crypto.subtle.importKey("raw",f,"AES-GCM",!1,["encrypt"]),k=ot(
typeof e=="string"?W.encode(e):e,new Uint8Array([2])),M=new Uint8Array(await crypto.subtle.encrypt({name:"AES-GCM",iv:h},
p,k)),g=new Uint8Array(21+s.length);return g.set(l,0),new DataView(g.buffer).setUint32(16,4096),g[20]=s.length,g.set(s,21),
ot(g,M)}async function Te(t,e,n,r,o=86400){let s=await Nn({p256dh:t.p256dh,auth:t.auth},JSON.stringify(e)),a=await fetch(
t.endpoint,{method:"POST",headers:{Authorization:await Tn(t.endpoint,n,r),TTL:String(o),"Content-Encoding":"aes128gcm","\
Content-Type":"application/octet-stream",Urgency:"normal"},body:s});try{await a.text()}catch{}return a.status}function Q(t,e=200){return new Response(JSON.stringify(t),{status:e,headers:{"Content-Type":"application/json"}})}async function Cn(t){
let e=await fe(t.latitude,t.longitude),n={latitude:t.latitude,longitude:t.longitude,recent:e.days,hourly:e.hours,archive:[],
timezone:e.timezone};try{n.archive=await pe(t.latitude,t.longitude,w(e.today,-3*365),w(e.today,-6))}catch{}return n}var vn=3,
On=[/^fcm\.googleapis\.com$/,/^(web\.push|[a-z0-9-]+\.push)\.apple\.com$/,/^updates\.push\.services\.mozilla\.com$/,/^[a-z0-9.-]+\.notify\.windows\.com$/,
/^android\.googleapis\.com$/];function Ln(t){try{let e=new URL(t);return e.protocol==="https:"&&On.some(n=>n.test(e.hostname))}catch{
return!1}}function Gn(t){try{let e=JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS")||"{}");if(e.default)return e.default}catch{}
return Deno.env.get("SUPABASE_ANON_KEY")||t.headers.get("apikey")||""}async function In(t,e){let{key:n}=t||{},r=(Deno.env.
get("SUPABASE_URL")||"").replace(/\/$/,""),o=Gn(e);if(typeof n!="string"||n.length<32)return Q({error:"forbidden"},403);
if(!r||!o)return Q({error:"function is missing SUPABASE_URL or its API key"},500);let s={apikey:o,"Content-Type":"applic\
ation/json"};o.startsWith("sb_")||(s.Authorization=`Bearer ${o}`);let a=async(l,d={})=>{let f=await fetch(`${r}/rest/v1/\
rpc/${l}`,{method:"POST",headers:s,body:JSON.stringify({k:n,...d})}),h=await f.text();if(!f.ok)throw new Error(`${l}: ${f.
status} ${h}`);return h?JSON.parse(h):null},i;try{i=await a("cron_vapid")}catch(l){if(/forbidden/.test(l.message))return Q(
{error:"forbidden"},403);throw l}if(!i||!i.publicKey||!i.privateJwk){let l=await _e();i=await a("cron_vapid",{pub:l.publicKey,
priv:l.privateJwk})}let c=await a("cron_jobs")||[],u=[];for(let l of c){let d=l.subs||[];if(!d.length)continue;let f={...U,
...l.settings||{}},h=d.find(S=>S.tz)?.tz||"Australia/Sydney",p=gt(h),k=l.requests||[],M=k.filter(S=>S.kind==="test"),g=k.
filter(S=>S.kind==="check"),m=+p.slice(11,13),b=l.last_daily!==p.slice(0,10)&&m>=f.notifyHour&&+p.slice(14,16)%10<2,x=[],
y=null,E=null,$=async S=>{let P=0;for(let D of d)try{if(!Ln(D.endpoint)){await a("cron_drop_sub",{ep:D.endpoint}),u.push(
"dropped non-push endpoint");continue}let R=await Te(D,S,i,D.origin||"mailto:turf-pilot@example.invalid");R===404||R===410?
await a("cron_drop_sub",{ep:D.endpoint}):R>=200&&R<300?P++:u.push(`push ${R}`)}catch(R){u.push(`push error ${R.message}`)}
return P};if(M.length&&await $({title:"Turf Pilot",body:"Notifications are working.",tag:`test-${Date.now()}`}),b||g.length)
try{let S=await a("cron_user_data",{uid:l.user_id}),P=new Set(S.notified||[]),D=Ee(S.records||[]);D.settings={...f,...D.
settings};let R=await Cn(D.settings),L=$e(D,R,gt(R.timezone||h),P),G=L&&(g.length||!P.has(L.keys[0])),q=!!G&&await $({title:L.
title,body:L.body,tag:L.keys[0]})>0;q&&x.push(...L.keys.filter(st=>!P.has(st))),G&&!q&&(y="The notification couldn't be \
delivered"),u.push(`${l.user_id}: ${G?"summary":"nothing to send"}`),b&&(!G||q||m>=f.notifyHour+vn)&&(E=p.slice(0,10))}catch(S){
y=String(S.message||S),u.push(y)}(M.length||g.length||E||y||x.length)&&await a("cron_done",{uid:l.user_id,keys:x,daily:E,
req_ids:k.map(S=>S.id),err:y})}return Q({ok:!0,users:c.length,log:u})}Deno.serve(async t=>{if(t.method!=="POST")return Q(
{error:"POST only"},405);let e={};try{e=await t.json()}catch{}try{return await In(e,t)}catch(n){return Q({error:String(n.
message||n)},500)}});
