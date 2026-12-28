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
const bq=b=>ROOT+"band.html?b="+encodeURIComponent(b);
const yq=y=>ROOT+"year.html?y="+y;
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
function ticketHTML(g){
  if(!g.ticket)return "";
  return `<h2>My ticket</h2><div class="ticket"><a href="${ROOT+g.ticket}" data-lb="t"><img src="${ROOT+g.ticket}" alt="Ticket for ${esc(g.festival?g.event:g.bands[0])}" loading="lazy"></a></div>`;
}
function photosHTML(g){
  if(!g.photos||!g.photos.length)return "";
  return `<h2>Photos <span class="count">${g.photos.length}</span></h2><div class="photos">${g.photos.map((p,i)=>`<figure><a href="${ROOT+p}" data-lb="${i}"><img src="${ROOT+p}" alt="${esc((g.pcap&&g.pcap[i])||("Photo "+(i+1)+" from "+(g.festival?g.event:g.bands[0])))}" loading="lazy"></a>${g.pcap&&g.pcap[i]?`<figcaption>${esc(g.pcap[i])}</figcaption>`:""}</figure>`).join("")}</div>`;
}
function gigHTML(g,up){
  const [y,m,d]=g.date.split("-");
  const fest=!!g.festival;
  const head=fest?g.event:(g.bands[0]||g.event||"");
  const rest=fest?g.bands:g.bands.slice(1);
  const link=b=>`<a href="${bq(b)}">${esc(b)}</a>`;
  let support="";
  if(rest.length){
    const more=rest.length>8?` <button data-more>+${rest.length-8} more</button><span hidden>, ${rest.slice(8).map(link).join(", ")}</span>`:"";
    support=`<div class="support">${fest?(up?"Line-up":"Saw"):"with"} ${rest.slice(0,8).map(link).join(", ")}${more}</div>`;
  }
  const end=g.end?` · until ${+g.end.slice(8)} ${MONTHS[+g.end.slice(5,7)-1]}`:"";
  const dd=g.date>todayISO?daysTo(g):null;
  const badge=(fest?`<span class="event fest">Festival</span>`:g.event?`<span class="event">${esc(g.event)}</span>`:"")+(dd!==null?`<span class="event soon">${dd===1?"Tomorrow":dd<=60?"In "+dd+" days":"In "+Math.round(dd/7)+" weeks"}</span>`:"");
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
  sorted.forEach(([k,n])=>{const L=key(k);if(L!==cur){cur=L;letters.push(L);h+=`<div class="letter" id="l-${L}">${L}</div>`;}h+=`<a class="row" href="${bq(k)}">${esc(k)}<span>${n}</span></a>`;});
  return `<div class="az">${letters.map(L=>`<a href="#l-${L}">${L}</a>`).join("")}</div><div class="list">${h}</div>`;
}

