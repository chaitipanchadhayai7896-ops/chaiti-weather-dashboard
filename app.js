// Keep API URLs in one place so they are easy to update
const API_CONFIG = {
  GEOCODING_URL: "https://geocoding-api.open-meteo.com/v1/search",
  FORECAST_URL: "https://api.open-meteo.com/v1/forecast"
};

const STORAGE_KEY = "chaiti_weather_last_city_v1";

// Weather code map (emoji-free labels + descriptive text per Open-Meteo WMO table)
const WEATHER_CODES = {
  0: { label: "Clear", text: "Clear sky" },
  1: { label: "Clear", text: "Mainly clear" },
  2: { label: "Cloudy", text: "Partly cloudy" },
  3: { label: "Cloudy", text: "Overcast" },
  45: { label: "Fog", text: "Foggy conditions" },
  48: { label: "Fog", text: "Depositing rime fog" },
  51: { label: "Drizzle", text: "Light drizzle" },
  53: { label: "Drizzle", text: "Moderate drizzle" },
  55: { label: "Drizzle", text: "Dense drizzle" },
  61: { label: "Rain", text: "Slight rain" },
  63: { label: "Rain", text: "Moderate rain" },
  65: { label: "Rain", text: "Heavy rain" },
  71: { label: "Snow", text: "Slight snow fall" },
  73: { label: "Snow", text: "Moderate snow fall" },
  75: { label: "Snow", text: "Heavy snow fall" },
  80: { label: "Rain", text: "Slight rain showers" },
  81: { label: "Rain", text: "Moderate rain showers" },
  82: { label: "Rain", text: "Violent rain showers" },
  95: { label: "Storm", text: "Thunderstorm" },
  96: { label: "Storm", text: "Thunderstorm with slight hail" },
  99: { label: "Storm", text: "Thunderstorm with heavy hail" }
};

function describeWeatherCode(code) {
  return WEATHER_CODES[code] || { label: "Variable", text: "Variable conditions" };
}

// DOM Elements
const searchForm = document.getElementById("search-form");
const cityInput = document.getElementById("city-input");
const searchBtn = document.getElementById("search-btn");
const statusArea = document.getElementById("status-area");
const currentWeatherEl = document.getElementById("current-weather");
const forecastSectionEl = document.getElementById("forecast-section");
const forecastGridEl = document.getElementById("forecast-grid");
const unitButtons = document.querySelectorAll(".unit-btn");
const chipButtons = document.querySelectorAll(".chip-btn");

let unit = "c";
let lastData = null;

// UI State Helpers
function setLoading(isLoading, message = "") {
  searchBtn.disabled = isLoading;
  chipButtons.forEach((btn) => {
    btn.disabled = isLoading;
  });

  if (isLoading) {
    showStatus(message || "Loading weather data...", "loading");
  }
}

function showStatus(message, type = "error") {
  statusArea.textContent = message;
  statusArea.className = `status-area is-${type}`;
  statusArea.hidden = false;
}

function hideStatus() {
  statusArea.hidden = true;
  statusArea.textContent = "";
}

function formatTemp(celsius) {
  if (typeof celsius !== "number" || Number.isNaN(celsius)) return "--";
  const value = unit === "f" ? (celsius * 9) / 5 + 32 : celsius;
  return `${Math.round(value)}°${unit.toUpperCase()}`;
}

function createEl(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
}

// Step 3: Look up the city using geocoding API
async function findCity(name) {
  const url = `${API_CONFIG.GEOCODING_URL}?name=${encodeURIComponent(name)}&count=1&language=en&format=json`;
  let response;

  try {
    response = await fetch(url);
  } catch {
    throw new Error("Network problem: Unable to reach the weather service. Please check your internet connection.");
  }

  if (!response.ok) {
    throw new Error("Network problem: Geocoding service returned an unexpected response.");
  }

  const data = await response.json();
  if (!data.results || data.results.length === 0) {
    throw new Error(`City not found: We could not find "${name}". Please check the spelling and try again.`);
  }

  const first = data.results[0];
  return {
    name: first.name,
    admin1: first.admin1 || "",
    country: first.country || "",
    latitude: first.latitude,
    longitude: first.longitude
  };
}

// Step 4: Fetch current weather and 5-day daily forecast
async function getWeather(lat, lon) {
  const url =
    `${API_CONFIG.FORECAST_URL}?latitude=${encodeURIComponent(lat)}&longitude=${encodeURIComponent(lon)}` +
    "&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m" +
    "&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=5";

  let response;
  try {
    response = await fetch(url);
  } catch {
    throw new Error("Network problem: Unable to fetch forecast data. Please check your internet connection.");
  }

  if (!response.ok) {
    throw new Error("Network problem: Forecast service returned an unexpected response.");
  }

  return response.json();
}

