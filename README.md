Skyview Watchface
-----------------

Skyview is an Alloy JavaScript watchface for Pebble Round 2 (`gabbro`) and
Pebble Time 2 (`emery`). Hours sit above minutes, and a red dot moves clockwise
around the edge each second.

The yellow sun crosses the face from sunrise to sunset. At sunset the face
turns black and a gray moon tracks progress until sunrise, not the moon's
astronomical position or phase.

With location permission, the phone sends coordinates rounded to 0.01 degrees
on launch and hourly. The watch saves the last location and estimates solar
times offline. Before the first fix, daylight runs from 6 a.m. to 6 p.m.
local time.

### Settings

Open Skyview's settings in the Pebble app and tap **Save settings** after
making changes. The original pixel font and the watch's clock format are the
defaults. You can choose an Alloy system font and override the format with
12- or 24-hour time without changing the rest of the watch.

Enable the date on the left or weather on the right independently. **Date and
weather size** sets both labels to Small (8 px, default) or Large (16 px)
without changing the time font. Weather
uses the Pebble app's first weather location, provider and temperature units.
It needs location permission and a plugin-enabled Pebble app, not an API key.
The label stays hidden when no reading is available.

Battery level is off by default. Choose a bar above or below the clock, or
fill both rows of digits from left to right. At 50% charge, the first digit
of each row is green.

### Build and run

Install the [Pebble SDK](https://developer.repebble.com/sdk/) (4.44 or newer),
then run:

```sh
pebble build
pebble install --emulator gabbro
```

To open settings, set today's local time, and simulate 50% charge:

```sh
pebble emu-app-config --emulator gabbro --uuid c235ccf5-5f4e-493b-9a57-fac53735112f
pebble emu-set-time --emulator gabbro 12:34:00
pebble emu-battery --emulator gabbro --percent 50
```

Use `emery` instead for Time 2. The emulator clock keeps running from the
selected time. Its weather plugin supplies sample data. The installable
`.pbw` is in `build/`. Run `npm test` with Node.js 18 or newer.
