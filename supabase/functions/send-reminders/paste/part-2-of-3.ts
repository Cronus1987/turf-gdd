// Turf Pilot send-reminders, PART 2 of 3. Paste parts 1, 2 and 3 one after another.
r)}return[...n.values()].filter(r=>r.reminderMode!==W.NONE&&!r.reminderDone).map(r=>this.due(r)).filter(Boolean).sort((r,a)=>(r.
date||"9").localeCompare(a.date||"9"))}regulationOutlook(e,n){let r=e.settings,a=this.projection(e,n),o=U(e.primo),s=this.
range(this.today,g(this.today,n)),h=[];if(o){let d=this.gddBetween(o.date,g(this.today,-1));h.push(-d),d>=r.reapplyGdd&&
h.push(0)}let u=0;return s.map((d,p)=>{u+=d.gdd;let l=h.length?Math.max(...h.map(i=>Nt(u-i,r.reapplyGdd))):0;return a[p]&&
a[p].reapply&&h.push(u),[d,l*100]})}avgDailyGdd(e){let n=this.range(g(this.today,-e),g(this.today,-1));return n.length?n.
reduce((r,a)=>r+a.gdd,0)/n.length:0}avgGp(e){let n=this.range(g(this.today,-e),g(this.today,-1)).map(nt).filter(r=>r!=null);
return n.length?n.reduce((r,a)=>r+a,0)/n.length:0}nBudget(e){let n=e.settings,r=+this.today.slice(0,4),a=Math.min(12,Math.
max(1,n.nSeasonStartMonth)),o=`${r}-${String(a).padStart(2,"0")}-01`;o>this.today&&(o=`${r-1}-${String(a).padStart(2,"0")}\
-01`);let s=g(`${+o.slice(0,4)+1}${o.slice(4)}`,-1),h=e.inputs.filter(c=>c.date>=o&&c.date<=this.today),u=h.reduce((c,m)=>c+
(Rt(m,St(e,m.zoneId??0))||0),0),d=h.filter(c=>vt(c)&&lt(c.npk)==null).length,p=n.nTargetKgPer100m2>0?n.nTargetKgPer100m2:
$t,l=c=>c.reduce((m,A)=>m+(nt(A)||0),0),i=l(this.range(o,this.today)),y=l(this.range(g(this.today,1),s)),f=i+y>0?i/(i+y):
0,w=p*f,D=u>p?"Over the yearly target":u<w-.15*p?"Behind pace":u>w+.15*p?"Ahead of pace":"On track";return{seasonStart:o,
applied:u,target:p,defaultTarget:!(n.nTargetKgPer100m2>0),expectedByNow:w,missingNpk:d,fraction:p>0?u/p:0,status:D}}soilTiming(e){
let n=e<0,r=+this.today.slice(5,7),a=(i,y)=>r>=i&&r<=y,o=n?a(7,11):a(1,5),s=n?a(2,5):a(8,11),h=this.range(g(this.today,-60),
g(this.today,14)).filter(i=>i.soil!=null);if(h.length<5)return null;let u=i=>{let y=h.slice(Math.max(0,i-4),i+1);return y.
reduce((f,w)=>f+w.soil,0)/y.length},d=-1;if(h.forEach((i,y)=>{i.date<=this.today&&(d=y)}),d<0)return null;let p=u(d),l=this.
today.slice(0,4);if(o){let i=null;for(let y=4;y<h.length;y++)if(u(y)>=13){i=y;break}return i==null?{title:"Spring pre-em\
ergent",body:`Soil is ${E(p,0)}\xB0C (5-day avg). Summer grass starts germinating once soil holds above 13\xB0C, so get pre-em\
ergent down before then.`,alertKey:null,active:!1}:h[i].date>this.today?{title:"Spring pre-emergent: apply soon",body:`S\
oil is forecast to reach a 13\xB0C average around ${v.pretty(h[i].date)}. Apply summer grass pre-emergent in the next fe\
w days.`,alertKey:`preem-spring-${l}`,active:!0}:p<18?{title:"Spring pre-emergent window open",body:`Soil has averaged a\
bove 13\xB0C since ${v.dmy(h[i].date)}. Summer grass is germinating: apply pre-emergent now if you haven't.`,alertKey:`p\
reem-spring-${l}`,active:!0}:{title:"Spring pre-emergent window closing",body:`Soil is ${E(p,0)}\xB0C. Pre-emergent applied\
 now will miss early germination; consider post-emergent control instead.`,alertKey:null,active:!1}}return s?p>21?{title:"\
Autumn window approaching",body:`Soil is ${E(p,0)}\xB0C. When it drops below 21\xB0C it's time for spring dead spot preventati\
ve fungicide and winter grass (Poa) pre-emergent.`,alertKey:null,active:!1}:p>=15?{title:"Autumn window open",body:`Soil\
 is ${E(p,0)}\xB0C (21\u219215\xB0C window). Apply spring dead spot preventative and winter grass pre-emergent now.`,alertKey:`\
autumn-${l}`,active:!0}:{title:"Autumn window closing",body:`Soil is ${E(p,0)}\xB0C. Couch is heading into dormancy.`,alertKey:null,
active:!1}:null}};function Nt(t,e){if(t<0||e<=0)return 0;let n=e/1.3,r=1.8*n,a=2.5*n;return t<=n?Math.sin(Math.PI/2*Math.
sqrt(t/n)):t<=r?Math.cos(Math.PI/2*(t-n)/(r-n)):t<=a?-.2*Math.sin(Math.PI*(t-r)/(a-r)):0}var Tt=t=>Math.exp(-.5*((t-31)/7)**2)*100,nt=t=>t.tMax!=null&&t.tMin!=null?Tt((t.tMax+t.tMin)/2):null;function lt(t){let e=String(t||"").trim(),n=/^~?\s*(\d+(?:\.\d+)?)\s*-\s*\d/.exec(e);return n||(n=/(\d+(?:\.\d+)?)\s*%\s*N\b/.
exec(e),n)||(n=/\bN\s*:?\s*(\d+(?:\.\d+)?)\s*%/.exec(e),n)?parseFloat(n[1]):(n=/^(\d+(?:\.\d+)?)\s*%?$/.exec(e),n?parseFloat(
n[1]):null)}function _t(t,e,n){switch(e){case"g/m\xB2":return t*.1;case"kg/100 m\xB2":return t;case"kg total":return n>0?
t/n*100:null;case"mL/100 m\xB2":return t/1e3;case"L/100 m\xB2":return t;case"L total":return n>0?t/n*100:null;case"kg/ha":case"\
L/ha":return t/100;default:return null}}function Rt(t,e){let n=lt(t.npk);if(n==null)return null;let r=_t(t.rate,t.rateUnit,
e);return r==null?null:r*n/100}function vt(t){let e=ot(t.category).name;return e==="FERT_GRANULAR"||e==="FERT_LIQUID"}var x={GREEN:{id:"GREEN",label:"Good",rank:0,color:"#2E7D32"},AMBER:{id:"AMBER",label:"Marginal",rank:1,color:"#F9A825"},
RED:{id:"RED",label:"Poor",rank:2,color:"#D32F2F"},NONE:{id:"NONE",label:"No data",rank:-1,color:"#9E9E9E"}};function Ct(t,e){
let n=t*Math.atan(.151977*Math.sqrt(e+8.313659))+Math.atan(t+e)-Math.atan(e-1.676331)+.00391838*e**1.5*Math.atan(.023101*
e)-4.686035;return t-n}function Gt(t,e,n){let r=[],a=x.GREEN,o=(p,l)=>{r.push(l),p.rank>a.rank&&(a=p)},s=t.temp!=null&&t.
rh!=null?Ct(t.temp,t.rh):null,h=n.maxWindKmh;if(t.wind!=null){let p=t.wind;p>h?o(x.RED,`Wind ${Math.trunc(p)} km/h: drif\
t risk`):p>h*.75?o(x.AMBER,`Breezy (${Math.trunc(p)} km/h)`):p<3&&o(x.AMBER,"Near calm: possible inversion, spray can ha\
ng and drift")}t.gust!=null&&(t.gust>h*1.6?o(x.RED,`Gusts to ${Math.trunc(t.gust)} km/h`):t.gust>h*1.3&&o(x.AMBER,`Gusty\
 (to ${Math.trunc(t.gust)} km/h)`)),s!=null&&(s>10?o(x.RED,`Delta T ${s.toFixed(1)}: droplets evaporate fast`):s>8?o(x.AMBER,
`Delta T ${s.toFixed(1)}: getting dry, use coarser droplets`):s<2&&(t.wind??99)<6&&o(x.AMBER,`Delta T ${s.toFixed(1)} an\
d still air: inversion likely`));let u=t.rain||0,d=t.rainProb||0;return u>=.5||d>=60?o(x.RED,`Rain likely (${Math.trunc(
d)}%)`):d>=30&&o(x.AMBER,`Chance of rain ${Math.trunc(d)}%`),e.some(p=>(p.rain||0)>=1||(p.rainProb||0)>=50)&&o(x.AMBER,"\
Rain possible within 3 h after: may wash off"),t.temp!=null&&(t.temp>=35?o(x.RED,`${Math.trunc(t.temp)}\xB0C: too hot for l\
iquids`):t.temp>=30&&o(x.AMBER,`${Math.trunc(t.temp)}\xB0C: burn risk with liquid fertiliser`)),t.wind==null&&s==null&&t.
rainProb==null&&(a=x.NONE),{hour:t,time:t.time,deltaT:s,light:a,reasons:r}}function Ot(t,e,n=7,r){let a=t&&t.hourly||[];
if(!a.length)return[];let o=[...a].sort((d,p)=>d.time.localeCompare(p.time)),s=new Map(o.map((d,p)=>[d.time,p])),h=[],u=r.
slice(0,10);for(let d=0;d<n;d++){let p=g(u,d);for(let l of[!0,!1]){let i=l?e.amStartMin:e.pmStartMin,y=l?e.amEndMin:e.pmEndMin;
if(y<=i)continue;let f=[];for(let M=Math.floor(i/60);M<=Math.floor((y-1)/60);M++){let b=`${p}T${String(M).padStart(2,"0")}\
:00`,$=s.get(b);$!=null&&f.push(Gt(o[$],o.slice(Math.min($+1,o.length),Math.min($+4,o.length)),e))}let w=f.filter(M=>M.light!==
x.NONE),D=w.length?w.reduce((M,b)=>b.light.rank>M.rank?b.light:M,x.GREEN):x.NONE,c=`${g(p,Math.floor(y/1440))}T${String(
Math.floor(y/60)%24).padStart(2,"0")}:${String(y%60).padStart(2,"0")}`,m=[...new Set(w.flatMap(M=>M.reasons))],A=f.map(M=>M.
hour.wind).filter(M=>M!=null),N=f.map(M=>M.hour.gust).filter(M=>M!=null);h.push({date:p,morning:l,startMin:i,endMin:y,light:D,
hours:f,reasons:m,passed:c<r,maxWind:A.length?Math.max(...A):null,maxGust:N.length?Math.max(...N):null,label:`${Q(i)}\u2013${Q(
y)}`})}}return h}var Lt=t=>t.find(e=>!e.passed&&e.light===x.GREEN)||null;function ct(t,e,n){let r=t.settings,a=n.slice(0,
10),o=new j(e,r.baseTempC,a),s=[],h=new Set,u=(i,y,f)=>{h.has(i)||(h.add(i),s.push({key:i,title:y,body:f}))},d=!1,p=!1,l=st(
t);for(let i of H(t)){let y=Et(t,i),f=l?`${i.name}: `:"",w=c=>l&&c===J?"":l?`-z${i.id}`:"";if(r.primoNotify){let c=o.cycle(
y);if(c.last){let m=Math.trunc(c.fraction*100),A=c.predicted?v.pretty(c.predicted):"soon";c.fraction>=1?u(`primo-due-${c.
last.id}${w(c.last.zoneId??0)}`,`${f}Time to reapply PGR`,`${Math.trunc(c.gddSince)} of ${Math.trunc(c.threshold)} GDD s\
ince ${v.pretty(c.last.date)}. Reapply now to avoid rebound growth.`):m>=r.warnPercent&&u(`primo-warn-${c.last.id}${w(c.
last.zoneId??0)}`,`${f}PGR reapply coming up`,`${m}% of the interval used (${Math.trunc(c.gddSince)}/${Math.trunc(c.threshold)}\
 GDD). Predicted reapply: ${A}.`),c.predicted&&c.predicted<=g(a,3)&&(d=!0)}}let D=o.activeDues(y);if(D.some(c=>c.entry.form===
At.LIQUID&&c.date&&c.date<=g(a,3))&&(p=!0),r.inputNotify)for(let c of D)c.date&&c.date<=a&&u(`input-${c.entry.id}${w(c.entry.
zoneId??0)}`,`${f}${c.entry.product} is due again`,`Last applied ${v.pretty(c.entry.date)} at ${E(c.entry.rate)} ${c.entry.
rateUnit}. ${c.basis}.`);if(r.mowReminderDays>0){let c=U(y.mows);if(c){let m=rt(c.date,a);m>=r.mowReminderDays&&u(`mow-${c.
