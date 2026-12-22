// Turf Pilot send-reminders, PART 1 of 3. Paste parts 1, 2 and 3 one after another.
function dt(t){let[e,n,r]=t.split("-").map(Number);return Date.UTC(e,n-1,r)}function ve(t){return new Date(t).toISOString().
slice(0,10)}function w(t,e){return ve(dt(t)+e*864e5)}function mt(t,e){return Math.round((dt(e)-dt(t))/864e5)}function V(t){
return(new Date(dt(t)).getUTCDay()+6)%7}function gt(t){let e=new Intl.DateTimeFormat("en-CA",{timeZone:t||void 0,year:"numeric",month:"2-digit",day:"2-digit",hour:"\
2-digit",minute:"2-digit",hourCycle:"h23"}),n=Object.fromEntries(e.formatToParts(new Date).map(r=>[r.type,r.value]));return`${n.
year}-${n.month}-${n.day}T${n.hour}:${n.minute}`}var Pt=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","No\
v","Dec"],bt=["January","February","March","April","May","June","July","August","September","October","November","Decemb\
er"],Ut=["Mon","Tue","Wed","Thu","Fri","Sat","Sun"],Ce=["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","S\
unday"],z={dowShort:t=>Ut[V(t)],dmy:t=>`${+t.slice(8,10)} ${Pt[+t.slice(5,7)-1]}`,pretty:t=>`${Ut[V(t)]} ${+t.slice(8,10)}\
 ${Pt[+t.slice(5,7)-1]}`,long:t=>`${Ce[V(t)]} ${+t.slice(8,10)} ${bt[+t.slice(5,7)-1]}`,monthYear:t=>`${bt[+t.slice(5,7)-
