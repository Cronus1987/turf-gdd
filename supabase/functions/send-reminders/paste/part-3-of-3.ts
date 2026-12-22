// Turf Pilot send-reminders, PART 3 of 3. Paste parts 1, 2 and 3 one after another.
return{dues:n,planned:r}}function ke(t,e){let n=t.category||nt(t).categories[0]||"OTHER",r=t.rate>0?t.rate:t.nKg>0&&hn(t.
nKg,t.npk)||0;return{id:Pe(),date:e,form:t.form||q.GRANULAR,category:n,product:t.product||"",rate:r,rateUnit:t.rate>0?t.
rateUnit:r>0?"g/m\xB2":t.rateUnit,npk:t.npk||"",notes:t.notes||"",reminderMode:ct.NONE,intervalDays:0,reminderDone:!1,zoneId:t.
zoneId??O,photos:[],productId:t.productId||0}}var xe=[{id:"sandy",label:"Sandy",awc:.08,note:"Drains fast and holds little, so it needs smaller, more frequent waterin\
gs."},{id:"loam",label:"Loam",awc:.15,note:"Holds a medium amount of water. The usual garden soil."},{id:"clay",label:"C\
lay",awc:.18,note:"Holds the most water. Water slowly or in two goes so it soaks in rather than running off."}],mn=t=>xe.
find(e=>e.id===t)||xe[1];var gn=2,yn=60,wn=.2;function Mn(t,e){let n=B(t),r=mn(e&&e.soil),o=n?.8:.6,s=n?100:150,a=r.awc*s;return{cool:n,soil:r,kc:o,
rootMm:s,taw:a,raw:a*.5}}var Pt=t=>t.rain!=null&&t.rain>=gn&&(t.src!==N.FORECAST||t.rainProb==null||t.rainProb>=yn);function be(t,e,n,r=14){
if(!t.hasWeather)return null;let o=Mn(e.settings,n),s=t.today,a=n&&n.waterDays||[],l=n&&n.sprinklerMmHr>0?n.sprinklerMmHr:
0,c=new Map;for(let f of e.water)c.set(f.date,(c.get(f.date)||0)+(f.mm||0));let u=n&&I(e,`water-z${n.id}`),i=u&&!e.water.
some(f=>f.date>=u.on&&f.mm>0)?u.date||y(u.on,1):null,d=f=>!i||f>=i,p=f=>t.dormant(f)?wn:o.kc,h=f=>Math.max(0,Math.min(o.
taw,f)),m=o.raw*.5;for(let f=y(s,-28);f<s;f=y(f,1)){let k=t.day(f);m=h(m-(c.get(f)||0)+(k.et0||0)*p(f)-(Pt(k)?k.rain:0))}
let M=m,b=[],w=t.forecastEnd&&t.forecastEnd<y(s,r-1)?t.forecastEnd:y(s,r-1);for(let f=s;f<=w;f=y(f,1)){let k=t.day(f);if(k.
src===N.NORMAL)break;let x=c.get(f)||0,g={date:f,mm:0,minutes:null,logged:x,held:null,rain:Pt(k)?k.rain:0,rainProb:k.rainProb??
null,depletion:m};if(x>0)m=h(m-x);else if(m>=o.raw&&d(f)&&(!a.length||a.includes(j(f))||u&&f===u.date)){let $=0,_=null;for(let D=0;D<=
2;D++){let T=t.day(y(f,D));T.src!==N.NORMAL&&Pt(T)&&($+=T.rain,_=_||T.date)}$>0&&m-$<o.raw?g.held={rain:$,date:_}:(g.mm=
Math.max(1,Math.ceil(m-$)),g.minutes=l?Math.round(g.mm/l*60):null,m=0)}m=h(m+(k.et0||0)*p(f)-g.rain),b.push(g)}return{...o,
depletion:M,fullPct:o.taw>0?Math.round((1-M/o.taw)*100):100,days:b,rate:l,allowed:a,dormant:t.dormant(s)}}var Se=t=>t>=90?`${Math.floor(t/60)} h ${t%60?`${t%60} min`:""}`.trim():`${t} min`;var $e=7,De={water:0,mow:1,pgr:2,input:3,plan:4,warn:5},kn={HEAT:"the heat",FROST:"frost",COLD:"slow growth"},Mt=t=>`${F.
dowShort(t)} ${+t.slice(8)}`,xn=t=>t.length<=1?t.join(""):`${t.slice(0,-1).join(", ")} and ${t[t.length-1]}`,kt=t=>{let e=t.
filter(Boolean);return e.length>1?`${e.join(". ")}.`:e[0]||""},bn=t=>t.charAt(0).toLowerCase()+t.slice(1);function Sn(t,e,n,r=[]){
let o=t.settings,s=n.slice(0,10),a=new ht(e,o,s),l=z(t),c=l.map(w=>w.id),u=new Map(l.map(w=>[w.id,o.stressAlerts?P.forecast(
a,W(t,w).settings):[]])),i=+n.slice(11,13)*60+ +n.slice(14,16),d=ae(e,o,14,n).filter(w=>w.light!==A.NONE),p=w=>w===O||!c.
includes(w)?c:[w],h=(w,f,k)=>{for(let x of f){let g=w&&P.clash(w,k,u.get(x));if(g)return g}return null},m=a.forecastEnd?
y(a.forecastEnd,-P.AFTER_DAYS):null,M=w=>{let f=d.filter(k=>k.date===w);return f.length>0&&!f.some(k=>!k.passed&&k.light!==
A.RED)};return{all:t,wx:e,s:o,today:s,e:a,zones:l,ids:c,windows:d,covered:p,clash:h,wait:(w,f,k,x)=>{let g=h(w,k,x),$=f&&
M(x);if(!g&&!$)return null;let _=g?Ee(g):d.some(D=>D.date===x&&!D.passed)?"it's not spraying weather":"today's spray win\
dows have passed";for(let D=x;m&&D<=m;D=y(D,1))if(!h(w,k,D)&&!(f&&M(D)))return{why:_,date:D};return{why:_,date:null}},nowMin:i,
notified:r,multi:et(t)}}var Ee=t=>t.heat?`${Math.round(t.tMax)}\xB0C is forecast`:"frost is forecast",Dn=t=>t.charAt(0).
toUpperCase()+t.slice(1);function An(t){let e=t.windows.filter(a=>a.date===t.today);if(!e.length)return null;let n=e.filter(
a=>!a.passed),r=n.find(a=>a.light===A.GREEN),o=n.find(a=>a.light===A.AMBER);if(r)return`Good spray window ${r.label}`;if(o)
return`Spray with care ${o.label}`;let s=ie(t.windows);return(n.length?"Not spraying weather today":"Today's spray windo\
ws have passed")+(s?`, so try ${s.date===y(t.today,1)?"tomorrow":`${Mt(s.date)} in the`} ${s.morning?"morning":"evening"}`:
"")}function Re(t){if(!t)return null;let e=t.product.packUnit||"kg";return t.left<=1e-9?"None left in the shed":`Only ${wt(
t.left,e)} left and this needs ${wt(t.need,e)}`}function $n(t,e){let{today:n}=t,r=I(t.all,e.keys[0]),o=!!(r&&r.date)&&e.
kind!=="water",s=o?r.date:e.due,a=s<n?n:s,l=e.hold&&o?t.clash(e.hold,e.zones,a):null,c=(e.hold||e.spray)&&!o?t.wait(e.hold,
e.spray,e.zones,a):null,u=c&&c.date?c.date:a,i=[];o&&i.push(`Moved from ${Mt(r.on)}`),l&&i.push(Dn(Ee(l))),c?i.push(c.date?
`Due ${s<=n?"now":Mt(s)}, but ${c.why}, so wait`:`Hold off: ${c.why} and there's no clear day yet`):!o&&s<n&&e.showLate&&
i.push(`Due since ${F.pretty(s)}`);let d=u===n;d&&!c&&e.spray&&i.push(An(t)),i.push(d?e.todayNote:e.nextNote,e.stock);let{
stock:p,todayNote:h,nextNote:m,showLate:M,reminder:b,due:w,...f}=e;return{...f,date:u,detail:kt(i),moved:o,waitDue:c&&c.
date?s:null,hold:e.hold||null,held:!!(c&&!c.date),late:!!(c&&c.date)&&s<=y(n,$e)}}function En(t){let e=[],n=!1,r=Lt(t.all,
[])[0];for(let o of t.zones){let s=W(t.all,o),a=t.e.cycle(s);if(!a.last)continue;let l=`pgr-${a.last.id}-z${o.id}`,c=I(t.
all,l);if(c&&!c.date&&(a=t.e.cycle({...s,primo:[{...a.last,date:c.on}]})),a.paused){n=!0;continue}a.predicted&&e.push({kind:"\
pgr",keys:[l],due:a.predicted,zones:[o.id],hold:C.PGR,water:"before",spray:!0,showLate:!0,stock:Re(r),name:"PGR"})}return{
out:e,paused:n}}function Rn(t,e){let{all:n,e:r,today:o}=t,s=[],a=(i,d)=>Re(Lt(n,[se(n,i,d)]).find(p=>String(p.product.id)===
String(i.productId))),l=r.activeDues(Xt(n,O)).map(i=>({zones:t.ids,...i})).map(i=>{let d=I(n,`input-${i.entry.id}`);return d&&
!d.date?{...r.due({...i.entry,date:d.on},i.entry),zones:i.zones}:i}),c=we(r,n,14,400).filter(i=>{let d=I(n,`plan-${i.item.
id}`);return!(d&&!d.date)&&(i.date>=y(o,-14)||d&&d.date>=y(o,-14))}),u=Me(l,c);for(let i of u.dues){if(!i.date)continue;
let d=i.entry.zoneId??0,p=i.entry.form===q.LIQUID;s.push({kind:"input",keys:[`input-${i.entry.id}`,...i.plan?[`plan-${i.
plan.item.id}`]:[]],due:i.date,zones:i.zones,zoneId:i.zones.length===t.ids.length?d:i.zones[0],water:Ae(i.entry),hold:P.
holdOf(i.entry.category,i.entry.form),spray:p,showLate:!0,reminder:i,stock:a(i.entry,i.zones),name:i.entry.product,log:{
entry:i.entry,item:i.plan?i.plan.item:null}})}for(let i of u.planned){let d=i.item,p=d.zoneId??0,h=t.covered(p),m=d.kind===
"PGR";if(m&&e.some(w=>w.zones.some(f=>h.includes(f))))continue;let M=ke(d,o),b=I(n,`plan-${d.id}`);s.push({kind:"plan",keys:[
`plan-${d.id}`],due:b&&b.date?b.date:i.date,zones:h,zoneId:p,hold:m?C.PGR:P.holdOf(M.category,M.form),spray:m||M.form===
q.LIQUID,showLate:!m,stock:m?null:a(M,h),name:m?"PGR window":d.product||nt(d).label,window:m,water:m?"before":Ae(M),log:{
entry:null,item:d}})}return s}function _n(t){let{all:e,e:n,s:r,today:o}=t,s=[];for(let a of t.zones){let l=he(n,W(e,a),de(
e,a));if(!l.last)continue;let c=`mow-${l.last.id}-z${a.id}`,u=I(e,c),i=!r.mowReminderSmart&&r.mowReminderDays>0,d=i?y(l.
last.date,r.mowReminderDays):l.next;if(u&&!u.date&&(d=y(u.on,i?r.mowReminderDays:Math.max(1,Math.round(l.intervalDays??7)))),
!d)continue;let p=l.raiseToMm??l.targetMm;s.push({kind:"mow",keys:[c],due:d,zones:[a.id],height:p,name:"Mow",todayNote:`\
Cut at ${v(p,0)} mm${l.raiseToMm!=null?`, higher than usual for ${kn[l.stress]}`:""}`})}return s}function Tn(t){let e=[];
for(let n of t.zones){let r=W(t.all,n),o=be(t.e.forSettings(r.settings),r,n),s=o&&o.days.find(i=>i.mm>0);if(!s)continue;
let a=`water-z${n.id}`,l=I(t.all,a),c=l&&l.date===s.date&&l.on<s.date?`Moved from ${Mt(l.on)}`:null,u=s.minutes?`About ${Se(
s.minutes)}`:null;e.push({kind:"water",keys:[a],due:s.date,zones:[n.id],mm:s.mm,name:"Water",todayNote:kt([c,u&&`${u} at\
 ${v(o.rate,1)} mm/h`]),nextNote:kt([c,u])})}return e}function Nn(t,e){let n=new Map,r=[];for(let o of e){if(!["pgr","mo\
w","water"].includes(o.kind)){r.push(o);continue}let s=[o.kind,o.date,o.waitDue?"wait":o.detail,o.height??"",o.mm??""].join(
"|"),a=n.get(s);if(a){if(o.waitDue!==a.waitDue){let l=o.waitDue<a.waitDue?o:a;a.waitDue=l.waitDue,a.detail=l.detail.replace(
/^Due (?!now|from)/,"Due from ")}a.keys.push(...o.keys),a.zones.push(...o.zones),a.late=a.late||o.late}else{let l={...o,
keys:[...o.keys],zones:[...o.zones]};n.set(s,l),r.push(l)}}return r.flatMap(o=>o.kind==="pgr"&&o.date===t.today&&o.zones.
length>1&&o.zones.length<t.ids.length?o.zones.map((s,a)=>({...o,zones:[s],keys:[o.keys[a]]})):[o])}function vn(t,e){let n=e.
date===t.today,r=e.zones.length===t.ids.length,o=xn(e.zones.map(p=>Vt(t.all,p))),s;if(e.kind==="water")s=`Water ${t.multi&&
!r?`${o} `:""}${v(e.mm,0)} mm`;else if(e.kind==="mow")s=`Mow ${t.multi?o:"the lawn"}${n?"":` at ${v(e.height,0)} mm`}`;else if(e.
kind==="pgr")s=n?t.multi&&!r?`PGR on ${o}`:"PGR is due":`PGR${t.multi?` on ${o}`:""}`;else{let p=t.multi&&!r?` on ${o}`:
"";s=n?`${e.name}${p} is ${e.window?"open":"due"}`:`${e.name}${p}${e.window?" opens":t.multi&&r?", all zones":""}`}let a=t.
multi&&!r?e.zones[0]:O,{name:l,zoneId:c,window:u,waitDue:i,...d}=e;return{...d,title:s,log:{entry:null,item:null,...e.log||
{},zoneId:c??a,zones:t.multi&&!r?e.zones:[O]}}}var On=["FERT_GRANULAR","FERT_LIQUID","IRON","BIOSTIM","WETTING","PRE_EM",
"AMENDMENT","TOPDRESS"],Cn=["FERT_LIQUID","IRON","BIOSTIM","POST_EM"];function Ae(t){let e=K(t.category).name,n=t.form===
q.LIQUID;return e==="WETTING"||e==="PRE_EM"||!n&&On.includes(e)?"after":n&&Cn.includes(e)?"before":null}function In(t){let e=t.
windows.filter(r=>r.date===t.today&&!r.passed),n=e.find(r=>r.light===A.GREEN)||e.find(r=>r.light===A.AMBER);return n?n.morning?
"Spray first, then wait 6 hours before you mow":n.startMin-t.nowMin>=360?"Mow first, at least 6 hours before you spray":
"Spray first and leave the mow until tomorrow":"Leave 6 hours between mowing and spraying"}function Ln(t,e){let n=e.filter(
o=>o.date===t.today&&!o.held),r=(o,s)=>n.some(a=>a.kind===s&&a.zones.some(l=>o.zones.includes(l)));return e.map(o=>{if(!n.
includes(o))return o;let s=[];return o.hold===C.PGR&&r(o,"mow")&&s.push(In(t)),o.water&&r(o,"water")&&s.push(o.water==="\
before"?"Water before you spray":"Put it out before you water, so it washes in"),s.length?{...o,detail:kt([o.detail.replace(
/\.$/,""),...s])}:o})}function Gn(t,e){let{s:n,e:r,today:o}=t,s=[];if(!r.hasWeather)return s;let a=(c,u,i,d,p="")=>s.push(
{kind:"warn",keys:[c],date:o,title:u,detail:i,why:p,icon:d}),l=r.day(y(o,1));if(n.weatherAlerts&&l.src!==N.NORMAL&&(l.tMin!=
null&&l.tMin<=(n.stressAlerts?n.frostC??U.frostC:1)&&a(`frost-${l.date}`,"Frost likely tomorrow",`Low of ${Math.round(l.
tMin)}\xB0C. Keep off the lawn until it thaws.`,"frost"),l.tMax!=null&&l.tMax>=38&&a(`heat-${l.date}`,"Very hot tomorrow",
`High of ${Math.round(l.tMax)}\xB0C. Water early and don't spray in the heat.`,"heat"),l.rain!=null&&l.rain>=10&&e.some(
c=>c.kind==="pgr"&&c.date<=y(o,3))&&a(`rain-${l.date}`,"Heavy rain tomorrow",`${Math.round(l.rain)} mm is forecast. PGR \
is due, so time it around the rain.`,"rain")),n.diseaseAlerts!==!1)for(let c of ce(t.all,t.wx,o,t.notified))I(t.all,c.key)||
a(c.key,c.title,c.todo,"disease",c.why);return s}function Pn(t){let e=En(t),n=[...Tn(t),..._n(t),...e.out,...Rn(t,e.out)].map(s=>$n(t,s)),r=Ln(t,Nn(t,n).map(s=>vn(t,s))).
sort((s,a)=>s.date<a.date?-1:s.date>a.date?1:De[s.kind]-De[a.kind]),o=r.filter(s=>s.date>t.today&&(s.date<=y(t.today,$e)||
s.moved||s.late));return{today:[...r.filter(s=>s.date===t.today),...Gn(t,r)],next:o,paused:e.paused}}function Un(t){let{all:e,s:n,e:r}=t,o=[];if(n.inputNotify)for(let[s,a]of re(e)){let l=s.packUnit||"kg";a.status===Q.OUT?
o.push({key:It(s,a),title:`Out of ${s.name}`,detail:"Tap Bought more on the product once you have restocked"}):a.status===
Q.LOW&&o.push({key:It(s,a),title:`Running low: ${s.name}`,detail:`${wt(Math.max(0,a.left),l)} left in the shed`})}if(n.soilAlerts&&
r.hasWeather){let s=r.soilTiming(n.latitude);s&&s.active&&s.alertKey&&o.push({key:s.alertKey,title:s.title,detail:s.body})}
return o}function _e(t,e,n,r){let o=Sn(t,e,n,[...r]),{s}=o,{today:a,next:l}=Pn(o),c=g=>g.kind==="pgr"?s.primoNotify:g.kind===
"water"?s.waterNotify!==!1:g.kind==="mow"?s.mowReminderSmart||s.mowReminderDays>0:g.kind==="warn"?!0:s.inputNotify,u=a.filter(
c),i=u.filter(g=>g.kind!=="warn"&&!g.held),d=u.filter(g=>g.held),p=u.filter(g=>g.kind==="warn"),h=Un(o).filter(g=>!r.has(
g.key)),m=[...p.filter(g=>!r.has(g.keys[0])),...h];if(!i.length&&!m.length)return null;let M=g=>g.title.replace(/ is due$|, all zones$/,
""),b=g=>g.detail?`${M(g)}: ${bn(g.detail)}`:g.title,w,f=[],k=null;i.length?(w=i.length>2?`${i.length} lawn jobs today`:
`Today: ${i.length===1?i[0].title:i.map(M).join(", ")}`,f=i.length===1?[i[0].detail]:i.map(b)):(k=m[0],w=k.title,f=[k.detail]),
f.push(...d.map(b),...[...p,...h].filter(g=>g!==k).map(g=>g.title));let x=l.filter(g=>g.date===y(o.today,1)&&c(g));return x.
length&&f.push(`Tomorrow: ${x.map(M).join(", ")}`),{title:w,body:f.filter(Boolean).map(g=>`${g.replace(/\.$/,"")}.`).join(
" "),keys:[`today-${o.today}`,...p.map(g=>g.keys[0]),...h.map(g=>g.key)]}}var Te={zone:"zones",product:"products",primo:"primo",mow:"mows",input:"inputs",water:"water",plan:"plan",mark:"marks"};function Ne(t){let e=Yt();for(let n of t)n.deleted||(n.kind==="settings"?e.settings={...U,...n.data}:Te[n.kind]&&e[Te[n.
kind]].push(n.data));return e}var J=new TextEncoder;function xt(t){let e=t instanceof Uint8Array?t:new Uint8Array(t),n="";for(let r of e)n+=String.fromCharCode(
r);return btoa(n).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")}function ve(t){for(t=t.replace(/-/g,"+").replace(
/_/g,"/");t.length%4;)t+="=";let e=atob(t),n=new Uint8Array(e.length);for(let r=0;r<e.length;r++)n[r]=e.charCodeAt(r);return n}
var ot=(...t)=>{let e=t.reduce((o,s)=>o+s.length,0),n=new Uint8Array(e),r=0;for(let o of t)n.set(o,r),r+=o.length;return n};
async function rt(t,e){let n=await crypto.subtle.importKey("raw",t,{name:"HMAC",hash:"SHA-256"},!1,["sign"]);return new Uint8Array(
await crypto.subtle.sign("HMAC",n,e))}async function Oe(){let t=await crypto.subtle.generateKey({name:"ECDSA",namedCurve:"\
P-256"},!0,["sign","verify"]),e=new Uint8Array(await crypto.subtle.exportKey("raw",t.publicKey)),n=await crypto.subtle.exportKey(
"jwk",t.privateKey);return{publicKey:xt(e),privateJwk:JSON.stringify({kty:n.kty,crv:n.crv,x:n.x,y:n.y,d:n.d})}}async function zn(t,e,n){
let r=new URL(t).origin,o=xt(J.encode(JSON.stringify({typ:"JWT",alg:"ES256"}))),s=xt(J.encode(JSON.stringify({aud:r,exp:Math.
floor(Date.now()/1e3)+12*3600,sub:n}))),a=await crypto.subtle.importKey("jwk",{...JSON.parse(e.privateJwk),ext:!0},{name:"\
ECDSA",namedCurve:"P-256"},!1,["sign"]),l=new Uint8Array(await crypto.subtle.sign({name:"ECDSA",hash:"SHA-256"},a,J.encode(
`${o}.${s}`)));return`vapid t=${o}.${s}.${xt(l)}, k=${e.publicKey}`}async function Fn(t,e){let n=ve(t.p256dh),r=ve(t.auth),
o=await crypto.subtle.generateKey({name:"ECDH",namedCurve:"P-256"},!0,["deriveBits"]),s=new Uint8Array(await crypto.subtle.
exportKey("raw",o.publicKey)),a=await crypto.subtle.importKey("raw",n,{name:"ECDH",namedCurve:"P-256"},!1,[]),l=new Uint8Array(
await crypto.subtle.deriveBits({name:"ECDH",public:a},o.privateKey,256)),c=await rt(r,l),u=(await rt(c,ot(J.encode("WebP\
ush: info\0"),n,s,new Uint8Array([1])))).slice(0,32),i=crypto.getRandomValues(new Uint8Array(16)),d=await rt(i,u),p=(await rt(
d,ot(J.encode("Content-Encoding: aes128gcm\0"),new Uint8Array([1])))).slice(0,16),h=(await rt(d,ot(J.encode("Content-Enc\
oding: nonce\0"),new Uint8Array([1])))).slice(0,12),m=await crypto.subtle.importKey("raw",p,"AES-GCM",!1,["encrypt"]),M=ot(
typeof e=="string"?J.encode(e):e,new Uint8Array([2])),b=new Uint8Array(await crypto.subtle.encrypt({name:"AES-GCM",iv:h},
m,M)),w=new Uint8Array(21+s.length);return w.set(i,0),new DataView(w.buffer).setUint32(16,4096),w[20]=s.length,w.set(s,21),
ot(w,b)}async function Ce(t,e,n,r,o=86400){let s=await Fn({p256dh:t.p256dh,auth:t.auth},JSON.stringify(e)),a=await fetch(
t.endpoint,{method:"POST",headers:{Authorization:await zn(t.endpoint,n,r),TTL:String(o),"Content-Encoding":"aes128gcm","\
Content-Type":"application/octet-stream",Urgency:"normal"},body:s});try{await a.text()}catch{}return a.status}function Y(t,e=200){return new Response(JSON.stringify(t),{status:e,headers:{"Content-Type":"application/json"}})}async function Hn(t){
let e=await ge(t.latitude,t.longitude),n={latitude:t.latitude,longitude:t.longitude,recent:e.days,hourly:e.hours,archive:[],
timezone:e.timezone};try{n.archive=await ye(t.latitude,t.longitude,y(e.today,-3*365),y(e.today,-6))}catch{}return n}var Bn=3,
Kn=[/^fcm\.googleapis\.com$/,/^(web\.push|[a-z0-9-]+\.push)\.apple\.com$/,/^updates\.push\.services\.mozilla\.com$/,/^[a-z0-9.-]+\.notify\.windows\.com$/,
/^android\.googleapis\.com$/];function Wn(t){try{let e=new URL(t);return e.protocol==="https:"&&Kn.some(n=>n.test(e.hostname))}catch{
return!1}}function Jn(t){try{let e=JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS")||"{}");if(e.default)return e.default}catch{}
return Deno.env.get("SUPABASE_ANON_KEY")||t.headers.get("apikey")||""}async function Zn(t,e){let{key:n}=t||{},r=(Deno.env.
get("SUPABASE_URL")||"").replace(/\/$/,""),o=Jn(e);if(typeof n!="string"||n.length<32)return Y({error:"forbidden"},403);
if(!r||!o)return Y({error:"function is missing SUPABASE_URL or its API key"},500);let s={apikey:o,"Content-Type":"applic\
ation/json"};o.startsWith("sb_")||(s.Authorization=`Bearer ${o}`);let a=async(i,d={})=>{let p=await fetch(`${r}/rest/v1/\
rpc/${i}`,{method:"POST",headers:s,body:JSON.stringify({k:n,...d})}),h=await p.text();if(!p.ok)throw new Error(`${i}: ${p.
status} ${h}`);return h?JSON.parse(h):null},l;try{l=await a("cron_vapid")}catch(i){if(/forbidden/.test(i.message))return Y(
{error:"forbidden"},403);throw i}if(!l||!l.publicKey||!l.privateJwk){let i=await Oe();l=await a("cron_vapid",{pub:i.publicKey,
priv:i.privateJwk})}let c=await a("cron_jobs")||[],u=[];for(let i of c){let d=i.subs||[];if(!d.length)continue;let p={...U,
...i.settings||{}},h=d.find(D=>D.tz)?.tz||"Australia/Sydney",m=gt(h),M=i.requests||[],b=M.filter(D=>D.kind==="test"),w=M.
filter(D=>D.kind==="check"),f=+m.slice(11,13),k=i.last_daily!==m.slice(0,10)&&f>=p.notifyHour&&+m.slice(14,16)%10<2,x=[],
g=null,$=null,_=async D=>{let T=0;for(let S of d)try{if(!Wn(S.endpoint)){await a("cron_drop_sub",{ep:S.endpoint}),u.push(
"dropped non-push endpoint");continue}let E=await Ce(S,D,l,S.origin||"mailto:turf-pilot@example.invalid");E===404||E===410?
await a("cron_drop_sub",{ep:S.endpoint}):E>=200&&E<300?T++:u.push(`push ${E}`)}catch(E){u.push(`push error ${E.message}`)}
return T};if(b.length&&await _({title:"Turf Pilot",body:"Notifications are working.",tag:`test-${Date.now()}`}),k||w.length)
try{let D=await a("cron_user_data",{uid:i.user_id}),T=new Set(D.notified||[]),S=Ne(D.records||[]);S.settings={...p,...S.
settings};let E=await Hn(S.settings),L=_e(S,E,gt(E.timezone||h),T),G=L&&(w.length||!T.has(L.keys[0])),V=!!G&&await _({title:L.
title,body:L.body,tag:L.keys[0]})>0;V&&x.push(...L.keys.filter(st=>!T.has(st))),G&&!V&&(g="The notification couldn't be \
delivered"),u.push(`${i.user_id}: ${G?"summary":"nothing to send"}`),k&&(!G||V||f>=p.notifyHour+Bn)&&($=m.slice(0,10))}catch(D){
g=String(D.message||D),u.push(g)}(b.length||w.length||$||g||x.length)&&await a("cron_done",{uid:i.user_id,keys:x,daily:$,
req_ids:M.map(D=>D.id),err:g})}return Y({ok:!0,users:c.length,log:u})}Deno.serve(async t=>{if(t.method!=="POST")return Y(
{error:"POST only"},405);let e={};try{e=await t.json()}catch{}try{return await Zn(e,t)}catch(n){return Y({error:String(n.
message||n)},500)}});
