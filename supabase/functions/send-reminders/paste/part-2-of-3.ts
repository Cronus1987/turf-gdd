// Turf Pilot send-reminders, PART 2 of 3. Paste parts 1, 2 and 3 one after another.
if(u!==this)return u.projection(t,n)}let r=t.settings,o=B(t.primo),a=o?this.gddBetween(o.date,g(this.today,-1)):0,i=[];for(let u of this.
range(this.today,g(this.today,n))){a>=r.reapplyGdd&&i.length===0&&(a=0),a+=u.gdd;let d=r.reapplyGdd>0&&a>=r.reapplyGdd;i.
push({date:u.date,cum:a,src:u.src,reapply:d}),d&&(a=0)}return i}history(t,n,r){{let d=this.forSettings(t.settings);if(d!==
this)return d.history(t,n,r)}let o=t.primo.map(d=>d.date).sort(),a=null;for(let d of o)d<=n&&(a=d);let i=a?this.gddBetween(
a,g(n,-1)):null,u=new Set(o);return this.range(n,r).map(d=>(u.has(d.date)&&(i=0),i!=null&&(i+=d.gdd),[d,i]))}due(t){let n=t.
date,r=dt(n,this.today);if(t.reminderMode===q.MANUAL)return t.intervalDays>0?{entry:t,date:g(n,t.intervalDays),progress:r/
t.intervalDays,basis:`Every ${t.intervalDays} days`}:null;if(t.reminderMode===q.AUTO){let o=tt(t.category),a=t.intervalDays>
0?t.intervalDays:o.autoMaxDays,i=g(n,a);if(o.autoGdd>0&&this.hasWeather){let u=this.gddBetween(n,this.today),d=this.dateReaching(
n,o.autoGdd),h=!d||d.date>i?i:d.date;return{entry:t,date:h,progress:Math.max(u/o.autoGdd,r/a),basis:`Auto: ${Math.trunc(
u)} of ${o.autoGdd} GDD (max ${a} days)`}}return{entry:t,date:i,progress:r/a,basis:`Auto: every ${a} days`}}return null}activeDues(t){
let n=new Map;for(let r of t.inputs){let o=(r.product||"").trim().toLowerCase(),a=n.get(o);(!a||r.date>a.date)&&n.set(o,
r)}return[...n.values()].filter(r=>r.reminderMode!==q.NONE&&!r.reminderDone).map(r=>this.due(r)).filter(Boolean).sort((r,o)=>(r.
date||"9").localeCompare(o.date||"9"))}regulationOutlook(t,n){{let h=this.forSettings(t.settings);if(h!==this)return h.regulationOutlook(
t,n)}let r=t.settings,o=this.projection(t,n),a=B(t.primo),i=this.range(this.today,g(this.today,n)),u=[];if(a){let h=this.
gddBetween(a.date,g(this.today,-1));u.push(-h),h>=r.reapplyGdd&&u.push(0)}let d=0;return i.map((h,l)=>{d+=h.gdd;let y=u.
length?Math.max(...u.map(p=>Ot(d-p,r.reapplyGdd))):0;return o[l]&&o[l].reapply&&u.push(d),[h,y*100]})}avgDailyGdd(t){let n=this.
range(g(this.today,-t),g(this.today,-1));return n.length?n.reduce((r,o)=>r+o.gdd,0)/n.length:0}avgGp(t){let n=this.range(
g(this.today,-t),g(this.today,-1)).map(ct).filter(r=>r!=null);return n.length?n.reduce((r,o)=>r+o,0)/n.length:0}nBudget(t){
let n=t.settings,r=+this.today.slice(0,4),o=Math.min(12,Math.max(1,n.nSeasonStartMonth)),a=`${r}-${String(o).padStart(2,
"0")}-01`;a>this.today&&(a=`${r-1}-${String(o).padStart(2,"0")}-01`);let i=g(`${+a.slice(0,4)+1}${a.slice(4)}`,-1),u=t.inputs.
filter(b=>b.date>=a&&b.date<=this.today),d=b=>t.allAreas?it(t,b.zoneId??0)/Z(t):1,h=u.reduce((b,f)=>{let m=it(t,f.zoneId??
0);return b+(Bt(f,m)||0)*d(f)},0),l=u.filter(b=>Kt(b)&&gt(b.npk)==null).length,y=n.nTargetKgPer100m2>0?n.nTargetKgPer100m2:
Tt,p=b=>b.reduce((f,m)=>f+(ct(m)||0),0),s=p(this.range(a,this.today)),c=p(this.range(g(this.today,1),i)),w=s+c>0?s/(s+c):
0,M=y*w,x=h>y?"Over the yearly target":h<M-.15*y?"Behind pace":h>M+.15*y?"Ahead of pace":"On track";return{seasonStart:a,
applied:h,target:y,defaultTarget:!(n.nTargetKgPer100m2>0),expectedByNow:M,missingNpk:l,fraction:y>0?h/y:0,status:x}}soilTiming(t){
let n=t<0,r=+this.today.slice(5,7),o=(p,s)=>r>=p&&r<=s,a=n?o(7,11):o(1,5),i=n?o(2,5):o(8,11),u=this.range(g(this.today,-60),
g(this.today,14)).filter(p=>p.soil!=null);if(u.length<5)return null;let d=p=>{let s=u.slice(Math.max(0,p-4),p+1);return s.
reduce((c,w)=>c+w.soil,0)/s.length},h=-1;if(u.forEach((p,s)=>{p.date<=this.today&&(h=s)}),h<0)return null;let l=d(h),y=this.
today.slice(0,4);if(a){let p=null;for(let s=4;s<u.length;s++)if(d(s)>=13){p=s;break}return p==null?{title:"Spring pre-em\
ergent",body:`Soil is ${G(l,0)}\xB0C (5-day avg). Summer grass starts germinating once soil holds above 13\xB0C, so get pre-em\
ergent down before then.`,alertKey:null,active:!1}:u[p].date>this.today?{title:"Spring pre-emergent: apply soon",body:`S\
oil is forecast to reach a 13\xB0C average around ${T.pretty(u[p].date)}. Apply summer grass pre-emergent in the next fe\
w days.`,alertKey:`preem-spring-${y}`,active:!0}:l<18?{title:"Spring pre-emergent window open",body:`Soil has averaged a\
bove 13\xB0C since ${T.dmy(u[p].date)}. Summer grass is germinating: apply pre-emergent now if you haven't.`,alertKey:`p\
reem-spring-${y}`,active:!0}:{title:"Spring pre-emergent window closing",body:`Soil is ${G(l,0)}\xB0C. Pre-emergent applied\
 now will miss early germination; consider post-emergent control instead.`,alertKey:null,active:!1}}return i?l>21?{title:"\
Autumn window approaching",body:`Soil is ${G(l,0)}\xB0C. When it drops below 21\xB0C it's time for spring dead spot preventati\
ve fungicide and winter grass (Poa) pre-emergent.`,alertKey:null,active:!1}:l>=15?{title:"Autumn window open",body:`Soil\
 is ${G(l,0)}\xB0C (21\u219215\xB0C window). Apply spring dead spot preventative and winter grass pre-emergent now.`,alertKey:`\
autumn-${y}`,active:!0}:{title:"Autumn window closing",body:`Soil is ${G(l,0)}\xB0C. Couch is heading into dormancy.`,alertKey:null,
active:!1}:null}};function Ot(e,t){if(e<0||t<=0)return 0;let n=t/1.3,r=1.8*n,o=2.5*n;return e<=n?Math.sin(Math.PI/2*Math.
sqrt(e/n)):e<=r?Math.cos(Math.PI/2*(e-n)/(r-n)):e<=o?-.2*Math.sin(Math.PI*(e-r)/(o-r)):0}var Pt=31,It=20,Ut=(e,t=!1)=>Math.exp(t?-.5*((e-It)/5.5)**2:-.5*((e-Pt)/7)**2)*100,ct=e=>e.tMax!=null&&e.tMin!=null?Ut((e.
tMax+e.tMin)/2,!!e.cool):null;function gt(e){let t=String(e||"").trim(),n=/^~?\s*(\d+(?:\.\d+)?)\s*-\s*\d/.exec(t);return n||(n=/(\d+(?:\.\d+)?)\s*%\s*N\b/.
exec(t),n)||(n=/\bN\s*:?\s*(\d+(?:\.\d+)?)\s*%/.exec(t),n)?parseFloat(n[1]):(n=/^(\d+(?:\.\d+)?)\s*%?$/.exec(t),n?parseFloat(
n[1]):null)}function Ft(e,t,n){switch(t){case"g/m\xB2":return e*.1;case"kg/100 m\xB2":return e;case"kg total":return n>0?
e/n*100:null;case"mL/100 m\xB2":return e/1e3;case"L/100 m\xB2":return e;case"L total":return n>0?e/n*100:null;case"kg/ha":case"\
L/ha":return e/100;default:return null}}function Bt(e,t){let n=gt(e.npk);if(n==null)return null;let r=Ft(e.rate,e.rateUnit,t);return r==null?null:r*n/100}function Kt(e){
let t=tt(e.category).name;return t==="FERT_GRANULAR"||t==="FERT_LIQUID"}var S={GREEN:{id:"GREEN",label:"Good",rank:0,color:"#2E7D32"},AMBER:{id:"AMBER",label:"Marginal",rank:1,color:"#F9A825"},
RED:{id:"RED",label:"Poor",rank:2,color:"#D32F2F"},NONE:{id:"NONE",label:"No data",rank:-1,color:"#9E9E9E"}};function zt(e,t){
let n=e*Math.atan(.151977*Math.sqrt(t+8.313659))+Math.atan(e+t)-Math.atan(t-1.676331)+.00391838*t**1.5*Math.atan(.023101*
t)-4.686035;return e-n}function Ht(e,t,n){let r=[],o=S.GREEN,a=(l,y)=>{r.push(y),l.rank>o.rank&&(o=l)},i=e.temp!=null&&e.
rh!=null?zt(e.temp,e.rh):null,u=n.maxWindKmh;if(e.wind!=null){let l=e.wind;l>u?a(S.RED,`Wind ${Math.trunc(l)} km/h: drif\
t risk`):l>u*.75?a(S.AMBER,`Breezy (${Math.trunc(l)} km/h)`):l<3&&a(S.AMBER,"Near calm: possible inversion, spray can ha\
ng and drift")}e.gust!=null&&(e.gust>u*1.6?a(S.RED,`Gusts to ${Math.trunc(e.gust)} km/h`):e.gust>u*1.3&&a(S.AMBER,`Gusty\
 (to ${Math.trunc(e.gust)} km/h)`)),i!=null&&(i>10?a(S.RED,`Delta T ${i.toFixed(1)}: droplets evaporate fast`):i>8?a(S.AMBER,
`Delta T ${i.toFixed(1)}: getting dry, use coarser droplets`):i<2&&(e.wind??99)<6&&a(S.AMBER,`Delta T ${i.toFixed(1)} an\
d still air: inversion likely`));let d=e.rain||0,h=e.rainProb||0;return d>=.5||h>=60?a(S.RED,`Rain likely (${Math.trunc(
h)}%)`):h>=30&&a(S.AMBER,`Chance of rain ${Math.trunc(h)}%`),t.some(l=>(l.rain||0)>=1||(l.rainProb||0)>=50)&&a(S.AMBER,"\
Rain possible within 3 h after: may wash off"),e.temp!=null&&(e.temp>=35?a(S.RED,`${Math.trunc(e.temp)}\xB0C: too hot for l\
iquids`):e.temp>=30&&a(S.AMBER,`${Math.trunc(e.temp)}\xB0C: burn risk with liquid fertiliser`)),e.wind==null&&i==null&&e.
rainProb==null&&(o=S.NONE),{hour:e,time:e.time,deltaT:i,light:o,reasons:r}}function jt(e,t,n=7,r){let o=e&&e.hourly||[];
if(!o.length)return[];let a=[...o].sort((h,l)=>h.time.localeCompare(l.time)),i=new Map(a.map((h,l)=>[h.time,l])),u=[],d=r.
slice(0,10);for(let h=0;h<n;h++){let l=g(d,h);for(let y of[!0,!1]){let p=y?t.amStartMin:t.pmStartMin,s=y?t.amEndMin:t.pmEndMin;
if(s<=p)continue;let c=[];for(let D=Math.floor(p/60);D<=Math.floor((s-1)/60);D++){let _=`${l}T${String(D).padStart(2,"0")}\
:00`,A=i.get(_);A!=null&&c.push(Ht(a[A],a.slice(Math.min(A+1,a.length),Math.min(A+4,a.length)),t))}let w=c.filter(D=>D.light!==
S.NONE),M=w.length?w.reduce((D,_)=>_.light.rank>D.rank?_.light:D,S.GREEN):S.NONE,x=`${g(l,Math.floor(s/1440))}T${String(
Math.floor(s/60)%24).padStart(2,"0")}:${String(s%60).padStart(2,"0")}`,b=[...new Set(w.flatMap(D=>D.reasons))],f=c.map(D=>D.
hour.wind).filter(D=>D!=null),m=c.map(D=>D.hour.gust).filter(D=>D!=null);u.push({date:l,morning:y,startMin:p,endMin:s,light:M,
hours:c,reasons:b,passed:x<r,maxWind:f.length?Math.max(...f):null,maxGust:m.length?Math.max(...m):null,label:`${at(p)}\u2013${at(
s)}`})}}return u}var Wt=e=>e.find(t=>!t.passed&&t.light===S.GREEN)||null,k={PGR:{id:"PGR",label:"PGR",frost:!0,key:"pgrH\
eatC"},HERBICIDE:{id:"HERBICIDE",label:"herbicide",frost:!0,key:"herbHeatC"},LIQUID:{id:"LIQUID",label:"liquid fertilise\
r",frost:!0,key:"liquidHeatC"},GRANULAR:{id:"GRANULAR",label:"granular fertiliser",frost:!1,key:"granularHeatC"}},ut=[k.
PGR,k.HERBICIDE,k.LIQUID,k.GRANULAR],$={AFTER_DAYS:2,COOL_OFFSET:4,heatLimit:(e,t,n)=>(t[e.key]??R[e.key])-(n?4:0),rate(e,t,n,r,o){
let a=ut.filter(d=>t!=null&&t>=$.heatLimit(d,r,o)),i=n!=null&&n<=(r.frostC??R.frostC),u=ut.filter(d=>a.includes(d)||i&&d.
frost);return u.length?{date:e,tMax:t,tMin:n,heat:a.length>0,frost:i,holds:u}:null},forecast(e,t,n=14){if(!e.hasWeather)
return[];let r=e.forSettings(t);if(!r.forecastEnd)return[];let o=r.forecastEnd<g(r.today,n-1)?r.forecastEnd:g(r.today,n-
1);return o<r.today?[]:r.range(r.today,o).filter(a=>a.src!==O.NORMAL).map(a=>$.rate(a.date,a.tMax,a.tMin,t,r.cool)).filter(
Boolean)},clash:(e,t,n)=>n.find(r=>r.holds.includes(e)&&r.date>=t&&r.date<=g(t,$.AFTER_DAYS))||null,nextClear(e,t,n,r){if(!r)
return null;for(let o=t;o<=r;o=g(o,1))if(!$.clash(e,o,n))return o;return null},holdOf(e,t){let n=tt(e).name;return n==="\
POST_EM"?k.HERBICIDE:n==="IRON"||n==="FERT_LIQUID"?k.LIQUID:n==="FERT_GRANULAR"?t===ft.LIQUID?k.LIQUID:k.GRANULAR:null},
list(e){let t=e.map(n=>n.label);return t.length<=1?t.join(""):t.slice(0,-1).join(", ")+" and "+t[t.length-1]},why(e){let t=[];
return e.heat&&e.tMax!=null&&t.push(`${Math.round(e.tMax)}\xB0C high`),e.frost&&e.tMin!=null&&t.push(`${Math.round(e.tMin)}\
\xB0C low (frost)`),t.join(", ")},clashes(e,t,n){if(!n.length)return[];let r=e.forSettings(t.settings),o=r.today,a=g(o,13),
i=r.forecastEnd?g(r.forecastEnd,-$.AFTER_DAYS):null,u=[],d=(l,y,p)=>{if(!p||p>a)return;let s=p<o?o:p,c=$.clash(l,s,n);c&&
u.push({hold:l,what:y,due:s,day:c,nextClear:$.nextClear(l,s,n,i)})},h=r.cycle(t);h.last&&d(k.PGR,"PGR",h.predicted);for(let l of r.
activeDues(t)){let y=$.holdOf(l.entry.category,l.entry.form);y&&d(y,l.entry.product,l.date)}return u.sort((l,y)=>l.due<y.
due?-1:l.due>y.due?1:0)}};function wt(e,t,n){let r=e.settings,o=n.slice(0,10),a=new Q(t,r,o),i=[],u=new Set,d=(c,w,M)=>{
u.has(c)||(u.add(c),i.push({key:c,title:w,body:M}))},h=!1,l=!1,y=[],p=[],s=mt(e);for(let c of et(e)){let w=vt(e,c),M=s?`${c.
name}: `:"",x=f=>s&&f===X?"":s?`-z${c.id}`:"";if(r.primoNotify){let f=a.cycle(w);if(f.last){let m=Math.trunc(f.fraction*
100),D=f.predicted?T.pretty(f.predicted):"soon";f.fraction>=1?d(`primo-due-${f.last.id}${x(f.last.zoneId??0)}`,`${M}Time\
