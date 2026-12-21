// Turf Pilot send-reminders, PART 3 of 3. Paste parts 1, 2 and 3 one after another.
{key:l,title:u,body:f}))},h=!1,d=!1,m=j(e);for(let l of W(e)){let u=jt(e,l),f=m?`${l.name}: `:"",w=p=>m&&p===I?"":m?`-z${l.
id}`:"";if(o.primoNotify){let p=a.cycle(u);if(p.last){let g=Math.trunc(p.fraction*100),$=p.predicted?G.pretty(p.predicted):
"soon";p.fraction>=1?c(`primo-due-${p.last.id}${w(p.last.zoneId??0)}`,`${f}Time to reapply PGR`,`${Math.trunc(p.gddSince)}\
 of ${Math.trunc(p.threshold)} GDD since ${G.pretty(p.last.date)}. Reapply now to avoid rebound growth.`):g>=o.warnPercent&&
c(`primo-warn-${p.last.id}${w(p.last.zoneId??0)}`,`${f}PGR reapply coming up`,`${g}% of the interval used (${Math.trunc(
p.gddSince)}/${Math.trunc(p.threshold)} GDD). Predicted reapply: ${$}.`),p.predicted&&p.predicted<=y(r,3)&&(h=!0)}}let x=a.
activeDues(u);if(x.some(p=>p.entry.form===Ht.LIQUID&&p.date&&p.date<=y(r,3))&&(d=!0),o.inputNotify)for(let p of x)p.date&&
p.date<=r&&c(`input-${p.entry.id}${w(p.entry.zoneId??0)}`,`${f}${p.entry.product} is due again`,`Last applied ${G.pretty(
p.entry.date)} at ${N(p.entry.rate)} ${p.entry.rateUnit}. ${p.basis}.`);if(o.mowReminderSmart){let p=pe(a,u,he(e,l));p.last&&
me(p,r)&&c(`mow-smart-${p.last.id}${w(p.last.zoneId??0)}`,`${f}Time to mow`,`The grass is about ${Math.round(p.heightNowMm)}\
 mm. Mow back to ${N(p.raiseToMm??p.targetMm)} mm, taking off no more than a third.`)}else if(o.mowReminderDays>0){let p=K(
u.mows);if(p){let g=z(p.date,r);g>=o.mowReminderDays&&c(`mow-${p.id}${w(p.zoneId??0)}`,`${f}Time to mow`,`It's been ${g}\
 days since you mowed at ${N(p.heightMm)} mm.`)}}}if(o.inputNotify)for(let l of xe(a,e))c(l.key,l.title,l.body);if(o.weatherAlerts&&
a.hasWeather){let l=a.day(y(r,1));l.src!==C.NORMAL&&(l.tMin!=null&&l.tMin<=1&&c(`frost-${l.date}`,"Frost likely tomorrow",
`Forecast low of ${Math.trunc(l.tMin)}\xB0C. Keep foot and mower traffic off frosted turf until it thaws.`),l.tMax!=null&&
l.tMax>=38&&c(`heat-${l.date}`,"Heat stress day tomorrow",`Forecast high of ${Math.trunc(l.tMax)}\xB0C. Check irrigation an\
d avoid spraying in the heat of the day.`),l.rain!=null&&l.rain>=10&&h&&c(`rain-${l.date}`,"Heavy rain forecast tomorrow",
`${Math.trunc(l.rain)} mm forecast. Your PGR reapplication is due within 3 days, so consider timing it around the rain.`))}
if(o.soilAlerts&&a.hasWeather){let l=a.soilTiming(o.latitude);l&&l.active&&l.alertKey&&c(l.alertKey,l.title,l.body)}if(o.
diseaseAlerts!==!1&&a.hasWeather)for(let l of de(e,t,r))c(l.key,l.title,l.body);if(o.sprayAlerts&&(h||d)){let l=oe(ne(t,
o,2,n));if(l){let u=h?"PGR":"your liquid application",f=l.date===r?"Today":"Tomorrow";c(`spray-${l.date}-${l.morning}`,`\
Good spray window: ${f} ${l.label}`,`Light wind (${l.maxWind!=null?Math.trunc(l.maxWind):"?"} km/h) and no rain expected\
. A good time for ${u}.`)}}return i}var Et="temperature_2m_max,temperature_2m_min,precipitation_sum,et0_fao_evapotranspi\
ration",tt=e=>Number(e).toFixed(4);function _t(e){let t=e.daily;if(!t)return[];let n=(o,r)=>t[o]?t[o][r]??null:void 0;return t.
time.map((o,r)=>{let a={date:o,tMax:t.temperature_2m_max[r],tMin:t.temperature_2m_min[r],rain:t.precipitation_sum[r],et0:t.
et0_fao_evapotranspiration[r]};return t.weather_code?Object.assign(a,{code:n("weather_code",r),rainProb:n("precipitation\
_probability_max",r),wind:n("wind_speed_10m_max",r),gust:n("wind_gusts_10m_max",r),windDir:n("wind_direction_10m_dominan\
t",r)}):t.wind_speed_10m_max&&Object.assign(a,{wind:n("wind_speed_10m_max",r),windDir:n("wind_direction_10m_dominant",r)}),
a})}var fe="weather_code,precipitation_probability_max,wind_speed_10m_max,wind_gusts_10m_max,wind_direction_10m_dominant";
async function Rt(e){let t=await fetch(e);if(!t.ok)throw new Error(`Weather service error ${t.status}`);return t.json()}
async function Tt(e,t){let n=await Rt(`https://api.open-meteo.com/v1/forecast?latitude=${tt(e)}&longitude=${tt(t)}&daily\
=${Et},${fe}&hourly=soil_temperature_6cm,temperature_2m,relative_humidity_2m,wind_speed_10m,wind_gusts_10m,precipitation\
_probability,precipitation&wind_speed_unit=kmh&current=temperature_2m&past_days=92&forecast_days=16&timezone=auto`),o=_t(
n),r=new Map,a=[],i=n.hourly||{time:[]},c=(n.current&&n.current.time?n.current.time:et(n.timezone)).slice(0,10),h=y(c,-7),
d=y(c,15);i.time.forEach((m,l)=>{let u=i.soil_temperature_6cm[l];if(u!=null){let w=m.slice(0,10);r.has(w)||r.set(w,[]),r.
get(w).push(u)}let f=m.slice(0,10);f>=h&&f<=d&&a.push({time:m,temp:i.temperature_2m[l],rh:i.relative_humidity_2m[l],wind:i.
wind_speed_10m[l],gust:i.wind_gusts_10m[l],rainProb:i.precipitation_probability[l],rain:i.precipitation[l]})});for(let m of o){
let l=r.get(m.date);l&&l.length>=12&&(m.soil=l.reduce((u,f)=>u+f,0)/l.length)}return{days:o,currentTemp:n.current?n.current.
temperature_2m:null,hours:a,timezone:n.timezone,today:c}}var ge="wind_speed_10m_max,wind_direction_10m_dominant";async function Nt(e,t,n,o){let r=await Rt(`https://archive-api.open-meteo.com/v1/archive?latitude=${tt(e)}&longitude=${tt(
t)}&start_date=${n}&end_date=${o}&daily=${Et},${ge}&wind_speed_unit=kmh&timezone=auto`);return _t(r).filter(a=>a.tMax!=null&&
a.tMin!=null)}var bt={PGR:{name:"PGR",label:"PGR window",short:"PGR",categories:[],icon:"flower-2"},FERT:{name:"FERT",label:"\
Fertiliser",short:"Fertiliser",categories:["FERT_GRANULAR","FERT_LIQUID"],icon:"wheat"},PRE_EM:{name:"PRE_EM",label:"Pre\
-emergent",short:"Pre-em",categories:["PRE_EM"],icon:"shield"},WETTING:{name:"WETTING",label:"Wetting agent",short:"Wett\
ing",categories:["WETTING"],icon:"droplet"}},vt=e=>bt[e.kind]||bt.FERT,ye=e=>e.endDate||e.date;var Ct=(e,t)=>e===t||e===I||t===I;function we(e,t,n=e.date){if(e.kind==="PGR")return null;if(e.loggedId){let i=t.find(s=>s.
id===e.loggedId);if(i)return i}let o=vt(e).categories,r=null,a=99;for(let i of t){if(!o.includes(pt(i.category).name)||!Ct(
i.zoneId??0,e.zoneId??0))continue;let s=Math.abs(z(n,i.date));s<=14&&s<a&&(r=i,a=s)}return r}function Me(e,t){if(!t.soil||
t.kind!=="PRE_EM")return{date:t.date,basis:null};let n=t.soil==="spring",o=e.range(y(t.date,-60),y(t.date,75)).filter(s=>s.
soil!=null&&s.src!==C.NORMAL);if(o.length<5)return{date:t.date,basis:n?"Follows soil temperature (13\xB0C)":"Follows soi\
l temperature (21\xB0C)"};let r=s=>{let c=o.slice(Math.max(0,s-4),s+1);return c.reduce((h,d)=>h+d.soil,0)/c.length};for(let s=4;s<
o.length;s++)if(n?r(s)>=13:r(s)<=21){let c=o[s].date,h=c>e.today;return{date:c,basis:`${n?h?"Soil forecast to reach 13\xB0C":
"Soil reached 13\xB0C":h?"Soil forecast to drop below 21\xB0C":"Soil dropped below 21\xB0C"} ${G.pretty(c)}`}}let a=o[o.
length-1],i=Math.round(r(o.length-1));return{date:a.date>=t.date?y(a.date,1):t.date,basis:n?`Waiting for soil to reach 1\
3\xB0C (now ${i}\xB0C)`:`Waiting for soil to drop below 21\xB0C (now ${i}\xB0C)`}}function be(e,t,n=14,o=14){let r=e.today,
a=[];for(let i of t.plan||[]){let s=Me(e,i);if(!(s.date<y(r,-o)||s.date>y(r,n))){if(i.kind==="PGR"){if(t.primo.some(c=>Ct(
c.zoneId??0,i.zoneId??0)&&c.date>=i.date&&c.date<=ye(i)))continue}else if(we(i,t.inputs,s.date))continue;a.push({item:i,
date:s.date,basis:s.basis})}}return a.sort((i,s)=>i.date.localeCompare(s.date))}function xe(e,t){let n=[],o=j(t);for(let r of be(e,t,3,0)){let a=r.item,i=vt(a),s=o?`${Wt(t,a.zoneId??0)}: `:"",c=z(e.today,
r.date),h=c===0?"today":c===1?"tomorrow":`on ${G.pretty(r.date)}`,d;if(a.kind==="PGR")d=`Your PGR window opens ${h}. Log\
 your first application when you spray and the GDD model takes it from there.`;else{let m=a.rate>0?`${a.product||i.label}\
 at ${N(a.rate,3)} ${a.rateUnit}`:a.nKg>0?`${i.label.toLowerCase()} (${N(a.nKg,3)} kg N/100 m\xB2)`:i.label.toLowerCase();
d=`Planned ${h}: ${m}.${r.basis?` ${r.basis}.`:""} Tap Log it in Logs > Planner when it's done.`}n.push({key:`plan-${a.id}\
-${r.date}`,title:`${s}${i.label} ${a.kind==="PGR"?"opens":"planned"} ${h}`,body:d})}return n}var Gt={zone:"zones",product:"products",primo:"primo",mow:"mows",input:"inputs",water:"water",plan:"plan"};function Pt(e){let t=$t();for(let n of e)n.deleted||(n.kind==="settings"?t.settings={...H,...n.data}:Gt[n.kind]&&t[Gt[n.
kind]].push(n.data));return t}var P=new TextEncoder;function nt(e){let t=e instanceof Uint8Array?e:new Uint8Array(e),n="";for(let o of t)n+=String.fromCharCode(
o);return btoa(n).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")}function Ot(e){for(e=e.replace(/-/g,"+").replace(
/_/g,"/");e.length%4;)e+="=";let t=atob(e),n=new Uint8Array(t.length);for(let o=0;o<t.length;o++)n[o]=t.charCodeAt(o);return n}
var J=(...e)=>{let t=e.reduce((r,a)=>r+a.length,0),n=new Uint8Array(t),o=0;for(let r of e)n.set(r,o),o+=r.length;return n};
async function Z(e,t){let n=await crypto.subtle.importKey("raw",e,{name:"HMAC",hash:"SHA-256"},!1,["sign"]);return new Uint8Array(
await crypto.subtle.sign("HMAC",n,t))}async function Lt(){let e=await crypto.subtle.generateKey({name:"ECDSA",namedCurve:"\
P-256"},!0,["sign","verify"]),t=new Uint8Array(await crypto.subtle.exportKey("raw",e.publicKey)),n=await crypto.subtle.exportKey(
"jwk",e.privateKey);return{publicKey:nt(t),privateJwk:JSON.stringify({kty:n.kty,crv:n.crv,x:n.x,y:n.y,d:n.d})}}async function $e(e,t,n){
let o=new URL(e).origin,r=nt(P.encode(JSON.stringify({typ:"JWT",alg:"ES256"}))),a=nt(P.encode(JSON.stringify({aud:o,exp:Math.
floor(Date.now()/1e3)+12*3600,sub:n}))),i=await crypto.subtle.importKey("jwk",{...JSON.parse(t.privateJwk),ext:!0},{name:"\
ECDSA",namedCurve:"P-256"},!1,["sign"]),s=new Uint8Array(await crypto.subtle.sign({name:"ECDSA",hash:"SHA-256"},i,P.encode(
`${r}.${a}`)));return`vapid t=${r}.${a}.${nt(s)}, k=${t.publicKey}`}async function De(e,t){let n=Ot(e.p256dh),o=Ot(e.auth),
r=await crypto.subtle.generateKey({name:"ECDH",namedCurve:"P-256"},!0,["deriveBits"]),a=new Uint8Array(await crypto.subtle.
exportKey("raw",r.publicKey)),i=await crypto.subtle.importKey("raw",n,{name:"ECDH",namedCurve:"P-256"},!1,[]),s=new Uint8Array(
await crypto.subtle.deriveBits({name:"ECDH",public:i},r.privateKey,256)),c=await Z(o,s),h=(await Z(c,J(P.encode("WebPush\
: info\0"),n,a,new Uint8Array([1])))).slice(0,32),d=crypto.getRandomValues(new Uint8Array(16)),m=await Z(d,h),l=(await Z(
m,J(P.encode("Content-Encoding: aes128gcm\0"),new Uint8Array([1])))).slice(0,16),u=(await Z(m,J(P.encode("Content-Encodi\
ng: nonce\0"),new Uint8Array([1])))).slice(0,12),f=await crypto.subtle.importKey("raw",l,"AES-GCM",!1,["encrypt"]),w=J(typeof t==
"string"?P.encode(t):t,new Uint8Array([2])),x=new Uint8Array(await crypto.subtle.encrypt({name:"AES-GCM",iv:u},f,w)),p=new Uint8Array(
21+a.length);return p.set(d,0),new DataView(p.buffer).setUint32(16,4096),p[20]=a.length,p.set(a,21),J(p,x)}async function It(e,t,n,o,r=86400){
let a=await De({p256dh:e.p256dh,auth:e.auth},JSON.stringify(t)),i=await fetch(e.endpoint,{method:"POST",headers:{Authorization:await $e(
e.endpoint,n,o),TTL:String(r),"Content-Encoding":"aes128gcm","Content-Type":"application/octet-stream",Urgency:"normal"},
body:a});try{await i.text()}catch{}return i.status}function U(e,t=200){return new Response(JSON.stringify(e),{status:t,headers:{"Content-Type":"application/json"}})}async function Se(e){
let t=await Tt(e.latitude,e.longitude),n={latitude:e.latitude,longitude:e.longitude,recent:t.days,hourly:t.hours,archive:[],
timezone:t.timezone};try{n.archive=await Nt(e.latitude,e.longitude,y(t.today,-3*365),y(t.today,-6))}catch{}return n}var ke=[
/^fcm\.googleapis\.com$/,/^(web\.push|[a-z0-9-]+\.push)\.apple\.com$/,/^updates\.push\.services\.mozilla\.com$/,/^[a-z0-9.-]+\.notify\.windows\.com$/,
/^android\.googleapis\.com$/];function Ae(e){try{let t=new URL(e);return t.protocol==="https:"&&ke.some(n=>n.test(t.hostname))}catch{
return!1}}function Ee(e){try{let t=JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS")||"{}");if(t.default)return t.default}catch{}
return Deno.env.get("SUPABASE_ANON_KEY")||e.headers.get("apikey")||""}async function _e(e,t){let{key:n}=e||{},o=(Deno.env.
get("SUPABASE_URL")||"").replace(/\/$/,""),r=Ee(t);if(typeof n!="string"||n.length<32)return U({error:"forbidden"},403);
if(!o||!r)return U({error:"function is missing SUPABASE_URL or its API key"},500);let a={apikey:r,"Content-Type":"applic\
ation/json"};r.startsWith("sb_")||(a.Authorization=`Bearer ${r}`);let i=async(d,m={})=>{let l=await fetch(`${o}/rest/v1/\
rpc/${d}`,{method:"POST",headers:a,body:JSON.stringify({k:n,...m})}),u=await l.text();if(!l.ok)throw new Error(`${d}: ${l.
status} ${u}`);return u?JSON.parse(u):null},s;try{s=await i("cron_vapid")}catch(d){if(/forbidden/.test(d.message))return U(
{error:"forbidden"},403);throw d}if(!s||!s.publicKey||!s.privateJwk){let d=await Lt();s=await i("cron_vapid",{pub:d.publicKey,
priv:d.privateJwk})}let c=await i("cron_jobs")||[],h=[];for(let d of c){let m=d.subs||[];if(!m.length)continue;let l={...H,
...d.settings||{}},u=m.find(S=>S.tz)?.tz||"Australia/Sydney",f=et(u),w=d.requests||[],x=w.filter(S=>S.kind==="test"),p=w.
filter(S=>S.kind==="check"),g=d.last_daily!==f.slice(0,10)&&+f.slice(11,13)>=l.notifyHour,$=[],b=null,D=null,R=async S=>{
let E=0;for(let T of m){if(!Ae(T.endpoint)){await i("cron_drop_sub",{ep:T.endpoint}),h.push("dropped non-push endpoint");
continue}try{let M=await It(T,S,s,T.origin||"mailto:turf-pilot@example.invalid");M===404||M===410?await i("cron_drop_sub",
{ep:T.endpoint}):M>=200&&M<300?E++:h.push(`push ${M}`)}catch(M){h.push(`push error ${M.message}`)}}return E};if(x.length&&
await R({title:"Turf Pilot",body:"Notifications are working.",tag:`test-${Date.now()}`}),g||p.length)try{let S=await i("\
cron_user_data",{uid:d.user_id}),E=Pt(S.records||[]);E.settings={...l,...E.settings};let T=await Se(E.settings),M=et(T.timezone||
u),v=new Set(S.notified||[]),O=At(E,T,M).filter(_=>!v.has(_.key));for(let _ of O)await R({title:_.title,body:_.body,tag:_.
key})>0&&$.push(_.key);g&&(D=f.slice(0,10)),h.push(`${d.user_id}: ${O.length} reminder(s)`)}catch(S){b=String(S.message||
S),h.push(b)}(x.length||p.length||D||b||$.length)&&await i("cron_done",{uid:d.user_id,keys:$,daily:D,req_ids:w.map(S=>S.
id),err:b})}return U({ok:!0,users:c.length,log:h})}Deno.serve(async e=>{if(e.method!=="POST")return U({error:"POST only"},
405);let t={};try{t=await e.json()}catch{}try{return await _e(t,e)}catch(n){return U({error:String(n.message||n)},500)}});
