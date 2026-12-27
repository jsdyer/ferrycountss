import test from 'node:test';
import assert from 'node:assert/strict';
import {route} from '../web/route.mjs';
import {clamp, clock, closest, locate, parseTime, cueTimes, subtitles, windowGuide} from '../web/model.mjs';
import {readFileSync} from 'node:fs';

const west = windowGuide(route, false, 'left');
const east = windowGuide(route, false, 'right');

test('outbound to Dartmouth and inbound to Halifax reverse order, bank and time', () => {
  const home = windowGuide(route, true, 'right');
  assert.deepEqual(home.map(s => s.name), west.map(s => s.name).reverse());
  assert.deepEqual(windowGuide(route, true, 'left').map(s => s.name), east.map(s => s.name).reverse());
  assert.equal(west[0].name, 'Historic Properties');
  assert.equal(east.at(-1).name, 'Ferry Terminal Park');
  assert.equal(home[0].name, 'Alderney Landing');
  assert.equal(closest(west, 0), 0);
  assert.equal(closest(west, 1), west.length - 1);
  assert.equal(closest(east, .25), 1);
  assert.equal(clamp(-3), 0);
  assert.equal(clamp(2), 1);
  for (let i = 0; i < home.length; i++) assert.equal(home[i].at, 1 - west.at(-1 - i).at);
});

test('configured sights have illustrations, sources and usable cue times', () => {
  const svg = readFileSync(new URL('../web/sights.svg', import.meta.url), 'utf8');
  assert.equal(new Set(route.sights.map(s => s.name)).size, route.sights.length);
  for (const s of route.sights) {
    assert.match(s.url, /^https:\/\//);
    assert.ok(svg.includes('<symbol id="' + s.art + '"'));
    assert.ok(s.at > 0 && s.at < 1);
    assert.ok(s.tip && s.fact && s.caption && s.source);
  }
  for (const reverse of [true, false]) for (const side of ['left','right']) {
    const guide = windowGuide(route, reverse, side);
    assert.ok(guide.length > 0);
    for (const duration of [15, route.seconds]) subtitles(guide, duration, cueTimes(guide, duration), 'srt');
  }
});

test('additional sight enters timing, selection and subtitle track', () => {
  const extra = {...west[0], name: 'Museum', at: .54};
  const guide = windowGuide({...route, sights: [...route.sights, extra]}, false, 'left');
  assert.equal(guide.length, west.length + 1);
  assert.equal(guide[closest(guide, .54)].name, extra.name);
  const output = subtitles(guide, 100, cueTimes(guide, 100), 'vtt');
  assert.ok(output.includes('00:00:54.000 --> 00:01:01.000\nMuseum'));
});

test('GPS fixes project onto the bounded segment and stale, inaccurate or distant fixes fail closed', () => {
  const now = 50000;
  const fix = (latitude, longitude, accuracy = 10) => ({timestamp: now, coords: {latitude, longitude, accuracy}});
  const [a,b] = route.terminals;
  assert.equal(locate(route, false, fix(a.lat, a.lon), now).fraction, 0);
  assert.equal(locate(route, true, fix(a.lat, a.lon), now).fraction, 1);
  const halfway = fix((a.lat + b.lat)/2, (a.lon + b.lon)/2);
  assert.ok(Math.abs(locate(route, false, halfway, now).fraction - .5) < .00001);
  for (const outside of [fix(a.lat, -64), fix(44.7,b.lon), fix(a.lat,NaN), fix(a.lat,a.lon,200), {...halfway,timestamp:0}]) {
    assert.ok(locate(route, true, outside, now).error);
  }
});

test('SRT and VTT enforce order, clipping and duration bounds', () => {
  assert.equal(clock(720), '12:00');
  assert.equal(clock(3713), '01:01:53');
  assert.equal(parseTime('12:00'), 720);
  assert.equal(parseTime('1:01:53'), 3713);
  for (const raw of ['99:99','-1:30','', '9:7', '1:60:30','100:02:01']) assert.ok(Number.isNaN(parseTime(raw)));
  const pair = west.slice(0,2);
  for (const times of [[0,0], [4,3], [-1,0], [1,15], [2,NaN], [0]]) {
    assert.throws(() => subtitles(pair, 15, times, 'srt'), RangeError);
  }
  const srt = subtitles(pair, 15, [7,10], 'srt');
  assert.ok(srt.startsWith('1\n00:00:07,000 --> 00:00:10,000'));
  assert.ok(srt.includes('\n\n2\n00:00:10,000 --> 00:00:15,000'));
  assert.ok(subtitles(pair, 15, [0,8], 'vtt').startsWith('WEBVTT\n\n1\n00:00:00.000 --> 00:00:07.000'));
});
