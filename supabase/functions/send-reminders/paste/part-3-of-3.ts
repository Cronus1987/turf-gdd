// Turf Pilot send-reminders, PART 3 of 3. Paste parts 1, 2 and 3 one after another.
"?"} km/h) and no rain expected. A good time for ${l}.`)}}return i}var $t="temperature_2m_max,temperature_2m_min,precipi\
tation_sum,et0_fao_evapotranspiration",H=e=>Number(e).toFixed(4);function At(e){let t=e.daily;if(!t)return[];let n=(r,o)=>t[r]?
t[r][o]??null:void 0;return t.time.map((r,o)=>{let a={date:r,tMax:t.temperature_2m_max[o],tMin:t.temperature_2m_min[o],rain:t.
precipitation_sum[o],et0:t.et0_fao_evapotranspiration[o]};return t.weather_code?Object.assign(a,{code:n("weather_code",o),
rainProb:n("precipitation_probability_max",o),wind:n("wind_speed_10m_max",o),gust:n("wind_gusts_10m_max",o),windDir:n("w\
ind_direction_10m_dominant",o)}):t.wind_speed_10m_max&&Object.assign(a,{wind:n("wind_speed_10m_max",o),windDir:n("wind_d\
irection_10m_dominant",o)}),a})}var te="weather_code,precipitation_probability_max,wind_speed_10m_max,wind_gusts_10m_max\
,wind_direction_10m_dominant";async function _t(e){let t=await fetch(e);if(!t.ok)throw new Error(`Weather service error ${t.
status}`);return t.json()}async function kt(e,t){let n=await _t(`https://api.open-meteo.com/v1/forecast?latitude=${H(e)}\
&longitude=${H(t)}&daily=${$t},${te}&hourly=soil_temperature_6cm,temperature_2m,relative_humidity_2m,wind_speed_10m,wind\
_gusts_10m,precipitation_probability,precipitation&wind_speed_unit=kmh&current=temperature_2m&past_days=92&forecast_days\
=16&timezone=auto`),r=At(n),o=new Map,a=[],i=n.hourly||{time:[]},d=(n.current&&n.current.time?n.current.time:J(n.timezone)).
slice(0,10),f=w(d,-1),c=w(d,15);i.time.forEach((m,s)=>{let l=i.soil_temperature_6cm[s];if(l!=null){let g=m.slice(0,10);o.
has(g)||o.set(g,[]),o.get(g).push(l)}let p=m.slice(0,10);p>=f&&p<=c&&a.push({time:m,temp:i.temperature_2m[s],rh:i.relative_humidity_2m[s],
wind:i.wind_speed_10m[s],gust:i.wind_gusts_10m[s],rainProb:i.precipitation_probability[s],rain:i.precipitation[s]})});for(let m of r){
let s=o.get(m.date);s&&s.length>=12&&(m.soil=s.reduce((l,p)=>l+p,0)/s.length)}return{days:r,currentTemp:n.current?n.current.
temperature_2m:null,hours:a,timezone:n.timezone,today:d}}var ee="wind_speed_10m_max,wind_direction_10m_dominant";async function Et(e,t,n,r){let o=await _t(`https://archive-api.open-meteo.com/v1/archive?latitude=${H(e)}&longitude=${H(
t)}&start_date=${n}&end_date=${r}&daily=${$t},${ee}&wind_speed_unit=kmh&timezone=auto`);return At(o).filter(a=>a.tMax!=null&&
a.tMin!=null)}var Tt=[{id:"sandy",label:"Sandy",awc:.08,note:"Drains fast and holds little, so it needs smaller, more frequent waterin\
gs."},{id:"loam",label:"Loam",awc:.15,note:"Holds a medium amount of water. The usual garden soil."},{id:"clay",label:"C\
lay",awc:.18,note:"Holds the most water. Water slowly or in two goes so it soaks in rather than running off."}],ne=e=>Tt.
find(t=>t.id===e)||Tt[1];var re=2,oe=60;function ae(e,t){let n=j(e),r=ne(t&&t.soil),o=n?.8:.6,a=n?100:150,i=r.awc*a;return{cool:n,soil:r,kc:o,rootMm:a,
taw:i,raw:i*.5}}var at=e=>e.rain!=null&&e.rain>=re&&(e.src!==T.FORECAST||e.rainProb==null||e.rainProb>=oe);function se(e,t,n,r=14){
if(!e.hasWeather)return null;let o=ae(t.settings,n),a=e.today,i=n&&n.waterDays||[],u=n&&n.sprinklerMmHr>0?n.sprinklerMmHr:
0,d=new Map;for(let p of t.water)d.set(p.date,(d.get(p.date)||0)+(p.mm||0));let f=p=>Math.max(0,Math.min(o.taw,p)),c=o.raw*
.5;for(let p=w(a,-28);p<a;p=w(p,1)){let g=e.day(p);c=f(c-(d.get(p)||0)+(g.et0||0)*o.kc-(at(g)?g.rain:0))}let m=c,s=[],l=e.
forecastEnd&&e.forecastEnd<w(a,r-1)?e.forecastEnd:w(a,r-1);for(let p=a;p<=l;p=w(p,1)){let g=e.day(p);if(g.src===T.NORMAL)
break;let D=d.get(p)||0,h={date:p,mm:0,minutes:null,logged:D,held:null,rain:at(g)?g.rain:0,rainProb:g.rainProb??null,depletion:c};
if(D>0)c=f(c-D);else if(c>=o.raw&&(!i.length||i.includes(O(p)))){let y=0,x=null;for(let b=0;b<=2;b++){let M=e.day(w(p,b));
M.src!==T.NORMAL&&at(M)&&(y+=M.rain,x=x||M.date)}y>0&&c-y<o.raw?h.held={rain:y,date:x}:(h.mm=Math.max(1,Math.ceil(c-y)),
h.minutes=u?Math.round(h.mm/u*60):null,c=0)}c=f(c+(g.et0||0)*o.kc-h.rain),s.push(h)}return{...o,depletion:m,fullPct:o.taw>
0?Math.round((1-m/o.taw)*100):100,days:s,rate:u,allowed:i}}var ie=e=>e>=90?`${Math.floor(e/60)} h ${e%60?`${e%60} min`:""}`.trim():`${e} min`;function Nt(e,t,n){let r=[],o=Z(e);for(let a of I(e)){let i=ot(e,a),u=se(t.forSettings(i.settings),i,a,3),d=u&&u.days[0];
!d||d.date!==n||!(d.mm>0)||r.push({key:`water-${n}${o?`-z${a.id}`:""}`,title:`${o?`${a.name}: w`:"W"}ater ${_(d.mm,0)} m\
m today`,body:`The soil has dried to the refill point and no useful rain is due.${d.minutes?` That's about ${ie(d.minutes)}\
 at ${_(u.rate,1)} mm/h.`:""} Tap Done on Home once you've watered.`})}return r}var Rt={zone:"zones",product:"products",primo:"primo",mow:"mows",input:"inputs",water:"water"};function Ct(e){let t=xt();for(let n of e)n.deleted||(n.kind==="settings"?t.settings={...U,...n.data}:Rt[n.kind]&&t[Rt[n.
