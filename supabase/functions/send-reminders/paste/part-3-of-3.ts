// Turf Pilot send-reminders, PART 3 of 3. Paste parts 1, 2 and 3 one after another.
M,0)/p.length,c=y=>{let M=n.get(y),b=r.get(y)||{};return M&&M.wetHrs>=10||(b.rain||0)>=5},m=l.rain||0,g=`Soil ${s.toFixed(
1)}\xB0C, ${u} h above 90% humidity${m>=1?`, ${R(m)} mm rain`:""}`;if(s<10||s>21)return{level:A.LOW,why:`${g}: soil ${s<
10?"too cold":"too warm"} for large patch`};let x=c(t),f=c(w(t,-1));return x&&f?{level:A.HIGH,why:g}:x||f||u>=6?{level:A.
MODERATE,why:g}:{level:A.LOW,why:g}}return i}function qt(e){let t=e.settings,r=nt(e)?j(e).map(i=>pt(t,i)):[t],o=r.some(i=>z(
i)),a=r.some(i=>!z(i)),l=String(t.diseaseOff||"").split(",");return Jt.filter(i=>!l.includes(i.id)&&(i.grass==="all"||(i.
grass==="cool"?o:a)))}function Qt(e,t,n,r=5,o=3){let a=Vt(t),l=new Map((t&&t.recent||[]).map(i=>[i.date,i]));return qt(e).
map(i=>{let d=[];for(let h=-o;h<=r;h++){let u=w(n,h);d.push({date:u,...Yt(i.id,u,a,l,e.settings)})}return{disease:i,days:d}})}
function Xt(e,t,n){let r=[];for(let{disease:o,days:a}of Qt(e,t,n,3,7)){let l=a.findIndex(u=>u.date>=n&&u.level===A.HIGH);
if(l<0)continue;let i=l;for(;i>0&&a[i-1].level===A.HIGH;)i--;let d=a[l],h=d.date===n?"today":d.date===w(n,1)?"tomorrow":
`from ${G.pretty(d.date)}`;r.push({key:`disease-${o.id}-${a[i].date}`,title:`${o.name} risk high ${h}`,body:`${d.why}. ${o.
todo[0]}`})}return r}function gt(e,t,n){let r=e.settings,o=n.slice(0,10),a=new tt(t,r,o),l=[],i=new Set,d=(s,c,m)=>{i.has(
s)||(i.add(s),l.push({key:s,title:c,body:m}))},h=!1,u=!1,p=nt(e);for(let s of j(e)){let c=Rt(e,s),m=p?`${s.name}: `:"",g=f=>p&&
f===et?"":p?`-z${s.id}`:"";if(r.primoNotify){let f=a.cycle(c);if(f.last){let y=Math.trunc(f.fraction*100),M=f.predicted?
G.pretty(f.predicted):"soon";f.fraction>=1?d(`primo-due-${f.last.id}${g(f.last.zoneId??0)}`,`${m}Time to reapply PGR`,`${Math.
trunc(f.gddSince)} of ${Math.trunc(f.threshold)} GDD since ${G.pretty(f.last.date)}. Reapply now to avoid rebound growth\
.`):y>=r.warnPercent&&d(`primo-warn-${f.last.id}${g(f.last.zoneId??0)}`,`${m}PGR reapply coming up`,`${y}% of the interv\
al used (${Math.trunc(f.gddSince)}/${Math.trunc(f.threshold)} GDD). Predicted reapply: ${M}.`),f.predicted&&f.predicted<=
w(o,3)&&(h=!0)}}let x=a.activeDues(c);if(x.some(f=>f.entry.form===Tt.LIQUID&&f.date&&f.date<=w(o,3))&&(u=!0),r.inputNotify)
for(let f of x)f.date&&f.date<=o&&d(`input-${f.entry.id}${g(f.entry.zoneId??0)}`,`${m}${f.entry.product} is due again`,`\
Last applied ${G.pretty(f.entry.date)} at ${C(f.entry.rate)} ${f.entry.rateUnit}. ${f.basis}.`);if(r.mowReminderDays>0){
let f=B(c.mows);if(f){let y=ut(f.date,o);y>=r.mowReminderDays&&d(`mow-${f.id}${g(f.zoneId??0)}`,`${m}Time to mow`,`It's \
been ${y} days since you mowed at ${C(f.heightMm)} mm.`)}}}if(r.weatherAlerts&&a.hasWeather){let s=a.day(w(o,1));s.src!==
L.NORMAL&&(s.tMin!=null&&s.tMin<=1&&d(`frost-${s.date}`,"Frost likely tomorrow",`Forecast low of ${Math.trunc(s.tMin)}\xB0C\
. Keep foot and mower traffic off frosted turf until it thaws.`),s.tMax!=null&&s.tMax>=38&&d(`heat-${s.date}`,"Heat stre\
ss day tomorrow",`Forecast high of ${Math.trunc(s.tMax)}\xB0C. Check irrigation and avoid spraying in the heat of the day.`),
s.rain!=null&&s.rain>=10&&h&&d(`rain-${s.date}`,"Heavy rain forecast tomorrow",`${Math.trunc(s.rain)} mm forecast. Your \
PGR reapplication is due within 3 days, so consider timing it around the rain.`))}if(r.soilAlerts&&a.hasWeather){let s=a.
soilTiming(r.latitude);s&&s.active&&s.alertKey&&d(s.alertKey,s.title,s.body)}if(r.diseaseAlerts!==!1&&a.hasWeather)for(let s of Xt(
e,t,o))d(s.key,s.title,s.body);if(r.sprayAlerts&&(h||u)){let s=Wt(Ht(t,r,2,n));if(s){let c=h?"PGR":"your liquid applicat\
ion",m=s.date===o?"Today":"Tomorrow";d(`spray-${s.date}-${s.morning}`,`Good spray window: ${m} ${s.label}`,`Light wind (${s.
maxWind!=null?Math.trunc(s.maxWind):"?"} km/h) and no rain expected. A good time for ${c}.`)}}return l}var wt="temperatu\
re_2m_max,temperature_2m_min,precipitation_sum,et0_fao_evapotranspiration",H=e=>Number(e).toFixed(4);function bt(e){let t=e.
daily;if(!t)return[];let n=(r,o)=>t[r]?t[r][o]??null:void 0;return t.time.map((r,o)=>{let a={date:r,tMax:t.temperature_2m_max[o],
tMin:t.temperature_2m_min[o],rain:t.precipitation_sum[o],et0:t.et0_fao_evapotranspiration[o]};return t.weather_code?Object.
assign(a,{code:n("weather_code",o),rainProb:n("precipitation_probability_max",o),wind:n("wind_speed_10m_max",o),gust:n("\
wind_gusts_10m_max",o),windDir:n("wind_direction_10m_dominant",o)}):t.wind_speed_10m_max&&Object.assign(a,{wind:n("wind_\
speed_10m_max",o),windDir:n("wind_direction_10m_dominant",o)}),a})}var te="weather_code,precipitation_probability_max,wi\
nd_speed_10m_max,wind_gusts_10m_max,wind_direction_10m_dominant";async function Mt(e){let t=await fetch(e);if(!t.ok)throw new Error(
`Weather service error ${t.status}`);return t.json()}async function xt(e,t){let n=await Mt(`https://api.open-meteo.com/v\
1/forecast?latitude=${H(e)}&longitude=${H(t)}&daily=${wt},${te}&hourly=soil_temperature_6cm,temperature_2m,relative_humi\
dity_2m,wind_speed_10m,wind_gusts_10m,precipitation_probability,precipitation&wind_speed_unit=kmh&current=temperature_2m\
&past_days=92&forecast_days=16&timezone=auto`),r=bt(n),o=new Map,a=[],l=n.hourly||{time:[]},d=(n.current&&n.current.time?
n.current.time:W(n.timezone)).slice(0,10),h=w(d,-7),u=w(d,15);l.time.forEach((p,s)=>{let c=l.soil_temperature_6cm[s];if(c!=
null){let g=p.slice(0,10);o.has(g)||o.set(g,[]),o.get(g).push(c)}let m=p.slice(0,10);m>=h&&m<=u&&a.push({time:p,temp:l.temperature_2m[s],
rh:l.relative_humidity_2m[s],wind:l.wind_speed_10m[s],gust:l.wind_gusts_10m[s],rainProb:l.precipitation_probability[s],rain:l.
precipitation[s]})});for(let p of r){let s=o.get(p.date);s&&s.length>=12&&(p.soil=s.reduce((c,m)=>c+m,0)/s.length)}return{
days:r,currentTemp:n.current?n.current.temperature_2m:null,hours:a,timezone:n.timezone,today:d}}var ee="wind_speed_10m_m\
ax,wind_direction_10m_dominant";async function Dt(e,t,n,r){let o=await Mt(`https://archive-api.open-meteo.com/v1/archive?latitude=${H(e)}&longitude=${H(
t)}&start_date=${n}&end_date=${r}&daily=${wt},${ee}&wind_speed_unit=kmh&timezone=auto`);return bt(o).filter(a=>a.tMax!=null&&
a.tMin!=null)}var St={zone:"zones",product:"products",primo:"primo",mow:"mows",input:"inputs",water:"water"};function $t(e){let t=mt();for(let n of e)n.deleted||(n.kind==="settings"?t.settings={...P,...n.data}:St[n.kind]&&t[St[n.
kind]].push(n.data));return t}var N=new TextEncoder;function J(e){let t=e instanceof Uint8Array?e:new Uint8Array(e),n="";for(let r of t)n+=String.fromCharCode(
r);return btoa(n).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")}function At(e){for(e=e.replace(/-/g,"+").replace(
/_/g,"/");e.length%4;)e+="=";let t=atob(e),n=new Uint8Array(t.length);for(let r=0;r<t.length;r++)n[r]=t.charCodeAt(r);return n}
var I=(...e)=>{let t=e.reduce((o,a)=>o+a.length,0),n=new Uint8Array(t),r=0;for(let o of e)n.set(o,r),r+=o.length;return n};
async function U(e,t){let n=await crypto.subtle.importKey("raw",e,{name:"HMAC",hash:"SHA-256"},!1,["sign"]);return new Uint8Array(
await crypto.subtle.sign("HMAC",n,t))}async function _t(){let e=await crypto.subtle.generateKey({name:"ECDSA",namedCurve:"\
P-256"},!0,["sign","verify"]),t=new Uint8Array(await crypto.subtle.exportKey("raw",e.publicKey)),n=await crypto.subtle.exportKey(
"jwk",e.privateKey);return{publicKey:J(t),privateJwk:JSON.stringify({kty:n.kty,crv:n.crv,x:n.x,y:n.y,d:n.d})}}async function ne(e,t,n){
let r=new URL(e).origin,o=J(N.encode(JSON.stringify({typ:"JWT",alg:"ES256"}))),a=J(N.encode(JSON.stringify({aud:r,exp:Math.
floor(Date.now()/1e3)+12*3600,sub:n}))),l=await crypto.subtle.importKey("jwk",{...JSON.parse(t.privateJwk),ext:!0},{name:"\
ECDSA",namedCurve:"P-256"},!1,["sign"]),i=new Uint8Array(await crypto.subtle.sign({name:"ECDSA",hash:"SHA-256"},l,N.encode(
`${o}.${a}`)));return`vapid t=${o}.${a}.${J(i)}, k=${t.publicKey}`}async function re(e,t){let n=At(e.p256dh),r=At(e.auth),
o=await crypto.subtle.generateKey({name:"ECDH",namedCurve:"P-256"},!0,["deriveBits"]),a=new Uint8Array(await crypto.subtle.
exportKey("raw",o.publicKey)),l=await crypto.subtle.importKey("raw",n,{name:"ECDH",namedCurve:"P-256"},!1,[]),i=new Uint8Array(
await crypto.subtle.deriveBits({name:"ECDH",public:l},o.privateKey,256)),d=await U(r,i),h=(await U(d,I(N.encode("WebPush\
: info\0"),n,a,new Uint8Array([1])))).slice(0,32),u=crypto.getRandomValues(new Uint8Array(16)),p=await U(u,h),s=(await U(
p,I(N.encode("Content-Encoding: aes128gcm\0"),new Uint8Array([1])))).slice(0,16),c=(await U(p,I(N.encode("Content-Encodi\
ng: nonce\0"),new Uint8Array([1])))).slice(0,12),m=await crypto.subtle.importKey("raw",s,"AES-GCM",!1,["encrypt"]),g=I(typeof t==
"string"?N.encode(t):t,new Uint8Array([2])),x=new Uint8Array(await crypto.subtle.encrypt({name:"AES-GCM",iv:c},m,g)),f=new Uint8Array(
21+a.length);return f.set(u,0),new DataView(f.buffer).setUint32(16,4096),f[20]=a.length,f.set(a,21),I(f,x)}async function kt(e,t,n,r,o=86400){
let a=await re({p256dh:e.p256dh,auth:e.auth},JSON.stringify(t)),l=await fetch(e.endpoint,{method:"POST",headers:{Authorization:await ne(
e.endpoint,n,r),TTL:String(o),"Content-Encoding":"aes128gcm","Content-Type":"application/octet-stream",Urgency:"normal"},
body:a});try{await l.text()}catch{}return l.status}function O(e,t=200){return new Response(JSON.stringify(e),{status:t,headers:{"Content-Type":"application/json"}})}async function oe(e){
let t=await xt(e.latitude,e.longitude),n={latitude:e.latitude,longitude:e.longitude,recent:t.days,hourly:t.hours,archive:[],
timezone:t.timezone};try{n.archive=await Dt(e.latitude,e.longitude,w(t.today,-3*365),w(t.today,-6))}catch{}return n}var ae=[
/^fcm\.googleapis\.com$/,/^(web\.push|[a-z0-9-]+\.push)\.apple\.com$/,/^updates\.push\.services\.mozilla\.com$/,/^[a-z0-9.-]+\.notify\.windows\.com$/,
/^android\.googleapis\.com$/];function se(e){try{let t=new URL(e);return t.protocol==="https:"&&ae.some(n=>n.test(t.hostname))}catch{
return!1}}function ie(e){try{let t=JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS")||"{}");if(t.default)return t.default}catch{}
return Deno.env.get("SUPABASE_ANON_KEY")||e.headers.get("apikey")||""}async function le(e,t){let{key:n}=e||{},r=(Deno.env.
get("SUPABASE_URL")||"").replace(/\/$/,""),o=ie(t);if(typeof n!="string"||n.length<32)return O({error:"forbidden"},403);
if(!r||!o)return O({error:"function is missing SUPABASE_URL or its API key"},500);let a={apikey:o,"Content-Type":"applic\
ation/json"};o.startsWith("sb_")||(a.Authorization=`Bearer ${o}`);let l=async(u,p={})=>{let s=await fetch(`${r}/rest/v1/\
rpc/${u}`,{method:"POST",headers:a,body:JSON.stringify({k:n,...p})}),c=await s.text();if(!s.ok)throw new Error(`${u}: ${s.
status} ${c}`);return c?JSON.parse(c):null},i;try{i=await l("cron_vapid")}catch(u){if(/forbidden/.test(u.message))return O(
{error:"forbidden"},403);throw u}if(!i||!i.publicKey||!i.privateJwk){let u=await _t();i=await l("cron_vapid",{pub:u.publicKey,
priv:u.privateJwk})}let d=await l("cron_jobs")||[],h=[];for(let u of d){let p=u.subs||[];if(!p.length)continue;let s={...P,
...u.settings||{}},c=p.find(S=>S.tz)?.tz||"Australia/Sydney",m=W(c),g=u.requests||[],x=g.filter(S=>S.kind==="test"),f=g.
filter(S=>S.kind==="check"),y=u.last_daily!==m.slice(0,10)&&+m.slice(11,13)>=s.notifyHour,M=[],b=null,D=null,E=async S=>{
let v=0;for(let k of p){if(!se(k.endpoint)){await l("cron_drop_sub",{ep:k.endpoint}),h.push("dropped non-push endpoint");
continue}try{let _=await kt(k,S,i,k.origin||"mailto:turf-pilot@example.invalid");_===404||_===410?await l("cron_drop_sub",
{ep:k.endpoint}):_>=200&&_<300?v++:h.push(`push ${_}`)}catch(_){h.push(`push error ${_.message}`)}}return v};if(x.length&&
await E({title:"Turf Pilot",body:"Notifications are working.",tag:`test-${Date.now()}`}),y||f.length)try{let S=await l("\
cron_user_data",{uid:u.user_id}),v=$t(S.records||[]);v.settings={...s,...v.settings};let k=await oe(v.settings),_=W(k.timezone||
c),Et=new Set(S.notified||[]),rt=gt(v,k,_).filter(T=>!Et.has(T.key));for(let T of rt)await E({title:T.title,body:T.body,
tag:T.key})>0&&M.push(T.key);y&&(D=m.slice(0,10)),h.push(`${u.user_id}: ${rt.length} reminder(s)`)}catch(S){b=String(S.message||
S),h.push(b)}(x.length||f.length||D||b||M.length)&&await l("cron_done",{uid:u.user_id,keys:M,daily:D,req_ids:g.map(S=>S.
id),err:b})}return O({ok:!0,users:d.length,log:h})}Deno.serve(async e=>{if(e.method!=="POST")return O({error:"POST only"},
405);let t={};try{t=await e.json()}catch{}try{return await le(t,e)}catch(n){return O({error:String(n.message||n)},500)}});
