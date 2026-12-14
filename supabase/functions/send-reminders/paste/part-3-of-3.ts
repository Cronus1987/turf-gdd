// Turf Pilot send-reminders, PART 3 of 3. Paste parts 1, 2 and 3 one after another.
id}${w(c.zoneId??0)}`,`${f}Time to mow`,`It's been ${m} days since you mowed at ${E(c.heightMm)} mm.`)}}}if(r.weatherAlerts&&
o.hasWeather){let i=o.day(g(a,1));i.src!==R.NORMAL&&(i.tMin!=null&&i.tMin<=1&&u(`frost-${i.date}`,"Frost likely tomorrow",
`Forecast low of ${Math.trunc(i.tMin)}\xB0C. Keep foot and mower traffic off frosted couch until it thaws.`),i.tMax!=null&&
i.tMax>=38&&u(`heat-${i.date}`,"Heat stress day tomorrow",`Forecast high of ${Math.trunc(i.tMax)}\xB0C. Check irrigation an\
d avoid spraying in the heat of the day.`),i.rain!=null&&i.rain>=10&&d&&u(`rain-${i.date}`,"Heavy rain forecast tomorrow",
`${Math.trunc(i.rain)} mm forecast. Your PGR reapplication is due within 3 days, so consider timing it around the rain.`))}
if(r.soilAlerts&&o.hasWeather){let i=o.soilTiming(r.latitude);i&&i.active&&i.alertKey&&u(i.alertKey,i.title,i.body)}if(r.
sprayAlerts&&(d||p)){let i=Lt(Ot(e,r,2,n));if(i){let y=d?"PGR":"your liquid application",f=i.date===a?"Today":"Tomorrow";
u(`spray-${i.date}-${i.morning}`,`Good spray window: ${f} ${i.label}`,`Light wind (${i.maxWind!=null?Math.trunc(i.maxWind):
"?"} km/h) and no rain expected. A good time for ${y}.`)}}return s}var ut="temperature_2m_max,temperature_2m_min,precipi\
tation_sum,et0_fao_evapotranspiration",F=t=>Number(t).toFixed(4);function dt(t){let e=t.daily;return e?e.time.map((n,r)=>({
date:n,tMax:e.temperature_2m_max[r],tMin:e.temperature_2m_min[r],rain:e.precipitation_sum[r],et0:e.et0_fao_evapotranspiration[r]})):
[]}async function pt(t){let e=await fetch(t);if(!e.ok)throw new Error(`Weather service error ${e.status}`);return e.json()}
async function ht(t,e){let n=await pt(`https://api.open-meteo.com/v1/forecast?latitude=${F(t)}&longitude=${F(e)}&daily=${ut}\
&hourly=soil_temperature_6cm,temperature_2m,relative_humidity_2m,wind_speed_10m,wind_gusts_10m,precipitation_probability\
,precipitation&wind_speed_unit=kmh&current=temperature_2m&past_days=92&forecast_days=16&timezone=auto`),r=dt(n),a=new Map,
o=[],s=n.hourly||{time:[]},u=(n.current&&n.current.time?n.current.time:I(n.timezone)).slice(0,10),d=g(u,-1),p=g(u,8);s.time.
forEach((l,i)=>{let y=s.soil_temperature_6cm[i];if(y!=null){let w=l.slice(0,10);a.has(w)||a.set(w,[]),a.get(w).push(y)}let f=l.
slice(0,10);f>=d&&f<=p&&o.push({time:l,temp:s.temperature_2m[i],rh:s.relative_humidity_2m[i],wind:s.wind_speed_10m[i],gust:s.
wind_gusts_10m[i],rainProb:s.precipitation_probability[i],rain:s.precipitation[i]})});for(let l of r){let i=a.get(l.date);
i&&i.length>=12&&(l.soil=i.reduce((y,f)=>y+f,0)/i.length)}return{days:r,currentTemp:n.current?n.current.temperature_2m:null,
hours:o,timezone:n.timezone,today:u}}async function yt(t,e,n,r){let a=await pt(`https://archive-api.open-meteo.com/v1/ar\
chive?latitude=${F(t)}&longitude=${F(e)}&start_date=${n}&end_date=${r}&daily=${ut}&timezone=auto`);return dt(a).filter(o=>o.
tMax!=null&&o.tMin!=null)}var ft={zone:"zones",product:"products",primo:"primo",mow:"mows",input:"inputs",water:"water"};function mt(t){let e=it();for(let n of t)n.deleted||(n.kind==="settings"?e.settings={...C,...n.data}:ft[n.kind]&&e[ft[n.
kind]].push(n.data));return e}var k=new TextEncoder;function K(t){let e=t instanceof Uint8Array?t:new Uint8Array(t),n="";for(let r of e)n+=String.fromCharCode(
r);return btoa(n).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")}function gt(t){for(t=t.replace(/-/g,"+").replace(
/_/g,"/");t.length%4;)t+="=";let e=atob(t),n=new Uint8Array(e.length);for(let r=0;r<e.length;r++)n[r]=e.charCodeAt(r);return n}
var G=(...t)=>{let e=t.reduce((a,o)=>a+o.length,0),n=new Uint8Array(e),r=0;for(let a of t)n.set(a,r),r+=a.length;return n};
async function O(t,e){let n=await crypto.subtle.importKey("raw",t,{name:"HMAC",hash:"SHA-256"},!1,["sign"]);return new Uint8Array(
await crypto.subtle.sign("HMAC",n,e))}async function wt(){let t=await crypto.subtle.generateKey({name:"ECDSA",namedCurve:"\
P-256"},!0,["sign","verify"]),e=new Uint8Array(await crypto.subtle.exportKey("raw",t.publicKey)),n=await crypto.subtle.exportKey(
"jwk",t.privateKey);return{publicKey:K(e),privateJwk:JSON.stringify({kty:n.kty,crv:n.crv,x:n.x,y:n.y,d:n.d})}}async function Ut(t,e,n){
let r=new URL(t).origin,a=K(k.encode(JSON.stringify({typ:"JWT",alg:"ES256"}))),o=K(k.encode(JSON.stringify({aud:r,exp:Math.
floor(Date.now()/1e3)+12*3600,sub:n}))),s=await crypto.subtle.importKey("jwk",{...JSON.parse(e.privateJwk),ext:!0},{name:"\
ECDSA",namedCurve:"P-256"},!1,["sign"]),h=new Uint8Array(await crypto.subtle.sign({name:"ECDSA",hash:"SHA-256"},s,k.encode(
`${a}.${o}`)));return`vapid t=${a}.${o}.${K(h)}, k=${e.publicKey}`}async function Pt(t,e){let n=gt(t.p256dh),r=gt(t.auth),
a=await crypto.subtle.generateKey({name:"ECDH",namedCurve:"P-256"},!0,["deriveBits"]),o=new Uint8Array(await crypto.subtle.
exportKey("raw",a.publicKey)),s=await crypto.subtle.importKey("raw",n,{name:"ECDH",namedCurve:"P-256"},!1,[]),h=new Uint8Array(
await crypto.subtle.deriveBits({name:"ECDH",public:s},a.privateKey,256)),u=await O(r,h),d=(await O(u,G(k.encode("WebPush\
: info\0"),n,o,new Uint8Array([1])))).slice(0,32),p=crypto.getRandomValues(new Uint8Array(16)),l=await O(p,d),i=(await O(
l,G(k.encode("Content-Encoding: aes128gcm\0"),new Uint8Array([1])))).slice(0,16),y=(await O(l,G(k.encode("Content-Encodi\
ng: nonce\0"),new Uint8Array([1])))).slice(0,12),f=await crypto.subtle.importKey("raw",i,"AES-GCM",!1,["encrypt"]),w=G(typeof e==
"string"?k.encode(e):e,new Uint8Array([2])),D=new Uint8Array(await crypto.subtle.encrypt({name:"AES-GCM",iv:y},f,w)),c=new Uint8Array(
21+o.length);return c.set(p,0),new DataView(c.buffer).setUint32(16,4096),c[20]=o.length,c.set(o,21),G(c,D)}async function Mt(t,e,n,r,a=86400){
let o=await Pt({p256dh:t.p256dh,auth:t.auth},JSON.stringify(e)),s=await fetch(t.endpoint,{method:"POST",headers:{Authorization:await Ut(
t.endpoint,n,r),TTL:String(a),"Content-Encoding":"aes128gcm","Content-Type":"application/octet-stream",Urgency:"normal"},
body:o});try{await s.text()}catch{}return s.status}function q(t,e=200){return new Response(JSON.stringify(t),{status:e,headers:{"Content-Type":"application/json"}})}async function Ft(t){
let e=await ht(t.latitude,t.longitude),n={latitude:t.latitude,longitude:t.longitude,recent:e.days,hourly:e.hours,archive:[],
timezone:e.timezone};try{n.archive=await yt(t.latitude,t.longitude,g(e.today,-3*365),g(e.today,-6))}catch{}return n}async function It(t){
let{key:e,url:n,apikey:r}=t||{};if(!e||!n||!r)return q({error:"missing key/url/apikey"},400);let a={apikey:r,"Content-Ty\
pe":"application/json"};r.startsWith("sb_")||(a.Authorization=`Bearer ${r}`);let o=async(d,p={})=>{let l=await fetch(`${n}\
/rest/v1/rpc/${d}`,{method:"POST",headers:a,body:JSON.stringify({k:e,...p})}),i=await l.text();if(!l.ok)throw new Error(
`${d}: ${l.status} ${i}`);return i?JSON.parse(i):null},s=await o("cron_vapid");if(!s||!s.publicKey||!s.privateJwk){let d=await wt();
s=await o("cron_vapid",{pub:d.publicKey,priv:d.privateJwk})}let h=await o("cron_jobs")||[],u=[];for(let d of h){let p=d.
subs||[];if(!p.length)continue;let l={...C,...d.settings||{}},i=p.find(b=>b.tz)?.tz||"Australia/Sydney",y=I(i),f=d.requests||
[],w=f.filter(b=>b.kind==="test"),D=f.filter(b=>b.kind==="check"),c=d.last_daily!==y.slice(0,10)&&+y.slice(11,13)>=l.notifyHour,
m=[],A=null,N=null,M=async b=>{let $=0;for(let T of p)try{let S=await Mt(T,b,s,T.origin||"mailto:turf-pilot@example.inva\
lid");S===404||S===410?await o("cron_drop_sub",{ep:T.endpoint}):S>=200&&S<300?$++:u.push(`push ${S}`)}catch(S){u.push(`p\
ush error ${S.message}`)}return $};if(w.length&&await M({title:"Turf Pilot",body:"Notifications are working.",tag:`test-${Date.
now()}`}),c||D.length)try{let b=await o("cron_user_data",{uid:d.user_id}),$=mt(b.records||[]);$.settings={...l,...$.settings};
let T=await Ft($.settings),S=I(T.timezone||i),bt=new Set(b.notified||[]),Z=ct($,T,S).filter(_=>!bt.has(_.key));for(let _ of Z)
await M({title:_.title,body:_.body,tag:_.key})>0&&m.push(_.key);c&&(N=y.slice(0,10)),u.push(`${d.user_id}: ${Z.length} r\
eminder(s)`)}catch(b){A=String(b.message||b),u.push(A)}(w.length||D.length||N||A||m.length)&&await o("cron_done",{uid:d.
user_id,keys:m,daily:N,req_ids:f.map(b=>b.id),err:A})}return q({ok:!0,users:h.length,log:u})}Deno.serve(async t=>{let e={};
try{e=await t.json()}catch{}try{return await It(e)}catch(n){return q({error:String(n.message||n)},500)}});
