const weekdays = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function dateLabel(date) {
    return `${weekdays[date.getDay()]}, ${months[date.getMonth()]} ${date.getDate()}`;
}

// Poco can't rotate system text. Each byte is one column with the top pixel in bit 0.
const glyphs = {
    A: [126, 9, 9, 9, 126], B: [127, 73, 73, 73, 54], C: [62, 65, 65, 65, 34],
    D: [127, 65, 65, 34, 28], E: [127, 73, 73, 65], F: [127, 9, 9, 1],
    G: [62, 65, 73, 73, 58], H: [127, 8, 8, 8, 127], I: [65, 127, 65],
    J: [32, 64, 65, 63], K: [127, 8, 20, 34, 65], L: [127, 64, 64, 64],
    M: [127, 2, 12, 2, 127], N: [127, 4, 8, 16, 127], O: [62, 65, 65, 65, 62],
    P: [127, 9, 9, 9, 6], Q: [62, 65, 81, 33, 94], R: [127, 9, 25, 41, 70],
    S: [38, 73, 73, 73, 50], T: [1, 1, 127, 1, 1], U: [63, 64, 64, 64, 63],
    V: [31, 32, 64, 32, 31], W: [63, 64, 56, 64, 63], X: [99, 20, 8, 20, 99],
    Y: [3, 4, 120, 4, 3], Z: [97, 81, 73, 69, 67],
    a: [32, 84, 84, 120], b: [127, 68, 68, 56], c: [56, 68, 68, 40],
    d: [56, 68, 68, 127], e: [56, 84, 84, 88], f: [8, 126, 9, 1],
    g: [24, 164, 164, 124], h: [127, 4, 4, 120], i: [125], j: [128, 125],
    k: [127, 16, 40, 68], l: [63, 64], m: [124, 4, 120, 4, 120],
    n: [124, 4, 4, 120], o: [56, 68, 68, 56], p: [252, 36, 36, 24],
    q: [24, 36, 36, 252], r: [124, 8, 4], s: [72, 84, 84, 36],
    t: [4, 63, 68], u: [60, 64, 64, 124], v: [28, 32, 64, 32, 28],
    w: [60, 64, 48, 64, 60], x: [68, 40, 16, 40, 68], y: [28, 160, 160, 124],
    z: [100, 84, 76],
    0: [62, 65, 65, 62], 1: [66, 127, 64], 2: [98, 81, 73, 70],
    3: [34, 65, 73, 54], 4: [24, 20, 18, 127], 5: [39, 69, 69, 57],
    6: [62, 73, 73, 50], 7: [1, 113, 13, 3], 8: [54, 73, 73, 54],
    9: [38, 73, 73, 62], " ": [0, 0], ",": [128, 96], ".": [64],
    "-": [8, 8, 8], "°": [2, 5, 2], "/": [96, 24, 6, 1]
};

export function drawLabel(render, text, centerX, direction, color, size = 8) {
    const pixel = size / 8;
    const letters = text.split("").map(character => glyphs[character] || glyphs[" "]);
    const columns = letters.reduce((sum, letter) => sum + letter.length, 0);
    // Tighten spacing before narrowing letters to keep clear of the seconds track.
    const gaps = letters.length - 1;
    const gap = (columns + gaps) * pixel <= 164 ? pixel : 1;
    const scale = Math.min(pixel, (164 - gaps * gap) / columns);
    let cursor = (render.height - scale * columns - gap * gaps) / 2;
    for (const letter of letters) {
        for (const column of letter) {
            const top = Math.round(cursor);
            cursor += scale;
            const bottom = Math.round(cursor);
            const y = direction > 0 ? top : render.height - bottom;
            for (let row = 0; row < 8; row++) {
                if (column & (1 << row)) {
                    const x = centerX + (direction > 0 ? 3 - row : row - 4) * pixel;
                    render.fillRectangle(color, x, y, pixel, bottom - top);
                }
            }
        }
        cursor += gap;
    }
}
