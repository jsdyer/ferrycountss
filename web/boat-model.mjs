import { pairedDays, routes } from "./tides-model.mjs";

export function playableDays(archive) {
  return Object.entries(routes).flatMap(([route, { morning, name }]) =>
    pairedDays(archive.routes[route])
      .filter(day => day.totals[1] >= 2)
      .map(day => ({ ...day, route, name, morning })));
}

// Present a few contrasting examples first, then cycle through the rest.
export function orderedDays(archive) {
  const days = playableDays(archive);
  const highlights = [
    days.find(d => d.route === "woodside" && d.date === routes.woodside.start),
    days.find(d => d.route === "alderney" && d.date === routes.alderney.start),
    days.find(d => d.route === "woodside" && d.reverse),
    days.find(d => d.route === "woodside" && d.same && d.date !== routes.woodside.start),
    days.find(d => d.route === "alderney" && d.reverse),
    days.reduce((a,b) => b.totals[1] > a.totals[1] ? b : a, days[0])
  ];
  return [...new Set([...highlights.filter(Boolean), ...days])];
}

export function boatState(days, search, hash) {
  const p = new URLSearchParams(hash.slice(1));
  const route = p.get("boats");
  // Keep legacy passenger profiles, sailings and explicitly linked day views.
  const query = new URLSearchParams(search);
  if (["harbour","crossing","date","show"].some(k => query.has(k)) ||
      (hash && !Object.hasOwn(routes,route)) || days.length === 0) return null;
  const day = days.find(d => d.route === route && d.date === p.get("day")) ||
    days.find(d => d.route === route && d.date === routes[route].start) || days[0];
  const answered = p.get("view") === "answer";
  const hour = answered && p.get("hour") === String(day.morning) ? 0 : 1;
  return {day, answered, hour};
}

export function boatHash(day, answered, hour=1) {
  const p = new URLSearchParams({boats:day.route,view:answered ? "answer" : "play"});
  if (day.date !== routes[day.route].start) p.set("day",day.date);
  if (answered && hour===0) p.set("hour",day.morning);
  return "#" + p;
}

export function picks(day) {
  // Reuse the morning count as a decoy when plausible. Spread out near ties.
  const count = day.counts[1][0], total = day.totals[1], morning = day.counts[0][0];
  const values = [count];
  for (const n of [Math.floor(total/2), morning, Math.round(total*.2), Math.round(total*.8), 0, total]) {
    if (n <= total && values.every(v => Math.abs(v - n) >= Math.max(1, total*.09))) values.push(n);
    if (values.length === 3) break;
  }
  // Keep each date reproducible when shared while varying the answer position.
  const slot = (Number(day.date.slice(-2)) + day.morning - 1) % values.length;
  return [...values.slice(-slot), ...values.slice(0,-slot)];
}

export function split(day, value) {
  const total = day.totals[1];
  const left = Math.max(0, Math.min(total, Math.round(value)));
  return {left, right:total-left, fraction:left/total};
}
