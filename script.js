/* ===== AETHER WEATHER DASHBOARD — app.js ===== */

// ── 🔑 ADD YOUR API KEY HERE ──────────────────────────────────────────────
const API_KEY = "be60d96f45ea3a468d9441af0cce8624";
// Get a free key at: https://openweathermap.org/api
// ─────────────────────────────────────────────────────────────────────────

const BASE_URL = "https://api.openweathermap.org/data/2.5";

const FORECAST_ICONS = {
  sunny:  ["☀️","☀️","⛅","🌤️","☀️"],
  cloudy: ["⛅","🌥️","☁️","⛅","🌤️"],
  rainy:  ["🌧️","🌦️","⛅","🌧️","🌦️"],
  storm:  ["⛈️","🌧️","🌦️","⛅","🌤️"],
  hot:    ["🌞","☀️","☀️","⛅","☀️"],
};

const DAYS = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];

// ── DOM refs ──────────────────────────────────────────────────────────────
const starsEl       = document.getElementById("stars");
const cloudsEl      = document.getElementById("cloudsContainer");
const rainEl        = document.getElementById("rainContainer");
const celestialBody = document.getElementById("celestialBody");
const celestialGlow = document.getElementById("celestialGlow");
const sunArcFill    = document.getElementById("sunArcFill");
const sunDialDot    = document.getElementById("sunDialDot");

// ── Init ──────────────────────────────────────────────────────────────────
document.addEventListener("DOMContentLoaded", () => {
  buildStars(160);
  buildClouds(6);
  buildRain(90);
  fetchWeather("New Delhi");
  startClock();
  bindSearch();
  bindCardTilt();
});

// ── Clock ─────────────────────────────────────────────────────────────────
function startClock() {
  const el = document.getElementById("headerTime");
  function tick() {
    const now = new Date();
    el.textContent = now.toLocaleString("en-IN", {
      weekday: "short", month: "short", day: "numeric",
      hour: "2-digit", minute: "2-digit"
    });
  }
  tick();
  setInterval(tick, 10000);
}

// ── Search ────────────────────────────────────────────────────────────────
function bindSearch() {
  const btn   = document.getElementById("searchBtn");
  const input = document.getElementById("cityInput");
  btn.addEventListener("click",  () => doSearch(input.value));
  input.addEventListener("keydown", e => { if (e.key === "Enter") doSearch(input.value); });
}

function doSearch(val) {
  const city = val.trim();
  if (!city) return;
  fetchWeather(city);
  document.getElementById("cityInput").value = "";
}

// ── Fetch Weather (Current + Forecast) ───────────────────────────────────
async function fetchWeather(city) {
  if (!API_KEY || API_KEY === "YOUR_OPENWEATHERMAP_API_KEY") {
    showError("Please add your API key in app.js");
    return;
  }

  showLoader(true);

  try {
    const [currentRes, forecastRes] = await Promise.all([
      fetch(`${BASE_URL}/weather?q=${encodeURIComponent(city)}&appid=${API_KEY}&units=metric`),
      fetch(`${BASE_URL}/forecast?q=${encodeURIComponent(city)}&appid=${API_KEY}&units=metric`)
    ]);

    if (!currentRes.ok) {
      showError("City not found!");
      showLoader(false);
      return;
    }

    const current  = await currentRes.json();
    const forecast = await forecastRes.json();

    updateAll(current, forecast);

  } catch (err) {
    showError("Network error. Check connection.");
    console.error(err);
  } finally {
    showLoader(false);
  }
}

// ── Update All Sections ───────────────────────────────────────────────────
function updateAll(current, forecast) {
  const isDay  = isCurrentlyDay(current.sys.sunrise, current.sys.sunset);
  const isRain = ["Rain","Drizzle","Thunderstorm","Snow"].includes(current.weather[0].main);

  updateHero(current);
  updateStats(current);
  updateForecast(forecast);
  updateSunDial(current.sys.sunrise, current.sys.sunset);
  updateHourly(forecast);
  updateSkyScene(current.weather[0].main, isDay, isRain);
}

// ── Hero ──────────────────────────────────────────────────────────────────
function updateHero(d) {
  animValue("cityName",       d.name);
  animValue("countryName",    `${d.sys.country} · Live Weather`);
  animValue("tempBig",        Math.round(d.main.temp));
  animValue("conditionLabel", d.weather[0].description.replace(/\b\w/g, l => l.toUpperCase()));
  animValue("feelsLike",      `Feels like ${Math.round(d.main.feels_like)}°`);
}

