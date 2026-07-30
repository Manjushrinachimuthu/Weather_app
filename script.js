// Weather API config
const weatherApi = {
    key: '4eb3703790b356562054106543b748b2',
    baseUrl: 'https://api.openweathermap.org/data/2.5/weather',
    forecastUrl: 'https://api.openweathermap.org/data/2.5/forecast'
};

// State
let isFahrenheit = false;
let lastWeatherData = null;

// DOM Elements
const searchInputBox = document.getElementById('input-box');
const searchBtn = document.getElementById('search-btn');
const locationBtn = document.getElementById('location-btn');
const unitToggleInput = document.getElementById('unit-toggle-input');
const themeToggle = document.getElementById('theme-toggle');
const themeIcon = document.getElementById('theme-icon');
const spinner = document.getElementById('spinner');

// ── Event Listeners ──────────────────────────────────────────────

// Enter key search
searchInputBox.addEventListener('keypress', (event) => {
    if (event.keyCode === 13) {
        triggerSearch();
    }
});

// Search button click
searchBtn.addEventListener('click', () => {
    triggerSearch();
});

// Geolocation button
locationBtn.addEventListener('click', () => {
    if (navigator.geolocation) {
        showSpinner();
        navigator.geolocation.getCurrentPosition(
            (position) => {
                const { latitude, longitude } = position.coords;
                getWeatherByCoords(latitude, longitude);
            },
            () => {
                hideSpinner();
                swal("Location Error", "Unable to retrieve your location. Please allow location access.", "error");
            }
        );
    } else {
        swal("Not Supported", "Geolocation is not supported by your browser.", "warning");
    }
});

// Unit toggle (°C / °F)
unitToggleInput.addEventListener('change', () => {
    isFahrenheit = unitToggleInput.checked;
    document.getElementById('celsius-label').classList.toggle('active', !isFahrenheit);
    document.getElementById('fahrenheit-label').classList.toggle('active', isFahrenheit);
    if (lastWeatherData) {
        showWeatherReport(lastWeatherData);
    }
});

// Dark mode toggle
themeToggle.addEventListener('click', () => {
    const html = document.documentElement;
    const isDark = html.getAttribute('data-theme') === 'dark';
    html.setAttribute('data-theme', isDark ? 'light' : 'dark');
    themeIcon.className = isDark ? 'fas fa-moon' : 'fas fa-sun';
});

// ── Core Functions ────────────────────────────────────────────────

function triggerSearch() {
    const city = searchInputBox.value.trim();
    if (city) {
        getWeatherReport(city);
    }
}

function showSpinner() {
    spinner.style.display = 'block';
    document.getElementById('weather-body').style.display = 'none';
    document.getElementById('forecast-container').style.display = 'none';
}

function hideSpinner() {
    spinner.style.display = 'none';
}

// Fetch by city name
function getWeatherReport(city) {
    showSpinner();
    fetch(`${weatherApi.baseUrl}?q=${encodeURIComponent(city)}&appid=${weatherApi.key}&units=metric`)
        .then(res => res.json())
        .then(data => {
            hideSpinner();
            showWeatherReport(data);
            if (data.cod === 200) {
                getForecast(data.coord.lat, data.coord.lon);
            }
        })
        .catch(() => {
            hideSpinner();
            swal("Network Error", "Unable to fetch weather data. Check your connection.", "error");
        });
}

// Fetch by coordinates
function getWeatherByCoords(lat, lon) {
    fetch(`${weatherApi.baseUrl}?lat=${lat}&lon=${lon}&appid=${weatherApi.key}&units=metric`)
        .then(res => res.json())
        .then(data => {
            hideSpinner();
            showWeatherReport(data);
            if (data.cod === 200) {
                getForecast(lat, lon);
            }
        })
        .catch(() => {
            hideSpinner();
            swal("Network Error", "Unable to fetch weather data. Check your connection.", "error");
        });
}

// Fetch 5-day forecast
function getForecast(lat, lon) {
    fetch(`${weatherApi.forecastUrl}?lat=${lat}&lon=${lon}&appid=${weatherApi.key}&units=metric`)
        .then(res => res.json())
        .then(data => showForecast(data))
        .catch(() => console.error("Forecast fetch failed"));
}

