// Turf Pilot send-reminders, PART 1 of 3. Paste parts 1, 2 and 3 one after another.
function dt(e){let[t,n,o]=e.split("-").map(Number);return Date.UTC(t,n-1,o)}function ce(e){return new Date(e).toISOString().
slice(0,10)}function y(e,t){return ce(dt(e)+t*864e5)}function rt(e,t){return Math.round((dt(t)-dt(e))/864e5)}function X(e){
return(new Date(dt(e)).getUTCDay()+6)%7}function pt(e){let t=new Intl.DateTimeFormat("en-CA",{timeZone:e||void 0,year:"numeric",month:"2-digit",day:"2-digit",hour:"\
2-digit",minute:"2-digit",hourCycle:"h23"}),n=Object.fromEntries(t.formatToParts(new Date).map(o=>[o.type,o.value]));return`${n.
year}-${n.month}-${n.day}T${n.hour}:${n.minute}`}var Et=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","No\
v","Dec"],wt=["January","February","March","April","May","June","July","August","September","October","November","Decemb\
er"],Rt=["Mon","Tue","Wed","Thu","Fri","Sat","Sun"],ue=["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","S\
unday"],O={dowShort:e=>Rt[X(e)],dmy:e=>`${+e.slice(8,10)} ${Et[+e.slice(5,7)-1]}`,pretty:e=>`${Rt[X(e)]} ${+e.slice(8,10)}\
 ${Et[+e.slice(5,7)-1]}`,long:e=>`${ue[X(e)]} ${+e.slice(8,10)} ${wt[+e.slice(5,7)-1]}`,monthYear:e=>`${wt[+e.slice(5,7)-
