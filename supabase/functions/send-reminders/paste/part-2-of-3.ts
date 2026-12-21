// Turf Pilot send-reminders, PART 2 of 3. Paste parts 1, 2 and 3 one after another.
if(c!==this)return c.projection(t,n)}let r=t.settings,o=U(t.primo),a=o?this.gddBetween(o.date,w(this.today,-1)):0,l=[];for(let c of this.
range(this.today,w(this.today,n))){a>=r.reapplyGdd&&l.length===0&&(a=0),a+=c.gdd;let h=r.reapplyGdd>0&&a>=r.reapplyGdd;l.
push({date:c.date,cum:a,src:c.src,reapply:h}),h&&(a=0)}return l}history(t,n,r){{let h=this.forSettings(t.settings);if(h!==
this)return h.history(t,n,r)}let o=t.primo.map(h=>h.date).sort(),a=null;for(let h of o)h<=n&&(a=h);let l=a?this.gddBetween(
a,w(n,-1)):null,c=new Set(o);return this.range(n,r).map(h=>(c.has(h.date)&&(l=0),l!=null&&(l+=h.gdd),[h,l]))}due(t){let n=t.
date,r=at(n,this.today);if(t.reminderMode===tt.MANUAL)return t.intervalDays>0?{entry:t,date:w(n,t.intervalDays),progress:r/
t.intervalDays,basis:`Every ${t.intervalDays} days`}:null;if(t.reminderMode===tt.AUTO){let o=wt(t.category),a=t.intervalDays>
0?t.intervalDays:o.autoMaxDays,l=w(n,a);if(o.autoGdd>0&&this.hasWeather){let c=this.gddBetween(n,this.today),h=this.dateReaching(
n,o.autoGdd),p=!h||h.date>l?l:h.date;return{entry:t,date:p,progress:Math.max(c/o.autoGdd,r/a),basis:`Auto: ${Math.trunc(
c)} of ${o.autoGdd} GDD (max ${a} days)`}}return{entry:t,date:l,progress:r/a,basis:`Auto: every ${a} days`}}return null}activeDues(t){
let n=new Map;for(let r of t.inputs){let o=(r.product||"").trim().toLowerCase(),a=n.get(o);(!a||r.date>a.date)&&n.set(o,
r)}return[...n.values()].filter(r=>r.reminderMode!==tt.NONE&&!r.reminderDone).map(r=>this.due(r)).filter(Boolean).sort((r,o)=>(r.
date||"9").localeCompare(o.date||"9"))}regulationOutlook(t,n){{let p=this.forSettings(t.settings);if(p!==this)return p.regulationOutlook(
t,n)}let r=t.settings,o=this.projection(t,n),a=U(t.primo),l=this.range(this.today,w(this.today,n)),c=[];if(a){let p=this.
gddBetween(a.date,w(this.today,-1));c.push(-p),p>=r.reapplyGdd&&c.push(0)}let h=0;return l.map((p,d)=>{h+=p.gdd;let m=c.
length?Math.max(...c.map(s=>bt(h-s,r.reapplyGdd))):0;return o[d]&&o[d].reapply&&c.push(h),[p,m*100]})}avgDailyGdd(t){let n=this.
range(w(this.today,-t),w(this.today,-1));return n.length?n.reduce((r,o)=>r+o.gdd,0)/n.length:0}avgGp(t){let n=this.range(
w(this.today,-t),w(this.today,-1)).map(j).filter(r=>r!=null);return n.length?n.reduce((r,o)=>r+o,0)/n.length:0}nBudget(t){
let n=t.settings,r=+this.today.slice(0,4),o=Math.min(12,Math.max(1,n.nSeasonStartMonth)),a=`${r}-${String(o).padStart(2,
"0")}-01`;a>this.today&&(a=`${r-1}-${String(o).padStart(2,"0")}-01`);let l=w(`${+a.slice(0,4)+1}${a.slice(4)}`,-1),c=t.inputs.
filter(y=>y.date>=a&&y.date<=this.today),h=y=>t.allAreas?mt(t,y.zoneId??0)/rt(t):1,p=c.reduce((y,A)=>{let b=mt(t,A.zoneId??
0);return y+(jt(A,b)||0)*h(A)},0),d=c.filter(y=>Jt(y)&&xt(y.npk)==null).length,m=n.nTargetKgPer100m2>0?n.nTargetKgPer100m2:
Ut,s=y=>y.reduce((A,b)=>A+(j(b)||0),0),i=s(this.range(a,this.today)),f=s(this.range(w(this.today,1),l)),M=i+f>0?i/(i+f):
0,S=m*M,u=p>m?"Over the yearly target":p<S-.15*m?"Behind pace":p>S+.15*m?"Ahead of pace":"On track";return{seasonStart:a,
applied:p,target:m,defaultTarget:!(n.nTargetKgPer100m2>0),expectedByNow:S,missingNpk:d,fraction:m>0?p/m:0,status:u}}soilTiming(t){
let n=t<0,r=+this.today.slice(5,7),o=(s,i)=>r>=s&&r<=i,a=n?o(7,11):o(1,5),l=n?o(2,5):o(8,11),c=this.range(w(this.today,-60),
w(this.today,14)).filter(s=>s.soil!=null);if(c.length<5)return null;let h=s=>{let i=c.slice(Math.max(0,s-4),s+1);return i.
reduce((f,M)=>f+M.soil,0)/i.length},p=-1;if(c.forEach((s,i)=>{s.date<=this.today&&(p=i)}),p<0)return null;let d=h(p),m=this.
today.slice(0,4);if(a){let s=null;for(let i=4;i<c.length;i++)if(h(i)>=13){s=i;break}return s==null?{title:"Spring pre-em\
ergent",body:`Soil is ${R(d,0)}\xB0C (5-day avg). Summer grass starts germinating once soil holds above 13\xB0C, so get pre-em\
ergent down before then.`,alertKey:null,active:!1}:c[s].date>this.today?{title:"Spring pre-emergent: apply soon",body:`S\
oil is forecast to reach a 13\xB0C average around ${L.pretty(c[s].date)}. Apply summer grass pre-emergent in the next fe\
w days.`,alertKey:`preem-spring-${m}`,active:!0}:d<18?{title:"Spring pre-emergent window open",body:`Soil has averaged a\
bove 13\xB0C since ${L.dmy(c[s].date)}. Summer grass is germinating: apply pre-emergent now if you haven't.`,alertKey:`p\
reem-spring-${m}`,active:!0}:{title:"Spring pre-emergent window closing",body:`Soil is ${R(d,0)}\xB0C. Pre-emergent applied\
 now will miss early germination; consider post-emergent control instead.`,alertKey:null,active:!1}}return l?d>21?{title:"\
Autumn window approaching",body:`Soil is ${R(d,0)}\xB0C. When it drops below 21\xB0C it's time for spring dead spot preventati\
ve fungicide and winter grass (Poa) pre-emergent.`,alertKey:null,active:!1}:d>=15?{title:"Autumn window open",body:`Soil\
 is ${R(d,0)}\xB0C (21\u219215\xB0C window). Apply spring dead spot preventative and winter grass pre-emergent now.`,alertKey:`\
autumn-${m}`,active:!0}:{title:"Autumn window closing",body:`Soil is ${R(d,0)}\xB0C. Couch is heading into dormancy.`,alertKey:null,
active:!1}:null}};function bt(e,t){if(e<0||t<=0)return 0;let n=t/1.3,r=1.8*n,o=2.5*n;return e<=n?Math.sin(Math.PI/2*Math.
sqrt(e/n)):e<=r?Math.cos(Math.PI/2*(e-n)/(r-n)):e<=o?-.2*Math.sin(Math.PI*(e-r)/(o-r)):0}var Kt=31,zt=20,Ht=(e,t=!1)=>Math.exp(t?-.5*((e-zt)/5.5)**2:-.5*((e-Kt)/7)**2)*100,j=e=>e.tMax!=null&&e.tMin!=null?Ht((e.
tMax+e.tMin)/2,!!e.cool):null;function xt(e){let t=String(e||"").trim(),n=/^~?\s*(\d+(?:\.\d+)?)\s*-\s*\d/.exec(t);return n||(n=/(\d+(?:\.\d+)?)\s*%\s*N\b/.
exec(t),n)||(n=/\bN\s*:?\s*(\d+(?:\.\d+)?)\s*%/.exec(t),n)?parseFloat(n[1]):(n=/^(\d+(?:\.\d+)?)\s*%?$/.exec(t),n?parseFloat(
n[1]):null)}function Wt(e,t,n){switch(t){case"g/m\xB2":return e*.1;case"kg/100 m\xB2":return e;case"kg total":return n>0?
e/n*100:null;case"mL/100 m\xB2":return e/1e3;case"L/100 m\xB2":return e;case"L total":return n>0?e/n*100:null;case"kg/ha":case"\
L/ha":return e/100;default:return null}}function jt(e,t){let n=xt(e.npk);if(n==null)return null;let r=Wt(e.rate,e.rateUnit,t);return r==null?null:r*n/100}function Jt(e){
let t=wt(e.category).name;return t==="FERT_GRANULAR"||t==="FERT_LIQUID"}var _={GREEN:{id:"GREEN",label:"Good",rank:0,color:"#2E7D32"},AMBER:{id:"AMBER",label:"Marginal",rank:1,color:"#F9A825"},
RED:{id:"RED",label:"Poor",rank:2,color:"#D32F2F"},NONE:{id:"NONE",label:"No data",rank:-1,color:"#9E9E9E"}};function Zt(e,t){
let n=e*Math.atan(.151977*Math.sqrt(t+8.313659))+Math.atan(e+t)-Math.atan(t-1.676331)+.00391838*t**1.5*Math.atan(.023101*
t)-4.686035;return e-n}function Vt(e,t,n){let r=[],o=_.GREEN,a=(d,m)=>{r.push(m),d.rank>o.rank&&(o=d)},l=e.temp!=null&&e.
rh!=null?Zt(e.temp,e.rh):null,c=n.maxWindKmh;if(e.wind!=null){let d=e.wind;d>c?a(_.RED,`Wind ${Math.trunc(d)} km/h: drif\
t risk`):d>c*.75?a(_.AMBER,`Breezy (${Math.trunc(d)} km/h)`):d<3&&a(_.AMBER,"Near calm: possible inversion, spray can ha\
ng and drift")}e.gust!=null&&(e.gust>c*1.6?a(_.RED,`Gusts to ${Math.trunc(e.gust)} km/h`):e.gust>c*1.3&&a(_.AMBER,`Gusty\
 (to ${Math.trunc(e.gust)} km/h)`)),l!=null&&(l>10?a(_.RED,`Delta T ${l.toFixed(1)}: droplets evaporate fast`):l>8?a(_.AMBER,
`Delta T ${l.toFixed(1)}: getting dry, use coarser droplets`):l<2&&(e.wind??99)<6&&a(_.AMBER,`Delta T ${l.toFixed(1)} an\
d still air: inversion likely`));let h=e.rain||0,p=e.rainProb||0;return h>=.5||p>=60?a(_.RED,`Rain likely (${Math.trunc(
p)}%)`):p>=30&&a(_.AMBER,`Chance of rain ${Math.trunc(p)}%`),t.some(d=>(d.rain||0)>=1||(d.rainProb||0)>=50)&&a(_.AMBER,"\
Rain possible within 3 h after: may wash off"),e.temp!=null&&(e.temp>=35?a(_.RED,`${Math.trunc(e.temp)}\xB0C: too hot for l\
iquids`):e.temp>=30&&a(_.AMBER,`${Math.trunc(e.temp)}\xB0C: burn risk with liquid fertiliser`)),e.wind==null&&l==null&&e.
rainProb==null&&(o=_.NONE),{hour:e,time:e.time,deltaT:l,light:o,reasons:r}}function Yt(e,t,n=7,r){let o=e&&e.hourly||[];
if(!o.length)return[];let a=[...o].sort((p,d)=>p.time.localeCompare(d.time)),l=new Map(a.map((p,d)=>[p.time,d])),c=[],h=r.
slice(0,10);for(let p=0;p<n;p++){let d=w(h,p);for(let m of[!0,!1]){let s=m?t.amStartMin:t.pmStartMin,i=m?t.amEndMin:t.pmEndMin;
if(i<=s)continue;let f=[];for(let x=Math.floor(s/60);x<=Math.floor((i-1)/60);x++){let E=`${d}T${String(x).padStart(2,"0")}\
:00`,D=l.get(E);D!=null&&f.push(Vt(a[D],a.slice(Math.min(D+1,a.length),Math.min(D+4,a.length)),t))}let M=f.filter(x=>x.light!==
_.NONE),S=M.length?M.reduce((x,E)=>E.light.rank>x.rank?E.light:x,_.GREEN):_.NONE,u=`${w(d,Math.floor(i/1440))}T${String(
Math.floor(i/60)%24).padStart(2,"0")}:${String(i%60).padStart(2,"0")}`,y=[...new Set(M.flatMap(x=>x.reasons))],A=f.map(x=>x.
hour.wind).filter(x=>x!=null),b=f.map(x=>x.hour.gust).filter(x=>x!=null);c.push({date:d,morning:m,startMin:s,endMin:i,light:S,
hours:f,reasons:y,passed:u<r,maxWind:A.length?Math.max(...A):null,maxGust:b.length?Math.max(...b):null,label:`${ht(s)}\u2013${ht(
i)}`})}}return c}var qt=e=>e.find(t=>!t.passed&&t.light===_.GREEN)||null,H={couch:{grass:"Couch",minMm:20,maxMm:30,defaultMm:25,
maxRate:4.5},buffalo:{grass:"Buffalo",minMm:35,maxMm:50,defaultMm:40,maxRate:4},zoysia:{grass:"Zoysia",minMm:25,maxMm:40,
defaultMm:30,maxRate:3},kikuyu:{grass:"Kikuyu",minMm:30,maxMm:40,defaultMm:35,maxRate:6},rye:{grass:"Ryegrass",minMm:40,
maxMm:50,defaultMm:45,maxRate:4},kbg:{grass:"Kentucky blue",minMm:45,maxMm:65,defaultMm:50,maxRate:3.5},fescue:{grass:"T\
all fescue",minMm:50,maxMm:75,defaultMm:60,maxRate:4.5},bent:{grass:"Bentgrass",minMm:10,maxMm:20,defaultMm:15,maxRate:3}};function Dt(e){let t=it(e.modelPreset).id;if(t.startsWith("couch_"))return H.couch;let n={buffalo_220:"buffalo",zoysia_220:"\
zoysia",kikuyu_220:"kikuyu",rye_200:"rye",kbg_200:"kbg",fescue_200:"fescue",bent_200:"bent"}[t];return n?H[n]:nt(e)?H.rye:
H.couch}function Qt(e,t){let n=ct(e),r=n?gt(e.settings,t):e.settings;return n&&t.mowHeightMm>0?t.mowHeightMm:(!n||!t.modelPreset)&&
e.settings.mowHeightMm>0?e.settings.mowHeightMm:Dt(r).defaultMm}function Xt(e,t,n){let r=e.forSettings(t.settings),o=t.settings,a=Dt(o),l=t.primo.map(g=>g.date).sort(),c=r.today,h=(g,N)=>{
let G=null;for(let P of l)P<=g&&(G=P);let k=G?r.gddBetween(G,w(g,-1)):null,Gt=new Set(l),ut=[];for(let P=0,K=g;P<N;P++,K=
w(K,1)){Gt.has(K)&&(k=0);let Y=r.day(K);k!=null&&(k+=Y.gdd);let Ot=k==null?1:1-.5*bt(k,o.reapplyGdd);ut.push([Y,a.maxRate*
((j(Y)??0)/100)*Ot])}return ut},p=h(c,7),d=p.reduce((g,N)=>g+N[1],0)/p.length,m=d<.4?null:n*.5/d,s=r.cool?30:35,i=p.map(
g=>j(g[0])).filter(g=>g!=null),f=p.filter(([g])=>g.src!==C.NORMAL&&(g.tMax??0)>=s).length>=2?"HEAT":p.some(([g])=>g.src!==
C.NORMAL&&(g.tMin??99)<=0)?"FROST":i.length&&i.reduce((g,N)=>g+N,0)/i.length<20?"COLD":"NONE",M=f==="NONE"?null:Math.round(
n*1.2),S=U(t.mows),u={profile:a,targetMm:n,last:S,heightNowMm:null,mowAtMm:null,next:null,nextSrc:null,intervalDays:m,stress:f,
raiseToMm:M};if(!S||!r.hasWeather)return u;let y=S.heightMm,A=y*1.5,b=w(S.date,1),x=Math.max(0,at(b,c)+1)+60,E=0,D=y,$=null,
T=null;for(let[g,N]of h(b,x))if(E+=N,g.date<=c&&(D=y+E),$==null&&y+E>=A&&($=g.date,T=g.src),$!=null&&g.date>c)break;return{
...u,heightNowMm:D,mowAtMm:A,next:$,nextSrc:T}}var te=(e,t)=>e.next!=null&&e.next<=t;function St(e,t,n){let r=e.settings,o=n.slice(0,10),a=new ot(t,r,o),l=[],c=new Set,h=(s,i,f)=>{c.has(s)||(c.add(s),l.push(
{key:s,title:i,body:f}))},p=!1,d=!1,m=ct(e);for(let s of lt(e)){let i=It(e,s),f=m?`${s.name}: `:"",M=u=>m&&u===st?"":m?`\
