const DAY = 86400000;
const RAD = Math.PI / 180;
const J2000 = Date.UTC(2000, 0, 1, 12);

// US Naval Observatory solar coordinates: https://aa.usno.navy.mil/faq/sun_approx
function solarDay(meanNoon, latitude) {
    const days = (meanNoon - J2000) / DAY;
    const anomaly = (357.529 + 0.98560028 * days) * RAD;
    const mean = (280.459 + 0.98564736 * days) % 360;
    const longitude = (mean + 1.915 * Math.sin(anomaly) + 0.020 * Math.sin(2 * anomaly)) * RAD;
    const tilt = (23.439 - 0.00000036 * days) * RAD;
    const ascension = Math.atan2(Math.cos(tilt) * Math.sin(longitude), Math.cos(longitude)) / RAD;
    const equation = (mean - ascension + 540) % 360 - 180;
    const noon = meanNoon - equation * DAY / 360;

    // The upper limb appears at the horizon when the center is about 0.833 degrees below it.
    const declination = Math.asin(Math.sin(tilt) * Math.sin(longitude));
    const cosAngle = (Math.sin(-0.833 * RAD) - Math.sin(latitude) * Math.sin(declination))
        / (Math.cos(latitude) * Math.cos(declination));
    const halfDay = Math.acos(Math.max(-1, Math.min(1, cosAngle))) * DAY / (2 * Math.PI);
    return { sunrise: noon - halfDay, sunset: noon + halfDay, polarDay: cosAngle <= -1 };
}

function daylightAt(now, day) {
    return { daylight: true, progress: (now - day.sunrise) / (day.sunset - day.sunrise) };
}

export function skyAt(date, coordinates) {
    if (!coordinates) {
        const minutes = date.getHours() * 60 + date.getMinutes();
        return { daylight: minutes >= 360 && minutes < 1080, progress: (minutes + 360) % 720 / 720 };
    }

    // Anchor the day to longitude, not the watch's time zone or UTC date.
    const now = date.getTime();
    const offset = coordinates.longitude * DAY / 360;
    const meanNoon = (Math.floor((now + offset) / DAY) + 0.5) * DAY - offset;
    const latitude = coordinates.latitude * RAD;
    const today = solarDay(meanNoon, latitude);
    if (today.polarDay) {
        return { daylight: true, progress: (now - meanNoon) / DAY + 0.5 };
    }
    if (now >= today.sunrise && now < today.sunset) return daylightAt(now, today);

    // At high latitudes an adjacent day's daylight can extend past mean midnight.
    const beforeDawn = now < today.sunrise;
    const adjacent = solarDay(meanNoon + (beforeDawn ? -DAY : DAY), latitude);
    if (now >= adjacent.sunrise && now < adjacent.sunset) return daylightAt(now, adjacent);

    // During polar night, zero-length daylight intervals give a noon-to-noon moon arc.
    const sunset = beforeDawn ? adjacent.sunset : today.sunset;
    const sunrise = beforeDawn ? today.sunrise : adjacent.sunrise;
    return { daylight: false, progress: (now - sunset) / (sunrise - sunset) };
}
