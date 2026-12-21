// Turf Pilot send-reminders, PART 1 of 3. Paste parts 1, 2 and 3 one after another.
function K(e){let[t,n,r]=e.split("-").map(Number);return Date.UTC(t,n-1,r)}function Rt(e){return new Date(e).toISOString().
slice(0,10)}function g(e,t){return Rt(K(e)+t*864e5)}function dt(e,t){return Math.round((K(t)-K(e))/864e5)}function W(e){
return(new Date(K(e)).getUTCDay()+6)%7}function H(e){let t=new Intl.DateTimeFormat("en-CA",{timeZone:e||void 0,year:"numeric",month:"2-digit",day:"2-digit",hour:"\
2-digit",minute:"2-digit",hourCycle:"h23"}),n=Object.fromEntries(t.formatToParts(new Date).map(r=>[r.type,r.value]));return`${n.
year}-${n.month}-${n.day}T${n.hour}:${n.minute}`}var rt=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","No\
v","Dec"],J=["January","February","March","April","May","June","July","August","September","October","November","Decembe\
r"],ot=["Mon","Tue","Wed","Thu","Fri","Sat","Sun"],Nt=["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Su\
nday"],T={dowShort:e=>ot[W(e)],dmy:e=>`${+e.slice(8,10)} ${rt[+e.slice(5,7)-1]}`,pretty:e=>`${ot[W(e)]} ${+e.slice(8,10)}\
 ${rt[+e.slice(5,7)-1]}`,long:e=>`${Nt[W(e)]} ${+e.slice(8,10)} ${J[+e.slice(5,7)-1]}`,monthYear:e=>`${J[+e.slice(5,7)-1]}\
 ${e.slice(0,4)}`,month:e=>J[e-1]};function G(e,t=2){if(e==null||isNaN(e))return"\u2013";if(t===0)return String(Math.round(e));let n=Number(e).toFixed(t);return n.