// ── Stats ─────────────────────────────────────────────────────────────────
function updateStats(d) {
  setEl("humidity",   `${d.main.humidity}%`);
  setEl("wind",       `${Math.round(d.wind.speed * 3.6)} km/h`); // m/s → km/h
  setEl("visibility", `${(d.visibility / 1000).toFixed(1)} km`);
  setEl("pressure",   `${d.main.pressure} hPa`);
  setEl("uvIndex",    "UV —");
  setEl("dewPoint",   `${Math.round(d.main.temp - ((100 - d.main.humidity) / 5))}°C`);
}

// ── Forecast (5 unique days) ──────────────────────────────────────────────
function updateForecast(data) {
  const list = document.getElementById("forecastList");
  list.innerHTML = "";

  const seen  = {};
  const items = [];
  for (const entry of data.list) {
    const date   = new Date(entry.dt * 1000);
    const dayKey = date.toDateString();
    const hour   = date.getHours();
    if (!seen[dayKey] && date > new Date()) {
      seen[dayKey] = true;
      items.push(entry);
    } else if (seen[dayKey] && hour === 12) {
      const idx = items.findIndex(i => new Date(i.dt * 1000).toDateString() === dayKey);
      if (idx !== -1) items[idx] = entry;
    }
    if (items.length >= 5) break;
  }

  items.forEach((entry, i) => {
    const date    = new Date(entry.dt * 1000);
    const dayName = DAYS[date.getDay()];
    const hi      = Math.round(entry.main.temp_max);
    const lo      = Math.round(entry.main.temp_min);
    const desc    = entry.weather[0].description.replace(/\b\w/g, l => l.toUpperCase());
    const condKey = getCondKey(entry.weather[0].main);
    const icon    = FORECAST_ICONS[condKey][i] || "🌤️";

    const item = document.createElement("div");
    item.className = "forecast-item";
    item.style.animationDelay = `${i * 0.06}s`;
    item.innerHTML = `
      <span class="forecast-day">${dayName}</span>
      <span class="forecast-icon">${icon}</span>
      <span class="forecast-desc">${desc}</span>
      <div class="forecast-temps">
        <span class="forecast-high">${hi}°</span>
        <span class="forecast-low">${lo}°</span>
      </div>`;
    list.appendChild(item);
  });
}

// ── Sun Dial ──────────────────────────────────────────────────────────────
function updateSunDial(sunriseTs, sunsetTs) {
  const sunrise = new Date(sunriseTs * 1000);
  const sunset  = new Date(sunsetTs  * 1000);
  const fmtTime = d => d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true });

  setEl("sunriseTime", fmtTime(sunrise));
  setEl("sunsetTime",  fmtTime(sunset));

  const totalMin = (sunsetTs - sunriseTs) / 60;
  const hrs  = Math.floor(totalMin / 60);
  const mins = Math.round(totalMin % 60);
  setEl("dayLength", `Day length: ${hrs}h ${mins}m`);

  const now  = Date.now() / 1000;
  const frac = Math.max(0, Math.min(1, (now - sunriseTs) / (sunsetTs - sunriseTs)));
  const angle = Math.PI - frac * Math.PI;
  const cx = 100 + 90 * Math.cos(angle);
  const cy = 110 - 90 * Math.sin(angle);

  if (sunDialDot) { sunDialDot.setAttribute("cx", cx.toFixed(1)); sunDialDot.setAttribute("cy", cy.toFixed(1)); }
  if (sunArcFill) { sunArcFill.style.strokeDashoffset = (282 - 282 * frac).toFixed(1); }
}

