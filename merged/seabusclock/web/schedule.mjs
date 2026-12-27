export function clock(minutes) {
  const n = ((minutes % 1440) + 1440) % 1440;
  const hh = Math.floor(n / 60),
    mm = String(n % 60).padStart(2, "0");
  return (
    (hh % 12 || 12) +
    ":" +
    mm +
    " " +
    (hh < 12 ? "am" : "pm") +
    (minutes >= 1440 ? " (+1 day)" : "")
  );
}
export function adjacent(day, offset) {
  const date = new Date(day + "T12:00:00Z");
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
}
// B.C. kept UTC−7 after the March 2026 change. Older Intl databases
// roll Vancouver back in November, shifting some trips to the prior day.
// https://news.gov.bc.ca/releases/2026CITZ0009-001073
export function vancouverTime(now = new Date()) {
  const zone = now >= Date.UTC(2026, 2, 8, 10)
    ? "Etc/GMT+7" // IANA fixed offsets reverse the sign
    : "America/Vancouver";
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(now);
  const { year, month, day, hour, minute } = Object.fromEntries(
    parts.map(({ type, value }) => [type, value])
  );
  return { date: year + "-" + month + "-" + day, time: hour + ":" + minute };
}
export function localToday() {
  return vancouverTime().date;
}
export function serviceSets(data, day) {
  return [-1, 0, 1].flatMap((offset) =>
    (data.calendar[adjacent(day, offset)] || []).map((id) => ({
      group: data.events[id],
      offset: offset * 1440,
    })),
  );
}
export function chooseDate(data, today = localToday()) {
  return today < data.start ? data.start : today > data.end ? data.end : today;
}
export function mins(time) {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}
