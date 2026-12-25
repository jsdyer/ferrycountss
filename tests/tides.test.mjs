import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { pairedDays, routes, selection, href, nextMatching, sourceLink } from "../web/tides-model.mjs";

const snapshot = JSON.parse(readFileSync(new URL("../web/data/tides.json",import.meta.url)));

test("halves are sums of reported counts and a missing direction is never a zero",()=>{
  const [r] = pairedDays([
    ["2026-01-01",[0],[1,2],[0],[0]],
    ["2026-01-02",[1],[2],[],[3]]
  ]);
  assert.deepEqual(r.counts,[[0,3],[0,0]]);
  assert.deepEqual(r.totals,[3,0]);
  assert.equal(r.flip,false);
  assert.equal(r.reverse,false);
  assert.equal(pairedDays([["2026-01-02",[1],[1],[],[2]]]).length,0);
});

test("bad dates, counts, shape or duplicates fail closed",()=>{
  const row=["2026-01-01",[0],[1],[0],[2]];
  for(const r of [["2026-02-31",...row.slice(1)],["2026-01-03",...row.slice(1)],
    row.slice(0,-1),[...row.slice(0,-1),[null]],[...row.slice(0,-1),[-1]]]) {
    assert.throws(()=>pairedDays([r]));
  }
  assert.throws(()=>pairedDays([row,row]));
  assert.throws(()=>selection({routes:{woodside:[]}},""));
});

test("Woodside opposite directions, equal hours and other matching dates",()=>{
  const {days,index} = selection(snapshot,"");
  assert.equal(days.length,249);
  assert.equal(days.filter(d=>d.flip).length,247);
  assert.equal(days[index].date,"2025-12-03");
  assert.deepEqual(days[index].counts,[[326,64],[61,329]]);
  assert.deepEqual(days[index].totals,[390,390]);
  assert.equal(days[index].flip,true);
  const other=nextMatching(days,index,"same");
  assert.equal(days[other].date,"2026-10-09");
  assert.equal(nextMatching(days,other,"same"),index);
  assert.equal(days[nextMatching(days,index,"reverse")].date,"2026-06-16");
  assert.equal(nextMatching([],0,"reverse"),-1);
});

test("Alderney uses its own groups and distinct ratio",()=>{
  const {days,index} = selection(snapshot,"?crossing=alderney&date=invalid");
  assert.equal(days.length,256);
  assert.equal(days.filter(d=>d.flip).length,251);
  assert.equal(days[index].date,"2026-11-30");
  assert.deepEqual(days[index].counts,[[239,49],[62,226]]);
  assert.deepEqual(days[index].totals,[288,288]);
  const where=new URL(sourceLink("alderney",days[index].date)).searchParams.get("where");
  assert.match(where,/FerryDH.*FerryHD.*8,16/);
  assert.ok(!where.includes("FerryWH"));
});

test("all days and both views can be shared, unknown routes fall back",()=>{
  assert.equal(selection(snapshot,"?crossing=constructor&date=invalid").route,"woodside");
  for (const route in routes) {
    const days=pairedDays(snapshot.routes[route]);
    for (const {date} of days) {
      for (const totals of [false,true]) {
        const link=href(route,date,totals);
        const state=selection(snapshot,new URL(link,"https://coolcode.ca/ferrycountss/").search);
        assert.equal(state.route,route);
        assert.equal(state.days[state.index].date,date);
        assert.equal(state.totals,totals);
      }
    }
  }
});
