import assert from "node:assert/strict";
import test from "node:test";
import { skyAt } from "../src/embeddedjs/sky.js";

const newYork = { latitude: 40.71, longitude: -74.01 };

test("winter daylight follows local sunrise and sunset, not a fixed clock schedule", () => {
    const sky = time => skyAt(new Date(`2026-12-25T${time}Z`), newYork);
    // New York sunrise is about 12:18 UTC and sunset about 21:34 UTC.
    assert.equal(sky("12:15").daylight, false);
    assert.equal(sky("12:21").daylight, true);
    assert.equal(sky("21:31").daylight, true);
    assert.equal(sky("21:37").daylight, false);
    const tokyo = { latitude: 35.68, longitude: 139.69 };
    assert.equal(sky("16:43").daylight, true);
    assert.equal(skyAt(new Date("2026-12-25T16:43Z"), tokyo).daylight, false);
});

test("the moon continues across solar midnight instead of starting over", () => {
    const before = skyAt(new Date("2026-12-25T04:55Z"), newYork);
    const after = skyAt(new Date("2026-12-25T04:57Z"), newYork);
    assert.equal(before.daylight, false);
    assert.equal(after.daylight, false);
    assert.ok(before.progress > 0.49 && after.progress < 0.51);
    assert.ok(after.progress > before.progress);
});

test("high latitudes handle midnight sun, polar night and sunset after mean midnight", () => {
    const north = { latitude: 69.65, longitude: 18.96 };
    const summer = skyAt(new Date("2026-06-21T23:00Z"), north);
    const winter = skyAt(new Date("2026-12-21T11:00Z"), north);
    const lateSun = skyAt(new Date("2026-06-24T00:00Z"), { latitude: 65.75, longitude: 0 });
    assert.equal(summer.daylight, true);
    assert.equal(winter.daylight, false);
    assert.equal(lateSun.daylight, true);
    for (const sky of [summer, winter, lateSun]) {
        assert.ok(sky.progress >= 0 && sky.progress <= 1);
    }
});

test("without a location the fallback uses the watch's local time", () => {
    const sky = hour => skyAt(new Date(2026, 11, 25, hour));
    assert.deepEqual(sky(0), { daylight: false, progress: 0.5 });
    assert.deepEqual(sky(6), { daylight: true, progress: 0 });
    assert.deepEqual(sky(12), { daylight: true, progress: 0.5 });
    assert.deepEqual(sky(18), { daylight: false, progress: 0 });
});
