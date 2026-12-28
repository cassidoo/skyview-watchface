const fonts = [
    "Skyview 60", "Skyview 50", "Digital 60", "Digital 50",
    "Roboto-Bold 49", "Roboto-Bold 60", "Bitham-Bold 42", "Bitham-Light 42"
];

const defaults = { font: "Skyview 60", format: 0, date: false, weather: false, labelSize: 8, battery: "off", secondHand: true };
let settings = loadSettings();
let weather = "";
let subscription;
let timer;
const snapshot = {};

function validSettings(value) {
    return value && fonts.includes(value.font) && [0, 12, 24].includes(value.format) &&
        typeof value.date === "boolean" && typeof value.weather === "boolean" &&
        typeof value.secondHand === "boolean" &&
        [8, 16].includes(value.labelSize) && ["off", "above", "below", "digits"].includes(value.battery);
}

function loadSettings() {
    const saved = localStorage.getItem("settings");
    if (saved === null) return defaults;
    try {
        const value = JSON.parse(saved);
        if (value && typeof value === "object") {
            if (value.labelSize === undefined) value.labelSize = defaults.labelSize;
            if (value.secondHand === undefined) value.secondHand = defaults.secondHand;
            if (typeof value.font === "string" && !fonts.includes(value.font)) {
                // Preserve other preferences when upgrading from a smaller system font.
                if (value.font.startsWith("Leco-")) value.font = "Digital 60";
                else if (value.font.startsWith("Roboto-")) value.font = "Roboto-Bold 49";
                else if (value.font.startsWith("Bitham-Light")) value.font = "Bitham-Light 42";
                else if (value.font.startsWith("Bitham-")) value.font = "Bitham-Bold 42";
                else value.font = defaults.font;
            }
        }
        if (validSettings(value)) return value;
        console.log("Invalid stored Skyview settings");
    } catch (error) {
        if (!(error instanceof SyntaxError)) throw error;
        console.log("Cannot read Skyview settings: " + error.message);
    }
    return defaults;
}

// Coalesce simultaneous fixes, weather readings and edits. Retry the latest state
// if the phone started before the watch opened its inbox.
function sync(retry = true) {
    clearTimeout(timer);
    timer = setTimeout(() => {
        timer = null;
        snapshot.FONT = settings.font;
        snapshot.FORMAT = settings.format;
        snapshot.DATE = Number(settings.date);
        snapshot.BATTERY = settings.battery;
        snapshot.WEATHER = settings.weather ? weather : "";
        snapshot.LABEL_SIZE = settings.labelSize;
        snapshot.SECOND_HAND = Number(settings.secondHand);
        Pebble.sendAppMessage(snapshot, null, error => {
            if (retry && !timer) sync(false);
            else console.log("Skyview sync failed: " + JSON.stringify(error));
        });
    }, retry ? 150 : 2000);
}

function updateWeather() {
    if (!settings.weather) {
        if (subscription) subscription.unsubscribe();
        subscription = null;
        weather = "";
        return;
    }
    if (subscription) return;
    if (!Pebble.subscribeToSource) {
        console.log("Weather requires Pebble plugin support");
        return;
    }
    subscription = Pebble.subscribeToSource({
        category: "weather",
        item: "location",
        properties: ["temperature", "condition"],
        onData(update) {
            const place = update.instances && update.instances[0];
            const data = place && place.properties;
            const reading = data && data.temperature && data.temperature.numericValue;
            const condition = data && data.condition && data.condition.shortText;
            weather = "";
            if (reading && Number.isFinite(reading.value)) {
                const name = condition && condition.text;
                const label = name && /^[a-zA-Z .-]+$/.test(name) ? name : "";
                const short = label.length > 18 ? label.slice(0, 17).trim() + "." : label;
                weather = (short ? short + ", " : "") + Math.round(reading.value) + "°";
            }
            sync();
        },
        onError(error) {
            console.log("Weather unavailable: " + error.message);
            weather = "";
            sync();
        }
    });
}

function updateLocation() {
    navigator.geolocation.getCurrentPosition(position => {
        // AppMessage numbers are integers. Hundredths of a degree suffice for solar times.
        snapshot.LATITUDE = Math.round(position.coords.latitude * 100);
        snapshot.LONGITUDE = Math.round(position.coords.longitude * 100);
        sync();
    }, error => {
        console.log("Location unavailable: " + error.message);
    }, { enableHighAccuracy: false, timeout: 15000, maximumAge: 1800000 });
}

Pebble.addEventListener("ready", () => {
    sync();
    updateWeather();
    updateLocation();
    setInterval(updateLocation, 3600000);
});

Pebble.addEventListener("configmessage", event => {
    const message = event.data;
    if (message.type === "load") {
        event.respond({ settings, fonts });
        return;
    }
    const next = message.settings;
    if (message.type !== "save" || !validSettings(next)) {
        event.respond({ error: "Invalid watchface settings" });
        return;
    }
    // The emulator's storage index can retain the previous byte length on shutdown.
    localStorage.setItem("settings", JSON.stringify(next).padEnd(128, " "));
    settings = next;
    updateWeather();
    sync();
    event.respond({ saved: true });
});
