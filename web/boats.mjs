import { by, comma, node } from "./transit-ui.mjs";
import { orderedDays, boatState, boatHash, picks, split } from "./boat-model.mjs";
import { href, routes } from "./tides-model.mjs";

const el = id => by("boat-"+id);
const date = new Intl.DateTimeFormat("en-CA", {
  timeZone:"UTC", month:"short", day:"numeric", year:"numeric"
});
const formatDate = day => date.format(new Date(day.date+"T12:00:00Z"));
const totalText = n => comma(n)+(n === 1 ? " boarding" : " boardings");
const deckSize = 20;

function deck(id) {
  const group = el(id);
  for (let i=0; i<deckSize; i++) {
    const icon = document.createElementNS("http://www.w3.org/2000/svg","path");
    icon.setAttribute("d","M-3 94a3 3 0 1 0 6 0a3 3 0 1 0-6 0M-4 105v-4a4 4 0 0 1 8 0v4Z");
    icon.setAttribute("fill","#103749");
    icon.setAttribute("transform","translate("+(4.5+9*i)+" 0)");
    group.append(icon);
  }
  return count => {
    for (const [i,icon] of Array.from(group.children).entries()) {
      icon.classList.toggle("empty-seat", i >= count);
    }
  };
}

function mount(archive) {
  const days = orderedDays(archive);
  const initial = boatState(days,location.search,location.hash);
  if (!days.length) return;
  let { day, answered, hour } = initial || {day:days[0], answered:false, hour:1};
  const panel = by("boats"), slider = el("slide");
  const leftDeck = deck("in"), rightDeck = deck("out");
  const stateLink = () => boatHash(day, answered, hour);
  const hours = () => [day.morning+" a.m.", "4 p.m."];
  const directions = (a,b) => comma(a)+" to Halifax · "+comma(b)+" to "+day.name;

  function paint(left,right) {
    el("left").textContent = comma(left);
    el("right").textContent = comma(right);
    const total = left+right;
    const marks = total ? Math.round(deckSize*left/total) : 0;
    leftDeck(marks);
    rightDeck(total ? deckSize-marks : 0);
  }
  function move() {
    const {left,right,fraction} = split(day,+slider.value);
    paint(left,right);
    slider.setAttribute("aria-valuetext",directions(left,right));
    slider.style.setProperty("--amount",100*fraction+"%");
    el("check").textContent = "Check "+comma(left)+" to Halifax";
  }
  function reset() {
    slider.max = day.totals[1];
    slider.value = Math.floor(day.totals[1]/2);
    el("picks").hidden = false;
    el("exact").hidden = true;
    move();
  }
  function displayHour(i) {
    paint(...day.counts[i]);
    for (const [n,bar] of Array.from(el("bars").children).entries()) {
      bar.setAttribute("aria-pressed", n===i);
    }
    el("result").textContent = hours()[i]+" · "+directions(...day.counts[i]);
  }
  function answer(guess) {
    const [a,b] = day.counts[0];
    const [c,d] = day.counts[1];
    const changes = day.flip || day.reverse;
    el("question").textContent = changes ? "The crowd switched sides" :
      c===d ? "An even split at 4 p.m." : (c>d ? "Halifax" : day.name)+" led at 4 p.m.";
    el("bars").replaceChildren();
    day.counts.forEach(([left,right],i) => {
      const row = node("button");
      row.type = "button";
      row.setAttribute("aria-label",hours()[i]+", "+directions(left,right)+". Show this hour.");
      row.append(node("strong",hours()[i]),node("span",comma(left)));
      const rail = node("span",null,"boat-rail");
      const fill = node("span");
      if (left+right) fill.style.width = (100*left/(left+right))+"%";
      else rail.classList.add("no-boardings");
      rail.append(fill);
      row.append(rail,node("span",comma(right)));
      row.onclick = () => {
        hour = i;
        displayHour(i);
        el("copy").textContent = "Copy result";
        history.replaceState(null, "", stateLink());
      };
      el("bars").append(row);
    });
    const delta = Math.abs(c-guess);
    const feedback = guess == null ? "" : delta ? "Off by "+comma(delta)+". " : "Exactly right! ";
    const note = day.same ? totalText(a+b)+" in each hour." :
      totalText(a+b)+" at "+hours()[0]+" and "+comma(c+d)+" at 4 p.m.";
    el("takeaway").textContent = feedback + note + " Tap an hour to compare.";
    displayHour(hour);
  }
  function render(guess) {
    el("date").textContent = day.name+" ferry · "+formatDate(day);
    el("other").textContent = "To "+day.name;
    el("route").value = day.route;
    setOptions();
    el("day").value = day.date;
    el("open").href = href(day.route,day.date,false);
    el("copy").textContent = answered ? "Copy result" : "Copy challenge";
    el("guess").hidden = el("prompt").hidden = answered;
    el("replay").hidden = el("result").hidden = el("next").hidden = el("again").hidden = !answered;
    if (answered) answer(guess);
    else {
      el("question").textContent = "How many headed to Halifax?";
      el("prompt").textContent = totalText(day.totals[1])+" in the 4 p.m. hour";
      reset();
      el("picks").replaceChildren(...picks(day).map(n => {
        const pick = node("button",comma(n));
        pick.type = "button";
        pick.setAttribute("aria-label",comma(n)+" to Halifax");
        pick.onclick = () => reveal(n);
        return pick;
      }));
    }
    panel.hidden = false;
  }
  function reveal(guess) {
    answered = true;
    render(guess);
    history.replaceState(null, "", stateLink());
    el("result").focus({preventScroll:true});
  }
  function start(next) {
    day = next;
    hour = 1;
    answered = false;
    el("choose").open = false;
    render();
    history.replaceState(null, "", stateLink());
    window.scrollTo(0,0);
    el("question").focus({preventScroll:true});
  }
  function setOptions() {
    const entries = days.filter(d => d.route===el("route").value)
      .sort((a,b) => a.date.localeCompare(b.date));
    el("day").replaceChildren(...entries.map(d => new Option(formatDate(d),d.date)));
    el("day").value = routes[el("route").value].start;
  }
  el("route").replaceChildren(...Object.entries(routes).map(([key,route])=>new Option(route.name,key)));
  el("route").onchange = setOptions;
  el("play").onclick = () => start(days.find(d => d.route===el("route").value && d.date===el("day").value));
  el("source").textContent = "Halifax Transit · "+days.length+" weekday comparisons across both routes · Dec 2025 to Nov 2026 · Retrieved "+archive.retrieved+".";
  slider.oninput = () => {
    el("exact").hidden = false;
    el("picks").hidden = true;
    move();
  };
  slider.onkeydown = event => { if (event.key==="Enter") reveal(+slider.value); };
  el("check").onclick = () => reveal(+slider.value);
  el("reset").onclick = () => {reset();slider.focus({preventScroll:true});};
  el("again").onclick = () => start(day);
  el("next").onclick = () => start(days[(days.indexOf(day)+1)%days.length]);
  el("copy").onclick = async () => {
    const url = new URL(location.href);
    url.hash = stateLink();
    try {
      await navigator.clipboard.writeText(url.href);
      el("copy").textContent = "Copied!";
    } catch {
      history.replaceState(null,"",url);
      el("copy").textContent = "Copy page address";
    }
  };
  window.addEventListener("hashchange", () => {
    const requested = boatState(days,location.search,location.hash);
    if (requested) {
      ({day,answered,hour} = requested);
      render();
      window.scrollTo(0,0);
    } else {
      panel.hidden = true;
      if (location.hash==="#tides") by("tides").scrollIntoView();
    }
  });
  if (initial) render();
}

const archive = by("boat-archive").textContent;
if (archive.startsWith("{")) mount(JSON.parse(archive));
