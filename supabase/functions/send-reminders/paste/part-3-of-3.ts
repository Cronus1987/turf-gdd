// Turf Pilot send-reminders, PART 3 of 3. Paste parts 1, 2 and 3 one after another.
-z${s.id}`:"";if(r.primoNotify){let u=a.cycle(i);if(u.last){let y=Math.trunc(u.fraction*100),A=u.predicted?L.pretty(u.predicted):
"soon";u.fraction>=1?h(`primo-due-${u.last.id}${M(u.last.zoneId??0)}`,`${f}Time to reapply PGR`,`${Math.trunc(u.gddSince)}\
 of ${Math.trunc(u.threshold)} GDD since ${L.pretty(u.last.date)}. Reapply now to avoid rebound growth.`):y>=r.warnPercent&&
h(`primo-warn-${u.last.id}${M(u.last.zoneId??0)}`,`${f}PGR reapply coming up`,`${y}% of the interval used (${Math.trunc(
u.gddSince)}/${Math.trunc(u.threshold)} GDD). Predicted reapply: ${A}.`),u.predicted&&u.predicted<=w(o,3)&&(p=!0)}}let S=a.
activeDues(i);if(S.some(u=>u.entry.form===Ft.LIQUID&&u.date&&u.date<=w(o,3))&&(d=!0),r.inputNotify)for(let u of S)u.date&&
u.date<=o&&h(`input-${u.entry.id}${M(u.entry.zoneId??0)}`,`${f}${u.entry.product} is due again`,`Last applied ${L.pretty(
u.entry.date)} at ${R(u.entry.rate)} ${u.entry.rateUnit}. ${u.basis}.`);if(r.mowReminderSmart){let u=Xt(a,i,Qt(e,s));u.last&&
te(u,o)&&h(`mow-smart-${u.last.id}${M(u.last.zoneId??0)}`,`${f}Time to mow`,`The grass is about ${Math.round(u.heightNowMm)}\
 mm. Mow back to ${R(u.raiseToMm??u.targetMm)} mm, taking off no more than a third.`)}else if(r.mowReminderDays>0){let u=U(
i.mows);if(u){let y=at(u.date,o);y>=r.mowReminderDays&&h(`mow-${u.id}${M(u.zoneId??0)}`,`${f}Time to mow`,`It's been ${y}\
 days since you mowed at ${R(u.heightMm)} mm.`)}}}if(r.weatherAlerts&&a.hasWeather){let s=a.day(w(o,1));s.src!==C.NORMAL&&
