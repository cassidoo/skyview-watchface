import Poco from "commodetto/Poco";
import Message from "pebble/message";
import { skyAt } from "./sky";
import { drawPair } from "./digits";

const render = new Poco(screen);
const day = {
    background: render.makeColor(255, 255, 255),
    disk: render.makeColor(255, 255, 0),
    ink: render.makeColor(0, 0, 0),
    shade: render.makeColor(170, 85, 0)
};
const night = {
    background: day.ink,
    disk: render.makeColor(85, 85, 85),
    ink: day.background,
    shade: render.makeColor(170, 170, 170)
};
const red = render.makeColor(255, 0, 0);
const dotRadius = screen.round ? 3 : 2;
let coordinates = JSON.parse(localStorage.getItem("coordinates") || "null");
let lastTick, previousDot, palette, disk;

new Message({
    keys: ["LATITUDE", "LONGITUDE"],
    input: 64,
    output: 64,
    onReadable() {
        const message = this.read();
        const latitude = message.get("LATITUDE") / 100;
        const longitude = message.get("LONGITUDE") / 100;
        if (!(Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180)) {
            console.log("Invalid location sample");
            return;
        }
        if (latitude === coordinates?.latitude && longitude === coordinates?.longitude) return;
        coordinates = { latitude, longitude };
        lastTick = undefined;
        localStorage.setItem("coordinates", JSON.stringify(coordinates));
    }
});

function secondDot(second) {
    const cx = render.width / 2;
    const cy = render.height / 2;
    const inset = dotRadius * 2;
    if (screen.round) {
        const angle = second * Math.PI / 30;
        return {
            x: Math.round(cx + (cx - inset) * Math.sin(angle)),
            y: Math.round(cy - (cy - inset) * Math.cos(angle))
        };
    }

    // Trace the top center to bottom center at constant speed, then mirror the path.
    const w = cx - inset;
    const h = cy - inset;
    const distance = (second % 30) * (w + h) / 15;
    const sign = second < 30 ? 1 : -1;
    return {
        x: Math.round(cx + sign * Math.min(distance, w, 2 * (w + h) - distance)),
        y: Math.round(cy + sign * Math.max(-h, Math.min(h, distance - w - h)))
    };
}

function draw({ date }) {
    const tick = Math.floor(date.getTime() / 1000);
    const second = date.getSeconds();
    const dot = secondDot(second);
    const full = second === 0 || lastTick === undefined || tick !== lastTick + 1;
    if (full) {
        const { daylight, progress } = skyAt(date, coordinates);
        const t = 2 * progress - 1;
        palette = daylight ? day : night;
        disk = {
            x: Math.round(render.width * (0.5 + (screen.round ? 0.68 : 0.86) * t)),
            y: Math.round(render.height * (0.61 + 0.52 * t * t)),
            radius: Math.round(render.width * 0.415)
        };
        render.begin();
    } else {
        // Only the rim changes between minutes. Restore the sky under the old dot.
        const padding = dotRadius + 1;
        render.begin(Math.min(previousDot.x, dot.x) - padding,
            Math.min(previousDot.y, dot.y) - padding,
            Math.abs(previousDot.x - dot.x) + 2 * padding,
            Math.abs(previousDot.y - dot.y) + 2 * padding);
    }
    render.fillRectangle(palette.background, 0, 0, render.width, render.height);
    render.drawCircle(palette.disk, disk.x, disk.y, disk.radius, 0, 360);
    if (full) {
        const unit = render.height / 60;
        const hours = date.getHours();
        drawPair(render, watch.hour12 ? hours % 12 || 12 : hours,
            render.height / 2 - 13.5 * unit, unit, palette.ink, palette.shade, disk);
        drawPair(render, date.getMinutes(), render.height / 2 + 0.5 * unit,
            unit, palette.ink, palette.shade, disk);
    }
    render.drawCircle(red, dot.x, dot.y, dotRadius, 0, 360);
    render.end();
    previousDot = dot;
    lastTick = tick;
}

watch.addEventListener("secondchange", draw);