// ── Hourly Chart (next 8 entries ≈ 24h) ──────────────────────────────────
function updateHourly(data) {
  const container = document.getElementById("hourlyChart");
  container.innerHTML = "";

  const entries = data.list.slice(0, 8);
  const vals    = entries.map(e => Math.round(e.main.temp));
  const min     = Math.min(...vals) - 2;
  const max     = Math.max(...vals) + 2;
  const range   = max - min || 1;
  const maxBarH = 80;

  entries.forEach((entry, i) => {
    const v    = vals[i];
    const pct  = (v - min) / range;
    const barH = Math.round(12 + pct * (maxBarH - 12));
    const date = new Date(entry.dt * 1000);
    const hour = date.getHours();
    const suffix = hour < 12 ? "AM" : "PM";
    const disp   = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;

    const wrap = document.createElement("div");
    wrap.className = "hourly-bar-wrap";
    wrap.style.animationDelay = `${0.5 + i * 0.05}s`;

    const label = document.createElement("div");
    label.className = "hourly-temp-label";
    label.textContent = `${v}°`;

    const bar = document.createElement("div");
    bar.className = "hourly-bar";
    bar.style.height = `${barH}px`;

    const timeLabel = document.createElement("span");
    timeLabel.className = "hourly-time-label";
    timeLabel.textContent = `${disp}${suffix}`;
    bar.appendChild(timeLabel);

    wrap.appendChild(label);
    wrap.appendChild(bar);
    container.appendChild(wrap);
  });
}

// ── Sky Scene ─────────────────────────────────────────────────────────────
function updateSkyScene(weatherMain, isDay, isRain) {
  document.body.classList.toggle("weather-night", !isDay);
  document.body.classList.toggle("weather-rain",   isRain);

  if (isDay) {
    celestialBody.style.cssText = `width:80px;height:80px;top:8%;left:68%;background:radial-gradient(circle at 40% 35%,#fff9c4,#ffd32a 55%,#ff9f43);box-shadow:0 0 60px 20px rgba(255,211,42,.45),0 0 120px 60px rgba(255,159,67,.2);`;
    celestialGlow.style.cssText = `width:140px;height:140px;top:calc(8% - 30px);left:calc(68% - 30px);background:radial-gradient(circle,rgba(255,211,42,.25) 0%,transparent 70%);`;
  } else {
    celestialBody.style.cssText = `width:60px;height:60px;top:10%;left:72%;background:radial-gradient(circle at 35% 35%,#f5f5dc,#e0e0c0);box-shadow:0 0 30px 10px rgba(220,220,180,.3),0 0 60px 30px rgba(200,200,160,.1);`;
    celestialGlow.style.cssText = `width:110px;height:110px;top:calc(10% - 25px);left:calc(72% - 25px);background:radial-gradient(circle,rgba(220,220,180,.18) 0%,transparent 70%);`;
  }

  const condKey = getCondKey(weatherMain);
  const cloudOp = condKey === "cloudy" || condKey === "rainy" ? 0.9
                : condKey === "sunny"  || condKey === "hot"   ? 0.25 : 0.55;
  document.querySelectorAll(".cloud").forEach(c => { c.style.opacity = cloudOp; });
}

// ── Helpers ───────────────────────────────────────────────────────────────
function isCurrentlyDay(sunriseTs, sunsetTs) {
  const now = Date.now() / 1000;
  return now >= sunriseTs && now <= sunsetTs;
}

function getCondKey(weatherMain) {
  const m = (weatherMain || "").toLowerCase();
  if (m.includes("rain") || m.includes("drizzle") || m.includes("thunder")) return "rainy";
  if (m.includes("cloud") || m.includes("mist") || m.includes("fog") || m.includes("haze")) return "cloudy";
  if (m.includes("clear")) return "sunny";
  return "sunny";
}

function animValue(id, val) {
  const el = document.getElementById(id);
  el.style.opacity = "0";
  el.style.transform = "translateY(10px)";
  setTimeout(() => {
    el.textContent = val;
    el.style.transition = "opacity 0.4s ease, transform 0.4s ease";
    el.style.opacity = "1";
    el.style.transform = "translateY(0)";
  }, 80);
}

function setEl(id, val) {
  const el = document.getElementById(id);
  el.style.transition = "opacity 0.3s";
  el.style.opacity = "0";
  setTimeout(() => { el.textContent = val; el.style.opacity = "1"; }, 120);
}

function showLoader(state) {
  let overlay = document.getElementById("loadingOverlay");
  if (!overlay) {
    overlay = document.createElement("div");
    overlay.id = "loadingOverlay";
    overlay.className = "loading-overlay";
    overlay.innerHTML = `<div class="loader"></div>`;
    document.body.appendChild(overlay);
  }
  overlay.classList.toggle("active", state);
}

