import {route} from './route.mjs';
import {clamp, clock, closest, locate, parseTime, cueTimes, subtitles, windowGuide} from './model.mjs';

const el = id => document.getElementById(id);
const buttonText = (button, active, start, stop) => {
  button.textContent = active ? stop : start;
  button.setAttribute('aria-pressed', String(active));
};
const passive = 'Move the slider or choose a numbered sight. The order is a guide to where to look.';
let sights, reverse, side, active, fraction = 0;
let timer, watch, watchToken = 0, playing = '', lastMode = 'Manual';
const edits = new Map();

function render() {
  const percent = Math.round(fraction * 100);
  el('mode').textContent = (playing || lastMode) + ' ' + clock(route.seconds * fraction);
  el('percent').textContent = percent + '%';
  el('progress').value = Math.round(fraction * 1000);
  el('progress').setAttribute('aria-valuetext', percent + '% towards ' + el('end').textContent);
  el('progress').style.setProperty('--played', fraction * 100 + '%');
  el('boat').style.left = 'calc(2% + ' + fraction + ' * (96% - var(--width, 15%)))';
  const index = closest(sights, fraction);
  if (index === active) return;
  active = index;
  const item = sights[index];
  Array.from(el('places').children).forEach((b, i) => b.setAttribute('aria-current', String(i === index)));
  el('counter').textContent = side + ' window · ' + (index + 1) + ' / ' + sights.length;
  el('sight').textContent = item.name;
  el('tip').textContent = item.tip;
  el('fact').textContent = item.fact;
  el('source').textContent = 'Source · ' + item.source;
  el('source').href = item.url;
  el('prev').disabled = index === 0;
  el('next').disabled = index === sights.length - 1;
}

function syncButtons() {
  buttonText(el('demo'), playing === 'Demo', route.seconds / route.demoSpeed + 's preview', 'Pause preview');
  buttonText(el('clock'), playing === 'Clock', fraction === 1 ? 'Start again' : (fraction ? 'Resume clock' : 'Start clock'), 'Pause clock');
  buttonText(el('gps'), playing === 'GPS', 'Use GPS', 'Stop GPS');
}

function stop(note = '') {
  if (watch != null) navigator.geolocation.clearWatch(watch);
  watch = null;
  watchToken++;
  clearInterval(timer);
  lastMode = playing ? 'Paused' : 'Manual';
  playing = '';
  el('status').textContent = note;
  syncButtons();
  render();
}

function manual(at) {
  fraction = clamp(at);
  stop();
  lastMode = 'Manual';
  render();
}

function play(mode, speed) {
  if (playing === mode) return stop('Paused. Use the slider or resume from here.');
  stop();
  if (fraction === 1) fraction = 0;
  playing = mode;
  syncButtons();
  const initial = fraction, start = Date.now();
  el('status').textContent = mode === 'Demo'
    ? 'Preview at ' + speed + '× speed. The clock shows scheduled crossing time.'
    : 'Running at normal speed. The clock is an estimate. Adjust the slider if needed.';
  render();
  timer = setInterval(() => {
    fraction = clamp(initial + (Date.now() - start) * speed / 1000 / route.seconds);
    if (fraction === 1) {
      stop('End of the guide. Choose another window or restart the crossing.');
      lastMode = 'End';
    }
    render();
  }, 150);
}

function gps() {
  if (playing === 'GPS') return stop('GPS stopped.');
  stop();
  if (!navigator.geolocation) return stop('Location unavailable. Use the slider or clock instead.');
  const token = watchToken;
  el('status').textContent = 'Waiting for a location fix. The time shown is a guide estimate.';
  playing = 'GPS';
  syncButtons();
  const report = pos => {
    if (token !== watchToken) return;
    const result = locate(route, reverse, pos, Date.now());
    if (result.error) return stop(result.error);
    fraction = result.fraction;
    render();
    el('status').textContent = 'Following your position. Reported accuracy ±' + result.accuracy +
      ' m. Time is the estimate at this point, not elapsed time.';
  };
  const fail = error => {
    if (token !== watchToken) return;
    stop((error.code === 1 ? 'Location permission declined.' : 'Couldn’t get a location fix.') +
      ' The clock and slider still work.');
  };
  try {
    watch = navigator.geolocation.watchPosition(report, fail,
      {enableHighAccuracy: true, timeout: 15000, maximumAge: 8000});
  } catch { fail({}); }
}

