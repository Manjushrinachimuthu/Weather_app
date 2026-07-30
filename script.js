// ── Weather API Config ────────────────────────────────────────────
const weatherApi = {
    key: '4eb3703790b356562054106543b748b2',
    baseUrl:     'https://api.openweathermap.org/data/2.5/weather',
    forecastUrl: 'https://api.openweathermap.org/data/2.5/forecast',
    aqiUrl:      'https://api.openweathermap.org/data/2.5/air_pollution'
};

// ── State ─────────────────────────────────────────────────────────
let isFahrenheit    = false;
let lastWeatherData = null;
let lastLat         = null;
let lastLon         = null;
let autoRefreshTimer = null;
let searchHistory   = JSON.parse(localStorage.getItem('weatherHistory') || '[]');
let favorites       = JSON.parse(localStorage.getItem('weatherFavorites') || '[]');

// ── DOM References ────────────────────────────────────────────────
const searchInputBox  = document.getElementById('input-box');
const searchBtn       = document.getElementById('search-btn');
const locationBtn     = document.getElementById('location-btn');
const unitToggleInput = document.getElementById('unit-toggle-input');
const themeToggle     = document.getElementById('theme-toggle');
const themeIcon       = document.getElementById('theme-icon');
const spinner         = document.getElementById('spinner');
const refreshBtn      = document.getElementById('refresh-btn');

// ── Live Clock ────────────────────────────────────────────────────
function startClock() {
    const clockEl = document.getElementById('live-clock');
    function tick() {
        const now  = new Date();
        const h    = addZero(now.getHours());
        const m    = addZero(now.getMinutes());
        const s    = addZero(now.getSeconds());
        const days = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
        clockEl.textContent = `${days[now.getDay()]}  ${h}:${m}:${s}`;
    }
    tick();
    setInterval(tick, 1000);
}
startClock();

// ── Persist & Restore Theme ───────────────────────────────────────
const savedTheme = localStorage.getItem('weatherTheme') || 'light';
document.documentElement.setAttribute('data-theme', savedTheme);
themeIcon.className = savedTheme === 'dark' ? 'fas fa-sun' : 'fas fa-moon';

// ── Event Listeners ───────────────────────────────────────────────

searchInputBox.addEventListener('keypress', e => {
    if (e.keyCode === 13) triggerSearch();
});

searchBtn.addEventListener('click', triggerSearch);

locationBtn.addEventListener('click', () => {
    if (!navigator.geolocation) {
        swal("Not Supported", "Geolocation is not supported by your browser.", "warning");
        return;
    }
    showSpinner();
    navigator.geolocation.getCurrentPosition(
        pos => getWeatherByCoords(pos.coords.latitude, pos.coords.longitude),
        ()  => { hideSpinner(); swal("Location Error", "Allow location access and try again.", "error"); }
    );
});

unitToggleInput.addEventListener('change', () => {
    isFahrenheit = unitToggleInput.checked;
    document.getElementById('celsius-label').classList.toggle('active', !isFahrenheit);
    document.getElementById('fahrenheit-label').classList.toggle('active', isFahrenheit);
    if (lastWeatherData) showWeatherReport(lastWeatherData);
});

themeToggle.addEventListener('click', () => {
    const html   = document.documentElement;
    const isDark = html.getAttribute('data-theme') === 'dark';
    const next   = isDark ? 'light' : 'dark';
    html.setAttribute('data-theme', next);
    themeIcon.className = isDark ? 'fas fa-moon' : 'fas fa-sun';
    localStorage.setItem('weatherTheme', next);
});

// Refresh button
refreshBtn.addEventListener('click', () => {
    if (lastWeatherData) {
        getWeatherByCoords(lastLat, lastLon);
    }
});

// Keyboard shortcut Ctrl+K / Cmd+K → focus search
document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        searchInputBox.focus();
        searchInputBox.select();
    }
    // Ctrl+D → dark mode toggle
    if ((e.ctrlKey || e.metaKey) && e.key === 'd') {
        e.preventDefault();
        themeToggle.click();
    }
});

// ── Core Search ───────────────────────────────────────────────────

