import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { runInNewContext } from "node:vm";
import { drawClock } from "../src/embeddedjs/digits.js";
import { dateLabel, drawLabel } from "../src/embeddedjs/labels.js";

test("at half charge only the left digit of each row turns green, even with a narrow 1", () => {
    const font = { height: 42, ascent: 36 };
    const palette = { ink: "black", green: "green" };
    const render = {
        width: 260, height: 260,
        getTextWidth: digit => digit === "1" ? 10 : 25,
        clip(x, y, width) { this.edge = width; },
        drawText(digit, font, color, x) {
            if (x >= this.edge) return;
            assert.ok(x + this.getTextWidth(digit) <= this.edge);
            this.visible[color] += digit;
        }
    };
    const midnight = new Date(2026, 11, 26, 0, 34);
    for (const [format, time, green] of [[12, "1234", "13"], [24, "0034", "03"]]) {
        render.visible = { black: "", green: "" };
        render.edge = render.width;
        drawClock(render, midnight, { format, battery: "digits" }, font, "", 50, palette);
        assert.deepEqual(render.visible, { black: time, green });
    }
});

test("rotated labels are centered and clear of the seconds track on both screens", () => {
    const date = dateLabel(new Date(2026, 11, 26));
    assert.equal(date, "Saturday, Dec 26");
    for (const [width, height] of [[260, 260], [200, 228]]) {
        for (const [text, direction] of [[date, -1], ["Partly cloudy, -18°", 1]]) {
            let top, bottom, left, right;
            const render = {
                height,
                fillRectangle(color, x, y, w, h) {
                    assert.ok(h > 0);
                    left = Math.min(left, x);
                    right = Math.max(right, x + w);
                    top = Math.min(top, y);
                    bottom = Math.max(bottom, y + h);
                    const dx = Math.abs(x - width / 2) + w;
                    const dy = Math.abs(y - height / 2) + h;
                    if (width === height) assert.ok(Math.hypot(dx, dy) < width / 2 - 12);
                    else assert.ok(dx < width / 2 - 8 && dy < height / 2 - 8);
                }
            };
            const center = width / 2 + direction * 68;
            for (const size of [8, 16]) {
                top = height;
                left = width;
                bottom = right = 0;
                drawLabel(render, text, center, direction, "black", size);
                assert.equal(right - left, size);
                assert.equal(left + right, center * 2);
                assert.ok(top < bottom && Math.abs(top + bottom - height) <= 1);
            }
        }
    }
});

test("phone settings survive shorter saves and weather can be disabled without a GPS fix", () => {
    const script = readFileSync(new URL("../src/pkjs/index.js", import.meta.url), "utf8");
    let stored = '{"font":"Skyview"}trailing bytes';
    let subscription, sync, sent;
    const handlers = {};
    const phone = {
        localStorage: {
            getItem: () => stored,
            setItem(key, value) { stored = value + stored.slice(value.length); }
        },
        Pebble: {
            addEventListener(name, handler) { handlers[name] = handler; },
            subscribeToSource(options) {
                subscription = options;
                return { unsubscribe() { subscription = null; } };
            },
            sendAppMessage(message) { sent = { ...message }; }
        },
        setTimeout(callback) { sync = callback; },
        clearTimeout() {}
    };
    function config(data) {
        let reply;
        handlers.configmessage({ data, respond(value) { reply = value; } });
        return reply;
    }
    runInNewContext(script, { ...phone });
    const defaults = config({ type: "load" }).settings;
    const settings = { ...defaults, font: "Roboto-Condensed 21", format: 24, weather: true, labelSize: 16 };
    assert.ok(config({ type: "save", settings }).saved);
    subscription.onData({ instances: [{ properties: {
        temperature: { numericValue: { value: 41.8 } }, condition: { shortText: { text: "Cloudy" } }
    } }] });
    sync();
    assert.equal(sent.WEATHER, "Cloudy, 42°");
    assert.equal(sent.LABEL_SIZE, 16);
    const shorter = { ...defaults, format: 12 };
    assert.ok(config({ type: "save", settings: shorter }).saved);
    sync();
    assert.equal(subscription, null);
    assert.equal(sent.WEATHER, "");
    assert.equal(sent.LABEL_SIZE, 8);
    runInNewContext(script, { ...phone });
    assert.deepEqual({ ...config({ type: "load" }).settings }, shorter);
    delete shorter.labelSize;
    stored = JSON.stringify(shorter);
    runInNewContext(script, { ...phone });
    assert.deepEqual({ ...config({ type: "load" }).settings }, { ...shorter, labelSize: 8 });
});
