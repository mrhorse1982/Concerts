(function(){
const MONTHS=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const todayISO=new Date().toISOString().slice(0,10);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c]));
const town=c=>c.split(",")[0];
const ROOT=document.body.dataset.root||"";
const q=s=>ROOT+"gigs.html?q="+encodeURIComponent(s);
const vq=(v,c)=>ROOT+"gigs.html?v="+encodeURIComponent(v)+"&c="+encodeURIComponent(c);
const vkey=g=>g.venue+"|"+town(g.city);
const slug=s=>s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
window.GIGS.forEach(g=>{if(!g.id)g.id=g.date+"-"+slug(g.festival?g.event:(g.bands[0]||g.event||"gig"));});
const gq=g=>ROOT+"gig/"+g.id+".html";
const ALL=window.GIGS.slice().sort((a,b)=>b.date.localeCompare(a.date));
const PAST=ALL.filter(g=>g.date<=todayISO), UP=ALL.filter(g=>g.date>todayISO).reverse();
const FEST=PAST.filter(g=>g.festival);
const page=document.body.dataset.page;
const $=id=>document.getElementById(id);

function tally(list,fn){const m=new Map();list.forEach(g=>fn(g).forEach(k=>m.set(k,(m.get(k)||0)+1)));return [...m].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));}
const bandCounts=()=>tally(PAST,g=>[...new Set(g.bands)]);
const venueCounts=()=>tally(PAST,g=>[vkey(g)]);
const cityCounts=()=>tally(PAST,g=>[town(g.city)]);

