# Skyview Watchface

A Pebble watchface that highlights where the sun (or moon!) is in the sky.

[Pebble app store link](https://apps.repebble.com/2db94282161f4a8fa8a9e7f0)

![Skyview at 08:24 on a Pebble Round 2](screenshots/gabbro_4_morning.png) ![Skyview at 20:37 on a Pebble Round 2](screenshots/gabbro_2_night.png)

The sun moves across the screen throughout the day. When the sun sets, your watch goes into dark mode! The moon makes its way across the screen until sunrise.
(I took some artistic liberties with the moon. It shows how far into the night you are, not where the actual moon is. Forgive me.)

## Other things it can show

Open Skyview's settings in the Pebble app, pick what you want, and tap **Save settings**.

- **Time:** Choose 12-hour or 24-hour time.
- **Second hand:** The red dot is shown by default. Uncheck **Show second hand**
  to hide it.
- **Date and weather:** Add the date on the left, the weather on the right, or both.
- **Battery:** Put a bar above or below the time, or pick **Green fill through
  digits**.

## How does it know when the sun sets?

With your permission, your phone sends your location (rounded to 0.01 degrees)
to your watch when Skyview starts and once an hour after that. Your watch does
the math, so it works offline, too. Until it gets a location, the sun's up
from 6am to 6pm.

Weather comes from the first location in your Pebble app, in your preferred
units. You'll need location permission and a Pebble app that supports plugins,
but no API key. If there's no weather data, that side stays blank.

## Run it locally

This is built with JavaScript and Pebble Alloy. Install the
[Pebble SDK](https://developer.repebble.com/sdk/) (4.44 or newer), then run:

```sh
pebble build
pebble install --emulator gabbro
```

That's for the **Round 2**. Swap `gabbro` for `emery` for the **Time 2**.
The `.pbw` you can install on your watch is in `build/`.

If you don't feel like waiting around for sunset:

```sh
pebble emu-set-time --emulator gabbro 21:30:00
```

Or try the 12:34 thing! Open settings and save **Green fill through digits**:

```sh
pebble emu-app-config --emulator gabbro --uuid c235ccf5-5f4e-493b-9a57-fac53735112f
```

Then fake the battery level and time:

```sh
pebble emu-battery --emulator gabbro --percent 50
pebble emu-set-time --emulator gabbro 12:34:00
```

The emulator clock keeps ticking, but the weather is fake.

Tests: `npm test` (Node.js 18 or newer).

## Font License

The bundled [Roboto Bold](https://github.com/googlefonts/roboto-2/blob/38062f4b4a0be4346d07a928408da21602545e9e/src/hinted/Roboto-Bold.ttf)
is subsetted to digits and distributed under the [Apache 2.0 license](resources/fonts/LICENSE).
