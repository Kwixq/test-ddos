const input_city = document.getElementById("city");
const weather_container = document.getElementById("weather");
const suggestionsBox = document.getElementById("suggestions");
const errorBox = document.getElementById("error");
const celsiusBtn = document.getElementById("celsius-btn");
const fahrenheitBtn = document.getElementById("fahrenheit-btn");

const url_search_city = "https://api.weatherapi.com/v1/search.json?key=a1db9fe21cdf4ca488592648231810";
const url_search_weather = "https://api.weatherapi.com/v1/forecast.json?key=a1db9fe21cdf4ca488592648231810&days=3";

let currentWeatherData = null;
let isCelsius = true;

input_city.addEventListener("input", async () => {
  const query = input_city.value.trim();
  if (query.length < 2) {
    suggestionsBox.innerHTML = "";
    return;
  }

  try {
    const response = await fetch(`${url_search_city}&q=${query}`);
    if (!response.ok) {
      suggestionsBox.innerHTML = "";
      return;
    }
    const cities = await response.json();
    if (cities.length === 0) {
      suggestionsBox.innerHTML = "<div class='suggestion-item'>Нічого не знайдено</div>";
      return;
    }

    suggestionsBox.innerHTML = cities.map(city =>
      `<div class="suggestion-item" data-name="${city.name}">${city.name}, ${city.region}, ${city.country}</div>`
    ).join("");

    document.querySelectorAll(".suggestion-item").forEach(item => {
      item.addEventListener("click", () => {
        input_city.value = item.getAttribute("data-name");
        suggestionsBox.innerHTML = "";
        search_weather();
      });
    });
  } catch {
    suggestionsBox.innerHTML = "";
  }
});

document.addEventListener("click", (event) => {
  if (event.target !== input_city) {
    suggestionsBox.innerHTML = "";
  }
});

function search_weather() {
  let city = input_city.value.trim();
  if (city === "") {
    showError("Введи назву міста.");
    return;
  }

  fetch(`${url_search_weather}&q=${city}`, { method: "GET" })
    .then(async response => {
      if (response.ok) {
        const data = await response.json();
        currentWeatherData = data;
        draw(data);
        setBackgroundByWeather(data.forecast.forecastday[0].day.condition.text);
        errorBox.style.display = "none";
      } else {
        showError("Місто не знайдено. Спробуй ще раз.");
      }
    })
    .catch(() => {
      showError("Помилка з'єднання. Спробуй пізніше.");
    });
}

async function detectLocationByIP() {
  const cached = localStorage.getItem("locationData");
  const cacheTime = localStorage.getItem("locationTime");
  const now = Date.now();

  if (cached && cacheTime && now - parseInt(cacheTime) < 24 * 60 * 60 * 1000) {
    const locationData = JSON.parse(cached);
    loadWeatherForCity(locationData.city);
    return;
  }

  try {
    const locationResponse = await fetch("https://ipapi.co/json/");
    if (!locationResponse.ok) throw new Error("Location fetch error");
    const locationData = await locationResponse.json();
    localStorage.setItem("locationData", JSON.stringify(locationData));
    localStorage.setItem("locationTime", now.toString());

    loadWeatherForCity(locationData.city);
  } catch (err) {
    console.warn("IP location fetch failed", err);
  }
}


function loadWeatherForCity(city) {
  input_city.value = city;
  search_weather();
}



window.addEventListener("load", () => {
  detectLocationByIP();
});

function switchTocelsius() {
  if (!isCelsius) {
    isCelsius = true;
    celsiusBtn.classList.add("active");
    fahrenheitBtn.classList.remove("active");
    if (currentWeatherData) {
      draw(currentWeatherData);
    }
  }
}

function switchToFahrenheit() {
  if (isCelsius) {
    isCelsius = false;
    fahrenheitBtn.classList.add("active");
    celsiusBtn.classList.remove("active");
    if (currentWeatherData) {
      draw(currentWeatherData);
    }
  }
}

function getTemperature(tempC, tempF) {
  return isCelsius ? `${tempC}°C` : `${tempF}°F`;
}

