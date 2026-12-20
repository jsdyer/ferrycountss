import {restore, plotHours} from "./hourly.mjs";
import { by, row, options, read, comma } from "./transit-ui.mjs";
import { profile, peak } from "./sea-model.mjs";
const hour = (h) => String(h).padStart(2, "0") + ":00";
try {
  const data = await read("seabus");
  options(
    by("syear"),
    data.years
      .slice()
      .reverse()
      .map((v) => [v, v]),
  );
  by("sea-edition").textContent =
    "Performance review " +
    data.edition +
    " · retrieved " +
    data.retrieved +
    " · Pacific time";
  restore("vancouver");
  if (typeof data.source==="string" && data.source.startsWith("https://www.translink.ca/")) {
    by("volume-source").href=data.source;
    by("volume-source").hidden=false;
  }
  function draw() {
    const dirs = ["Southbound", "Northbound"],
      stats = profile(
        data,
        by("syear").value,
        by("sseason").value,
        by("sday").value,
      );
    const findings = dirs.map((dir) => {
      const best = peak(stats[dir]);
      return best
        ? dir +
            " peaks at " +
            hour(best[0]) +
            " with " +
            comma(best[1]) +
            " average passengers."
        : dir + " has no reported volume.";
    });
    by("speak").textContent = findings.join(" ");
    by("srows").replaceChildren();
    const series=dirs.map(d=>Array.from({length:24},(_,h)=>stats[d]?.[h]));
    for (let h = 0; h < 24; h++) {
      by("srows").append(row([hour(h), ...series.map(values=>comma(values[h]))]));
    }
    plotHours("vancouver",["Southbound to Waterfront","Northbound to Lonsdale Quay"],series);
  }
  for (const id of ["syear", "sseason", "sday"])
    by(id).addEventListener("change", draw);
  draw();
} catch {
  by("speak").textContent = "Seasonal passenger figures could not load.";
}
