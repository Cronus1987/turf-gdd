// Turf Pilot send-reminders, PART 1 of 3. Paste parts 1, 2 and 3 one after another.
function P(t){let[e,n,r]=t.split("-").map(Number);return Date.UTC(e,n-1,r)}function xt(t){return new Date(t).toISOString().
slice(0,10)}function g(t,e){return xt(P(t)+e*864e5)}function rt(t,e){return Math.round((P(e)-P(t))/864e5)}function B(t){
return(new Date(P(t)).getUTCDay()+6)%7}function F(t){let e=new Intl.DateTimeFormat("en-CA",{timeZone:t||void 0,year:"numeric",month:"2-digit",day:"2-digit",hour:"\
2-digit",minute:"2-digit",hourCycle:"h23"}),n=Object.fromEntries(e.formatToParts(new Date).map(r=>[r.type,r.value]));return`${n.
year}-${n.month}-${n.day}T${n.hour}:${n.minute}`}var V=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov",
"Dec"],z=["January","February","March","April","May","June","July","August","September","October","November","December"],
Y=["Mon","Tue","Wed","Thu","Fri","Sat","Sun"],Dt=["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"],
R={dowShort:t=>Y[B(t)],dmy:t=>`${+t.slice(8,10)} ${V[+t.slice(5,7)-1]}`,pretty:t=>`${Y[B(t)]} ${+t.slice(8,10)} ${V[+t.slice(
5,7)-1]}`,long:t=>`${Dt[B(t)]} ${+t.slice(8,10)} ${z[+t.slice(5,7)-1]}`,monthYear:t=>`${z[+t.slice(5,7)-1]} ${t.slice(0,
4)}`,month:t=>z[t-1]};function E(t,e=2){if(t==null||isNaN(t))return"\u2013";if(e===0)return String(Math.round(t));let n=Number(t).toFixed(e);return n.
includes(".")?n.replace(/0+$/,"").replace(/\.$/,""):n}function Q(t){let e=Math.floor(t/60)%24,n=t%60,r=e%12===0?12:e%12,
a=e<12?"am":"pm";return n===0?`${r}${a}`:`${r}:${String(n).padStart(2,"0")}${a}`}var at=1,J=0,At=1.4,G={locationName:"Dubbo, NSW",latitude:-32.25,longitude:148.6,modelPreset:"couch_220",baseTempC:10,reapplyGdd:220,
warnPercent:90,lawnAreaM2:100,primoConcGPerL:120,defaultRateMl:0,themeMode:0,dynamicColor:!1,notifyHour:7,primoNotify:!0,
inputNotify:!0,weatherAlerts:!0,mowReminderDays:0,defaultMowHeightMm:15,amStartMin:420,amEndMin:600,pmStartMin:1140,pmEndMin:1230,
maxWindKmh:20,sprayAlerts:!0,defaultTrendDays:30,nTargetKgPer100m2:0,nSeasonStartMonth:1,soilAlerts:!0,autoBackup:!1,backupTreeUri:"",
lastAutoBackup:0,selectedZoneId:at,primoPricePerL:0};var $t={GRANULAR:"Granular",LIQUID:"Liquid",all:["Granular","Liquid"]},W={NONE:"NONE",MANUAL:"MANUAL",AUTO:"AUTO"},U=[{name:"\
FERT_GRANULAR",label:"Fertiliser (granular)",autoGdd:600,autoMaxDays:70,why:"Slow-release granular N usually lasts ~6\u20138 \
weeks in summer. Due after 600 GDD or 70 days."},{name:"FERT_LIQUID",label:"Fertiliser (liquid / foliar)",autoGdd:200,autoMaxDays:35,
why:"Foliar feeds are used up quickly by actively growing couch. Due after 200 GDD or 35 days."},{name:"IRON",label:"Iro\
n",autoGdd:150,autoMaxDays:28,why:"Iron colour response fades as new leaves grow out. Due after 150 GDD or 28 days."},{name:"\
BIOSTIM",label:"Seaweed / biostimulant",autoGdd:200,autoMaxDays:28,why:"Seaweed and biostimulants are usually applied ev\
ery 2\u20134 weeks in the growing season. Due after 200 GDD or 28 days."},{name:"WETTING",label:"Wetting agent",autoGdd:0,
autoMaxDays:30,why:"Most soil surfactants are labelled for ~monthly use. Due after 30 days."},{name:"PRE_EM",label:"Pre-\
emergent herbicide",autoGdd:0,autoMaxDays:90,why:"Pre-emergent barriers typically last ~3 months. Due after 90 days."},{
name:"POST_EM",label:"Post-emergent herbicide",autoGdd:0,autoMaxDays:42,why:"Follow-up spot spray check. Due after 42 da\
ys."},{name:"FUNG_INSECT",label:"Fungicide / insecticide",autoGdd:0,autoMaxDays:28,why:"Typical residual is 2\u20134 weeks. D\
ue after 28 days."},{name:"AMENDMENT",label:"Soil amendment (lime, gypsum, etc.)",autoGdd:0,autoMaxDays:180,why:"Amendme\
nts are slow acting. Due after 180 days."},{name:"TOPDRESS",label:"Topdressing / sand",autoGdd:0,autoMaxDays:120,why:"Du\
e after 120 days."},{name:"OTHER",label:"Other",autoGdd:0,autoMaxDays:30,why:"Due after 30 days."}],ot=t=>t==="IRON_BIO"?
U[2]:U.find(e=>e.name===t)||U[U.length-1];function it(){return{version:1,settings:{...G},primo:[],mows:[],inputs:[],water:[],notified:[],zones:[],products:[]}}function H(t){return t.zones.length?t.zones:[{id:at,name:"Lawn",areaM2:t.settings.lawnAreaM2}]}function st(t){return t.zones.length>1}function X(t){return H(t).reduce((e,n)=>e+n.areaM2,0)}function St(t,e){return e===J?X(t):(H(t).find(n=>n.id===e)||{}).areaM2??
X(t)}function Et(t,e){let n=st(t),r=a=>a===J||a===e.id||!n;return{...t,settings:{...t.settings,lawnAreaM2:e.areaM2},primo:t.
primo.filter(a=>r(a.zoneId??0)),mows:t.mows.filter(a=>r(a.zoneId??0)),inputs:t.inputs.filter(a=>r(a.zoneId??0)),water:t.
water.filter(a=>r(a.zoneId??0))}}var kt=(t,e)=>t.reduce((n,r)=>n==null||e(r)>e(n)?r:n,null),L=t=>kt(t,e=>e.date),v={ACTUAL:"\
ACTUAL",FORECAST:"FORECAST",NORMAL:"NORMAL"};var tt=(t,e,n)=>Math.max(0,(t+e)/2-n),et=t=>{let e=Date.UTC(2e3,+t.slice(5,7)-1,+t.slice(8,10));return Math.round((e-Date.
UTC(2e3,0,1))/864e5)+1},j=class{constructor(e,n,r){this.base=n,this.today=r,this.byDate=new Map;for(let l of e&&e.archive||
[])this.byDate.set(l.date,l);for(let l of e&&e.recent||[])l.tMax!=null&&l.tMin!=null&&this.byDate.set(l.date,l);let a=(e&&
e.recent||[]).filter(l=>l.tMax!=null);this.forecastEnd=a.length?a[a.length-1].date:null,this.hasWeather=this.byDate.size>
0;let o=new Float64Array(367),s=new Float64Array(367),h=new Float64Array(367),u=new Float64Array(367),d=new Int32Array(367);
for(let l of e&&e.archive||[]){if(l.tMax==null||l.tMin==null)continue;let i=et(l.date);o[i]+=tt(l.tMax,l.tMin,n),s[i]+=l.
tMax,h[i]+=l.tMin,u[i]+=l.rain||0,d[i]++}let p=0;for(let l=1;l<=366;l++)d[l]>0&&p++;if(this.hasNormals=p>300,this.nGdd=new Float64Array(
367),this.nMax=new Float64Array(367),this.nMin=new Float64Array(367),this.nRain=new Float64Array(367),this.hasNormals)for(let l=1;l<=
366;l++){let i=0,y=0,f=0,w=0,D=0;for(let c=-7;c<=7;c++){let m=l+c;m<1&&(m+=366),m>366&&(m-=366),d[m]>0&&(i+=o[m]/d[m],y+=
s[m]/d[m],f+=h[m]/d[m],w+=u[m]/d[m],D++)}D>0&&(this.nGdd[l]=i/D,this.nMax[l]=y/D,this.nMin[l]=f/D,this.nRain[l]=w/D)}this.
_cache=new Map}day(e){let n=this._cache.get(e);if(n)return n;let r=this.byDate.get(e);if(r&&r.tMax!=null&&r.tMin!=null)n=
{date:e,tMax:r.tMax,tMin:r.tMin,gdd:tt(r.tMax,r.tMin,this.base),src:e<this.today?v.ACTUAL:v.FORECAST,rain:r.rain??null,et0:r.
et0??null,soil:r.soil??null};else{let a=et(e);n=this.hasNormals?{date:e,tMax:this.nMax[a],tMin:this.nMin[a],gdd:this.nGdd[a],
src:v.NORMAL,rain:this.nRain[a],et0:null,soil:null}:{date:e,tMax:null,tMin:null,gdd:0,src:v.NORMAL,rain:null,et0:null,soil:null}}
return this._cache.set(e,n),n}range(e,n){let r=[];for(let a=e;a<=n;a=g(a,1))r.push(this.day(a));return r}gddBetween(e,n){
if(n<e)return 0;let r=0;for(let a of this.range(e,n))r+=a.gdd;return r}dateReaching(e,n,r=730){if(!this.hasWeather)return null;
let a=0,o=e;for(let s=0;s<r;s++){let h=this.day(o);if(a+=h.gdd,a>=n)return{date:o,src:h.src};o=g(o,1)}return null}cycle(e){
let n=e.settings,r=L(e.primo);if(!r)return{last:null,gddSince:0,threshold:n.reapplyGdd,predicted:null,predictedSrc:null,
zone:"NONE",fraction:0};let a=this.gddBetween(r.date,this.today),o=this.dateReaching(r.date,n.reapplyGdd),s=n.reapplyGdd>
0?a/n.reapplyGdd:0,h=n.warnPercent/100,u=s>=1.15?"OVERDUE":s>=1?"DUE":s>=h?"SOON":s>=.45?"PEAK":"BUILDING";return{last:r,
gddSince:a,threshold:n.reapplyGdd,predicted:o&&o.date,predictedSrc:o&&o.src,zone:u,fraction:s}}projection(e,n){let r=e.settings,
a=L(e.primo),o=a?this.gddBetween(a.date,g(this.today,-1)):0,s=[];for(let h of this.range(this.today,g(this.today,n))){o>=
r.reapplyGdd&&s.length===0&&(o=0),o+=h.gdd;let u=r.reapplyGdd>0&&o>=r.reapplyGdd;s.push({date:h.date,cum:o,src:h.src,reapply:u}),
u&&(o=0)}return s}history(e,n,r){let a=e.primo.map(u=>u.date).sort(),o=null;for(let u of a)u<=n&&(o=u);let s=o?this.gddBetween(
o,g(n,-1)):null,h=new Set(a);return this.range(n,r).map(u=>(h.has(u.date)&&(s=0),s!=null&&(s+=u.gdd),[u,s]))}due(e){let n=e.
date,r=rt(n,this.today);if(e.reminderMode===W.MANUAL)return e.intervalDays>0?{entry:e,date:g(n,e.intervalDays),progress:r/
e.intervalDays,basis:`Every ${e.intervalDays} days`}:null;if(e.reminderMode===W.AUTO){let a=ot(e.category),o=e.intervalDays>
0?e.intervalDays:a.autoMaxDays,s=g(n,o);if(a.autoGdd>0&&this.hasWeather){let h=this.gddBetween(n,this.today),u=this.dateReaching(
n,a.autoGdd),d=!u||u.date>s?s:u.date;return{entry:e,date:d,progress:Math.max(h/a.autoGdd,r/o),basis:`Auto: ${Math.trunc(
h)} of ${a.autoGdd} GDD (max ${o} days)`}}return{entry:e,date:s,progress:r/o,basis:`Auto: every ${o} days`}}return null}activeDues(e){
let n=new Map;for(let r of e.inputs){let a=(r.product||"").trim().toLowerCase(),o=n.get(a);(!o||r.date>o.date)&&n.set(a,