function prepareBoardings() {
  if (!el('counts-home')) return () => {};
  const days = JSON.parse(el('alderney-days').textContent);
  const params = new URLSearchParams(location.search);
  const requested = params.get('date');
  const day = requested && Object.hasOwn(days, requested) ? requested : Object.keys(days).at(-1);
  const back = '../?crossing=alderney&date=' + day + '#tides';
  el('counts-home').href = back;
  el('counts-back').href = back;
  el('counts-day').textContent = new Date(day + 'T12:00:00Z').toLocaleDateString('en-CA', {
    weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC'
  });
  if (params.get('from') === 'alderney') {
    document.querySelector('input[name=from][value=alderney]').checked = true;
  }
  el('boardings').hidden = false;
  return () => {
    const index = reverse ? 0 : 1;
    el('counts-heading').textContent = 'Boardings from ' + el('start').textContent;
    el('counts-am').textContent = days[day][index].toLocaleString('en-CA');
    el('counts-pm').textContent = days[day][index + 2].toLocaleString('en-CA');
  };
}

const showBoardings = prepareBoardings();

function selectWindow() {
  const newReverse = document.querySelector('input[name=from]:checked').value === 'alderney';
  const newSide = document.querySelector('input[name=side]:checked').value;
  if (sights && newReverse !== reverse) manual(0);
  reverse = newReverse;
  side = newSide;
  sights = windowGuide(route, reverse, side);
  active = -1;
  el('start').textContent = route.terminals[Number(reverse)].name;
  el('end').textContent = route.terminals[Number(!reverse)].name;
  showBoardings();
  const svg = 'http://www.w3.org/2000/svg';
  el('places').replaceChildren(...sights.map((s, i) => {
    const button = document.createElement('button');
    const label = document.createElement('span');
    button.type = 'button';
    button.title = s.name;
    button.setAttribute('aria-label', 'View ' + (i + 1) + ', ' + s.name);
    const art = document.createElementNS(svg, 'svg');
    art.setAttribute('aria-hidden', 'true');
    art.setAttribute('viewBox', '0 0 200 170');
    art.setAttribute('preserveAspectRatio', 'xMidYMax meet');
    const use = document.createElementNS(svg, 'use');
    use.setAttribute('href', './sights.svg#' + s.art);
    art.append(use);
    label.textContent = i + 1;
    button.append(art, label);
    button.addEventListener('click', () => manual(s.at));
    return button;
  }));
  render();
  syncButtons();
  captionEditor();
}

// Keep timing changes in this tab, independently for each direction and window.
const viewKey = () => el('start').textContent.toLowerCase() + '-' + side;

function captionEditor() {
  el('subtitleTrip').textContent = el('start').textContent + ' to ' + el('end').textContent + ' · ' + side + ' window';
  const duration = parseTime(el('duration').value);
  if (!edits.has(viewKey())) edits.set(viewKey(), cueTimes(sights, duration >= 15 ? duration : route.seconds).map(t => clock(t)));
  const times = edits.get(viewKey());
  el('cues').replaceChildren(...sights.map((s, i) => {
    const row = document.createElement('label'), name = document.createElement('strong');
    const description = document.createElement('span'), text = document.createElement('small');
    const input = document.createElement('input');
    name.textContent = s.name;
    text.textContent = s.caption;
    description.append(name, text);
    row.className = 'cue';
    input.type = 'text';
    input.value = times[i];
    input.maxLength = 8;
    input.spellcheck = false;
    input.setAttribute('aria-label', s.name + ' start time');
    input.addEventListener('input', () => { times[i] = input.value; checkTimes(); });
    row.append(description, input);
    return row;
  }));
  checkTimes();
}

function checkTimes() {
  const seconds = parseTime(el('duration').value);
  let message = '';
  if (!Number.isFinite(seconds) || seconds < 15) {
    message = 'Enter a video length of at least 00:15. Use mm:ss or hh:mm:ss.';
  } else {
    try { subtitles(sights, seconds, edits.get(viewKey()).map(parseTime), 'srt'); }
    catch { message = 'Use mm:ss or hh:mm:ss. Each start must follow the previous one and come before the video ends.'; }
  }
  el('cueStatus').textContent = message;
  for (const button of document.querySelectorAll('[data-format]')) button.disabled = !!message;
  return !message;
}

