# 🌤 Weather App

A feature-rich, responsive weather application built with **HTML, CSS, and Vanilla JavaScript**, powered by the [OpenWeatherMap API](https://openweathermap.org/api).

---

## 🚀 Live Features

| Feature | Description |
|---|---|
| 🔍 City Search | Search any city worldwide by name |
| 📍 Geolocation | Auto-detect your current location |
| 🌡 °C / °F Toggle | Switch between Celsius and Fahrenheit instantly |
| 🌙 Dark Mode | Persistent dark/light theme toggle |
| 🕐 Live Clock | Real-time ticking clock in the header |
| 📅 5-Day Forecast | Daily forecast with humidity and icons |
| ⏱ Hourly Forecast | Next 8 hours weather breakdown |
| 🌫 Air Quality Index | PM2.5, PM10, CO, NO₂, O₃, SO₂ levels |
| 🌅 Sunrise & Sunset | Local sunrise/sunset times |
| 💧 Humidity Bar | Animated visual progress bar |
| 💨 Wind Direction | Compass direction (N, NE, SW etc.) |
| 👁 Visibility | Visibility distance in km |
| ☁ Cloud Cover | Percentage cloud coverage |
| 🌡 Dew Point | Calculated dew point temperature |
| 🔆 UV Index | UV level with safety rating |
| 🧭 Weather Map | Direct link to OpenWeatherMap radar |
| ❤️ Favorites | Pin up to 5 favorite cities |
| 🕑 Recent Searches | Last 5 searched cities as clickable tags |
| 👗 Clothing Guide | Smart outfit suggestions based on weather |
| ✈️ Travel Guide | Travel advice based on conditions |
| ⚠️ Weather Alerts | Heat wave, cold snap, storm warnings |
| 📋 Share Button | Copy weather summary to clipboard |
| 🖨 Print Report | Print-friendly weather card |
| 🔄 Auto Refresh | Weather auto-updates every 10 minutes |
| ⌨️ Keyboard Shortcut | `Ctrl+K` / `Cmd+K` to focus search |

---

## 📸 Screenshots

| Light Mode | Dark Mode |
|---|---|
| ![Demo](ss/demo.png) | ![Demo1](ss/demo1.png) |

---

## 🛠 Tech Stack

- **HTML5** — Semantic markup
- **CSS3** — Custom properties, Grid, Flexbox, Animations
- **JavaScript (ES6+)** — Fetch API, localStorage, Geolocation API
- **OpenWeatherMap API** — Current weather, Forecast, Air Quality
- **Font Awesome 5** — Icons
- **SweetAlert** — Beautiful alert dialogs

---

## ⚙️ Setup & Usage

1. Clone the repository:
   ```bash
   git clone https://github.com/Manjushrinachimuthu/Weather_app.git
   cd Weather_app
   ```

2. Open `index.html` in your browser — no build step required.

3. To use your own API key, replace the key in `script.js`:
   ```js
   const weatherApi = {
       key: 'YOUR_API_KEY_HERE',
       ...
   };
   ```
   Get a free key at [openweathermap.org](https://openweathermap.org/api).

---

## 📁 Project Structure

```
Weather_app/
├── index.html       # Main HTML structure
├── script.js        # All JavaScript logic
├── style.css        # Styling with CSS variables
├── img/             # Weather background images
│   ├── bg.jpg
│   ├── clear.jpg
│   ├── clouds.jpg
│   ├── drizzle.jpg
│   ├── mist.jpg
│   ├── rainy.jpg
│   ├── snow.jpg
│   ├── sunny.jpg
│   └── thunderstrom.jpg
└── ss/              # Screenshots
    ├── demo.png
    └── demo1.png
```

---

## 🤝 Contributing

Pull requests are welcome. For major changes, open an issue first to discuss what you'd like to change.

---

## 📄 License

[MIT](https://choosealicense.com/licenses/mit/)

---

> Made with ❤️ by [Manjushri Nachimuthu](https://github.com/Manjushrinachimuthu)
