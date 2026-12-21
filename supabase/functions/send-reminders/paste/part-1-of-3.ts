// Turf Pilot send-reminders, PART 1 of 3. Paste parts 1, 2 and 3 one after another.
function it(e){let[t,n,o]=e.split("-").map(Number);return Date.UTC(t,n-1,o)}function Zt(e){return new Date(e).toISOString().
slice(0,10)}function y(e,t){return Zt(it(e)+t*864e5)}function et(e,t){return Math.round((it(t)-it(e))/864e5)}function V(e){
return(new Date(it(e)).getUTCDay()+6)%7}function ut(e){let t=new Intl.DateTimeFormat("en-CA",{timeZone:e||void 0,year:"numeric",month:"2-digit",day:"2-digit",hour:"\
2-digit",minute:"2-digit",hourCycle:"h23"}),n=Object.fromEntries(t.formatToParts(new Date).map(o=>[o.type,o.value]));return`${n.
year}-${n.month}-${n.day}T${n.hour}:${n.minute}`}var $t=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","No\
v","Dec"],ft=["January","February","March","April","May","June","July","August","September","October","November","Decemb\
er"],Dt=["Mon","Tue","Wed","Thu","Fri","Sat","Sun"],Qt=["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","S\
unday"],v={dowShort:e=>Dt[V(e)],dmy:e=>`${+e.slice(8,10)} ${$t[+e.slice(5,7)-1]}`,pretty:e=>`${Dt[V(e)]} ${+e.slice(8,10)}\
 ${$t[+e.slice(5,7)-1]}`,long:e=>`${Qt[V(e)]} ${+e.slice(8,10)} ${ft[+e.slice(5,7)-1]}`,monthYear:e=>`${ft[+e.slice(5,7)-