function showError(msg) {
  const input = document.getElementById("cityInput");
  input.style.color = "#ff6b6b";
  input.value = msg;
  setTimeout(() => { input.style.color = ""; input.value = ""; }, 2200);
}

// ── Build Stars ───────────────────────────────────────────────────────────
function buildStars(n) {
  for (let i = 0; i < n; i++) {
    const s = document.createElement("div");
    s.className = "star";
    const size = Math.random() * 2.4 + 0.6;
    s.style.cssText = `width:${size}px;height:${size}px;top:${Math.random()*100}%;left:${Math.random()*100}%;--dur:${(Math.random()*3+2).toFixed(1)}s;--dly:${(Math.random()*4).toFixed(1)}s;opacity:${(Math.random()*0.6+0.2).toFixed(2)};`;
    starsEl.appendChild(s);
  }
}

// ── Build Clouds ──────────────────────────────────────────────────────────
function buildClouds(n) {
  for (let i = 0; i < n; i++) {
    const cloud = document.createElement("div");
    cloud.className = "cloud";
    const top   = 5 + Math.random() * 35;
    const dur   = 30 + Math.random() * 50;
    const dly   = -(Math.random() * dur);
    const scale = 0.6 + Math.random() * 0.9;
    cloud.style.cssText = `top:${top}%;--dur:${dur}s;animation-delay:${dly}s;transform:scale(${scale});opacity:0.7;`;

    const body = document.createElement("div");
    body.className = "cloud-body";
    [{w:70,h:50,l:20,t:20},{w:90,h:60,l:40,t:10},{w:70,h:50,l:90,t:20},{w:100,h:40,l:10,t:35}]
      .forEach(p => {
        const puff = document.createElement("div");
        puff.className = "cloud-puff";
        puff.style.cssText = `width:${p.w}px;height:${p.h}px;left:${p.l}px;top:${p.t}px;`;
        body.appendChild(puff);
      });
    cloud.appendChild(body);
    cloudsEl.appendChild(cloud);
  }
}

// ── Build Rain ────────────────────────────────────────────────────────────
function buildRain(n) {
  for (let i = 0; i < n; i++) {
    const drop = document.createElement("div");
    drop.className = "raindrop";
    const dur = 0.55 + Math.random() * 0.5;
    const h   = 14 + Math.random() * 40;
    const dx  = -15 + Math.random() * -20;
    drop.style.cssText = `left:${Math.random()*110}%;height:${h}px;--dur:${dur.toFixed(2)}s;--dly:${-(Math.random()*dur).toFixed(2)}s;--dx:${dx.toFixed(0)}px;`;
    rainEl.appendChild(drop);
  }
}

// ── 3D Card Tilt ──────────────────────────────────────────────────────────
function bindCardTilt() {
  const heroCard = document.getElementById("heroCard");
  heroCard.addEventListener("mousemove", e => {
    const rect = heroCard.getBoundingClientRect();
    const dx = (e.clientX - rect.left - rect.width/2)  / (rect.width/2);
    const dy = (e.clientY - rect.top  - rect.height/2) / (rect.height/2);
    heroCard.style.transform = `perspective(900px) rotateX(${(-dy*4).toFixed(2)}deg) rotateY(${(dx*6).toFixed(2)}deg) translateY(-4px)`;
  });
  heroCard.addEventListener("mouseleave", () => {
    heroCard.style.transition = "transform 0.6s cubic-bezier(0.22,1,0.36,1)";
    heroCard.style.transform  = "perspective(900px) rotateX(0deg) rotateY(0deg) translateY(0)";
  });

  document.querySelectorAll(".stat-card").forEach(card => {
    card.addEventListener("mousemove", e => {
      const rect = card.getBoundingClientRect();
      const dx = (e.clientX - rect.left - rect.width/2)  / (rect.width/2);
      const dy = (e.clientY - rect.top  - rect.height/2) / (rect.height/2);
      card.style.transform = `perspective(400px) rotateX(${(-dy*6).toFixed(1)}deg) rotateY(${(dx*6).toFixed(1)}deg) translateY(-6px) scale(1.04)`;
    });
    card.addEventListener("mouseleave", () => {
      card.style.transition = "transform 0.5s cubic-bezier(0.22,1,0.36,1)";
      card.style.transform  = "";
    });
  });
}