kind]].push(n.data));return t}var R=new TextEncoder;function V(e){let t=e instanceof Uint8Array?e:new Uint8Array(e),n="";for(let r of t)n+=String.fromCharCode(
r);return btoa(n).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")}function vt(e){for(e=e.replace(/-/g,"+").replace(
/_/g,"/");e.length%4;)e+="=";let t=atob(e),n=new Uint8Array(t.length);for(let r=0;r<t.length;r++)n[r]=t.charCodeAt(r);return n}
var F=(...e)=>{let t=e.reduce((o,a)=>o+a.length,0),n=new Uint8Array(t),r=0;for(let o of e)n.set(o,r),r+=o.length;return n};
async function B(e,t){let n=await crypto.subtle.importKey("raw",e,{name:"HMAC",hash:"SHA-256"},!1,["sign"]);return new Uint8Array(
await crypto.subtle.sign("HMAC",n,t))}async function Gt(){let e=await crypto.subtle.generateKey({name:"ECDSA",namedCurve:"\
P-256"},!0,["sign","verify"]),t=new Uint8Array(await crypto.subtle.exportKey("raw",e.publicKey)),n=await crypto.subtle.exportKey(
"jwk",e.privateKey);return{publicKey:V(t),privateJwk:JSON.stringify({kty:n.kty,crv:n.crv,x:n.x,y:n.y,d:n.d})}}async function le(e,t,n){
let r=new URL(e).origin,o=V(R.encode(JSON.stringify({typ:"JWT",alg:"ES256"}))),a=V(R.encode(JSON.stringify({aud:r,exp:Math.
floor(Date.now()/1e3)+12*3600,sub:n}))),i=await crypto.subtle.importKey("jwk",{...JSON.parse(t.privateJwk),ext:!0},{name:"\
ECDSA",namedCurve:"P-256"},!1,["sign"]),u=new Uint8Array(await crypto.subtle.sign({name:"ECDSA",hash:"SHA-256"},i,R.encode(
`${o}.${a}`)));return`vapid t=${o}.${a}.${V(u)}, k=${t.publicKey}`}async function ce(e,t){let n=vt(e.p256dh),r=vt(e.auth),
o=await crypto.subtle.generateKey({name:"ECDH",namedCurve:"P-256"},!0,["deriveBits"]),a=new Uint8Array(await crypto.subtle.
exportKey("raw",o.publicKey)),i=await crypto.subtle.importKey("raw",n,{name:"ECDH",namedCurve:"P-256"},!1,[]),u=new Uint8Array(
await crypto.subtle.deriveBits({name:"ECDH",public:i},o.privateKey,256)),d=await B(r,u),f=(await B(d,F(R.encode("WebPush\
: info\0"),n,a,new Uint8Array([1])))).slice(0,32),c=crypto.getRandomValues(new Uint8Array(16)),m=await B(c,f),s=(await B(
m,F(R.encode("Content-Encoding: aes128gcm\0"),new Uint8Array([1])))).slice(0,16),l=(await B(m,F(R.encode("Content-Encodi\
ng: nonce\0"),new Uint8Array([1])))).slice(0,12),p=await crypto.subtle.importKey("raw",s,"AES-GCM",!1,["encrypt"]),g=F(typeof t==
"string"?R.encode(t):t,new Uint8Array([2])),D=new Uint8Array(await crypto.subtle.encrypt({name:"AES-GCM",iv:l},p,g)),h=new Uint8Array(
21+a.length);return h.set(c,0),new DataView(h.buffer).setUint32(16,4096),h[20]=a.length,h.set(a,21),F(h,D)}async function Pt(e,t,n,r,o=86400){
let a=await ce({p256dh:e.p256dh,auth:e.auth},JSON.stringify(t)),i=await fetch(e.endpoint,{method:"POST",headers:{Authorization:await le(
e.endpoint,n,r),TTL:String(o),"Content-Encoding":"aes128gcm","Content-Type":"application/octet-stream",Urgency:"normal"},
body:a});try{await i.text()}catch{}return i.status}function G(e,t=200){return new Response(JSON.stringify(e),{status:t,headers:{"Content-Type":"application/json"}})}async function ue(e){
let t=await kt(e.latitude,e.longitude),n={latitude:e.latitude,longitude:e.longitude,recent:t.days,hourly:t.hours,archive:[],
timezone:t.timezone};try{n.archive=await Et(e.latitude,e.longitude,w(t.today,-3*365),w(t.today,-6))}catch{}return n}var de=[
/^fcm\.googleapis\.com$/,/^(web\.push|[a-z0-9-]+\.push)\.apple\.com$/,/^updates\.push\.services\.mozilla\.com$/,/^[a-z0-9.-]+\.notify\.windows\.com$/,
/^android\.googleapis\.com$/];function pe(e){try{let t=new URL(e);return t.protocol==="https:"&&de.some(n=>n.test(t.hostname))}catch{
return!1}}function he(e){try{let t=JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS")||"{}");if(t.default)return t.default}catch{}
return Deno.env.get("SUPABASE_ANON_KEY")||e.headers.get("apikey")||""}async function fe(e,t){let{key:n}=e||{},r=(Deno.env.
get("SUPABASE_URL")||"").replace(/\/$/,""),o=he(t);if(typeof n!="string"||n.length<32)return G({error:"forbidden"},403);
if(!r||!o)return G({error:"function is missing SUPABASE_URL or its API key"},500);let a={apikey:o,"Content-Type":"applic\
ation/json"};o.startsWith("sb_")||(a.Authorization=`Bearer ${o}`);let i=async(c,m={})=>{let s=await fetch(`${r}/rest/v1/\
rpc/${c}`,{method:"POST",headers:a,body:JSON.stringify({k:n,...m})}),l=await s.text();if(!s.ok)throw new Error(`${c}: ${s.
status} ${l}`);return l?JSON.parse(l):null},u;try{u=await i("cron_vapid")}catch(c){if(/forbidden/.test(c.message))return G(
{error:"forbidden"},403);throw c}if(!u||!u.publicKey||!u.privateJwk){let c=await Gt();u=await i("cron_vapid",{pub:c.publicKey,
priv:c.privateJwk})}let d=await i("cron_jobs")||[],f=[];for(let c of d){let m=c.subs||[];if(!m.length)continue;let s={...U,
...c.settings||{}},l=m.find($=>$.tz)?.tz||"Australia/Sydney",p=J(l),g=c.requests||[],D=g.filter($=>$.kind==="test"),h=g.
filter($=>$.kind==="check"),y=c.last_daily!==p.slice(0,10)&&+p.slice(11,13)>=s.notifyHour,x=s.waterNotify!==!1,b=+p.slice(
11,13)===(s.waterHour??6),M=`water-chk-${p.slice(0,10)}`,k=[],E=null,Y=null,st=async $=>{let P=0;for(let N of m){if(!pe(
N.endpoint)){await i("cron_drop_sub",{ep:N.endpoint}),f.push("dropped non-push endpoint");continue}try{let A=await Pt(N,
$,u,N.origin||"mailto:turf-pilot@example.invalid");A===404||A===410?await i("cron_drop_sub",{ep:N.endpoint}):A>=200&&A<300?
P++:f.push(`push ${A}`)}catch(A){f.push(`push error ${A.message}`)}}return P};if(D.length&&await st({title:"Turf Pilot",
body:"Notifications are working.",tag:`test-${Date.now()}`}),y||h.length||x&&b)try{let $=await i("cron_user_data",{uid:c.
user_id}),P=new Set($.notified||[]),N=y||h.length;if(!N&&P.has(M))continue;let A=Ct($.records||[]);A.settings={...s,...A.
settings};let q=await ue(A.settings),it=J(q.timezone||l),lt=it.slice(0,10),ct=x&&+p.slice(11,13)>=(s.waterHour??6),Ot=ct?
Nt(A,new L(q,A.settings,lt),lt):[];ct&&k.push(M);let ut=[...N?St(A,q,it):[],...Ot].filter(C=>!P.has(C.key));for(let C of ut)
await st({title:C.title,body:C.body,tag:C.key})>0&&k.push(C.key);y&&(Y=p.slice(0,10)),f.push(`${c.user_id}: ${ut.length}\
 reminder(s)`)}catch($){E=String($.message||$),f.push(E)}(D.length||h.length||Y||E||k.length)&&await i("cron_done",{uid:c.
user_id,keys:k,daily:Y,req_ids:g.map($=>$.id),err:E})}return G({ok:!0,users:d.length,log:f})}Deno.serve(async e=>{if(e.method!==
"POST")return G({error:"POST only"},405);let t={};try{t=await e.json()}catch{}try{return await fe(t,e)}catch(n){return G(
{error:String(n.message||n)},500)}});