includes(".")?n.replace(/0+$/,"").replace(/\.$/,""):n}function at(e){let t=Math.floor(e/60)%24,n=e%60,r=t%12===0?12:t%12,
o=t<12?"am":"pm";return n===0?`${r}${o}`:`${r}:${String(n).padStart(2,"0")}${o}`}var pt=1,X=0,Tt=1.4,R={locationName:"Dubbo, NSW",latitude:-32.25,longitude:148.6,modelPreset:"couch_220",baseTempC:10,reapplyGdd:220,
warnPercent:90,lawnAreaM2:100,primoConcGPerL:120,defaultRateMl:0,themeMode:0,dynamicColor:!1,notifyHour:7,primoNotify:!0,
inputNotify:!0,weatherAlerts:!0,mowReminderDays:0,defaultMowHeightMm:15,amStartMin:420,amEndMin:600,pmStartMin:1140,pmEndMin:1230,
maxWindKmh:20,sprayAlerts:!0,defaultTrendDays:30,nTargetKgPer100m2:0,nSeasonStartMonth:1,soilAlerts:!0,stressAlerts:!0,herbHeatC:30,
pgrHeatC:35,liquidHeatC:35,granularHeatC:38,frostC:2,autoBackup:!1,backupTreeUri:"",lastAutoBackup:0,selectedZoneId:pt,primoPricePerL:0};var Y=[{id:"couch_220",label:"Couch / bermuda, e.g. TifTuf",short:"Couch",base:10,threshold:220,cool:!1,note:"Base 10\xB0C,\
 reapply at 220 GDD. Peak suppression on hybrid bermudagrass occurs at about 166\u2013177 GDD (base 10\xB0C) (Reasor et al. 2018\
). Reapplying at 1.3\xD7 the peak (Kreuser & Soldat 2011) gives ~216\u2013230 GDD, used by Parkes & Reasor."},{id:"couch\
_180",label:"Couch \u2013 tighter control",short:"Couch (tight)",base:10,threshold:180,cool:!1,note:"Base 10\xB0C, reapply \
at 180 GDD, i.e. right after peak suppression. More applications, more even regulation."},{id:"couch_260",label:"Couch \u2013\
 relaxed (home lawn)",short:"Couch (relaxed)",base:10,threshold:260,cool:!1,note:"Base 10\xB0C, reapply at 260 GDD. Bermuda\
grass showed little rebound growth, so longer intervals can work on lawns."},{id:"buffalo_220",label:"Buffalo (St August\
ine)",short:"Buffalo",base:10,threshold:220,cool:!1,note:"Base 10\xB0C, reapply at 220 GDD. No GDD study exists for buffalo\
, so this uses the couch model. Trinexapac-ethyl suppression on St Augustine lasts about 4 weeks (McCarty et al. 2004), \
similar to couch. Fine-tune against your clippings."},{id:"zoysia_220",label:"Zoysia",short:"Zoysia",base:10,threshold:220,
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
cool:!1,note:"Your own base temperature and interval."}],ht=e=>Y.find(t=>t.id===e)||Y[Y.length-1],st=e=>{let t=ht(e.modelPreset);
return t.id==="custom"?e.baseTempC<5:t.cool};function Gt(e,t){if(!t||!t.modelPreset)return e;let n=ht(t.modelPreset);return{...e,modelPreset:n.id,baseTempC:t.baseTempC??
n.base,reapplyGdd:t.reapplyGdd??n.threshold}}var ft={GRANULAR:"Granular",LIQUID:"Liquid",all:["Granular","Liquid"]},q={NONE:"\
NONE",MANUAL:"MANUAL",AUTO:"AUTO"},F=[{name:"FERT_GRANULAR",label:"Fertiliser (granular)",autoGdd:600,autoMaxDays:70,why:"\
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
Due after 30 days."}],tt=e=>e==="IRON_BIO"?F[2]:F.find(t=>t.name===e)||F[F.length-1];function yt(){return{version:1,settings:{...R},primo:[],mows:[],inputs:[],water:[],notified:[],zones:[],products:[]}}function et(e){return e.zones.length?e.zones:[{id:pt,name:"Lawn",areaM2:e.settings.lawnAreaM2}]}function mt(e){return e.zones.length>1}function Z(e){return et(e).reduce((t,n)=>t+n.areaM2,0)}function it(e,t){return t===X?Z(e):(et(e).find(n=>n.id===t)||{}).
areaM2??Z(e)}function vt(e,t){let n=mt(e),r=o=>o===X||o===t.id||!n;return{...e,settings:{...n?Gt(e.settings,t):e.settings,
lawnAreaM2:t.areaM2},primo:e.primo.filter(o=>r(o.zoneId??0)),mows:e.mows.filter(o=>r(o.zoneId??0)),inputs:e.inputs.filter(
o=>r(o.zoneId??0)),water:e.water.filter(o=>r(o.zoneId??0))}}var Lt=(e,t)=>e.reduce((n,r)=>n==null||t(r)>t(n)?r:n,null),B=e=>Lt(e,t=>t.date),O={ACTUAL:"ACTUAL",FORECAST:"FORECAST",NORMAL:"\
NORMAL"};var lt=(e,t,n)=>Math.max(0,(e+t)/2-n),V=e=>{let t=Date.UTC(2e3,+e.slice(5,7)-1,+e.slice(8,10));return Math.round((t-Date.
UTC(2e3,0,1))/864e5)+1},Q=class e{constructor(t,n,r,o,a){n&&typeof n=="object"&&(o=st(n),n=n.baseTempC),this.base=n,this.
today=r,this.cool=o??n<5,this.wx=t,this.siblings=a||new Map,this.siblings.set(`${this.base}|${this.cool}`,this),this.byDate=
new Map;for(let s of t&&t.archive||[])this.byDate.set(s.date,s);for(let s of t&&t.recent||[])s.tMax!=null&&s.tMin!=null&&
this.byDate.set(s.date,s);let i=(t&&t.recent||[]).filter(s=>s.tMax!=null);this.forecastEnd=i.length?i[i.length-1].date:null,
this.hasWeather=this.byDate.size>0;let u=new Float64Array(367),d=new Float64Array(367),h=new Float64Array(367),l=new Float64Array(
367),y=new Int32Array(367);for(let s of t&&t.archive||[]){if(s.tMax==null||s.tMin==null)continue;let c=V(s.date);u[c]+=lt(
s.tMax,s.tMin,n),d[c]+=s.tMax,h[c]+=s.tMin,l[c]+=s.rain||0,y[c]++}let p=0;for(let s=1;s<=366;s++)y[s]>0&&p++;if(this.hasNormals=
p>300,this.nGdd=new Float64Array(367),this.nMax=new Float64Array(367),this.nMin=new Float64Array(367),this.nRain=new Float64Array(
367),this.hasNormals)for(let s=1;s<=366;s++){let c=0,w=0,M=0,x=0,b=0;for(let f=-7;f<=7;f++){let m=s+f;m<1&&(m+=366),m>366&&
(m-=366),y[m]>0&&(c+=u[m]/y[m],w+=d[m]/y[m],M+=h[m]/y[m],x+=l[m]/y[m],b++)}b>0&&(this.nGdd[s]=c/b,this.nMax[s]=w/b,this.
nMin[s]=M/b,this.nRain[s]=x/b)}this._cache=new Map}forModel(t,n){if(t===this.base&&n===this.cool)return this;let r=`${t}\
|${n}`,o=this.siblings.get(r);return o||(o=new e(this.wx,t,this.today,n,this.siblings)),o}forSettings(t){return this.forModel(
t.baseTempC,st(t))}day(t){let n=this._cache.get(t);if(n)return n;let r=this.byDate.get(t);if(r&&r.tMax!=null&&r.tMin!=null)
n={date:t,tMax:r.tMax,tMin:r.tMin,gdd:lt(r.tMax,r.tMin,this.base),src:t<this.today?O.ACTUAL:O.FORECAST,rain:r.rain??null,
et0:r.et0??null,soil:r.soil??null,cool:this.cool,code:r.code??null,rainProb:r.rainProb??null,wind:r.wind??null,gust:r.gust??
null,windDir:r.windDir??null};else{let o=V(t);n=this.hasNormals?{date:t,tMax:this.nMax[o],tMin:this.nMin[o],gdd:this.nGdd[o],
src:O.NORMAL,rain:this.nRain[o],et0:null,soil:null,cool:this.cool}:{date:t,tMax:null,tMin:null,gdd:0,src:O.NORMAL,rain:null,
et0:null,soil:null,cool:this.cool}}return this._cache.set(t,n),n}normalDay(t){if(!this.hasNormals)return null;let n=V(t);
return{date:t,tMax:this.nMax[n],tMin:this.nMin[n],gdd:this.nGdd[n],rain:this.nRain[n]}}range(t,n){let r=[];for(let o=t;o<=
n;o=g(o,1))r.push(this.day(o));return r}gddBetween(t,n){if(n<t)return 0;let r=0;for(let o of this.range(t,n))r+=o.gdd;return r}dateReaching(t,n,r=730){
if(!this.hasWeather)return null;let o=0,a=t;for(let i=0;i<r;i++){let u=this.day(a);if(o+=u.gdd,o>=n)return{date:a,src:u.
src};a=g(a,1)}return null}cycle(t){{let h=this.forSettings(t.settings);if(h!==this)return h.cycle(t)}let n=t.settings,r=B(
t.primo);if(!r)return{last:null,gddSince:0,threshold:n.reapplyGdd,predicted:null,predictedSrc:null,zone:"NONE",fraction:0};
let o=this.gddBetween(r.date,this.today),a=this.dateReaching(r.date,n.reapplyGdd),i=n.reapplyGdd>0?o/n.reapplyGdd:0,u=n.
warnPercent/100,d=i>=1.15?"OVERDUE":i>=1?"DUE":i>=u?"SOON":i>=.45?"PEAK":"BUILDING";return{last:r,gddSince:o,threshold:n.
reapplyGdd,predicted:a&&a.date,predictedSrc:a&&a.src,zone:d,fraction:i}}projection(t,n){{let u=this.forSettings(t.settings);