1]} ${e.slice(0,4)}`,month:e=>wt[e-1]};function R(e,t=2){if(e==null||isNaN(e))return"\u2013";if(t===0)return String(Math.round(e));let n=Number(e).toFixed(t);return n.
includes(".")?n.replace(/0+$/,"").replace(/\.$/,""):n}function Tt(e){let t=Math.floor(e/60)%24,n=e%60,o=t%12===0?12:t%12,
r=t<12?"am":"pm";return n===0?`${o}${r}`:`${o}:${String(n).padStart(2,"0")}${r}`}var It=1,H=0,de=1.4,U={locationName:"Dubbo, NSW",latitude:-32.25,longitude:148.6,modelPreset:"couch_220",baseTempC:10,reapplyGdd:220,
warnPercent:90,lawnAreaM2:100,primoConcGPerL:120,defaultRateMl:0,themeMode:0,dynamicColor:!1,notifyHour:7,primoNotify:!0,
inputNotify:!0,weatherAlerts:!0,mowReminderDays:0,defaultMowHeightMm:15,mowHeightMm:0,mowReminderSmart:!1,waterNotify:!0,
waterHour:6,amStartMin:420,amEndMin:600,pmStartMin:1140,pmEndMin:1230,maxWindKmh:20,sprayAlerts:!0,defaultTrendDays:30,nTargetKgPer100m2:0,
nSeasonStartMonth:0,soilAlerts:!0,stressAlerts:!0,herbHeatC:30,pgrHeatC:35,liquidHeatC:35,granularHeatC:38,frostC:2,autoBackup:!1,
backupTreeUri:"",lastAutoBackup:0,selectedZoneId:It,primoPricePerL:0,pgrProductId:0,diseaseAlerts:!0,diseaseOff:"",dollarSpotPct:20};var Mt=[{id:"couch_220",label:"Couch / bermuda, e.g. TifTuf",short:"Couch",base:10,threshold:220,cool:!1,note:"Base 10\xB0C\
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
cool:!1,note:"Your own base temperature and interval."}],kt=e=>Mt.find(t=>t.id===e)||Mt[Mt.length-1],K=e=>{let t=kt(e.modelPreset);
return t.id==="custom"?e.baseTempC<5:t.cool};function St(e,t){if(!t||!t.modelPreset)return e;let n=kt(t.modelPreset);return{...e,modelPreset:n.id,baseTempC:t.baseTempC??
n.base,reapplyGdd:t.reapplyGdd??n.threshold}}var Ut={GRANULAR:"Granular",LIQUID:"Liquid",all:["Granular","Liquid"]},bt={
NONE:"NONE",MANUAL:"MANUAL",AUTO:"AUTO"},ct=[{name:"FERT_GRANULAR",label:"Fertiliser (granular)",autoGdd:600,autoMaxDays:70,
why:"Slow-release granular N usually lasts ~6\u20138 weeks in summer. Due after 600 GDD or 70 days."},{name:"FERT_LIQUID",
label:"Fertiliser (liquid / foliar)",autoGdd:200,autoMaxDays:35,why:"Foliar feeds are used up quickly by actively growin\
g couch. Due after 200 GDD or 35 days."},{name:"IRON",label:"Iron",autoGdd:150,autoMaxDays:28,why:"Iron colour response \
fades as new leaves grow out. Due after 150 GDD or 28 days."},{name:"BIOSTIM",label:"Seaweed / biostimulant",autoGdd:200,
autoMaxDays:28,why:"Seaweed and biostimulants are usually applied every 2\u20134 weeks in the growing season. Due after 200 G\
DD or 28 days."},{name:"WETTING",label:"Wetting agent",autoGdd:0,autoMaxDays:30,why:"Most soil surfactants are labelled \
for ~monthly use. Due after 30 days."},{name:"PRE_EM",label:"Pre-emergent herbicide",autoGdd:0,autoMaxDays:90,why:"Pre-e\
mergent barriers typically last ~3 months. Due after 90 days."},{name:"POST_EM",label:"Post-emergent herbicide",autoGdd:0,
autoMaxDays:42,why:"Follow-up spot spray check. Due after 42 days."},{name:"FUNG_INSECT",label:"Fungicide / insecticide",
autoGdd:0,autoMaxDays:28,why:"Typical residual is 2\u20134 weeks. Due after 28 days."},{name:"AMENDMENT",label:"Soil ame\
ndment (lime, gypsum, etc.)",autoGdd:0,autoMaxDays:180,why:"Amendments are slow acting. Due after 180 days."},{name:"TOP\
DRESS",label:"Topdressing / sand",autoGdd:0,autoMaxDays:120,why:"Due after 120 days."},{name:"OTHER",label:"Other",autoGdd:0,
autoMaxDays:30,why:"Due after 30 days."}],mt=e=>e==="IRON_BIO"?ct[2]:ct.find(t=>t.name===e)||ct[ct.length-1];function Ft(){return{version:1,settings:{...U},primo:[],mows:[],inputs:[],water:[],notified:[],zones:[],products:[],plan:[]}}function P(e){let t=e.zones.filter(n=>!n.removed);return t.length?t:[{id:It,name:"Lawn",areaM2:e.settings.lawnAreaM2}]}var gt=(e,t)=>e.zones.some(n=>n.id===t&&!!n.removed);function z(e){return e.zones.filter(t=>!t.removed).length>1}function he(e,t){return t===H?"All zones":P(e).find(n=>n.id===
t)?.name??(gt(e,t)?`${e.zones.find(n=>n.id===t).name} (removed)`:"?")}function J(e){return P(e).reduce((t,n)=>t+n.areaM2,
0)}function $t(e,t){return t===H?J(e):([...P(e),...e.zones].find(n=>n.id===t)||{}).areaM2??J(e)}function st(e,t){let n=z(
e),o=r=>r===H||r===t.id||!n&&!gt(e,r);return{...e,settings:{...n?St(e.settings,t):e.settings,lawnAreaM2:t.areaM2},primo:e.
primo.filter(r=>o(r.zoneId??0)),mows:e.mows.filter(r=>o(r.zoneId??0)),inputs:e.inputs.filter(r=>o(r.zoneId??0)),water:e.
water.filter(r=>o(r.zoneId??0)),plan:(e.plan||[]).filter(r=>o(r.zoneId??0))}}var fe=(e,t)=>e.reduce((n,o)=>n==null||t(o)>t(n)?o:n,null),tt=e=>fe(e,t=>t.date),_={ACTUAL:"ACTUAL",FORECAST:"FORECAST",
NORMAL:"NORMAL"};var pe=10,_t=(e,t,n)=>Math.max(0,(e+t)/2-n),xt=e=>{let t=Date.UTC(2e3,+e.slice(5,7)-1,+e.slice(8,10));return Math.round(
(t-Date.UTC(2e3,0,1))/864e5)+1},ot=class e{constructor(t,n,o,r,s){n&&typeof n=="object"&&(r=K(n),n=n.baseTempC),this.base=
n,this.today=o,this.cool=r??n<5,this.wx=t,this.siblings=s||new Map,this.siblings.set(`${this.base}|${this.cool}`,this),this.
byDate=new Map;for(let f of t&&t.archive||[])this.byDate.set(f.date,f);for(let f of t&&t.recent||[])f.tMax!=null&&f.tMin!=
null&&this.byDate.set(f.date,f);let i=(t&&t.recent||[]).filter(f=>f.tMax!=null);this.forecastEnd=i.length?i[i.length-1].
date:null,this.hasWeather=this.byDate.size>0;let a=new Float64Array(367),c=new Float64Array(367),d=new Float64Array(367),
l=new Float64Array(367),h=new Int32Array(367);for(let f of t&&t.archive||[]){if(f.tMax==null||f.tMin==null)continue;let u=xt(
f.date);a[u]+=_t(f.tMax,f.tMin,n),c[u]+=f.tMax,d[u]+=f.tMin,l[u]+=f.rain||0,h[u]++}let m=0;for(let f=1;f<=366;f++)h[f]>0&&
m++;if(this.hasNormals=m>300,this.nGdd=new Float64Array(367),this.nMax=new Float64Array(367),this.nMin=new Float64Array(
367),this.nRain=new Float64Array(367),this.hasNormals)for(let f=1;f<=366;f++){let u=0,g=0,x=0,b=0,w=0;for(let p=-7;p<=7;p++){
let M=f+p;M<1&&(M+=366),M>366&&(M-=366),h[M]>0&&(u+=a[M]/h[M],g+=c[M]/h[M],x+=d[M]/h[M],b+=l[M]/h[M],w++)}w>0&&(this.nGdd[f]=
u/w,this.nMax[f]=g/w,this.nMin[f]=x/w,this.nRain[f]=b/w)}this._cache=new Map,this._slow=new Map}forModel(t,n){if(t===this.
base&&n===this.cool)return this;let o=`${t}|${n}`,r=this.siblings.get(o);return r||(r=new e(this.wx,t,this.today,n,this.
siblings)),r}forSettings(t){return this.forModel(t.baseTempC,K(t))}day(t){let n=this._cache.get(t);if(n)return n;let o=this.
byDate.get(t);if(o&&o.tMax!=null&&o.tMin!=null)n={date:t,tMax:o.tMax,tMin:o.tMin,gdd:_t(o.tMax,o.tMin,this.base),src:t<this.
today?_.ACTUAL:_.FORECAST,rain:o.rain??null,et0:o.et0??null,soil:o.soil??null,cool:this.cool,code:o.code??null,rainProb:o.
rainProb??null,wind:o.wind??null,gust:o.gust??null,windDir:o.windDir??null};else{let r=xt(t);n=this.hasNormals?{date:t,tMax:this.
nMax[r],tMin:this.nMin[r],gdd:this.nGdd[r],src:_.NORMAL,rain:this.nRain[r],et0:null,soil:null,cool:this.cool}:{date:t,tMax:null,
tMin:null,gdd:0,src:_.NORMAL,rain:null,et0:null,soil:null,cool:this.cool}}return this._cache.set(t,n),n}normalDay(t){if(!this.
hasNormals)return null;let n=xt(t);return{date:t,tMax:this.nMax[n],tMin:this.nMin[n],gdd:this.nGdd[n],rain:this.nRain[n]}}range(t,n){
let o=[];for(let r=t;r<=n;r=y(r,1))o.push(this.day(r));return o}gddBetween(t,n){if(n<t)return 0;let o=0;for(let r of this.
range(t,n))o+=r.gdd;return o}dateReaching(t,n,o=730){if(!this.hasWeather)return null;let r=0,s=t;for(let i=0;i<o;i++){let a=this.
day(s);if(r+=a.gdd,r>=n)return{date:s,src:a.src};s=y(s,1)}return null}slowGrowth(t){let n=this._slow.get(t);if(n===void 0){
let o=this.range(y(t,-13),t).map(et).filter(r=>r!=null);n=o.length>0&&o.reduce((r,s)=>r+s,0)/o.length<pe,this._slow.set(
t,n)}return n}cycle(t){{let l=this.forSettings(t.settings);if(l!==this)return l.cycle(t)}let n=t.settings,o=tt(t.primo);
if(!o)return{last:null,gddSince:0,threshold:n.reapplyGdd,predicted:null,predictedSrc:null,zone:"NONE",fraction:0,paused:!1};
let r=this.gddBetween(o.date,this.today),s=this.dateReaching(o.date,n.reapplyGdd),i=n.reapplyGdd>0?r/n.reapplyGdd:0,a=n.
warnPercent/100,c=i>=a&&this.slowGrowth(this.today);if(s&&(c||s.date>this.today))if(this.hasNormals){let l=s.date>this.today?
s.date:this.today;for(let h=0;h<300&&this.slowGrowth(l);h++)l=y(l,1);s={date:l,src:this.day(l).src}}else c&&(s=null);let d=c?
"PAUSED":i>=1.15?"OVERDUE":i>=1?"DUE":i>=a?"SOON":i>=.45?"PEAK":"BUILDING";return{last:o,gddSince:r,threshold:n.reapplyGdd,
predicted:s&&s.date,predictedSrc:s&&s.src,zone:d,fraction:i,paused:c}}projection(t,n){{let a=this.forSettings(t.settings);
if(a!==this)return a.projection(t,n)}let o=t.settings,r=tt(t.primo),s=r?this.gddBetween(r.date,y(this.today,-1)):0,i=[];
for(let a of this.range(this.today,y(this.today,n))){s>=o.reapplyGdd&&i.length===0&&!this.slowGrowth(a.date)&&(s=0),s+=a.
gdd;let c=o.reapplyGdd>0&&s>=o.reapplyGdd&&!this.slowGrowth(a.date);i.push({date:a.date,cum:s,src:a.src,reapply:c}),c&&(s=
0)}return i}history(t,n,o){{let c=this.forSettings(t.settings);if(c!==this)return c.history(t,n,o)}let r=t.primo.map(c=>c.
date).sort(),s=null;for(let c of r)c<=n&&(s=c);let i=s?this.gddBetween(s,y(n,-1)):null,a=new Set(r);return this.range(n,
o).map(c=>(a.has(c.date)&&(i=0),i!=null&&(i+=c.gdd),[c,i]))}due(t){let n=t.date,o=rt(n,this.today);if(t.reminderMode===bt.
MANUAL)return t.intervalDays>0?{entry:t,date:y(n,t.intervalDays),progress:o/t.intervalDays,basis:`Every ${t.intervalDays}\
 days`}:null;if(t.reminderMode===bt.AUTO){let r=mt(t.category),s=t.intervalDays>0?t.intervalDays:r.autoMaxDays,i=y(n,s);
if(r.autoGdd>0&&this.hasWeather){let a=this.gddBetween(n,this.today),c=this.dateReaching(n,r.autoGdd),d=!c||c.date>i?i:c.
date;return{entry:t,date:d,progress:Math.max(a/r.autoGdd,o/s),basis:`Auto: ${Math.trunc(a)} of ${r.autoGdd} GDD (max ${s}\
 days)`}}return{entry:t,date:i,progress:o/s,basis:`Auto: every ${s} days`}}return null}activeDues(t){if(t.allAreas){let o=new Map;
for(let r of P(t))for(let s of this.activeDues(st({...t,allAreas:!1},r)))o.set(s.entry.id,s);return[...o.values()].sort(
(r,s)=>(r.date||"9").localeCompare(s.date||"9"))}let n=new Map;for(let o of t.inputs){let r=(o.product||"").trim().toLowerCase(),
s=n.get(r);(!s||o.date>s.date)&&n.set(r,o)}return[...n.values()].filter(o=>o.reminderMode!==bt.NONE&&!o.reminderDone).map(
o=>this.due(o)).filter(Boolean).sort((o,r)=>(o.date||"9").localeCompare(r.date||"9"))}regulationOutlook(t,n){{let d=this.
forSettings(t.settings);if(d!==this)return d.regulationOutlook(t,n)}let o=t.settings,r=this.projection(t,n),s=tt(t.primo),
i=this.range(this.today,y(this.today,n)),a=[];if(s){let d=this.gddBetween(s.date,y(this.today,-1));a.push(-d),d>=o.reapplyGdd&&
!this.slowGrowth(this.today)&&a.push(0)}let c=0;return i.map((d,l)=>{c+=d.gdd;let h=a.length?Math.max(...a.map(m=>Ht(c-m,
o.reapplyGdd))):0;return r[l]&&r[l].reapply&&a.push(c),[d,h*100]})}avgDailyGdd(t){let n=this.range(y(this.today,-t),y(this.
today,-1));return n.length?n.reduce((o,r)=>o+r.gdd,0)/n.length:0}avgGp(t){let n=this.range(y(this.today,-t),y(this.today,
-1)).map(et).filter(o=>o!=null);return n.length?n.reduce((o,r)=>o+r,0)/n.length:0}nBudget(t){let n=t.settings,o=+this.today.
slice(0,4),r=Ke(n),s=`${o}-${String(r).padStart(2,"0")}-01`;s>this.today&&(s=`${o-1}-${String(r).padStart(2,"0")}-01`);let i=y(
`${+s.slice(0,4)+1}${s.slice(4)}`,-1),a=t.inputs.filter(w=>w.date>=s&&w.date<=this.today&&!gt(t,w.zoneId??0)),c=w=>t.allAreas?
$t(t,w.zoneId??0)/J(t):1,d=a.reduce((w,p)=>{let M=$t(t,p.zoneId??0);return w+(we(p,M)||0)*c(p)},0),l=a.filter(w=>Me(w)&&
Kt(w.npk)==null).length,h=n.nTargetKgPer100m2>0?n.nTargetKgPer100m2:de,m=w=>w.reduce((p,M)=>p+(et(M)||0),0),f=m(this.range(
s,this.today)),u=m(this.range(y(this.today,1),i)),g=f+u>0?f/(f+u):0,x=h*g,b=d>h?"Over the yearly target":d<x-.15*h?"Behi\
nd pace":d>x+.15*h?"Ahead of pace":"On track";return{seasonStart:s,applied:d,target:h,defaultTarget:!(n.nTargetKgPer100m2>
0),expectedByNow:x,missingNpk:l,fraction:h>0?d/h:0,status:b}}soilTiming(t){let n=t<0,o=+this.today.slice(5,7),r=(m,f)=>o>=
m&&o<=f,s=n?r(7,11):r(1,5),i=n?r(2,5):r(8,11),a=this.range(y(this.today,-60),y(this.today,14)).filter(m=>m.soil!=null);if(a.
length<5)return null;let c=m=>{let f=a.slice(Math.max(0,m-4),m+1);return f.reduce((u,g)=>u+g.soil,0)/f.length},d=-1;if(a.
forEach((m,f)=>{m.date<=this.today&&(d=f)}),d<0)return null;let l=c(d),h=this.today.slice(0,4);if(s){let m=null;for(let f=4;f<
a.length;f++)if(c(f)>=13){m=f;break}return m==null?{title:"Spring pre-emergent",body:`Soil is ${R(l,0)}\xB0C (5-day avg). S\
ummer grass starts germinating once soil holds above 13\xB0C, so get pre-emergent down before then.`,alertKey:null,active:!1}:
a[m].date>this.today?{title:"Spring pre-emergent: apply soon",body:`Soil is forecast to reach a 13\xB0C average around ${O.
pretty(a[m].date)}. Apply summer grass pre-emergent in the next few days.`,alertKey:`preem-spring-${h}`,active:!0}:l<18?
{title:"Spring pre-emergent window open",body:`Soil has averaged above 13\xB0C since ${O.dmy(a[m].date)}. Summer grass i\
s germinating: apply pre-emergent now if you haven't.`,alertKey:`preem-spring-${h}`,active:!0}:{title:"Spring pre-emerge\
nt window closing",body:`Soil is ${R(l,0)}\xB0C. Pre-emergent applied now will miss early germination; consider post-emerge\
nt control instead.`,alertKey:null,active:!1}}return i?l>21?{title:"Autumn window approaching",body:`Soil is ${R(l,0)}\xB0C\
. When it drops below 21\xB0C it's time for spring dead spot preventative fungicide and winter grass (Poa) pre-emergent.`,
alertKey:null,active:!1}:l>=15?{title:"Autumn window open",body:`Soil is ${R(l,0)}\xB0C (21\u219215\xB0C window). Apply spring dead\
