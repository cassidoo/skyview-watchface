Skyview Watchface
-----------------

Skyview is an Alloy JavaScript watchface for Pebble Round 2 (`gabbro`) and
Pebble Time 2 (`emery`). Hours sit above minutes in the watch's 12- or 24-hour
format. A red dot moves clockwise around the edge each second.

The yellow sun crosses the face from sunrise to sunset. At sunset the face
turns black and a gray moon tracks progress until sunrise, not the moon's
astronomical position or phase.

With location permission, the phone sends coordinates rounded to 0.01 degrees
on launch and hourly. The watch saves the last location and estimates solar
times offline. No weather service or API key is needed. Before the first fix,
daylight runs from 6 a.m. to 6 p.m. local time.

### Build and run

Install the [Pebble SDK](https://developer.repebble.com/sdk/) with Alloy support,
then run:

```sh
pebble build
pebble install --emulator gabbro
```

Use `emery` instead for Time 2. The installable `.pbw` is in `build/`.
Run `npm test` with Node.js 18 or newer for the solar timing tests.
