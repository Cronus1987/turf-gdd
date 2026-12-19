// Turf Pilot send-reminders, PART 3 of 3. Paste parts 1, 2 and 3 one after another.
if(r.soilAlerts&&a.hasWeather){let i=a.soilTiming(r.latitude);i&&i.active&&i.alertKey&&p(i.alertKey,i.title,i.body)}if(r.
sprayAlerts&&(h||c)){let i=Pt(Lt(e,r,2,n));if(i){let f=h?"PGR":"your liquid application",m=i.date===o?"Today":"Tomorrow";
p(`spray-${i.date}-${i.morning}`,`Good spray window: ${m} ${i.label}`,`Light wind (${i.maxWind!=null?Math.trunc(i.maxWind):
"?"} km/h) and no rain expected. A good time for ${f}.`)}}return s}var dt="temperature_2m_max,temperature_2m_min,precipi\
tation_sum,et0_fao_evapotranspiration",B=t=>Number(t).toFixed(4);function pt(t){let e=t.daily;if(!e)return[];let n=(r,o)=>e[r]?
e[r][o]??null:void 0;return e.time.map((r,o)=>{let a={date:r,tMax:e.temperature_2m_max[o],tMin:e.temperature_2m_min[o],rain:e.
precipitation_sum[o],et0:e.et0_fao_evapotranspiration[o]};return e.weather_code&&Object.assign(a,{code:n("weather_code",
o),rainProb:n("precipitation_probability_max",o),wind:n("wind_speed_10m_max",o),gust:n("wind_gusts_10m_max",o),windDir:n(
"wind_direction_10m_dominant",o)}),a})}var Ut="weather_code,precipitation_probability_max,wind_speed_10m_max,wind_gusts_\
10m_max,wind_direction_10m_dominant";async function ht(t){let e=await fetch(t);if(!e.ok)throw new Error(`Weather service\
 error ${e.status}`);return e.json()}async function ft(t,e){let n=await ht(`https://api.open-meteo.com/v1/forecast?latit\
ude=${B(t)}&longitude=${B(e)}&daily=${dt},${Ut}&hourly=soil_temperature_6cm,temperature_2m,relative_humidity_2m,wind_spe\
ed_10m,wind_gusts_10m,precipitation_probability,precipitation&wind_speed_unit=kmh&current=temperature_2m&past_days=92&fo\
recast_days=16&timezone=auto`),r=pt(n),o=new Map,a=[],s=n.hourly||{time:[]},p=(n.current&&n.current.time?n.current.time:
K(n.timezone)).slice(0,10),h=w(p,-1),c=w(p,15);s.time.forEach((l,i)=>{let f=s.soil_temperature_6cm[i];if(f!=null){let g=l.
slice(0,10);o.has(g)||o.set(g,[]),o.get(g).push(f)}let m=l.slice(0,10);m>=h&&m<=c&&a.push({time:l,temp:s.temperature_2m[i],
rh:s.relative_humidity_2m[i],wind:s.wind_speed_10m[i],gust:s.wind_gusts_10m[i],rainProb:s.precipitation_probability[i],rain:s.
precipitation[i]})});for(let l of r){let i=o.get(l.date);i&&i.length>=12&&(l.soil=i.reduce((f,m)=>f+m,0)/i.length)}return{
days:r,currentTemp:n.current?n.current.temperature_2m:null,hours:a,timezone:n.timezone,today:p}}async function mt(t,e,n,r){
let o=await ht(`https://archive-api.open-meteo.com/v1/archive?latitude=${B(t)}&longitude=${B(e)}&start_date=${n}&end_dat\
e=${r}&daily=${dt}&timezone=auto`);return pt(o).filter(a=>a.tMax!=null&&a.tMin!=null)}var yt={zone:"zones",product:"products",primo:"primo",mow:"mows",input:"inputs",water:"water"};function gt(t){let e=st();for(let n of t)n.deleted||(n.kind==="settings"?e.settings={...O,...n.data}:yt[n.kind]&&e[yt[n.
kind]].push(n.data));return e}var T=new TextEncoder;function z(t){let e=t instanceof Uint8Array?t:new Uint8Array(t),n="";for(let r of e)n+=String.fromCharCode(
r);return btoa(n).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")}function wt(t){for(t=t.replace(/-/g,"+").replace(
/_/g,"/");t.length%4;)t+="=";let e=atob(t),n=new Uint8Array(e.length);for(let r=0;r<e.length;r++)n[r]=e.charCodeAt(r);return n}
var L=(...t)=>{let e=t.reduce((o,a)=>o+a.length,0),n=new Uint8Array(e),r=0;for(let o of t)n.set(o,r),r+=o.length;return n};
async function P(t,e){let n=await crypto.subtle.importKey("raw",t,{name:"HMAC",hash:"SHA-256"},!1,["sign"]);return new Uint8Array(
await crypto.subtle.sign("HMAC",n,e))}async function Mt(){let t=await crypto.subtle.generateKey({name:"ECDSA",namedCurve:"\
P-256"},!0,["sign","verify"]),e=new Uint8Array(await crypto.subtle.exportKey("raw",t.publicKey)),n=await crypto.subtle.exportKey(
"jwk",t.privateKey);return{publicKey:z(e),privateJwk:JSON.stringify({kty:n.kty,crv:n.crv,x:n.x,y:n.y,d:n.d})}}async function Ft(t,e,n){
let r=new URL(t).origin,o=z(T.encode(JSON.stringify({typ:"JWT",alg:"ES256"}))),a=z(T.encode(JSON.stringify({aud:r,exp:Math.
floor(Date.now()/1e3)+12*3600,sub:n}))),s=await crypto.subtle.importKey("jwk",{...JSON.parse(e.privateJwk),ext:!0},{name:"\
ECDSA",namedCurve:"P-256"},!1,["sign"]),d=new Uint8Array(await crypto.subtle.sign({name:"ECDSA",hash:"SHA-256"},s,T.encode(
`${o}.${a}`)));return`vapid t=${o}.${a}.${z(d)}, k=${e.publicKey}`}async function It(t,e){let n=wt(t.p256dh),r=wt(t.auth),
o=await crypto.subtle.generateKey({name:"ECDH",namedCurve:"P-256"},!0,["deriveBits"]),a=new Uint8Array(await crypto.subtle.
exportKey("raw",o.publicKey)),s=await crypto.subtle.importKey("raw",n,{name:"ECDH",namedCurve:"P-256"},!1,[]),d=new Uint8Array(
await crypto.subtle.deriveBits({name:"ECDH",public:s},o.privateKey,256)),p=await P(r,d),h=(await P(p,L(T.encode("WebPush\
: info\0"),n,a,new Uint8Array([1])))).slice(0,32),c=crypto.getRandomValues(new Uint8Array(16)),l=await P(c,h),i=(await P(
l,L(T.encode("Content-Encoding: aes128gcm\0"),new Uint8Array([1])))).slice(0,16),f=(await P(l,L(T.encode("Content-Encodi\
ng: nonce\0"),new Uint8Array([1])))).slice(0,12),m=await crypto.subtle.importKey("raw",i,"AES-GCM",!1,["encrypt"]),g=L(typeof e==
"string"?T.encode(e):e,new Uint8Array([2])),D=new Uint8Array(await crypto.subtle.encrypt({name:"AES-GCM",iv:f},m,g)),u=new Uint8Array(
21+a.length);return u.set(c,0),new DataView(u.buffer).setUint32(16,4096),u[20]=a.length,u.set(a,21),L(u,D)}async function bt(t,e,n,r,o=86400){
let a=await It({p256dh:t.p256dh,auth:t.auth},JSON.stringify(e)),s=await fetch(t.endpoint,{method:"POST",headers:{Authorization:await Ft(
t.endpoint,n,r),TTL:String(o),"Content-Encoding":"aes128gcm","Content-Type":"application/octet-stream",Urgency:"normal"},
body:a});try{await s.text()}catch{}return s.status}function R(t,e=200){return new Response(JSON.stringify(t),{status:e,headers:{"Content-Type":"application/json"}})}async function Bt(t){
let e=await ft(t.latitude,t.longitude),n={latitude:t.latitude,longitude:t.longitude,recent:e.days,hourly:e.hours,archive:[],
timezone:e.timezone};try{n.archive=await mt(t.latitude,t.longitude,w(e.today,-3*365),w(e.today,-6))}catch{}return n}var Kt=[
/^fcm\.googleapis\.com$/,/^(web\.push|[a-z0-9-]+\.push)\.apple\.com$/,/^updates\.push\.services\.mozilla\.com$/,/^[a-z0-9.-]+\.notify\.windows\.com$/,
/^android\.googleapis\.com$/];function zt(t){try{let e=new URL(t);return e.protocol==="https:"&&Kt.some(n=>n.test(e.hostname))}catch{
return!1}}function jt(t){try{let e=JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS")||"{}");if(e.default)return e.default}catch{}
return Deno.env.get("SUPABASE_ANON_KEY")||t.headers.get("apikey")||""}async function Wt(t,e){let{key:n}=t||{},r=(Deno.env.
get("SUPABASE_URL")||"").replace(/\/$/,""),o=jt(e);if(typeof n!="string"||n.length<32)return R({error:"forbidden"},403);
if(!r||!o)return R({error:"function is missing SUPABASE_URL or its API key"},500);let a={apikey:o,"Content-Type":"applic\
ation/json"};o.startsWith("sb_")||(a.Authorization=`Bearer ${o}`);let s=async(c,l={})=>{let i=await fetch(`${r}/rest/v1/\
rpc/${c}`,{method:"POST",headers:a,body:JSON.stringify({k:n,...l})}),f=await i.text();if(!i.ok)throw new Error(`${c}: ${i.
status} ${f}`);return f?JSON.parse(f):null},d;try{d=await s("cron_vapid")}catch(c){if(/forbidden/.test(c.message))return R(
{error:"forbidden"},403);throw c}if(!d||!d.publicKey||!d.privateJwk){let c=await Mt();d=await s("cron_vapid",{pub:c.publicKey,
priv:c.privateJwk})}let p=await s("cron_jobs")||[],h=[];for(let c of p){let l=c.subs||[];if(!l.length)continue;let i={...O,
...c.settings||{}},f=l.find(b=>b.tz)?.tz||"Australia/Sydney",m=K(f),g=c.requests||[],D=g.filter(b=>b.kind==="test"),u=g.
filter(b=>b.kind==="check"),y=c.last_daily!==m.slice(0,10)&&+m.slice(11,13)>=i.notifyHour,A=[],_=null,M=null,E=async b=>{
let N=0;for(let $ of l){if(!zt($.endpoint)){await s("cron_drop_sub",{ep:$.endpoint}),h.push("dropped non-push endpoint");
continue}try{let S=await bt($,b,d,$.origin||"mailto:turf-pilot@example.invalid");S===404||S===410?await s("cron_drop_sub",
{ep:$.endpoint}):S>=200&&S<300?N++:h.push(`push ${S}`)}catch(S){h.push(`push error ${S.message}`)}}return N};if(D.length&&
await E({title:"Turf Pilot",body:"Notifications are working.",tag:`test-${Date.now()}`}),y||u.length)try{let b=await s("\
cron_user_data",{uid:c.user_id}),N=gt(b.records||[]);N.settings={...i,...N.settings};let $=await Bt(N.settings),S=K($.timezone||
f),xt=new Set(b.notified||[]),Z=ut(N,$,S).filter(v=>!xt.has(v.key));for(let v of Z)await E({title:v.title,body:v.body,tag:v.
key})>0&&A.push(v.key);y&&(M=m.slice(0,10)),h.push(`${c.user_id}: ${Z.length} reminder(s)`)}catch(b){_=String(b.message||
b),h.push(_)}(D.length||u.length||M||_||A.length)&&await s("cron_done",{uid:c.user_id,keys:A,daily:M,req_ids:g.map(b=>b.
id),err:_})}return R({ok:!0,users:p.length,log:h})}Deno.serve(async t=>{if(t.method!=="POST")return R({error:"POST only"},
405);let e={};try{e=await t.json()}catch{}try{return await Wt(e,t)}catch(n){return R({error:String(n.message||n)},500)}});
