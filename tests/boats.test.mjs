import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { boatHash, boatState, orderedDays, picks, split } from "../web/boat-model.mjs";

const archive = JSON.parse(readFileSync(new URL("../web/data/tides.json",import.meta.url)));
const days = orderedDays(archive);

test("the first puzzle and both hours come from the paired Woodside counts",()=>{
  const {day,answered} = boatState(days,"","");
  assert.equal(answered,false);
  assert.equal(day.date,"2025-12-03");
  assert.equal(day.morning,7);
  assert.deepEqual(day.counts,[[326,64],[61,329]]);
  assert.deepEqual(day.totals,[390,390]);
  assert.deepEqual(picks(day),[61,195,326]);
  assert.equal(boatHash(day,false),"#boats=woodside&view=play");
  assert.equal(boatHash(day,true),"#boats=woodside&view=answer");
  assert.equal(days[1].route,"alderney");
  assert.equal(days[1].morning,8);
  assert.ok(days[2].reverse);
});

test("every eligible route and day appears once with three valid choices and conserved totals",()=>{
  assert.equal(days.filter(d=>d.route==="woodside").length,249);
  assert.equal(days.filter(d=>d.route==="alderney").length,256);
  assert.equal(new Set(days.map(d=>d.route+d.date)).size,505);
  const positions = new Set();
  for (const day of days) {
    const total = day.totals[1];
    const choices = picks(day);
    assert.equal(choices.length,3);
    assert.equal(new Set(choices).size,3);
    assert.ok(choices.includes(day.counts[1][0]));
    positions.add(choices.indexOf(day.counts[1][0]));
    for (const guess of [0,...choices,total]) {
      const {left,right,fraction} = split(day,guess);
      assert.equal(left,guess);
      assert.equal(left+right,total);
      assert.ok(fraction>=0 && fraction<=1);
    }
  }
  assert.equal(positions.size,3);
});

test("incomplete days and groups too small to offer three choices are skipped",()=>{
  const archive = {routes:{woodside:[
    ["2025-12-02",[2],[],[1],[2]],
    ["2025-12-03",[0],[3],[1],[0]],
    ["2025-12-04",[0],[1],[0],[2]],
  ],alderney:[]}};
  const available = orderedDays(archive);
  assert.equal(available.length,1);
  assert.equal(available[0].date,"2025-12-04");
  assert.deepEqual([...picks(available[0])].sort(), [0,1,2]);
});

test("sharing restores the route, day, answer and selected hour without recording guesses",()=>{
  for (const day of days) {
    for (const [answered,hour] of [[false,1],[true,1],[true,0]]) {
      const hash = boatHash(day,answered,hour);
      assert.deepEqual(boatState(days,"",hash),{day,answered,hour});
    }
  }
  for (const search of ["?crossing=woodside","?date=2025-12-03","?harbour=vancouver","?harbour=halifax"]) {
    assert.equal(boatState(days,search,""),null);
  }
  for (const hash of ["#harbour=vancouver","#tides","#boats=unknown"]) {
    assert.equal(boatState(days,"",hash),null);
  }
});
