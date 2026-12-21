// Turf Pilot send-reminders, PART 1 of 3. Paste parts 1, 2 and 3 one after another.
function ct(t){let[e,n,o]=t.split("-").map(Number);return Date.UTC(e,n-1,o)}function le(t){return new Date(t).toISOString().
slice(0,10)}function y(t,e){return le(ct(t)+e*864e5)}function ot(t,e){return Math.round((ct(e)-ct(t))/864e5)}function X(t){
return(new Date(ct(t)).getUTCDay()+6)%7}function ft(t){let e=new Intl.DateTimeFormat("en-CA",{timeZone:t||void 0,year:"numeric",month:"2-digit",day:"2-digit",hour:"\
2-digit",minute:"2-digit",hourCycle:"h23"}),n=Object.fromEntries(e.formatToParts(new Date).map(o=>[o.type,o.value]));return`${n.
year}-${n.month}-${n.day}T${n.hour}:${n.minute}`}var At=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","No\
v","Dec"],gt=["January","February","March","April","May","June","July","August","September","October","November","Decemb\
er"],Et=["Mon","Tue","Wed","Thu","Fri","Sat","Sun"],ce=["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","S\
unday"],O={dowShort:t=>Et[X(t)],dmy:t=>`${+t.slice(8,10)} ${At[+t.slice(5,7)-1]}`,pretty:t=>`${Et[X(t)]} ${+t.slice(8,10)}\
 ${At[+t.slice(5,7)-1]}`,long:t=>`${ce[X(t)]} ${+t.slice(8,10)} ${gt[+t.slice(5,7)-1]}`,monthYear:t=>`${gt[+t.slice(5,7)-
