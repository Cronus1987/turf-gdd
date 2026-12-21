// Turf Pilot send-reminders, PART 2 of 3. Paste parts 1, 2 and 3 one after another.
range(this.today,y(this.today,n))){a>=r.reapplyGdd&&s.length===0&&(a=0),a+=l.gdd;let u=r.reapplyGdd>0&&a>=r.reapplyGdd;s.
push({date:l.date,cum:a,src:l.src,reapply:u}),u&&(a=0)}return s}history(t,n,r){{let u=this.forSettings(t.settings);if(u!==
this)return u.history(t,n,r)}let o=t.primo.map(u=>u.date).sort(),a=null;for(let u of o)u<=n&&(a=u);let s=a?this.gddBetween(
a,y(n,-1)):null,l=new Set(o);return this.range(n,r).map(u=>(l.has(u.date)&&(s=0),s!=null&&(s+=u.gdd),[u,s]))}due(t){let n=t.
date,r=z(n,this.today);if(t.reminderMode===Z.MANUAL)return t.intervalDays>0?{entry:t,date:y(n,t.intervalDays),progress:r/
t.intervalDays,basis:`Every ${t.intervalDays} days`}:null;if(t.reminderMode===Z.AUTO){let o=tt(t.category),a=t.intervalDays>
0?t.intervalDays:o.autoMaxDays,s=y(n,a);if(o.autoGdd>0&&this.hasWeather){let l=this.gddBetween(n,this.today),u=this.dateReaching(
n,o.autoGdd),p=!u||u.date>s?s:u.date;return{entry:t,date:p,progress:Math.max(l/o.autoGdd,r/a),basis:`Auto: ${Math.trunc(
l)} of ${o.autoGdd} GDD (max ${a} days)`}}return{entry:t,date:s,progress:r/a,basis:`Auto: every ${a} days`}}return null}activeDues(t){
let n=new Map;for(let r of t.inputs){let o=(r.product||"").trim().toLowerCase(),a=n.get(o);(!a||r.date>a.date)&&n.set(o,
r)}return[...n.values()].filter(r=>r.reminderMode!==Z.NONE&&!r.reminderDone).map(r=>this.due(r)).filter(Boolean).sort((r,o)=>(r.
date||"9").localeCompare(o.date||"9"))}regulationOutlook(t,n){{let p=this.forSettings(t.settings);if(p!==this)return p.regulationOutlook(
t,n)}let r=t.settings,o=this.projection(t,n),a=F(t.primo),s=this.range(this.today,y(this.today,n)),l=[];if(a){let p=this.
gddBetween(a.date,y(this.today,-1));l.push(-p),p>=r.reapplyGdd&&l.push(0)}let u=0;return s.map((p,d)=>{u+=p.gdd;let f=l.
length?Math.max(...l.map(i=>It(u-i,r.reapplyGdd))):0;return o[d]&&o[d].reapply&&l.push(u),[p,f*100]})}avgDailyGdd(t){let n=this.
range(y(this.today,-t),y(this.today,-1));return n.length?n.reduce((r,o)=>r+o.gdd,0)/n.length:0}avgGp(t){let n=this.range(
y(this.today,-t),y(this.today,-1)).map(ct).filter(r=>r!=null);return n.length?n.reduce((r,o)=>r+o,0)/n.length:0}nBudget(t){
let n=t.settings,r=+this.today.slice(0,4),o=Math.min(12,Math.max(1,n.nSeasonStartMonth)),a=`${r}-${String(o).padStart(2,
"0")}-01`;a>this.today&&(a=`${r-1}-${String(o).padStart(2,"0")}-01`);let s=y(`${+a.slice(0,4)+1}${a.slice(4)}`,-1),l=t.inputs.
filter(g=>g.date>=a&&g.date<=this.today),u=g=>t.allAreas?it(t,g.zoneId??0)/Q(t):1,p=l.reduce((g,$)=>{let b=it(t,$.zoneId??
0);return g+(Bt($,b)||0)*u($)},0),d=l.filter(g=>zt(g)&&ft(g.npk)==null).length,f=n.nTargetKgPer100m2>0?n.nTargetKgPer100m2:
Nt,i=g=>g.reduce(($,b)=>$+(ct(b)||0),0),c=i(this.range(a,this.today)),m=i(this.range(y(this.today,1),s)),w=c+m>0?c/(c+m):
0,S=f*w,h=p>f?"Over the yearly target":p<S-.15*f?"Behind pace":p>S+.15*f?"Ahead of pace":"On track";return{seasonStart:a,
applied:p,target:f,defaultTarget:!(n.nTargetKgPer100m2>0),expectedByNow:S,missingNpk:d,fraction:f>0?p/f:0,status:h}}soilTiming(t){
let n=t<0,r=+this.today.slice(5,7),o=(i,c)=>r>=i&&r<=c,a=n?o(7,11):o(1,5),s=n?o(2,5):o(8,11),l=this.range(y(this.today,-60),
y(this.today,14)).filter(i=>i.soil!=null);if(l.length<5)return null;let u=i=>{let c=l.slice(Math.max(0,i-4),i+1);return c.
reduce((m,w)=>m+w.soil,0)/c.length},p=-1;if(l.forEach((i,c)=>{i.date<=this.today&&(p=c)}),p<0)return null;let d=u(p),f=this.
today.slice(0,4);if(a){let i=null;for(let c=4;c<l.length;c++)if(u(c)>=13){i=c;break}return i==null?{title:"Spring pre-em\
ergent",body:`Soil is ${_(d,0)}\xB0C (5-day avg). Summer grass starts germinating once soil holds above 13\xB0C, so get pre-em\
ergent down before then.`,alertKey:null,active:!1}:l[i].date>this.today?{title:"Spring pre-emergent: apply soon",body:`S\
oil is forecast to reach a 13\xB0C average around ${T.pretty(l[i].date)}. Apply summer grass pre-emergent in the next fe\
w days.`,alertKey:`preem-spring-${f}`,active:!0}:d<18?{title:"Spring pre-emergent window open",body:`Soil has averaged a\
bove 13\xB0C since ${T.dmy(l[i].date)}. Summer grass is germinating: apply pre-emergent now if you haven't.`,alertKey:`p\
reem-spring-${f}`,active:!0}:{title:"Spring pre-emergent window closing",body:`Soil is ${_(d,0)}\xB0C. Pre-emergent applied\
 now will miss early germination; consider post-emergent control instead.`,alertKey:null,active:!1}}return s?d>21?{title:"\
Autumn window approaching",body:`Soil is ${_(d,0)}\xB0C. When it drops below 21\xB0C it's time for spring dead spot preventati\
ve fungicide and winter grass (Poa) pre-emergent.`,alertKey:null,active:!1}:d>=15?{title:"Autumn window open",body:`Soil\
 is ${_(d,0)}\xB0C (21\u219215\xB0C window). Apply spring dead spot preventative and winter grass pre-emergent now.`,alertKey:`\
autumn-${f}`,active:!0}:{title:"Autumn window closing",body:`Soil is ${_(d,0)}\xB0C. Couch is heading into dormancy.`,alertKey:null,
active:!1}:null}};function It(e,t){if(e<0||t<=0)return 0;let n=t/1.3,r=1.8*n,o=2.5*n;return e<=n?Math.sin(Math.PI/2*Math.
sqrt(e/n)):e<=r?Math.cos(Math.PI/2*(e-n)/(r-n)):e<=o?-.2*Math.sin(Math.PI*(e-r)/(o-r)):0}var Ot=31,Ut=20,Ft=(e,t=!1)=>Math.exp(t?-.5*((e-Ut)/5.5)**2:-.5*((e-Ot)/7)**2)*100,ct=e=>e.tMax!=null&&e.tMin!=null?Ft((e.
tMax+e.tMin)/2,!!e.cool):null;function ft(e){let t=String(e||"").trim(),n=/^~?\s*(\d+(?:\.\d+)?)\s*-\s*\d/.exec(t);return n||(n=/(\d+(?:\.\d+)?)\s*%\s*N\b/.
exec(t),n)||(n=/\bN\s*:?\s*(\d+(?:\.\d+)?)\s*%/.exec(t),n)?parseFloat(n[1]):(n=/^(\d+(?:\.\d+)?)\s*%?$/.exec(t),n?parseFloat(
n[1]):null)}function Kt(e,t,n){switch(t){case"g/m\xB2":return e*.1;case"kg/100 m\xB2":return e;case"kg total":return n>0?
e/n*100:null;case"mL/100 m\xB2":return e/1e3;case"L/100 m\xB2":return e;case"L total":return n>0?e/n*100:null;case"kg/ha":case"\
L/ha":return e/100;default:return null}}function Bt(e,t){let n=ft(e.npk);if(n==null)return null;let r=Kt(e.rate,e.rateUnit,t);return r==null?null:r*n/100}function zt(e){
let t=tt(e.category).name;return t==="FERT_GRANULAR"||t==="FERT_LIQUID"}var D={GREEN:{id:"GREEN",label:"Good",rank:0,color:"#2E7D32"},AMBER:{id:"AMBER",label:"Marginal",rank:1,color:"#F9A825"},
RED:{id:"RED",label:"Poor",rank:2,color:"#D32F2F"},NONE:{id:"NONE",label:"No data",rank:-1,color:"#9E9E9E"}};function Wt(e,t){
let n=e*Math.atan(.151977*Math.sqrt(t+8.313659))+Math.atan(e+t)-Math.atan(t-1.676331)+.00391838*t**1.5*Math.atan(.023101*
t)-4.686035;return e-n}function jt(e,t,n){let r=[],o=D.GREEN,a=(d,f)=>{r.push(f),d.rank>o.rank&&(o=d)},s=e.temp!=null&&e.
rh!=null?Wt(e.temp,e.rh):null,l=n.maxWindKmh;if(e.wind!=null){let d=e.wind;d>l?a(D.RED,`Wind ${Math.trunc(d)} km/h: drif\
t risk`):d>l*.75?a(D.AMBER,`Breezy (${Math.trunc(d)} km/h)`):d<3&&a(D.AMBER,"Near calm: possible inversion, spray can ha\
ng and drift")}e.gust!=null&&(e.gust>l*1.6?a(D.RED,`Gusts to ${Math.trunc(e.gust)} km/h`):e.gust>l*1.3&&a(D.AMBER,`Gusty\
 (to ${Math.trunc(e.gust)} km/h)`)),s!=null&&(s>10?a(D.RED,`Delta T ${s.toFixed(1)}: droplets evaporate fast`):s>8?a(D.AMBER,
`Delta T ${s.toFixed(1)}: getting dry, use coarser droplets`):s<2&&(e.wind??99)<6&&a(D.AMBER,`Delta T ${s.toFixed(1)} an\
d still air: inversion likely`));let u=e.rain||0,p=e.rainProb||0;return u>=.5||p>=60?a(D.RED,`Rain likely (${Math.trunc(
p)}%)`):p>=30&&a(D.AMBER,`Chance of rain ${Math.trunc(p)}%`),t.some(d=>(d.rain||0)>=1||(d.rainProb||0)>=50)&&a(D.AMBER,"\
Rain possible within 3 h after: may wash off"),e.temp!=null&&(e.temp>=35?a(D.RED,`${Math.trunc(e.temp)}\xB0C: too hot for l\
iquids`):e.temp>=30&&a(D.AMBER,`${Math.trunc(e.temp)}\xB0C: burn risk with liquid fertiliser`)),e.wind==null&&s==null&&e.
rainProb==null&&(o=D.NONE),{hour:e,time:e.time,deltaT:s,light:o,reasons:r}}function Ht(e,t,n=7,r){let o=e&&e.hourly||[];
if(!o.length)return[];let a=[...o].sort((p,d)=>p.time.localeCompare(d.time)),s=new Map(a.map((p,d)=>[p.time,d])),l=[],u=r.
slice(0,10);for(let p=0;p<n;p++){let d=y(u,p);for(let f of[!0,!1]){let i=f?t.amStartMin:t.pmStartMin,c=f?t.amEndMin:t.pmEndMin;
if(c<=i)continue;let m=[];for(let M=Math.floor(i/60);M<=Math.floor((c-1)/60);M++){let k=`${d}T${String(M).padStart(2,"0")}\
:00`,x=s.get(k);x!=null&&m.push(jt(a[x],a.slice(Math.min(x+1,a.length),Math.min(x+4,a.length)),t))}let w=m.filter(M=>M.light!==
D.NONE),S=w.length?w.reduce((M,k)=>k.light.rank>M.rank?k.light:M,D.GREEN):D.NONE,h=`${y(d,Math.floor(c/1440))}T${String(
Math.floor(c/60)%24).padStart(2,"0")}:${String(c%60).padStart(2,"0")}`,g=[...new Set(w.flatMap(M=>M.reasons))],$=m.map(M=>M.
hour.wind).filter(M=>M!=null),b=m.map(M=>M.hour.gust).filter(M=>M!=null);l.push({date:d,morning:f,startMin:i,endMin:c,light:S,
hours:m,reasons:g,passed:h<r,maxWind:$.length?Math.max(...$):null,maxGust:b.length?Math.max(...b):null,label:`${at(i)}\u2013${at(
c)}`})}}return l}var Jt=e=>e.find(t=>!t.passed&&t.light===D.GREEN)||null;function mt(e,t,n){let r=e.settings,o=n.slice(0,
10),a=new X(t,r,o),s=[],l=new Set,u=(i,c,m)=>{l.has(i)||(l.add(i),s.push({key:i,title:c,body:m}))},p=!1,d=!1,f=et(e);for(let i of j(
e)){let c=vt(e,i),m=f?`${i.name}: `:"",w=h=>f&&h===P?"":f?`-z${i.id}`:"";if(r.primoNotify){let h=a.cycle(c);if(h.last){let g=Math.
trunc(h.fraction*100),$=h.predicted?T.pretty(h.predicted):"soon";h.fraction>=1?u(`primo-due-${h.last.id}${w(h.last.zoneId??
0)}`,`${m}Time to reapply PGR`,`${Math.trunc(h.gddSince)} of ${Math.trunc(h.threshold)} GDD since ${T.pretty(h.last.date)}\
. Reapply now to avoid rebound growth.`):g>=r.warnPercent&&u(`primo-warn-${h.last.id}${w(h.last.zoneId??0)}`,`${m}PGR re\
apply coming up`,`${g}% of the interval used (${Math.trunc(h.gddSince)}/${Math.trunc(h.threshold)} GDD). Predicted reapp\
ly: ${$}.`),h.predicted&&h.predicted<=y(o,3)&&(p=!0)}}let S=a.activeDues(c);if(S.some(h=>h.entry.form===Gt.LIQUID&&h.date&&
h.date<=y(o,3))&&(d=!0),r.inputNotify)for(let h of S)h.date&&h.date<=o&&u(`input-${h.entry.id}${w(h.entry.zoneId??0)}`,`${m}${h.
entry.product} is due again`,`Last applied ${T.pretty(h.entry.date)} at ${_(h.entry.rate)} ${h.entry.rateUnit}. ${h.basis}\
.`);if(r.mowReminderDays>0){let h=F(c.mows);if(h){let g=z(h.date,o);g>=r.mowReminderDays&&u(`mow-${h.id}${w(h.zoneId??0)}`,
`${m}Time to mow`,`It's been ${g} days since you mowed at ${_(h.heightMm)} mm.`)}}}if(r.inputNotify)for(let i of te(a,e))
u(i.key,i.title,i.body);if(r.weatherAlerts&&a.hasWeather){let i=a.day(y(o,1));i.src!==G.NORMAL&&(i.tMin!=null&&i.tMin<=1&&
u(`frost-${i.date}`,"Frost likely tomorrow",`Forecast low of ${Math.trunc(i.tMin)}\xB0C. Keep foot and mower traffic off fr\
osted turf until it thaws.`),i.tMax!=null&&i.tMax>=38&&u(`heat-${i.date}`,"Heat stress day tomorrow",`Forecast high of ${Math.
trunc(i.tMax)}\xB0C. Check irrigation and avoid spraying in the heat of the day.`),i.rain!=null&&i.rain>=10&&p&&u(`rain-${i.
date}`,"Heavy rain forecast tomorrow",`${Math.trunc(i.rain)} mm forecast. Your PGR reapplication is due within 3 days, s\
o consider timing it around the rain.`))}if(r.soilAlerts&&a.hasWeather){let i=a.soilTiming(r.latitude);i&&i.active&&i.alertKey&&
u(i.alertKey,i.title,i.body)}if(r.sprayAlerts&&(p||d)){let i=Jt(Ht(t,r,2,n));if(i){let c=p?"PGR":"your liquid applicatio\
n",m=i.date===o?"Today":"Tomorrow";u(`spray-${i.date}-${i.morning}`,`Good spray window: ${m} ${i.label}`,`Light wind (${i.
maxWind!=null?Math.trunc(i.maxWind):"?"} km/h) and no rain expected. A good time for ${c}.`)}}return s}var yt="temperatu\
re_2m_max,temperature_2m_min,precipitation_sum,et0_fao_evapotranspiration",B=e=>Number(e).toFixed(4);function gt(e){let t=e.