// Step 6: Render results safely with textContent (no raw HTML injection)
function renderCurrentWeather(place, current) {
  currentWeatherEl.textContent = "";

  const meta = describeWeatherCode(current.weather_code);
  const locationParts = [place.name, place.admin1, place.country].filter(Boolean);

  const leftCol = createEl("div");
  leftCol.append(
    createEl("p", "current-location", locationParts.join(", ")),
    createEl("span", "current-label", meta.label),
    createEl("p", "current-desc", meta.text)
  );

  const tempRow = createEl("div", "current-temp-row");
  tempRow.append(createEl("span", "current-temp", formatTemp(current.temperature_2m)));
  leftCol.append(tempRow);

  const rightCol = createEl("div", "metrics-grid");
  const metrics = [
    ["Feels Like", formatTemp(current.apparent_temperature)],
    ["Humidity", `${current.relative_humidity_2m}%`],
    ["Wind Speed", `${Math.round(current.wind_speed_10m)} km/h`],
    ["Coordinates", `${place.latitude.toFixed(2)}, ${place.longitude.toFixed(2)}`]
  ];

  metrics.forEach(([label, value]) => {
    const box = createEl("div", "metric-box");
    box.append(
      createEl("span", "metric-label", label),
      createEl("span", "metric-value", value)
    );
    rightCol.append(box);
  });

  currentWeatherEl.append(leftCol, rightCol);
  currentWeatherEl.hidden = false;
}

function renderForecast(daily) {
  forecastGridEl.textContent = "";

  daily.time.slice(0, 5).forEach((dateStr, i) => {
    const meta = describeWeatherCode(daily.weather_code[i]);
    const dateObj = new Date(`${dateStr}T00:00:00`);
    const dayName = dateObj.toLocaleDateString("en-US", { weekday: "short" });
    const formattedDate = dateObj.toLocaleDateString("en-US", { month: "short", day: "numeric" });

    const card = createEl("article", "forecast-card");
    card.append(
      createEl("p", "forecast-day", dayName),
      createEl("p", "forecast-date", formattedDate),
      createEl("span", "forecast-label", meta.label),
      createEl("p", "forecast-desc", meta.text)
    );

    const temps = createEl("p", "forecast-temps");
    const maxSpan = createEl("span", "", formatTemp(daily.temperature_2m_max[i]));
    const minSpan = createEl("span", "forecast-min", formatTemp(daily.temperature_2m_min[i]));
    temps.append(maxSpan, minSpan);
    card.append(temps);

    forecastGridEl.append(card);
  });

  forecastSectionEl.hidden = false;
}

function renderAll() {
  if (!lastData) return;
  renderCurrentWeather(lastData.place, lastData.weather.current);
  renderForecast(lastData.weather.daily);
}

// Main search flow (handles validation, loading, errors, and localStorage)
async function handleSearch(rawQuery) {
  const query = rawQuery.trim();

  if (!query) {
    showStatus("Please enter a city name before searching.", "error");
    cityInput.focus();
    return;
  }

  setLoading(true, `Loading weather for "${query}"...`);

  try {
    const place = await findCity(query);
    const weather = await getWeather(place.latitude, place.longitude);

    lastData = { place, weather };
    try {
      localStorage.setItem(STORAGE_KEY, place.name);
    } catch {
      // Ignore storage quota / privacy mode errors
    }

    hideStatus();
    renderAll();
  } catch (err) {
    currentWeatherEl.hidden = true;
    forecastSectionEl.hidden = true;
    showStatus(err.message || "Network problem: Something went wrong. Please try again.", "error");
  } finally {
    setLoading(false);
  }
}

// Event Listeners (no API calls on every key press — only on form submit or quick chip click)
searchForm.addEventListener("submit", (event) => {
  event.preventDefault();
  handleSearch(cityInput.value);
});

unitButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    unit = btn.dataset.unit;
    unitButtons.forEach((b) => {
      const active = b === btn;
      b.classList.toggle("is-active", active);
      b.setAttribute("aria-pressed", String(active));
    });
    renderAll();
  });
});

chipButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    const city = btn.dataset.city;
    cityInput.value = city;
    handleSearch(city);
  });
});

// Load last searched city from localStorage, fallback to Pune
const savedCity = (() => {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
})();

const initialCity = savedCity || "Pune";
cityInput.value = initialCity;
handleSearch(initialCity);