function setsHTML(g){
  if(!g.sets)return "";
  const names=Object.keys(g.sets).sort((x,y)=>g.bands.indexOf(x)-g.bands.indexOf(y));
  const guests=[];
  const blocks=names.map(b=>{const x=g.sets[b],lab=x.labels||[];
    const parts=[];x.songs.forEach(t=>{(parts[t.s||0]=parts[t.s||0]||[]).push(t);});
    let n=0;const body=parts.map((p,k)=>p?`${k||lab.length?`<div class="setpart">${esc(lab[k]||(k===1?"Encore":"Encore "+k))}</div>`:""}<ol start="${n+1}">${p.map(t=>{n++;if(t.w)guests.push({b,t:t.t,w:t.w});
      return `<li>${esc(t.t)}${t.w?` <span class="guest">with ${esc(t.w)}</span>`:""}${t.n?` <span class="snote">${esc(t.n)}</span>`:""}</li>`;}).join("")}</ol>`:"").join("");
    return `<div class="setlist"><h3>${esc(b)} <span class="count">${x.songs.length} song${x.songs.length==1?"":"s"}</span></h3>${x.partial?`<p class="snote">Only part of this setlist is known.</p>`:""}${body}<a class="src" href="${esc(x.url)}" target="_blank" rel="noopener">Source: ${x.url.includes("setlist.fm")?"setlist.fm":new URL(x.url).hostname.replace(/^www\./,"")} ↗</a></div>`;}).join("");
  const gh=guests.length?`<h2>Guest appearances <span class="count">${guests.length}</span></h2><div class="guests">${guests.map(x=>`<div class="gst"><b>${esc(x.w)}</b><span>joined ${esc(x.b)} for “${esc(x.t)}”</span></div>`).join("")}</div>`:"";
  return gh+`<h2>Setlist${names.length>1?"s":""}</h2><div class="setlists">${blocks}</div>`;
}
function gigHTML(g,up){
  const [y,m,d]=g.date.split("-");
  const fest=!!g.festival;
  const head=fest?g.event:(g.bands[0]||g.event||"");
  const rest=fest?g.bands:g.bands.slice(1);
  const link=b=>`<a href="${q(b)}">${esc(b)}</a>`;
  let support="";
  if(rest.length){
    const more=rest.length>8?` <button data-more>+${rest.length-8} more</button><span hidden>, ${rest.slice(8).map(link).join(", ")}</span>`:"";
    support=`<div class="support">${fest?(up?"Line-up":"Saw"):"with"} ${rest.slice(0,8).map(link).join(", ")}${more}</div>`;
  }
  const end=g.end?` · until ${+g.end.slice(8)} ${MONTHS[+g.end.slice(5,7)-1]}`:"";
  const badge=fest?`<span class="event fest">Festival</span>`:g.event?`<span class="event">${esc(g.event)}</span>`:"";
  return `<div class="gig${up?" up":""}" data-href="${gq(g)}">
    <div class="date"><div class="m">${MONTHS[m-1]}</div><div class="d">${+d}</div><div class="y">${y}</div></div>
    <div class="body"><div class="head"><a href="${gq(g)}">${esc(head)}</a>${badge}</div>${support}
      <div class="where"><a href="${vq(g.venue,town(g.city))}">${esc(g.venue)}</a>${g.room?` <span>(${esc(g.room)})</span>`:""}${g.was?` <span>(then ${esc(g.was)})</span>`:""} <span>· ${esc(town(g.city))}${end}</span></div></div></div>`;
}
function byYear(list){let h="",yr="";list.forEach(g=>{const y=g.date.slice(0,4);if(y!==yr){yr=y;h+=`<div class="yearhead">${y}</div>`;}h+=gigHTML(g);});return h;}
function bars(entries,href,label){label=label||(k=>k);const max=entries[0][1];return entries.map(([k,n])=>`<a class="bar" href="${href(k)}"><span class="name">${esc(label(k))}</span><span class="n">${n}</span><div class="track"><div class="fill" style="width:${n/max*100}%"></div></div></a>`).join("");}
function azList(entries){
  const sorted=entries.slice().sort((a,b)=>a[0].replace(/^(the|\[)\s*/i,"").localeCompare(b[0].replace(/^(the|\[)\s*/i,""),"en",{sensitivity:"base"}));
  const key=s=>{const c=s.replace(/^(the|\[)\s*/i,"")[0].toUpperCase();return /[A-Z]/.test(c)?c:"#";};
  let letters=[],h="",cur="";
  sorted.forEach(([k,n])=>{const L=key(k);if(L!==cur){cur=L;letters.push(L);h+=`<div class="letter" id="l-${L}">${L}</div>`;}h+=`<a class="row" href="${q(k)}">${esc(k)}<span>${n}</span></a>`;});
  return `<div class="az">${letters.map(L=>`<a href="#l-${L}">${L}</a>`).join("")}</div><div class="list">${h}</div>`;
}

const first=PAST[PAST.length-1].date.slice(0,4);
const R={
home(){
  const bc=bandCounts();
  const now=new Date(todayISO+"T12:00:00"), md=todayISO.slice(5);
  const yearsAgo=g=>{const n=+todayISO.slice(0,4)-+g.date.slice(0,4);return n===1?"1 year ago":`${n} years ago`;};
  const inRange=g=>{const s=g.date.slice(5),e=(g.end||g.date).slice(5);return s<=md&&md<=e;};
  let otd=PAST.filter(g=>g.date.slice(0,4)<todayISO.slice(0,4)&&inRange(g)), otdTitle="On this day", otdNote="";
  if(!otd.length){
    const ann=PAST.filter(g=>g.date.slice(0,4)<todayISO.slice(0,4)).map(g=>{let d=new Date(todayISO.slice(0,4)+g.date.slice(4)+"T12:00:00");if(d<now)d.setFullYear(d.getFullYear()+1);return [g,Math.round((d-now)/864e5)];}).sort((a,b)=>a[1]-b[1]);
    if(ann.length){const days=ann[0][1];otd=ann.filter(x=>x[1]===days).map(x=>x[0]);otdTitle="Next anniversary";otdNote=days===1?"tomorrow":`in ${days} days`;}
  }
  const otdHTML=otd.length?`<section class="otd"><h2>${otdTitle} <span class="count">${otdNote||new Date(todayISO+"T12:00:00").toLocaleDateString("en-GB",{day:"numeric",month:"long"})}</span></h2>${otd.map(g=>`<div class="otd-ago">${yearsAgo(g).replace(/^(\d+)/,"$1")}${otdNote?" on "+new Date(g.date+"T12:00:00").toLocaleDateString("en-GB",{day:"numeric",month:"long",year:"numeric"}):""}</div>`+gigHTML(g)).join("")}</section>`:"";
  $("app").innerHTML=`
  <div class="stats">
    <a class="stat" href="gigs.html"><b>${PAST.length}</b><small>Gigs</small></a>
    <a class="stat" href="festivals.html"><b>${FEST.length}</b><small>Festivals</small></a>
    <a class="stat" href="acts.html"><b>${bc.length}</b><small>Acts seen</small></a>
    <a class="stat" href="venues.html"><b>${venueCounts().length}</b><small>Venues</small></a>
    <a class="stat" href="upcoming.html"><b>${UP.length}</b><small>Booked</small></a>
  </div>
  ${otdHTML}
  ${UP.length?`<h2>Next up <a class="more" href="upcoming.html">All ${UP.length} →</a></h2>${UP.slice(0,3).map(g=>gigHTML(g,true)).join("")}`:""}
  <h2>Latest gigs <a class="more" href="gigs.html">All ${PAST.length} →</a></h2>${PAST.slice(0,5).map(g=>gigHTML(g)).join("")}
  <h2>Explore</h2>
  <div class="tiles">
    <a class="tile" href="gigs.html"><b>All gigs</b><span>Every gig since ${first}, by year, with search.</span></a>
    <a class="tile" href="festivals.html"><b>Festivals</b><span>Slam Dunk, Bluedot, Give It A Name and more.</span></a>
    <a class="tile" href="acts.html"><b>Acts A–Z</b><span>Every band and artist I've seen.</span></a>
    <a class="tile" href="venues.html"><b>Venues</b><span>Where I've been, and how often.</span></a>
    <a class="tile" href="stats.html"><b>Stats</b><span>Most seen, gigs per year, top towns.</span></a>
    <a class="tile" href="upcoming.html"><b>Coming up</b><span>What's booked next.</span></a>
  </div>`;
},
gigs(){
  const params=new URLSearchParams(location.search), init=params.get("q")||"", fv=params.get("v"), fc=params.get("c");
  if(fv){const list=ALL.filter(g=>g.venue===fv&&town(g.city)===fc);$("app").innerHTML=`<h2>${esc(fv)}, ${esc(fc)} <span class="count">${list.length} gig${list.length==1?"":"s"}</span><a class="more" href="venues.html">All venues →</a></h2>${byYear(list)}`;return;}
  $("app").innerHTML=`<div class="controls"><input type="search" id="q" placeholder="Search bands, venues, towns, festivals or years…" aria-label="Search gigs"><button class="clear" id="clear">Clear</button></div><h2 style="margin-top:8px">Gigs <span class="count" id="cnt"></span></h2><div id="list"></div>`;
  const input=$("q");input.value=init;
  const render=()=>{
    const s=input.value.trim().toLowerCase();
    const all=PAST.concat(UP.slice().reverse());
    const list=s?all.filter(g=>[g.date.slice(0,4),g.event||"",g.venue,g.room||"",g.city,...g.bands].join(" | ").toLowerCase().includes(s)).sort((a,b)=>b.date.localeCompare(a.date)):PAST;
    $("cnt").textContent=s?`${list.length} matching`:`${PAST.length}`;
    $("list").innerHTML=list.length?byYear(list):`<div class="empty">No gigs match “${esc(input.value)}”.</div>`;
    history.replaceState(null,"",s?`?q=${encodeURIComponent(input.value.trim())}`:location.pathname);
  };
  input.addEventListener("input",render);$("clear").onclick=()=>{input.value="";render();};
  render();
},
festivals(){
  const upF=UP.filter(g=>g.festival);
  $("app").innerHTML=(upF.length?`<h2>Booked <span class="count">${upF.length}</span></h2>${upF.map(g=>gigHTML(g,true)).join("")}`:"")+
    `<h2>Been to <span class="count">${FEST.length}</span></h2>${byYear(FEST)}`;
},
upcoming(){
  $("app").innerHTML=UP.length?`<h2>Booked <span class="count">${UP.length}</span></h2>${UP.map(g=>gigHTML(g,true)).join("")}`:`<div class="empty">Nothing booked yet.</div>`;
},
acts(){const bc=bandCounts();$("app").innerHTML=`<h2>Acts seen <span class="count">${bc.length}</span></h2>`+azList(bc);},
venues(){
  const cities=new Map();
  const rooms=new Map();
  PAST.forEach(g=>{const c=town(g.city);if(!cities.has(c))cities.set(c,{n:0,full:g.city,v:new Map()});const o=cities.get(c);o.n++;o.v.set(g.venue,(o.v.get(g.venue)||0)+1);
    if(!rooms.has(vkey(g)))rooms.set(vkey(g),new Map());const rm=rooms.get(vkey(g)),k=g.room||"Main room";rm.set(k,(rm.get(k)||0)+1);});
  const was=new Map();PAST.forEach(g=>{if(g.was)was.set(vkey(g),g.was);});
  const roomRows=(v,c)=>{const rm=rooms.get(v+"|"+c);if(rm.size<2)return "";return [...rm].sort((a,b)=>(a[0]==="Main room"?-1:b[0]==="Main room"?1:b[1]-a[1])).map(([r,n])=>`<a class="vrow sub" href="${vq(v,c)}">${esc(r)}<span>${n}</span></a>`).join("");};
  const list=[...cities].sort((a,b)=>b[1].n-a[1].n||a[0].localeCompare(b[0]));
  const vc=venueCounts();
  $("app").innerHTML=`<div class="stats"><div class="stat"><b>${vc.length}</b><small>Venues</small></div><div class="stat"><b>${list.length}</b><small>Towns &amp; cities</small></div></div>
  <div class="az" style="margin-top:20px">${list.map(([c])=>`<a href="#c-${encodeURIComponent(c)}">${esc(c)}</a>`).join("")}</div>
  <div class="cities">${list.map(([c,o])=>{const country=o.full.split(",").pop().trim();return `<div class="card city" id="c-${encodeURIComponent(c)}">
    <h3 class="cityname"><a href="${q(c)}">${esc(c)}</a>${country!=="United Kingdom"?` <span>${esc(country)}</span>`:""}<em>${o.n} gig${o.n==1?"":"s"}</em></h3>
    ${[...o.v].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).map(([v,n])=>`<a class="vrow" href="${vq(v,c)}">${esc(v)}${was.has(v+"|"+c)?` <small>(formerly ${esc(was.get(v+"|"+c))})</small>`:""}<span>${n}</span></a>`+roomRows(v,c)).join("")}</div>`;}).join("")}</div>`;
},
gig(){
  const id=document.body.dataset.id||new URLSearchParams(location.search).get("id");
  const i=ALL.findIndex(g=>g.id===id), g=ALL[i];
  if(!g){$("app").innerHTML=`<div class="empty">Gig not found. <a href="gigs.html">See all gigs</a></div>`;return;}
  const up=g.date>todayISO, fest=!!g.festival;
  const dt=d=>new Date(d+"T12:00:00").toLocaleDateString("en-GB",{weekday:"long",day:"numeric",month:"long",year:"numeric"});
  const title=fest?g.event:(g.bands[0]||g.event);
  document.title=title+" · "+dt(g.date)+" · Carl's Gigs";
  const h1=document.querySelector("header.hero h1"), sub=document.querySelector("header.hero .sub");
  h1.textContent=title;
  sub.innerHTML=`${dt(g.date)}${g.end?` to ${dt(g.end)}`:""}<br><a href="${vq(g.venue,town(g.city))}">${esc(g.venue)}</a>${g.room?` (${esc(g.room)})`:""} · ${esc(g.city.replace(", England, United Kingdom",""))}${g.was?` <span class="was">then ${esc(g.was)}</span>`:""}`;
  const counts=new Map(bandCounts());
  const acts=g.bands.map((b,k)=>{const n=counts.get(b)||0;const role=fest?"":(k===0?"Headliner":"Support");
    return `<a class="act${!fest&&k===0?" top":""}" href="${q(b)}"><span class="num">${k+1}</span><span class="aname">${esc(b)}${role?`<small>${role}</small>`:""}</span>${(()=>{const pr=ALL.filter(x=>x.date<g.date&&x.bands.includes(b)).length;return pr?`<span class="seen" title="Seen ${n}× in total">Seen ${pr}× before</span>`:"";})()}</a>`;}).join("");
  const sameVenue=ALL.filter(x=>x!==g&&x.venue===g.venue&&town(x.city)===town(g.city));
  const prev=ALL[i+1], next=ALL[i-1];
  const mini=x=>`<a class="mini" href="${gq(x)}"><b>${esc(x.festival?x.event:(x.bands[0]||x.event))}</b><span>${new Date(x.date+"T12:00:00").toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"})}</span></a>`;
  $("app").innerHTML=`
    <div class="gigtags">${up?`<span class="event">Coming up</span>`:""}${fest?`<span class="event fest">Festival</span>`:""}${!fest&&g.event?`<span class="event">${esc(g.event)}</span>`:""}</div>
    <h2>${fest?(up?"Acts I'm seeing":"Acts I saw"):"Line-up"} <span class="count">${g.bands.length}</span></h2>
    <div class="acts">${acts}</div>
    ${setsHTML(g)}
    ${sameVenue.length?`<h2>More at ${esc(g.venue)} <span class="count">${sameVenue.length}</span></h2><div class="minis">${sameVenue.map(mini).join("")}</div>`:""}
    <div class="pager">${prev?`<a href="${gq(prev)}"><small>← Earlier gig</small><b>${esc(prev.festival?prev.event:(prev.bands[0]||prev.event))}</b></a>`:"<span></span>"}${next?`<a class="r" href="${gq(next)}"><small>Later gig →</small><b>${esc(next.festival?next.event:(next.bands[0]||next.event))}</b></a>`:""}</div>`;
},
stats(){
  const yc=new Map(tally(PAST,g=>[g.date.slice(0,4)])), lastY=+todayISO.slice(0,4), max=Math.max(...yc.values());
  let yh="";for(let y=+first;y<=lastY;y++){const n=yc.get(String(y))||0;yh+=n?`<a href="${q(String(y))}" title="${y}: ${n} gig${n==1?"":"s"}" style="height:${Math.max(n/max*100,4)}%"></a>`:`<span title="${y}: none" style="height:2%"></span>`;}
  const busiest=[...yc].sort((a,b)=>b[1]-a[1])[0];
  $("app").innerHTML=`
  <div class="stats">
    <div class="stat"><b>${PAST.length}</b><small>Gigs</small></div>
    <div class="stat"><b>${PAST.reduce((n,g)=>n+g.bands.length,0)}</b><small>Sets seen</small></div>
    <div class="stat"><b>${busiest[0]}</b><small>Busiest year (${busiest[1]})</small></div>
    <div class="stat"><b>${cityCounts().length}</b><small>Towns &amp; cities</small></div>
  </div>
  <div class="card" style="margin-top:20px"><h3>Gigs per year</h3><div class="years">${yh}</div><div class="ylabels"><span>${first}</span><span>${lastY}</span></div></div>
  <div class="two">
    <div class="card"><h3>Most seen</h3>${bars(bandCounts().slice(0,15),q)}</div>
    <div class="card"><h3>Favourite venues</h3>${bars(venueCounts().slice(0,15),k=>vq(...k.split("|")),k=>k.replace("|"," · "))}</div>
  </div>
  <div class="card"><h3>Top towns &amp; cities</h3>${bars(cityCounts().slice(0,10),q)}</div>`;
}};
(R[page]||R.home)();
(function(){
  if(page==="home")return;
  const hero=document.querySelector("header.hero .wrap");if(!hero)return;
  let same=false;try{same=document.referrer&&new URL(document.referrer).origin===location.origin&&document.referrer!==location.href;}catch(e){}
  const b=document.createElement("a");b.className="backbtn";b.href=same?document.referrer:ROOT+(page==="gig"?"gigs.html":"index.html");
  b.innerHTML="← Back";
  b.addEventListener("click",e=>{if(same&&history.length>1){e.preventDefault();history.back();}});
  hero.prepend(b);
})();
document.querySelectorAll("nav.top a.link").forEach(a=>{if(a.dataset.p===page)a.classList.add("on");});
document.addEventListener("click",e=>{const m=e.target.closest("[data-more]");if(m){m.nextElementSibling.hidden=false;m.remove();return;}if(e.target.closest("a,button"))return;const c=e.target.closest(".gig[data-href]");if(c)location.href=c.dataset.href;});
})();
