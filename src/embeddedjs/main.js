import Poco from "commodetto/Poco";
import Message from "pebble/message";
import Battery from "embedded:sensor/Battery";
import { skyAt } from "./sky";
import { drawClock } from "./digits";

const render = new Poco(screen);
const day = {
    background: render.makeColor(255, 255, 255),
    disk: render.makeColor(255, 170, 0),
    ink: render.makeColor(0, 0, 0),
    shade: render.makeColor(85, 0, 0),
    green: render.makeColor(0, 170, 0)
};
const night = {
    background: day.ink,
    disk: render.makeColor(0, 0, 85),
    ink: day.background,
    shade: day.background,
    green: render.makeColor(0, 255, 85)
};
const red = render.makeColor(255, 0, 0);
const dotRadius = screen.round ? 3 : 2;
let coordinates = JSON.parse(localStorage.getItem("coordinates") || "null");
let settings = JSON.parse(localStorage.getItem("settings") || "{}");
let font = timeFont(settings.font);
let weather = "";
let lastTick, previousDot, palette, disk;

function timeFont(name) {
    // Pebble resource IDs follow the order of package.json's media entries.
    if (name === "Roboto-Bold 60") return new render.Font(2);
    // Older cached fonts use the default pixel clock until the phone syncs.
    if (!["Roboto-Bold 49", "Bitham-Bold 42", "Bitham-Light 42"].includes(name)) return null;
    const [family, size] = name.split(" ");
    return new render.Font(family, Number(size));
}

const battery = new Battery({
    onSample() {
        batteryPercent = this.sample().percent;
        if (settings.battery !== "off") lastTick = undefined;
    }
});
let batteryPercent = battery.sample().percent;

new Message({
    keys: ["LATITUDE", "LONGITUDE", "FONT", "FORMAT", "DATE", "BATTERY", "WEATHER", "LABEL_SIZE", "SECOND_HAND"],
    input: 256,
    output: 64,
    onReadable() {
        const message = this.read();
        if (message.has("LATITUDE") || message.has("LONGITUDE")) {
            const latitude = message.get("LATITUDE") / 100;
            const longitude = message.get("LONGITUDE") / 100;
            if (!(Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180)) {
                console.log("Invalid location sample");
            } else if (latitude !== coordinates?.latitude || longitude !== coordinates?.longitude) {
                coordinates = { latitude, longitude };
                localStorage.setItem("coordinates", JSON.stringify(coordinates));
            }
        }
        if (message.has("FONT")) {
            if (settings.font !== message.get("FONT")) font = timeFont(message.get("FONT"));
            settings = {
                font: message.get("FONT"),
                format: message.get("FORMAT"),
                date: message.get("DATE"),
                labelSize: message.get("LABEL_SIZE"),
                battery: message.get("BATTERY"),
                secondHand: message.has("SECOND_HAND") ? message.get("SECOND_HAND") !== 0 : settings.secondHand
            };
            const value = JSON.stringify(settings);
            if (localStorage.getItem("settings") !== value) localStorage.setItem("settings", value);
        }
        if (message.has("WEATHER")) weather = message.get("WEATHER");
        lastTick = undefined;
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
    const full = second === 0 || lastTick === undefined || tick !== lastTick + 1;
    const dot = settings.secondHand !== false ? secondDot(second) : null;
    lastTick = tick;
    if (!full && !dot) return;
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
    if (dot) render.drawCircle(red, dot.x, dot.y, dotRadius, 0, 360);
    if (full) drawClock(render, date, settings, font, weather, batteryPercent, palette, disk);
    render.end();
    previousDot = dot;
}

watch.addEventListener("secondchange", draw);
