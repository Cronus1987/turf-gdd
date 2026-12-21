// Turf Pilot send-reminders, PART 3 of 3. Paste parts 1, 2 and 3 one after another.
d avoid spraying in the heat of the day.`),l.rain!=null&&l.rain>=10&&p&&u(`rain-${l.date}`,"Heavy rain forecast tomorrow",
`${Math.trunc(l.rain)} mm forecast. Your PGR reapplication is due within 3 days, so consider timing it around the rain.`))}
if(r.soilAlerts&&a.hasWeather){let l=a.soilTiming(r.latitude);l&&l.active&&l.alertKey&&u(l.alertKey,l.title,l.body)}if(r.
sprayAlerts&&(p||d)){let l=ee(te(t,r,2,n));if(l){let c=p?"PGR":"your liquid application",h=l.date===o?"Today":"Tomorrow";
u(`spray-${l.date}-${l.morning}`,`Good spray window: ${h} ${l.label}`,`Light wind (${l.maxWind!=null?Math.trunc(l.maxWind):
"?"} km/h) and no rain expected. A good time for ${c}.`)}}return s}var At="temperature_2m_max,temperature_2m_min,precipi\
tation_sum,et0_fao_evapotranspiration",V=e=>Number(e).toFixed(4);function _t(e){let t=e.daily;if(!t)return[];let n=(r,o)=>t[r]?
t[r][o]??null:void 0;return t.time.map((r,o)=>{let a={date:r,tMax:t.temperature_2m_max[o],tMin:t.temperature_2m_min[o],rain:t.
precipitation_sum[o],et0:t.et0_fao_evapotranspiration[o]};return t.weather_code?Object.assign(a,{code:n("weather_code",o),
rainProb:n("precipitation_probability_max",o),wind:n("wind_speed_10m_max",o),gust:n("wind_gusts_10m_max",o),windDir:n("w\
ind_direction_10m_dominant",o)}):t.wind_speed_10m_max&&Object.assign(a,{wind:n("wind_speed_10m_max",o),windDir:n("wind_d\
irection_10m_dominant",o)}),a})}var ae="weather_code,precipitation_probability_max,wind_speed_10m_max,wind_gusts_10m_max\
,wind_direction_10m_dominant";async function kt(e){let t=await fetch(e);if(!t.ok)throw new Error(`Weather service error ${t.
status}`);return t.json()}async function Et(e,t){let n=await kt(`https://api.open-meteo.com/v1/forecast?latitude=${V(e)}\
&longitude=${V(t)}&daily=${At},${ae}&hourly=soil_temperature_6cm,temperature_2m,relative_humidity_2m,wind_speed_10m,wind\
_gusts_10m,precipitation_probability,precipitation&wind_speed_unit=kmh&current=temperature_2m&past_days=92&forecast_days\
=16&timezone=auto`),r=_t(n),o=new Map,a=[],s=n.hourly||{time:[]},u=(n.current&&n.current.time?n.current.time:Y(n.timezone)).
slice(0,10),p=y(u,-1),d=y(u,15);s.time.forEach((f,l)=>{let c=s.soil_temperature_6cm[l];if(c!=null){let M=f.slice(0,10);o.
has(M)||o.set(M,[]),o.get(M).push(c)}let h=f.slice(0,10);h>=p&&h<=d&&a.push({time:f,temp:s.temperature_2m[l],rh:s.relative_humidity_2m[l],
wind:s.wind_speed_10m[l],gust:s.wind_gusts_10m[l],rainProb:s.precipitation_probability[l],rain:s.precipitation[l]})});for(let f of r){
let l=o.get(f.date);l&&l.length>=12&&(f.soil=l.reduce((c,h)=>c+h,0)/l.length)}return{days:r,currentTemp:n.current?n.current.
temperature_2m:null,hours:a,timezone:n.timezone,today:u}}var se="wind_speed_10m_max,wind_direction_10m_dominant";async function Rt(e,t,n,r){let o=await kt(`https://archive-api.open-meteo.com/v1/archive?latitude=${V(e)}&longitude=${V(
t)}&start_date=${n}&end_date=${r}&daily=${At},${se}&wind_speed_unit=kmh&timezone=auto`);return _t(o).filter(a=>a.tMax!=null&&
a.tMin!=null)}var gt={PGR:{name:"PGR",label:"PGR window",short:"PGR",categories:[],icon:"flower-2"},FERT:{name:"FERT",label:"\
Fertiliser",short:"Fertiliser",categories:["FERT_GRANULAR","FERT_LIQUID"],icon:"wheat"},PRE_EM:{name:"PRE_EM",label:"Pre\
-emergent",short:"Pre-em",categories:["PRE_EM"],icon:"shield"},WETTING:{name:"WETTING",label:"Wetting agent",short:"Wett\
ing",categories:["WETTING"],icon:"droplet"}},Tt=e=>gt[e.kind]||gt.FERT,ie=e=>e.endDate||e.date;var Nt=(e,t)=>e===t||e===O||t===O;function le(e,t,n=e.date){if(e.kind==="PGR")return null;if(e.loggedId){let s=t.find(i=>i.
id===e.loggedId);if(s)return s}let r=Tt(e).categories,o=null,a=99;for(let s of t){if(!r.includes(ut(s.category).name)||!Nt(
s.zoneId??0,e.zoneId??0))continue;let i=Math.abs(F(n,s.date));i<=14&&i<a&&(o=s,a=i)}return o}function ce(e,t){if(!t.soil||
t.kind!=="PRE_EM")return{date:t.date,basis:null};let n=t.soil==="spring",r=e.range(y(t.date,-60),y(t.date,75)).filter(i=>i.
soil!=null&&i.src!==C.NORMAL);if(r.length<5)return{date:t.date,basis:n?"Follows soil temperature (13\xB0C)":"Follows soi\
l temperature (21\xB0C)"};let o=i=>{let u=r.slice(Math.max(0,i-4),i+1);return u.reduce((p,d)=>p+d.soil,0)/u.length};for(let i=4;i<
r.length;i++)if(n?o(i)>=13:o(i)<=21){let u=r[i].date,p=u>e.today;return{date:u,basis:`${n?p?"Soil forecast to reach 13\xB0C":
"Soil reached 13\xB0C":p?"Soil forecast to drop below 21\xB0C":"Soil dropped below 21\xB0C"} ${G.pretty(u)}`}}let a=r[r.
length-1],s=Math.round(o(r.length-1));return{date:a.date>=t.date?y(a.date,1):t.date,basis:n?`Waiting for soil to reach 1\
3\xB0C (now ${s}\xB0C)`:`Waiting for soil to drop below 21\xB0C (now ${s}\xB0C)`}}function ue(e,t,n=14,r=14){let o=e.today,
a=[];for(let s of t.plan||[]){let i=ce(e,s);if(!(i.date<y(o,-r)||i.date>y(o,n))){if(s.kind==="PGR"){if(t.primo.some(u=>Nt(
u.zoneId??0,s.zoneId??0)&&u.date>=s.date&&u.date<=ie(s)))continue}else if(le(s,t.inputs,i.date))continue;a.push({item:s,
date:i.date,basis:i.basis})}}return a.sort((s,i)=>s.date.localeCompare(i.date))}function de(e,t){let n=[],r=Q(t);for(let o of ue(e,t,3,0)){let a=o.item,s=Tt(a),i=r?`${zt(t,a.zoneId??0)}: `:"",u=F(e.today,
o.date),p=u===0?"today":u===1?"tomorrow":`on ${G.pretty(o.date)}`,d;if(a.kind==="PGR")d=`Your PGR window opens ${p}. Log\
 your first application when you spray and the GDD model takes it from there.`;else{let f=a.rate>0?`${a.product||s.label}\
 at ${T(a.rate,3)} ${a.rateUnit}`:a.nKg>0?`${s.label.toLowerCase()} (${T(a.nKg,3)} kg N/100 m\xB2)`:s.label.toLowerCase();
d=`Planned ${p}: ${f}.${o.basis?` ${o.basis}.`:""} Tap Log it in Logs > Planner when it's done.`}n.push({key:`plan-${a.id}\
-${o.date}`,title:`${i}${s.label} ${a.kind==="PGR"?"opens":"planned"} ${p}`,body:d})}return n}var Ct={zone:"zones",product:"products",primo:"primo",mow:"mows",input:"inputs",water:"water",plan:"plan"};function Gt(e){let t=bt();for(let n of e)n.deleted||(n.kind==="settings"?t.settings={...K,...n.data}:Ct[n.kind]&&t[Ct[n.
kind]].push(n.data));return t}var P=new TextEncoder;function X(e){let t=e instanceof Uint8Array?e:new Uint8Array(e),n="";for(let r of t)n+=String.fromCharCode(
r);return btoa(n).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")}function Pt(e){for(e=e.replace(/-/g,"+").replace(
/_/g,"/");e.length%4;)e+="=";let t=atob(e),n=new Uint8Array(t.length);for(let r=0;r<t.length;r++)n[r]=t.charCodeAt(r);return n}
var B=(...e)=>{let t=e.reduce((o,a)=>o+a.length,0),n=new Uint8Array(t),r=0;for(let o of e)n.set(o,r),r+=o.length;return n};
async function z(e,t){let n=await crypto.subtle.importKey("raw",e,{name:"HMAC",hash:"SHA-256"},!1,["sign"]);return new Uint8Array(
await crypto.subtle.sign("HMAC",n,t))}async function vt(){let e=await crypto.subtle.generateKey({name:"ECDSA",namedCurve:"\
P-256"},!0,["sign","verify"]),t=new Uint8Array(await crypto.subtle.exportKey("raw",e.publicKey)),n=await crypto.subtle.exportKey(
"jwk",e.privateKey);return{publicKey:X(t),privateJwk:JSON.stringify({kty:n.kty,crv:n.crv,x:n.x,y:n.y,d:n.d})}}async function pe(e,t,n){
let r=new URL(e).origin,o=X(P.encode(JSON.stringify({typ:"JWT",alg:"ES256"}))),a=X(P.encode(JSON.stringify({aud:r,exp:Math.
floor(Date.now()/1e3)+12*3600,sub:n}))),s=await crypto.subtle.importKey("jwk",{...JSON.parse(t.privateJwk),ext:!0},{name:"\
ECDSA",namedCurve:"P-256"},!1,["sign"]),i=new Uint8Array(await crypto.subtle.sign({name:"ECDSA",hash:"SHA-256"},s,P.encode(
`${o}.${a}`)));return`vapid t=${o}.${a}.${X(i)}, k=${t.publicKey}`}async function me(e,t){let n=Pt(e.p256dh),r=Pt(e.auth),
o=await crypto.subtle.generateKey({name:"ECDH",namedCurve:"P-256"},!0,["deriveBits"]),a=new Uint8Array(await crypto.subtle.
exportKey("raw",o.publicKey)),s=await crypto.subtle.importKey("raw",n,{name:"ECDH",namedCurve:"P-256"},!1,[]),i=new Uint8Array(
await crypto.subtle.deriveBits({name:"ECDH",public:s},o.privateKey,256)),u=await z(r,i),p=(await z(u,B(P.encode("WebPush\
: info\0"),n,a,new Uint8Array([1])))).slice(0,32),d=crypto.getRandomValues(new Uint8Array(16)),f=await z(d,p),l=(await z(
f,B(P.encode("Content-Encoding: aes128gcm\0"),new Uint8Array([1])))).slice(0,16),c=(await z(f,B(P.encode("Content-Encodi\
ng: nonce\0"),new Uint8Array([1])))).slice(0,12),h=await crypto.subtle.importKey("raw",l,"AES-GCM",!1,["encrypt"]),M=B(typeof t==
"string"?P.encode(t):t,new Uint8Array([2])),$=new Uint8Array(await crypto.subtle.encrypt({name:"AES-GCM",iv:c},h,M)),m=new Uint8Array(
21+a.length);return m.set(d,0),new DataView(m.buffer).setUint32(16,4096),m[20]=a.length,m.set(a,21),B(m,$)}async function Ot(e,t,n,r,o=86400){
let a=await me({p256dh:e.p256dh,auth:e.auth},JSON.stringify(t)),s=await fetch(e.endpoint,{method:"POST",headers:{Authorization:await pe(
e.endpoint,n,r),TTL:String(o),"Content-Encoding":"aes128gcm","Content-Type":"application/octet-stream",Urgency:"normal"},
body:a});try{await s.text()}catch{}return s.status}function L(e,t=200){return new Response(JSON.stringify(e),{status:t,headers:{"Content-Type":"application/json"}})}async function fe(e){
let t=await Et(e.latitude,e.longitude),n={latitude:e.latitude,longitude:e.longitude,recent:t.days,hourly:t.hours,archive:[],
timezone:t.timezone};try{n.archive=await Rt(e.latitude,e.longitude,y(t.today,-3*365),y(t.today,-6))}catch{}return n}var he=[
/^fcm\.googleapis\.com$/,/^(web\.push|[a-z0-9-]+\.push)\.apple\.com$/,/^updates\.push\.services\.mozilla\.com$/,/^[a-z0-9.-]+\.notify\.windows\.com$/,
/^android\.googleapis\.com$/];function ye(e){try{let t=new URL(e);return t.protocol==="https:"&&he.some(n=>n.test(t.hostname))}catch{
return!1}}function ge(e){try{let t=JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS")||"{}");if(t.default)return t.default}catch{}
return Deno.env.get("SUPABASE_ANON_KEY")||e.headers.get("apikey")||""}async function we(e,t){let{key:n}=e||{},r=(Deno.env.
get("SUPABASE_URL")||"").replace(/\/$/,""),o=ge(t);if(typeof n!="string"||n.length<32)return L({error:"forbidden"},403);
if(!r||!o)return L({error:"function is missing SUPABASE_URL or its API key"},500);let a={apikey:o,"Content-Type":"applic\
ation/json"};o.startsWith("sb_")||(a.Authorization=`Bearer ${o}`);let s=async(d,f={})=>{let l=await fetch(`${r}/rest/v1/\
rpc/${d}`,{method:"POST",headers:a,body:JSON.stringify({k:n,...f})}),c=await l.text();if(!l.ok)throw new Error(`${d}: ${l.
status} ${c}`);return c?JSON.parse(c):null},i;try{i=await s("cron_vapid")}catch(d){if(/forbidden/.test(d.message))return L(
{error:"forbidden"},403);throw d}if(!i||!i.publicKey||!i.privateJwk){let d=await vt();i=await s("cron_vapid",{pub:d.publicKey,
priv:d.privateJwk})}let u=await s("cron_jobs")||[],p=[];for(let d of u){let f=d.subs||[];if(!f.length)continue;let l={...K,
...d.settings||{}},c=f.find(D=>D.tz)?.tz||"Australia/Sydney",h=Y(c),M=d.requests||[],$=M.filter(D=>D.kind==="test"),m=M.
filter(D=>D.kind==="check"),g=d.last_daily!==h.slice(0,10)&&+h.slice(11,13)>=l.notifyHour,S=[],b=null,x=null,E=async D=>{
let _=0;for(let R of f){if(!ye(R.endpoint)){await s("cron_drop_sub",{ep:R.endpoint}),p.push("dropped non-push endpoint");
continue}try{let w=await Ot(R,D,i,R.origin||"mailto:turf-pilot@example.invalid");w===404||w===410?await s("cron_drop_sub",
{ep:R.endpoint}):w>=200&&w<300?_++:p.push(`push ${w}`)}catch(w){p.push(`push error ${w.message}`)}}return _};if($.length&&
await E({title:"Turf Pilot",body:"Notifications are working.",tag:`test-${Date.now()}`}),g||m.length)try{let D=await s("\
cron_user_data",{uid:d.user_id}),_=Gt(D.records||[]);_.settings={...l,..._.settings};let R=await fe(_.settings),w=Y(R.timezone||
c),N=new Set(D.notified||[]),v=St(_,R,w).filter(k=>!N.has(k.key));for(let k of v)await E({title:k.title,body:k.body,tag:k.
key})>0&&S.push(k.key);g&&(x=h.slice(0,10)),p.push(`${d.user_id}: ${v.length} reminder(s)`)}catch(D){b=String(D.message||
D),p.push(b)}($.length||m.length||x||b||S.length)&&await s("cron_done",{uid:d.user_id,keys:S,daily:x,req_ids:M.map(D=>D.
id),err:b})}return L({ok:!0,users:u.length,log:p})}Deno.serve(async e=>{if(e.method!=="POST")return L({error:"POST only"},
405);let t={};try{t=await e.json()}catch{}try{return await we(t,e)}catch(n){return L({error:String(n.message||n)},500)}});