function triggerSearch() {
    const city = searchInputBox.value.trim();
    if (city) getWeatherReport(city);
}

function showSpinner() {
    spinner.style.display = 'block';
    document.getElementById('weather-body').style.display       = 'none';
    document.getElementById('forecast-container').style.display  = 'none';
    document.getElementById('aqi-container').style.display       = 'none';
    document.getElementById('hourly-container').style.display    = 'none';
    document.getElementById('alert-banner').style.display        = 'none';
}

function hideSpinner() {
    spinner.style.display = 'none';
}

// Fetch by city name
function getWeatherReport(city) {
    showSpinner();
    fetch(`${weatherApi.baseUrl}?q=${encodeURIComponent(city)}&appid=${weatherApi.key}&units=metric`)
        .then(r => r.json())
        .then(data => {
            hideSpinner();
            showWeatherReport(data);
            if (data.cod === 200) {
                lastLat = data.coord.lat;
                lastLon = data.coord.lon;
                saveSearch(data.name);
                getForecast(data.coord.lat, data.coord.lon);
                getAQI(data.coord.lat, data.coord.lon);
                startAutoRefresh();
            }
        })
        .catch(() => { hideSpinner(); swal("Network Error", "Unable to fetch data. Check your connection.", "error"); });
}

// Fetch by coordinates
function getWeatherByCoords(lat, lon) {
    fetch(`${weatherApi.baseUrl}?lat=${lat}&lon=${lon}&appid=${weatherApi.key}&units=metric`)
        .then(r => r.json())
        .then(data => {
            hideSpinner();
            showWeatherReport(data);
            if (data.cod === 200) {
                lastLat = lat;
                lastLon = lon;
                saveSearch(data.name);
                getForecast(lat, lon);
                getAQI(lat, lon);
                startAutoRefresh();
            }
        })
        .catch(() => { hideSpinner(); swal("Network Error", "Unable to fetch data. Check your connection.", "error"); });
}

// ── Auto Refresh every 10 minutes ────────────────────────────────
function startAutoRefresh() {
    if (autoRefreshTimer) clearInterval(autoRefreshTimer);
    autoRefreshTimer = setInterval(() => {
        if (lastLat && lastLon) getWeatherByCoords(lastLat, lastLon);
    }, 10 * 60 * 1000);
}

// ── Recent Search History ─────────────────────────────────────────

function saveSearch(city) {
    searchHistory = [city, ...searchHistory.filter(c => c.toLowerCase() !== city.toLowerCase())].slice(0, 5);
    localStorage.setItem('weatherHistory', JSON.stringify(searchHistory));
    renderHistory();
}

function renderHistory() {
    const container = document.getElementById('recent-searches');
    const tags      = document.getElementById('recent-tags');
    if (!searchHistory.length) { container.style.display = 'none'; return; }
    container.style.display = 'block';
    tags.innerHTML = searchHistory.map(city =>
        `<button class="history-tag" onclick="getWeatherReport('${city}')">${city}</button>`
    ).join('');
}

renderHistory(); // restore on page load

// ── Favorites ─────────────────────────────────────────────────────
function toggleFavorite(city) {
    const idx = favorites.findIndex(c => c.toLowerCase() === city.toLowerCase());
    if (idx > -1) {
        favorites.splice(idx, 1);
    } else {
        if (favorites.length >= 5) {
            swal("Limit Reached", "You can save up to 5 favorite cities. Remove one first.", "warning");
            return;
        }
        favorites.push(city);
    }
    localStorage.setItem('weatherFavorites', JSON.stringify(favorites));
    renderFavorites();
    updateFavBtn(city);
}

function isFavorite(city) {
    return favorites.some(c => c.toLowerCase() === city.toLowerCase());
}

function updateFavBtn(city) {
    const btn = document.getElementById('fav-btn');
    if (!btn) return;
    const fav = isFavorite(city);
    btn.innerHTML = fav ? '<i class="fas fa-heart"></i> Saved' : '<i class="far fa-heart"></i> Save City';
    btn.style.background = fav ? '#e91e63' : '';
}

