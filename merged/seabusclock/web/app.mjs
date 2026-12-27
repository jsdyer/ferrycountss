import { updateChartLink } from "./harbour.mjs";
import { chooseDate, clock, vancouverTime, mins } from "./schedule.mjs";
import { by, node, row, read } from "./ui.mjs";
import { sailings } from "./model.mjs";

function crossingStop(label, terminal, minutes) {
  const stop = node("p", null, "crossing-stop");
  stop.append(node("span", `${label} ${terminal}`), node("strong", clock(minutes)));
  return stop;
}

try {
  const data = await read("schedule"),
    date = by("date");
  date.min = data.start;
  date.max = data.end;
  const preset = document.body.dataset;
  const local = vancouverTime();
  if (preset.terminal) by("terminal").value = preset.terminal;
  date.value = preset.scheduleDate >= data.start && preset.scheduleDate <= data.end
    ? preset.scheduleDate : chooseDate(data, local.date);
  if (!preset.terminal && date.value === local.date) {
    by("time").value = local.time;
  }
  // Timetable examples have fixed initial choices. Only the main Clock
  // accepts a handoff, and only supported values become form inputs.
  if (!preset.terminal) {
    const values = new URLSearchParams(location.hash.slice(1));
    const terminal = values.get("terminal");
    if (["Waterfront", "Lonsdale Quay"].includes(terminal)) by("terminal").value = terminal;
    const selected = values.get("date");
    if (Object.hasOwn(data.calendar, selected)) date.value = selected;
    const time = values.get("time");
    if (/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time)) by("time").value = time;
  }
  updateChartLink();
  by("edition").textContent =
    "Schedule " +
    data.start +
    " – " +
    data.end +
    " · retrieved " +
    data.retrieved;
  function draw() {
    by("sailrows").replaceChildren();
    const finding = by("finding");
    const from = by("time").value;
    if (
      !date.value ||
      date.value < data.start ||
      date.value > data.end ||
      !from
    ) {
      finding.textContent =
        "Choose a date within the published timetable and a departure time.";
      return;
    }
    const terminal = by("terminal").value;
    const list = sailings(data, date.value, terminal, mins(from));
    if (!list.length) {
      finding.textContent = "No remaining departures in this date and next-day timetable.";
      return;
    }

    const destination = terminal === "Waterfront" ? "Lonsdale Quay" : "Waterfront";
    const [[departure, arrival], following] = list;
    const title = node("p", `Next scheduled departure · ${date.value} from ${clock(mins(from))}`);
    const crossing = node("div", null, "crossing");
    const route = node("span", null, "crossing-route");
    route.setAttribute("aria-hidden", "true");
    crossing.append(
      crossingStop("Departs from", terminal, departure),
      route,
      crossingStop("Arrives at", destination, arrival),
    );
    const followUp = node("p", following
      ? `The following sailing is ${following[0] - departure} minutes later.`
      : "No following sailing in the available timetable.");
    finding.replaceChildren(title, crossing, followUp);

    by("sailrows").replaceChildren(
      ...list
        .filter(
          ([departure], index) =>
            departure < 1440 || index === 0 || index < list.length - 1,
        )
        .map(([dep, arr], i) =>
          row([
            clock(dep),
            clock(arr),
            list[i + 1] ? list[i + 1][0] - dep + " min" : "—",
          ]),
        ),
    );
  }
  for (const id of ["terminal", "date", "time"])
    by(id).addEventListener("change", draw);
  draw();
} catch {
  by("finding").textContent = "The timetable could not load.";
}
