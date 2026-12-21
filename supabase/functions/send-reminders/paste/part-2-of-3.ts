// Turf Pilot send-reminders, PART 2 of 3. Paste parts 1, 2 and 3 one after another.
if(u!==this)return u.projection(t,n)}let r=t.settings,o=K(t.primo),a=o?this.gddBetween(o.date,g(this.today,-1)):0,l=[];for(let u of this.
range(this.today,g(this.today,n))){a>=r.reapplyGdd&&l.length===0&&(a=0),a+=u.gdd;let c=r.reapplyGdd>0&&a>=r.reapplyGdd;l.
push({date:u.date,cum:a,src:u.src,reapply:c}),c&&(a=0)}return l}history(t,n,r){{let c=this.forSettings(t.settings);if(c!==
this)return c.history(t,n,r)}let o=t.primo.map(c=>c.date).sort(),a=null;for(let c of o)c<=n&&(a=c);let l=a?this.gddBetween(
a,g(n,-1)):null,u=new Set(o);return this.range(n,r).map(c=>(u.has(c.date)&&(l=0),l!=null&&(l+=c.gdd),[c,l]))}due(t){let n=t.
date,r=mt(n,this.today);if(t.reminderMode===Z.MANUAL)return t.intervalDays>0?{entry:t,date:g(n,t.intervalDays),progress:r/
t.intervalDays,basis:`Every ${t.intervalDays} days`}:null;if(t.reminderMode===Z.AUTO){let o=wt(t.category),a=t.intervalDays>
0?t.intervalDays:o.autoMaxDays,l=g(n,a);if(o.autoGdd>0&&this.hasWeather){let u=this.gddBetween(n,this.today),c=this.dateReaching(
n,o.autoGdd),d=!c||c.date>l?l:c.date;return{entry:t,date:d,progress:Math.max(u/o.autoGdd,r/a),basis:`Auto: ${Math.trunc(
u)} of ${o.autoGdd} GDD (max ${a} days)`}}return{entry:t,date:l,progress:r/a,basis:`Auto: every ${a} days`}}return null}activeDues(t){
let n=new Map;for(let r of t.inputs){let o=(r.product||"").trim().toLowerCase(),a=n.get(o);(!a||r.date>a.date)&&n.set(o,
r)}return[...n.values()].filter(r=>r.reminderMode!==Z.NONE&&!r.reminderDone).map(r=>this.due(r)).filter(Boolean).sort((r,o)=>(r.
date||"9").localeCompare(o.date||"9"))}regulationOutlook(t,n){{let d=this.forSettings(t.settings);if(d!==this)return d.regulationOutlook(
t,n)}let r=t.settings,o=this.projection(t,n),a=K(t.primo),l=this.range(this.today,g(this.today,n)),u=[];if(a){let d=this.
gddBetween(a.date,g(this.today,-1));u.push(-d),d>=r.reapplyGdd&&u.push(0)}let c=0;return l.map((d,p)=>{c+=d.gdd;let f=u.
length?Math.max(...u.map(s=>jt(c-s,r.reapplyGdd))):0;return o[p]&&o[p].reapply&&u.push(c),[d,f*100]})}avgDailyGdd(t){let n=this.
range(g(this.today,-t),g(this.today,-1));return n.length?n.reduce((r,o)=>r+o.gdd,0)/n.length:0}avgGp(t){let n=this.range(
g(this.today,-t),g(this.today,-1)).map(ct).filter(r=>r!=null);return n.length?n.reduce((r,o)=>r+o,0)/n.length:0}nBudget(t){
let n=t.settings,r=+this.today.slice(0,4),o=Math.min(12,Math.max(1,n.nSeasonStartMonth)),a=`${r}-${String(o).padStart(2,
"0")}-01`;a>this.today&&(a=`${r-1}-${String(o).padStart(2,"0")}-01`);let l=g(`${+a.slice(0,4)+1}${a.slice(4)}`,-1),u=t.inputs.
filter(y=>y.date>=a&&y.date<=this.today),c=y=>t.allAreas?X(t,y.zoneId??0)/R(t):1,d=u.reduce((y,D)=>{let M=X(t,D.zoneId??
0);return y+(qt(D,M)||0)*c(D)},0),p=u.filter(y=>Vt(y)&&xt(y.npk)==null).length,f=n.nTargetKgPer100m2>0?n.nTargetKgPer100m2:
Ft,s=y=>y.reduce((D,M)=>D+(ct(M)||0),0),i=s(this.range(a,this.today)),m=s(this.range(g(this.today,1),l)),w=i+m>0?i/(i+m):
0,A=f*w,h=d>f?"Over the yearly target":d<A-.15*f?"Behind pace":d>A+.15*f?"Ahead of pace":"On track";return{seasonStart:a,
applied:d,target:f,defaultTarget:!(n.nTargetKgPer100m2>0),expectedByNow:A,missingNpk:p,fraction:f>0?d/f:0,status:h}}soilTiming(t){
let n=t<0,r=+this.today.slice(5,7),o=(s,i)=>r>=s&&r<=i,a=n?o(7,11):o(1,5),l=n?o(2,5):o(8,11),u=this.range(g(this.today,-60),
g(this.today,14)).filter(s=>s.soil!=null);if(u.length<5)return null;let c=s=>{let i=u.slice(Math.max(0,s-4),s+1);return i.
reduce((m,w)=>m+w.soil,0)/i.length},d=-1;if(u.forEach((s,i)=>{s.date<=this.today&&(d=i)}),d<0)return null;let p=c(d),f=this.
today.slice(0,4);if(a){let s=null;for(let i=4;i<u.length;i++)if(c(i)>=13){s=i;break}return s==null?{title:"Spring pre-em\
ergent",body:`Soil is ${k(p,0)}\xB0C (5-day avg). Summer grass starts germinating once soil holds above 13\xB0C, so get pre-em\
ergent down before then.`,alertKey:null,active:!1}:u[s].date>this.today?{title:"Spring pre-emergent: apply soon",body:`S\
oil is forecast to reach a 13\xB0C average around ${G.pretty(u[s].date)}. Apply summer grass pre-emergent in the next fe\
w days.`,alertKey:`preem-spring-${f}`,active:!0}:p<18?{title:"Spring pre-emergent window open",body:`Soil has averaged a\
bove 13\xB0C since ${G.dmy(u[s].date)}. Summer grass is germinating: apply pre-emergent now if you haven't.`,alertKey:`p\
reem-spring-${f}`,active:!0}:{title:"Spring pre-emergent window closing",body:`Soil is ${k(p,0)}\xB0C. Pre-emergent applied\
 now will miss early germination; consider post-emergent control instead.`,alertKey:null,active:!1}}return l?p>21?{title:"\
Autumn window approaching",body:`Soil is ${k(p,0)}\xB0C. When it drops below 21\xB0C it's time for spring dead spot preventati\
ve fungicide and winter grass (Poa) pre-emergent.`,alertKey:null,active:!1}:p>=15?{title:"Autumn window open",body:`Soil\
 is ${k(p,0)}\xB0C (21\u219215\xB0C window). Apply spring dead spot preventative and winter grass pre-emergent now.`,alertKey:`\
autumn-${f}`,active:!0}:{title:"Autumn window closing",body:`Soil is ${k(p,0)}\xB0C. Couch is heading into dormancy.`,alertKey:null,
active:!1}:null}};function jt(e,t){if(e<0||t<=0)return 0;let n=t/1.3,r=1.8*n,o=2.5*n;return e<=n?Math.sin(Math.PI/2*Math.
sqrt(e/n)):e<=r?Math.cos(Math.PI/2*(e-n)/(r-n)):e<=o?-.2*Math.sin(Math.PI*(e-r)/(o-r)):0}var Ht=31,Jt=20,Yt=(e,t=!1)=>Math.exp(t?-.5*((e-Jt)/5.5)**2:-.5*((e-Ht)/7)**2)*100,ct=e=>e.tMax!=null&&e.tMin!=null?Yt((e.
tMax+e.tMin)/2,!!e.cool):null;function xt(e){let t=String(e||"").trim(),n=/^~?\s*(\d+(?:\.\d+)?)\s*-\s*\d/.exec(t);return n||(n=/(\d+(?:\.\d+)?)\s*%\s*N\b/.
exec(t),n)||(n=/\bN\s*:?\s*(\d+(?:\.\d+)?)\s*%/.exec(t),n)?parseFloat(n[1]):(n=/^(\d+(?:\.\d+)?)\s*%?$/.exec(t),n?parseFloat(
n[1]):null)}function nt(e,t,n){switch(t){case"g/m\xB2":return e*.1;case"kg/100 m\xB2":return e;case"kg total":return n>0?
e/n*100:null;case"mL/100 m\xB2":return e/1e3;case"L/100 m\xB2":return e;case"L total":return n>0?e/n*100:null;case"kg/ha":case"\
L/ha":return e/100;default:return null}}function St(e){return/^m?L/.test(e)?"L":"kg"}function ut(e,t){return e<1?`${k(e*
1e3,e<.01?1:0)} ${t==="L"?"mL":"g"}`:`${k(e,e<10?2:1)} ${t}`}function qt(e,t){let n=xt(e.npk);if(n==null)return null;let r=nt(e.rate,e.rateUnit,t);return r==null?null:r*n/100}function Vt(e){
let t=wt(e.category).name;return t==="FERT_GRANULAR"||t==="FERT_LIQUID"}var P={OK:"OK",LOW:"LOW",OUT:"OUT"},dt={OUT:0,LOW:1,OK:2};function pt(e,t,n){let r=e.stockDate||"";return t>r||t===r&&Math.
floor(Number(n)/1e3)>(e.stockAt||0)}var z=e=>e.packUnit||"kg";function Dt(e,t,n){let r=X(n,e.zoneId??H),o=nt(e.rate,e.rateUnit,
r);return o==null||St(e.rateUnit)!==z(t)?null:o*r/100}function At(e,t){return z(t)!=="L"?null:e.rateMlPer100m2*e.areaM2/
100/1e3}var $t=(e,t)=>!!e.settings.pgrProductId&&String(e.settings.pgrProductId)===String(t.id),ht=e=>e.reduce((t,n)=>!t||
n.date>t.date||n.date===t.date&&n.id>t.id?n:t,null);function Zt(e,t){if($t(t,e)){let o=ht(t.primo),a=o?At(o,e):null;if(a>
0)return a;let l=t.settings.defaultRateMl;return l>0&&z(e)==="L"?l*R(t)/100/1e3:null}if(e.rate>0&&St(e.rateUnit)===z(e)){
let o=nt(e.rate,e.rateUnit,R(t));if(o!=null)return o*R(t)/100}let n=ht(t.inputs.filter(o=>String(o.productId)===String(e.
id))),r=n?Dt(n,e,t):null;return r>0?r:null}function Qt(e,t){if(!e||!e.stockTracked)return null;let n=0,r=0;for(let c of t.
inputs)if(String(c.productId)===String(e.id)&&pt(e,c.date,c.id)){let d=Dt(c,e,t);d==null?r++:n+=d}if($t(t,e)){for(let c of t.
primo)if(pt(e,c.date,c.id)){let d=At(c,e);d==null?r++:n+=d}}let o=(e.stockQty||0)-n,a=!(e.lowStockAt>0),l=a?Zt(e,t)||0:e.
lowStockAt,u=o<=1e-9?P.OUT:o<l?P.LOW:P.OK;return{left:o,used:n,unknown:r,warnAt:l,autoWarn:a,status:u}}function Xt(e){return e.
products.map(t=>[t,Qt(t,e)]).filter(t=>t[1]).sort((t,n)=>dt[t[1].status]-dt[n[1].status]||t[0].name.toLowerCase().localeCompare(
n[0].name.toLowerCase()))}function ft(e,t){return`stock-${e.id}-${t.status.toLowerCase()}-${e.stockDate||""}-${(e.stockQty||
0).toFixed(3)}`}var S={GREEN:{id:"GREEN",label:"Good",rank:0,color:"#2E7D32"},AMBER:{id:"AMBER",label:"Marginal",rank:1,color:"#F9A825"},
RED:{id:"RED",label:"Poor",rank:2,color:"#D32F2F"},NONE:{id:"NONE",label:"No data",rank:-1,color:"#9E9E9E"}};function te(e,t){
let n=e*Math.atan(.151977*Math.sqrt(t+8.313659))+Math.atan(e+t)-Math.atan(t-1.676331)+.00391838*t**1.5*Math.atan(.023101*
t)-4.686035;return e-n}function ee(e,t,n){let r=[],o=S.GREEN,a=(p,f)=>{r.push(f),p.rank>o.rank&&(o=p)},l=e.temp!=null&&e.
rh!=null?te(e.temp,e.rh):null,u=n.maxWindKmh;if(e.wind!=null){let p=e.wind;p>u?a(S.RED,`Wind ${Math.trunc(p)} km/h: drif\
t risk`):p>u*.75?a(S.AMBER,`Breezy (${Math.trunc(p)} km/h)`):p<3&&a(S.AMBER,"Near calm: possible inversion, spray can ha\
ng and drift")}e.gust!=null&&(e.gust>u*1.6?a(S.RED,`Gusts to ${Math.trunc(e.gust)} km/h`):e.gust>u*1.3&&a(S.AMBER,`Gusty\
 (to ${Math.trunc(e.gust)} km/h)`)),l!=null&&(l>10?a(S.RED,`Delta T ${l.toFixed(1)}: droplets evaporate fast`):l>8?a(S.AMBER,
`Delta T ${l.toFixed(1)}: getting dry, use coarser droplets`):l<2&&(e.wind??99)<6&&a(S.AMBER,`Delta T ${l.toFixed(1)} an\
d still air: inversion likely`));let c=e.rain||0,d=e.rainProb||0;return c>=.5||d>=60?a(S.RED,`Rain likely (${Math.trunc(
d)}%)`):d>=30&&a(S.AMBER,`Chance of rain ${Math.trunc(d)}%`),t.some(p=>(p.rain||0)>=1||(p.rainProb||0)>=50)&&a(S.AMBER,"\
Rain possible within 3 h after: may wash off"),e.temp!=null&&(e.temp>=35?a(S.RED,`${Math.trunc(e.temp)}\xB0C: too hot for l\
iquids`):e.temp>=30&&a(S.AMBER,`${Math.trunc(e.temp)}\xB0C: burn risk with liquid fertiliser`)),e.wind==null&&l==null&&e.
rainProb==null&&(o=S.NONE),{hour:e,time:e.time,deltaT:l,light:o,reasons:r}}function ne(e,t,n=7,r){let o=e&&e.hourly||[];
if(!o.length)return[];let a=[...o].sort((d,p)=>d.time.localeCompare(p.time)),l=new Map(a.map((d,p)=>[d.time,p])),u=[],c=r.
slice(0,10);for(let d=0;d<n;d++){let p=g(c,d);for(let f of[!0,!1]){let s=f?t.amStartMin:t.pmStartMin,i=f?t.amEndMin:t.pmEndMin;
if(i<=s)continue;let m=[];for(let b=Math.floor(s/60);b<=Math.floor((i-1)/60);b++){let E=`${p}T${String(b).padStart(2,"0")}\
:00`,x=l.get(E);x!=null&&m.push(ee(a[x],a.slice(Math.min(x+1,a.length),Math.min(x+4,a.length)),t))}let w=m.filter(b=>b.light!==
S.NONE),A=w.length?w.reduce((b,E)=>E.light.rank>b.rank?E.light:b,S.GREEN):S.NONE,h=`${g(p,Math.floor(i/1440))}T${String(
Math.floor(i/60)%24).padStart(2,"0")}:${String(i%60).padStart(2,"0")}`,y=[...new Set(w.flatMap(b=>b.reasons))],D=m.map(b=>b.
hour.wind).filter(b=>b!=null),M=m.map(b=>b.hour.gust).filter(b=>b!=null);u.push({date:p,morning:f,startMin:s,endMin:i,light:A,
hours:m,reasons:y,passed:h<r,maxWind:D.length?Math.max(...D):null,maxGust:M.length?Math.max(...M):null,label:`${st(s)}\u2013${st(
i)}`})}}return u}var re=e=>e.find(t=>!t.passed&&t.light===S.GREEN)||null;function kt(e,t,n){let r=e.settings,o=n.slice(0,
10),a=new tt(t,r,o),l=[],u=new Set,c=(s,i,m)=>{u.has(s)||(u.add(s),l.push({key:s,title:i,body:m}))},d=!1,p=!1,f=bt(e);for(let s of et(
e)){let i=zt(e,s),m=f?`${s.name}: `:"",w=h=>f&&h===H?"":f?`-z${s.id}`:"";if(r.primoNotify){let h=a.cycle(i);if(h.last){let y=Math.
trunc(h.fraction*100),D=h.predicted?G.pretty(h.predicted):"soon";h.fraction>=1?c(`primo-due-${h.last.id}${w(h.last.zoneId??
0)}`,`${m}Time to reapply PGR`,`${Math.trunc(h.gddSince)} of ${Math.trunc(h.threshold)} GDD since ${G.pretty(h.last.date)}\