function renderFavorites() {
    const section = document.getElementById('favorites-section');
    const tags    = document.getElementById('favorite-tags');
    if (!favorites.length) { section.style.display = 'none'; return; }
    section.style.display = 'block';
    tags.innerHTML = favorites.map(city =>
        `<button class="history-tag fav-tag" onclick="getWeatherReport('${city}')">
            <i class="fas fa-heart"></i> ${city}
         </button>`
    ).join('');
}

renderFavorites();

// ── Fetch Forecast + Hourly ───────────────────────────────────────

function getForecast(lat, lon) {
    fetch(`${weatherApi.forecastUrl}?lat=${lat}&lon=${lon}&appid=${weatherApi.key}&units=metric`)
        .then(r => r.json())
        .then(data => {
            showForecast(data);
            showHourly(data);
        })
        .catch(() => console.error("Forecast fetch failed"));
}

// ── Fetch AQI ─────────────────────────────────────────────────────

function getAQI(lat, lon) {
    fetch(`${weatherApi.aqiUrl}?lat=${lat}&lon=${lon}&appid=${weatherApi.key}`)
        .then(r => r.json())
        .then(showAQI)
        .catch(() => console.error("AQI fetch failed"));
}

// ── Display: Current Weather ──────────────────────────────────────

function showWeatherReport(weather) {
    const code = weather.cod;
    if (code === 400 || code === '400') { swal("Empty Input",    "Please enter a city name.", "error");                    reset(); return; }
    if (code === 404 || code === '404') { swal("City Not Found", "The entered city didn't match any results.", "warning"); reset(); return; }

    lastWeatherData = weather;

    const tempC      = weather.main.temp;
    const tempMinC   = weather.main.temp_min;
    const tempMaxC   = weather.main.temp_max;
    const feelsLikeC = weather.main.feels_like;

    const unit        = isFahrenheit ? '°F' : '°C';
    const displayTemp = isFahrenheit ? toF(tempC)      : Math.round(tempC);
    const displayMin  = isFahrenheit ? toF(tempMinC)   : Math.floor(tempMinC);
    const displayMax  = isFahrenheit ? toF(tempMaxC)   : Math.ceil(tempMaxC);
    const displayFeel = isFahrenheit ? toF(feelsLikeC) : Math.round(feelsLikeC);

    const suggestion   = getClothingAndTravel(tempC, weather.weather[0].main);
    const todayDate    = new Date();
    const visibilityKm = weather.visibility ? (weather.visibility / 1000).toFixed(1) : 'N/A';
    const windDir      = getWindDirection(weather.wind.deg);
    const sunrise      = formatUnixTime(weather.sys.sunrise, weather.timezone);
    const sunset       = formatUnixTime(weather.sys.sunset,  weather.timezone);
    const humidity     = weather.main.humidity;

    // Dew Point formula: T - ((100 - RH) / 5)
    const dewPointC    = (tempC - ((100 - humidity) / 5)).toFixed(1);
    const dewDisplay   = isFahrenheit ? `${toF(parseFloat(dewPointC))}°F` : `${dewPointC}°C`;

    // Heat Index (only meaningful if temp > 27°C)
    const heatIdx      = calcHeatIndex(tempC, humidity);
    const heatDisplay  = heatIdx !== null
        ? (isFahrenheit ? `${toF(heatIdx)}${unit}` : `${heatIdx}${unit}`)
        : null;

    // Feels-like emoji
    const feelEmoji    = getFeelEmoji(tempC);

    // UV Index estimate from clouds
    const uvInfo       = getUVEstimate(weather.clouds.all, weather.weather[0].main);

    // Weather Alert
    showWeatherAlert(tempC, weather.weather[0].main, weather.wind.speed);

    // Favorite state
    const favLabel     = isFavorite(weather.name)
        ? '<i class="fas fa-heart"></i> Saved'
        : '<i class="far fa-heart"></i> Save City';
    const favStyle     = isFavorite(weather.name) ? 'background:#e91e63;' : '';

    const weatherBody  = document.getElementById('weather-body');
    weatherBody.innerHTML = `
        <div class="location-deatils">
            <div class="city"><i class="fas fa-map-marker-alt"></i> ${weather.name}, ${weather.sys.country}</div>
            <div class="date">${dateManage(todayDate)}</div>
        </div>

        <div class="weather-status">
            <div class="temp">${displayTemp}${unit} <span class="feel-emoji">${feelEmoji}</span></div>
            <div class="weather">${weather.weather[0].main} <i class="${getIconClass(weather.weather[0].main)}"></i></div>
            <div class="weather-desc">${weather.weather[0].description}</div>
            <div class="min-max">${displayMin}${unit} (min) &nbsp;/&nbsp; ${displayMax}${unit} (max)</div>
            <div id="updated_on">Updated as of ${getTime(todayDate)}</div>
        </div>

        <hr>

        <div class="day-details">
            <div class="basic">
                <span title="Apparent temperature"><i class="fas fa-thermometer-half"></i> Feels like ${displayFeel}${unit}</span>
                <span title="Atmospheric pressure"><i class="fas fa-compress-arrows-alt"></i> Pressure ${weather.main.pressure} mb</span>
                <span title="Wind speed and direction"><i class="fas fa-wind"></i> Wind ${weather.wind.speed} km/h ${windDir}</span>
                <span title="Dew point temperature"><i class="fas fa-tint"></i> Dew Point ${dewDisplay}</span>
                <span title="Visibility distance"><i class="fas fa-eye"></i> Visibility ${visibilityKm} km</span>
                <span title="Cloud coverage"><i class="fas fa-cloud"></i> Cloud Cover ${weather.clouds.all}%</span>
                <span title="Local sunrise time"><i class="fas fa-sun"></i> Sunrise ${sunrise}</span>
                <span title="Local sunset time"><i class="fas fa-moon"></i> Sunset ${sunset}</span>
                ${heatDisplay ? `<span title="Heat index feels hotter due to humidity"><i class="fas fa-fire"></i> Heat Index ${heatDisplay}</span>` : ''}
                <span title="UV radiation level estimate"><i class="fas fa-radiation-alt"></i> UV: ${uvInfo.label} ${uvInfo.emoji}</span>
            </div>

            <!-- Humidity Bar -->
            <div class="humidity-section">
                <div class="humidity-label">
                    <span><i class="fas fa-tint"></i> Humidity</span>
                    <span class="humidity-value">${humidity}%</span>
                </div>
                <div class="humidity-bar-bg">
                    <div class="humidity-bar-fill" style="width:${humidity}%"></div>
                </div>
            </div>

            <div class="suggestions">
                <div class="clothing">👗 <b>Clothing:</b> ${suggestion.clothing}</div>
                <div class="travel">✈️ <b>Travel Guide:</b> ${suggestion.travel}</div>
            </div>

            <!-- Action Buttons -->
            <div class="action-buttons">
                <button class="share-btn" onclick="shareWeather()">
                    <i class="fas fa-share-alt"></i> Share
                </button>
                <button class="fav-btn" id="fav-btn" onclick="toggleFavorite('${weather.name}')" style="${favStyle}">
                    ${favLabel}
                </button>
                <button class="map-btn" onclick="openWeatherMap(${weather.coord.lat}, ${weather.coord.lon})">
                    <i class="fas fa-map"></i> Map
                </button>
                <button class="print-btn" onclick="printWeather()">
                    <i class="fas fa-print"></i> Print
                </button>
            </div>
        </div>
    `;

    // Build print card
    buildPrintCard(weather, displayTemp, unit, humidity, sunrise, sunset, windDir, visibilityKm);

    weatherBody.style.display = 'block';
    changeBg(weather.weather[0].main);
    reset();
}