const first=PAST[PAST.length-1].date.slice(0,4);
const CHRON=PAST.slice().reverse();
const gigNo=g=>CHRON.indexOf(g)+1;
const ord=n=>n+(["th","st","nd","rd"][(n%100>10&&n%100<14)?0:n%10]||"th");
const daysTo=g=>Math.round((new Date(g.date+"T12:00:00")-new Date(todayISO+"T12:00:00"))/864e5);
const MILES=new Set([1,10,25,50,75,100,125,150,200]);
const CITY={"Birmingham":[52.4862,-1.8904],"Blickling":[52.8124,1.2283],"Cambridge":[52.2053,0.1218],"Coventry":[52.4068,-1.5197],"Hatfield":[51.7634,-0.2259],"Leicester":[52.6369,-1.1398],"London":[51.5072,-0.1276],"Macclesfield":[53.2367,-2.3075],"Manchester":[53.4808,-2.2426],"Northampton":[52.2405,-0.9027],"Norwich":[52.6309,1.2974],"Nottingham":[52.9548,-1.1581],"Saffron Walden":[52.0226,0.2425],"Wolverhampton":[52.5862,-2.1288],"Sandringham":[52.8297,0.5139],"Wembley":[51.556,-0.2796],"Las Vegas":[36.1699,-115.1398],"Universal City":[34.1381,-118.3534],"Ħaż-Żebbuġ":[35.8717,14.4411]};
function allSongs(){const m=new Map();PAST.slice().reverse().forEach(g=>{if(!g.sets)return;Object.entries(g.sets).forEach(([b,x])=>x.songs.forEach(t=>{if(/tape/i.test(t.n||""))return;const k=b+"|"+t.t.toLowerCase().replace(/[^a-z0-9]+/g," ").trim();let e=m.get(k);if(!e){e={t:t.t,b,gigs:[]};m.set(k,e);}if(!e.gigs.includes(g))e.gigs.push(g);}));});return [...m.values()].sort((x,y)=>y.gigs.length-x.gigs.length||x.b.localeCompare(y.b)||x.t.localeCompare(y.t));}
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
    return `<a class="act${!fest&&k===0?" top":""}" href="${bq(b)}"><span class="num">${k+1}</span><span class="aname">${esc(b)}${role?`<small>${role}</small>`:""}</span>${(()=>{const pr=ALL.filter(x=>x.date<g.date&&x.bands.includes(b)).length;return pr?`<span class="seen" title="Seen ${n}× in total">Seen ${pr}× before</span>`:"";})()}</a>`;}).join("");
  const sameVenue=ALL.filter(x=>x!==g&&x.venue===g.venue&&town(x.city)===town(g.city));
  const prev=ALL[i+1], next=ALL[i-1];
  const mini=x=>`<a class="mini" href="${gq(x)}"><b>${esc(x.festival?x.event:(x.bands[0]||x.event))}</b><span>${new Date(x.date+"T12:00:00").toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"})}</span></a>`;
  $("app").innerHTML=`
    <div class="gigtags">${up?`<span class="event soon">${daysTo(g)===1?"Tomorrow":"In "+daysTo(g)+" days"}</span>`:`<span class="event num">${ord(gigNo(g))} gig</span>`}${!up&&MILES.has(gigNo(g))?`<span class="event mile">🎉 Milestone: ${gigNo(g)===1?"my first gig":ord(gigNo(g))+" gig"}</span>`:""}${(()=>{const nw=g.bands.filter(b=>!ALL.some(x=>x.date<g.date&&x.bands.includes(b))).length;return nw?`<span class="event new">${nw} new act${nw==1?"":"s"} for me</span>`:"";})()}${fest?`<span class="event fest">Festival</span>`:""}${!fest&&g.event?`<span class="event">${esc(g.event)}</span>`:""}</div>
    <h2>${fest?(up?"Acts I'm seeing":"Acts I saw"):"Line-up"} <span class="count">${g.bands.length}</span></h2>
    <div class="acts">${acts}</div>
    ${ticketHTML(g)}${photosHTML(g)}
    ${setsHTML(g)}
    ${sameVenue.length?`<h2>More at ${esc(g.venue)} <span class="count">${sameVenue.length}</span></h2><div class="minis">${sameVenue.map(mini).join("")}</div>`:""}
    <div class="pager">${prev?`<a href="${gq(prev)}"><small>← Earlier gig</small><b>${esc(prev.festival?prev.event:(prev.bands[0]||prev.event))}</b></a>`:"<span></span>"}${next?`<a class="r" href="${gq(next)}"><small>Later gig →</small><b>${esc(next.festival?next.event:(next.bands[0]||next.event))}</b></a>`:""}</div>`;
},
tickets(){
  const view=new URLSearchParams(location.search).get("v")==="photos"?"photos":"tickets";
  const T=ALL.filter(g=>g.ticket).sort((x,y)=>y.date.localeCompare(x.date));
  const P=ALL.filter(g=>g.photos&&g.photos.length).sort((x,y)=>y.date.localeCompare(x.date));
  const nP=P.reduce((n,g)=>n+g.photos.length,0);
  const name=g=>esc(g.festival?g.event:g.bands[0]);
  const day=g=>new Date(g.date+"T12:00:00").toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"});
  const tabs=`<div class="ytabs ctabs"><a href="tickets.html"${view==="tickets"?' class="on"':""}>🎟️ Tickets <span>${T.length}</span></a><a href="tickets.html?v=photos"${view==="photos"?' class="on"':""}>📸 Photos <span>${nP}</span></a></div>`;
  let body;
  if(view==="tickets")body=T.length?`<div class="tgrid">${T.map(g=>`<div class="tcard"><a href="${ROOT+g.ticket}" data-lb="t"><img src="${ROOT+g.ticket}" alt="Ticket for ${name(g)}" loading="lazy"></a><a class="tinfo" href="${gq(g)}"><b>${name(g)}</b><span>${day(g)} · ${esc(g.venue)}</span></a></div>`).join("")}</div>`:`<div class="empty">No tickets yet.</div>`;
  else body=P.length?P.map(g=>`<h2 class="cgig"><a href="${gq(g)}">${name(g)}</a> <span class="count">${day(g)} · ${esc(g.venue)}</span></h2><div class="photos">${g.photos.map((p,i)=>`<figure><a href="${ROOT+p}" data-lb="${i}"><img src="${ROOT+p}" alt="${esc((g.pcap&&g.pcap[i])||("Photo from "+(g.festival?g.event:g.bands[0])))}" loading="lazy"></a>${g.pcap&&g.pcap[i]?`<figcaption>${esc(g.pcap[i])}</figcaption>`:""}</figure>`).join("")}</div>`).join(""):`<div class="empty">No photos yet.</div>`;
  $("app").innerHTML=tabs+body;
},
songs(){
  const S=allSongs(), total=S.reduce((n,s)=>n+s.gigs.length,0);
  const row=s=>`<div class="song"><div class="st"><b>${esc(s.t)}</b><a href="${bq(s.b)}">${esc(s.b)}</a></div><div class="sg">${s.gigs.map(g=>`<a href="${gq(g)}">${new Date(g.date+"T12:00:00").toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"})}</a>`).join("")}</div><span class="sn">${s.gigs.length}×</span></div>`;
  $("app").innerHTML=`<div class="stats"><div class="stat"><b>${total}</b><small>Songs heard live</small></div><div class="stat"><b>${S.length}</b><small>Different songs</small></div><div class="stat"><b>${new Set(S.map(s=>s.b)).size}</b><small>Acts with setlists</small></div><div class="stat"><b>${PAST.filter(g=>g.sets).length}</b><small>Gigs with setlists</small></div></div>
  <h2>Heard most often</h2><div class="songs">${S.filter(s=>s.gigs.length>1).slice(0,20).map(row).join("")}</div>
  <div class="controls" style="margin-top:24px"><input type="search" id="sq" placeholder="Search every song I've heard live…" aria-label="Search songs"></div><h2>All songs by act <span class="count" id="scnt"></span></h2><p class="snote">Tap an act to see its songs.</p><div id="slist"></div>`;
  const inp=$("sq"),draw=()=>{const v=inp.value.trim().toLowerCase();const L=S.filter(s=>!v||(s.t+" "+s.b).toLowerCase().includes(v));$("scnt").textContent=L.length+" song"+(L.length==1?"":"s");const G=new Map();L.forEach(s=>{(G.get(s.b)||G.set(s.b,[]).get(s.b)).push(s);});const B=[...G.keys()].sort((x,y)=>x.localeCompare(y));$("slist").innerHTML=B.length?B.map(b=>`<details class="sgrp"${v?" open":""}><summary><b>${esc(b)}</b><span class="count">${G.get(b).length}</span></summary><div class="songs">${G.get(b).sort((x,y)=>x.t.localeCompare(y.t)).map(row).join("")}</div></details>`).join(""):`<div class="empty">No songs match.</div>`;};
  inp.addEventListener("input",draw);draw();
},
map(){
  const byCity=new Map();PAST.forEach(g=>{const c=town(g.city);if(!byCity.has(c))byCity.set(c,{c,country:g.city.split(",").pop().trim(),gigs:[]});byCity.get(c).gigs.push(g);});
  const cities=[...byCity.values()].sort((a,b)=>b.gigs.length-a.gigs.length);
  const uk=cities.filter(c=>c.country==="United Kingdom"), abroad=cities.filter(c=>c.country!=="United Kingdom");
  const pop=c=>{const v=tally(c.gigs,g=>[g.venue]);return `<b>${esc(c.c)}</b> · ${c.gigs.length} gig${c.gigs.length==1?"":"s"}<br>${v.map(([n,k])=>`<a href="${vq(n,c.c)}">${esc(n)}</a> (${k})`).join("<br>")}`;};
  $("app").innerHTML=`<div id="map" class="mapbox"></div>${abroad.length?`<h2>Abroad <span class="count">${abroad.length}</span></h2><div class="minis">${abroad.map(c=>`<a class="mini" href="${q(c.c)}"><b>${esc(c.c)}</b><span>${esc(c.country)} · ${c.gigs.length} gig${c.gigs.length==1?"":"s"}</span></a>`).join("")}</div>`:""}<h2>All towns &amp; cities</h2>${bars(cities.map(c=>[c.c,c.gigs.length]),q)}`;
  if(!window.L){$("map").innerHTML=`<div class="empty">The map couldn't load.</div>`;return;}
  const m=L.map("map",{scrollWheelZoom:false,zoomSnap:0.25}).fitBounds(innerWidth<600?[[51.3,-2.5],[53.6,1.5]]:[[50.9,-3.2],[53.6,1.6]],{padding:[16,16]});
  m.attributionControl.addAttribution("Map outline: Natural Earth");
  if(window.UK_LAND)L.geoJSON(window.UK_LAND,{interactive:false,style:f=>({color:f.properties.name==="United Kingdom"||f.properties.name==="Isle of Man"?"#4a4560":"#2c2938",weight:1,fillColor:f.properties.name==="United Kingdom"||f.properties.name==="Isle of Man"?"#25222f":"#1a1822",fillOpacity:1})}).addTo(m);
  const max=uk[0]?uk[0].gigs.length:1, small=innerWidth<600, rad=n=>small?5+Math.sqrt(n/max)*13:7+Math.sqrt(n/max)*22;
  const LBL={"Wolverhampton":"left","Birmingham":"bottom","Coventry":"right","Leicester":"top","Northampton":"bottom","Cambridge":"top","Macclesfield":"left","Manchester":"left"};
  uk.forEach(c=>{const p=CITY[c.c];if(!p)return;L.circleMarker(p,{radius:rad(c.gigs.length),color:"#ffc247",weight:2,fillColor:"#ff4d5e",fillOpacity:.55}).addTo(m).bindPopup(pop(c)).bindTooltip(`${esc(c.c)} · ${c.gigs.length}`,(()=>{const r=rad(c.gigs.length),d=LBL[c.c]||"right",o={right:[r,0],left:[-r,0],top:[0,-r],bottom:[0,r]}[d];return {permanent:!small||c.gigs.length>=10,direction:d,offset:o,className:"maplabel"};})());});
},
band(){
  const b=new URLSearchParams(location.search).get("b")||"";
  const list=ALL.filter(g=>g.bands.includes(b)), past=list.filter(g=>g.date<=todayISO), up=list.filter(g=>g.date>todayISO).reverse();
  const h1=document.querySelector("header.hero h1"), sub=document.querySelector("header.hero .sub");
  h1.textContent=b||"Band not found";document.title=(b||"Band")+" · Carl's Gigs";
  if(!list.length){$("app").innerHTML=`<div class="empty">No gigs found for this band. <a href="acts.html">See all acts</a></div>`;return;}
  const fmt=d=>new Date(d+"T12:00:00").toLocaleDateString("en-GB",{day:"numeric",month:"long",year:"numeric"});
  const short=d=>new Date(d+"T12:00:00").toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"});
  const chron=past.slice().reverse();
  sub.textContent=past.length?`Seen ${past.length} time${past.length==1?"":"s"}`+(past.length>1?`, from ${fmt(chron[0].date)} to ${fmt(chron[chron.length-1].date)}.`:` on ${fmt(chron[0].date)}.`):"Not seen yet.";
  const songs=new Map(), guests=[], spots=[];
  past.forEach(g=>Object.entries(g.sets||{}).forEach(([a,x])=>x.songs.forEach(t=>{
    if(a===b){if(/tape/i.test(t.n||""))return;const k=t.t.toLowerCase().replace(/[^a-z0-9]+/g," ").trim();const e=songs.get(k)||{t:t.t,gigs:[]};if(!e.gigs.includes(g))e.gigs.push(g);songs.set(k,e);if(t.w)guests.push({g,t:t.t,w:t.w});}
    else if(t.w&&t.w.includes(b))spots.push({g,t:t.t,a});})));
  const S=[...songs.values()].sort((x,y)=>y.gigs.length-x.gigs.length||x.t.localeCompare(y.t));
  const vc=tally(past,g=>[vkey(g)]);
  const head=past.filter(g=>!g.festival&&g.bands[0]===b).length;
  const pics=[];past.forEach(g=>(g.photos||[]).forEach((p,i)=>{const c=g.pcap&&g.pcap[i];if(c?c===b:(!g.festival&&g.bands[0]===b))pics.push({g,p,i});}));
  $("app").innerHTML=`<div class="stats"><div class="stat"><b>${past.length}</b><small>Times seen</small></div><div class="stat"><b>${head}</b><small>As headliner</small></div><div class="stat"><b>${vc.length}</b><small>Venue${vc.length==1?"":"s"}</small></div><div class="stat"><b>${S.length}</b><small>Songs heard</small></div></div>
  ${up.length?`<h2>Coming up <span class="count">${up.length}</span></h2>${up.map(g=>gigHTML(g,true)).join("")}`:""}
  ${pics.length?`<h2>My photos <span class="count">${pics.length}</span></h2><div class="photos bandpics">${pics.map(({g,p,i})=>`<figure><a href="${ROOT+p}" data-lb="${i}"><img src="${ROOT+p}" alt="${esc(b)} live, ${short(g.date)}" loading="lazy"></a><figcaption><a href="${gq(g)}">${short(g.date)} · ${esc(g.venue)}</a></figcaption></figure>`).join("")}</div>`:""}
  ${past.length?`<h2>Every time I've seen them <span class="count">${past.length}</span></h2>${past.map(g=>gigHTML(g)).join("")}`:""}
  ${S.length?`<h2>Songs I've heard them play <span class="count">${S.length}</span></h2><div class="songs">${S.map(s=>`<div class="song"><div class="st"><b>${esc(s.t)}</b></div><div class="sg">${s.gigs.map(g=>`<a href="${gq(g)}">${short(g.date)}</a>`).join("")}</div><span class="sn">${s.gigs.length}×</span></div>`).join("")}</div>`:""}
  ${guests.length?`<h2>Guests who joined them <span class="count">${guests.length}</span></h2><div class="guests">${guests.map(x=>`<a class="gst" href="${gq(x.g)}"><b>${esc(x.w)}</b><span>on “${esc(x.t)}”, ${short(x.g.date)}</span></a>`).join("")}</div>`:""}
  ${spots.length?`<h2>Their guest spots <span class="count">${spots.length}</span></h2><div class="guests">${spots.map(x=>`<a class="gst" href="${gq(x.g)}"><b>With ${esc(x.a)}</b><span>on “${esc(x.t)}”, ${short(x.g.date)}</span></a>`).join("")}</div>`:""}`;
},
year(){
  const years=[...new Set(ALL.map(g=>g.date.slice(0,4)))].sort();
  const y=new URLSearchParams(location.search).get("y")||todayISO.slice(0,4);
  const h1=document.querySelector("header.hero h1"), sub=document.querySelector("header.hero .sub");
  h1.innerHTML=`${esc(y)} <span>in review</span>`;document.title=y+" in review · Carl's Gigs";
  const tabs=`<div class="ytabs">${years.map(x=>`<a href="${yq(x)}"${x===y?' class="on"':""}>${x}</a>`).join("")}</div>`;
  const list=ALL.filter(g=>g.date.slice(0,4)===y), past=list.filter(g=>g.date<=todayISO), up=list.filter(g=>g.date>todayISO).reverse();
  if(!list.length){sub.textContent="No gigs this year.";$("app").innerHTML=tabs;return;}
  const sets=past.reduce((n,g)=>n+g.bands.length,0);
  const newActs=[...new Set(past.flatMap(g=>g.bands))].filter(b=>!PAST.some(x=>x.date<y+"-01-01"&&x.bands.includes(b)));
  const vc=tally(past,g=>[vkey(g)]), bc=tally(past,g=>[...new Set(g.bands)]);
  const sm=new Map();past.forEach(g=>Object.entries(g.sets||{}).forEach(([b,x])=>x.songs.forEach(t=>{if(/tape/i.test(t.n||""))return;const k=b+"|"+t.t.toLowerCase();const e=sm.get(k)||{t:t.t,b,n:0};e.n++;sm.set(k,e);})));
  const songsN=[...sm.values()].reduce((n,s)=>n+s.n,0), topSongs=[...sm.values()].filter(s=>s.n>1).sort((a,b)=>b.n-a.n);
  const guests=[];past.forEach(g=>Object.entries(g.sets||{}).forEach(([b,x])=>x.songs.forEach(t=>{if(t.w)guests.push({g,b,t:t.t,w:t.w});})));
  sub.textContent=past.length?`${past.length} gig${past.length==1?"":"s"}, ${sets} set${sets==1?"":"s"} and ${newActs.length} act${newActs.length==1?"":"s"} I'd never seen before.`:`${up.length} gig${up.length==1?"":"s"} booked so far.`;
  $("app").innerHTML=tabs+(past.length?`<div class="stats"><div class="stat"><b>${past.length}</b><small>Gigs</small></div><div class="stat"><b>${sets}</b><small>Sets seen</small></div><div class="stat"><b>${newActs.length}</b><small>New acts</small></div><div class="stat"><b>${songsN}</b><small>Songs heard</small></div></div>
  <div class="two"><div class="card"><h3>Top venues</h3>${bars(vc.slice(0,6),k=>vq(...k.split("|")),k=>k.replace("|"," · "))}</div><div class="card"><h3>Most seen this year</h3>${bars(bc.slice(0,6),bq)}</div></div>`:"")+
  (up.length?`<h2>Coming up <span class="count">${up.length}</span></h2>${up.map(g=>gigHTML(g,true)).join("")}`:"")+
  (past.length?`<h2>Gigs <span class="count">${past.length}</span></h2>${past.map(g=>gigHTML(g)).join("")}`:"")+
  (newActs.length?`<h2>New for me this year <span class="count">${newActs.length}</span></h2><div class="chips">${newActs.sort().map(b=>`<a href="${bq(b)}">${esc(b)}</a>`).join("")}</div>`:"")+
  (topSongs.length?`<h2>Songs I heard more than once</h2><div class="chips">${topSongs.slice(0,30).map(s=>`<a href="${bq(s.b)}">${esc(s.t)} <small>${esc(s.b)} · ${s.n}×</small></a>`).join("")}</div>`:"")+
  (guests.length?`<h2>Guest appearances <span class="count">${guests.length}</span></h2><div class="guests">${guests.map(x=>`<a class="gst" href="${gq(x.g)}"><b>${esc(x.w)}</b><span>joined ${esc(x.b)} for “${esc(x.t)}”</span></a>`).join("")}</div>`:"");
},

stats(){
  const yc=new Map(tally(PAST,g=>[g.date.slice(0,4)])), lastY=+todayISO.slice(0,4), max=Math.max(...yc.values());
  let yh="";for(let y=+first;y<=lastY;y++){const n=yc.get(String(y))||0;yh+=n?`<a href="${yq(y)}" title="${y}: ${n} gig${n==1?"":"s"}" style="height:${Math.max(n/max*100,4)}%"></a>`:`<span title="${y}: none" style="height:2%"></span>`;}
  const busiest=[...yc].sort((a,b)=>b[1]-a[1])[0];
  $("app").innerHTML=`
  <div class="stats">
    <div class="stat"><b>${PAST.length}</b><small>Gigs</small></div>
    <div class="stat"><b>${PAST.reduce((n,g)=>n+g.bands.length,0)}</b><small>Sets seen</small></div>
    <div class="stat"><b>${busiest[0]}</b><small>Busiest year (${busiest[1]})</small></div>
    <div class="stat"><b>${cityCounts().length}</b><small>Towns &amp; cities</small></div>
  </div>
  <h2 style="margin-top:28px">Year in review <span class="count">tap a year</span></h2>
  <div class="yrev">${[...new Set(ALL.map(g=>g.date.slice(0,4)))].sort().reverse().map(y=>{const n=PAST.filter(g=>g.date.startsWith(y)).length,u=UP.filter(g=>g.date.startsWith(y)).length;return `<a href="${yq(y)}"><b>${y}</b><span>${n?n+" gig"+(n==1?"":"s"):u+" booked"}</span></a>`;}).join("")}</div>
  <div class="card" style="margin-top:20px"><h3>Gigs per year</h3><div class="years">${yh}</div><div class="ylabels"><span>${first}</span><span>${lastY}</span></div></div>
  <div class="two">
    <div class="card"><h3>Most seen</h3>${bars(bandCounts().slice(0,15),bq)}</div>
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
document.addEventListener("click",e=>{const lb=e.target.closest("[data-lb]");if(lb){e.preventDefault();const d=document.createElement("div");d.className="lightbox";d.innerHTML=`<img src="${lb.getAttribute("href")}" alt="">`;d.onclick=()=>d.remove();document.body.append(d);return;}const m=e.target.closest("[data-more]");if(m){m.nextElementSibling.hidden=false;m.remove();return;}if(e.target.closest("a,button"))return;const c=e.target.closest(".gig[data-href]");if(c)location.href=c.dataset.href;});
})();
;(()=>{const n=document.querySelector("nav.top a.link.on");if(n&&innerWidth<=700){const w=n.parentElement;w.scrollLeft=n.offsetLeft-w.clientWidth/2+n.offsetWidth/2;}})();
