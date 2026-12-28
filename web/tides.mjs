import { boatHash } from "./boat-model.mjs";
import { routes, selection, nextMatching, href, sourceLink } from "./tides-model.mjs";

const get = id => document.getElementById("tides-"+id);
const panel = document.getElementById("tides");
const number = n => n.toLocaleString("en-CA");
const dateFormat = new Intl.DateTimeFormat("en-CA",{weekday:"short",month:"short",day:"numeric",year:"numeric",timeZone:"UTC"});
const hourText = h => h===16 ? "4 p.m." : h+" a.m.";
function node(tag,cls,text) {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (text!=null) el.textContent = text;
  return el;
}

function mount(archive) {
  let state = selection(archive,location.search);
  function chooseRoute() {
    const {days,route} = state;
    get("route").value = route;
    get("day").replaceChildren(...days.map(({date})=>
      new Option(dateFormat.format(new Date(date+"T12:00:00Z")),date)));
    render();
  }

  function render() {
    const {route,index,days,totals} = state;
    const {name,morning} = routes[route];
    const day = days[index];
    const hours = [morning,16].map(hourText);
    const peak = Math.max(1,...day.totals);
    get("day").value = day.date;
    get("stamp").textContent = get("day").selectedOptions[0].text;
    for (const [id,prop] of [["equal","same"],["reverse","reverse"]]) {
      const next = nextMatching(days,index,prop);
      get(id).disabled = next<0 || (next===index && !totals);
    }
    get("link").href = href(route,day.date,totals);
    get("play").href = "./"+boatHash({...day,route}, false);
    get("window").hidden = route !== "alderney";
    if (route === "alderney") {
      for (const from of ["halifax","alderney"]) {
        get(from).href = "./ferrywindow/?" + new URLSearchParams({from,date:day.date});
      }
    }
    get("source").href = sourceLink(route,day.date);
    get("total").setAttribute("aria-pressed",String(totals));
    get("split").setAttribute("aria-pressed",String(!totals));
    get("hours").replaceChildren();
    get("math").replaceChildren();
    day.counts.forEach(([a,b],i)=>{
      const card = node("div","cross-card");
      const total = a+b;
      const heading = node("h3");
      heading.append(node("span",null,hours[i]),node("strong",null,number(total)+" boardings"));
      const scene = node("div","cross-scene");
      const labels = node("div","cross-labels");
      const rail = node("div","cross-rail");
      rail.setAttribute("aria-hidden","true");
      const fill = node("div",totals?"cross-all":"cross-half");
      if (total===0) rail.classList.add("cross-empty");
      fill.style.width = (totals ? 100*total/peak : total ? 100*a/total : 0)+"%";
      rail.append(fill);
      if (totals) {
        labels.append(node("strong",null,"Both directions combined"));
      } else {
        labels.append(node("strong",null,"← To Halifax · "+number(a)),node("strong",null,number(b)+" · To "+name+" →"));
      }
      card.append(heading,scene,labels,rail);
      get("hours").append(card);
      const math = node("div");
      math.append(node("strong",null,hours[i]));
      for (const j of [0,1]) {
        const sum = day.groups[i*2+j].map(number).join(" + ");
        math.append(node("div",null,"To "+(j?name:"Halifax")+" · "+sum+" = "+number(day.counts[i][j])));
      }
      get("math").append(math);
    });
    const first = day.totals[0], last = day.totals[1];
    const gap = Math.abs(first-last);
    const lead = day.same ? number(first)+" boardings in each hour." :
      "The "+(first>last?hours[0]:hours[1])+" hour had "+number(gap)+" more "+(gap===1?"boarding":"boardings")+".";
    const share = i => (100*day.counts[i][0]/day.totals[i]).toFixed(1)+"%";
    get("result").textContent = lead+" "+(totals ?
      "Choose By direction to see where people were heading." :
      first && last ? "The share heading to Halifax went from "+share(0)+" to "+share(1)+"." :
      "An hour with no boardings has no direction share.");
    const flips = days.filter(d=>d.flip).length;
    get("pattern").textContent = totals ?
      "Each bar compares the combined count with the larger total. Try another weekday." :
      "On "+flips+" of "+days.length+" comparable weekdays, the busier direction was towards Halifax at "+
      hours[0]+" and towards "+name+" at 4 p.m."+(day.reverse?" This day went the other way.":"");
    get("sample").textContent = "From December 2025 through November 2026, "+days.length+
      " Monday–Friday dates had a count in both directions at "+hours[0]+" and 4 p.m. We include reported zeroes and holidays with records. We skip incomplete pairs. A recorded hour can still lack individual departures.";
  }
  get("route").onchange = ()=>{
    state=selection(archive,"?crossing="+get("route").value+(state.totals?"&show=totals":""));
    chooseRoute();
  };
  get("day").onchange = ()=>{state.index=get("day").selectedIndex;render();};
  get("total").onclick = ()=>{state.totals=true;render();};
  get("split").onclick = ()=>{state.totals=false;render();};
  for (const [id,prop] of [["equal","same"],["reverse","reverse"]]) {
    get(id).onclick=()=>{
      const next = nextMatching(state.days,state.index,prop);
      if (next<0) return;
      state.index=next;
      state.totals=false;
      render();
    };
  }
  chooseRoute();
  panel.hidden=false;
  if (location.hash==="#tides") panel.scrollIntoView({block:"start"});
}

try {
  const embedded = document.getElementById("boat-archive")?.textContent;
  if (embedded?.startsWith("{")) mount(JSON.parse(embedded));
  else {
    const response = await fetch("./data/tides.json");
    if (!response.ok) throw Error("Missing ferry comparison");
    mount(await response.json());
  }
} catch {
  panel.replaceChildren(node("p",null,"The two-hour comparison could not load. Try the full hourly explorer below."));
  panel.hidden=false;
}
