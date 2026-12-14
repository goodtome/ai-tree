import assert from "node:assert/strict";
import test from "node:test";
import {
  dailyTrees,
  upsertTree,
  growth,
  speciesGrowth,
  usedMinutes,
  names,
  breeds,
  clientCount,
} from "../src/model.ts";
import { mergeUsage } from "../src/usage.ts";

test("every client has a matching breed name", () => {
  assert.equal(clientCount, names.length);
  assert.equal(names.length, breeds.length);
  assert.ok(names.length >= 50);
});

const first = {
  id: 1,
  date: "2026-12-31",
  count: 1,
  tokens: 0,
  cost: 0,
  depth: 1,
  note: "",
};
const tomorrow = "2027-01-01";

test("daily time grows a tree without changing the score of old saves", () => {
  const old = growth(first);
  assert.equal(old.points, 1);
  assert.deepEqual(growth({ ...first, minutes: 0 }), old);
  const short = growth({ ...first, minutes: 10 });
  const long = growth({ ...first, minutes: 30 });
  assert.equal(short.points, old.points + 1);
  assert.equal(long.points, old.points + 2);
  assert.ok(long.level > short.level && long.width > short.width);
  assert.equal(usedMinutes({ minutes: -1 }), 0);
  assert.equal(usedMinutes({ minutes: 2000 }), 1440);
  assert.equal(usedMinutes({ minutes: NaN }), 0);
});

test("duration-only sync updates, manual daily totals override rather than add to estimates", () => {
  const row = { ...first, id: 12, estimatedMinutes: 10 };
  const updated = mergeUsage([row], { ...row, estimatedMinutes: 30 });
  assert.equal(usedMinutes(updated[0]), 30);
  assert.equal(mergeUsage(updated, row), updated);
  const corrected = upsertTree(updated, { ...updated[0], minutes: 15 });
  const synced = mergeUsage(corrected, {
    ...row,
    count: 3,
    estimatedMinutes: 45,
  });
  assert.equal(usedMinutes(synced[0]), 15);
  assert.equal(usedMinutes({ ...synced[0], minutes: 0 }), 0);
  assert.equal(usedMinutes({ ...synced[0], minutes: undefined }), 45);
  const next = mergeUsage(synced, {
    ...row,
    date: tomorrow,
    estimatedMinutes: 1,
  });
  assert.equal(usedMinutes(next[1]), 1);
});

test("same day updates one tree, other clients and days stay independent", () => {
  const rows = upsertTree([first, { ...first, id: 2 }], {
    ...first,
    count: 100,
  });
  assert.equal(rows.length, 2);
  assert.equal(dailyTrees(rows, tomorrow).size, 0);
  const next = upsertTree(rows, { ...first, date: tomorrow });
  const yesterday = dailyTrees(next, first.date);
  assert.equal(yesterday.get(2).count, 1);
  assert.ok(
    growth(yesterday.get(1)).width >
      growth(dailyTrees(next, tomorrow).get(1)).width,
  );
});

test("species growth accumulates across days but daily growth resets", () => {
  const days = [];
  for (let i = 0; i < 40; i++) {
    days.push({
      ...first,
      date: `2026-01-${String(i + 1).padStart(2, "0")}`,
      count: 8,
      tokens: 12000,
      minutes: 25,
    });
  }
  const species = speciesGrowth(days, 1);
  const todayOnly = growth(days.at(-1));
  assert.equal(species.days, 40);
  assert.ok(species.level >= 4);
  assert.ok(species.points > todayOnly.points);
  assert.ok(speciesGrowth([], 1).stage === "未收集");
  assert.ok(speciesGrowth(days.slice(0, 3), 1).level < species.level);
});

test("automatic usage restarts at midnight and grows with tokens and requests", () => {
  const row = { ...first, id: 13, count: 500, tokens: 900000 };
  const next = mergeUsage([row], {
    ...row,
    date: tomorrow,
    count: 1,
    tokens: 200,
  });
  assert.equal(next.length, 2);
  assert.equal(next[1].tokens, 200);
  for (const field of ["tokens", "count"]) {
    const larger = growth({ ...row, [field]: row[field] * 2 });
    assert.ok(larger.width > growth(row).width);
  }
});