// ── Display Functions ─────────────────────────────────────────────

function showWeatherReport(weather) {
    const cityCode = weather.cod;

    if (cityCode === 400 || cityCode === '400') {
        swal("Empty Input", "Please enter a city name.", "error");
        reset();
        return;
    } else if (cityCode === 404 || cityCode === '404') {
        swal("City Not Found", "The entered city didn't match any results.", "warning");
        reset();
        return;
    }

    lastWeatherData = weather;

    const tempC = weather.main.temp;
    const tempMinC = weather.main.temp_min;
    const tempMaxC = weather.main.temp_max;
    const feelsLikeC = weather.main.feels_like;

    const displayTemp = isFahrenheit ? toF(tempC) : Math.round(tempC);
    const displayMin = isFahrenheit ? toF(tempMinC) : Math.floor(tempMinC);
    const displayMax = isFahrenheit ? toF(tempMaxC) : Math.ceil(tempMaxC);
    const displayFeels = isFahrenheit ? toF(feelsLikeC) : Math.round(feelsLikeC);
    const unit = isFahrenheit ? '°F' : '°C';

    const suggestion = getClothingAndTravel(tempC, weather.weather[0].main);
    const todayDate = new Date();
    const parent = document.getElementById('parent');
    const weatherBody = document.getElementById('weather-body');

    // Visibility in km
    const visibilityKm = weather.visibility ? (weather.visibility / 1000).toFixed(1) : 'N/A';

    weatherBody.innerHTML = `
        <div class="location-deatils">
            <div class="city" id="city">
                <i class="fas fa-map-marker-alt"></i> ${weather.name}, ${weather.sys.country}
            </div>
            <div class="date" id="date">${dateManage(todayDate)}</div>
        </div>
        <div class="weather-status">
            <div class="temp" id="temp">${displayTemp}${unit}</div>
            <div class="weather" id="weather">
                ${weather.weather[0].main}
                <i class="${getIconClass(weather.weather[0].main)}"></i>
            </div>
            <div class="weather-desc">${weather.weather[0].description}</div>
            <div class="min-max" id="min-max">
                ${displayMin}${unit} (min) &nbsp;/&nbsp; ${displayMax}${unit} (max)
            </div>
            <div id="updated_on">Updated as of ${getTime(todayDate)}</div>
        </div>
        <hr>
        <div class="day-details">
            <div class="basic">
                <span><i class="fas fa-thermometer-half"></i> Feels like ${displayFeels}${unit}</span>
                <span><i class="fas fa-tint"></i> Humidity ${weather.main.humidity}%</span>
                <span><i class="fas fa-compress-arrows-alt"></i> Pressure ${weather.main.pressure} mb</span>
                <span><i class="fas fa-wind"></i> Wind ${weather.wind.speed} km/h</span>
                <span><i class="fas fa-eye"></i> Visibility ${visibilityKm} km</span>
                <span><i class="fas fa-cloud"></i> Cloud Cover ${weather.clouds.all}%</span>
            </div>
            <div class="suggestions">
                <div class="clothing">👗 <b>Clothing:</b> ${suggestion.clothing}</div>
                <div class="travel">✈️ <b>Travel Guide:</b> ${suggestion.travel}</div>
            </div>
        </div>
    `;

    weatherBody.style.display = 'block';
    parent.append(weatherBody);
    changeBg(weather.weather[0].main);
    reset();
}

