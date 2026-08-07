const { test } = require('node:test');
const assert = require('node:assert');
const {
    parseDate,
    getPhase,
    remainingParts,
    pad2,
    formatRemaining,
    formatRemainingShort,
} = require('./lanzamiento.js');

const DEADLINE = Date.parse('2026-08-01T05:59:59Z'); // 2026-07-31 23:59:59 CDMX
const EVENT = Date.parse('2026-08-13T02:00:00Z');    // 2026-08-12 20:00 CDMX (Pareja start)

test('parseDate: numeric epoch string', () => {
    assert.strictEqual(parseDate(String(DEADLINE)), DEADLINE);
});
test('parseDate: ISO string', () => {
    assert.strictEqual(parseDate('2026-08-13T02:00:00Z'), EVENT);
});
test('parseDate: empty/invalid → NaN', () => {
    assert.ok(Number.isNaN(parseDate('')));
    assert.ok(Number.isNaN(parseDate(null)));
    assert.ok(Number.isNaN(parseDate('not-a-date')));
});
test('getPhase: before deadline = 1', () => {
    assert.strictEqual(getPhase(DEADLINE - 1, DEADLINE, EVENT), 1);
});
test('getPhase: between deadline and event = 2', () => {
    assert.strictEqual(getPhase(DEADLINE, DEADLINE, EVENT), 2);
    assert.strictEqual(getPhase(EVENT - 1, DEADLINE, EVENT), 2);
});
test('getPhase: at/after event = 3', () => {
    assert.strictEqual(getPhase(EVENT, DEADLINE, EVENT), 3);
});
test('remainingParts: clamps negatives to zero', () => {
    assert.deepStrictEqual(remainingParts(-500), { d: 0, h: 0, m: 0, s: 0 });
});
test('remainingParts: decomposes correctly', () => {
    const ms = (((2 * 24 + 3) * 60 + 4) * 60 + 5) * 1000; // 2d 3h 4m 5s
    assert.deepStrictEqual(remainingParts(ms), { d: 2, h: 3, m: 4, s: 5 });
});
test('pad2: pads single digits', () => {
    assert.strictEqual(pad2(3), '03');
    assert.strictEqual(pad2(12), '12');
});
test('formatRemaining / short: basic shape', () => {
    const ms = ((26 * 60) + 5) * 60 * 1000; // 1d 2h 5m
    assert.strictEqual(formatRemaining(ms), '1d 2h 5m 0s');
    assert.strictEqual(formatRemainingShort(ms), '1d 2h');
});

const START = Date.UTC(2026, 7, 7, 4, 0, 0);   // 6 ago 2026 22:00 CDMX
const END   = Date.UTC(2026, 7, 10, 4, 0, 0);  // 9 ago 2026 22:00 CDMX
const INICIO = Date.UTC(2026, 7, 13, 2, 0, 0); // 12 ago 2026 20:00 CDMX (Pareja)

test('getPhase: before the window opens = 2 (precio normal)', () => {
    assert.strictEqual(getPhase(START - 1, END, INICIO, START), 2);
});
test('getPhase: exactly at the start = 1', () => {
    assert.strictEqual(getPhase(START, END, INICIO, START), 1);
});
test('getPhase: inside the window = 1', () => {
    assert.strictEqual(getPhase(START + 3600000, END, INICIO, START), 1);
});
test('getPhase: at the end of the window = 2', () => {
    assert.strictEqual(getPhase(END, END, INICIO, START), 2);
});
test('getPhase: after the window, before the course = 2', () => {
    assert.strictEqual(getPhase(END + 3600000, END, INICIO, START), 2);
});
test('getPhase: at/after course start = 3 even inside the window', () => {
    assert.strictEqual(getPhase(INICIO, END, INICIO, START), 3);
});
test('getPhase: NaN start behaves like no start', () => {
    assert.strictEqual(getPhase(START - 1, END, INICIO, NaN), 1);
});