function save(format) {
  if (!checkTimes()) return;
  const text = subtitles(sights, parseTime(el('duration').value), edits.get(viewKey()).map(parseTime), format);
  const type = format === 'vtt' ? 'text/vtt' : 'application/x-subrip';
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], {type: type + ';charset=utf-8'}));
  a.download = 'ferry-' + viewKey() + '.' + format;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}

el('duration').value = clock(route.seconds);
el('duration').addEventListener('input', () => {
  const duration = parseTime(el('duration').value);
  if (!Number.isFinite(duration) || duration < 15) { checkTimes(); return; }
  edits.clear();
  captionEditor();
});
el('retime').addEventListener('click', () => {
  const seconds = parseTime(el('duration').value);
  if (!Number.isFinite(seconds) || seconds < 15) el('duration').value = clock(route.seconds);
  edits.delete(viewKey());
  captionEditor();
});
for (const button of document.querySelectorAll('[data-format]')) {
  button.addEventListener('click', () => save(button.dataset.format));
}
for (const radio of document.querySelectorAll('.choice input')) radio.addEventListener('change', selectWindow);
el('progress').addEventListener('input', event => manual(event.target.value / 1000));
el('prev').addEventListener('click', () => manual(sights[active - 1].at));
el('next').addEventListener('click', () => manual(sights[active + 1].at));
el('reset').addEventListener('click', () => manual(0));
el('demo').addEventListener('click', () => play('Demo', route.demoSpeed));
el('clock').addEventListener('click', () => play('Clock', 1));
el('gps').addEventListener('click', gps);
function hide() {
  if (playing === 'GPS') stop('GPS stopped when you left this tab.');
  if (playing === 'Demo') stop('Preview paused.');
}
document.addEventListener('visibilitychange', () => { if (document.hidden) hide(); });
window.addEventListener('pagehide', hide);

el('review').textContent = 'Reviewed ' + route.reviewed + '. Transit feed ' + route.feed +
  ', stops ' + route.terminals.map(t => t.id).join(' and ') + '. The illustrations are original and schematic.';
el('timing').textContent = 'The clock spreads the guide over the scheduled ' + route.seconds / 60 +
  ' minutes. The suggested viewing times are estimates. A sailing can take longer or less time.';
el('gpsInfo').textContent = 'GPS estimates progress along a straight line between terminals. The guide rejects positions over ' +
  route.fix.maxDistance + ' m from the line or with reported uncertainty above ' + route.fix.maxError + ' m.';
for (const s of route.sights) {
  const link = document.createElement('a'), row = document.createElement('li');
  link.href = s.url;
  link.textContent = s.name + ' · ' + s.source;
  row.append(link);
  el('links').append(row);
}

el('offline').addEventListener('click', async () => {
  const button = el('offline'), status = el('offlineStatus');
  status.textContent = 'Saving the illustrated guide…';
  button.disabled = true;
  try {
    if (!navigator.serviceWorker) throw Error('No offline support');
    const registration = await navigator.serviceWorker.register('./offline.js', {scope: './'});
    const worker = registration.installing || registration.waiting || registration.active;
    if (worker.state !== 'activated') await new Promise((resolve, reject) => {
      const timer = setTimeout(reject, 25000);
      worker.addEventListener('statechange', () => {
        if (worker.state === 'activated') { clearTimeout(timer); resolve(); }
        if (worker.state === 'redundant') { clearTimeout(timer); reject(); }
      });
    });
    const channel = new MessageChannel();
    const ready = await new Promise((resolve, reject) => {
      const timer = setTimeout(reject, 20000);
      channel.port1.onmessage = event => { clearTimeout(timer); resolve(event.data); };
      worker.postMessage('save', [channel.port2]);
    });
    if (!ready) throw Error('No cache');
    status.textContent = 'Saved. Bookmark this page and open it in the same browser, even offline.';
    button.textContent = 'Refresh offline copy';
  } catch {
    status.textContent = 'Offline saving failed. Check your connection and browser storage. You can keep this tab open instead.';
  } finally { button.disabled = false; }
});

selectWindow();
el('status').textContent = passive;
const revealSources = () => {
  if (location.hash === '#sources') el('sources').open = true;
};
document.querySelector('a[href="#sources"]').addEventListener('click', () => { el('sources').open = true; });
window.addEventListener('hashchange', revealSources);
revealSources();