1]} ${t.slice(0,4)}`,month:t=>gt[t-1]};function R(t,e=2){if(t==null||isNaN(t))return"\u2013";if(e===0)return String(Math.round(t));let n=Number(t).toFixed(e);return n.
includes(".")?n.replace(/0+$/,"").replace(/\.$/,""):n}function Rt(t){let e=Math.floor(t/60)%24,n=t%60,o=e%12===0?12:e%12,
r=e<12?"am":"pm";return n===0?`${o}${r}`:`${o}:${String(n).padStart(2,"0")}${r}`}var Gt=1,F=0,ue=1.4,I={locationName:"Dubbo, NSW",latitude:-32.25,longitude:148.6,modelPreset:"couch_220",baseTempC:10,reapplyGdd:220,
warnPercent:90,lawnAreaM2:100,primoConcGPerL:120,defaultRateMl:0,themeMode:0,dynamicColor:!1,notifyHour:7,primoNotify:!0,
inputNotify:!0,weatherAlerts:!0,mowReminderDays:0,defaultMowHeightMm:15,mowHeightMm:0,mowReminderSmart:!1,waterNotify:!0,
waterHour:6,amStartMin:420,amEndMin:600,pmStartMin:1140,pmEndMin:1230,maxWindKmh:20,sprayAlerts:!0,defaultTrendDays:30,nTargetKgPer100m2:0,
nSeasonStartMonth:1,soilAlerts:!0,stressAlerts:!0,herbHeatC:30,pgrHeatC:35,liquidHeatC:35,granularHeatC:38,frostC:2,autoBackup:!1,
backupTreeUri:"",lastAutoBackup:0,selectedZoneId:Gt,primoPricePerL:0,pgrProductId:0,diseaseAlerts:!0,diseaseOff:"",dollarSpotPct:20};var yt=[{id:"couch_220",label:"Couch / bermuda, e.g. TifTuf",short:"Couch",base:10,threshold:220,cool:!1,note:"Base 10\xB0C\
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
cool:!1,note:"Your own base temperature and interval."}],xt=t=>yt.find(e=>e.id===t)||yt[yt.length-1],H=t=>{let e=xt(t.modelPreset);
return e.id==="custom"?t.baseTempC<5:e.cool};function $t(t,e){if(!e||!e.modelPreset)return t;let n=xt(e.modelPreset);return{...t,modelPreset:n.id,baseTempC:e.baseTempC??
n.base,reapplyGdd:e.reapplyGdd??n.threshold}}var It={GRANULAR:"Granular",LIQUID:"Liquid",all:["Granular","Liquid"]},wt={
NONE:"NONE",MANUAL:"MANUAL",AUTO:"AUTO"},it=[{name:"FERT_GRANULAR",label:"Fertiliser (granular)",autoGdd:600,autoMaxDays:70,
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
autoMaxDays:30,why:"Due after 30 days."}],pt=t=>t==="IRON_BIO"?it[2]:it.find(e=>e.name===t)||it[it.length-1];function Ut(){return{version:1,settings:{...I},primo:[],mows:[],inputs:[],water:[],notified:[],zones:[],products:[],plan:[]}}function K(t){return t.zones.length?t.zones:[{id:Gt,name:"Lawn",areaM2:t.settings.lawnAreaM2}]}function B(t){return t.zones.length>1}function de(t,e){return e===F?"All zones":(K(t).find(n=>n.id===e)||{name:"?"}).name}
function J(t){return K(t).reduce((e,n)=>e+n.areaM2,0)}function bt(t,e){return e===F?J(t):(K(t).find(n=>n.id===e)||{}).areaM2??
J(t)}function kt(t,e){let n=B(t),o=r=>r===F||r===e.id||!n;return{...t,settings:{...n?$t(t.settings,e):t.settings,lawnAreaM2:e.
areaM2},primo:t.primo.filter(r=>o(r.zoneId??0)),mows:t.mows.filter(r=>o(r.zoneId??0)),inputs:t.inputs.filter(r=>o(r.zoneId??
0)),water:t.water.filter(r=>o(r.zoneId??0)),plan:(t.plan||[]).filter(r=>o(r.zoneId??0))}}var he=(t,e)=>t.reduce((n,o)=>n==null||e(o)>e(n)?o:n,null),tt=t=>he(t,e=>e.date),_={ACTUAL:"ACTUAL",FORECAST:"FORECAST",
NORMAL:"NORMAL"};var Tt=(t,e,n)=>Math.max(0,(t+e)/2-n),Mt=t=>{let e=Date.UTC(2e3,+t.slice(5,7)-1,+t.slice(8,10));return Math.round((e-Date.
UTC(2e3,0,1))/864e5)+1},nt=class t{constructor(e,n,o,r,a){n&&typeof n=="object"&&(r=H(n),n=n.baseTempC),this.base=n,this.
today=o,this.cool=r??n<5,this.wx=e,this.siblings=a||new Map,this.siblings.set(`${this.base}|${this.cool}`,this),this.byDate=
new Map;for(let h of e&&e.archive||[])this.byDate.set(h.date,h);for(let h of e&&e.recent||[])h.tMax!=null&&h.tMin!=null&&
this.byDate.set(h.date,h);let i=(e&&e.recent||[]).filter(h=>h.tMax!=null);this.forecastEnd=i.length?i[i.length-1].date:null,
this.hasWeather=this.byDate.size>0;let s=new Float64Array(367),c=new Float64Array(367),d=new Float64Array(367),u=new Float64Array(
367),f=new Int32Array(367);for(let h of e&&e.archive||[]){if(h.tMax==null||h.tMin==null)continue;let l=Mt(h.date);s[l]+=
Tt(h.tMax,h.tMin,n),c[l]+=h.tMax,d[l]+=h.tMin,u[l]+=h.rain||0,f[l]++}let p=0;for(let h=1;h<=366;h++)f[h]>0&&p++;if(this.
hasNormals=p>300,this.nGdd=new Float64Array(367),this.nMax=new Float64Array(367),this.nMin=new Float64Array(367),this.nRain=
new Float64Array(367),this.hasNormals)for(let h=1;h<=366;h++){let l=0,g=0,x=0,b=0,w=0;for(let m=-7;m<=7;m++){let M=h+m;M<
1&&(M+=366),M>366&&(M-=366),f[M]>0&&(l+=s[M]/f[M],g+=c[M]/f[M],x+=d[M]/f[M],b+=u[M]/f[M],w++)}w>0&&(this.nGdd[h]=l/w,this.
nMax[h]=g/w,this.nMin[h]=x/w,this.nRain[h]=b/w)}this._cache=new Map}forModel(e,n){if(e===this.base&&n===this.cool)return this;
let o=`${e}|${n}`,r=this.siblings.get(o);return r||(r=new t(this.wx,e,this.today,n,this.siblings)),r}forSettings(e){return this.
forModel(e.baseTempC,H(e))}day(e){let n=this._cache.get(e);if(n)return n;let o=this.byDate.get(e);if(o&&o.tMax!=null&&o.
tMin!=null)n={date:e,tMax:o.tMax,tMin:o.tMin,gdd:Tt(o.tMax,o.tMin,this.base),src:e<this.today?_.ACTUAL:_.FORECAST,rain:o.
rain??null,et0:o.et0??null,soil:o.soil??null,cool:this.cool,code:o.code??null,rainProb:o.rainProb??null,wind:o.wind??null,
gust:o.gust??null,windDir:o.windDir??null};else{let r=Mt(e);n=this.hasNormals?{date:e,tMax:this.nMax[r],tMin:this.nMin[r],
gdd:this.nGdd[r],src:_.NORMAL,rain:this.nRain[r],et0:null,soil:null,cool:this.cool}:{date:e,tMax:null,tMin:null,gdd:0,src:_.
NORMAL,rain:null,et0:null,soil:null,cool:this.cool}}return this._cache.set(e,n),n}normalDay(e){if(!this.hasNormals)return null;
let n=Mt(e);return{date:e,tMax:this.nMax[n],tMin:this.nMin[n],gdd:this.nGdd[n],rain:this.nRain[n]}}range(e,n){let o=[];for(let r=e;r<=
n;r=y(r,1))o.push(this.day(r));return o}gddBetween(e,n){if(n<e)return 0;let o=0;for(let r of this.range(e,n))o+=r.gdd;return o}dateReaching(e,n,o=730){
if(!this.hasWeather)return null;let r=0,a=e;for(let i=0;i<o;i++){let s=this.day(a);if(r+=s.gdd,r>=n)return{date:a,src:s.
src};a=y(a,1)}return null}cycle(e){{let d=this.forSettings(e.settings);if(d!==this)return d.cycle(e)}let n=e.settings,o=tt(
e.primo);if(!o)return{last:null,gddSince:0,threshold:n.reapplyGdd,predicted:null,predictedSrc:null,zone:"NONE",fraction:0};
let r=this.gddBetween(o.date,this.today),a=this.dateReaching(o.date,n.reapplyGdd),i=n.reapplyGdd>0?r/n.reapplyGdd:0,s=n.
warnPercent/100,c=i>=1.15?"OVERDUE":i>=1?"DUE":i>=s?"SOON":i>=.45?"PEAK":"BUILDING";return{last:o,gddSince:r,threshold:n.
reapplyGdd,predicted:a&&a.date,predictedSrc:a&&a.src,zone:c,fraction:i}}projection(e,n){{let s=this.forSettings(e.settings);
if(s!==this)return s.projection(e,n)}let o=e.settings,r=tt(e.primo),a=r?this.gddBetween(r.date,y(this.today,-1)):0,i=[];
for(let s of this.range(this.today,y(this.today,n))){a>=o.reapplyGdd&&i.length===0&&(a=0),a+=s.gdd;let c=o.reapplyGdd>0&&
a>=o.reapplyGdd;i.push({date:s.date,cum:a,src:s.src,reapply:c}),c&&(a=0)}return i}history(e,n,o){{let c=this.forSettings(
e.settings);if(c!==this)return c.history(e,n,o)}let r=e.primo.map(c=>c.date).sort(),a=null;for(let c of r)c<=n&&(a=c);let i=a?
this.gddBetween(a,y(n,-1)):null,s=new Set(r);return this.range(n,o).map(c=>(s.has(c.date)&&(i=0),i!=null&&(i+=c.gdd),[c,
i]))}due(e){let n=e.date,o=ot(n,this.today);if(e.reminderMode===wt.MANUAL)return e.intervalDays>0?{entry:e,date:y(n,e.intervalDays),
progress:o/e.intervalDays,basis:`Every ${e.intervalDays} days`}:null;if(e.reminderMode===wt.AUTO){let r=pt(e.category),a=e.
intervalDays>0?e.intervalDays:r.autoMaxDays,i=y(n,a);if(r.autoGdd>0&&this.hasWeather){let s=this.gddBetween(n,this.today),
c=this.dateReaching(n,r.autoGdd),d=!c||c.date>i?i:c.date;return{entry:e,date:d,progress:Math.max(s/r.autoGdd,o/a),basis:`\
Auto: ${Math.trunc(s)} of ${r.autoGdd} GDD (max ${a} days)`}}return{entry:e,date:i,progress:o/a,basis:`Auto: every ${a} \
days`}}return null}activeDues(e){let n=new Map;for(let o of e.inputs){let r=(o.product||"").trim().toLowerCase(),a=n.get(
r);(!a||o.date>a.date)&&n.set(r,o)}return[...n.values()].filter(o=>o.reminderMode!==wt.NONE&&!o.reminderDone).map(o=>this.
due(o)).filter(Boolean).sort((o,r)=>(o.date||"9").localeCompare(r.date||"9"))}regulationOutlook(e,n){{let d=this.forSettings(
e.settings);if(d!==this)return d.regulationOutlook(e,n)}let o=e.settings,r=this.projection(e,n),a=tt(e.primo),i=this.range(
this.today,y(this.today,n)),s=[];if(a){let d=this.gddBetween(a.date,y(this.today,-1));s.push(-d),d>=o.reapplyGdd&&s.push(
0)}let c=0;return i.map((d,u)=>{c+=d.gdd;let f=s.length?Math.max(...s.map(p=>Ft(c-p,o.reapplyGdd))):0;return r[u]&&r[u].
reapply&&s.push(c),[d,f*100]})}avgDailyGdd(e){let n=this.range(y(this.today,-e),y(this.today,-1));return n.length?n.reduce(
(o,r)=>o+r.gdd,0)/n.length:0}avgGp(e){let n=this.range(y(this.today,-e),y(this.today,-1)).map(ut).filter(o=>o!=null);return n.
length?n.reduce((o,r)=>o+r,0)/n.length:0}nBudget(e){let n=e.settings,o=+this.today.slice(0,4),r=Math.min(12,Math.max(1,n.
nSeasonStartMonth)),a=`${o}-${String(r).padStart(2,"0")}-01`;a>this.today&&(a=`${o-1}-${String(r).padStart(2,"0")}-01`);
let i=y(`${+a.slice(0,4)+1}${a.slice(4)}`,-1),s=e.inputs.filter(w=>w.date>=a&&w.date<=this.today),c=w=>e.allAreas?bt(e,w.
zoneId??0)/J(e):1,d=s.reduce((w,m)=>{let M=bt(e,m.zoneId??0);return w+(ge(m,M)||0)*c(m)},0),u=s.filter(w=>ye(w)&&Ht(w.npk)==
null).length,f=n.nTargetKgPer100m2>0?n.nTargetKgPer100m2:ue,p=w=>w.reduce((m,M)=>m+(ut(M)||0),0),h=p(this.range(a,this.today)),
l=p(this.range(y(this.today,1),i)),g=h+l>0?h/(h+l):0,x=f*g,b=d>f?"Over the yearly target":d<x-.15*f?"Behind pace":d>x+.15*
f?"Ahead of pace":"On track";return{seasonStart:a,applied:d,target:f,defaultTarget:!(n.nTargetKgPer100m2>0),expectedByNow:x,
missingNpk:u,fraction:f>0?d/f:0,status:b}}soilTiming(e){let n=e<0,o=+this.today.slice(5,7),r=(p,h)=>o>=p&&o<=h,a=n?r(7,11):
r(1,5),i=n?r(2,5):r(8,11),s=this.range(y(this.today,-60),y(this.today,14)).filter(p=>p.soil!=null);if(s.length<5)return null;
let c=p=>{let h=s.slice(Math.max(0,p-4),p+1);return h.reduce((l,g)=>l+g.soil,0)/h.length},d=-1;if(s.forEach((p,h)=>{p.date<=
this.today&&(d=h)}),d<0)return null;let u=c(d),f=this.today.slice(0,4);if(a){let p=null;for(let h=4;h<s.length;h++)if(c(
h)>=13){p=h;break}return p==null?{title:"Spring pre-emergent",body:`Soil is ${R(u,0)}\xB0C (5-day avg). Summer grass starts\
 germinating once soil holds above 13\xB0C, so get pre-emergent down before then.`,alertKey:null,active:!1}:s[p].date>this.
today?{title:"Spring pre-emergent: apply soon",body:`Soil is forecast to reach a 13\xB0C average around ${O.pretty(s[p].
date)}. Apply summer grass pre-emergent in the next few days.`,alertKey:`preem-spring-${f}`,active:!0}:u<18?{title:"Spri\
ng pre-emergent window open",body:`Soil has averaged above 13\xB0C since ${O.dmy(s[p].date)}. Summer grass is germinatin\
g: apply pre-emergent now if you haven't.`,alertKey:`preem-spring-${f}`,active:!0}:{title:"Spring pre-emergent window cl\
osing",body:`Soil is ${R(u,0)}\xB0C. Pre-emergent applied now will miss early germination; consider post-emergent control i\
nstead.`,alertKey:null,active:!1}}return i?u>21?{title:"Autumn window approaching",body:`Soil is ${R(u,0)}\xB0C. When it dr\
ops below 21\xB0C it's time for spring dead spot preventative fungicide and winter grass (Poa) pre-emergent.`,alertKey:null,
active:!1}:u>=15?{title:"Autumn window open",body:`Soil is ${R(u,0)}\xB0C (21\u219215\xB0C window). Apply spring dead spot preventa\
tive and winter grass pre-emergent now.`,alertKey:`autumn-${f}`,active:!0}:{title:"Autumn window closing",body:`Soil is ${R(
u,0)}\xB0C. Couch is heading into dormancy.`,alertKey:null,active:!1}:null}};function Ft(t,e){if(t<0||e<=0)return 0;let n=e/
1.3,o=1.8*n,r=2.5*n;return t<=n?Math.sin(Math.PI/2*Math.sqrt(t/n)):t<=o?Math.cos(Math.PI/2*(t-n)/(o-n)):t<=r?-.2*Math.sin(
