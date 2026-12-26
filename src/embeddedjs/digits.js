const rows = [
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

export function drawPair(render, value, top, unit, ink, shade, disk) {
    const tens = Math.floor(value / 10);
    const ones = value % 10;
    const advance = rows[0][tens].length + 0.5;
    const left = (render.width - (advance + rows[0][ones].length) * unit) / 2;

    for (let i = 0; i < rows.length; i++) {
        const y = Math.round(top + i * unit);
        const height = Math.round(top + (i + 1) * unit) - y;
        // Intersect each stroke with the disk's horizontal chord to tint just the overlap.
        const dy = y + height / 2 - disk.y;
        const chord = Math.round(Math.sqrt(Math.max(0, disk.radius ** 2 - dy ** 2)));
        for (let digit = 0; digit < 2; digit++) {
            const row = rows[i][digit ? ones : tens];
            const x = left + digit * advance * unit;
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
                if (to > from) render.fillRectangle(shade, from, y, to - from, height);
            }
        }
    }
}
