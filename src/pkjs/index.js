function sendLocation(coordinates, retry) {
    Pebble.sendAppMessage(coordinates, null, error => {
        // A cached fix can arrive before the watch has opened its inbox.
        if (retry) {
            setTimeout(() => sendLocation(coordinates, false), 2000);
        } else {
            console.log("Could not send location: " + JSON.stringify(error));
        }
    });
}

function updateLocation() {
    navigator.geolocation.getCurrentPosition(position => {
        // AppMessage numbers are integers. Hundredths of a degree suffice for solar times.
        const coordinates = {
            LATITUDE: Math.round(position.coords.latitude * 100),
            LONGITUDE: Math.round(position.coords.longitude * 100)
        };
        sendLocation(coordinates, true);
    }, error => {
        console.log("Location unavailable: " + error.message);
    }, { enableHighAccuracy: false, timeout: 15000, maximumAge: 1800000 });
}

Pebble.addEventListener("ready", () => {
    updateLocation();
    setInterval(updateLocation, 3600000);
});
