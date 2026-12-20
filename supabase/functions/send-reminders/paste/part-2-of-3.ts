// Turf Pilot send-reminders, PART 2 of 3. Paste parts 1, 2 and 3 one after another.
if(!this.hasWeather)return null;let o=0,a=t;for(let l=0;l<r;l++){let u=this.day(a);if(o+=u.gdd,o>=n)return{date:a,src:u.
src};a=g(a,1)}return null}cycle(t){{let p=this.forSettings(t.settings);if(p!==this)return p.cycle(t)}let n=t.settings,r=F(
t.primo);if(!r)return{last:null,gddSince:0,threshold:n.reapplyGdd,predicted:null,predictedSrc:null,zone:"NONE",fraction:0};
let o=this.gddBetween(r.date,this.today),a=this.dateReaching(r.date,n.reapplyGdd),l=n.reapplyGdd>0?o/n.reapplyGdd:0,u=n.
warnPercent/100,d=l>=1.15?"OVERDUE":l>=1?"DUE":l>=u?"SOON":l>=.45?"PEAK":"BUILDING";return{last:r,gddSince:o,threshold:n.
reapplyGdd,predicted:a&&a.date,predictedSrc:a&&a.src,zone:d,fraction:l}}projection(t,n){{let u=this.forSettings(t.settings);
if(u!==this)return u.projection(t,n)}let r=t.settings,o=F(t.primo),a=o?this.gddBetween(o.date,g(this.today,-1)):0,l=[];for(let u of this.
range(this.today,g(this.today,n))){a>=r.reapplyGdd&&l.length===0&&(a=0),a+=u.gdd;let d=r.reapplyGdd>0&&a>=r.reapplyGdd;l.
push({date:u.date,cum:a,src:u.src,reapply:d}),d&&(a=0)}return l}history(t,n,r){{let d=this.forSettings(t.settings);if(d!==
this)return d.history(t,n,r)}let o=t.primo.map(d=>d.date).sort(),a=null;for(let d of o)d<=n&&(a=d);let l=a?this.gddBetween(
a,g(n,-1)):null,u=new Set(o);return this.range(n,r).map(d=>(u.has(d.date)&&(l=0),l!=null&&(l+=d.gdd),[d,l]))}due(t){let n=t.
date,r=it(n,this.today);if(t.reminderMode===H.MANUAL)return t.intervalDays>0?{entry:t,date:g(n,t.intervalDays),progress:r/
t.intervalDays,basis:`Every ${t.intervalDays} days`}:null;if(t.reminderMode===H.AUTO){let o=ut(t.category),a=t.intervalDays>
0?t.intervalDays:o.autoMaxDays,l=g(n,a);if(o.autoGdd>0&&this.hasWeather){let u=this.gddBetween(n,this.today),d=this.dateReaching(
n,o.autoGdd),p=!d||d.date>l?l:d.date;return{entry:t,date:p,progress:Math.max(u/o.autoGdd,r/a),basis:`Auto: ${Math.trunc(
u)} of ${o.autoGdd} GDD (max ${a} days)`}}return{entry:t,date:l,progress:r/a,basis:`Auto: every ${a} days`}}return null}activeDues(t){
let n=new Map;for(let r of t.inputs){let o=(r.product||"").trim().toLowerCase(),a=n.get(o);(!a||r.date>a.date)&&n.set(o,
r)}return[...n.values()].filter(r=>r.reminderMode!==H.NONE&&!r.reminderDone).map(r=>this.due(r)).filter(Boolean).sort((r,o)=>(r.
date||"9").localeCompare(o.date||"9"))}regulationOutlook(t,n){{let p=this.forSettings(t.settings);if(p!==this)return p.regulationOutlook(
t,n)}let r=t.settings,o=this.projection(t,n),a=F(t.primo),l=this.range(this.today,g(this.today,n)),u=[];if(a){let p=this.
gddBetween(a.date,g(this.today,-1));u.push(-p),p>=r.reapplyGdd&&u.push(0)}let d=0;return l.map((p,c)=>{d+=p.gdd;let f=u.
length?Math.max(...u.map(s=>Gt(d-s,r.reapplyGdd))):0;return o[c]&&o[c].reapply&&u.push(d),[p,f*100]})}avgDailyGdd(t){let n=this.
range(g(this.today,-t),g(this.today,-1));return n.length?n.reduce((r,o)=>r+o.gdd,0)/n.length:0}avgGp(t){let n=this.range(
g(this.today,-t),g(this.today,-1)).map(st).filter(r=>r!=null);return n.length?n.reduce((r,o)=>r+o,0)/n.length:0}nBudget(t){
let n=t.settings,r=+this.today.slice(0,4),o=Math.min(12,Math.max(1,n.nSeasonStartMonth)),a=`${r}-${String(o).padStart(2,
"0")}-01`;a>this.today&&(a=`${r-1}-${String(o).padStart(2,"0")}-01`);let l=g(`${+a.slice(0,4)+1}${a.slice(4)}`,-1),u=t.inputs.
filter(m=>m.date>=a&&m.date<=this.today),d=m=>t.allAreas?rt(t,m.zoneId??0)/Z(t):1,p=u.reduce((m,S)=>{let b=rt(t,S.zoneId??
0);return m+(Ut(S,b)||0)*d(S)},0),c=u.filter(m=>Ft(m)&&ht(m.npk)==null).length,f=n.nTargetKgPer100m2>0?n.nTargetKgPer100m2:
Et,s=m=>m.reduce((S,b)=>S+(st(b)||0),0),i=s(this.range(a,this.today)),y=s(this.range(g(this.today,1),l)),w=i+y>0?i/(i+y):
0,A=f*w,h=p>f?"Over the yearly target":p<A-.15*f?"Behind pace":p>A+.15*f?"Ahead of pace":"On track";return{seasonStart:a,
applied:p,target:f,defaultTarget:!(n.nTargetKgPer100m2>0),expectedByNow:A,missingNpk:c,fraction:f>0?p/f:0,status:h}}soilTiming(t){
let n=t<0,r=+this.today.slice(5,7),o=(s,i)=>r>=s&&r<=i,a=n?o(7,11):o(1,5),l=n?o(2,5):o(8,11),u=this.range(g(this.today,-60),
g(this.today,14)).filter(s=>s.soil!=null);if(u.length<5)return null;let d=s=>{let i=u.slice(Math.max(0,s-4),s+1);return i.
reduce((y,w)=>y+w.soil,0)/i.length},p=-1;if(u.forEach((s,i)=>{s.date<=this.today&&(p=i)}),p<0)return null;let c=d(p),f=this.
today.slice(0,4);if(a){let s=null;for(let i=4;i<u.length;i++)if(d(i)>=13){s=i;break}return s==null?{title:"Spring pre-em\
ergent",body:`Soil is ${N(c,0)}\xB0C (5-day avg). Summer grass starts germinating once soil holds above 13\xB0C, so get pre-em\
ergent down before then.`,alertKey:null,active:!1}:u[s].date>this.today?{title:"Spring pre-emergent: apply soon",body:`S\
oil is forecast to reach a 13\xB0C average around ${R.pretty(u[s].date)}. Apply summer grass pre-emergent in the next fe\
w days.`,alertKey:`preem-spring-${f}`,active:!0}:c<18?{title:"Spring pre-emergent window open",body:`Soil has averaged a\
bove 13\xB0C since ${R.dmy(u[s].date)}. Summer grass is germinating: apply pre-emergent now if you haven't.`,alertKey:`p\
reem-spring-${f}`,active:!0}:{title:"Spring pre-emergent window closing",body:`Soil is ${N(c,0)}\xB0C. Pre-emergent applied\
 now will miss early germination; consider post-emergent control instead.`,alertKey:null,active:!1}}return l?c>21?{title:"\
Autumn window approaching",body:`Soil is ${N(c,0)}\xB0C. When it drops below 21\xB0C it's time for spring dead spot preventati\
ve fungicide and winter grass (Poa) pre-emergent.`,alertKey:null,active:!1}:c>=15?{title:"Autumn window open",body:`Soil\
 is ${N(c,0)}\xB0C (21\u219215\xB0C window). Apply spring dead spot preventative and winter grass pre-emergent now.`,alertKey:`\
autumn-${f}`,active:!0}:{title:"Autumn window closing",body:`Soil is ${N(c,0)}\xB0C. Couch is heading into dormancy.`,alertKey:null,
active:!1}:null}};function Gt(e,t){if(e<0||t<=0)return 0;let n=t/1.3,r=1.8*n,o=2.5*n;return e<=n?Math.sin(Math.PI/2*Math.
sqrt(e/n)):e<=r?Math.cos(Math.PI/2*(e-n)/(r-n)):e<=o?-.2*Math.sin(Math.PI*(e-r)/(o-r)):0}var Rt=31,Pt=20,Ot=(e,t=!1)=>Math.exp(t?-.5*((e-Pt)/5.5)**2:-.5*((e-Rt)/7)**2)*100,st=e=>e.tMax!=null&&e.tMin!=null?Ot((e.
tMax+e.tMin)/2,!!e.cool):null;function ht(e){let t=String(e||"").trim(),n=/^~?\s*(\d+(?:\.\d+)?)\s*-\s*\d/.exec(t);return n||(n=/(\d+(?:\.\d+)?)\s*%\s*N\b/.
exec(t),n)||(n=/\bN\s*:?\s*(\d+(?:\.\d+)?)\s*%/.exec(t),n)?parseFloat(n[1]):(n=/^(\d+(?:\.\d+)?)\s*%?$/.exec(t),n?parseFloat(
n[1]):null)}function Lt(e,t,n){switch(t){case"g/m\xB2":return e*.1;case"kg/100 m\xB2":return e;case"kg total":return n>0?
e/n*100:null;case"mL/100 m\xB2":return e/1e3;case"L/100 m\xB2":return e;case"L total":return n>0?e/n*100:null;case"kg/ha":case"\
L/ha":return e/100;default:return null}}function Ut(e,t){let n=ht(e.npk);if(n==null)return null;let r=Lt(e.rate,e.rateUnit,t);return r==null?null:r*n/100}function Ft(e){
let t=ut(e.category).name;return t==="FERT_GRANULAR"||t==="FERT_LIQUID"}var x={GREEN:{id:"GREEN",label:"Good",rank:0,color:"#2E7D32"},AMBER:{id:"AMBER",label:"Marginal",rank:1,color:"#F9A825"},
RED:{id:"RED",label:"Poor",rank:2,color:"#D32F2F"},NONE:{id:"NONE",label:"No data",rank:-1,color:"#9E9E9E"}};function It(e,t){
let n=e*Math.atan(.151977*Math.sqrt(t+8.313659))+Math.atan(e+t)-Math.atan(t-1.676331)+.00391838*t**1.5*Math.atan(.023101*
t)-4.686035;return e-n}function Bt(e,t,n){let r=[],o=x.GREEN,a=(c,f)=>{r.push(f),c.rank>o.rank&&(o=c)},l=e.temp!=null&&e.
rh!=null?It(e.temp,e.rh):null,u=n.maxWindKmh;if(e.wind!=null){let c=e.wind;c>u?a(x.RED,`Wind ${Math.trunc(c)} km/h: drif\
t risk`):c>u*.75?a(x.AMBER,`Breezy (${Math.trunc(c)} km/h)`):c<3&&a(x.AMBER,"Near calm: possible inversion, spray can ha\
ng and drift")}e.gust!=null&&(e.gust>u*1.6?a(x.RED,`Gusts to ${Math.trunc(e.gust)} km/h`):e.gust>u*1.3&&a(x.AMBER,`Gusty\
 (to ${Math.trunc(e.gust)} km/h)`)),l!=null&&(l>10?a(x.RED,`Delta T ${l.toFixed(1)}: droplets evaporate fast`):l>8?a(x.AMBER,
`Delta T ${l.toFixed(1)}: getting dry, use coarser droplets`):l<2&&(e.wind??99)<6&&a(x.AMBER,`Delta T ${l.toFixed(1)} an\
d still air: inversion likely`));let d=e.rain||0,p=e.rainProb||0;return d>=.5||p>=60?a(x.RED,`Rain likely (${Math.trunc(
p)}%)`):p>=30&&a(x.AMBER,`Chance of rain ${Math.trunc(p)}%`),t.some(c=>(c.rain||0)>=1||(c.rainProb||0)>=50)&&a(x.AMBER,"\
Rain possible within 3 h after: may wash off"),e.temp!=null&&(e.temp>=35?a(x.RED,`${Math.trunc(e.temp)}\xB0C: too hot for l\
iquids`):e.temp>=30&&a(x.AMBER,`${Math.trunc(e.temp)}\xB0C: burn risk with liquid fertiliser`)),e.wind==null&&l==null&&e.
rainProb==null&&(o=x.NONE),{hour:e,time:e.time,deltaT:l,light:o,reasons:r}}function Kt(e,t,n=7,r){let o=e&&e.hourly||[];
if(!o.length)return[];let a=[...o].sort((p,c)=>p.time.localeCompare(c.time)),l=new Map(a.map((p,c)=>[p.time,c])),u=[],d=r.
slice(0,10);for(let p=0;p<n;p++){let c=g(d,p);for(let f of[!0,!1]){let s=f?t.amStartMin:t.pmStartMin,i=f?t.amEndMin:t.pmEndMin;
if(i<=s)continue;let y=[];for(let M=Math.floor(s/60);M<=Math.floor((i-1)/60);M++){let k=`${c}T${String(M).padStart(2,"0")}\
:00`,D=l.get(k);D!=null&&y.push(Bt(a[D],a.slice(Math.min(D+1,a.length),Math.min(D+4,a.length)),t))}let w=y.filter(M=>M.light!==
x.NONE),A=w.length?w.reduce((M,k)=>k.light.rank>M.rank?k.light:M,x.GREEN):x.NONE,h=`${g(c,Math.floor(i/1440))}T${String(
Math.floor(i/60)%24).padStart(2,"0")}:${String(i%60).padStart(2,"0")}`,m=[...new Set(w.flatMap(M=>M.reasons))],S=y.map(M=>M.
hour.wind).filter(M=>M!=null),b=y.map(M=>M.hour.gust).filter(M=>M!=null);u.push({date:c,morning:f,startMin:s,endMin:i,light:A,
hours:y,reasons:m,passed:h<r,maxWind:S.length?Math.max(...S):null,maxGust:b.length?Math.max(...b):null,label:`${et(s)}\u2013${et(
i)}`})}}return u}var zt=e=>e.find(t=>!t.passed&&t.light===x.GREEN)||null;function ft(e,t,n){let r=e.settings,o=n.slice(0,
10),a=new Y(t,r,o),l=[],u=new Set,d=(s,i,y)=>{u.has(s)||(u.add(s),l.push({key:s,title:i,body:y}))},p=!1,c=!1,f=pt(e);for(let s of V(
e)){let i=Ct(e,s),y=f?`${s.name}: `:"",w=h=>f&&h===q?"":f?`-z${s.id}`:"";if(r.primoNotify){let h=a.cycle(i);if(h.last){let m=Math.
trunc(h.fraction*100),S=h.predicted?R.pretty(h.predicted):"soon";h.fraction>=1?d(`primo-due-${h.last.id}${w(h.last.zoneId??
0)}`,`${y}Time to reapply PGR`,`${Math.trunc(h.gddSince)} of ${Math.trunc(h.threshold)} GDD since ${R.pretty(h.last.date)}\
. Reapply now to avoid rebound growth.`):m>=r.warnPercent&&d(`primo-warn-${h.last.id}${w(h.last.zoneId??0)}`,`${y}PGR re\
