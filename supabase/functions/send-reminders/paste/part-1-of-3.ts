// Turf Pilot send-reminders, PART 1 of 3. Paste parts 1, 2 and 3 one after another.
function Q(e){let[t,n,o]=e.split("-").map(Number);return Date.UTC(t,n-1,o)}function Kt(e){return new Date(e).toISOString().
slice(0,10)}function y(e,t){return Kt(Q(e)+t*864e5)}function z(e,t){return Math.round((Q(t)-Q(e))/864e5)}function rt(e){
return(new Date(Q(e)).getUTCDay()+6)%7}function et(e){let t=new Intl.DateTimeFormat("en-CA",{timeZone:e||void 0,year:"numeric",month:"2-digit",day:"2-digit",hour:"\
2-digit",minute:"2-digit",hourCycle:"h23"}),n=Object.fromEntries(t.formatToParts(new Date).map(o=>[o.type,o.value]));return`${n.
year}-${n.month}-${n.day}T${n.hour}:${n.minute}`}var ft=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","No\
v","Dec"],at=["January","February","March","April","May","June","July","August","September","October","November","Decemb\
er"],gt=["Mon","Tue","Wed","Thu","Fri","Sat","Sun"],Bt=["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","S\
unday"],G={dowShort:e=>gt[rt(e)],dmy:e=>`${+e.slice(8,10)} ${ft[+e.slice(5,7)-1]}`,pretty:e=>`${gt[rt(e)]} ${+e.slice(8,
10)} ${ft[+e.slice(5,7)-1]}`,long:e=>`${Bt[rt(e)]} ${+e.slice(8,10)} ${at[+e.slice(5,7)-1]}`,monthYear:e=>`${at[+e.slice(
5,7)-1]} ${e.slice(0,4)}`,month:e=>at[e-1]};function N(e,t=2){if(e==null||isNaN(e))return"\u2013";if(t===0)return String(Math.round(e));let n=Number(e).toFixed(t);return n.
includes(".")?n.replace(/0+$/,"").replace(/\.$/,""):n}function yt(e){let t=Math.floor(e/60)%24,n=e%60,o=t%12===0?12:t%12,
r=t<12?"am":"pm";return n===0?`${o}${r}`:`${o}:${String(n).padStart(2,"0")}${r}`}var xt=1,I=0,zt=1.4,H={locationName:"Dubbo, NSW",latitude:-32.25,longitude:148.6,modelPreset:"couch_220",baseTempC:10,reapplyGdd:220,
warnPercent:90,lawnAreaM2:100,primoConcGPerL:120,defaultRateMl:0,themeMode:0,dynamicColor:!1,notifyHour:7,primoNotify:!0,
inputNotify:!0,weatherAlerts:!0,mowReminderDays:0,defaultMowHeightMm:15,mowHeightMm:0,mowReminderSmart:!1,amStartMin:420,
amEndMin:600,pmStartMin:1140,pmEndMin:1230,maxWindKmh:20,sprayAlerts:!0,defaultTrendDays:30,nTargetKgPer100m2:0,nSeasonStartMonth:1,
soilAlerts:!0,autoBackup:!1,backupTreeUri:"",lastAutoBackup:0,selectedZoneId:xt,primoPricePerL:0,diseaseAlerts:!0,diseaseOff:"",
dollarSpotPct:20};var st=[{id:"couch_220",label:"Couch / bermuda, e.g. TifTuf",short:"Couch",base:10,threshold:220,cool:!1,note:"Base 10\xB0C\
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
cool:!1,note:"Your own base temperature and interval."}],dt=e=>st.find(t=>t.id===e)||st[st.length-1],B=e=>{let t=dt(e.modelPreset);
return t.id==="custom"?e.baseTempC<5:t.cool};function ht(e,t){if(!t||!t.modelPreset)return e;let n=dt(t.modelPreset);return{...e,modelPreset:n.id,baseTempC:t.baseTempC??
n.base,reapplyGdd:t.reapplyGdd??n.threshold}}var Ht={GRANULAR:"Granular",LIQUID:"Liquid",all:["Granular","Liquid"]},it={
NONE:"NONE",MANUAL:"MANUAL",AUTO:"AUTO"},Y=[{name:"FERT_GRANULAR",label:"Fertiliser (granular)",autoGdd:600,autoMaxDays:70,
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
autoMaxDays:30,why:"Due after 30 days."}],pt=e=>e==="IRON_BIO"?Y[2]:Y.find(t=>t.name===e)||Y[Y.length-1];function $t(){return{version:1,settings:{...H},primo:[],mows:[],inputs:[],water:[],notified:[],zones:[],products:[],plan:[]}}function W(e){return e.zones.length?e.zones:[{id:xt,name:"Lawn",areaM2:e.settings.lawnAreaM2}]}function j(e){return e.zones.length>1}function Wt(e,t){return t===I?"All zones":(W(e).find(n=>n.id===t)||{name:"?"}).name}
function ct(e){return W(e).reduce((t,n)=>t+n.areaM2,0)}function wt(e,t){return t===I?ct(e):(W(e).find(n=>n.id===t)||{}).
areaM2??ct(e)}function jt(e,t){let n=j(e),o=r=>r===I||r===t.id||!n;return{...e,settings:{...n?ht(e.settings,t):e.settings,
lawnAreaM2:t.areaM2},primo:e.primo.filter(r=>o(r.zoneId??0)),mows:e.mows.filter(r=>o(r.zoneId??0)),inputs:e.inputs.filter(
r=>o(r.zoneId??0)),water:e.water.filter(r=>o(r.zoneId??0)),plan:(e.plan||[]).filter(r=>o(r.zoneId??0))}}var Jt=(e,t)=>e.reduce((n,o)=>n==null||t(o)>t(n)?o:n,null),K=e=>Jt(e,t=>t.date),C={ACTUAL:"ACTUAL",FORECAST:"FORECAST",NORMAL:"\
NORMAL"};var Mt=(e,t,n)=>Math.max(0,(e+t)/2-n),lt=e=>{let t=Date.UTC(2e3,+e.slice(5,7)-1,+e.slice(8,10));return Math.round((t-Date.
UTC(2e3,0,1))/864e5)+1},ut=class e{constructor(t,n,o,r,a){n&&typeof n=="object"&&(r=B(n),n=n.baseTempC),this.base=n,this.
today=o,this.cool=r??n<5,this.wx=t,this.siblings=a||new Map,this.siblings.set(`${this.base}|${this.cool}`,this),this.byDate=
new Map;for(let u of t&&t.archive||[])this.byDate.set(u.date,u);for(let u of t&&t.recent||[])u.tMax!=null&&u.tMin!=null&&
this.byDate.set(u.date,u);let i=(t&&t.recent||[]).filter(u=>u.tMax!=null);this.forecastEnd=i.length?i[i.length-1].date:null,
this.hasWeather=this.byDate.size>0;let s=new Float64Array(367),c=new Float64Array(367),h=new Float64Array(367),d=new Float64Array(
367),m=new Int32Array(367);for(let u of t&&t.archive||[]){if(u.tMax==null||u.tMin==null)continue;let f=lt(u.date);s[f]+=
Mt(u.tMax,u.tMin,n),c[f]+=u.tMax,h[f]+=u.tMin,d[f]+=u.rain||0,m[f]++}let l=0;for(let u=1;u<=366;u++)m[u]>0&&l++;if(this.
hasNormals=l>300,this.nGdd=new Float64Array(367),this.nMax=new Float64Array(367),this.nMin=new Float64Array(367),this.nRain=
new Float64Array(367),this.hasNormals)for(let u=1;u<=366;u++){let f=0,w=0,x=0,p=0,g=0;for(let $=-7;$<=7;$++){let b=u+$;b<
1&&(b+=366),b>366&&(b-=366),m[b]>0&&(f+=s[b]/m[b],w+=c[b]/m[b],x+=h[b]/m[b],p+=d[b]/m[b],g++)}g>0&&(this.nGdd[u]=f/g,this.
nMax[u]=w/g,this.nMin[u]=x/g,this.nRain[u]=p/g)}this._cache=new Map}forModel(t,n){if(t===this.base&&n===this.cool)return this;
let o=`${t}|${n}`,r=this.siblings.get(o);return r||(r=new e(this.wx,t,this.today,n,this.siblings)),r}forSettings(t){return this.
forModel(t.baseTempC,B(t))}day(t){let n=this._cache.get(t);if(n)return n;let o=this.byDate.get(t);if(o&&o.tMax!=null&&o.
tMin!=null)n={date:t,tMax:o.tMax,tMin:o.tMin,gdd:Mt(o.tMax,o.tMin,this.base),src:t<this.today?C.ACTUAL:C.FORECAST,rain:o.
rain??null,et0:o.et0??null,soil:o.soil??null,cool:this.cool,code:o.code??null,rainProb:o.rainProb??null,wind:o.wind??null,
gust:o.gust??null,windDir:o.windDir??null};else{let r=lt(t);n=this.hasNormals?{date:t,tMax:this.nMax[r],tMin:this.nMin[r],
gdd:this.nGdd[r],src:C.NORMAL,rain:this.nRain[r],et0:null,soil:null,cool:this.cool}:{date:t,tMax:null,tMin:null,gdd:0,src:C.
NORMAL,rain:null,et0:null,soil:null,cool:this.cool}}return this._cache.set(t,n),n}normalDay(t){if(!this.hasNormals)return null;
let n=lt(t);return{date:t,tMax:this.nMax[n],tMin:this.nMin[n],gdd:this.nGdd[n],rain:this.nRain[n]}}range(t,n){let o=[];for(let r=t;r<=
n;r=y(r,1))o.push(this.day(r));return o}gddBetween(t,n){if(n<t)return 0;let o=0;for(let r of this.range(t,n))o+=r.gdd;return o}dateReaching(t,n,o=730){
if(!this.hasWeather)return null;let r=0,a=t;for(let i=0;i<o;i++){let s=this.day(a);if(r+=s.gdd,r>=n)return{date:a,src:s.
src};a=y(a,1)}return null}cycle(t){{let h=this.forSettings(t.settings);if(h!==this)return h.cycle(t)}let n=t.settings,o=K(
t.primo);if(!o)return{last:null,gddSince:0,threshold:n.reapplyGdd,predicted:null,predictedSrc:null,zone:"NONE",fraction:0};
let r=this.gddBetween(o.date,this.today),a=this.dateReaching(o.date,n.reapplyGdd),i=n.reapplyGdd>0?r/n.reapplyGdd:0,s=n.
warnPercent/100,c=i>=1.15?"OVERDUE":i>=1?"DUE":i>=s?"SOON":i>=.45?"PEAK":"BUILDING";return{last:o,gddSince:r,threshold:n.
reapplyGdd,predicted:a&&a.date,predictedSrc:a&&a.src,zone:c,fraction:i}}projection(t,n){{let s=this.forSettings(t.settings);
if(s!==this)return s.projection(t,n)}let o=t.settings,r=K(t.primo),a=r?this.gddBetween(r.date,y(this.today,-1)):0,i=[];for(let s of this.
range(this.today,y(this.today,n))){a>=o.reapplyGdd&&i.length===0&&(a=0),a+=s.gdd;let c=o.reapplyGdd>0&&a>=o.reapplyGdd;i.
push({date:s.date,cum:a,src:s.src,reapply:c}),c&&(a=0)}return i}history(t,n,o){{let c=this.forSettings(t.settings);if(c!==
this)return c.history(t,n,o)}let r=t.primo.map(c=>c.date).sort(),a=null;for(let c of r)c<=n&&(a=c);let i=a?this.gddBetween(
a,y(n,-1)):null,s=new Set(r);return this.range(n,o).map(c=>(s.has(c.date)&&(i=0),i!=null&&(i+=c.gdd),[c,i]))}due(t){let n=t.
date,o=z(n,this.today);if(t.reminderMode===it.MANUAL)return t.intervalDays>0?{entry:t,date:y(n,t.intervalDays),progress:o/
t.intervalDays,basis:`Every ${t.intervalDays} days`}:null;if(t.reminderMode===it.AUTO){let r=pt(t.category),a=t.intervalDays>
0?t.intervalDays:r.autoMaxDays,i=y(n,a);if(r.autoGdd>0&&this.hasWeather){let s=this.gddBetween(n,this.today),c=this.dateReaching(
n,r.autoGdd),h=!c||c.date>i?i:c.date;return{entry:t,date:h,progress:Math.max(s/r.autoGdd,o/a),basis:`Auto: ${Math.trunc(
s)} of ${r.autoGdd} GDD (max ${a} days)`}}return{entry:t,date:i,progress:o/a,basis:`Auto: every ${a} days`}}return null}activeDues(t){
let n=new Map;for(let o of t.inputs){let r=(o.product||"").trim().toLowerCase(),a=n.get(r);(!a||o.date>a.date)&&n.set(r,
o)}return[...n.values()].filter(o=>o.reminderMode!==it.NONE&&!o.reminderDone).map(o=>this.due(o)).filter(Boolean).sort((o,r)=>(o.
date||"9").localeCompare(r.date||"9"))}regulationOutlook(t,n){{let h=this.forSettings(t.settings);if(h!==this)return h.regulationOutlook(
t,n)}let o=t.settings,r=this.projection(t,n),a=K(t.primo),i=this.range(this.today,y(this.today,n)),s=[];if(a){let h=this.
gddBetween(a.date,y(this.today,-1));s.push(-h),h>=o.reapplyGdd&&s.push(0)}let c=0;return i.map((h,d)=>{c+=h.gdd;let m=s.
length?Math.max(...s.map(l=>Dt(c-l,o.reapplyGdd))):0;return r[d]&&r[d].reapply&&s.push(c),[h,m*100]})}avgDailyGdd(t){let n=this.
range(y(this.today,-t),y(this.today,-1));return n.length?n.reduce((o,r)=>o+r.gdd,0)/n.length:0}avgGp(t){let n=this.range(
y(this.today,-t),y(this.today,-1)).map(X).filter(o=>o!=null);return n.length?n.reduce((o,r)=>o+r,0)/n.length:0}nBudget(t){
let n=t.settings,o=+this.today.slice(0,4),r=Math.min(12,Math.max(1,n.nSeasonStartMonth)),a=`${o}-${String(r).padStart(2,
"0")}-01`;a>this.today&&(a=`${o-1}-${String(r).padStart(2,"0")}-01`);let i=y(`${+a.slice(0,4)+1}${a.slice(4)}`,-1),s=t.inputs.
filter(g=>g.date>=a&&g.date<=this.today),c=g=>t.allAreas?wt(t,g.zoneId??0)/ct(t):1,h=s.reduce((g,$)=>{let b=wt(t,$.zoneId??
0);return g+(Qt($,b)||0)*c($)},0),d=s.filter(g=>Xt(g)&&St(g.npk)==null).length,m=n.nTargetKgPer100m2>0?n.nTargetKgPer100m2:
zt,l=g=>g.reduce(($,b)=>$+(X(b)||0),0),u=l(this.range(a,this.today)),f=l(this.range(y(this.today,1),i)),w=u+f>0?u/(u+f):
