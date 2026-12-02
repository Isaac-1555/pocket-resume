// scripts/test-timeline.mjs
// Tracker daily buckets: applied-date precedence, local-day keys, window edges.
// Runs under TZ=America/Toronto so the DST case is deterministic.

import assert from 'node:assert/strict';
import { TIMELINE_DAYS, dayKey, startOfLocalDay, applicationTs, buildDailyCounts } from '../tracker-timeline.js';

const at = (year, month, day, hour = 12, minute = 0) => new Date(year, month, day, hour, minute).getTime();
const keyOf = (year, month, day) => `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

assert.equal(TIMELINE_DAYS, 30);

// --- Local day keys, never UTC shifts ---
assert.equal(dayKey(at(2026, 11, 2, 0, 5)), '2026-12-02');
assert.equal(dayKey(at(2026, 11, 2, 23, 55)), '2026-12-02');
assert.equal(dayKey(new Date(2026, 11, 2, 0, 5).toISOString()), '2026-12-02');
assert.equal(dayKey(''), '');
assert.equal(dayKey(null), '');
assert.equal(dayKey('not a date'), '');
assert.equal(startOfLocalDay(at(2026, 11, 2, 23, 55)), at(2026, 11, 2, 0, 0));

// --- appliedDate wins over dateSaved ---
assert.equal(applicationTs({ appliedDate: at(2026, 11, 2), dateSaved: at(2026, 10, 29) }), at(2026, 11, 2));
assert.equal(applicationTs({ appliedDate: null, dateSaved: at(2026, 10, 29) }), at(2026, 10, 29));
assert.equal(applicationTs({}), null);
assert.equal(applicationTs(null), null);

// --- Window: last 30 local days, today last ---
const now = at(2026, 11, 2, 10, 30);
const apps = [
    { id: 'today-applied', status: 'applied', appliedDate: at(2026, 11, 2), dateSaved: at(2026, 10, 29) },
    { id: 'today-saved', status: 'saved', appliedDate: null, dateSaved: at(2026, 11, 2, 8, 15) },
    { id: 'week-ago', status: 'applied', appliedDate: at(2026, 10, 27), dateSaved: at(2026, 9, 20) },
    { id: 'edge-first', status: 'applied', appliedDate: null, dateSaved: at(2026, 10, 3, 0, 1) },
    { id: 'too-old', status: 'applied', appliedDate: null, dateSaved: at(2026, 9, 2) },
    { id: 'future', status: 'applied', appliedDate: null, dateSaved: at(2026, 11, 10) },
    { id: 'undated', status: 'saved', appliedDate: null, dateSaved: null },
];

const result = buildDailyCounts(apps, 30, now);
assert.equal(result.days.length, 30);
assert.equal(result.days[0].key, '2026-11-03');
assert.equal(result.days[29].key, '2026-12-02');
assert.equal(result.total, 4);
assert.equal(result.days[29].count, 2);
assert.deepEqual(result.days[29].apps.map((app) => app.id), ['today-applied', 'today-saved']);
assert.equal(result.days[24].key, '2026-11-27');
assert.equal(result.days[0].count, 1);
assert.deepEqual(result.skipped.map((app) => app.id), ['too-old', 'future', 'undated']);

// A draft with only a save date still counts, on its save day.
assert.equal(result.days[24].count, 1);
assert.deepEqual(result.days[24].apps.map((app) => app.id), ['week-ago']);

// --- Month rollover and short windows ---
const short = buildDailyCounts(apps, 7, now);
assert.equal(short.days.length, 7);
assert.equal(short.days[0].key, '2026-11-26');
assert.equal(short.total, 3);
assert.equal(short.days[6].key, '2026-12-02');

const week = buildDailyCounts([], 7, now);
assert.equal(week.total, 0);
assert.equal(new Set(week.days.map((day) => day.key)).size, 7);

// --- DST: 30 local days across the Mar 8 2026 spring-forward ---
const dstNow = at(2026, 2, 10, 9, 0);
const dst = buildDailyCounts([
    { id: 'dst-start', appliedDate: at(2026, 2, 8, 0, 15), dateSaved: null },
    { id: 'dst-after', appliedDate: at(2026, 2, 8, 23, 45), dateSaved: null },
], 30, dstNow);
assert.equal(dst.days.length, 30);
assert.equal(new Set(dst.days.map((day) => day.key)).size, 30);
assert.equal(dst.days[0].key, '2026-02-09');
assert.equal(dst.days[27].key, '2026-03-08');
assert.equal(dst.days[27].count, 2);
assert.equal(dst.days[29].key, '2026-03-10');

// --- Bad input stays quiet ---
assert.equal(buildDailyCounts(null, 30, now).total, 0);
assert.equal(buildDailyCounts([null, undefined, {}], 30, now).total, 0);
assert.equal(buildDailyCounts(apps, 0, now).days.length, 1);

console.log('timeline ok');