function draw(weather) {
  weather_container.innerHTML = "";

  const infoAstro = document.createElement("div");
  infoAstro.className = "info-astro";

  const cityInfo = document.createElement("div");
  cityInfo.className = "city-info";
  cityInfo.innerHTML = `
    <h2>📍 ${weather.location.name}, ${weather.location.country}</h2>
    <p><strong>Регіон:</strong> ${weather.location.region}</p>
    <p><strong>Часовий пояс:</strong> ${weather.location.tz_id}</p>
    <p><strong>Локальний час:</strong> ${weather.location.localtime}</p>
    <p><strong>Координати:</strong> ${weather.location.lat}, ${weather.location.lon}</p>
  `;

  const astroInfo = document.createElement("div");
  astroInfo.className = "astro-info";
  astroInfo.innerHTML = `
    <h3>🌅 Астрономія</h3>
    <p><strong>Схід сонця:</strong> ${weather.forecast.forecastday[0].astro.sunrise}</p>
    <p><strong>Захід сонця:</strong> ${weather.forecast.forecastday[0].astro.sunset}</p>
    <p><strong>Схід місяця:</strong> ${weather.forecast.forecastday[0].astro.moonrise}</p>
    <p><strong>Захід місяця:</strong> ${weather.forecast.forecastday[0].astro.moonset}</p>
    <p><strong>Фаза місяця:</strong> ${weather.forecast.forecastday[0].astro.moon_phase}</p>
  `;

  infoAstro.appendChild(cityInfo);
  infoAstro.appendChild(astroInfo);
  weather_container.appendChild(infoAstro);

  weather.forecast.forecastday.forEach((day, index) => {
    const label = index === 0 ? "Сьогодні" : index === 1 ? "Завтра" : "Післязавтра";

    const dayWrapper = document.createElement("div");
    dayWrapper.className = "day-wrapper";

    const forecastToday = document.createElement("div");
    forecastToday.className = "forecast-today";

    const title = document.createElement("h3");
    title.textContent = `${label} - ${day.date}`;
    forecastToday.appendChild(title);

    const weatherCard = document.createElement("div");
    weatherCard.className = "weather-card";

    const weatherImg = document.createElement("img");
    weatherImg.src = "https:" + day.day.condition.icon;
    weatherImg.alt = day.day.condition.text;

    const weatherDetails = document.createElement("div");
    weatherDetails.className = "weather-details";
    weatherDetails.innerHTML = `
      <p><strong>${day.day.condition.text}</strong></p>
      <p>🌡️ Температура: <strong>${getTemperature(day.day.avgtemp_c, day.day.avgtemp_f)}</strong></p>
      <p>☁️ Хмарність: ${day.day.cloud != null ? day.day.cloud + "%" : "немає даних"}</p>
      <p>🌧️ Опади: ${day.day.totalprecip_mm} мм</p>
      <p>💨 Вітер: ${day.day.maxwind_kph} км/год</p>
      <p>👁️ Видимість: ${day.day.avgvis_km} км</p>
    `;

    weatherCard.appendChild(weatherImg);
    weatherCard.appendChild(weatherDetails);
    forecastToday.appendChild(weatherCard);

    const hourlyTitle = document.createElement("div");
    hourlyTitle.className = "hourly-title";
    hourlyTitle.textContent = `⏰ Погодинний прогноз`;
    forecastToday.appendChild(hourlyTitle);

    const hourlyWrapper = document.createElement("div");
    hourlyWrapper.className = "hourly-forecast";

    day.hour.forEach(hour => {
      const hourCard = document.createElement("div");
      hourCard.className = "hour-card";
      hourCard.innerHTML = `
        <p>${hour.time.split(" ")[1]}</p>
        <img src="https:${hour.condition.icon}" alt="${hour.condition.text}">
        <p><strong>${getTemperature(hour.temp_c, hour.temp_f)}</strong></p>
        <p>${hour.condition.text}</p>
        <p>💨 ${hour.wind_kph} км/г</p>
      `;
      hourlyWrapper.appendChild(hourCard);
    });

    forecastToday.appendChild(hourlyWrapper);
    dayWrapper.appendChild(forecastToday);
    weather_container.appendChild(dayWrapper);
  });
}

function setBackgroundByWeather(conditionText) {
  const cond = conditionText.toLowerCase();
  if (cond.includes("sun") || cond.includes("ясно") || cond.includes("clear")) {
    document.body.style.backgroundImage = "linear-gradient(to bottom, #fceabb, #f8b500)";
  } else if (cond.includes("rain") || cond.includes("дощ") || cond.includes("drizzle")) {
    document.body.style.backgroundImage = "linear-gradient(to bottom, #3a7bd5, #00d2ff)";
  } else if (cond.includes("cloud") || cond.includes("хмар") || cond.includes("overcast")) {
    document.body.style.backgroundImage = "linear-gradient(to bottom, #bdc3c7, #2c3e50)";
  } else if (cond.includes("snow") || cond.includes("сніг")) {
    document.body.style.backgroundImage = "linear-gradient(to bottom, #e6e9f0, #eef1f5)";
  } else {
    resetBackground();
  }
}

function resetBackground() {
  document.body.style.backgroundImage = "url('background.jpg')";
}

function showError(message) {
  errorBox.textContent = message;
  errorBox.style.display = "block";
  weather_container.innerHTML = "";
  resetBackground();
}