// Turf Pilot send-reminders, PART 1 of 3. Paste parts 1, 2 and 3 one after another.
function I(t){let[e,n,r]=t.split("-").map(Number);return Date.UTC(e,n-1,r)}function Dt(t){return new Date(t).toISOString().
slice(0,10)}function w(t,e){return Dt(I(t)+e*864e5)}function ot(t,e){return Math.round((I(e)-I(t))/864e5)}function j(t){
return(new Date(I(t)).getUTCDay()+6)%7}function K(t){let e=new Intl.DateTimeFormat("en-CA",{timeZone:t||void 0,year:"numeric",month:"2-digit",day:"2-digit",hour:"\
2-digit",minute:"2-digit",hourCycle:"h23"}),n=Object.fromEntries(e.formatToParts(new Date).map(r=>[r.type,r.value]));return`${n.
year}-${n.month}-${n.day}T${n.hour}:${n.minute}`}var V=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov",
"Dec"],W=["January","February","March","April","May","June","July","August","September","October","November","December"],
Q=["Mon","Tue","Wed","Thu","Fri","Sat","Sun"],At=["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"],
G={dowShort:t=>Q[j(t)],dmy:t=>`${+t.slice(8,10)} ${V[+t.slice(5,7)-1]}`,pretty:t=>`${Q[j(t)]} ${+t.slice(8,10)} ${V[+t.slice(
5,7)-1]}`,long:t=>`${At[j(t)]} ${+t.slice(8,10)} ${W[+t.slice(5,7)-1]}`,monthYear:t=>`${W[+t.slice(5,7)-1]} ${t.slice(0,
4)}`,month:t=>W[t-1]};function k(t,e=2){if(t==null||isNaN(t))return"\u2013";if(e===0)return String(Math.round(t));let n=Number(t).toFixed(e);return n.
includes(".")?n.replace(/0+$/,"").replace(/\.$/,""):n}function X(t){let e=Math.floor(t/60)%24,n=t%60,r=e%12===0?12:e%12,
o=e<12?"am":"pm";return n===0?`${r}${o}`:`${r}:${String(n).padStart(2,"0")}${o}`}var at=1,Y=0,St=1.4,O={locationName:"Dubbo, NSW",latitude:-32.25,longitude:148.6,modelPreset:"couch_220",baseTempC:10,reapplyGdd:220,
warnPercent:90,lawnAreaM2:100,primoConcGPerL:120,defaultRateMl:0,themeMode:0,dynamicColor:!1,notifyHour:7,primoNotify:!0,
inputNotify:!0,weatherAlerts:!0,mowReminderDays:0,defaultMowHeightMm:15,amStartMin:420,amEndMin:600,pmStartMin:1140,pmEndMin:1230,
maxWindKmh:20,sprayAlerts:!0,defaultTrendDays:30,nTargetKgPer100m2:0,nSeasonStartMonth:1,soilAlerts:!0,autoBackup:!1,backupTreeUri:"",
lastAutoBackup:0,selectedZoneId:at,primoPricePerL:0};var $t={GRANULAR:"Granular",LIQUID:"Liquid",all:["Granular","Liquid"]},J={NONE:"NONE",MANUAL:"MANUAL",AUTO:"AUTO"},U=[{name:"\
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
e after 120 days."},{name:"OTHER",label:"Other",autoGdd:0,autoMaxDays:30,why:"Due after 30 days."}],it=t=>t==="IRON_BIO"?
U[2]:U.find(e=>e.name===t)||U[U.length-1];function st(){return{version:1,settings:{...O},primo:[],mows:[],inputs:[],water:[],notified:[],zones:[],products:[]}}function q(t){return t.zones.length?t.zones:[{id:at,name:"Lawn",areaM2:t.settings.lawnAreaM2}]}function ct(t){return t.zones.length>1}function tt(t){return q(t).reduce((e,n)=>e+n.areaM2,0)}function _t(t,e){return e===Y?tt(t):(q(t).find(n=>n.id===e)||{}).
areaM2??tt(t)}function Et(t,e){let n=ct(t),r=o=>o===Y||o===e.id||!n;return{...t,settings:{...t.settings,lawnAreaM2:e.areaM2},
primo:t.primo.filter(o=>r(o.zoneId??0)),mows:t.mows.filter(o=>r(o.zoneId??0)),inputs:t.inputs.filter(o=>r(o.zoneId??0)),
water:t.water.filter(o=>r(o.zoneId??0))}}var Nt=(t,e)=>t.reduce((n,r)=>n==null||e(r)>e(n)?r:n,null),F=t=>Nt(t,e=>e.date),
C={ACTUAL:"ACTUAL",FORECAST:"FORECAST",NORMAL:"NORMAL"};var et=(t,e,n)=>Math.max(0,(t+e)/2-n),nt=t=>{let e=Date.UTC(2e3,+t.slice(5,7)-1,+t.slice(8,10));return Math.round((e-Date.
UTC(2e3,0,1))/864e5)+1},H=class{constructor(e,n,r){this.base=n,this.today=r,this.byDate=new Map;for(let l of e&&e.archive||
[])this.byDate.set(l.date,l);for(let l of e&&e.recent||[])l.tMax!=null&&l.tMin!=null&&this.byDate.set(l.date,l);let o=(e&&
e.recent||[]).filter(l=>l.tMax!=null);this.forecastEnd=o.length?o[o.length-1].date:null,this.hasWeather=this.byDate.size>
0;let a=new Float64Array(367),s=new Float64Array(367),d=new Float64Array(367),p=new Float64Array(367),h=new Int32Array(367);
for(let l of e&&e.archive||[]){if(l.tMax==null||l.tMin==null)continue;let i=nt(l.date);a[i]+=et(l.tMax,l.tMin,n),s[i]+=l.
tMax,d[i]+=l.tMin,p[i]+=l.rain||0,h[i]++}let c=0;for(let l=1;l<=366;l++)h[l]>0&&c++;if(this.hasNormals=c>300,this.nGdd=new Float64Array(
367),this.nMax=new Float64Array(367),this.nMin=new Float64Array(367),this.nRain=new Float64Array(367),this.hasNormals)for(let l=1;l<=
366;l++){let i=0,f=0,m=0,g=0,D=0;for(let u=-7;u<=7;u++){let y=l+u;y<1&&(y+=366),y>366&&(y-=366),h[y]>0&&(i+=a[y]/h[y],f+=
s[y]/h[y],m+=d[y]/h[y],g+=p[y]/h[y],D++)}D>0&&(this.nGdd[l]=i/D,this.nMax[l]=f/D,this.nMin[l]=m/D,this.nRain[l]=g/D)}this.
_cache=new Map}day(e){let n=this._cache.get(e);if(n)return n;let r=this.byDate.get(e);if(r&&r.tMax!=null&&r.tMin!=null)n=
{date:e,tMax:r.tMax,tMin:r.tMin,gdd:et(r.tMax,r.tMin,this.base),src:e<this.today?C.ACTUAL:C.FORECAST,rain:r.rain??null,et0:r.
et0??null,soil:r.soil??null,code:r.code??null,rainProb:r.rainProb??null,wind:r.wind??null,gust:r.gust??null,windDir:r.windDir??
null};else{let o=nt(e);n=this.hasNormals?{date:e,tMax:this.nMax[o],tMin:this.nMin[o],gdd:this.nGdd[o],src:C.NORMAL,rain:this.
nRain[o],et0:null,soil:null}:{date:e,tMax:null,tMin:null,gdd:0,src:C.NORMAL,rain:null,et0:null,soil:null}}return this._cache.
set(e,n),n}range(e,n){let r=[];for(let o=e;o<=n;o=w(o,1))r.push(this.day(o));return r}gddBetween(e,n){if(n<e)return 0;let r=0;
for(let o of this.range(e,n))r+=o.gdd;return r}dateReaching(e,n,r=730){if(!this.hasWeather)return null;let o=0,a=e;for(let s=0;s<
r;s++){let d=this.day(a);if(o+=d.gdd,o>=n)return{date:a,src:d.src};a=w(a,1)}return null}cycle(e){let n=e.settings,r=F(e.
primo);if(!r)return{last:null,gddSince:0,threshold:n.reapplyGdd,predicted:null,predictedSrc:null,zone:"NONE",fraction:0};
let o=this.gddBetween(r.date,this.today),a=this.dateReaching(r.date,n.reapplyGdd),s=n.reapplyGdd>0?o/n.reapplyGdd:0,d=n.
warnPercent/100,p=s>=1.15?"OVERDUE":s>=1?"DUE":s>=d?"SOON":s>=.45?"PEAK":"BUILDING";return{last:r,gddSince:o,threshold:n.
reapplyGdd,predicted:a&&a.date,predictedSrc:a&&a.src,zone:p,fraction:s}}projection(e,n){let r=e.settings,o=F(e.primo),a=o?
this.gddBetween(o.date,w(this.today,-1)):0,s=[];for(let d of this.range(this.today,w(this.today,n))){a>=r.reapplyGdd&&s.
length===0&&(a=0),a+=d.gdd;let p=r.reapplyGdd>0&&a>=r.reapplyGdd;s.push({date:d.date,cum:a,src:d.src,reapply:p}),p&&(a=0)}
return s}history(e,n,r){let o=e.primo.map(p=>p.date).sort(),a=null;for(let p of o)p<=n&&(a=p);let s=a?this.gddBetween(a,
w(n,-1)):null,d=new Set(o);return this.range(n,r).map(p=>(d.has(p.date)&&(s=0),s!=null&&(s+=p.gdd),[p,s]))}due(e){let n=e.
date,r=ot(n,this.today);if(e.reminderMode===J.MANUAL)return e.intervalDays>0?{entry:e,date:w(n,e.intervalDays),progress:r/
e.intervalDays,basis:`Every ${e.intervalDays} days`}:null;if(e.reminderMode===J.AUTO){let o=it(e.category),a=e.intervalDays>
0?e.intervalDays:o.autoMaxDays,s=w(n,a);if(o.autoGdd>0&&this.hasWeather){let d=this.gddBetween(n,this.today),p=this.dateReaching(
n,o.autoGdd),h=!p||p.date>s?s:p.date;return{entry:e,date:h,progress:Math.max(d/o.autoGdd,r/a),basis:`Auto: ${Math.trunc(
d)} of ${o.autoGdd} GDD (max ${a} days)`}}return{entry:e,date:s,progress:r/a,basis:`Auto: every ${a} days`}}return null}activeDues(e){
let n=new Map;for(let r of e.inputs){let o=(r.product||"").trim().toLowerCase(),a=n.get(o);(!a||r.date>a.date)&&n.set(o,
r)}return[...n.values()].filter(r=>r.reminderMode!==J.NONE&&!r.reminderDone).map(r=>this.due(r)).filter(Boolean).sort((r,o)=>(r.
date||"9").localeCompare(o.date||"9"))}regulationOutlook(e,n){let r=e.settings,o=this.projection(e,n),a=F(e.primo),s=this.
range(this.today,w(this.today,n)),d=[];if(a){let h=this.gddBetween(a.date,w(this.today,-1));d.push(-h),h>=r.reapplyGdd&&
