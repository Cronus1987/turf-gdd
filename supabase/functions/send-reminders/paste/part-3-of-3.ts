// Turf Pilot send-reminders, PART 3 of 3. Paste parts 1, 2 and 3 one after another.
category||nt(t).categories[0]||"OTHER",r=t.rate>0?t.rate:t.nKg>0&&hn(t.nKg,t.npk)||0;return{id:Pe(),date:e,form:t.form||
q.GRANULAR,category:n,product:t.product||"",rate:r,rateUnit:t.rate>0?t.rateUnit:r>0?"g/m\xB2":t.rateUnit,npk:t.npk||"",notes:t.
notes||"",reminderMode:ct.NONE,intervalDays:0,reminderDone:!1,zoneId:t.zoneId??T,photos:[],productId:t.productId||0}}var xe=[{id:"sandy",label:"Sandy",awc:.08,note:"Drains fast and holds little, so it needs smaller, more frequent waterin\
gs."},{id:"loam",label:"Loam",awc:.15,note:"Holds a medium amount of water. The usual garden soil."},{id:"clay",label:"C\
lay",awc:.18,note:"Holds the most water. Water slowly or in two goes so it soaks in rather than running off."}],yn=t=>xe.
find(e=>e.id===t)||xe[1];var wn=2,Mn=60,kn=.2;function xn(t,e){let n=B(t),r=yn(e&&e.soil),o=n?.8:.6,s=n?100:150,i=r.awc*s;return{cool:n,soil:r,kc:o,
rootMm:s,taw:i,raw:i*.5}}var Pt=t=>t.rain!=null&&t.rain>=wn&&(t.src!==v.FORECAST||t.rainProb==null||t.rainProb>=Mn);function be(t,e,n,r=14){
if(!t.hasWeather)return null;let o=xn(e.settings,n),s=t.today,i=n&&n.waterDays||[],l=n&&n.sprinklerMmHr>0?n.sprinklerMmHr:
0,c=new Map;for(let p of e.water)c.set(p.date,(c.get(p.date)||0)+(p.mm||0));let u=n&&I(e,`water-z${n.id}`),a=u&&!e.water.
some(p=>p.date>=u.on&&p.mm>0)?u.date||y(u.on,1):null,d=p=>!a||p>=a,f=p=>t.dormant(p)?kn:o.kc,h=p=>Math.max(0,Math.min(o.
taw,p)),m=o.raw*.5;for(let p=y(s,-28);p<s;p=y(p,1)){let M=t.day(p);m=h(m-(c.get(p)||0)+(M.et0||0)*f(p)-(Pt(M)?M.rain:0))}
let k=m,b=[],w=t.forecastEnd&&t.forecastEnd<y(s,r-1)?t.forecastEnd:y(s,r-1);for(let p=s;p<=w;p=y(p,1)){let M=t.day(p);if(M.
src===v.NORMAL)break;let x=c.get(p)||0,g={date:p,mm:0,minutes:null,logged:x,held:null,rain:Pt(M)?M.rain:0,rainProb:M.rainProb??
null,depletion:m};if(x>0)m=h(m-x);else if(m>=o.raw&&d(p)&&(!i.length||i.includes(j(p))||u&&p===u.date)){let $=0,_=null;for(let D=0;D<=
2;D++){let N=t.day(y(p,D));N.src!==v.NORMAL&&Pt(N)&&($+=N.rain,_=_||N.date)}$>0&&m-$<o.raw?g.held={rain:$,date:_}:(g.mm=
Math.max(1,Math.ceil(m-$)),g.minutes=l?Math.round(g.mm/l*60):null,m=0)}m=h(m+(M.et0||0)*f(p)-g.rain),b.push(g)}return{...o,
depletion:k,fullPct:o.taw>0?Math.round((1-k/o.taw)*100):100,days:b,rate:l,allowed:i,dormant:t.dormant(s)}}var Se=t=>t>=90?`${Math.floor(t/60)} h ${t%60?`${t%60} min`:""}`.trim():`${t} min`;var $e=7,De={water:0,mow:1,pgr:2,input:3,plan:4,warn:5},bn={HEAT:"the heat",FROST:"frost",COLD:"slow growth"},kt=t=>`${F.
dowShort(t)} ${+t.slice(8)}`,Sn=t=>t.length<=1?t.join(""):`${t.slice(0,-1).join(", ")} and ${t[t.length-1]}`,xt=t=>{let e=t.
filter(Boolean);return e.length>1?`${e.join(". ")}.`:e[0]||""},Dn=t=>t.charAt(0).toLowerCase()+t.slice(1);function An(t,e,n,r=[]){
let o=t.settings,s=n.slice(0,10),i=new ht(e,o,s),l=z(t),c=l.map(w=>w.id),u=new Map(l.map(w=>[w.id,o.stressAlerts?P.forecast(
i,W(t,w).settings):[]])),a=+n.slice(11,13)*60+ +n.slice(14,16),d=ae(e,o,14,n).filter(w=>w.light!==A.NONE),f=w=>w===T||!c.
includes(w)?c:[w],h=(w,p,M)=>{for(let x of p){let g=w&&P.clash(w,M,u.get(x));if(g)return g}return null},m=i.forecastEnd?
y(i.forecastEnd,-P.AFTER_DAYS):null,k=w=>{let p=d.filter(M=>M.date===w);return p.length>0&&!p.some(M=>!M.passed&&M.light!==
A.RED)};return{all:t,wx:e,s:o,today:s,e:i,zones:l,ids:c,windows:d,covered:f,clash:h,wait:(w,p,M,x)=>{let g=h(w,M,x),$=p&&
k(x);if(!g&&!$)return null;let _=g?Ee(g):d.some(D=>D.date===x&&!D.passed)?"it's not spraying weather":"today's spray win\
dows have passed";for(let D=x;m&&D<=m;D=y(D,1))if(!h(w,M,D)&&!(p&&k(D)))return{why:_,date:D};return{why:_,date:null}},nowMin:a,
notified:r,multi:et(t)}}var Ee=t=>t.heat?`${Math.round(t.tMax)}\xB0C is forecast`:"frost is forecast",$n=t=>t.charAt(0).
toUpperCase()+t.slice(1);function En(t){let e=t.windows.filter(i=>i.date===t.today);if(!e.length)return null;let n=e.filter(
i=>!i.passed),r=n.find(i=>i.light===A.GREEN),o=n.find(i=>i.light===A.AMBER);if(r)return`Good spray window ${r.label}`;if(o)
return`Spray with care ${o.label}`;let s=ie(t.windows);return(n.length?"Not spraying weather today":"Today's spray windo\
ws have passed")+(s?`, so try ${s.date===y(t.today,1)?"tomorrow":`${kt(s.date)} in the`} ${s.morning?"morning":"evening"}`:
"")}function Re(t){if(!t)return null;let e=t.product.packUnit||"kg";return t.left<=1e-9?"None left in the shed":`Only ${wt(
t.left,e)} left and this needs ${wt(t.need,e)}`}function Rn(t,e){let{today:n}=t,r=I(t.all,e.keys[0]),o=!!(r&&r.date)&&e.
kind!=="water",s=o?r.date:e.due,i=s<n?n:s,l=e.hold&&o?t.clash(e.hold,e.zones,i):null,c=(e.hold||e.spray)&&!o?t.wait(e.hold,
e.spray,e.zones,i):null,u=c&&c.date?c.date:i,a=[];o&&a.push(`Moved from ${kt(r.on)}`),l&&a.push($n(Ee(l))),c?a.push(c.date?
`Due ${s<=n?"now":kt(s)}, but ${c.why}, so wait`:`Hold off: ${c.why} and there's no clear day yet`):!o&&s<n&&e.showLate&&
a.push(`Due since ${F.pretty(s)}`);let d=u===n;d&&!c&&e.spray&&a.push(En(t)),a.push(d?e.todayNote:e.nextNote,e.stock);let{
stock:f,todayNote:h,nextNote:m,showLate:k,reminder:b,due:w,...p}=e;return{...p,date:u,detail:xt(a),moved:o,waitDue:c&&c.
date?s:null,hold:e.hold||null,held:!!(c&&!c.date),late:!!(c&&c.date)&&s<=y(n,$e)}}function _n(t){let e=[],n=!1,r=Gt(t.all,
[])[0];for(let o of t.zones){let s=W(t.all,o),i=t.e.cycle(s);if(!i.last)continue;let l=`pgr-${i.last.id}-z${o.id}`,c=I(t.
all,l);if(c&&!c.date&&(i=t.e.cycle({...s,primo:[{...i.last,date:c.on}]})),i.paused){n=!0;continue}i.predicted&&e.push({kind:"\
pgr",keys:[l],due:i.predicted,zones:[o.id],hold:C.PGR,water:"before",spray:!0,showLate:!0,stock:Re(r),name:"PGR"})}return{
out:e,paused:n}}function Tn(t,e){let{all:n,e:r,today:o}=t,s=[],i=(a,d)=>Re(Gt(n,[se(n,a,d)]).find(f=>String(f.product.id)===
String(a.productId))),l=r.activeDues(Xt(n,T)).map(a=>({zones:t.ids,...a})).map(a=>{let d=I(n,`input-${a.entry.id}`);return d&&
!d.date?{...r.due({...a.entry,date:d.on},a.entry),zones:a.zones}:a}),c=we(r,n,14,400).filter(a=>{let d=I(n,`plan-${a.item.
id}`);return!(d&&!d.date)&&(a.date>=y(o,-14)||d&&d.date>=y(o,-14))}),u=Me(l,c);for(let a of u.dues){if(!a.date)continue;
let d=a.entry.zoneId??0,f=a.entry.form===q.LIQUID;s.push({kind:"input",keys:[`input-${a.entry.id}`,...a.plan?[`plan-${a.
plan.item.id}`]:[]],due:a.date,zones:a.zones,zoneId:a.zones.length===t.ids.length?d:a.zones[0],water:Ae(a.entry),hold:P.
holdOf(a.entry.category,a.entry.form),spray:f,showLate:!0,reminder:a,stock:i(a.entry,a.zones),name:a.entry.product,log:{
entry:a.entry,item:a.plan?a.plan.item:null}})}for(let a of u.planned){let d=a.item,f=d.kind==="PGR",h=f?a.zones.filter(w=>!e.
some(p=>p.zones.includes(w))):a.zones;if(!h.length)continue;let m=ke(d,o),k=h.length===t.covered(d.zoneId??0).length?d.zoneId??
0:h[0],b=I(n,`plan-${d.id}`);s.push({kind:"plan",keys:[`plan-${d.id}`],due:b&&b.date?b.date:a.date,zones:h,zoneId:k,hold:f?
C.PGR:P.holdOf(m.category,m.form),spray:f||m.form===q.LIQUID,showLate:!f,stock:f?null:i(m,h),name:f?"PGR window":d.product||
nt(d).label,window:f,water:f?"before":Ae(m),log:{entry:null,item:d}})}return s}function Nn(t){let{all:e,e:n,s:r,today:o}=t,
s=[];for(let i of t.zones){let l=he(n,W(e,i),de(e,i));if(!l.last)continue;let c=`mow-${l.last.id}-z${i.id}`,u=I(e,c),a=!r.
mowReminderSmart&&r.mowReminderDays>0,d=a?y(l.last.date,r.mowReminderDays):l.next;if(u&&!u.date&&(d=y(u.on,a?r.mowReminderDays:
Math.max(1,Math.round(l.intervalDays??7)))),!d)continue;let f=l.raiseToMm??l.targetMm;s.push({kind:"mow",keys:[c],due:d,
zones:[i.id],height:f,name:"Mow",todayNote:`Cut at ${O(f,0)} mm${l.raiseToMm!=null?`, higher than usual for ${bn[l.stress]}`:
""}`})}return s}function vn(t){let e=[];for(let n of t.zones){let r=W(t.all,n),o=be(t.e.forSettings(r.settings),r,n),s=o&&
o.days.find(a=>a.mm>0);if(!s)continue;let i=`water-z${n.id}`,l=I(t.all,i),c=l&&l.date===s.date&&l.on<s.date?`Moved from ${kt(
l.on)}`:null,u=s.minutes?`About ${Se(s.minutes)}`:null;e.push({kind:"water",keys:[i],due:s.date,zones:[n.id],mm:s.mm,name:"\
Water",todayNote:xt([c,u&&`${u} at ${O(o.rate,1)} mm/h`]),nextNote:xt([c,u])})}return e}function On(t,e){let n=new Map,r=[];
for(let o of e){if(!["pgr","mow","water"].includes(o.kind)){r.push(o);continue}let s=[o.kind,o.date,o.waitDue?"wait":o.detail,
o.height??"",o.mm??""].join("|"),i=n.get(s);if(i){if(o.waitDue!==i.waitDue){let l=o.waitDue<i.waitDue?o:i;i.waitDue=l.waitDue,
i.detail=l.detail.replace(/^Due (?!now|from)/,"Due from ")}i.keys.push(...o.keys),i.zones.push(...o.zones),i.late=i.late||
o.late}else{let l={...o,keys:[...o.keys],zones:[...o.zones]};n.set(s,l),r.push(l)}}return r.flatMap(o=>o.kind==="pgr"&&o.
date===t.today&&o.zones.length>1&&o.zones.length<t.ids.length?o.zones.map((s,i)=>({...o,zones:[s],keys:[o.keys[i]]})):[o])}
function Cn(t,e){let n=e.date===t.today,r=e.zones.length===t.ids.length,o=Sn(e.zones.map(f=>Yt(t.all,f))),s;if(e.kind===
"water")s=`Water ${t.multi&&!r?`${o} `:""}${O(e.mm,0)} mm`;else if(e.kind==="mow")s=`Mow ${t.multi?o:"the lawn"}${n?"":`\
 at ${O(e.height,0)} mm`}`;else if(e.kind==="pgr")s=n?t.multi&&!r?`PGR on ${o}`:"PGR is due":`PGR${t.multi?` on ${o}`:""}`;else{
let f=t.multi&&!r?` on ${o}`:"";s=n?`${e.name}${f} is ${e.window?"open":"due"}`:`${e.name}${f}${e.window?" opens":t.multi&&
r?", all zones":""}`}let i=t.multi&&!r?e.zones[0]:T,{name:l,zoneId:c,window:u,waitDue:a,...d}=e;return{...d,title:s,log:{
entry:null,item:null,...e.log||{},zoneId:c??i,zones:t.multi&&!r?e.zones:[T]}}}var In=["FERT_GRANULAR","FERT_LIQUID","IRO\
N","BIOSTIM","WETTING","PRE_EM","AMENDMENT","TOPDRESS"],Ln=["FERT_LIQUID","IRON","BIOSTIM","POST_EM"];function Ae(t){let e=K(
t.category).name,n=t.form===q.LIQUID;return e==="WETTING"||e==="PRE_EM"||!n&&In.includes(e)?"after":n&&Ln.includes(e)?"b\
efore":null}function Gn(t){let e=t.windows.filter(r=>r.date===t.today&&!r.passed),n=e.find(r=>r.light===A.GREEN)||e.find(
r=>r.light===A.AMBER);return n?n.morning?"Spray first, then wait 6 hours before you mow":n.startMin-t.nowMin>=360?"Mow f\
irst, at least 6 hours before you spray":"Spray first and leave the mow until tomorrow":"Leave 6 hours between mowing an\
d spraying"}function Pn(t,e){let n=e.filter(o=>o.date===t.today&&!o.held),r=(o,s)=>n.some(i=>i.kind===s&&i.zones.some(l=>o.
zones.includes(l)));return e.map(o=>{if(!n.includes(o))return o;let s=[];return o.hold===C.PGR&&r(o,"mow")&&s.push(Gn(t)),
o.water&&r(o,"water")&&s.push(o.water==="before"?"Water before you spray":"Put it out before you water, so it washes in"),
s.length?{...o,detail:xt([o.detail.replace(/\.$/,""),...s])}:o})}function zn(t,e){let{s:n,e:r,today:o}=t,s=[];if(!r.hasWeather)
return s;let i=(c,u,a,d,f="")=>s.push({kind:"warn",keys:[c],date:o,title:u,detail:a,why:f,icon:d}),l=r.day(y(o,1));if(n.
weatherAlerts&&l.src!==v.NORMAL&&(l.tMin!=null&&l.tMin<=(n.stressAlerts?n.frostC??U.frostC:1)&&i(`frost-${l.date}`,"Fros\
t likely tomorrow",`Low of ${Math.round(l.tMin)}\xB0C. Keep off the lawn until it thaws.`,"frost"),l.tMax!=null&&l.tMax>=
38&&i(`heat-${l.date}`,"Very hot tomorrow",`High of ${Math.round(l.tMax)}\xB0C. Water early and don't spray in the heat.`,
"heat"),l.rain!=null&&l.rain>=10&&e.some(c=>c.kind==="pgr"&&c.date<=y(o,3))&&i(`rain-${l.date}`,"Heavy rain tomorrow",`${Math.
round(l.rain)} mm is forecast. PGR is due, so time it around the rain.`,"rain")),n.diseaseAlerts!==!1)for(let c of ce(t.
all,t.wx,o,t.notified))I(t.all,c.key)||i(c.key,c.title,c.todo,"disease",c.why);return s}function Un(t){let e=_n(t),n=[...vn(t),...Nn(t),...e.out,...Tn(t,e.out)].map(s=>Rn(t,s)),r=Pn(t,On(t,n).map(s=>Cn(t,s))).
sort((s,i)=>s.date<i.date?-1:s.date>i.date?1:De[s.kind]-De[i.kind]),o=r.filter(s=>s.date>t.today&&(s.date<=y(t.today,$e)||
s.moved||s.late));return{today:[...r.filter(s=>s.date===t.today),...zn(t,r)],next:o,paused:e.paused}}function Fn(t){let{all:e,s:n,e:r}=t,o=[];if(n.inputNotify)for(let[s,i]of re(e)){let l=s.packUnit||"kg";i.status===Q.OUT?
o.push({key:Lt(s,i),title:`Out of ${s.name}`,detail:"Tap Bought more on the product once you have restocked"}):i.status===
Q.LOW&&o.push({key:Lt(s,i),title:`Running low: ${s.name}`,detail:`${wt(Math.max(0,i.left),l)} left in the shed`})}if(n.soilAlerts&&
r.hasWeather){let s=r.soilTiming(n.latitude);s&&s.active&&s.alertKey&&o.push({key:s.alertKey,title:s.title,detail:s.body})}
return o}function _e(t,e,n,r){let o=An(t,e,n,[...r]),{s}=o,{today:i,next:l}=Un(o),c=g=>g.kind==="pgr"?s.primoNotify:g.kind===
"water"?s.waterNotify!==!1:g.kind==="mow"?s.mowReminderSmart||s.mowReminderDays>0:g.kind==="warn"?!0:s.inputNotify,u=i.filter(
c),a=u.filter(g=>g.kind!=="warn"&&!g.held),d=u.filter(g=>g.held),f=u.filter(g=>g.kind==="warn"),h=Fn(o).filter(g=>!r.has(
g.key)),m=[...f.filter(g=>!r.has(g.keys[0])),...h];if(!a.length&&!m.length)return null;let k=g=>g.title.replace(/ is due$|, all zones$/,
""),b=g=>g.detail?`${k(g)}: ${Dn(g.detail)}`:g.title,w,p=[],M=null;a.length?(w=a.length>2?`${a.length} lawn jobs today`:
`Today: ${a.length===1?a[0].title:a.map(k).join(", ")}`,p=a.length===1?[a[0].detail]:a.map(b)):(M=m[0],w=M.title,p=[M.detail]),
p.push(...d.map(b),...[...f,...h].filter(g=>g!==M).map(g=>g.title));let x=l.filter(g=>g.date===y(o.today,1)&&c(g));return x.
length&&p.push(`Tomorrow: ${x.map(k).join(", ")}`),{title:w,body:p.filter(Boolean).map(g=>`${g.replace(/\.$/,"")}.`).join(
" "),keys:[`today-${o.today}`,...f.map(g=>g.keys[0]),...h.map(g=>g.key)]}}var Te={zone:"zones",product:"products",primo:"primo",mow:"mows",input:"inputs",water:"water",plan:"plan",mark:"marks"};function Ne(t){let e=Vt();for(let n of t)n.deleted||(n.kind==="settings"?e.settings={...U,...n.data}:Te[n.kind]&&e[Te[n.
kind]].push(n.data));return e}var J=new TextEncoder;function bt(t){let e=t instanceof Uint8Array?t:new Uint8Array(t),n="";for(let r of e)n+=String.fromCharCode(
r);return btoa(n).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")}function ve(t){for(t=t.replace(/-/g,"+").replace(
/_/g,"/");t.length%4;)t+="=";let e=atob(t),n=new Uint8Array(e.length);for(let r=0;r<e.length;r++)n[r]=e.charCodeAt(r);return n}
var ot=(...t)=>{let e=t.reduce((o,s)=>o+s.length,0),n=new Uint8Array(e),r=0;for(let o of t)n.set(o,r),r+=o.length;return n};
async function rt(t,e){let n=await crypto.subtle.importKey("raw",t,{name:"HMAC",hash:"SHA-256"},!1,["sign"]);return new Uint8Array(
await crypto.subtle.sign("HMAC",n,e))}async function Oe(){let t=await crypto.subtle.generateKey({name:"ECDSA",namedCurve:"\
P-256"},!0,["sign","verify"]),e=new Uint8Array(await crypto.subtle.exportKey("raw",t.publicKey)),n=await crypto.subtle.exportKey(
"jwk",t.privateKey);return{publicKey:bt(e),privateJwk:JSON.stringify({kty:n.kty,crv:n.crv,x:n.x,y:n.y,d:n.d})}}async function Hn(t,e,n){
let r=new URL(t).origin,o=bt(J.encode(JSON.stringify({typ:"JWT",alg:"ES256"}))),s=bt(J.encode(JSON.stringify({aud:r,exp:Math.
floor(Date.now()/1e3)+12*3600,sub:n}))),i=await crypto.subtle.importKey("jwk",{...JSON.parse(e.privateJwk),ext:!0},{name:"\
ECDSA",namedCurve:"P-256"},!1,["sign"]),l=new Uint8Array(await crypto.subtle.sign({name:"ECDSA",hash:"SHA-256"},i,J.encode(
`${o}.${s}`)));return`vapid t=${o}.${s}.${bt(l)}, k=${e.publicKey}`}async function Bn(t,e){let n=ve(t.p256dh),r=ve(t.auth),
o=await crypto.subtle.generateKey({name:"ECDH",namedCurve:"P-256"},!0,["deriveBits"]),s=new Uint8Array(await crypto.subtle.
exportKey("raw",o.publicKey)),i=await crypto.subtle.importKey("raw",n,{name:"ECDH",namedCurve:"P-256"},!1,[]),l=new Uint8Array(
await crypto.subtle.deriveBits({name:"ECDH",public:i},o.privateKey,256)),c=await rt(r,l),u=(await rt(c,ot(J.encode("WebP\
ush: info\0"),n,s,new Uint8Array([1])))).slice(0,32),a=crypto.getRandomValues(new Uint8Array(16)),d=await rt(a,u),f=(await rt(
d,ot(J.encode("Content-Encoding: aes128gcm\0"),new Uint8Array([1])))).slice(0,16),h=(await rt(d,ot(J.encode("Content-Enc\
oding: nonce\0"),new Uint8Array([1])))).slice(0,12),m=await crypto.subtle.importKey("raw",f,"AES-GCM",!1,["encrypt"]),k=ot(
typeof e=="string"?J.encode(e):e,new Uint8Array([2])),b=new Uint8Array(await crypto.subtle.encrypt({name:"AES-GCM",iv:h},
m,k)),w=new Uint8Array(21+s.length);return w.set(a,0),new DataView(w.buffer).setUint32(16,4096),w[20]=s.length,w.set(s,21),
ot(w,b)}async function Ce(t,e,n,r,o=86400){let s=await Bn({p256dh:t.p256dh,auth:t.auth},JSON.stringify(e)),i=await fetch(
t.endpoint,{method:"POST",headers:{Authorization:await Hn(t.endpoint,n,r),TTL:String(o),"Content-Encoding":"aes128gcm","\
Content-Type":"application/octet-stream",Urgency:"normal"},body:s});try{await i.text()}catch{}return i.status}function V(t,e=200){return new Response(JSON.stringify(t),{status:e,headers:{"Content-Type":"application/json"}})}async function Kn(t){
let e=await ge(t.latitude,t.longitude),n={latitude:t.latitude,longitude:t.longitude,recent:e.days,hourly:e.hours,archive:[],
timezone:e.timezone};try{n.archive=await ye(t.latitude,t.longitude,y(e.today,-3*365),y(e.today,-6))}catch{}return n}var Wn=3,
Jn=[/^fcm\.googleapis\.com$/,/^(web\.push|[a-z0-9-]+\.push)\.apple\.com$/,/^updates\.push\.services\.mozilla\.com$/,/^[a-z0-9.-]+\.notify\.windows\.com$/,
/^android\.googleapis\.com$/];function Zn(t){try{let e=new URL(t);return e.protocol==="https:"&&Jn.some(n=>n.test(e.hostname))}catch{
return!1}}function Qn(t){try{let e=JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS")||"{}");if(e.default)return e.default}catch{}
return Deno.env.get("SUPABASE_ANON_KEY")||t.headers.get("apikey")||""}async function qn(t,e){let{key:n}=t||{},r=(Deno.env.
get("SUPABASE_URL")||"").replace(/\/$/,""),o=Qn(e);if(typeof n!="string"||n.length<32)return V({error:"forbidden"},403);
if(!r||!o)return V({error:"function is missing SUPABASE_URL or its API key"},500);let s={apikey:o,"Content-Type":"applic\
ation/json"};o.startsWith("sb_")||(s.Authorization=`Bearer ${o}`);let i=async(a,d={})=>{let f=await fetch(`${r}/rest/v1/\
rpc/${a}`,{method:"POST",headers:s,body:JSON.stringify({k:n,...d})}),h=await f.text();if(!f.ok)throw new Error(`${a}: ${f.
status} ${h}`);return h?JSON.parse(h):null},l;try{l=await i("cron_vapid")}catch(a){if(/forbidden/.test(a.message))return V(
{error:"forbidden"},403);throw a}if(!l||!l.publicKey||!l.privateJwk){let a=await Oe();l=await i("cron_vapid",{pub:a.publicKey,
priv:a.privateJwk})}let c=await i("cron_jobs")||[],u=[];for(let a of c){let d=a.subs||[];if(!d.length)continue;let f={...U,
...a.settings||{}},h=d.find(D=>D.tz)?.tz||"Australia/Sydney",m=gt(h),k=a.requests||[],b=k.filter(D=>D.kind==="test"),w=k.
filter(D=>D.kind==="check"),p=+m.slice(11,13),M=a.last_daily!==m.slice(0,10)&&p>=f.notifyHour&&+m.slice(14,16)%10<2,x=[],
g=null,$=null,_=async D=>{let N=0;for(let S of d)try{if(!Zn(S.endpoint)){await i("cron_drop_sub",{ep:S.endpoint}),u.push(
"dropped non-push endpoint");continue}let E=await Ce(S,D,l,S.origin||"mailto:turf-pilot@example.invalid");E===404||E===410?
await i("cron_drop_sub",{ep:S.endpoint}):E>=200&&E<300?N++:u.push(`push ${E}`)}catch(E){u.push(`push error ${E.message}`)}
return N};if(b.length&&await _({title:"Turf Pilot",body:"Notifications are working.",tag:`test-${Date.now()}`}),M||w.length)
try{let D=await i("cron_user_data",{uid:a.user_id}),N=new Set(D.notified||[]),S=Ne(D.records||[]);S.settings={...f,...S.
settings};let E=await Kn(S.settings),L=_e(S,E,gt(E.timezone||h),N),G=L&&(w.length||!N.has(L.keys[0])),Y=!!G&&await _({title:L.
title,body:L.body,tag:L.keys[0]})>0;Y&&x.push(...L.keys.filter(st=>!N.has(st))),G&&!Y&&(g="The notification couldn't be \
delivered"),u.push(`${a.user_id}: ${G?"summary":"nothing to send"}`),M&&(!G||Y||p>=f.notifyHour+Wn)&&($=m.slice(0,10))}catch(D){
g=String(D.message||D),u.push(g)}(b.length||w.length||$||g||x.length)&&await i("cron_done",{uid:a.user_id,keys:x,daily:$,
req_ids:k.map(D=>D.id),err:g})}return V({ok:!0,users:c.length,log:u})}Deno.serve(async t=>{if(t.method!=="POST")return V(
{error:"POST only"},405);let e={};try{e=await t.json()}catch{}try{return await qn(e,t)}catch(n){return V({error:String(n.
message||n)},500)}});
