// Turf Pilot send-reminders, PART 3 of 3. Paste parts 1, 2 and 3 one after another.
. Reapply now to avoid rebound growth.`):y>=r.warnPercent&&c(`primo-warn-${h.last.id}${w(h.last.zoneId??0)}`,`${m}PGR re\
apply coming up`,`${y}% of the interval used (${Math.trunc(h.gddSince)}/${Math.trunc(h.threshold)} GDD). Predicted reapp\
ly: ${D}.`),h.predicted&&h.predicted<=g(o,3)&&(d=!0)}}let A=a.activeDues(i);if(A.some(h=>h.entry.form===Bt.LIQUID&&h.date&&
h.date<=g(o,3))&&(p=!0),r.inputNotify)for(let h of A)h.date&&h.date<=o&&c(`input-${h.entry.id}${w(h.entry.zoneId??0)}`,`${m}${h.
entry.product} is due again`,`Last applied ${G.pretty(h.entry.date)} at ${k(h.entry.rate)} ${h.entry.rateUnit}. ${h.basis}\
.`);if(r.mowReminderDays>0){let h=K(i.mows);if(h){let y=mt(h.date,o);y>=r.mowReminderDays&&c(`mow-${h.id}${w(h.zoneId??0)}`,
`${m}Time to mow`,`It's been ${y} days since you mowed at ${k(h.heightMm)} mm.`)}}}if(r.inputNotify)for(let[s,i]of Xt(e))
i.status===P.OUT?c(ft(s,i),`Out of ${s.name}`,`Your logs have used up the ${s.name} in the shed. Tap Bought more on the \
product once you've restocked.`):i.status===P.LOW&&c(ft(s,i),`Running low: ${s.name}`,`${ut(Math.max(0,i.left),s.packUnit||
"kg")} left in the shed, below your warning level of ${ut(i.warnAt,s.packUnit||"kg")}.`);if(r.weatherAlerts&&a.hasWeather){
let s=a.day(g(o,1));s.src!==O.NORMAL&&(s.tMin!=null&&s.tMin<=1&&c(`frost-${s.date}`,"Frost likely tomorrow",`Forecast lo\
w of ${Math.trunc(s.tMin)}\xB0C. Keep foot and mower traffic off frosted turf until it thaws.`),s.tMax!=null&&s.tMax>=38&&
c(`heat-${s.date}`,"Heat stress day tomorrow",`Forecast high of ${Math.trunc(s.tMax)}\xB0C. Check irrigation and avoid spra\
ying in the heat of the day.`),s.rain!=null&&s.rain>=10&&d&&c(`rain-${s.date}`,"Heavy rain forecast tomorrow",`${Math.trunc(
s.rain)} mm forecast. Your PGR reapplication is due within 3 days, so consider timing it around the rain.`))}if(r.soilAlerts&&
a.hasWeather){let s=a.soilTiming(r.latitude);s&&s.active&&s.alertKey&&c(s.alertKey,s.title,s.body)}if(r.sprayAlerts&&(d||
p)){let s=re(ne(t,r,2,n));if(s){let i=d?"PGR":"your liquid application",m=s.date===o?"Today":"Tomorrow";c(`spray-${s.date}\
-${s.morning}`,`Good spray window: ${m} ${s.label}`,`Light wind (${s.maxWind!=null?Math.trunc(s.maxWind):"?"} km/h) and \
no rain expected. A good time for ${i}.`)}}return l}var _t="temperature_2m_max,temperature_2m_min,precipitation_sum,et0_\
fao_evapotranspiration",W=e=>Number(e).toFixed(4);function Et(e){let t=e.daily;if(!t)return[];let n=(r,o)=>t[r]?t[r][o]??
null:void 0;return t.time.map((r,o)=>{let a={date:r,tMax:t.temperature_2m_max[o],tMin:t.temperature_2m_min[o],rain:t.precipitation_sum[o],
et0:t.et0_fao_evapotranspiration[o]};return t.weather_code?Object.assign(a,{code:n("weather_code",o),rainProb:n("precipi\
tation_probability_max",o),wind:n("wind_speed_10m_max",o),gust:n("wind_gusts_10m_max",o),windDir:n("wind_direction_10m_d\
ominant",o)}):t.wind_speed_10m_max&&Object.assign(a,{wind:n("wind_speed_10m_max",o),windDir:n("wind_direction_10m_domina\
nt",o)}),a})}var oe="weather_code,precipitation_probability_max,wind_speed_10m_max,wind_gusts_10m_max,wind_direction_10m\
_dominant";async function Tt(e){let t=await fetch(e);if(!t.ok)throw new Error(`Weather service error ${t.status}`);return t.
json()}async function Nt(e,t){let n=await Tt(`https://api.open-meteo.com/v1/forecast?latitude=${W(e)}&longitude=${W(t)}&\
daily=${_t},${oe}&hourly=soil_temperature_6cm,temperature_2m,relative_humidity_2m,wind_speed_10m,wind_gusts_10m,precipit\
ation_probability,precipitation&wind_speed_unit=kmh&current=temperature_2m&past_days=92&forecast_days=16&timezone=auto`),
r=Et(n),o=new Map,a=[],l=n.hourly||{time:[]},c=(n.current&&n.current.time?n.current.time:j(n.timezone)).slice(0,10),d=g(
c,-1),p=g(c,15);l.time.forEach((f,s)=>{let i=l.soil_temperature_6cm[s];if(i!=null){let w=f.slice(0,10);o.has(w)||o.set(w,
[]),o.get(w).push(i)}let m=f.slice(0,10);m>=d&&m<=p&&a.push({time:f,temp:l.temperature_2m[s],rh:l.relative_humidity_2m[s],
wind:l.wind_speed_10m[s],gust:l.wind_gusts_10m[s],rainProb:l.precipitation_probability[s],rain:l.precipitation[s]})});for(let f of r){
let s=o.get(f.date);s&&s.length>=12&&(f.soil=s.reduce((i,m)=>i+m,0)/s.length)}return{days:r,currentTemp:n.current?n.current.
temperature_2m:null,hours:a,timezone:n.timezone,today:c}}var ae="wind_speed_10m_max,wind_direction_10m_dominant";async function Ct(e,t,n,r){let o=await Tt(`https://archive-api.open-meteo.com/v1/archive?latitude=${W(e)}&longitude=${W(
t)}&start_date=${n}&end_date=${r}&daily=${_t},${ae}&wind_speed_unit=kmh&timezone=auto`);return Et(o).filter(a=>a.tMax!=null&&
a.tMin!=null)}var Rt={zone:"zones",product:"products",primo:"primo",mow:"mows",input:"inputs",water:"water"};function vt(e){let t=Mt();for(let n of e)n.deleted||(n.kind==="settings"?t.settings={...L,...n.data}:Rt[n.kind]&&t[Rt[n.
kind]].push(n.data));return t}var N=new TextEncoder;function J(e){let t=e instanceof Uint8Array?e:new Uint8Array(e),n="";for(let r of t)n+=String.fromCharCode(
r);return btoa(n).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")}function Ot(e){for(e=e.replace(/-/g,"+").replace(
/_/g,"/");e.length%4;)e+="=";let t=atob(e),n=new Uint8Array(t.length);for(let r=0;r<t.length;r++)n[r]=t.charCodeAt(r);return n}
var U=(...e)=>{let t=e.reduce((o,a)=>o+a.length,0),n=new Uint8Array(t),r=0;for(let o of e)n.set(o,r),r+=o.length;return n};
async function I(e,t){let n=await crypto.subtle.importKey("raw",e,{name:"HMAC",hash:"SHA-256"},!1,["sign"]);return new Uint8Array(
await crypto.subtle.sign("HMAC",n,t))}async function Gt(){let e=await crypto.subtle.generateKey({name:"ECDSA",namedCurve:"\
P-256"},!0,["sign","verify"]),t=new Uint8Array(await crypto.subtle.exportKey("raw",e.publicKey)),n=await crypto.subtle.exportKey(
"jwk",e.privateKey);return{publicKey:J(t),privateJwk:JSON.stringify({kty:n.kty,crv:n.crv,x:n.x,y:n.y,d:n.d})}}async function se(e,t,n){
let r=new URL(e).origin,o=J(N.encode(JSON.stringify({typ:"JWT",alg:"ES256"}))),a=J(N.encode(JSON.stringify({aud:r,exp:Math.
floor(Date.now()/1e3)+12*3600,sub:n}))),l=await crypto.subtle.importKey("jwk",{...JSON.parse(t.privateJwk),ext:!0},{name:"\
ECDSA",namedCurve:"P-256"},!1,["sign"]),u=new Uint8Array(await crypto.subtle.sign({name:"ECDSA",hash:"SHA-256"},l,N.encode(
`${o}.${a}`)));return`vapid t=${o}.${a}.${J(u)}, k=${t.publicKey}`}async function ie(e,t){let n=Ot(e.p256dh),r=Ot(e.auth),
o=await crypto.subtle.generateKey({name:"ECDH",namedCurve:"P-256"},!0,["deriveBits"]),a=new Uint8Array(await crypto.subtle.
exportKey("raw",o.publicKey)),l=await crypto.subtle.importKey("raw",n,{name:"ECDH",namedCurve:"P-256"},!1,[]),u=new Uint8Array(
await crypto.subtle.deriveBits({name:"ECDH",public:l},o.privateKey,256)),c=await I(r,u),d=(await I(c,U(N.encode("WebPush\
: info\0"),n,a,new Uint8Array([1])))).slice(0,32),p=crypto.getRandomValues(new Uint8Array(16)),f=await I(p,d),s=(await I(
f,U(N.encode("Content-Encoding: aes128gcm\0"),new Uint8Array([1])))).slice(0,16),i=(await I(f,U(N.encode("Content-Encodi\
ng: nonce\0"),new Uint8Array([1])))).slice(0,12),m=await crypto.subtle.importKey("raw",s,"AES-GCM",!1,["encrypt"]),w=U(typeof t==
"string"?N.encode(t):t,new Uint8Array([2])),A=new Uint8Array(await crypto.subtle.encrypt({name:"AES-GCM",iv:i},m,w)),h=new Uint8Array(
21+a.length);return h.set(p,0),new DataView(h.buffer).setUint32(16,4096),h[20]=a.length,h.set(a,21),U(h,A)}async function Pt(e,t,n,r,o=86400){
let a=await ie({p256dh:e.p256dh,auth:e.auth},JSON.stringify(t)),l=await fetch(e.endpoint,{method:"POST",headers:{Authorization:await se(
e.endpoint,n,r),TTL:String(o),"Content-Encoding":"aes128gcm","Content-Type":"application/octet-stream",Urgency:"normal"},
body:a});try{await l.text()}catch{}return l.status}function v(e,t=200){return new Response(JSON.stringify(e),{status:t,headers:{"Content-Type":"application/json"}})}async function le(e){
let t=await Nt(e.latitude,e.longitude),n={latitude:e.latitude,longitude:e.longitude,recent:t.days,hourly:t.hours,archive:[],
timezone:t.timezone};try{n.archive=await Ct(e.latitude,e.longitude,g(t.today,-3*365),g(t.today,-6))}catch{}return n}var ce=[
/^fcm\.googleapis\.com$/,/^(web\.push|[a-z0-9-]+\.push)\.apple\.com$/,/^updates\.push\.services\.mozilla\.com$/,/^[a-z0-9.-]+\.notify\.windows\.com$/,
/^android\.googleapis\.com$/];function ue(e){try{let t=new URL(e);return t.protocol==="https:"&&ce.some(n=>n.test(t.hostname))}catch{
return!1}}function de(e){try{let t=JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS")||"{}");if(t.default)return t.default}catch{}
return Deno.env.get("SUPABASE_ANON_KEY")||e.headers.get("apikey")||""}async function pe(e,t){let{key:n}=e||{},r=(Deno.env.
get("SUPABASE_URL")||"").replace(/\/$/,""),o=de(t);if(typeof n!="string"||n.length<32)return v({error:"forbidden"},403);
if(!r||!o)return v({error:"function is missing SUPABASE_URL or its API key"},500);let a={apikey:o,"Content-Type":"applic\
ation/json"};o.startsWith("sb_")||(a.Authorization=`Bearer ${o}`);let l=async(p,f={})=>{let s=await fetch(`${r}/rest/v1/\
rpc/${p}`,{method:"POST",headers:a,body:JSON.stringify({k:n,...f})}),i=await s.text();if(!s.ok)throw new Error(`${p}: ${s.
status} ${i}`);return i?JSON.parse(i):null},u;try{u=await l("cron_vapid")}catch(p){if(/forbidden/.test(p.message))return v(
{error:"forbidden"},403);throw p}if(!u||!u.publicKey||!u.privateJwk){let p=await Gt();u=await l("cron_vapid",{pub:p.publicKey,
priv:p.privateJwk})}let c=await l("cron_jobs")||[],d=[];for(let p of c){let f=p.subs||[];if(!f.length)continue;let s={...L,
...p.settings||{}},i=f.find(x=>x.tz)?.tz||"Australia/Sydney",m=j(i),w=p.requests||[],A=w.filter(x=>x.kind==="test"),h=w.
filter(x=>x.kind==="check"),y=p.last_daily!==m.slice(0,10)&&+m.slice(11,13)>=s.notifyHour,D=[],M=null,b=null,E=async x=>{
let T=0;for(let _ of f){if(!ue(_.endpoint)){await l("cron_drop_sub",{ep:_.endpoint}),d.push("dropped non-push endpoint");
continue}try{let $=await Pt(_,x,u,_.origin||"mailto:turf-pilot@example.invalid");$===404||$===410?await l("cron_drop_sub",
{ep:_.endpoint}):$>=200&&$<300?T++:d.push(`push ${$}`)}catch($){d.push(`push error ${$.message}`)}}return T};if(A.length&&
await E({title:"Turf Pilot",body:"Notifications are working.",tag:`test-${Date.now()}`}),y||h.length)try{let x=await l("\
cron_user_data",{uid:p.user_id}),T=vt(x.records||[]);T.settings={...s,...T.settings};let _=await le(T.settings),$=j(_.timezone||
i),Lt=new Set(x.notified||[]),rt=kt(T,_,$).filter(C=>!Lt.has(C.key));for(let C of rt)await E({title:C.title,body:C.body,
tag:C.key})>0&&D.push(C.key);y&&(b=m.slice(0,10)),d.push(`${p.user_id}: ${rt.length} reminder(s)`)}catch(x){M=String(x.message||
x),d.push(M)}(A.length||h.length||b||M||D.length)&&await l("cron_done",{uid:p.user_id,keys:D,daily:b,req_ids:w.map(x=>x.
id),err:M})}return v({ok:!0,users:c.length,log:d})}Deno.serve(async e=>{if(e.method!=="POST")return v({error:"POST only"},
405);let t={};try{t=await e.json()}catch{}try{return await pe(t,e)}catch(n){return v({error:String(n.message||n)},500)}});
