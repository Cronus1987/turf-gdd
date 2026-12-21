// Turf Pilot send-reminders, PART 3 of 3. Paste parts 1, 2 and 3 one after another.
daily;if(!t)return[];let n=(r,o)=>t[r]?t[r][o]??null:void 0;return t.time.map((r,o)=>{let a={date:r,tMax:t.temperature_2m_max[o],
tMin:t.temperature_2m_min[o],rain:t.precipitation_sum[o],et0:t.et0_fao_evapotranspiration[o]};return t.weather_code?Object.
assign(a,{code:n("weather_code",o),rainProb:n("precipitation_probability_max",o),wind:n("wind_speed_10m_max",o),gust:n("\
wind_gusts_10m_max",o),windDir:n("wind_direction_10m_dominant",o)}):t.wind_speed_10m_max&&Object.assign(a,{wind:n("wind_\
speed_10m_max",o),windDir:n("wind_direction_10m_dominant",o)}),a})}var Vt="weather_code,precipitation_probability_max,wi\
nd_speed_10m_max,wind_gusts_10m_max,wind_direction_10m_dominant";async function wt(e){let t=await fetch(e);if(!t.ok)throw new Error(
`Weather service error ${t.status}`);return t.json()}async function bt(e,t){let n=await wt(`https://api.open-meteo.com/v\
1/forecast?latitude=${B(e)}&longitude=${B(t)}&daily=${yt},${Vt}&hourly=soil_temperature_6cm,temperature_2m,relative_humi\
dity_2m,wind_speed_10m,wind_gusts_10m,precipitation_probability,precipitation&wind_speed_unit=kmh&current=temperature_2m\
&past_days=92&forecast_days=16&timezone=auto`),r=gt(n),o=new Map,a=[],s=n.hourly||{time:[]},u=(n.current&&n.current.time?
n.current.time:W(n.timezone)).slice(0,10),p=y(u,-1),d=y(u,15);s.time.forEach((f,i)=>{let c=s.soil_temperature_6cm[i];if(c!=
null){let w=f.slice(0,10);o.has(w)||o.set(w,[]),o.get(w).push(c)}let m=f.slice(0,10);m>=p&&m<=d&&a.push({time:f,temp:s.temperature_2m[i],
rh:s.relative_humidity_2m[i],wind:s.wind_speed_10m[i],gust:s.wind_gusts_10m[i],rainProb:s.precipitation_probability[i],rain:s.
precipitation[i]})});for(let f of r){let i=o.get(f.date);i&&i.length>=12&&(f.soil=i.reduce((c,m)=>c+m,0)/i.length)}return{
days:r,currentTemp:n.current?n.current.temperature_2m:null,hours:a,timezone:n.timezone,today:u}}var Yt="wind_speed_10m_m\
ax,wind_direction_10m_dominant";async function Mt(e,t,n,r){let o=await wt(`https://archive-api.open-meteo.com/v1/archive?latitude=${B(e)}&longitude=${B(
t)}&start_date=${n}&end_date=${r}&daily=${yt},${Yt}&wind_speed_unit=kmh&timezone=auto`);return gt(o).filter(a=>a.tMax!=null&&
a.tMin!=null)}var ut={PGR:{name:"PGR",label:"PGR window",short:"PGR",categories:[],icon:"flower-2"},FERT:{name:"FERT",label:"\
Fertiliser",short:"Fertiliser",categories:["FERT_GRANULAR","FERT_LIQUID"],icon:"wheat"},PRE_EM:{name:"PRE_EM",label:"Pre\
-emergent",short:"Pre-em",categories:["PRE_EM"],icon:"shield"},WETTING:{name:"WETTING",label:"Wetting agent",short:"Wett\
ing",categories:["WETTING"],icon:"droplet"}},xt=e=>ut[e.kind]||ut.FERT,Zt=e=>e.endDate||e.date;var Dt=(e,t)=>e===t||e===P||t===P;function qt(e,t,n=e.date){if(e.kind==="PGR")return null;if(e.loggedId){let s=t.find(l=>l.
id===e.loggedId);if(s)return s}let r=xt(e).categories,o=null,a=99;for(let s of t){if(!r.includes(tt(s.category).name)||!Dt(
s.zoneId??0,e.zoneId??0))continue;let l=Math.abs(z(n,s.date));l<=14&&l<a&&(o=s,a=l)}return o}function Qt(e,t){if(!t.soil||
t.kind!=="PRE_EM")return{date:t.date,basis:null};let n=t.soil==="spring",r=e.range(y(t.date,-60),y(t.date,75)).filter(l=>l.
soil!=null&&l.src!==G.NORMAL);if(r.length<5)return{date:t.date,basis:n?"Follows soil temperature (13\xB0C)":"Follows soi\
l temperature (21\xB0C)"};let o=l=>{let u=r.slice(Math.max(0,l-4),l+1);return u.reduce((p,d)=>p+d.soil,0)/u.length};for(let l=4;l<
r.length;l++)if(n?o(l)>=13:o(l)<=21){let u=r[l].date,p=u>e.today;return{date:u,basis:`${n?p?"Soil forecast to reach 13\xB0C":
"Soil reached 13\xB0C":p?"Soil forecast to drop below 21\xB0C":"Soil dropped below 21\xB0C"} ${T.pretty(u)}`}}let a=r[r.
length-1],s=Math.round(o(r.length-1));return{date:a.date>=t.date?y(a.date,1):t.date,basis:n?`Waiting for soil to reach 1\
3\xB0C (now ${s}\xB0C)`:`Waiting for soil to drop below 21\xB0C (now ${s}\xB0C)`}}function Xt(e,t,n=14,r=14){let o=e.today,
a=[];for(let s of t.plan||[]){let l=Qt(e,s);if(!(l.date<y(o,-r)||l.date>y(o,n))){if(s.kind==="PGR"){if(t.primo.some(u=>Dt(
u.zoneId??0,s.zoneId??0)&&u.date>=s.date&&u.date<=Zt(s)))continue}else if(qt(s,t.inputs,l.date))continue;a.push({item:s,
date:l.date,basis:l.basis})}}return a.sort((s,l)=>s.date.localeCompare(l.date))}function te(e,t){let n=[],r=et(t);for(let o of Xt(e,t,3,0)){let a=o.item,s=xt(a),l=r?`${Pt(t,a.zoneId??0)}: `:"",u=z(e.today,
o.date),p=u===0?"today":u===1?"tomorrow":`on ${T.pretty(o.date)}`,d;if(a.kind==="PGR")d=`Your PGR window opens ${p}. Log\
 your first application when you spray and the GDD model takes it from there.`;else{let f=a.rate>0?`${a.product||s.label}\
 at ${_(a.rate,3)} ${a.rateUnit}`:a.nKg>0?`${s.label.toLowerCase()} (${_(a.nKg,3)} kg N/100 m\xB2)`:s.label.toLowerCase();
d=`Planned ${p}: ${f}.${o.basis?` ${o.basis}.`:""} Tap Log it in Logs > Planner when it's done.`}n.push({key:`plan-${a.id}\
-${o.date}`,title:`${l}${s.label} ${a.kind==="PGR"?"opens":"planned"} ${p}`,body:d})}return n}var $t={zone:"zones",product:"products",primo:"primo",mow:"mows",input:"inputs",water:"water",plan:"plan"};function St(e){let t=ht();for(let n of e)n.deleted||(n.kind==="settings"?t.settings={...L,...n.data}:$t[n.kind]&&t[$t[n.
kind]].push(n.data));return t}var N=new TextEncoder;function H(e){let t=e instanceof Uint8Array?e:new Uint8Array(e),n="";for(let r of t)n+=String.fromCharCode(
r);return btoa(n).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")}function At(e){for(e=e.replace(/-/g,"+").replace(
/_/g,"/");e.length%4;)e+="=";let t=atob(e),n=new Uint8Array(t.length);for(let r=0;r<t.length;r++)n[r]=t.charCodeAt(r);return n}
var I=(...e)=>{let t=e.reduce((o,a)=>o+a.length,0),n=new Uint8Array(t),r=0;for(let o of e)n.set(o,r),r+=o.length;return n};
async function O(e,t){let n=await crypto.subtle.importKey("raw",e,{name:"HMAC",hash:"SHA-256"},!1,["sign"]);return new Uint8Array(
await crypto.subtle.sign("HMAC",n,t))}async function _t(){let e=await crypto.subtle.generateKey({name:"ECDSA",namedCurve:"\
P-256"},!0,["sign","verify"]),t=new Uint8Array(await crypto.subtle.exportKey("raw",e.publicKey)),n=await crypto.subtle.exportKey(
"jwk",e.privateKey);return{publicKey:H(t),privateJwk:JSON.stringify({kty:n.kty,crv:n.crv,x:n.x,y:n.y,d:n.d})}}async function ee(e,t,n){
let r=new URL(e).origin,o=H(N.encode(JSON.stringify({typ:"JWT",alg:"ES256"}))),a=H(N.encode(JSON.stringify({aud:r,exp:Math.
floor(Date.now()/1e3)+12*3600,sub:n}))),s=await crypto.subtle.importKey("jwk",{...JSON.parse(t.privateJwk),ext:!0},{name:"\
ECDSA",namedCurve:"P-256"},!1,["sign"]),l=new Uint8Array(await crypto.subtle.sign({name:"ECDSA",hash:"SHA-256"},s,N.encode(
`${o}.${a}`)));return`vapid t=${o}.${a}.${H(l)}, k=${t.publicKey}`}async function ne(e,t){let n=At(e.p256dh),r=At(e.auth),
o=await crypto.subtle.generateKey({name:"ECDH",namedCurve:"P-256"},!0,["deriveBits"]),a=new Uint8Array(await crypto.subtle.
exportKey("raw",o.publicKey)),s=await crypto.subtle.importKey("raw",n,{name:"ECDH",namedCurve:"P-256"},!1,[]),l=new Uint8Array(
await crypto.subtle.deriveBits({name:"ECDH",public:s},o.privateKey,256)),u=await O(r,l),p=(await O(u,I(N.encode("WebPush\
: info\0"),n,a,new Uint8Array([1])))).slice(0,32),d=crypto.getRandomValues(new Uint8Array(16)),f=await O(d,p),i=(await O(
f,I(N.encode("Content-Encoding: aes128gcm\0"),new Uint8Array([1])))).slice(0,16),c=(await O(f,I(N.encode("Content-Encodi\
ng: nonce\0"),new Uint8Array([1])))).slice(0,12),m=await crypto.subtle.importKey("raw",i,"AES-GCM",!1,["encrypt"]),w=I(typeof t==
"string"?N.encode(t):t,new Uint8Array([2])),S=new Uint8Array(await crypto.subtle.encrypt({name:"AES-GCM",iv:c},m,w)),h=new Uint8Array(
21+a.length);return h.set(d,0),new DataView(h.buffer).setUint32(16,4096),h[20]=a.length,h.set(a,21),I(h,S)}async function Et(e,t,n,r,o=86400){
let a=await ne({p256dh:e.p256dh,auth:e.auth},JSON.stringify(t)),s=await fetch(e.endpoint,{method:"POST",headers:{Authorization:await ee(
e.endpoint,n,r),TTL:String(o),"Content-Encoding":"aes128gcm","Content-Type":"application/octet-stream",Urgency:"normal"},
body:a});try{await s.text()}catch{}return s.status}function v(e,t=200){return new Response(JSON.stringify(e),{status:t,headers:{"Content-Type":"application/json"}})}async function re(e){
let t=await bt(e.latitude,e.longitude),n={latitude:e.latitude,longitude:e.longitude,recent:t.days,hourly:t.hours,archive:[],
timezone:t.timezone};try{n.archive=await Mt(e.latitude,e.longitude,y(t.today,-3*365),y(t.today,-6))}catch{}return n}var oe=[
/^fcm\.googleapis\.com$/,/^(web\.push|[a-z0-9-]+\.push)\.apple\.com$/,/^updates\.push\.services\.mozilla\.com$/,/^[a-z0-9.-]+\.notify\.windows\.com$/,
/^android\.googleapis\.com$/];function ae(e){try{let t=new URL(e);return t.protocol==="https:"&&oe.some(n=>n.test(t.hostname))}catch{
return!1}}function se(e){try{let t=JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS")||"{}");if(t.default)return t.default}catch{}
return Deno.env.get("SUPABASE_ANON_KEY")||e.headers.get("apikey")||""}async function ie(e,t){let{key:n}=e||{},r=(Deno.env.
get("SUPABASE_URL")||"").replace(/\/$/,""),o=se(t);if(typeof n!="string"||n.length<32)return v({error:"forbidden"},403);
if(!r||!o)return v({error:"function is missing SUPABASE_URL or its API key"},500);let a={apikey:o,"Content-Type":"applic\
ation/json"};o.startsWith("sb_")||(a.Authorization=`Bearer ${o}`);let s=async(d,f={})=>{let i=await fetch(`${r}/rest/v1/\
rpc/${d}`,{method:"POST",headers:a,body:JSON.stringify({k:n,...f})}),c=await i.text();if(!i.ok)throw new Error(`${d}: ${i.
status} ${c}`);return c?JSON.parse(c):null},l;try{l=await s("cron_vapid")}catch(d){if(/forbidden/.test(d.message))return v(
{error:"forbidden"},403);throw d}if(!l||!l.publicKey||!l.privateJwk){let d=await _t();l=await s("cron_vapid",{pub:d.publicKey,
priv:d.privateJwk})}let u=await s("cron_jobs")||[],p=[];for(let d of u){let f=d.subs||[];if(!f.length)continue;let i={...L,
...d.settings||{}},c=f.find(x=>x.tz)?.tz||"Australia/Sydney",m=W(c),w=d.requests||[],S=w.filter(x=>x.kind==="test"),h=w.
filter(x=>x.kind==="check"),g=d.last_daily!==m.slice(0,10)&&+m.slice(11,13)>=i.notifyHour,$=[],b=null,M=null,k=async x=>{
let R=0;for(let E of f){if(!ae(E.endpoint)){await s("cron_drop_sub",{ep:E.endpoint}),p.push("dropped non-push endpoint");
continue}try{let A=await Et(E,x,l,E.origin||"mailto:turf-pilot@example.invalid");A===404||A===410?await s("cron_drop_sub",
{ep:E.endpoint}):A>=200&&A<300?R++:p.push(`push ${A}`)}catch(A){p.push(`push error ${A.message}`)}}return R};if(S.length&&
await k({title:"Turf Pilot",body:"Notifications are working.",tag:`test-${Date.now()}`}),g||h.length)try{let x=await s("\
cron_user_data",{uid:d.user_id}),R=St(x.records||[]);R.settings={...i,...R.settings};let E=await re(R.settings),A=W(E.timezone||
c),kt=new Set(x.notified||[]),nt=mt(R,E,A).filter(C=>!kt.has(C.key));for(let C of nt)await k({title:C.title,body:C.body,
tag:C.key})>0&&$.push(C.key);g&&(M=m.slice(0,10)),p.push(`${d.user_id}: ${nt.length} reminder(s)`)}catch(x){b=String(x.message||
x),p.push(b)}(S.length||h.length||M||b||$.length)&&await s("cron_done",{uid:d.user_id,keys:$,daily:M,req_ids:w.map(x=>x.
id),err:b})}return v({ok:!0,users:u.length,log:p})}Deno.serve(async e=>{if(e.method!=="POST")return v({error:"POST only"},
405);let t={};try{t=await e.json()}catch{}try{return await ie(t,e)}catch(n){return v({error:String(n.message||n)},500)}});
