// Turf Pilot send-reminders, PART 2 of 3. Paste parts 1, 2 and 3 one after another.
Autumn window approaching",body:`Soil is ${_(c,0)}\xB0C. When it drops below 21\xB0C it's time for spring dead spot preventati\
ve fungicide and winter grass (Poa) pre-emergent.`,alertKey:null,active:!1}:c>=15?{title:"Autumn window open",body:`Soil\
 is ${_(c,0)}\xB0C (21\u219215\xB0C window). Apply spring dead spot preventative and winter grass pre-emergent now.`,alertKey:`\
autumn-${f}`,active:!0}:{title:"Autumn window closing",body:`Soil is ${_(c,0)}\xB0C. Couch is heading into dormancy.`,alertKey:null,
active:!1}:null}};function Nt(e,t){if(e<0||t<=0)return 0;let n=t/1.3,o=1.8*n,r=2.5*n;return e<=n?Math.sin(Math.PI/2*Math.
sqrt(e/n)):e<=o?Math.cos(Math.PI/2*(e-n)/(o-n)):e<=r?-.2*Math.sin(Math.PI*(e-o)/(r-o)):0}var ee=31,ne=20,oe=(e,t=!1)=>Math.exp(t?-.5*((e-ne)/5.5)**2:-.5*((e-ee)/7)**2)*100,lt=e=>e.tMax!=null&&e.tMin!=null?oe((e.
tMax+e.tMin)/2,!!e.cool):null;function vt(e){let t=String(e||"").trim(),n=/^~?\s*(\d+(?:\.\d+)?)\s*-\s*\d/.exec(t);return n||(n=/(\d+(?:\.\d+)?)\s*%\s*N\b/.
exec(t),n)||(n=/\bN\s*:?\s*(\d+(?:\.\d+)?)\s*%/.exec(t),n)?parseFloat(n[1]):(n=/^(\d+(?:\.\d+)?)\s*%?$/.exec(t),n?parseFloat(
n[1]):null)}function re(e,t,n){switch(t){case"g/m\xB2":return e*.1;case"kg/100 m\xB2":return e;case"kg total":return n>0?
e/n*100:null;case"mL/100 m\xB2":return e/1e3;case"L/100 m\xB2":return e;case"L total":return n>0?e/n*100:null;case"kg/ha":case"\
L/ha":return e/100;default:return null}}function ae(e,t){let n=vt(e.npk);if(n==null)return null;let o=re(e.rate,e.rateUnit,t);return o==null?null:o*n/100}function se(e){
let t=dt(e.category).name;return t==="FERT_GRANULAR"||t==="FERT_LIQUID"}var S={GREEN:{id:"GREEN",label:"Good",rank:0,color:"#2E7D32"},AMBER:{id:"AMBER",label:"Marginal",rank:1,color:"#F9A825"},
RED:{id:"RED",label:"Poor",rank:2,color:"#D32F2F"},NONE:{id:"NONE",label:"No data",rank:-1,color:"#9E9E9E"}};function ie(e,t){
let n=e*Math.atan(.151977*Math.sqrt(t+8.313659))+Math.atan(e+t)-Math.atan(t-1.676331)+.00391838*t**1.5*Math.atan(.023101*
t)-4.686035;return e-n}function le(e,t,n){let o=[],r=S.GREEN,a=(c,f)=>{o.push(f),c.rank>r.rank&&(r=c)},i=e.temp!=null&&e.
rh!=null?ie(e.temp,e.rh):null,s=n.maxWindKmh;if(e.wind!=null){let c=e.wind;c>s?a(S.RED,`Wind ${Math.trunc(c)} km/h: drif\
t risk`):c>s*.75?a(S.AMBER,`Breezy (${Math.trunc(c)} km/h)`):c<3&&a(S.AMBER,"Near calm: possible inversion, spray can ha\
ng and drift")}e.gust!=null&&(e.gust>s*1.6?a(S.RED,`Gusts to ${Math.trunc(e.gust)} km/h`):e.gust>s*1.3&&a(S.AMBER,`Gusty\
 (to ${Math.trunc(e.gust)} km/h)`)),i!=null&&(i>10?a(S.RED,`Delta T ${i.toFixed(1)}: droplets evaporate fast`):i>8?a(S.AMBER,
`Delta T ${i.toFixed(1)}: getting dry, use coarser droplets`):i<2&&(e.wind??99)<6&&a(S.AMBER,`Delta T ${i.toFixed(1)} an\
d still air: inversion likely`));let u=e.rain||0,d=e.rainProb||0;return u>=.5||d>=60?a(S.RED,`Rain likely (${Math.trunc(
d)}%)`):d>=30&&a(S.AMBER,`Chance of rain ${Math.trunc(d)}%`),t.some(c=>(c.rain||0)>=1||(c.rainProb||0)>=50)&&a(S.AMBER,"\
Rain possible within 3 h after: may wash off"),e.temp!=null&&(e.temp>=35?a(S.RED,`${Math.trunc(e.temp)}\xB0C: too hot for l\
iquids`):e.temp>=30&&a(S.AMBER,`${Math.trunc(e.temp)}\xB0C: burn risk with liquid fertiliser`)),e.wind==null&&i==null&&e.
rainProb==null&&(r=S.NONE),{hour:e,time:e.time,deltaT:i,light:r,reasons:o}}function ce(e,t,n=7,o){let r=e&&e.hourly||[];
if(!r.length)return[];let a=[...r].sort((d,c)=>d.time.localeCompare(c.time)),i=new Map(a.map((d,c)=>[d.time,c])),s=[],u=o.
slice(0,10);for(let d=0;d<n;d++){let c=y(u,d);for(let f of[!0,!1]){let m=f?t.amStartMin:t.pmStartMin,h=f?t.amEndMin:t.pmEndMin;
if(h<=m)continue;let l=[];for(let D=Math.floor(m/60);D<=Math.floor((h-1)/60);D++){let E=`${c}T${String(D).padStart(2,"0")}\
:00`,C=i.get(E);C!=null&&l.push(le(a[C],a.slice(Math.min(C+1,a.length),Math.min(C+4,a.length)),t))}let g=l.filter(D=>D.light!==
S.NONE),x=g.length?g.reduce((D,E)=>E.light.rank>D.rank?E.light:D,S.GREEN):S.NONE,b=`${y(c,Math.floor(h/1440))}T${String(
Math.floor(h/60)%24).padStart(2,"0")}:${String(h%60).padStart(2,"0")}`,w=[...new Set(g.flatMap(D=>D.reasons))],p=l.map(D=>D.
hour.wind).filter(D=>D!=null),M=l.map(D=>D.hour.gust).filter(D=>D!=null);s.push({date:c,morning:f,startMin:m,endMin:h,light:x,
hours:l,reasons:w,passed:b<o,maxWind:p.length?Math.max(...p):null,maxGust:M.length?Math.max(...M):null,label:`${At(m)}\u2013${At(
h)}`})}}return s}var ue=e=>e.find(t=>!t.passed&&t.light===S.GREEN)||null,O={PGR:{id:"PGR",label:"PGR",frost:!0,key:"pgrH\
eatC"},HERBICIDE:{id:"HERBICIDE",label:"herbicide",frost:!0,key:"herbHeatC"},LIQUID:{id:"LIQUID",label:"liquid fertilise\
r",frost:!0,key:"liquidHeatC"},GRANULAR:{id:"GRANULAR",label:"granular fertiliser",frost:!1,key:"granularHeatC"}},Et=[O.
PGR,O.HERBICIDE,O.LIQUID,O.GRANULAR],G={AFTER_DAYS:2,COOL_OFFSET:4,heatLimit:(e,t,n)=>(t[e.key]??I[e.key])-(n?4:0),rate(e,t,n,o,r){
let a=Et.filter(u=>t!=null&&t>=G.heatLimit(u,o,r)),i=n!=null&&n<=(o.frostC??I.frostC),s=Et.filter(u=>a.includes(u)||i&&u.
frost);return s.length?{date:e,tMax:t,tMin:n,heat:a.length>0,frost:i,holds:s}:null},forecast(e,t,n=14){if(!e.hasWeather)
return[];let o=e.forSettings(t);if(!o.forecastEnd)return[];let r=o.forecastEnd<y(o.today,n-1)?o.forecastEnd:y(o.today,n-
1);return r<o.today?[]:o.range(o.today,r).filter(a=>a.src!==T.NORMAL).map(a=>G.rate(a.date,a.tMax,a.tMin,t,o.cool)).filter(
Boolean)},clash:(e,t,n)=>n.find(o=>o.holds.includes(e)&&o.date>=t&&o.date<=y(t,G.AFTER_DAYS))||null,nextClear(e,t,n,o){if(!o)
return null;for(let r=t;r<=o;r=y(r,1))if(!G.clash(e,r,n))return r;return null},holdOf(e,t){let n=dt(e).name;return n==="\
POST_EM"?O.HERBICIDE:n==="IRON"||n==="FERT_LIQUID"?O.LIQUID:n==="FERT_GRANULAR"?t===Tt.LIQUID?O.LIQUID:O.GRANULAR:null},
list(e){let t=e.map(n=>n.label);return t.length<=1?t.join(""):t.slice(0,-1).join(", ")+" and "+t[t.length-1]},why(e){let t=[];
return e.heat&&e.tMax!=null&&t.push(`${Math.round(e.tMax)}\xB0C high`),e.frost&&e.tMin!=null&&t.push(`${Math.round(e.tMin)}\
\xB0C low (frost)`),t.join(", ")},clashes(e,t,n){if(!n.length)return[];let o=e.forSettings(t.settings),r=o.today,a=y(r,13),
i=o.forecastEnd?y(o.forecastEnd,-G.AFTER_DAYS):null,s=[],u=(c,f,m)=>{if(!m||m>a)return;let h=m<r?r:m,l=G.clash(c,h,n);l&&
s.push({hold:c,what:f,due:h,day:l,nextClear:G.nextClear(c,h,n,i)})},d=o.cycle(t);d.last&&u(O.PGR,"PGR",d.predicted);for(let c of o.
activeDues(t)){let f=G.holdOf(c.entry.category,c.entry.form);f&&u(f,c.entry.product,c.date)}return s.sort((c,f)=>c.due<f.
due?-1:c.due>f.due?1:0)}},k={LOW:{id:"LOW",label:"Low",rank:0,color:"#2E7D32"},MODERATE:{id:"MODERATE",label:"Moderate",
rank:1,color:"#F9A825"},HIGH:{id:"HIGH",label:"High",rank:2,color:"#D32F2F"},NONE:{id:"NONE",label:"No data",rank:-1,color:"\
#9E9E9E"}},de=20,he=[{id:"dollar",name:"Dollar spot",grass:"all",about:"Small straw-coloured spots the size of a coin th\
at can join into larger patches, with cobweb-like growth on dewy mornings.",source:"Smith-Kerns model (Smith et al. 2018\
, PLoS ONE): the chance of dollar spot from the 5-day average humidity and air temperature, used when that temperature i\
s 10\u201335\xB0C. High at your alert level (20% is the published action threshold), moderate from half of it. It was built on b\
entgrass, so on couch and other warm-season grass treat it as a guide.",todo:["Consider a preventive fungicide labelled \
for dollar spot before the risk peaks (check the label).","Keep the lawn fed: dollar spot is worse on nitrogen-hungry tu\
rf.","Water early in the morning, not at night, and knock the dew off (mow or drag a hose)."]},{id:"pythium",name:"Pythi\
um blight",grass:"all",about:"Greasy, dark patches that spread fast in hot, humid weather, often along drainage lines or\
 mower tracks.",source:"Nutter, Cole & Schein (1983) weather rule: a high of 30\xB0C or more, a low of 20\xB0C or more and 14+\
 hours above 90% humidity is high risk. Moderate is close to it (28\xB0C, 18\xB0C and 10 hours). Most common on ryegrass, bent\
grass and greens, less so on couch.",todo:["Water early in the morning only, and only as much as needed.","Hold off nitr\
ogen during the hot, humid spell.","Mow when the grass is dry so the mower doesn't spread it.","On valuable areas, consi\
der a preventive Pythium fungicide (check the label)."]},{id:"largepatch",name:"Large patch",grass:"warm",about:"Rhizoct\
onia on couch, buffalo, zoysia and kikuyu: orange-edged rings that can be metres wide, mostly in autumn and spring.",source:"\
Large patch (Rhizoctonia solani AG2-2 LP) is active when the soil at 6 cm is 10\u201321\xB0C and the turf stays wet. High when t\
he 3-day soil average is in that range and the last two days were wet (10+ hours above 90% humidity or 5+ mm rain), mode\
rate with one wet day or 6+ humid hours.",todo:["Water only when needed and early in the morning, so the turf doesn't st\
ay wet for long.","Avoid nitrogen in autumn as the soil cools through 20\xB0C.","Consider a preventive fungicide labelle\
d for large patch in autumn, before the soil drops below 21\xB0C (check the label).","Improve drainage and reduce thatch\
 in problem spots."]},{id:"brownpatch",name:"Brown patch",grass:"cool",about:"Rhizoctonia on ryegrass, fescue, bluegrass\
 and bentgrass: brown circular patches with a smoky ring on humid summer mornings.",source:"Brown patch (Rhizoctonia sol\
ani) needs warm, humid nights. High when the low is 20\xB0C or more with 10+ hours above 90% humidity, moderate from a 16\xB0C\
 low with 8+ hours.",todo:["Water early in the morning, not in the evening.","Go easy on nitrogen in hot, humid weather.",
"Consider a preventive fungicide labelled for brown patch (check the label)."]}];function fe(e){let t=new Map;for(let o of e&&
e.hourly||[]){if(o.temp==null||o.rh==null)continue;let r=o.time.slice(0,10),a=t.get(r);a||t.set(r,a={n:0,t:0,rh:0,wet:0,
hi:-99,lo:99}),a.n++,a.t+=o.temp,a.rh+=o.rh,o.rh>=90&&a.wet++,a.hi=Math.max(a.hi,o.temp),a.lo=Math.min(a.lo,o.temp)}let n=new Map;
for(let[o,r]of t)r.n>=20&&n.set(o,{meanT:r.t/r.n,meanRh:r.rh/r.n,wetHrs:Math.round(r.wet*24/r.n),tMax:r.hi,tMin:r.lo});return n}
function me(e,t){let n=-11.4041+.0894*e+.1932*t;return 1/(1+Math.exp(-n))}var z=e=>Math.round(e);function pe(e,t,n,o,r){
let a=n.get(t),i=o.get(t)||{},s={level:k.NONE,why:"No hourly weather for this day"};if(e==="dollar"){let f=[0,1,2,3,4].map(
b=>n.get(y(t,-b))).filter(Boolean);if(!a||f.length<4)return s;let m=f.reduce((b,w)=>b+w.meanT,0)/f.length,h=f.reduce((b,w)=>b+
w.meanRh,0)/f.length,l=`5-day average ${m.toFixed(1)}\xB0C and ${z(h)}% humidity`;if(m<10)return{level:k.LOW,why:`${l}: \
too cold for dollar spot`};if(m>35)return{level:k.LOW,why:`${l}: too hot for dollar spot`};let g=me(h,m)*100,x=r.dollarSpotPct>
0?r.dollarSpotPct:de;return{level:g>=x?k.HIGH:g>=x/2?k.MODERATE:k.LOW,pct:g,why:`${z(g)}% chance (${l})`}}if(!a)return s;
let u=i.tMax??a.tMax,d=i.tMin??a.tMin,c=a.wetHrs;if(e==="pythium"){let f=`High ${z(u)}\xB0C, low ${z(d)}\xB0C, ${c} h ab\
ove 90% humidity`;return u>=30&&d>=20&&c>=14?{level:k.HIGH,why:f}:u>=28&&d>=18&&c>=10?{level:k.MODERATE,why:f}:{level:k.
LOW,why:f}}if(e==="brownpatch"){let f=`Low ${z(d)}\xB0C, ${c} h above 90% humidity`;return d>=20&&c>=10?{level:k.HIGH,why:f}:
d>=16&&c>=8?{level:k.MODERATE,why:f}:{level:k.LOW,why:f}}if(e==="largepatch"){let f=[0,1,2].map(w=>(o.get(y(t,-w))||{}).
soil).filter(w=>w!=null);if(!f.length)return s;let m=f.reduce((w,p)=>w+p,0)/f.length,h=w=>{let p=n.get(w),M=o.get(w)||{};
return p&&p.wetHrs>=10||(M.rain||0)>=5},l=i.rain||0,g=`Soil ${m.toFixed(1)}\xB0C, ${c} h above 90% humidity${l>=1?`, ${z(
l)} mm rain`:""}`;if(m<10||m>21)return{level:k.LOW,why:`${g}: soil ${m<10?"too cold":"too warm"} for large patch`};let x=h(
t),b=h(y(t,-1));return x&&b?{level:k.HIGH,why:g}:x||b||c>=6?{level:k.MODERATE,why:g}:{level:k.LOW,why:g}}return s}function ge(e){
let t=e.settings,o=K(e)?H(e).map(s=>Mt(t,s)):[t],r=o.some(s=>F(s)),a=o.some(s=>!F(s)),i=String(t.diseaseOff||"").split("\
,");return he.filter(s=>!i.includes(s.id)&&(s.grass==="all"||(s.grass==="cool"?r:a)))}function ye(e,t,n,o=5,r=3){let a=fe(
t),i=new Map((t&&t.recent||[]).map(s=>[s.date,s]));return ge(e).map(s=>{let u=[];for(let d=-r;d<=o;d++){let c=y(n,d);u.push(
{date:c,...pe(s.id,c,a,i,e.settings)})}return{disease:s,days:u}})}function we(e,t,n){let o=[];for(let{disease:r,days:a}of ye(
e,t,n,3,7)){let i=a.findIndex(c=>c.date>=n&&c.level===k.HIGH);if(i<0)continue;let s=i;for(;s>0&&a[s-1].level===k.HIGH;)s--;
let u=a[i],d=u.date===n?"today":u.date===y(n,1)?"tomorrow":`from ${v.pretty(u.date)}`;o.push({key:`disease-${r.id}-${a[s].
date}`,title:`${r.name} risk high ${d}`,body:`${u.why}. ${r.todo[0]}`})}return o}var st={couch:{grass:"Couch",minMm:20,maxMm:30,
defaultMm:25,maxRate:4.5},buffalo:{grass:"Buffalo",minMm:35,maxMm:50,defaultMm:40,maxRate:4},zoysia:{grass:"Zoysia",minMm:25,
maxMm:40,defaultMm:30,maxRate:3},kikuyu:{grass:"Kikuyu",minMm:30,maxMm:40,defaultMm:35,maxRate:6},rye:{grass:"Ryegrass",
minMm:40,maxMm:50,defaultMm:45,maxRate:4},kbg:{grass:"Kentucky blue",minMm:45,maxMm:65,defaultMm:50,maxRate:3.5},fescue:{
grass:"Tall fescue",minMm:50,maxMm:75,defaultMm:60,maxRate:4.5},bent:{grass:"Bentgrass",minMm:10,maxMm:20,defaultMm:15,maxRate:3}};function Gt(e){let t=wt(e.modelPreset).id;if(t.startsWith("couch_"))return st.couch;let n={buffalo_220:"buffalo",zoysia_220:"\
zoysia",kikuyu_220:"kikuyu",rye_200:"rye",kbg_200:"kbg",fescue_200:"fescue",bent_200:"bent"}[t];return n?st[n]:F(e)?st.rye:
st.couch}function Me(e,t){let n=K(e),o=n?Mt(e.settings,t):e.settings;return n&&t.mowHeightMm>0?t.mowHeightMm:(!n||!t.modelPreset)&&
e.settings.mowHeightMm>0?e.settings.mowHeightMm:Gt(o).defaultMm}function be(e,t,n){let o=e.forSettings(t.settings),r=t.settings,a=Gt(r),i=t.primo.map($=>$.date).sort(),s=o.today,u=($,R)=>{
let N=null;for(let L of i)L<=$&&(N=L);let A=N?o.gddBetween(N,y($,-1)):null,Y=new Set(i),Z=[];for(let L=0,U=$;L<R;L++,U=y(
U,1)){Y.has(U)&&(A=0);let Q=o.day(U);A!=null&&(A+=Q.gdd);let rt=A==null?1:1-.5*Nt(A,r.reapplyGdd);Z.push([Q,a.maxRate*((lt(
Q)??0)/100)*rt])}return Z},d=u(s,7),c=d.reduce(($,R)=>$+R[1],0)/d.length,f=c<.4?null:n*.5/c,m=o.cool?30:35,h=d.map($=>lt(
$[0])).filter($=>$!=null),l=d.filter(([$])=>$.src!==T.NORMAL&&($.tMax??0)>=m).length>=2?"HEAT":d.some(([$])=>$.src!==T.NORMAL&&
($.tMin??99)<=0)?"FROST":h.length&&h.reduce(($,R)=>$+R,0)/h.length<20?"COLD":"NONE",g=l==="NONE"?null:Math.round(n*1.2),
x=X(t.mows),b={profile:a,targetMm:n,last:x,heightNowMm:null,mowAtMm:null,next:null,nextSrc:null,intervalDays:f,stress:l,
raiseToMm:g};if(!x||!o.hasWeather)return b;let w=x.heightMm,p=w*1.5,M=y(x.date,1),D=Math.max(0,et(M,s)+1)+60,E=0,C=w,P=null,
q=null;for(let[$,R]of u(M,D))if(E+=R,$.date<=s&&(C=w+E),P==null&&w+E>=p&&(P=$.date,q=$.src),P!=null&&$.date>s)break;return{
...b,heightNowMm:C,mowAtMm:p,next:P,nextSrc:q}}var xe=(e,t)=>e.next!=null&&e.next<=t;function Ot(e,t,n){let o=e.settings,r=n.slice(0,10),a=new tt(t,o,r),i=[],s=new Set,u=(l,g,x)=>{s.has(l)||(s.add(l),i.push(
{key:l,title:g,body:x}))},d=!1,c=!1,f=[],m=[],h=K(e);for(let l of H(e)){let g=bt(e,l),x=h?`${l.name}: `:"",b=p=>h&&p===j?
"":h?`-z${l.id}`:"";if(o.primoNotify){let p=a.cycle(g);if(p.last){let M=Math.trunc(p.fraction*100),D=p.predicted?v.pretty(
p.predicted):"soon";p.fraction>=1?u(`primo-due-${p.last.id}${b(p.last.zoneId??0)}`,`${x}Time to reapply PGR`,`${Math.trunc(
p.gddSince)} of ${Math.trunc(p.threshold)} GDD since ${v.pretty(p.last.date)}. Reapply now to avoid rebound growth.`):M>=
o.warnPercent&&u(`primo-warn-${p.last.id}${b(p.last.zoneId??0)}`,`${x}PGR reapply coming up`,`${M}% of the interval used\
 (${Math.trunc(p.gddSince)}/${Math.trunc(p.threshold)} GDD). Predicted reapply: ${D}.`),p.predicted&&p.predicted<=y(r,3)&&
(d=!0)}}let w=a.activeDues(g);if(w.some(p=>p.entry.form===Tt.LIQUID&&p.date&&p.date<=y(r,3))&&(c=!0),o.inputNotify)for(let p of w)
p.date&&p.date<=r&&u(`input-${p.entry.id}${b(p.entry.zoneId??0)}`,`${x}${p.entry.product} is due again`,`Last applied ${v.
pretty(p.entry.date)} at ${_(p.entry.rate)} ${p.entry.rateUnit}. ${p.basis}.`);if(o.stressAlerts&&a.hasWeather){let p=y(
r,1);for(let M of G.clashes(a,g,G.forecast(a,g.settings))){if(M.day.date!==p||M.due>y(r,3))continue;let D=M.due===r?"due\
