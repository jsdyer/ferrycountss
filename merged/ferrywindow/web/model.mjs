// All progress runs from 0 at the selected departure to 1 at the other terminal.
export const clamp = x => Math.min(1, Math.max(0, x));

export function windowGuide(route, reverse, side) {
  const bank = (side === 'left') !== reverse ? 'west' : 'east';
  return route.sights.filter(s => s.bank === bank)
    .map(s => ({...s, at: reverse ? 1 - s.at : s.at}))
    .sort((a, b) => a.at - b.at);
}

export function closest(sights, fraction) {
  return sights.reduce((best, s, i) =>
    Math.abs(fraction - s.at) < Math.abs(fraction - sights[best].at) ? i : best, 0);
}

// Local tangent plane, suitable for this 1.54 km corridor. Distance is measured
// from the bounded segment, so a user far beyond a dock is rejected too.
export function locate(route, reverse, position, now) {
  const {latitude, longitude, accuracy} = position.coords;
  const {maxAge, maxError, maxDistance} = route.fix;
  if (![latitude, longitude, accuracy, position.timestamp].every(Number.isFinite)
      || accuracy < 0 || accuracy > maxError || now - position.timestamp > maxAge) {
    return {error: 'Location is too old or imprecise. Try again in the open or move the slider.'};
  }
  const [a, b] = route.terminals;
  const lonScale = 111195 * Math.cos((a.lat + b.lat) * Math.PI / 360);
  const x = (longitude - a.lon) * lonScale, y = (latitude - a.lat) * 111195;
  const dx = (b.lon - a.lon) * lonScale, dy = (b.lat - a.lat) * 111195;
  const fraction = clamp((x * dx + y * dy) / (dx * dx + dy * dy));
  if (Math.hypot(x - fraction * dx, y - fraction * dy) > maxDistance) {
    return {error: 'Outside the Halifax–Alderney crossing. Try the preview or move the slider.'};
  }
  return {fraction: reverse ? 1 - fraction : fraction, accuracy: Math.ceil(accuracy)};
}

const pad = x => String(x).padStart(2, '0');

export function clock(seconds, full = false) {
  const t = Math.round(seconds);
  const h = Math.floor(t / 3600);
  return (full || h ? pad(h) + ':' : '') + pad(Math.floor(t / 60) % 60) + ':' + pad(t % 60);
}

export function parseTime(value) {
  const m = /^(?:(\d{1,2}):)?(\d{1,2}):([0-5]\d)$/.exec(value.trim());
  if (!m || (m[1] && Number(m[2]) > 59)) return NaN;
  return Number(m[1] || 0) * 3600 + Number(m[2]) * 60 + Number(m[3]);
}

export function cueTimes(sights, duration) {
  return sights.map(s => Math.round(duration * s.at));
}

export function subtitles(sights, duration, times, format) {
  if (!Number.isInteger(duration) || duration <= 0 || times.length !== sights.length ||
      times.some((t, i) => !Number.isInteger(t) || t < 0 || t >= duration || (i && t <= times[i - 1]))) {
    throw new RangeError('Use increasing cue times within the video.');
  }
  const vtt = format === 'vtt';
  const stamp = t => clock(t, true) + (vtt ? '.000' : ',000');
  return (vtt ? 'WEBVTT\n\n' : '') + sights.map((s, i) => {
    const start = times[i], end = Math.min(start + 7, times[i + 1] ?? duration);
    return [i + 1, stamp(start) + ' --> ' + stamp(end), s.name, s.caption, ''].join('\n');
  }).join('\n');
}
