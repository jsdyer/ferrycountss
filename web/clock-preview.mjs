import { by, node } from "./transit-ui.mjs";
import { sailings } from "./seabusclock/model.mjs";
import { chooseDate, clock } from "./seabusclock/schedule.mjs";

// Only request the public timetable on the Vancouver view. Its service
// date is independent of the chart's historical season and day grouping.
const date = by("clock-day");
const results = by("clock-legs");
const terminals = ["Lonsdale Quay", "Waterfront"];
let schedule, loading = false;

function show() {
  if (by("harbour").value !== "vancouver") return;
  if (!schedule) {
    if (!loading) load();
    return;
  }
  if (!date.value || !date.validity.valid) {
    results.textContent = "Choose a service date within the published timetable.";
    return;
  }
  const hour = Number(by("vancouver-hour")?.value ?? 8);
  const time = String(hour).padStart(2, "0") + ":00";
  by("clock-heading").textContent = "Scheduled crossings from " + time + " Pacific";
  results.replaceChildren();
  for (const [index, terminal] of terminals.entries()) {
    const [next, following] = sailings(schedule, date.value, terminal, hour * 60);
    const card = node("div");
    const heading = node("h3", terminal + " → " + terminals[1 - index]);
    card.append(heading);
    if (next) {
      card.append(node("strong", clock(next[0]) + " → " + clock(next[1])));
      card.append(node("p", following ? "Miss it? The next departure is " +
        (following[0] - next[0]) + " minutes later." : "No later departure in the available timetable."));
    } else {
      card.append(node("p", "No further departures in this date and next-day timetable."));
    }
    const link = node("a", "All sailings from " + terminal + " →");
    const params = new URLSearchParams({ terminal, date: date.value, time });
    for (const id of ["syear", "sseason", "sday"]) params.set(id, by(id).value);
    link.href = "./seabusclock/#" + params;
    card.append(link);
    results.append(card);
  }
}

async function load() {
  loading = true;
  try {
    const response = await fetch("./seabusclock/data/schedule.json");
    if (!response.ok) throw Error("Missing SeaBus timetable");
    schedule = await response.json();
    date.min = schedule.start;
    date.max = schedule.end;
    date.value = chooseDate(schedule);
    date.disabled = false;
    by("clock-edition").textContent =
      `TransLink timetable ${schedule.start} – ${schedule.end} · retrieved ${schedule.retrieved}`;
    show();
  } catch {
    schedule = null;
    results.textContent = "The timetable could not load. Try the SeaBus Clock link below.";
  } finally {
    loading = false;
  }
}

by("harbour").addEventListener("change", show);
by("vancouver-picker").addEventListener("seabus-hour", show);
date.addEventListener("change", show);
show();