(s.tMin!=null&&s.tMin<=1&&h(`frost-${s.date}`,"Frost likely tomorrow",`Forecast low of ${Math.trunc(s.tMin)}\xB0C. Keep foo\
t and mower traffic off frosted turf until it thaws.`),s.tMax!=null&&s.tMax>=38&&h(`heat-${s.date}`,"Heat stress day tom\
orrow",`Forecast high of ${Math.trunc(s.tMax)}\xB0C. Check irrigation and avoid spraying in the heat of the day.`),s.rain!=
null&&s.rain>=10&&p&&h(`rain-${s.date}`,"Heavy rain forecast tomorrow",`${Math.trunc(s.rain)} mm forecast. Your PGR reap\
plication is due within 3 days, so consider timing it around the rain.`))}if(r.soilAlerts&&a.hasWeather){let s=a.soilTiming(
r.latitude);s&&s.active&&s.alertKey&&h(s.alertKey,s.title,s.body)}if(r.sprayAlerts&&(p||d)){let s=qt(Yt(t,r,2,n));if(s){
let i=p?"PGR":"your liquid application",f=s.date===o?"Today":"Tomorrow";h(`spray-${s.date}-${s.morning}`,`Good spray win\
dow: ${f} ${s.label}`,`Light wind (${s.maxWind!=null?Math.trunc(s.maxWind):"?"} km/h) and no rain expected. A good time \
for ${i}.`)}}return l}var At="temperature_2m_max,temperature_2m_min,precipitation_sum,et0_fao_evapotranspiration",J=e=>Number(
e).toFixed(4);function _t(e){let t=e.daily;if(!t)return[];let n=(r,o)=>t[r]?t[r][o]??null:void 0;return t.time.map((r,o)=>{
let a={date:r,tMax:t.temperature_2m_max[o],tMin:t.temperature_2m_min[o],rain:t.precipitation_sum[o],et0:t.et0_fao_evapotranspiration[o]};
return t.weather_code?Object.assign(a,{code:n("weather_code",o),rainProb:n("precipitation_probability_max",o),wind:n("wi\
nd_speed_10m_max",o),gust:n("wind_gusts_10m_max",o),windDir:n("wind_direction_10m_dominant",o)}):t.wind_speed_10m_max&&Object.
assign(a,{wind:n("wind_speed_10m_max",o),windDir:n("wind_direction_10m_dominant",o)}),a})}var ee="weather_code,precipita\
tion_probability_max,wind_speed_10m_max,wind_gusts_10m_max,wind_direction_10m_dominant";async function $t(e){let t=await fetch(
e);if(!t.ok)throw new Error(`Weather service error ${t.status}`);return t.json()}async function kt(e,t){let n=await $t(`\
https://api.open-meteo.com/v1/forecast?latitude=${J(e)}&longitude=${J(t)}&daily=${At},${ee}&hourly=soil_temperature_6cm,\
temperature_2m,relative_humidity_2m,wind_speed_10m,wind_gusts_10m,precipitation_probability,precipitation&wind_speed_uni\
t=kmh&current=temperature_2m&past_days=92&forecast_days=16&timezone=auto`),r=_t(n),o=new Map,a=[],l=n.hourly||{time:[]},
h=(n.current&&n.current.time?n.current.time:Z(n.timezone)).slice(0,10),p=w(h,-1),d=w(h,15);l.time.forEach((m,s)=>{let i=l.
soil_temperature_6cm[s];if(i!=null){let M=m.slice(0,10);o.has(M)||o.set(M,[]),o.get(M).push(i)}let f=m.slice(0,10);f>=p&&
f<=d&&a.push({time:m,temp:l.temperature_2m[s],rh:l.relative_humidity_2m[s],wind:l.wind_speed_10m[s],gust:l.wind_gusts_10m[s],
rainProb:l.precipitation_probability[s],rain:l.precipitation[s]})});for(let m of r){let s=o.get(m.date);s&&s.length>=12&&
(m.soil=s.reduce((i,f)=>i+f,0)/s.length)}return{days:r,currentTemp:n.current?n.current.temperature_2m:null,hours:a,timezone:n.
timezone,today:h}}var ne="wind_speed_10m_max,wind_direction_10m_dominant";async function Et(e,t,n,r){let o=await $t(`https://archive-api.open-meteo.com/v1/archive?latitude=${J(e)}&longitude=${J(
t)}&start_date=${n}&end_date=${r}&daily=${At},${ne}&wind_speed_unit=kmh&timezone=auto`);return _t(o).filter(a=>a.tMax!=null&&
a.tMin!=null)}var Tt={zone:"zones",product:"products",primo:"primo",mow:"mows",input:"inputs",water:"water"};function Nt(e){let t=Mt();for(let n of e)n.deleted||(n.kind==="settings"?t.settings={...F,...n.data}:Tt[n.kind]&&t[Tt[n.
kind]].push(n.data));return t}var v=new TextEncoder;function V(e){let t=e instanceof Uint8Array?e:new Uint8Array(e),n="";for(let r of t)n+=String.fromCharCode(
r);return btoa(n).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")}function Rt(e){for(e=e.replace(/-/g,"+").replace(
/_/g,"/");e.length%4;)e+="=";let t=atob(e),n=new Uint8Array(t.length);for(let r=0;r<t.length;r++)n[r]=t.charCodeAt(r);return n}
var I=(...e)=>{let t=e.reduce((o,a)=>o+a.length,0),n=new Uint8Array(t),r=0;for(let o of e)n.set(o,r),r+=o.length;return n};
async function B(e,t){let n=await crypto.subtle.importKey("raw",e,{name:"HMAC",hash:"SHA-256"},!1,["sign"]);return new Uint8Array(
await crypto.subtle.sign("HMAC",n,t))}async function Ct(){let e=await crypto.subtle.generateKey({name:"ECDSA",namedCurve:"\
P-256"},!0,["sign","verify"]),t=new Uint8Array(await crypto.subtle.exportKey("raw",e.publicKey)),n=await crypto.subtle.exportKey(
"jwk",e.privateKey);return{publicKey:V(t),privateJwk:JSON.stringify({kty:n.kty,crv:n.crv,x:n.x,y:n.y,d:n.d})}}async function re(e,t,n){
let r=new URL(e).origin,o=V(v.encode(JSON.stringify({typ:"JWT",alg:"ES256"}))),a=V(v.encode(JSON.stringify({aud:r,exp:Math.
floor(Date.now()/1e3)+12*3600,sub:n}))),l=await crypto.subtle.importKey("jwk",{...JSON.parse(t.privateJwk),ext:!0},{name:"\
ECDSA",namedCurve:"P-256"},!1,["sign"]),c=new Uint8Array(await crypto.subtle.sign({name:"ECDSA",hash:"SHA-256"},l,v.encode(
`${o}.${a}`)));return`vapid t=${o}.${a}.${V(c)}, k=${t.publicKey}`}async function oe(e,t){let n=Rt(e.p256dh),r=Rt(e.auth),
o=await crypto.subtle.generateKey({name:"ECDH",namedCurve:"P-256"},!0,["deriveBits"]),a=new Uint8Array(await crypto.subtle.
exportKey("raw",o.publicKey)),l=await crypto.subtle.importKey("raw",n,{name:"ECDH",namedCurve:"P-256"},!1,[]),c=new Uint8Array(
await crypto.subtle.deriveBits({name:"ECDH",public:l},o.privateKey,256)),h=await B(r,c),p=(await B(h,I(v.encode("WebPush\
: info\0"),n,a,new Uint8Array([1])))).slice(0,32),d=crypto.getRandomValues(new Uint8Array(16)),m=await B(d,p),s=(await B(
m,I(v.encode("Content-Encoding: aes128gcm\0"),new Uint8Array([1])))).slice(0,16),i=(await B(m,I(v.encode("Content-Encodi\
ng: nonce\0"),new Uint8Array([1])))).slice(0,12),f=await crypto.subtle.importKey("raw",s,"AES-GCM",!1,["encrypt"]),M=I(typeof t==
"string"?v.encode(t):t,new Uint8Array([2])),S=new Uint8Array(await crypto.subtle.encrypt({name:"AES-GCM",iv:i},f,M)),u=new Uint8Array(
21+a.length);return u.set(d,0),new DataView(u.buffer).setUint32(16,4096),u[20]=a.length,u.set(a,21),I(u,S)}async function vt(e,t,n,r,o=86400){
let a=await oe({p256dh:e.p256dh,auth:e.auth},JSON.stringify(t)),l=await fetch(e.endpoint,{method:"POST",headers:{Authorization:await re(
e.endpoint,n,r),TTL:String(o),"Content-Encoding":"aes128gcm","Content-Type":"application/octet-stream",Urgency:"normal"},
body:a});try{await l.text()}catch{}return l.status}function O(e,t=200){return new Response(JSON.stringify(e),{status:t,headers:{"Content-Type":"application/json"}})}async function ae(e){
let t=await kt(e.latitude,e.longitude),n={latitude:e.latitude,longitude:e.longitude,recent:t.days,hourly:t.hours,archive:[],
timezone:t.timezone};try{n.archive=await Et(e.latitude,e.longitude,w(t.today,-3*365),w(t.today,-6))}catch{}return n}var se=[
/^fcm\.googleapis\.com$/,/^(web\.push|[a-z0-9-]+\.push)\.apple\.com$/,/^updates\.push\.services\.mozilla\.com$/,/^[a-z0-9.-]+\.notify\.windows\.com$/,
/^android\.googleapis\.com$/];function ie(e){try{let t=new URL(e);return t.protocol==="https:"&&se.some(n=>n.test(t.hostname))}catch{
return!1}}function le(e){try{let t=JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS")||"{}");if(t.default)return t.default}catch{}
return Deno.env.get("SUPABASE_ANON_KEY")||e.headers.get("apikey")||""}async function ce(e,t){let{key:n}=e||{},r=(Deno.env.
get("SUPABASE_URL")||"").replace(/\/$/,""),o=le(t);if(typeof n!="string"||n.length<32)return O({error:"forbidden"},403);
if(!r||!o)return O({error:"function is missing SUPABASE_URL or its API key"},500);let a={apikey:o,"Content-Type":"applic\
ation/json"};o.startsWith("sb_")||(a.Authorization=`Bearer ${o}`);let l=async(d,m={})=>{let s=await fetch(`${r}/rest/v1/\
rpc/${d}`,{method:"POST",headers:a,body:JSON.stringify({k:n,...m})}),i=await s.text();if(!s.ok)throw new Error(`${d}: ${s.
status} ${i}`);return i?JSON.parse(i):null},c;try{c=await l("cron_vapid")}catch(d){if(/forbidden/.test(d.message))return O(
{error:"forbidden"},403);throw d}if(!c||!c.publicKey||!c.privateJwk){let d=await Ct();c=await l("cron_vapid",{pub:d.publicKey,
priv:d.privateJwk})}let h=await l("cron_jobs")||[],p=[];for(let d of h){let m=d.subs||[];if(!m.length)continue;let s={...F,
...d.settings||{}},i=m.find(D=>D.tz)?.tz||"Australia/Sydney",f=Z(i),M=d.requests||[],S=M.filter(D=>D.kind==="test"),u=M.
filter(D=>D.kind==="check"),y=d.last_daily!==f.slice(0,10)&&+f.slice(11,13)>=s.notifyHour,A=[],b=null,x=null,E=async D=>{
let $=0;for(let T of m){if(!ie(T.endpoint)){await l("cron_drop_sub",{ep:T.endpoint}),p.push("dropped non-push endpoint");
continue}try{let g=await vt(T,D,c,T.origin||"mailto:turf-pilot@example.invalid");g===404||g===410?await l("cron_drop_sub",
{ep:T.endpoint}):g>=200&&g<300?$++:p.push(`push ${g}`)}catch(g){p.push(`push error ${g.message}`)}}return $};if(S.length&&
await E({title:"Turf Pilot",body:"Notifications are working.",tag:`test-${Date.now()}`}),y||u.length)try{let D=await l("\
cron_user_data",{uid:d.user_id}),$=Nt(D.records||[]);$.settings={...s,...$.settings};let T=await ae($.settings),g=Z(T.timezone||
i),N=new Set(D.notified||[]),G=St($,T,g).filter(k=>!N.has(k.key));for(let k of G)await E({title:k.title,body:k.body,tag:k.
key})>0&&A.push(k.key);y&&(x=f.slice(0,10)),p.push(`${d.user_id}: ${G.length} reminder(s)`)}catch(D){b=String(D.message||
D),p.push(b)}(S.length||u.length||x||b||A.length)&&await l("cron_done",{uid:d.user_id,keys:A,daily:x,req_ids:M.map(D=>D.
id),err:b})}return O({ok:!0,users:h.length,log:p})}Deno.serve(async e=>{if(e.method!=="POST")return O({error:"POST only"},
405);let t={};try{t=await e.json()}catch{}try{return await ce(t,e)}catch(n){return O({error:String(n.message||n)},500)}});