// ── Display: AQI ──────────────────────────────────────────────────

function showAQI(data) {
    const aqiContainer = document.getElementById('aqi-container');
    const aqiContent   = document.getElementById('aqi-content');

    if (!data.list || !data.list.length) return;

    const aqi        = data.list[0].main.aqi;
    const components = data.list[0].components;

    const aqiLevels = {
        1: { label: 'Good',      color: '#4caf50', icon: '😊' },
        2: { label: 'Fair',      color: '#8bc34a', icon: '🙂' },
        3: { label: 'Moderate',  color: '#ffc107', icon: '😐' },
        4: { label: 'Poor',      color: '#ff5722', icon: '😷' },
        5: { label: 'Very Poor', color: '#9c27b0', icon: '🚫' }
    };

    const level = aqiLevels[aqi] || aqiLevels[3];

    aqiContent.innerHTML = `
        <div class="aqi-badge" style="background:${level.color}">
            ${level.icon} AQI ${aqi} — ${level.label}
        </div>
        <div class="aqi-grid">
            <span><b>PM2.5</b><br>${components.pm2_5} µg/m³</span>
            <span><b>PM10</b><br>${components.pm10} µg/m³</span>
            <span><b>CO</b><br>${components.co} µg/m³</span>
            <span><b>NO₂</b><br>${components.no2} µg/m³</span>
            <span><b>O₃</b><br>${components.o3} µg/m³</span>
            <span><b>SO₂</b><br>${components.so2} µg/m³</span>
        </div>
    `;

    aqiContainer.style.display = 'block';
}