1]} ${t.slice(0,4)}`,month:t=>bt[t-1]};function N(t,e=2){if(t==null||isNaN(t))return"\u2013";if(e===0)return String(Math.round(t));let n=Number(t).toFixed(e);return n.
includes(".")?n.replace(/0+$/,"").replace(/\.$/,""):n}function Ft(t){let e=Math.floor(t/60)%24,n=t%60,r=e%12===0?12:e%12,
o=e<12?"am":"pm";return n===0?`${r}${o}`:`${r}:${String(n).padStart(2,"0")}${o}`}function Oe(){return Date.now()*1e3+Math.
floor(Math.random()*1e3)}var Qt=1,v=0,Le=1.4,U={locationName:"Dubbo, NSW",latitude:-32.25,longitude:148.6,modelPreset:"c\
ouch_220",baseTempC:10,reapplyGdd:220,warnPercent:90,lawnAreaM2:100,primoConcGPerL:120,defaultRateMl:0,themeMode:0,dynamicColor:!1,
notifyHour:7,primoNotify:!0,inputNotify:!0,weatherAlerts:!0,mowReminderDays:0,defaultMowHeightMm:15,mowHeightMm:0,mowReminderSmart:!1,
waterNotify:!0,waterHour:6,amStartMin:420,amEndMin:600,pmStartMin:1140,pmEndMin:1230,maxWindKmh:20,sprayAlerts:!0,defaultTrendDays:30,
nTargetKgPer100m2:0,nSeasonStartMonth:0,soilAlerts:!0,stressAlerts:!0,herbHeatC:30,pgrHeatC:35,liquidHeatC:35,granularHeatC:38,
frostC:2,autoBackup:!1,backupTreeUri:"",lastAutoBackup:0,selectedZoneId:Qt,primoPricePerL:0,pgrProductId:0,diseaseAlerts:!0,
diseaseOff:"",dollarSpotPct:20};var Dt=[{id:"couch_220",label:"Couch / bermuda, e.g. TifTuf",short:"Couch",base:10,threshold:220,cool:!1,note:"Base 10\xB0C\
, reapply at 220 GDD. Peak suppression on hybrid bermudagrass occurs at about 166\u2013177 GDD (base 10\xB0C) (Reasor et al. 201\
8). Reapplying at 1.3\xD7 the peak (Kreuser & Soldat 2011) gives ~216\u2013230 GDD, used by Parkes & Reasor."},{id:"couc\
h_180",label:"Couch \u2013 tighter control",short:"Couch (tight)",base:10,threshold:180,cool:!1,note:"Base 10\xB0C, reapply\
 at 180 GDD, i.e. right after peak suppression. More applications, more even regulation."},{id:"couch_260",label:"Couch \
\u2013 relaxed (home lawn)",short:"Couch (relaxed)",base:10,threshold:260,cool:!1,note:"Base 10\xB0C, reapply at 260 GDD. B\
ermudagrass showed little rebound growth, so longer intervals can work on lawns."},{id:"buffalo_220",label:"Buffalo (St \
Augustine)",short:"Buffalo",base:10,threshold:220,cool:!1,note:"Base 10\xB0C, reapply at 220 GDD. No GDD study exists for b\
uffalo, so this uses the couch model. Trinexapac-ethyl suppression on St Augustine lasts about 4 weeks (McCarty et al. 2\
004), similar to couch. Fine-tune against your clippings."},{id:"zoysia_220",label:"Zoysia",short:"Zoysia",base:10,threshold:220,
cool:!1,note:"Base 10\xB0C, reapply at 220 GDD. No GDD study exists for zoysia, so this uses the couch model. Suppression l\
asted 4\u20136 weeks in trials (Qian & Engelke 1999), so you may be able to stretch the interval."},{id:"kikuyu_220",label:"\
Kikuyu",short:"Kikuyu",base:10,threshold:220,cool:!1,note:"Base 10\xB0C, reapply at 220 GDD. No PGR timing study exists for\
 kikuyu, so this uses the couch model. Kikuyu grows hard and rebounds quickly, so watch for regrowth near the end of eac\
h interval."},{id:"rye_200",label:"Perennial ryegrass",short:"Ryegrass",base:0,threshold:200,cool:!0,note:"Base 0\xB0C, rea\
pply every 200 GDD. No ryegrass study exists, so this uses the cool-season model for bentgrass and Poa (Kreuser & Soldat\
 2011)."},{id:"kbg_200",label:"Kentucky bluegrass",short:"Kentucky blue",base:0,threshold:200,cool:!0,note:"Base 0\xB0C, re\
apply every 200 GDD. PGRs suppress Kentucky bluegrass less than bentgrass, and intervals stretch at high rates (Henke, S\
oldat & Kreuser 2017). 200 GDD is the safe start at lawn rates."},{id:"fescue_200",label:"Tall fescue",short:"Tall fescu\
e",base:0,threshold:200,cool:!0,note:"Base 0\xB0C, reapply every 200 GDD. No GDD study exists for tall fescue, so this uses\
 the cool-season model (Kreuser & Soldat 2011). High-rate trials held suppression for 4\u20136 weeks."},{id:"bent_200",label:"\
Bentgrass (cool-season, Kreuser)",short:"Bentgrass",base:0,threshold:200,cool:!0,note:"Base 0\xB0C, reapply every 200 GDD (\
Kreuser & Soldat 2011). For cool-season grasses only."},{id:"custom",label:"Custom",short:"Custom",base:10,threshold:220,
cool:!1,note:"Your own base temperature and interval."}],Et=t=>Dt.find(e=>e.id===t)||Dt[Dt.length-1],K=t=>{let e=Et(t.modelPreset);
return e.id==="custom"?t.baseTempC<5:e.cool};function Rt(t,e){if(!e||!e.modelPreset)return t;let n=Et(e.modelPreset);return{...t,modelPreset:n.id,baseTempC:e.baseTempC??
n.base,reapplyGdd:e.reapplyGdd??n.threshold}}var j={GRANULAR:"Granular",LIQUID:"Liquid",all:["Granular","Liquid"]},ct={NONE:"\
NONE",MANUAL:"MANUAL",AUTO:"AUTO"},it=[{name:"FERT_GRANULAR",label:"Fertiliser (granular)",autoGdd:600,autoMaxDays:70,why:"\
Slow-release granular N usually lasts ~6\u20138 weeks in summer. Due after 600 GDD or 70 days."},{name:"FERT_LIQUID",label:"\
Fertiliser (liquid / foliar)",autoGdd:200,autoMaxDays:35,why:"Foliar feeds are used up quickly by actively growing couch\
. Due after 200 GDD or 35 days."},{name:"IRON",label:"Iron",autoGdd:150,autoMaxDays:28,why:"Iron colour response fades a\
s new leaves grow out. Due after 150 GDD or 28 days."},{name:"BIOSTIM",label:"Seaweed / biostimulant",autoGdd:200,autoMaxDays:28,
why:"Seaweed and biostimulants are usually applied every 2\u20134 weeks in the growing season. Due after 200 GDD or 28 days."},
{name:"WETTING",label:"Wetting agent",autoGdd:0,autoMaxDays:30,why:"Most soil surfactants are labelled for ~monthly use.\
 Due after 30 days."},{name:"PRE_EM",label:"Pre-emergent herbicide",autoGdd:0,autoMaxDays:90,why:"Pre-emergent barriers \
typically last ~3 months. Due after 90 days."},{name:"POST_EM",label:"Post-emergent herbicide",autoGdd:0,autoMaxDays:42,
why:"Follow-up spot spray check. Due after 42 days."},{name:"FUNG_INSECT",label:"Fungicide / insecticide",autoGdd:0,autoMaxDays:28,
why:"Typical residual is 2\u20134 weeks. Due after 28 days."},{name:"AMENDMENT",label:"Soil amendment (lime, gypsum, etc\
.)",autoGdd:0,autoMaxDays:180,why:"Amendments are slow acting. Due after 180 days."},{name:"TOPDRESS",label:"Topdressing\
 / sand",autoGdd:0,autoMaxDays:120,why:"Due after 120 days."},{name:"OTHER",label:"Other",autoGdd:0,autoMaxDays:30,why:"\
Due after 30 days."}],tt=t=>t==="IRON_BIO"?it[2]:it.find(e=>e.name===t)||it[it.length-1];function qt(){return{version:1,settings:{...U},primo:[],mows:[],inputs:[],water:[],notified:[],zones:[],products:[],plan:[],
marks:[]}}function F(t){let e=t.zones.filter(n=>!n.removed);return e.length?e:[{id:Qt,name:"Lawn",areaM2:t.settings.lawnAreaM2}]}var Ge=t=>t.
zones.length>1,yt=(t,e)=>t.zones.some(n=>n.id===e&&!!n.removed);var O=(t,e)=>(t.marks||[]).reduce((n,r)=>r.key===e&&(!n||r.id>n.id)?r:n,null);function Ie(t){let e=F(t);return e.find(n=>n.id===t.settings.selectedZoneId)||e[0]}function et(t){return t.zones.filter(
e=>!e.removed).length>1}function Yt(t,e){return e===v?"All zones":F(t).find(n=>n.id===e)?.name??(yt(t,e)?`${t.zones.find(
n=>n.id===e).name} (removed)`:"?")}function H(t){return F(t).reduce((e,n)=>e+n.areaM2,0)}function $t(t,e){return e===v?H(
t):([...F(t),...t.zones].find(n=>n.id===e)||{}).areaM2??H(t)}function B(t,e){let n=et(t),r=o=>o===v||o===e.id||!n&&!yt(t,
o);return{...t,settings:{...n?Rt(t.settings,e):t.settings,lawnAreaM2:e.areaM2},primo:t.primo.filter(o=>r(o.zoneId??0)),mows:t.
mows.filter(o=>r(o.zoneId??0)),inputs:t.inputs.filter(o=>r(o.zoneId??0)),water:t.water.filter(o=>r(o.zoneId??0)),plan:(t.
plan||[]).filter(o=>r(o.zoneId??0))}}function Vt(t,e){return e!==v||!Ge(t)?B(t,F(t).find(n=>n.id===e)||Ie(t)):{...t,allAreas:!0,
settings:{...t.settings,lawnAreaM2:H(t)}}}var Pe=(t,e)=>t.reduce((n,r)=>n==null||e(r)>e(n)?r:n,null),ut=t=>Pe(t,e=>e.date),
T={ACTUAL:"ACTUAL",FORECAST:"FORECAST",NORMAL:"NORMAL"};var Ue=10,zt=(t,e,n)=>Math.max(0,(t+e)/2-n),St=t=>{let e=Date.UTC(2e3,+t.slice(5,7)-1,+t.slice(8,10));return Math.round(
(e-Date.UTC(2e3,0,1))/864e5)+1},ht=class t{constructor(e,n,r,o,s){n&&typeof n=="object"&&(o=K(n),n=n.baseTempC),this.base=
n,this.today=r,this.cool=o??n<5,this.wx=e,this.siblings=s||new Map,this.siblings.set(`${this.base}|${this.cool}`,this),this.
byDate=new Map;for(let h of e&&e.archive||[])this.byDate.set(h.date,h);for(let h of e&&e.recent||[])h.tMax!=null&&h.tMin!=
null&&this.byDate.set(h.date,h);let a=(e&&e.recent||[]).filter(h=>h.tMax!=null);this.forecastEnd=a.length?a[a.length-1].
date:null,this.hasWeather=this.byDate.size>0;let i=new Float64Array(367),c=new Float64Array(367),u=new Float64Array(367),
l=new Float64Array(367),d=new Int32Array(367);for(let h of e&&e.archive||[]){if(h.tMax==null||h.tMin==null)continue;let p=St(
h.date);i[p]+=zt(h.tMax,h.tMin,n),c[p]+=h.tMax,u[p]+=h.tMin,l[p]+=h.rain||0,d[p]++}let f=0;for(let h=1;h<=366;h++)d[h]>0&&
f++;if(this.hasNormals=f>300,this.nGdd=new Float64Array(367),this.nMax=new Float64Array(367),this.nMin=new Float64Array(
367),this.nRain=new Float64Array(367),this.hasNormals)for(let h=1;h<=366;h++){let p=0,k=0,M=0,g=0,m=0;for(let b=-7;b<=7;b++){
let x=h+b;x<1&&(x+=366),x>366&&(x-=366),d[x]>0&&(p+=i[x]/d[x],k+=c[x]/d[x],M+=u[x]/d[x],g+=l[x]/d[x],m++)}m>0&&(this.nGdd[h]=
p/m,this.nMax[h]=k/m,this.nMin[h]=M/m,this.nRain[h]=g/m)}this._cache=new Map,this._slow=new Map}forModel(e,n){if(e===this.
base&&n===this.cool)return this;let r=`${e}|${n}`,o=this.siblings.get(r);return o||(o=new t(this.wx,e,this.today,n,this.
siblings)),o}forSettings(e){return this.forModel(e.baseTempC,K(e))}day(e){let n=this._cache.get(e);if(n)return n;let r=this.
byDate.get(e);if(r&&r.tMax!=null&&r.tMin!=null)n={date:e,tMax:r.tMax,tMin:r.tMin,gdd:zt(r.tMax,r.tMin,this.base),src:e<this.
today?T.ACTUAL:T.FORECAST,rain:r.rain??null,et0:r.et0??null,soil:r.soil??null,cool:this.cool,code:r.code??null,rainProb:r.
rainProb??null,wind:r.wind??null,gust:r.gust??null,windDir:r.windDir??null};else{let o=St(e);n=this.hasNormals?{date:e,tMax:this.
nMax[o],tMin:this.nMin[o],gdd:this.nGdd[o],src:T.NORMAL,rain:this.nRain[o],et0:null,soil:null,cool:this.cool}:{date:e,tMax:null,
tMin:null,gdd:0,src:T.NORMAL,rain:null,et0:null,soil:null,cool:this.cool}}return this._cache.set(e,n),n}normalDay(e){if(!this.
hasNormals)return null;let n=St(e);return{date:e,tMax:this.nMax[n],tMin:this.nMin[n],gdd:this.nGdd[n],rain:this.nRain[n]}}range(e,n){
let r=[];for(let o=e;o<=n;o=w(o,1))r.push(this.day(o));return r}gddBetween(e,n){if(n<e)return 0;let r=0;for(let o of this.
range(e,n))r+=o.gdd;return r}dateReaching(e,n,r=730){if(!this.hasWeather)return null;let o=0,s=e;for(let a=0;a<r;a++){let i=this.
day(s);if(o+=i.gdd,o>=n)return{date:s,src:i.src};s=w(s,1)}return null}slowGrowth(e){let n=this._slow.get(e);if(n===void 0){
let r=this.range(w(e,-13),e).map(X).filter(o=>o!=null);n=r.length>0&&r.reduce((o,s)=>o+s,0)/r.length<Ue,this._slow.set(e,
n)}return n}cycle(e){{let l=this.forSettings(e.settings);if(l!==this)return l.cycle(e)}let n=e.settings,r=ut(e.primo);if(!r)
return{last:null,gddSince:0,threshold:n.reapplyGdd,predicted:null,predictedSrc:null,zone:"NONE",fraction:0,paused:!1};let o=this.
gddBetween(r.date,this.today),s=this.dateReaching(r.date,n.reapplyGdd),a=n.reapplyGdd>0?o/n.reapplyGdd:0,i=n.warnPercent/
100,c=a>=i&&this.slowGrowth(this.today);if(s&&(c||s.date>this.today))if(this.hasNormals){let l=s.date>this.today?s.date:
this.today;for(let d=0;d<300&&this.slowGrowth(l);d++)l=w(l,1);s={date:l,src:this.day(l).src}}else c&&(s=null);let u=c?"P\
AUSED":a>=1.15?"OVERDUE":a>=1?"DUE":a>=i?"SOON":a>=.45?"PEAK":"BUILDING";return{last:r,gddSince:o,threshold:n.reapplyGdd,
predicted:s&&s.date,predictedSrc:s&&s.src,zone:u,fraction:a,paused:c}}projection(e,n){{let i=this.forSettings(e.settings);
if(i!==this)return i.projection(e,n)}let r=e.settings,o=ut(e.primo),s=o?this.gddBetween(o.date,w(this.today,-1)):0,a=[];
for(let i of this.range(this.today,w(this.today,n))){s>=r.reapplyGdd&&a.length===0&&!this.slowGrowth(i.date)&&(s=0),s+=i.
gdd;let c=r.reapplyGdd>0&&s>=r.reapplyGdd&&!this.slowGrowth(i.date);a.push({date:i.date,cum:s,src:i.src,reapply:c}),c&&(s=
0)}return a}history(e,n,r){{let c=this.forSettings(e.settings);if(c!==this)return c.history(e,n,r)}let o=e.primo.map(c=>c.
date).sort(),s=null;for(let c of o)c<=n&&(s=c);let a=s?this.gddBetween(s,w(n,-1)):null,i=new Set(o);return this.range(n,
r).map(c=>(i.has(c.date)&&(a=0),a!=null&&(a+=c.gdd),[c,a]))}due(e,n=e){let r=e.date,o=mt(r,this.today);if(e.reminderMode===
ct.MANUAL)return e.intervalDays>0?{entry:n,date:w(r,e.intervalDays),progress:o/e.intervalDays,basis:`Every ${e.intervalDays}\
 days`}:null;if(e.reminderMode===ct.AUTO){let s=tt(e.category),a=e.intervalDays>0?e.intervalDays:s.autoMaxDays,i=w(r,a);
if(s.autoGdd>0&&this.hasWeather){let c=this.gddBetween(r,this.today),u=this.dateReaching(r,s.autoGdd),l=!u||u.date>i?i:u.
date;return{entry:n,date:l,progress:Math.max(c/s.autoGdd,o/a),basis:`Auto: ${Math.trunc(c)} of ${s.autoGdd} GDD (max ${a}\
 days)`}}return{entry:n,date:i,progress:o/a,basis:`Auto: every ${a} days`}}return null}activeDues(e){if(e.allAreas){let r=new Map;
for(let o of F(e))for(let s of this.activeDues(B({...e,allAreas:!1},o)))r.set(s.entry.id,s);return[...r.values()].sort((o,s)=>(o.
date||"9").localeCompare(s.date||"9"))}let n=new Map;for(let r of e.inputs){let o=(r.product||"").trim().toLowerCase(),s=n.
get(o);(!s||r.date>s.date)&&n.set(o,r)}return[...n.values()].filter(r=>r.reminderMode!==ct.NONE&&!r.reminderDone).map(r=>this.
due(r)).filter(Boolean).sort((r,o)=>(r.date||"9").localeCompare(o.date||"9"))}regulationOutlook(e,n){{let u=this.forSettings(
e.settings);if(u!==this)return u.regulationOutlook(e,n)}let r=e.settings,o=this.projection(e,n),s=ut(e.primo),a=this.range(
this.today,w(this.today,n)),i=[];if(s){let u=this.gddBetween(s.date,w(this.today,-1));i.push(-u),u>=r.reapplyGdd&&!this.
slowGrowth(this.today)&&i.push(0)}let c=0;return a.map((u,l)=>{c+=u.gdd;let d=i.length?Math.max(...i.map(f=>Xt(c-f,r.reapplyGdd))):
0;return o[l]&&o[l].reapply&&i.push(c),[u,d*100]})}avgDailyGdd(e){let n=this.range(w(this.today,-e),w(this.today,-1));return n.
length?n.reduce((r,o)=>r+o.gdd,0)/n.length:0}avgGp(e){let n=this.range(w(this.today,-e),w(this.today,-1)).map(X).filter(
r=>r!=null);return n.length?n.reduce((r,o)=>r+o,0)/n.length:0}nBudget(e){let n=e.settings,r=+this.today.slice(0,4),o=rn(
n),s=`${r}-${String(o).padStart(2,"0")}-01`;s>this.today&&(s=`${r-1}-${String(o).padStart(2,"0")}-01`);let a=w(`${+s.slice(
0,4)+1}${s.slice(4)}`,-1),i=e.inputs.filter(m=>m.date>=s&&m.date<=this.today&&!yt(e,m.zoneId??0)),c=m=>e.allAreas?$t(e,m.
zoneId??0)/H(e):1,u=i.reduce((m,b)=>{let x=$t(e,b.zoneId??0);return m+(Ke(b,x)||0)*c(b)},0),l=i.filter(m=>Be(m)&&_t(m.npk)==
null).length,d=n.nTargetKgPer100m2>0?n.nTargetKgPer100m2:Le,f=m=>m.reduce((b,x)=>b+(X(x)||0),0),h=f(this.range(s,this.today)),
p=f(this.range(w(this.today,1),a)),k=h+p>0?h/(h+p):0,M=d*k,g=u>d?"Over the yearly target":u<M-.15*d?"Behind pace":u>M+.15*
d?"Ahead of pace":"On track";return{seasonStart:s,applied:u,target:d,defaultTarget:!(n.nTargetKgPer100m2>0),expectedByNow:M,
missingNpk:l,fraction:d>0?u/d:0,status:g}}soilTiming(e){let n=e<0,r=+this.today.slice(5,7),o=(f,h)=>r>=f&&r<=h,s=n?o(7,11):
o(1,5),a=n?o(2,5):o(8,11),i=this.range(w(this.today,-60),w(this.today,14)).filter(f=>f.soil!=null);if(i.length<5)return null;
let c=f=>{let h=i.slice(Math.max(0,f-4),f+1);return h.reduce((p,k)=>p+k.soil,0)/h.length},u=-1;if(i.forEach((f,h)=>{f.date<=
this.today&&(u=h)}),u<0)return null;let l=c(u),d=this.today.slice(0,4);if(s){let f=null;for(let h=4;h<i.length;h++)if(c(
h)>=13){f=h;break}return f==null?{title:"Spring pre-emergent",body:`Soil is ${N(l,0)}\xB0C (5-day avg). Summer grass starts\
 germinating once soil holds above 13\xB0C, so get pre-emergent down before then.`,alertKey:null,active:!1}:i[f].date>this.
today?{title:"Spring pre-emergent: apply soon",body:`Soil is forecast to reach a 13\xB0C average around ${z.pretty(i[f].
date)}. Apply summer grass pre-emergent in the next few days.`,alertKey:`preem-spring-${d}`,active:!0}:l<18?{title:"Spri\
ng pre-emergent window open",body:`Soil has averaged above 13\xB0C since ${z.dmy(i[f].date)}. Summer grass is germinatin\
g: apply pre-emergent now if you haven't.`,alertKey:`preem-spring-${d}`,active:!0}:{title:"Spring pre-emergent window cl\
osing",body:`Soil is ${N(l,0)}\xB0C. Pre-emergent applied now will miss early germination; consider post-emergent control i\
nstead.`,alertKey:null,active:!1}}return a?l>21?{title:"Autumn window approaching",body:`Soil is ${N(l,0)}\xB0C. When it dr\
ops below 21\xB0C it's time for spring dead spot preventative fungicide and winter grass (Poa) pre-emergent.`,alertKey:null,
active:!1}:l>=15?{title:"Autumn window open",body:`Soil is ${N(l,0)}\xB0C (21\u219215\xB0C window). Apply spring dead spot preventa\
tive and winter grass pre-emergent now.`,alertKey:`autumn-${d}`,active:!0}:{title:"Autumn window closing",body:`Soil is ${N(
l,0)}\xB0C. Couch is heading into dormancy.`,alertKey:null,active:!1}:null}};function Xt(t,e){if(t<0||e<=0)return 0;let n=e/
1.3,r=1.8*n,o=2.5*n;return t<=n?Math.sin(Math.PI/2*Math.sqrt(t/n)):t<=r?Math.cos(Math.PI/2*(t-n)/(r-n)):t<=o?-.2*Math.sin(
Math.PI*(t-r)/(o-r)):0}var Fe=31,ze=20,He=(t,e=!1)=>Math.exp(e?-.5*((t-ze)/5.5)**2:-.5*((t-Fe)/7)**2)*100,X=t=>t.tMax!=null&&t.tMin!=null?He((t.
tMax+t.tMin)/2,!!t.cool):null;function _t(t){let e=String(t||"").trim(),n=/^~?\s*(\d+(?:\.\d+)?)\s*-\s*\d/.exec(e);return n||(n=/(\d+(?:\.\d+)?)\s*%\s*N\b/.
exec(e),n)||(n=/\bN\s*:?\s*(\d+(?:\.\d+)?)\s*%/.exec(e),n)?parseFloat(n[1]):(n=/^(\d+(?:\.\d+)?)\s*%?$/.exec(e),n?parseFloat(
n[1]):null)}function Tt(t,e,n){switch(e){case"g/m\xB2":return t*.1;case"kg/100 m\xB2":return t;case"kg total":return n>0?
t/n*100:null;case"mL/100 m\xB2":return t/1e3;case"L/100 m\xB2":return t;case"L total":return n>0?t/n*100:null;case"kg/ha":case"\
L/ha":return t/100;default:return null}}function jt(t){return/^m?L/.test(t)?"L":"kg"}function wt(t,e){return t<1?`${N(t*
1e3,t<.01?1:0)} ${e==="L"?"mL":"g"}`:`${N(t,t<10?2:1)} ${e}`}function Ke(t,e){let n=_t(t.npk);if(n==null)return null;let r=Tt(t.rate,t.rateUnit,e);return r==null?null:r*n/100}function Be(t){
let e=tt(t.category).name;return e==="FERT_GRANULAR"||e==="FERT_LIQUID"}var Z={OK:"OK",LOW:"LOW",OUT:"OUT"},Ht={OUT:0,LOW:1,OK:2};function Kt(t,e,n){let r=t.stockDate||"";return e>r||e===r&&Math.
