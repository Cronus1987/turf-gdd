// Turf Pilot send-reminders, PART 2 of 3. Paste parts 1, 2 and 3 one after another.
d.push(0)}let p=0;return s.map((h,c)=>{p+=h.gdd;let l=d.length?Math.max(...d.map(i=>kt(p-i,r.reapplyGdd))):0;return o[c]&&
o[c].reapply&&d.push(p),[h,l*100]})}avgDailyGdd(e){let n=this.range(w(this.today,-e),w(this.today,-1));return n.length?n.
reduce((r,o)=>r+o.gdd,0)/n.length:0}avgGp(e){let n=this.range(w(this.today,-e),w(this.today,-1)).map(rt).filter(r=>r!=null);
return n.length?n.reduce((r,o)=>r+o,0)/n.length:0}nBudget(e){let n=e.settings,r=+this.today.slice(0,4),o=Math.min(12,Math.
max(1,n.nSeasonStartMonth)),a=`${r}-${String(o).padStart(2,"0")}-01`;a>this.today&&(a=`${r-1}-${String(o).padStart(2,"0")}\
-01`);let s=w(`${+a.slice(0,4)+1}${a.slice(4)}`,-1),d=e.inputs.filter(u=>u.date>=a&&u.date<=this.today),p=d.reduce((u,y)=>u+
(Rt(y,_t(e,y.zoneId??0))||0),0),h=d.filter(u=>Ct(u)&&lt(u.npk)==null).length,c=n.nTargetKgPer100m2>0?n.nTargetKgPer100m2:
St,l=u=>u.reduce((y,A)=>y+(rt(A)||0),0),i=l(this.range(a,this.today)),f=l(this.range(w(this.today,1),s)),m=i+f>0?i/(i+f):
0,g=c*m,D=p>c?"Over the yearly target":p<g-.15*c?"Behind pace":p>g+.15*c?"Ahead of pace":"On track";return{seasonStart:a,
applied:p,target:c,defaultTarget:!(n.nTargetKgPer100m2>0),expectedByNow:g,missingNpk:h,fraction:c>0?p/c:0,status:D}}soilTiming(e){
let n=e<0,r=+this.today.slice(5,7),o=(i,f)=>r>=i&&r<=f,a=n?o(7,11):o(1,5),s=n?o(2,5):o(8,11),d=this.range(w(this.today,-60),
w(this.today,14)).filter(i=>i.soil!=null);if(d.length<5)return null;let p=i=>{let f=d.slice(Math.max(0,i-4),i+1);return f.
reduce((m,g)=>m+g.soil,0)/f.length},h=-1;if(d.forEach((i,f)=>{i.date<=this.today&&(h=f)}),h<0)return null;let c=p(h),l=this.
today.slice(0,4);if(a){let i=null;for(let f=4;f<d.length;f++)if(p(f)>=13){i=f;break}return i==null?{title:"Spring pre-em\
ergent",body:`Soil is ${k(c,0)}\xB0C (5-day avg). Summer grass starts germinating once soil holds above 13\xB0C, so get pre-em\
ergent down before then.`,alertKey:null,active:!1}:d[i].date>this.today?{title:"Spring pre-emergent: apply soon",body:`S\
oil is forecast to reach a 13\xB0C average around ${G.pretty(d[i].date)}. Apply summer grass pre-emergent in the next fe\
w days.`,alertKey:`preem-spring-${l}`,active:!0}:c<18?{title:"Spring pre-emergent window open",body:`Soil has averaged a\
bove 13\xB0C since ${G.dmy(d[i].date)}. Summer grass is germinating: apply pre-emergent now if you haven't.`,alertKey:`p\
reem-spring-${l}`,active:!0}:{title:"Spring pre-emergent window closing",body:`Soil is ${k(c,0)}\xB0C. Pre-emergent applied\
 now will miss early germination; consider post-emergent control instead.`,alertKey:null,active:!1}}return s?c>21?{title:"\
Autumn window approaching",body:`Soil is ${k(c,0)}\xB0C. When it drops below 21\xB0C it's time for spring dead spot preventati\
ve fungicide and winter grass (Poa) pre-emergent.`,alertKey:null,active:!1}:c>=15?{title:"Autumn window open",body:`Soil\
 is ${k(c,0)}\xB0C (21\u219215\xB0C window). Apply spring dead spot preventative and winter grass pre-emergent now.`,alertKey:`\
autumn-${l}`,active:!0}:{title:"Autumn window closing",body:`Soil is ${k(c,0)}\xB0C. Couch is heading into dormancy.`,alertKey:null,
active:!1}:null}};function kt(t,e){if(t<0||e<=0)return 0;let n=e/1.3,r=1.8*n,o=2.5*n;return t<=n?Math.sin(Math.PI/2*Math.
sqrt(t/n)):t<=r?Math.cos(Math.PI/2*(t-n)/(r-n)):t<=o?-.2*Math.sin(Math.PI*(t-r)/(o-r)):0}var Tt=t=>Math.exp(-.5*((t-31)/7)**2)*100,rt=t=>t.tMax!=null&&t.tMin!=null?Tt((t.tMax+t.tMin)/2):null;function lt(t){let e=String(t||"").trim(),n=/^~?\s*(\d+(?:\.\d+)?)\s*-\s*\d/.exec(e);return n||(n=/(\d+(?:\.\d+)?)\s*%\s*N\b/.
exec(e),n)||(n=/\bN\s*:?\s*(\d+(?:\.\d+)?)\s*%/.exec(e),n)?parseFloat(n[1]):(n=/^(\d+(?:\.\d+)?)\s*%?$/.exec(e),n?parseFloat(
n[1]):null)}function vt(t,e,n){switch(e){case"g/m\xB2":return t*.1;case"kg/100 m\xB2":return t;case"kg total":return n>0?
t/n*100:null;case"mL/100 m\xB2":return t/1e3;case"L/100 m\xB2":return t;case"L total":return n>0?t/n*100:null;case"kg/ha":case"\
L/ha":return t/100;default:return null}}function Rt(t,e){let n=lt(t.npk);if(n==null)return null;let r=vt(t.rate,t.rateUnit,
e);return r==null?null:r*n/100}function Ct(t){let e=it(t.category).name;return e==="FERT_GRANULAR"||e==="FERT_LIQUID"}var x={GREEN:{id:"GREEN",label:"Good",rank:0,color:"#2E7D32"},AMBER:{id:"AMBER",label:"Marginal",rank:1,color:"#F9A825"},
RED:{id:"RED",label:"Poor",rank:2,color:"#D32F2F"},NONE:{id:"NONE",label:"No data",rank:-1,color:"#9E9E9E"}};function Gt(t,e){
let n=t*Math.atan(.151977*Math.sqrt(e+8.313659))+Math.atan(t+e)-Math.atan(e-1.676331)+.00391838*e**1.5*Math.atan(.023101*
e)-4.686035;return t-n}function Ot(t,e,n){let r=[],o=x.GREEN,a=(c,l)=>{r.push(l),c.rank>o.rank&&(o=c)},s=t.temp!=null&&t.
rh!=null?Gt(t.temp,t.rh):null,d=n.maxWindKmh;if(t.wind!=null){let c=t.wind;c>d?a(x.RED,`Wind ${Math.trunc(c)} km/h: drif\
t risk`):c>d*.75?a(x.AMBER,`Breezy (${Math.trunc(c)} km/h)`):c<3&&a(x.AMBER,"Near calm: possible inversion, spray can ha\
ng and drift")}t.gust!=null&&(t.gust>d*1.6?a(x.RED,`Gusts to ${Math.trunc(t.gust)} km/h`):t.gust>d*1.3&&a(x.AMBER,`Gusty\
 (to ${Math.trunc(t.gust)} km/h)`)),s!=null&&(s>10?a(x.RED,`Delta T ${s.toFixed(1)}: droplets evaporate fast`):s>8?a(x.AMBER,
`Delta T ${s.toFixed(1)}: getting dry, use coarser droplets`):s<2&&(t.wind??99)<6&&a(x.AMBER,`Delta T ${s.toFixed(1)} an\
d still air: inversion likely`));let p=t.rain||0,h=t.rainProb||0;return p>=.5||h>=60?a(x.RED,`Rain likely (${Math.trunc(
h)}%)`):h>=30&&a(x.AMBER,`Chance of rain ${Math.trunc(h)}%`),e.some(c=>(c.rain||0)>=1||(c.rainProb||0)>=50)&&a(x.AMBER,"\
Rain possible within 3 h after: may wash off"),t.temp!=null&&(t.temp>=35?a(x.RED,`${Math.trunc(t.temp)}\xB0C: too hot for l\
iquids`):t.temp>=30&&a(x.AMBER,`${Math.trunc(t.temp)}\xB0C: burn risk with liquid fertiliser`)),t.wind==null&&s==null&&t.
rainProb==null&&(o=x.NONE),{hour:t,time:t.time,deltaT:s,light:o,reasons:r}}function Lt(t,e,n=7,r){let o=t&&t.hourly||[];
if(!o.length)return[];let a=[...o].sort((h,c)=>h.time.localeCompare(c.time)),s=new Map(a.map((h,c)=>[h.time,c])),d=[],p=r.
slice(0,10);for(let h=0;h<n;h++){let c=w(p,h);for(let l of[!0,!1]){let i=l?e.amStartMin:e.pmStartMin,f=l?e.amEndMin:e.pmEndMin;
if(f<=i)continue;let m=[];for(let M=Math.floor(i/60);M<=Math.floor((f-1)/60);M++){let E=`${c}T${String(M).padStart(2,"0")}\
:00`,b=s.get(E);b!=null&&m.push(Ot(a[b],a.slice(Math.min(b+1,a.length),Math.min(b+4,a.length)),e))}let g=m.filter(M=>M.light!==
x.NONE),D=g.length?g.reduce((M,E)=>E.light.rank>M.rank?E.light:M,x.GREEN):x.NONE,u=`${w(c,Math.floor(f/1440))}T${String(
Math.floor(f/60)%24).padStart(2,"0")}:${String(f%60).padStart(2,"0")}`,y=[...new Set(g.flatMap(M=>M.reasons))],A=m.map(M=>M.
hour.wind).filter(M=>M!=null),_=m.map(M=>M.hour.gust).filter(M=>M!=null);d.push({date:c,morning:l,startMin:i,endMin:f,light:D,
hours:m,reasons:y,passed:u<r,maxWind:A.length?Math.max(...A):null,maxGust:_.length?Math.max(..._):null,label:`${X(i)}\u2013${X(
f)}`})}}return d}var Pt=t=>t.find(e=>!e.passed&&e.light===x.GREEN)||null;function ut(t,e,n){let r=t.settings,o=n.slice(0,
10),a=new H(e,r.baseTempC,o),s=[],d=new Set,p=(i,f,m)=>{d.has(i)||(d.add(i),s.push({key:i,title:f,body:m}))},h=!1,c=!1,l=ct(
t);for(let i of q(t)){let f=Et(t,i),m=l?`${i.name}: `:"",g=u=>l&&u===Y?"":l?`-z${i.id}`:"";if(r.primoNotify){let u=a.cycle(
f);if(u.last){let y=Math.trunc(u.fraction*100),A=u.predicted?G.pretty(u.predicted):"soon";u.fraction>=1?p(`primo-due-${u.
last.id}${g(u.last.zoneId??0)}`,`${m}Time to reapply PGR`,`${Math.trunc(u.gddSince)} of ${Math.trunc(u.threshold)} GDD s\
ince ${G.pretty(u.last.date)}. Reapply now to avoid rebound growth.`):y>=r.warnPercent&&p(`primo-warn-${u.last.id}${g(u.
last.zoneId??0)}`,`${m}PGR reapply coming up`,`${y}% of the interval used (${Math.trunc(u.gddSince)}/${Math.trunc(u.threshold)}\
 GDD). Predicted reapply: ${A}.`),u.predicted&&u.predicted<=w(o,3)&&(h=!0)}}let D=a.activeDues(f);if(D.some(u=>u.entry.form===
$t.LIQUID&&u.date&&u.date<=w(o,3))&&(c=!0),r.inputNotify)for(let u of D)u.date&&u.date<=o&&p(`input-${u.entry.id}${g(u.entry.
zoneId??0)}`,`${m}${u.entry.product} is due again`,`Last applied ${G.pretty(u.entry.date)} at ${k(u.entry.rate)} ${u.entry.
rateUnit}. ${u.basis}.`);if(r.mowReminderDays>0){let u=F(f.mows);if(u){let y=ot(u.date,o);y>=r.mowReminderDays&&p(`mow-${u.
id}${g(u.zoneId??0)}`,`${m}Time to mow`,`It's been ${y} days since you mowed at ${k(u.heightMm)} mm.`)}}}if(r.weatherAlerts&&
a.hasWeather){let i=a.day(w(o,1));i.src!==C.NORMAL&&(i.tMin!=null&&i.tMin<=1&&p(`frost-${i.date}`,"Frost likely tomorrow",
`Forecast low of ${Math.trunc(i.tMin)}\xB0C. Keep foot and mower traffic off frosted couch until it thaws.`),i.tMax!=null&&
i.tMax>=38&&p(`heat-${i.date}`,"Heat stress day tomorrow",`Forecast high of ${Math.trunc(i.tMax)}\xB0C. Check irrigation an\
d avoid spraying in the heat of the day.`),i.rain!=null&&i.rain>=10&&h&&p(`rain-${i.date}`,"Heavy rain forecast tomorrow",
`${Math.trunc(i.rain)} mm forecast. Your PGR reapplication is due within 3 days, so consider timing it around the rain.`))}
