// Turf Pilot send-reminders, PART 2 of 3. Paste parts 1, 2 and 3 one after another.
0?t.intervalDays:o.autoMaxDays,s=y(n,a);if(o.autoGdd>0&&this.hasWeather){let i=this.gddBetween(n,this.today),u=this.dateReaching(
n,o.autoGdd),p=!u||u.date>s?s:u.date;return{entry:t,date:p,progress:Math.max(i/o.autoGdd,r/a),basis:`Auto: ${Math.trunc(
i)} of ${o.autoGdd} GDD (max ${a} days)`}}return{entry:t,date:s,progress:r/a,basis:`Auto: every ${a} days`}}return null}activeDues(t){
let n=new Map;for(let r of t.inputs){let o=(r.product||"").trim().toLowerCase(),a=n.get(o);(!a||r.date>a.date)&&n.set(o,
r)}return[...n.values()].filter(r=>r.reminderMode!==ot.NONE&&!r.reminderDone).map(r=>this.due(r)).filter(Boolean).sort((r,o)=>(r.
date||"9").localeCompare(o.date||"9"))}regulationOutlook(t,n){{let p=this.forSettings(t.settings);if(p!==this)return p.regulationOutlook(
t,n)}let r=t.settings,o=this.projection(t,n),a=U(t.primo),s=this.range(this.today,y(this.today,n)),i=[];if(a){let p=this.
gddBetween(a.date,y(this.today,-1));i.push(-p),p>=r.reapplyGdd&&i.push(0)}let u=0;return s.map((p,d)=>{u+=p.gdd;let f=i.
length?Math.max(...i.map(l=>xt(u-l,r.reapplyGdd))):0;return o[d]&&o[d].reapply&&i.push(u),[p,f*100]})}avgDailyGdd(t){let n=this.
range(y(this.today,-t),y(this.today,-1));return n.length?n.reduce((r,o)=>r+o.gdd,0)/n.length:0}avgGp(t){let n=this.range(
y(this.today,-t),y(this.today,-1)).map(Z).filter(r=>r!=null);return n.length?n.reduce((r,o)=>r+o,0)/n.length:0}nBudget(t){
let n=t.settings,r=+this.today.slice(0,4),o=Math.min(12,Math.max(1,n.nSeasonStartMonth)),a=`${r}-${String(o).padStart(2,
"0")}-01`;a>this.today&&(a=`${r-1}-${String(o).padStart(2,"0")}-01`);let s=y(`${+a.slice(0,4)+1}${a.slice(4)}`,-1),i=t.inputs.
filter(g=>g.date>=a&&g.date<=this.today),u=g=>t.allAreas?ht(t,g.zoneId??0)/it(t):1,p=i.reduce((g,S)=>{let b=ht(t,S.zoneId??
0);return g+(Yt(S,b)||0)*u(S)},0),d=i.filter(g=>qt(g)&&Dt(g.npk)==null).length,f=n.nTargetKgPer100m2>0?n.nTargetKgPer100m2:
Kt,l=g=>g.reduce((S,b)=>S+(Z(b)||0),0),c=l(this.range(a,this.today)),h=l(this.range(y(this.today,1),s)),M=c+h>0?c/(c+h):
0,$=f*M,m=p>f?"Over the yearly target":p<$-.15*f?"Behind pace":p>$+.15*f?"Ahead of pace":"On track";return{seasonStart:a,
applied:p,target:f,defaultTarget:!(n.nTargetKgPer100m2>0),expectedByNow:$,missingNpk:d,fraction:f>0?p/f:0,status:m}}soilTiming(t){
let n=t<0,r=+this.today.slice(5,7),o=(l,c)=>r>=l&&r<=c,a=n?o(7,11):o(1,5),s=n?o(2,5):o(8,11),i=this.range(y(this.today,-60),
y(this.today,14)).filter(l=>l.soil!=null);if(i.length<5)return null;let u=l=>{let c=i.slice(Math.max(0,l-4),l+1);return c.
reduce((h,M)=>h+M.soil,0)/c.length},p=-1;if(i.forEach((l,c)=>{l.date<=this.today&&(p=c)}),p<0)return null;let d=u(p),f=this.
today.slice(0,4);if(a){let l=null;for(let c=4;c<i.length;c++)if(u(c)>=13){l=c;break}return l==null?{title:"Spring pre-em\
ergent",body:`Soil is ${T(d,0)}\xB0C (5-day avg). Summer grass starts germinating once soil holds above 13\xB0C, so get pre-em\
ergent down before then.`,alertKey:null,active:!1}:i[l].date>this.today?{title:"Spring pre-emergent: apply soon",body:`S\
oil is forecast to reach a 13\xB0C average around ${G.pretty(i[l].date)}. Apply summer grass pre-emergent in the next fe\
w days.`,alertKey:`preem-spring-${f}`,active:!0}:d<18?{title:"Spring pre-emergent window open",body:`Soil has averaged a\
bove 13\xB0C since ${G.dmy(i[l].date)}. Summer grass is germinating: apply pre-emergent now if you haven't.`,alertKey:`p\
reem-spring-${f}`,active:!0}:{title:"Spring pre-emergent window closing",body:`Soil is ${T(d,0)}\xB0C. Pre-emergent applied\
 now will miss early germination; consider post-emergent control instead.`,alertKey:null,active:!1}}return s?d>21?{title:"\
Autumn window approaching",body:`Soil is ${T(d,0)}\xB0C. When it drops below 21\xB0C it's time for spring dead spot preventati\
ve fungicide and winter grass (Poa) pre-emergent.`,alertKey:null,active:!1}:d>=15?{title:"Autumn window open",body:`Soil\
 is ${T(d,0)}\xB0C (21\u219215\xB0C window). Apply spring dead spot preventative and winter grass pre-emergent now.`,alertKey:`\
autumn-${f}`,active:!0}:{title:"Autumn window closing",body:`Soil is ${T(d,0)}\xB0C. Couch is heading into dormancy.`,alertKey:null,
active:!1}:null}};function xt(e,t){if(e<0||t<=0)return 0;let n=t/1.3,r=1.8*n,o=2.5*n;return e<=n?Math.sin(Math.PI/2*Math.
sqrt(e/n)):e<=r?Math.cos(Math.PI/2*(e-n)/(r-n)):e<=o?-.2*Math.sin(Math.PI*(e-r)/(o-r)):0}var jt=31,Jt=20,Zt=(e,t=!1)=>Math.exp(t?-.5*((e-Jt)/5.5)**2:-.5*((e-jt)/7)**2)*100,Z=e=>e.tMax!=null&&e.tMin!=null?Zt((e.
tMax+e.tMin)/2,!!e.cool):null;function Dt(e){let t=String(e||"").trim(),n=/^~?\s*(\d+(?:\.\d+)?)\s*-\s*\d/.exec(t);return n||(n=/(\d+(?:\.\d+)?)\s*%\s*N\b/.
exec(t),n)||(n=/\bN\s*:?\s*(\d+(?:\.\d+)?)\s*%/.exec(t),n)?parseFloat(n[1]):(n=/^(\d+(?:\.\d+)?)\s*%?$/.exec(t),n?parseFloat(
n[1]):null)}function Vt(e,t,n){switch(t){case"g/m\xB2":return e*.1;case"kg/100 m\xB2":return e;case"kg total":return n>0?
e/n*100:null;case"mL/100 m\xB2":return e/1e3;case"L/100 m\xB2":return e;case"L total":return n>0?e/n*100:null;case"kg/ha":case"\
L/ha":return e/100;default:return null}}function Yt(e,t){let n=Dt(e.npk);if(n==null)return null;let r=Vt(e.rate,e.rateUnit,t);return r==null?null:r*n/100}function qt(e){
let t=ut(e.category).name;return t==="FERT_GRANULAR"||t==="FERT_LIQUID"}var A={GREEN:{id:"GREEN",label:"Good",rank:0,color:"#2E7D32"},AMBER:{id:"AMBER",label:"Marginal",rank:1,color:"#F9A825"},
RED:{id:"RED",label:"Poor",rank:2,color:"#D32F2F"},NONE:{id:"NONE",label:"No data",rank:-1,color:"#9E9E9E"}};function Qt(e,t){
let n=e*Math.atan(.151977*Math.sqrt(t+8.313659))+Math.atan(e+t)-Math.atan(t-1.676331)+.00391838*t**1.5*Math.atan(.023101*
t)-4.686035;return e-n}function Xt(e,t,n){let r=[],o=A.GREEN,a=(d,f)=>{r.push(f),d.rank>o.rank&&(o=d)},s=e.temp!=null&&e.
rh!=null?Qt(e.temp,e.rh):null,i=n.maxWindKmh;if(e.wind!=null){let d=e.wind;d>i?a(A.RED,`Wind ${Math.trunc(d)} km/h: drif\
t risk`):d>i*.75?a(A.AMBER,`Breezy (${Math.trunc(d)} km/h)`):d<3&&a(A.AMBER,"Near calm: possible inversion, spray can ha\
ng and drift")}e.gust!=null&&(e.gust>i*1.6?a(A.RED,`Gusts to ${Math.trunc(e.gust)} km/h`):e.gust>i*1.3&&a(A.AMBER,`Gusty\
 (to ${Math.trunc(e.gust)} km/h)`)),s!=null&&(s>10?a(A.RED,`Delta T ${s.toFixed(1)}: droplets evaporate fast`):s>8?a(A.AMBER,
`Delta T ${s.toFixed(1)}: getting dry, use coarser droplets`):s<2&&(e.wind??99)<6&&a(A.AMBER,`Delta T ${s.toFixed(1)} an\
d still air: inversion likely`));let u=e.rain||0,p=e.rainProb||0;return u>=.5||p>=60?a(A.RED,`Rain likely (${Math.trunc(
p)}%)`):p>=30&&a(A.AMBER,`Chance of rain ${Math.trunc(p)}%`),t.some(d=>(d.rain||0)>=1||(d.rainProb||0)>=50)&&a(A.AMBER,"\
Rain possible within 3 h after: may wash off"),e.temp!=null&&(e.temp>=35?a(A.RED,`${Math.trunc(e.temp)}\xB0C: too hot for l\
iquids`):e.temp>=30&&a(A.AMBER,`${Math.trunc(e.temp)}\xB0C: burn risk with liquid fertiliser`)),e.wind==null&&s==null&&e.
rainProb==null&&(o=A.NONE),{hour:e,time:e.time,deltaT:s,light:o,reasons:r}}function te(e,t,n=7,r){let o=e&&e.hourly||[];
if(!o.length)return[];let a=[...o].sort((p,d)=>p.time.localeCompare(d.time)),s=new Map(a.map((p,d)=>[p.time,d])),i=[],u=r.
slice(0,10);for(let p=0;p<n;p++){let d=y(u,p);for(let f of[!0,!1]){let l=f?t.amStartMin:t.pmStartMin,c=f?t.amEndMin:t.pmEndMin;
if(c<=l)continue;let h=[];for(let x=Math.floor(l/60);x<=Math.floor((c-1)/60);x++){let E=`${d}T${String(x).padStart(2,"0")}\
:00`,D=s.get(E);D!=null&&h.push(Xt(a[D],a.slice(Math.min(D+1,a.length),Math.min(D+4,a.length)),t))}let M=h.filter(x=>x.light!==
A.NONE),$=M.length?M.reduce((x,E)=>E.light.rank>x.rank?E.light:x,A.GREEN):A.NONE,m=`${y(d,Math.floor(c/1440))}T${String(
Math.floor(c/60)%24).padStart(2,"0")}:${String(c%60).padStart(2,"0")}`,g=[...new Set(M.flatMap(x=>x.reasons))],S=h.map(x=>x.
hour.wind).filter(x=>x!=null),b=h.map(x=>x.hour.gust).filter(x=>x!=null);i.push({date:d,morning:f,startMin:l,endMin:c,light:$,
hours:h,reasons:g,passed:m<r,maxWind:S.length?Math.max(...S):null,maxGust:b.length?Math.max(...b):null,label:`${ft(l)}\u2013${ft(
c)}`})}}return i}var ee=e=>e.find(t=>!t.passed&&t.light===A.GREEN)||null,j={couch:{grass:"Couch",minMm:20,maxMm:30,defaultMm:25,
maxRate:4.5},buffalo:{grass:"Buffalo",minMm:35,maxMm:50,defaultMm:40,maxRate:4},zoysia:{grass:"Zoysia",minMm:25,maxMm:40,
defaultMm:30,maxRate:3},kikuyu:{grass:"Kikuyu",minMm:30,maxMm:40,defaultMm:35,maxRate:6},rye:{grass:"Ryegrass",minMm:40,
maxMm:50,defaultMm:45,maxRate:4},kbg:{grass:"Kentucky blue",minMm:45,maxMm:65,defaultMm:50,maxRate:3.5},fescue:{grass:"T\
all fescue",minMm:50,maxMm:75,defaultMm:60,maxRate:4.5},bent:{grass:"Bentgrass",minMm:10,maxMm:20,defaultMm:15,maxRate:3}};function $t(e){let t=ct(e.modelPreset).id;if(t.startsWith("couch_"))return j.couch;let n={buffalo_220:"buffalo",zoysia_220:"\
zoysia",kikuyu_220:"kikuyu",rye_200:"rye",kbg_200:"kbg",fescue_200:"fescue",bent_200:"bent"}[t];return n?j[n]:st(e)?j.rye:
j.couch}function ne(e,t){let n=Q(e),r=n?Mt(e.settings,t):e.settings;return n&&t.mowHeightMm>0?t.mowHeightMm:(!n||!t.modelPreset)&&
e.settings.mowHeightMm>0?e.settings.mowHeightMm:$t(r).defaultMm}function re(e,t,n){let r=e.forSettings(t.settings),o=t.settings,a=$t(o),s=t.primo.map(w=>w.date).sort(),i=r.today,u=(w,N)=>{
let v=null;for(let I of s)I<=w&&(v=I);let k=v?r.gddBetween(v,y(w,-1)):null,Lt=new Set(s),dt=[];for(let I=0,W=w;I<N;I++,W=
y(W,1)){Lt.has(W)&&(k=0);let tt=r.day(W);k!=null&&(k+=tt.gdd);let It=k==null?1:1-.5*xt(k,o.reapplyGdd);dt.push([tt,a.maxRate*
((Z(tt)??0)/100)*It])}return dt},p=u(i,7),d=p.reduce((w,N)=>w+N[1],0)/p.length,f=d<.4?null:n*.5/d,l=r.cool?30:35,c=p.map(
w=>Z(w[0])).filter(w=>w!=null),h=p.filter(([w])=>w.src!==C.NORMAL&&(w.tMax??0)>=l).length>=2?"HEAT":p.some(([w])=>w.src!==
C.NORMAL&&(w.tMin??99)<=0)?"FROST":c.length&&c.reduce((w,N)=>w+N,0)/c.length<20?"COLD":"NONE",M=h==="NONE"?null:Math.round(
n*1.2),$=U(t.mows),m={profile:a,targetMm:n,last:$,heightNowMm:null,mowAtMm:null,next:null,nextSrc:null,intervalDays:f,stress:h,
raiseToMm:M};if(!$||!r.hasWeather)return m;let g=$.heightMm,S=g*1.5,b=y($.date,1),x=Math.max(0,F(b,i)+1)+60,E=0,D=g,_=null,
R=null;for(let[w,N]of u(b,x))if(E+=N,w.date<=i&&(D=g+E),_==null&&g+E>=S&&(_=w.date,R=w.src),_!=null&&w.date>i)break;return{
...m,heightNowMm:D,mowAtMm:S,next:_,nextSrc:R}}var oe=(e,t)=>e.next!=null&&e.next<=t;function St(e,t,n){let r=e.settings,o=n.slice(0,10),a=new lt(t,r,o),s=[],i=new Set,u=(l,c,h)=>{i.has(l)||(i.add(l),s.push(
{key:l,title:c,body:h}))},p=!1,d=!1,f=Q(e);for(let l of q(e)){let c=Wt(e,l),h=f?`${l.name}: `:"",M=m=>f&&m===O?"":f?`-z${l.
id}`:"";if(r.primoNotify){let m=a.cycle(c);if(m.last){let g=Math.trunc(m.fraction*100),S=m.predicted?G.pretty(m.predicted):
"soon";m.fraction>=1?u(`primo-due-${m.last.id}${M(m.last.zoneId??0)}`,`${h}Time to reapply PGR`,`${Math.trunc(m.gddSince)}\
 of ${Math.trunc(m.threshold)} GDD since ${G.pretty(m.last.date)}. Reapply now to avoid rebound growth.`):g>=r.warnPercent&&
u(`primo-warn-${m.last.id}${M(m.last.zoneId??0)}`,`${h}PGR reapply coming up`,`${g}% of the interval used (${Math.trunc(
m.gddSince)}/${Math.trunc(m.threshold)} GDD). Predicted reapply: ${S}.`),m.predicted&&m.predicted<=y(o,3)&&(p=!0)}}let $=a.
activeDues(c);if($.some(m=>m.entry.form===Bt.LIQUID&&m.date&&m.date<=y(o,3))&&(d=!0),r.inputNotify)for(let m of $)m.date&&
m.date<=o&&u(`input-${m.entry.id}${M(m.entry.zoneId??0)}`,`${h}${m.entry.product} is due again`,`Last applied ${G.pretty(
m.entry.date)} at ${T(m.entry.rate)} ${m.entry.rateUnit}. ${m.basis}.`);if(r.mowReminderSmart){let m=re(a,c,ne(e,l));m.last&&
oe(m,o)&&u(`mow-smart-${m.last.id}${M(m.last.zoneId??0)}`,`${h}Time to mow`,`The grass is about ${Math.round(m.heightNowMm)}\
 mm. Mow back to ${T(m.raiseToMm??m.targetMm)} mm, taking off no more than a third.`)}else if(r.mowReminderDays>0){let m=U(
c.mows);if(m){let g=F(m.date,o);g>=r.mowReminderDays&&u(`mow-${m.id}${M(m.zoneId??0)}`,`${h}Time to mow`,`It's been ${g}\
 days since you mowed at ${T(m.heightMm)} mm.`)}}}if(r.inputNotify)for(let l of de(a,e))u(l.key,l.title,l.body);if(r.weatherAlerts&&
a.hasWeather){let l=a.day(y(o,1));l.src!==C.NORMAL&&(l.tMin!=null&&l.tMin<=1&&u(`frost-${l.date}`,"Frost likely tomorrow",
`Forecast low of ${Math.trunc(l.tMin)}\xB0C. Keep foot and mower traffic off frosted turf until it thaws.`),l.tMax!=null&&
l.tMax>=38&&u(`heat-${l.date}`,"Heat stress day tomorrow",`Forecast high of ${Math.trunc(l.tMax)}\xB0C. Check irrigation an\