1]} ${e.slice(0,4)}`,month:e=>ft[e-1]};function _(e,t=2){if(e==null||isNaN(e))return"\u2013";if(t===0)return String(Math.round(e));let n=Number(e).toFixed(t);return n.
includes(".")?n.replace(/0+$/,"").replace(/\.$/,""):n}function At(e){let t=Math.floor(e/60)%24,n=e%60,o=t%12===0?12:t%12,
r=t<12?"am":"pm";return n===0?`${o}${r}`:`${o}:${String(n).padStart(2,"0")}${r}`}var _t=1,j=0,Vt=1.4,I={locationName:"Dubbo, NSW",latitude:-32.25,longitude:148.6,modelPreset:"couch_220",baseTempC:10,reapplyGdd:220,
warnPercent:90,lawnAreaM2:100,primoConcGPerL:120,defaultRateMl:0,themeMode:0,dynamicColor:!1,notifyHour:7,primoNotify:!0,
inputNotify:!0,weatherAlerts:!0,mowReminderDays:0,defaultMowHeightMm:15,mowHeightMm:0,mowReminderSmart:!1,waterNotify:!0,
waterHour:6,amStartMin:420,amEndMin:600,pmStartMin:1140,pmEndMin:1230,maxWindKmh:20,sprayAlerts:!0,defaultTrendDays:30,nTargetKgPer100m2:0,
nSeasonStartMonth:1,soilAlerts:!0,stressAlerts:!0,herbHeatC:30,pgrHeatC:35,liquidHeatC:35,granularHeatC:38,frostC:2,autoBackup:!1,
backupTreeUri:"",lastAutoBackup:0,selectedZoneId:_t,primoPricePerL:0,diseaseAlerts:!0,diseaseOff:"",dollarSpotPct:20};var mt=[{id:"couch_220",label:"Couch / bermuda, e.g. TifTuf",short:"Couch",base:10,threshold:220,cool:!1,note:"Base 10\xB0C\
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
cool:!1,note:"Your own base temperature and interval."}],wt=e=>mt.find(t=>t.id===e)||mt[mt.length-1],F=e=>{let t=wt(e.modelPreset);
return t.id==="custom"?e.baseTempC<5:t.cool};function Mt(e,t){if(!t||!t.modelPreset)return e;let n=wt(t.modelPreset);return{...e,modelPreset:n.id,baseTempC:t.baseTempC??
n.base,reapplyGdd:t.reapplyGdd??n.threshold}}var Tt={GRANULAR:"Granular",LIQUID:"Liquid",all:["Granular","Liquid"]},pt={
NONE:"NONE",MANUAL:"MANUAL",AUTO:"AUTO"},at=[{name:"FERT_GRANULAR",label:"Fertiliser (granular)",autoGdd:600,autoMaxDays:70,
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
autoMaxDays:30,why:"Due after 30 days."}],dt=e=>e==="IRON_BIO"?at[2]:at.find(t=>t.name===e)||at[at.length-1];function Ct(){return{version:1,settings:{...I},primo:[],mows:[],inputs:[],water:[],notified:[],zones:[],products:[],plan:[]}}function H(e){return e.zones.length?e.zones:[{id:_t,name:"Lawn",areaM2:e.settings.lawnAreaM2}]}function K(e){return e.zones.length>1}function Xt(e,t){return t===j?"All zones":(H(e).find(n=>n.id===t)||{name:"?"}).name}
function yt(e){return H(e).reduce((t,n)=>t+n.areaM2,0)}function St(e,t){return t===j?yt(e):(H(e).find(n=>n.id===t)||{}).
areaM2??yt(e)}function bt(e,t){let n=K(e),o=r=>r===j||r===t.id||!n;return{...e,settings:{...n?Mt(e.settings,t):e.settings,
lawnAreaM2:t.areaM2},primo:e.primo.filter(r=>o(r.zoneId??0)),mows:e.mows.filter(r=>o(r.zoneId??0)),inputs:e.inputs.filter(
r=>o(r.zoneId??0)),water:e.water.filter(r=>o(r.zoneId??0)),plan:(e.plan||[]).filter(r=>o(r.zoneId??0))}}var te=(e,t)=>e.reduce((n,o)=>n==null||t(o)>t(n)?o:n,null),X=e=>te(e,t=>t.date),T={ACTUAL:"ACTUAL",FORECAST:"FORECAST",NORMAL:"\
NORMAL"};var kt=(e,t,n)=>Math.max(0,(e+t)/2-n),gt=e=>{let t=Date.UTC(2e3,+e.slice(5,7)-1,+e.slice(8,10));return Math.round((t-Date.
UTC(2e3,0,1))/864e5)+1},tt=class e{constructor(t,n,o,r,a){n&&typeof n=="object"&&(r=F(n),n=n.baseTempC),this.base=n,this.
today=o,this.cool=r??n<5,this.wx=t,this.siblings=a||new Map,this.siblings.set(`${this.base}|${this.cool}`,this),this.byDate=
new Map;for(let h of t&&t.archive||[])this.byDate.set(h.date,h);for(let h of t&&t.recent||[])h.tMax!=null&&h.tMin!=null&&
this.byDate.set(h.date,h);let i=(t&&t.recent||[]).filter(h=>h.tMax!=null);this.forecastEnd=i.length?i[i.length-1].date:null,
this.hasWeather=this.byDate.size>0;let s=new Float64Array(367),u=new Float64Array(367),d=new Float64Array(367),c=new Float64Array(
367),f=new Int32Array(367);for(let h of t&&t.archive||[]){if(h.tMax==null||h.tMin==null)continue;let l=gt(h.date);s[l]+=
kt(h.tMax,h.tMin,n),u[l]+=h.tMax,d[l]+=h.tMin,c[l]+=h.rain||0,f[l]++}let m=0;for(let h=1;h<=366;h++)f[h]>0&&m++;if(this.
hasNormals=m>300,this.nGdd=new Float64Array(367),this.nMax=new Float64Array(367),this.nMin=new Float64Array(367),this.nRain=
new Float64Array(367),this.hasNormals)for(let h=1;h<=366;h++){let l=0,g=0,x=0,b=0,w=0;for(let p=-7;p<=7;p++){let M=h+p;M<
1&&(M+=366),M>366&&(M-=366),f[M]>0&&(l+=s[M]/f[M],g+=u[M]/f[M],x+=d[M]/f[M],b+=c[M]/f[M],w++)}w>0&&(this.nGdd[h]=l/w,this.
nMax[h]=g/w,this.nMin[h]=x/w,this.nRain[h]=b/w)}this._cache=new Map}forModel(t,n){if(t===this.base&&n===this.cool)return this;
let o=`${t}|${n}`,r=this.siblings.get(o);return r||(r=new e(this.wx,t,this.today,n,this.siblings)),r}forSettings(t){return this.
forModel(t.baseTempC,F(t))}day(t){let n=this._cache.get(t);if(n)return n;let o=this.byDate.get(t);if(o&&o.tMax!=null&&o.
tMin!=null)n={date:t,tMax:o.tMax,tMin:o.tMin,gdd:kt(o.tMax,o.tMin,this.base),src:t<this.today?T.ACTUAL:T.FORECAST,rain:o.
rain??null,et0:o.et0??null,soil:o.soil??null,cool:this.cool,code:o.code??null,rainProb:o.rainProb??null,wind:o.wind??null,
gust:o.gust??null,windDir:o.windDir??null};else{let r=gt(t);n=this.hasNormals?{date:t,tMax:this.nMax[r],tMin:this.nMin[r],
gdd:this.nGdd[r],src:T.NORMAL,rain:this.nRain[r],et0:null,soil:null,cool:this.cool}:{date:t,tMax:null,tMin:null,gdd:0,src:T.
NORMAL,rain:null,et0:null,soil:null,cool:this.cool}}return this._cache.set(t,n),n}normalDay(t){if(!this.hasNormals)return null;
let n=gt(t);return{date:t,tMax:this.nMax[n],tMin:this.nMin[n],gdd:this.nGdd[n],rain:this.nRain[n]}}range(t,n){let o=[];for(let r=t;r<=
n;r=y(r,1))o.push(this.day(r));return o}gddBetween(t,n){if(n<t)return 0;let o=0;for(let r of this.range(t,n))o+=r.gdd;return o}dateReaching(t,n,o=730){
if(!this.hasWeather)return null;let r=0,a=t;for(let i=0;i<o;i++){let s=this.day(a);if(r+=s.gdd,r>=n)return{date:a,src:s.
src};a=y(a,1)}return null}cycle(t){{let d=this.forSettings(t.settings);if(d!==this)return d.cycle(t)}let n=t.settings,o=X(
t.primo);if(!o)return{last:null,gddSince:0,threshold:n.reapplyGdd,predicted:null,predictedSrc:null,zone:"NONE",fraction:0};
let r=this.gddBetween(o.date,this.today),a=this.dateReaching(o.date,n.reapplyGdd),i=n.reapplyGdd>0?r/n.reapplyGdd:0,s=n.
warnPercent/100,u=i>=1.15?"OVERDUE":i>=1?"DUE":i>=s?"SOON":i>=.45?"PEAK":"BUILDING";return{last:o,gddSince:r,threshold:n.
reapplyGdd,predicted:a&&a.date,predictedSrc:a&&a.src,zone:u,fraction:i}}projection(t,n){{let s=this.forSettings(t.settings);
if(s!==this)return s.projection(t,n)}let o=t.settings,r=X(t.primo),a=r?this.gddBetween(r.date,y(this.today,-1)):0,i=[];for(let s of this.
range(this.today,y(this.today,n))){a>=o.reapplyGdd&&i.length===0&&(a=0),a+=s.gdd;let u=o.reapplyGdd>0&&a>=o.reapplyGdd;i.
push({date:s.date,cum:a,src:s.src,reapply:u}),u&&(a=0)}return i}history(t,n,o){{let u=this.forSettings(t.settings);if(u!==
this)return u.history(t,n,o)}let r=t.primo.map(u=>u.date).sort(),a=null;for(let u of r)u<=n&&(a=u);let i=a?this.gddBetween(
a,y(n,-1)):null,s=new Set(r);return this.range(n,o).map(u=>(s.has(u.date)&&(i=0),i!=null&&(i+=u.gdd),[u,i]))}due(t){let n=t.
date,o=et(n,this.today);if(t.reminderMode===pt.MANUAL)return t.intervalDays>0?{entry:t,date:y(n,t.intervalDays),progress:o/
t.intervalDays,basis:`Every ${t.intervalDays} days`}:null;if(t.reminderMode===pt.AUTO){let r=dt(t.category),a=t.intervalDays>
0?t.intervalDays:r.autoMaxDays,i=y(n,a);if(r.autoGdd>0&&this.hasWeather){let s=this.gddBetween(n,this.today),u=this.dateReaching(
n,r.autoGdd),d=!u||u.date>i?i:u.date;return{entry:t,date:d,progress:Math.max(s/r.autoGdd,o/a),basis:`Auto: ${Math.trunc(
s)} of ${r.autoGdd} GDD (max ${a} days)`}}return{entry:t,date:i,progress:o/a,basis:`Auto: every ${a} days`}}return null}activeDues(t){
let n=new Map;for(let o of t.inputs){let r=(o.product||"").trim().toLowerCase(),a=n.get(r);(!a||o.date>a.date)&&n.set(r,
o)}return[...n.values()].filter(o=>o.reminderMode!==pt.NONE&&!o.reminderDone).map(o=>this.due(o)).filter(Boolean).sort((o,r)=>(o.
date||"9").localeCompare(r.date||"9"))}regulationOutlook(t,n){{let d=this.forSettings(t.settings);if(d!==this)return d.regulationOutlook(
t,n)}let o=t.settings,r=this.projection(t,n),a=X(t.primo),i=this.range(this.today,y(this.today,n)),s=[];if(a){let d=this.
gddBetween(a.date,y(this.today,-1));s.push(-d),d>=o.reapplyGdd&&s.push(0)}let u=0;return i.map((d,c)=>{u+=d.gdd;let f=s.
length?Math.max(...s.map(m=>Nt(u-m,o.reapplyGdd))):0;return r[c]&&r[c].reapply&&s.push(u),[d,f*100]})}avgDailyGdd(t){let n=this.
range(y(this.today,-t),y(this.today,-1));return n.length?n.reduce((o,r)=>o+r.gdd,0)/n.length:0}avgGp(t){let n=this.range(
y(this.today,-t),y(this.today,-1)).map(lt).filter(o=>o!=null);return n.length?n.reduce((o,r)=>o+r,0)/n.length:0}nBudget(t){
let n=t.settings,o=+this.today.slice(0,4),r=Math.min(12,Math.max(1,n.nSeasonStartMonth)),a=`${o}-${String(r).padStart(2,
"0")}-01`;a>this.today&&(a=`${o-1}-${String(r).padStart(2,"0")}-01`);let i=y(`${+a.slice(0,4)+1}${a.slice(4)}`,-1),s=t.inputs.
filter(w=>w.date>=a&&w.date<=this.today),u=w=>t.allAreas?St(t,w.zoneId??0)/yt(t):1,d=s.reduce((w,p)=>{let M=St(t,p.zoneId??
0);return w+(ae(p,M)||0)*u(p)},0),c=s.filter(w=>se(w)&&vt(w.npk)==null).length,f=n.nTargetKgPer100m2>0?n.nTargetKgPer100m2:
Vt,m=w=>w.reduce((p,M)=>p+(lt(M)||0),0),h=m(this.range(a,this.today)),l=m(this.range(y(this.today,1),i)),g=h+l>0?h/(h+l):
0,x=f*g,b=d>f?"Over the yearly target":d<x-.15*f?"Behind pace":d>x+.15*f?"Ahead of pace":"On track";return{seasonStart:a,
applied:d,target:f,defaultTarget:!(n.nTargetKgPer100m2>0),expectedByNow:x,missingNpk:c,fraction:f>0?d/f:0,status:b}}soilTiming(t){
let n=t<0,o=+this.today.slice(5,7),r=(m,h)=>o>=m&&o<=h,a=n?r(7,11):r(1,5),i=n?r(2,5):r(8,11),s=this.range(y(this.today,-60),
y(this.today,14)).filter(m=>m.soil!=null);if(s.length<5)return null;let u=m=>{let h=s.slice(Math.max(0,m-4),m+1);return h.
reduce((l,g)=>l+g.soil,0)/h.length},d=-1;if(s.forEach((m,h)=>{m.date<=this.today&&(d=h)}),d<0)return null;let c=u(d),f=this.
today.slice(0,4);if(a){let m=null;for(let h=4;h<s.length;h++)if(u(h)>=13){m=h;break}return m==null?{title:"Spring pre-em\
ergent",body:`Soil is ${_(c,0)}\xB0C (5-day avg). Summer grass starts germinating once soil holds above 13\xB0C, so get pre-em\
ergent down before then.`,alertKey:null,active:!1}:s[m].date>this.today?{title:"Spring pre-emergent: apply soon",body:`S\
oil is forecast to reach a 13\xB0C average around ${v.pretty(s[m].date)}. Apply summer grass pre-emergent in the next fe\
w days.`,alertKey:`preem-spring-${f}`,active:!0}:c<18?{title:"Spring pre-emergent window open",body:`Soil has averaged a\
bove 13\xB0C since ${v.dmy(s[m].date)}. Summer grass is germinating: apply pre-emergent now if you haven't.`,alertKey:`p\
reem-spring-${f}`,active:!0}:{title:"Spring pre-emergent window closing",body:`Soil is ${_(c,0)}\xB0C. Pre-emergent applied\
 now will miss early germination; consider post-emergent control instead.`,alertKey:null,active:!1}}return i?c>21?{title:"\