// ── Display: 5-Day Forecast ───────────────────────────────────────

function showForecast(data) {
    const forecastContainer = document.getElementById('forecast-container');
    const forecastCards     = document.getElementById('forecast-cards');

    const dailyData = data.list.filter(item => item.dt_txt.includes('12:00:00'));

    forecastCards.innerHTML = dailyData.slice(0, 5).map(item => {
        const date       = new Date(item.dt_txt);
        const dayName    = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][date.getDay()];
        const tempC      = Math.round(item.main.temp);
        const displayTemp = isFahrenheit ? `${toF(tempC)}°F` : `${tempC}°C`;
        const icon       = getIconClass(item.weather[0].main);
        const hum        = item.main.humidity;
        return `
            <div class="forecast-card">
                <div class="forecast-day">${dayName}</div>
                <div class="forecast-date">${date.getDate()}/${date.getMonth() + 1}</div>
                <i class="${icon} forecast-icon"></i>
                <div class="forecast-desc">${item.weather[0].main}</div>
                <div class="forecast-temp">${displayTemp}</div>
                <div class="forecast-hum"><i class="fas fa-tint"></i> ${hum}%</div>
            </div>
        `;
    }).join('');

    forecastContainer.style.display = 'block';
}

// ── Display: Hourly Forecast (next 8 slots = 24h) ─────────────────
function showHourly(data) {
    const container = document.getElementById('hourly-container');
    const cards     = document.getElementById('hourly-cards');
    const next8     = data.list.slice(0, 8);

    cards.innerHTML = next8.map(item => {
        const date     = new Date(item.dt * 1000);
        const h        = addZero(date.getHours());
        const m        = addZero(date.getMinutes());
        const tempC    = Math.round(item.main.temp);
        const dispTemp = isFahrenheit ? `${toF(tempC)}°F` : `${tempC}°C`;
        const icon     = getIconClass(item.weather[0].main);
        return `
            <div class="hourly-card">
                <div class="hourly-time">${h}:${m}</div>
                <i class="${icon} hourly-icon"></i>
                <div class="hourly-temp">${dispTemp}</div>
                <div class="hourly-desc">${item.weather[0].main}</div>
            </div>
        `;
    }).join('');

    container.style.display = 'block';
}

// ── Weather Alert Banner ──────────────────────────────────────────
function showWeatherAlert(tempC, condition, windSpeed) {
    const banner  = document.getElementById('alert-banner');
    let alertMsg  = '';
    let alertType = '';

    const w = condition.toLowerCase();
    if (tempC >= 40) {
        alertMsg  = '🔥 Extreme Heat Warning! Stay hydrated and avoid direct sun.';
        alertType = 'danger';
    } else if (tempC >= 35) {
        alertMsg  = '☀️ Heat Advisory: High temperatures. Carry water.';
        alertType = 'warning';
    } else if (tempC <= 0) {
        alertMsg  = '🧊 Freezing Alert! Risk of frost. Dress warmly.';
        alertType = 'info';
    } else if (w.includes('thunderstorm')) {
        alertMsg  = '⛈️ Thunderstorm Warning! Stay indoors.';
        alertType = 'danger';
    } else if (w.includes('snow')) {
        alertMsg  = '❄️ Snowfall Alert! Roads may be slippery.';
        alertType = 'info';
    } else if (windSpeed >= 50) {
        alertMsg  = '💨 High Wind Warning! Secure loose objects.';
        alertType = 'warning';
    }

    if (alertMsg) {
        banner.textContent   = alertMsg;
        banner.className     = `alert-banner alert-${alertType}`;
        banner.style.display = 'block';
    } else {
        banner.style.display = 'none';
    }
}

