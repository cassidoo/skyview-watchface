import { dateLabel, drawLabel } from "./labels.js";

const skyview = [
    "..#######.. ...##. ..######.. ..#####.. ......###. .######## ..######. ######### ..#####.. ..#####..",
    ".#########. ..###. .########. .#######. .....####. .######## .######## ######### .#######. .#######.",
    "###.....### .####. ###....### ###...### ....#####. .##...... ###....## .......## ###...### ###...###",
    "##......### ##.##. ##......## ##.....## ...###.##. ##....... ##....... ......### ##.....## ##.....##",
    "##.....#### #..##. ........## .......## ..###..##. ##....... ##....... ......##. ##.....## ##.....##",
    "##....##.## ...##. .......### ......### .###...##. #######.. #######.. .....###. .#######. ###...###",
    "##...##..## ...##. ......###. ....####. ###....##. ########. ########. .....##.. ..#####.. .########",
    "##..##...## ...##. .....###.. ....####. ##.....##. ##....### ###...### ....###.. .#######. ..#######",
    "##.##....## ...##. ....###... ......### ########## .......## ##.....## ....##... ###...### .......##",
    "####.....## ...##. ...###.... .......## ########## .......## ##.....## ...###... ##.....## .......##",
    "###.....### ...##. ..###..... ###...### .......##. ###...### ###...### ...##.... ###...### ##....###",
    ".#########. ###### ########## .#######. .......##. .#######. .#######. ..###.... .#######. ########.",
    "..#######.. ###### ########## ..#####.. .......##. ..#####.. ..#####.. ..##..... ..#####.. .######.."
].map(row => row.split(" "));

const digital = [
    "##### ##. ##### ##### #...# ##### ##### ##### ##### #####",
    "#...# .#. ....# ....# #...# #.... #.... ....# #...# #...#",
    "#...# .#. ....# ....# #...# #.... #.... ....# #...# #...#",
    "#...# .#. ....# ....# #...# #.... #.... ....# #...# #...#",
    "#...# .#. ##### .#### ##### ##### ##### ....# ##### #####",
    "#...# .#. #.... ....# ....# ....# #...# ....# #...# ....#",
    "#...# .#. #.... ....# ....# ....# #...# ....# #...# ....#",
    "#...# .#. #.... ....# ....# ....# #...# ....# #...# ....#",
    "##### ### ##### ##### ....# ##### ##### ....# ##### #####"
].map(row => row.split(" "));

function drawPixelDigit(render, rows, digit, x, top, unit, ink, shade, disk) {
    for (let i = 0; i < rows.length; i++) {
        const y = Math.round(top + i * unit);
        const height = Math.round(top + (i + 1) * unit) - y;
        // Intersect each stroke with the disk's horizontal chord to tint just the overlap.
        const dy = y + height / 2 - disk.y;
        const chord = Math.round(Math.sqrt(Math.max(0, disk.radius ** 2 - dy ** 2)));
        const row = rows[i][digit];
        let end = 0;
        while (end < row.length) {
            const start = row.indexOf("#", end);
            if (start < 0) break;
            end = row.indexOf(".", start);
            if (end < 0) end = row.length;
            const a = Math.round(x + start * unit);
            const b = Math.round(x + end * unit);
            render.fillRectangle(ink, a, y, b - a, height);
            const from = Math.max(a, disk.x - chord);
            const to = Math.min(b, disk.x + chord);
            if (to > from && shade !== ink) render.fillRectangle(shade, from, y, to - from, height);
        }
    }
}

export function drawClock(render, date, settings, font, weather, percent, palette, disk) {
    const use12 = settings.format ? settings.format === 12 : watch.hour12;
    const hour = use12 ? date.getHours() % 12 || 12 : date.getHours();
    const digits = String(hour).padStart(2, "0") + String(date.getMinutes()).padStart(2, "0");
    const rows = settings.font?.startsWith("Digital ") ? digital : skyview;
    const height = font ? font.ascent : (settings.font?.endsWith(" 50") ? 50 : 60);
    const unit = height / rows.length;
    const gap = font ? 0 : unit / 2;
    const spacing = font ? Math.max(3, font.height - height) : unit;
    const widths = digits.split("").map(digit =>
        font ? render.getTextWidth(digit, font) : rows[0][digit].length * unit);
    const pairWidths = [widths[0] + gap + widths[1], widths[2] + gap + widths[3]];
    const battery = settings.battery;
    const through = battery === "digits";
    // Equal columns put the halfway mark between digits, including narrow ones like 1.
    const width = through ? Math.max(...widths) * 2 + gap : Math.max(...pairWidths);
    const left = Math.round((render.width - width) / 2);
    const top = render.height / 2 - height - spacing / 2;
    function paint(ink, shade) {
        for (let i = 0; i < 4; i++) {
            const row = i >> 1;
            const y = top + row * (height + spacing);
            let x = (render.width - pairWidths[row]) / 2;
            if (through) {
                const center = render.width / 2 + (i % 2 ? 1 : -1) * (width + gap) / 4;
                x = center - widths[i] / 2;
            } else if (i % 2) {
                x += widths[i - 1] + gap;
            }
            if (font) render.drawText(digits[i], font, ink, Math.round(x), Math.round(y));
            else drawPixelDigit(render, rows, digits[i], x, y, unit, ink, shade, disk);
        }
    }
    paint(palette.ink, through ? palette.ink : palette.shade);
    const offset = Math.ceil(width / 2) + 19;
    if (settings.date) drawLabel(render, dateLabel(date), render.width / 2 - offset, -1, palette.ink, settings.labelSize);
    if (weather) drawLabel(render, weather, render.width / 2 + offset, 1, palette.ink, settings.labelSize);

    // Keep clipping last: on Pebble, popping a Poco clip may not restore the full frame.
    const filled = Math.round(width * percent / 100);
    if (through && filled > 0) {
        const edge = Math.round(render.width / 2 + width * (percent / 100 - 0.5));
        render.clip(0, 0, edge, render.height);
        paint(palette.green, palette.green);
        render.clip();
    } else if (battery === "above" || battery === "below") {
        const y = Math.round(battery === "above" ? top - 12 : render.height - top + 8);
        render.fillRectangle(palette.ink, left, y, Math.round(width), 4);
        if (filled > 0) render.fillRectangle(palette.green, left, y, filled, 4);
    }
}
