// Turf Pilot send-reminders, PART 3 of 3. Paste parts 1, 2 and 3 one after another.
apply coming up`,`${m}% of the interval used (${Math.trunc(h.gddSince)}/${Math.trunc(h.threshold)} GDD). Predicted reapp\
ly: ${S}.`),h.predicted&&h.predicted<=g(o,3)&&(p=!0)}}let A=a.activeDues(i);if(A.some(h=>h.entry.form===Tt.LIQUID&&h.date&&
h.date<=g(o,3))&&(c=!0),r.inputNotify)for(let h of A)h.date&&h.date<=o&&d(`input-${h.entry.id}${w(h.entry.zoneId??0)}`,`${y}${h.
entry.product} is due again`,`Last applied ${R.pretty(h.entry.date)} at ${N(h.entry.rate)} ${h.entry.rateUnit}. ${h.basis}\
.`);if(r.mowReminderDays>0){let h=F(i.mows);if(h){let m=it(h.date,o);m>=r.mowReminderDays&&d(`mow-${h.id}${w(h.zoneId??0)}`,
`${y}Time to mow`,`It's been ${m} days since you mowed at ${N(h.heightMm)} mm.`)}}}if(r.weatherAlerts&&a.hasWeather){let s=a.
day(g(o,1));s.src!==G.NORMAL&&(s.tMin!=null&&s.tMin<=1&&d(`frost-${s.date}`,"Frost likely tomorrow",`Forecast low of ${Math.
trunc(s.tMin)}\xB0C. Keep foot and mower traffic off frosted turf until it thaws.`),s.tMax!=null&&s.tMax>=38&&d(`heat-${s.
date}`,"Heat stress day tomorrow",`Forecast high of ${Math.trunc(s.tMax)}\xB0C. Check irrigation and avoid spraying in the \
heat of the day.`),s.rain!=null&&s.rain>=10&&p&&d(`rain-${s.date}`,"Heavy rain forecast tomorrow",`${Math.trunc(s.rain)}\
 mm forecast. Your PGR reapplication is due within 3 days, so consider timing it around the rain.`))}if(r.soilAlerts&&a.
hasWeather){let s=a.soilTiming(r.latitude);s&&s.active&&s.alertKey&&d(s.alertKey,s.title,s.body)}if(r.sprayAlerts&&(p||c)){
let s=zt(Kt(t,r,2,n));if(s){let i=p?"PGR":"your liquid application",y=s.date===o?"Today":"Tomorrow";d(`spray-${s.date}-${s.
morning}`,`Good spray window: ${y} ${s.label}`,`Light wind (${s.maxWind!=null?Math.trunc(s.maxWind):"?"} km/h) and no ra\
in expected. A good time for ${i}.`)}}return l}var yt="temperature_2m_max,temperature_2m_min,precipitation_sum,et0_fao_e\
vapotranspiration",B=e=>Number(e).toFixed(4);function mt(e){let t=e.daily;if(!t)return[];let n=(r,o)=>t[r]?t[r][o]??null:
void 0;return t.time.map((r,o)=>{let a={date:r,tMax:t.temperature_2m_max[o],tMin:t.temperature_2m_min[o],rain:t.precipitation_sum[o],
et0:t.et0_fao_evapotranspiration[o]};return t.weather_code&&Object.assign(a,{code:n("weather_code",o),rainProb:n("precip\
itation_probability_max",o),wind:n("wind_speed_10m_max",o),gust:n("wind_gusts_10m_max",o),windDir:n("wind_direction_10m_\
dominant",o)}),a})}var jt="weather_code,precipitation_probability_max,wind_speed_10m_max,wind_gusts_10m_max,wind_directi\
on_10m_dominant";async function gt(e){let t=await fetch(e);if(!t.ok)throw new Error(`Weather service error ${t.status}`);
return t.json()}async function wt(e,t){let n=await gt(`https://api.open-meteo.com/v1/forecast?latitude=${B(e)}&longitude\
=${B(t)}&daily=${yt},${jt}&hourly=soil_temperature_6cm,temperature_2m,relative_humidity_2m,wind_speed_10m,wind_gusts_10m\
,precipitation_probability,precipitation&wind_speed_unit=kmh&current=temperature_2m&past_days=92&forecast_days=16&timezo\
ne=auto`),r=mt(n),o=new Map,a=[],l=n.hourly||{time:[]},d=(n.current&&n.current.time?n.current.time:K(n.timezone)).slice(
0,10),p=g(d,-1),c=g(d,15);l.time.forEach((f,s)=>{let i=l.soil_temperature_6cm[s];if(i!=null){let w=f.slice(0,10);o.has(w)||
o.set(w,[]),o.get(w).push(i)}let y=f.slice(0,10);y>=p&&y<=c&&a.push({time:f,temp:l.temperature_2m[s],rh:l.relative_humidity_2m[s],
wind:l.wind_speed_10m[s],gust:l.wind_gusts_10m[s],rainProb:l.precipitation_probability[s],rain:l.precipitation[s]})});for(let f of r){
let s=o.get(f.date);s&&s.length>=12&&(f.soil=s.reduce((i,y)=>i+y,0)/s.length)}return{days:r,currentTemp:n.current?n.current.
temperature_2m:null,hours:a,timezone:n.timezone,today:d}}async function bt(e,t,n,r){let o=await gt(`https://archive-api.\
open-meteo.com/v1/archive?latitude=${B(e)}&longitude=${B(t)}&start_date=${n}&end_date=${r}&daily=${yt}&timezone=auto`);return mt(
o).filter(a=>a.tMax!=null&&a.tMin!=null)}var Mt={zone:"zones",product:"products",primo:"primo",mow:"mows",input:"inputs",water:"water"};function Dt(e){let t=dt();for(let n of e)n.deleted||(n.kind==="settings"?t.settings={...P,...n.data}:Mt[n.kind]&&t[Mt[n.
kind]].push(n.data));return t}var T=new TextEncoder;function z(e){let t=e instanceof Uint8Array?e:new Uint8Array(e),n="";for(let r of t)n+=String.fromCharCode(
r);return btoa(n).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")}function xt(e){for(e=e.replace(/-/g,"+").replace(
/_/g,"/");e.length%4;)e+="=";let t=atob(e),n=new Uint8Array(t.length);for(let r=0;r<t.length;r++)n[r]=t.charCodeAt(r);return n}
var O=(...e)=>{let t=e.reduce((o,a)=>o+a.length,0),n=new Uint8Array(t),r=0;for(let o of e)n.set(o,r),r+=o.length;return n};
async function L(e,t){let n=await crypto.subtle.importKey("raw",e,{name:"HMAC",hash:"SHA-256"},!1,["sign"]);return new Uint8Array(
await crypto.subtle.sign("HMAC",n,t))}async function St(){let e=await crypto.subtle.generateKey({name:"ECDSA",namedCurve:"\
P-256"},!0,["sign","verify"]),t=new Uint8Array(await crypto.subtle.exportKey("raw",e.publicKey)),n=await crypto.subtle.exportKey(
"jwk",e.privateKey);return{publicKey:z(t),privateJwk:JSON.stringify({kty:n.kty,crv:n.crv,x:n.x,y:n.y,d:n.d})}}async function Wt(e,t,n){
let r=new URL(e).origin,o=z(T.encode(JSON.stringify({typ:"JWT",alg:"ES256"}))),a=z(T.encode(JSON.stringify({aud:r,exp:Math.
floor(Date.now()/1e3)+12*3600,sub:n}))),l=await crypto.subtle.importKey("jwk",{...JSON.parse(t.privateJwk),ext:!0},{name:"\
ECDSA",namedCurve:"P-256"},!1,["sign"]),u=new Uint8Array(await crypto.subtle.sign({name:"ECDSA",hash:"SHA-256"},l,T.encode(
`${o}.${a}`)));return`vapid t=${o}.${a}.${z(u)}, k=${t.publicKey}`}async function Jt(e,t){let n=xt(e.p256dh),r=xt(e.auth),
o=await crypto.subtle.generateKey({name:"ECDH",namedCurve:"P-256"},!0,["deriveBits"]),a=new Uint8Array(await crypto.subtle.
exportKey("raw",o.publicKey)),l=await crypto.subtle.importKey("raw",n,{name:"ECDH",namedCurve:"P-256"},!1,[]),u=new Uint8Array(
await crypto.subtle.deriveBits({name:"ECDH",public:l},o.privateKey,256)),d=await L(r,u),p=(await L(d,O(T.encode("WebPush\
: info\0"),n,a,new Uint8Array([1])))).slice(0,32),c=crypto.getRandomValues(new Uint8Array(16)),f=await L(c,p),s=(await L(
f,O(T.encode("Content-Encoding: aes128gcm\0"),new Uint8Array([1])))).slice(0,16),i=(await L(f,O(T.encode("Content-Encodi\
ng: nonce\0"),new Uint8Array([1])))).slice(0,12),y=await crypto.subtle.importKey("raw",s,"AES-GCM",!1,["encrypt"]),w=O(typeof t==
"string"?T.encode(t):t,new Uint8Array([2])),A=new Uint8Array(await crypto.subtle.encrypt({name:"AES-GCM",iv:i},y,w)),h=new Uint8Array(
21+a.length);return h.set(c,0),new DataView(h.buffer).setUint32(16,4096),h[20]=a.length,h.set(a,21),O(h,A)}async function At(e,t,n,r,o=86400){
let a=await Jt({p256dh:e.p256dh,auth:e.auth},JSON.stringify(t)),l=await fetch(e.endpoint,{method:"POST",headers:{Authorization:await Wt(
e.endpoint,n,r),TTL:String(o),"Content-Encoding":"aes128gcm","Content-Type":"application/octet-stream",Urgency:"normal"},
body:a});try{await l.text()}catch{}return l.status}function v(e,t=200){return new Response(JSON.stringify(e),{status:t,headers:{"Content-Type":"application/json"}})}async function Ht(e){
let t=await wt(e.latitude,e.longitude),n={latitude:e.latitude,longitude:e.longitude,recent:t.days,hourly:t.hours,archive:[],
timezone:t.timezone};try{n.archive=await bt(e.latitude,e.longitude,g(t.today,-3*365),g(t.today,-6))}catch{}return n}var Zt=[
/^fcm\.googleapis\.com$/,/^(web\.push|[a-z0-9-]+\.push)\.apple\.com$/,/^updates\.push\.services\.mozilla\.com$/,/^[a-z0-9.-]+\.notify\.windows\.com$/,
/^android\.googleapis\.com$/];function Yt(e){try{let t=new URL(e);return t.protocol==="https:"&&Zt.some(n=>n.test(t.hostname))}catch{
return!1}}function qt(e){try{let t=JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS")||"{}");if(t.default)return t.default}catch{}
return Deno.env.get("SUPABASE_ANON_KEY")||e.headers.get("apikey")||""}async function Vt(e,t){let{key:n}=e||{},r=(Deno.env.
get("SUPABASE_URL")||"").replace(/\/$/,""),o=qt(t);if(typeof n!="string"||n.length<32)return v({error:"forbidden"},403);
if(!r||!o)return v({error:"function is missing SUPABASE_URL or its API key"},500);let a={apikey:o,"Content-Type":"applic\
ation/json"};o.startsWith("sb_")||(a.Authorization=`Bearer ${o}`);let l=async(c,f={})=>{let s=await fetch(`${r}/rest/v1/\
rpc/${c}`,{method:"POST",headers:a,body:JSON.stringify({k:n,...f})}),i=await s.text();if(!s.ok)throw new Error(`${c}: ${s.
status} ${i}`);return i?JSON.parse(i):null},u;try{u=await l("cron_vapid")}catch(c){if(/forbidden/.test(c.message))return v(
{error:"forbidden"},403);throw c}if(!u||!u.publicKey||!u.privateJwk){let c=await St();u=await l("cron_vapid",{pub:c.publicKey,
priv:c.privateJwk})}let d=await l("cron_jobs")||[],p=[];for(let c of d){let f=c.subs||[];if(!f.length)continue;let s={...P,
...c.settings||{}},i=f.find(D=>D.tz)?.tz||"Australia/Sydney",y=K(i),w=c.requests||[],A=w.filter(D=>D.kind==="test"),h=w.
filter(D=>D.kind==="check"),m=c.last_daily!==y.slice(0,10)&&+y.slice(11,13)>=s.notifyHour,S=[],b=null,M=null,k=async D=>{
let E=0;for(let _ of f){if(!Yt(_.endpoint)){await l("cron_drop_sub",{ep:_.endpoint}),p.push("dropped non-push endpoint");
continue}try{let $=await At(_,D,u,_.origin||"mailto:turf-pilot@example.invalid");$===404||$===410?await l("cron_drop_sub",
{ep:_.endpoint}):$>=200&&$<300?E++:p.push(`push ${$}`)}catch($){p.push(`push error ${$.message}`)}}return E};if(A.length&&
await k({title:"Turf Pilot",body:"Notifications are working.",tag:`test-${Date.now()}`}),m||h.length)try{let D=await l("\
cron_user_data",{uid:c.user_id}),E=Dt(D.records||[]);E.settings={...s,...E.settings};let _=await Ht(E.settings),$=K(_.timezone||
i),$t=new Set(D.notified||[]),Q=ft(E,_,$).filter(C=>!$t.has(C.key));for(let C of Q)await k({title:C.title,body:C.body,tag:C.
key})>0&&S.push(C.key);m&&(M=y.slice(0,10)),p.push(`${c.user_id}: ${Q.length} reminder(s)`)}catch(D){b=String(D.message||
D),p.push(b)}(A.length||h.length||M||b||S.length)&&await l("cron_done",{uid:c.user_id,keys:S,daily:M,req_ids:w.map(D=>D.
id),err:b})}return v({ok:!0,users:d.length,log:p})}Deno.serve(async e=>{if(e.method!=="POST")return v({error:"POST only"},
405);let t={};try{t=await e.json()}catch{}try{return await Vt(t,e)}catch(n){return v({error:String(n.message||n)},500)}});
