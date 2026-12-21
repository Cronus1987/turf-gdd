// Turf Pilot send-reminders, PART 2 of 3. Paste parts 1, 2 and 3 one after another.
if(u!==this)return u.projection(t,n)}let r=t.settings,o=z(t.primo),a=o?this.gddBetween(o.date,w(this.today,-1)):0,i=[];for(let u of this.
range(this.today,w(this.today,n))){a>=r.reapplyGdd&&i.length===0&&(a=0),a+=u.gdd;let d=r.reapplyGdd>0&&a>=r.reapplyGdd;i.
push({date:u.date,cum:a,src:u.src,reapply:d}),d&&(a=0)}return i}history(t,n,r){{let d=this.forSettings(t.settings);if(d!==
this)return d.history(t,n,r)}let o=t.primo.map(d=>d.date).sort(),a=null;for(let d of o)d<=n&&(a=d);let i=a?this.gddBetween(
a,w(n,-1)):null,u=new Set(o);return this.range(n,r).map(d=>(u.has(d.date)&&(i=0),i!=null&&(i+=d.gdd),[d,i]))}due(t){let n=t.
date,r=gt(n,this.today);if(t.reminderMode===tt.MANUAL)return t.intervalDays>0?{entry:t,date:w(n,t.intervalDays),progress:r/
t.intervalDays,basis:`Every ${t.intervalDays} days`}:null;if(t.reminderMode===tt.AUTO){let o=Mt(t.category),a=t.intervalDays>
0?t.intervalDays:o.autoMaxDays,i=w(n,a);if(o.autoGdd>0&&this.hasWeather){let u=this.gddBetween(n,this.today),d=this.dateReaching(
n,o.autoGdd),f=!d||d.date>i?i:d.date;return{entry:t,date:f,progress:Math.max(u/o.autoGdd,r/a),basis:`Auto: ${Math.trunc(
u)} of ${o.autoGdd} GDD (max ${a} days)`}}return{entry:t,date:i,progress:r/a,basis:`Auto: every ${a} days`}}return null}activeDues(t){
let n=new Map;for(let r of t.inputs){let o=(r.product||"").trim().toLowerCase(),a=n.get(o);(!a||r.date>a.date)&&n.set(o,
r)}return[...n.values()].filter(r=>r.reminderMode!==tt.NONE&&!r.reminderDone).map(r=>this.due(r)).filter(Boolean).sort((r,o)=>(r.
date||"9").localeCompare(o.date||"9"))}regulationOutlook(t,n){{let f=this.forSettings(t.settings);if(f!==this)return f.regulationOutlook(
t,n)}let r=t.settings,o=this.projection(t,n),a=z(t.primo),i=this.range(this.today,w(this.today,n)),u=[];if(a){let f=this.
gddBetween(a.date,w(this.today,-1));u.push(-f),f>=r.reapplyGdd&&u.push(0)}let d=0;return i.map((f,c)=>{d+=f.gdd;let m=u.
length?Math.max(...u.map(s=>zt(d-s,r.reapplyGdd))):0;return o[c]&&o[c].reapply&&u.push(d),[f,m*100]})}avgDailyGdd(t){let n=this.
range(w(this.today,-t),w(this.today,-1));return n.length?n.reduce((r,o)=>r+o.gdd,0)/n.length:0}avgGp(t){let n=this.range(
w(this.today,-t),w(this.today,-1)).map(yt).filter(r=>r!=null);return n.length?n.reduce((r,o)=>r+o,0)/n.length:0}nBudget(t){
let n=t.settings,r=+this.today.slice(0,4),o=Math.min(12,Math.max(1,n.nSeasonStartMonth)),a=`${r}-${String(o).padStart(2,
"0")}-01`;a>this.today&&(a=`${r-1}-${String(o).padStart(2,"0")}-01`);let i=w(`${+a.slice(0,4)+1}${a.slice(4)}`,-1),u=t.inputs.
filter(y=>y.date>=a&&y.date<=this.today),d=y=>t.allAreas?ft(t,y.zoneId??0)/nt(t):1,f=u.reduce((y,x)=>{let b=ft(t,x.zoneId??
0);return y+(Zt(x,b)||0)*d(x)},0),c=u.filter(y=>Vt(y)&&Dt(y.npk)==null).length,m=n.nTargetKgPer100m2>0?n.nTargetKgPer100m2:
It,s=y=>y.reduce((x,b)=>x+(yt(b)||0),0),l=s(this.range(a,this.today)),p=s(this.range(w(this.today,1),i)),g=l+p>0?l/(l+p):
0,D=m*g,h=f>m?"Over the yearly target":f<D-.15*m?"Behind pace":f>D+.15*m?"Ahead of pace":"On track";return{seasonStart:a,
applied:f,target:m,defaultTarget:!(n.nTargetKgPer100m2>0),expectedByNow:D,missingNpk:c,fraction:m>0?f/m:0,status:h}}soilTiming(t){
let n=t<0,r=+this.today.slice(5,7),o=(s,l)=>r>=s&&r<=l,a=n?o(7,11):o(1,5),i=n?o(2,5):o(8,11),u=this.range(w(this.today,-60),
w(this.today,14)).filter(s=>s.soil!=null);if(u.length<5)return null;let d=s=>{let l=u.slice(Math.max(0,s-4),s+1);return l.
reduce((p,g)=>p+g.soil,0)/l.length},f=-1;if(u.forEach((s,l)=>{s.date<=this.today&&(f=l)}),f<0)return null;let c=d(f),m=this.
today.slice(0,4);if(a){let s=null;for(let l=4;l<u.length;l++)if(d(l)>=13){s=l;break}return s==null?{title:"Spring pre-em\
ergent",body:`Soil is ${_(c,0)}\xB0C (5-day avg). Summer grass starts germinating once soil holds above 13\xB0C, so get pre-em\
ergent down before then.`,alertKey:null,active:!1}:u[s].date>this.today?{title:"Spring pre-emergent: apply soon",body:`S\
oil is forecast to reach a 13\xB0C average around ${v.pretty(u[s].date)}. Apply summer grass pre-emergent in the next fe\
w days.`,alertKey:`preem-spring-${m}`,active:!0}:c<18?{title:"Spring pre-emergent window open",body:`Soil has averaged a\
bove 13\xB0C since ${v.dmy(u[s].date)}. Summer grass is germinating: apply pre-emergent now if you haven't.`,alertKey:`p\
reem-spring-${m}`,active:!0}:{title:"Spring pre-emergent window closing",body:`Soil is ${_(c,0)}\xB0C. Pre-emergent applied\
 now will miss early germination; consider post-emergent control instead.`,alertKey:null,active:!1}}return i?c>21?{title:"\
Autumn window approaching",body:`Soil is ${_(c,0)}\xB0C. When it drops below 21\xB0C it's time for spring dead spot preventati\
ve fungicide and winter grass (Poa) pre-emergent.`,alertKey:null,active:!1}:c>=15?{title:"Autumn window open",body:`Soil\
 is ${_(c,0)}\xB0C (21\u219215\xB0C window). Apply spring dead spot preventative and winter grass pre-emergent now.`,alertKey:`\
autumn-${m}`,active:!0}:{title:"Autumn window closing",body:`Soil is ${_(c,0)}\xB0C. Couch is heading into dormancy.`,alertKey:null,
active:!1}:null}};function zt(e,t){if(e<0||t<=0)return 0;let n=t/1.3,r=1.8*n,o=2.5*n;return e<=n?Math.sin(Math.PI/2*Math.
sqrt(e/n)):e<=r?Math.cos(Math.PI/2*(e-n)/(r-n)):e<=o?-.2*Math.sin(Math.PI*(e-r)/(o-r)):0}var Wt=31,jt=20,Ht=(e,t=!1)=>Math.exp(t?-.5*((e-jt)/5.5)**2:-.5*((e-Wt)/7)**2)*100,yt=e=>e.tMax!=null&&e.tMin!=null?Ht((e.
tMax+e.tMin)/2,!!e.cool):null;function Dt(e){let t=String(e||"").trim(),n=/^~?\s*(\d+(?:\.\d+)?)\s*-\s*\d/.exec(t);return n||(n=/(\d+(?:\.\d+)?)\s*%\s*N\b/.
exec(t),n)||(n=/\bN\s*:?\s*(\d+(?:\.\d+)?)\s*%/.exec(t),n)?parseFloat(n[1]):(n=/^(\d+(?:\.\d+)?)\s*%?$/.exec(t),n?parseFloat(
n[1]):null)}function Jt(e,t,n){switch(t){case"g/m\xB2":return e*.1;case"kg/100 m\xB2":return e;case"kg total":return n>0?
e/n*100:null;case"mL/100 m\xB2":return e/1e3;case"L/100 m\xB2":return e;case"L total":return n>0?e/n*100:null;case"kg/ha":case"\
L/ha":return e/100;default:return null}}function Zt(e,t){let n=Dt(e.npk);if(n==null)return null;let r=Jt(e.rate,e.rateUnit,t);return r==null?null:r*n/100}function Vt(e){
let t=Mt(e.category).name;return t==="FERT_GRANULAR"||t==="FERT_LIQUID"}var S={GREEN:{id:"GREEN",label:"Good",rank:0,color:"#2E7D32"},AMBER:{id:"AMBER",label:"Marginal",rank:1,color:"#F9A825"},
RED:{id:"RED",label:"Poor",rank:2,color:"#D32F2F"},NONE:{id:"NONE",label:"No data",rank:-1,color:"#9E9E9E"}};function Yt(e,t){
let n=e*Math.atan(.151977*Math.sqrt(t+8.313659))+Math.atan(e+t)-Math.atan(t-1.676331)+.00391838*t**1.5*Math.atan(.023101*
t)-4.686035;return e-n}function qt(e,t,n){let r=[],o=S.GREEN,a=(c,m)=>{r.push(m),c.rank>o.rank&&(o=c)},i=e.temp!=null&&e.
rh!=null?Yt(e.temp,e.rh):null,u=n.maxWindKmh;if(e.wind!=null){let c=e.wind;c>u?a(S.RED,`Wind ${Math.trunc(c)} km/h: drif\
t risk`):c>u*.75?a(S.AMBER,`Breezy (${Math.trunc(c)} km/h)`):c<3&&a(S.AMBER,"Near calm: possible inversion, spray can ha\
ng and drift")}e.gust!=null&&(e.gust>u*1.6?a(S.RED,`Gusts to ${Math.trunc(e.gust)} km/h`):e.gust>u*1.3&&a(S.AMBER,`Gusty\
 (to ${Math.trunc(e.gust)} km/h)`)),i!=null&&(i>10?a(S.RED,`Delta T ${i.toFixed(1)}: droplets evaporate fast`):i>8?a(S.AMBER,
`Delta T ${i.toFixed(1)}: getting dry, use coarser droplets`):i<2&&(e.wind??99)<6&&a(S.AMBER,`Delta T ${i.toFixed(1)} an\
d still air: inversion likely`));let d=e.rain||0,f=e.rainProb||0;return d>=.5||f>=60?a(S.RED,`Rain likely (${Math.trunc(
f)}%)`):f>=30&&a(S.AMBER,`Chance of rain ${Math.trunc(f)}%`),t.some(c=>(c.rain||0)>=1||(c.rainProb||0)>=50)&&a(S.AMBER,"\
Rain possible within 3 h after: may wash off"),e.temp!=null&&(e.temp>=35?a(S.RED,`${Math.trunc(e.temp)}\xB0C: too hot for l\
iquids`):e.temp>=30&&a(S.AMBER,`${Math.trunc(e.temp)}\xB0C: burn risk with liquid fertiliser`)),e.wind==null&&i==null&&e.
rainProb==null&&(o=S.NONE),{hour:e,time:e.time,deltaT:i,light:o,reasons:r}}function Qt(e,t,n=7,r){let o=e&&e.hourly||[];
if(!o.length)return[];let a=[...o].sort((f,c)=>f.time.localeCompare(c.time)),i=new Map(a.map((f,c)=>[f.time,c])),u=[],d=r.
slice(0,10);for(let f=0;f<n;f++){let c=w(d,f);for(let m of[!0,!1]){let s=m?t.amStartMin:t.pmStartMin,l=m?t.amEndMin:t.pmEndMin;
if(l<=s)continue;let p=[];for(let M=Math.floor(s/60);M<=Math.floor((l-1)/60);M++){let k=`${c}T${String(M).padStart(2,"0")}\
:00`,E=i.get(k);E!=null&&p.push(qt(a[E],a.slice(Math.min(E+1,a.length),Math.min(E+4,a.length)),t))}let g=p.filter(M=>M.light!==
S.NONE),D=g.length?g.reduce((M,k)=>k.light.rank>M.rank?k.light:M,S.GREEN):S.NONE,h=`${w(c,Math.floor(l/1440))}T${String(
Math.floor(l/60)%24).padStart(2,"0")}:${String(l%60).padStart(2,"0")}`,y=[...new Set(g.flatMap(M=>M.reasons))],x=p.map(M=>M.
hour.wind).filter(M=>M!=null),b=p.map(M=>M.hour.gust).filter(M=>M!=null);u.push({date:c,morning:m,startMin:s,endMin:l,light:D,
hours:p,reasons:y,passed:h<r,maxWind:x.length?Math.max(...x):null,maxGust:b.length?Math.max(...b):null,label:`${ht(s)}\u2013${ht(
l)}`})}}return u}var Xt=e=>e.find(t=>!t.passed&&t.light===S.GREEN)||null;function St(e,t,n){let r=e.settings,o=n.slice(0,
10),a=new L(t,r,o),i=[],u=new Set,d=(s,l,p)=>{u.has(s)||(u.add(s),i.push({key:s,title:l,body:p}))},f=!1,c=!1,m=Z(e);for(let s of I(
e)){let l=ot(e,s),p=m?`${s.name}: `:"",g=h=>m&&h===rt?"":m?`-z${s.id}`:"";if(r.primoNotify){let h=a.cycle(l);if(h.last){
let y=Math.trunc(h.fraction*100),x=h.predicted?v.pretty(h.predicted):"soon";h.fraction>=1?d(`primo-due-${h.last.id}${g(h.
last.zoneId??0)}`,`${p}Time to reapply PGR`,`${Math.trunc(h.gddSince)} of ${Math.trunc(h.threshold)} GDD since ${v.pretty(
h.last.date)}. Reapply now to avoid rebound growth.`):y>=r.warnPercent&&d(`primo-warn-${h.last.id}${g(h.last.zoneId??0)}`,
`${p}PGR reapply coming up`,`${y}% of the interval used (${Math.trunc(h.gddSince)}/${Math.trunc(h.threshold)} GDD). Pred\
icted reapply: ${x}.`),h.predicted&&h.predicted<=w(o,3)&&(f=!0)}}let D=a.activeDues(l);if(D.some(h=>h.entry.form===Bt.LIQUID&&
h.date&&h.date<=w(o,3))&&(c=!0),r.inputNotify)for(let h of D)h.date&&h.date<=o&&d(`input-${h.entry.id}${g(h.entry.zoneId??
0)}`,`${p}${h.entry.product} is due again`,`Last applied ${v.pretty(h.entry.date)} at ${_(h.entry.rate)} ${h.entry.rateUnit}\
. ${h.basis}.`);if(r.mowReminderDays>0){let h=z(l.mows);if(h){let y=gt(h.date,o);y>=r.mowReminderDays&&d(`mow-${h.id}${g(
h.zoneId??0)}`,`${p}Time to mow`,`It's been ${y} days since you mowed at ${_(h.heightMm)} mm.`)}}}if(r.weatherAlerts&&a.
hasWeather){let s=a.day(w(o,1));s.src!==T.NORMAL&&(s.tMin!=null&&s.tMin<=1&&d(`frost-${s.date}`,"Frost likely tomorrow",
`Forecast low of ${Math.trunc(s.tMin)}\xB0C. Keep foot and mower traffic off frosted turf until it thaws.`),s.tMax!=null&&
s.tMax>=38&&d(`heat-${s.date}`,"Heat stress day tomorrow",`Forecast high of ${Math.trunc(s.tMax)}\xB0C. Check irrigation an\
d avoid spraying in the heat of the day.`),s.rain!=null&&s.rain>=10&&f&&d(`rain-${s.date}`,"Heavy rain forecast tomorrow",
`${Math.trunc(s.rain)} mm forecast. Your PGR reapplication is due within 3 days, so consider timing it around the rain.`))}
if(r.soilAlerts&&a.hasWeather){let s=a.soilTiming(r.latitude);s&&s.active&&s.alertKey&&d(s.alertKey,s.title,s.body)}if(r.
sprayAlerts&&(f||c)){let s=Xt(Qt(t,r,2,n));if(s){let l=f?"PGR":"your liquid application",p=s.date===o?"Today":"Tomorrow";
d(`spray-${s.date}-${s.morning}`,`Good spray window: ${p} ${s.label}`,`Light wind (${s.maxWind!=null?Math.trunc(s.maxWind):