// Show 5-day forecast (one entry per day at midday)
function showForecast(data) {
    const forecastContainer = document.getElementById('forecast-container');
    const forecastCards = document.getElementById('forecast-cards');

    // Filter to one reading per day (~12:00)
    const dailyData = data.list.filter(item => item.dt_txt.includes('12:00:00'));

    forecastCards.innerHTML = dailyData.slice(0, 5).map(item => {
        const date = new Date(item.dt_txt);
        const dayName = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][date.getDay()];
        const tempC = Math.round(item.main.temp);
        const displayTemp = isFahrenheit ? `${toF(tempC)}°F` : `${tempC}°C`;
        const icon = getIconClass(item.weather[0].main);
        return `
            <div class="forecast-card">
                <div class="forecast-day">${dayName}</div>
                <div class="forecast-date">${date.getDate()}/${date.getMonth() + 1}</div>
                <i class="${icon} forecast-icon"></i>
                <div class="forecast-desc">${item.weather[0].main}</div>
                <div class="forecast-temp">${displayTemp}</div>
            </div>
        `;
    }).join('');

    forecastContainer.style.display = 'block';
}

// ── Utility Functions ─────────────────────────────────────────────

function toF(celsius) {
    return Math.round((celsius * 9 / 5) + 32);
}

function getTime(todayDate) {
    return `${addZero(todayDate.getHours())}:${addZero(todayDate.getMinutes())}`;
}

function dateManage(dateArg) {
    const days = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
    const months = ['January','February','March','April','May','June','July','August','September','October','November','December'];
    return `${dateArg.getDate()} ${months[dateArg.getMonth()]} (${days[dateArg.getDay()]}), ${dateArg.getFullYear()}`;
}

function changeBg(status) {
    const bgMap = {
        'Clouds': 'url(img/clouds.jpg)',
        'Rain': 'url(img/rainy.jpg)',
        'Clear': 'url(img/clear.jpg)',
        'Snow': 'url(img/snow.jpg)',
        'Sunny': 'url(img/sunny.jpg)',
        'Thunderstorm': 'url(img/thunderstrom.jpg)',
        'Drizzle': 'url(img/drizzle.jpg)',
        'Mist': 'url(img/mist.jpg)',
        'Haze': 'url(img/mist.jpg)',
        'Fog': 'url(img/mist.jpg)'
    };
    document.body.style.backgroundImage = bgMap[status] || 'url(img/bg.jpg)';
}

function getIconClass(classarg) {
    const iconMap = {
        'Rain': 'fas fa-cloud-showers-heavy',
        'Clouds': 'fas fa-cloud',
        'Clear': 'fas fa-cloud-sun',
        'Snow': 'fas fa-snowman',
        'Sunny': 'fas fa-sun',
        'Mist': 'fas fa-smog',
        'Haze': 'fas fa-smog',
        'Fog': 'fas fa-smog',
        'Thunderstorm': 'fas fa-bolt',
        'Drizzle': 'fas fa-cloud-rain'
    };
    return iconMap[classarg] || 'fas fa-cloud-sun';
}

function getClothingAndTravel(temp, weather) {
    const w = weather.toLowerCase();
    if (w.includes("thunderstorm")) return {
        clothing: "⛈️ Stay indoors if possible",
        travel: "🚫 Not safe for travel. Flights and road travel may get delayed."
    };
    if (w.includes("snow")) return {
        clothing: "❄️ Wear heavy jackets, gloves and boots",
        travel: "⚠️ Avoid long travel. Roads may be blocked due to snow."
    };
    if (w.includes("rain") || w.includes("drizzle")) return {
        clothing: "🌧️ Wear a raincoat and waterproof shoes",
        travel: "🚗 Travel with caution. Carry an umbrella. Roads may be slippery."
    };
    if (temp > 30) return {
        clothing: "☀️ Wear light cotton clothes and sunglasses",
        travel: "🧴 Safe to travel. Carry water and avoid afternoon sun."
    };
    if (temp >= 20) return {
        clothing: "👕 T-shirt and jeans are comfortable",
        travel: "✈️ Ideal weather for travelling and sightseeing."
    };
    if (temp >= 10) return {
        clothing: "🧥 Wear a light jacket or hoodie",
        travel: "🚶 Good for short trips. Carry warm clothes."
    };
    return {
        clothing: "🥶 Wear sweaters, jackets and warm clothes",
        travel: "⚠️ Travel only if necessary. Cold conditions expected."
    };
}

function reset() {
    document.getElementById('input-box').value = "";
}

function addZero(i) {
    return i < 10 ? "0" + i : i;
}