// ── Print Weather ─────────────────────────────────────────────────
function buildPrintCard(w, temp, unit, humidity, sunrise, sunset, windDir, vis) {
    const card = document.getElementById('print-card');
    card.innerHTML = `
        <div class="print-header">
            <h2>🌤 Weather Report — ${w.name}, ${w.sys.country}</h2>
            <p>${dateManage(new Date())}</p>
        </div>
        <div class="print-body">
            <p><b>Temperature:</b> ${temp}${unit}</p>
            <p><b>Condition:</b> ${w.weather[0].description}</p>
            <p><b>Feels Like:</b> ${Math.round(w.main.feels_like)}°C</p>
            <p><b>Humidity:</b> ${humidity}%</p>
            <p><b>Wind:</b> ${w.wind.speed} km/h ${windDir}</p>
            <p><b>Visibility:</b> ${vis} km</p>
            <p><b>Pressure:</b> ${w.main.pressure} mb</p>
            <p><b>Sunrise:</b> ${sunrise} &nbsp; <b>Sunset:</b> ${sunset}</p>
            <p><b>Cloud Cover:</b> ${w.clouds.all}%</p>
        </div>
        <div class="print-footer">Generated by Weather App</div>
    `;
}

function printWeather() {
    window.print();
}

// ── Open Weather Map ──────────────────────────────────────────────
function openWeatherMap(lat, lon) {
    window.open(`https://openweathermap.org/weathermap?basemap=map&cities=true&layer=temperature&lat=${lat}&lon=${lon}&zoom=8`, '_blank');
}

// ── Heat Index Calculator ─────────────────────────────────────────
function calcHeatIndex(t, rh) {
    if (t < 27) return null;
    // Rothfusz regression
    const hi = -8.78469475556 + 1.61139411 * t + 2.33854883889 * rh
        - 0.14611605 * t * rh - 0.012308094 * t * t
        - 0.016424828 * rh * rh + 0.002211732 * t * t * rh
        + 0.00072546 * t * rh * rh - 0.000003582 * t * t * rh * rh;
    return Math.round(hi);
}

// ── UV Estimate from cloud cover ──────────────────────────────────
function getUVEstimate(clouds, condition) {
    const w = condition.toLowerCase();
    if (w.includes('thunderstorm') || w.includes('rain')) return { label: 'Low',      emoji: '🟢' };
    if (clouds > 80)                                       return { label: 'Low',      emoji: '🟢' };
    if (clouds > 50)                                       return { label: 'Moderate', emoji: '🟡' };
    if (clouds > 20)                                       return { label: 'High',     emoji: '🟠' };
    return                                                        { label: 'Very High', emoji: '🔴' };
}

// ── Feels-like Emoji ──────────────────────────────────────────────
function getFeelEmoji(temp) {
    if (temp >= 40) return '🥵';
    if (temp >= 30) return '😓';
    if (temp >= 20) return '😊';
    if (temp >= 10) return '🙂';
    if (temp >= 0)  return '🥶';
    return '🧊';
}

// ── Share Weather ─────────────────────────────────────────────────

function shareWeather() {
    if (!lastWeatherData) return;
    const w    = lastWeatherData;
    const unit = isFahrenheit ? '°F' : '°C';
    const temp = isFahrenheit ? toF(w.main.temp) : Math.round(w.main.temp);
    const text = `🌤 Weather in ${w.name}, ${w.sys.country}\n🌡 Temp: ${temp}${unit}\n☁ ${w.weather[0].description}\n💧 Humidity: ${w.main.humidity}%\n🌬 Wind: ${w.wind.speed} km/h\n📅 ${dateManage(new Date())}`;
    navigator.clipboard.writeText(text)
        .then(() => swal("Copied!", "Weather summary copied to clipboard.", "success"))
        .catch(() => swal("Oops!", "Could not copy to clipboard.", "error"));
}

