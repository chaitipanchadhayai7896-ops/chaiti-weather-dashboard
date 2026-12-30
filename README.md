# SkyPulse — Live Weather Dashboard (Project 04)

A responsive weather dashboard built with **HTML5**, **CSS3**, and **Vanilla JavaScript** using the free **Open-Meteo** Geocoding and Forecast APIs (no API key required).

## Steps & Features Covered
1. **Centralized API URLs:** Both Open-Meteo URLs are stored in `API_CONFIG` at the top of `app.js`.
2. **Async City Lookup (`findCity`):** Uses `fetch` + `async/await` with `encodeURIComponent(name)`, checks `response.ok`, and throws a friendly error if no city is found.
3. **Async Forecast Fetch (`getWeather`):** Fetches current temperature, humidity, wind speed, weather code, and 5-day daily min/max temperatures.
4. **Emoji-free Weather Code Map:** Maps Open-Meteo WMO codes to clean labels (`Clear`, `Cloudy`, `Rain`, `Snow`, `Fog`, `Drizzle`, `Storm`) and descriptions.
5. **Safe DOM Rendering:** Builds current-weather and 5-day forecast cards using `document.createElement` and `textContent`, formatting dates with `toLocaleDateString`.
6. **All UI States:** Handles Loading (with button disabled), empty input, City not found, and Network problem messages.
7. **Persistence & Rate Limiting:** Saves the last searched city in `localStorage` and only calls the API on submit/chip click (never on every keystroke).
8. **Error Handling Note:** Network failures are caught in `try/catch`, HTTP errors are caught via `if (!response.ok)`, and user-facing messages are shown inside an `aria-live="polite"` status banner.