// ── Utility Functions ─────────────────────────────────────────────

function toF(c) { return Math.round((c * 9 / 5) + 32); }

function getTime(d) { return `${addZero(d.getHours())}:${addZero(d.getMinutes())}`; }

function addZero(i) { return i < 10 ? '0' + i : i; }

function dateManage(d) {
    const days   = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
    const months = ['January','February','March','April','May','June','July','August','September','October','November','December'];
    return `${d.getDate()} ${months[d.getMonth()]} (${days[d.getDay()]}), ${d.getFullYear()}`;
}

// Convert unix timestamp + timezone offset to local time string
function formatUnixTime(unix, timezoneOffset) {
    // timezoneOffset is seconds from UTC
    const utcMs    = unix * 1000;
    const localMs  = utcMs + timezoneOffset * 1000;
    const date     = new Date(localMs);
    const h        = addZero(date.getUTCHours());
    const m        = addZero(date.getUTCMinutes());
    return `${h}:${m}`;
}

// Convert wind degrees to compass direction
function getWindDirection(deg) {
    if (deg === undefined || deg === null) return '';
    const dirs = ['N','NE','E','SE','S','SW','W','NW'];
    return dirs[Math.round(deg / 45) % 8];
}

function changeBg(status) {
    const bgMap = {
        'Clouds':      'url(img/clouds.jpg)',
        'Rain':        'url(img/rainy.jpg)',
        'Clear':       'url(img/clear.jpg)',
        'Snow':        'url(img/snow.jpg)',
        'Sunny':       'url(img/sunny.jpg)',
        'Thunderstorm':'url(img/thunderstrom.jpg)',
        'Drizzle':     'url(img/drizzle.jpg)',
        'Mist':        'url(img/mist.jpg)',
        'Haze':        'url(img/mist.jpg)',
        'Fog':         'url(img/mist.jpg)'
    };
    document.body.style.backgroundImage = bgMap[status] || 'url(img/bg.jpg)';
}

function getIconClass(w) {
    const iconMap = {
        'Rain':        'fas fa-cloud-showers-heavy',
        'Clouds':      'fas fa-cloud',
        'Clear':       'fas fa-cloud-sun',
        'Snow':        'fas fa-snowman',
        'Sunny':       'fas fa-sun',
        'Mist':        'fas fa-smog',
        'Haze':        'fas fa-smog',
        'Fog':         'fas fa-smog',
        'Thunderstorm':'fas fa-bolt',
        'Drizzle':     'fas fa-cloud-rain'
    };
    return iconMap[w] || 'fas fa-cloud-sun';
}

function getClothingAndTravel(temp, weather) {
    const w = weather.toLowerCase();
    if (w.includes("thunderstorm")) return { clothing: "⛈️ Stay indoors if possible",                        travel: "🚫 Not safe for travel. Flights and road travel may get delayed." };
    if (w.includes("snow"))         return { clothing: "❄️ Wear heavy jackets, gloves and boots",             travel: "⚠️ Avoid long travel. Roads may be blocked due to snow." };
    if (w.includes("rain") || w.includes("drizzle")) return { clothing: "🌧️ Wear a raincoat and waterproof shoes", travel: "🚗 Travel with caution. Carry an umbrella. Roads may be slippery." };
    if (temp > 30)   return { clothing: "☀️ Wear light cotton clothes and sunglasses", travel: "🧴 Safe to travel. Carry water and avoid afternoon sun." };
    if (temp >= 20)  return { clothing: "👕 T-shirt and jeans are comfortable",        travel: "✈️ Ideal weather for travelling and sightseeing." };
    if (temp >= 10)  return { clothing: "🧥 Wear a light jacket or hoodie",            travel: "🚶 Good for short trips. Carry warm clothes." };
    return                   { clothing: "🥶 Wear sweaters, jackets and warm clothes",  travel: "⚠️ Travel only if necessary. Cold conditions expected." };
}

function reset() { document.getElementById('input-box').value = ''; }
