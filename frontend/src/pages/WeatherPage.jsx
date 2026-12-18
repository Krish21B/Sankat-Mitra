
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

import {
  Activity,
  AlertTriangle,
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSnow,
  CloudSun,
  Clock3,
  Compass,
  Droplets,
  Eye,
  Gauge,
  LocateFixed,
  MapPin,
  RefreshCw,
  Search,
  ShieldCheck,
  Sun,
  Sunrise,
  Sunset,
  Thermometer,
  Umbrella,
  Wind,
} from "lucide-react";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import TopNavigation from "../components/TopNavigation";
import WeatherBackground from "../components/WeatherBackground";
import { useTheme } from "../context/ThemeContext";

import "../layouts/weather-background.css";
import "../layouts/weather-command-center.css";

gsap.registerPlugin(ScrollTrigger);

const API_BASE = (
  import.meta.env.VITE_API_BASE_URL || ""
).replace(/\/$/, "");

const WEATHER_ENDPOINT = `${API_BASE}/api/weather/forecast`;

const INITIAL_LOCATION = {
  latitude: 22.87,
  longitude: 88.4,
  name: "Selected Location",
};

const EMPTY_OBJECT = {};
const EMPTY_ARRAY = [];

const WEATHER_CODES = {
  0: "Clear Sky",
  1: "Mainly Clear",
  2: "Partly Cloudy",
  3: "Overcast",
  45: "Fog",
  48: "Depositing Rime Fog",
  51: "Light Drizzle",
  53: "Moderate Drizzle",
  55: "Dense Drizzle",
  56: "Light Freezing Drizzle",
  57: "Dense Freezing Drizzle",
  61: "Light Rain",
  63: "Moderate Rain",
  65: "Heavy Rain",
  66: "Light Freezing Rain",
  67: "Heavy Freezing Rain",
  71: "Light Snow",
  73: "Moderate Snow",
  75: "Heavy Snow",
  77: "Snow Grains",
  80: "Rain Showers",
  81: "Moderate Rain Showers",
  82: "Violent Rain Showers",
  85: "Snow Showers",
  86: "Heavy Snow Showers",
  95: "Thunderstorm",
  96: "Thunderstorm With Hail",
  99: "Severe Thunderstorm",
};

/* ==========================================
   WEATHER IMAGE COLLECTION
   All images are served from frontend/public/weather.
========================================== */

const WEATHER_SCENES = [
  { image: "/weather/clear-dawn.webp", label: "Clear Dawn" },
  { image: "/weather/clear-day.webp", label: "Clear Sky" },
  { image: "/weather/clear-afternoon.webp", label: "Afternoon" },
  { image: "/weather/clear-cool-afternoon.webp", label: "Cool Afternoon" },
  { image: "/weather/clear-hot-day.webp", label: "Sunlit Day" },
  { image: "/weather/clear-dusk.webp", label: "Dusk" },
  { image: "/weather/clear-evening.webp", label: "Evening" },
  { image: "/weather/clear-night.webp", label: "Night Sky" },
  { image: "/weather/cloudy-day.webp", label: "Cloudy Sky" },
  { image: "/weather/rainy-day.webp", label: "Rain" },
  { image: "/weather/rainy-night.webp", label: "Rainy Night" },
  { image: "/weather/solar-eclipse.webp", label: "Solar Eclipse" },
  { image: "/weather/strom-day.webp", label: "Thunderstorm" },
  { image: "/weather/strom-night.webp", label: "Night Storm" },
];

function getWeatherImageByTime(weatherCode, temperature, currentTime) {
  // Use the weather API's local time where available.
  const timeMatch = String(currentTime || "").match(/T(\d{2}):/);
  const hour = timeMatch
    ? Number(timeMatch[1])
    : new Date().getHours();

  const code = Number(weatherCode);

  const isNight = hour >= 19 || hour < 5;
  const isDawn = hour >= 5 && hour < 7;
  const isMorning = hour >= 7 && hour < 11;
  const isAfternoon = hour >= 11 && hour < 16;
  const isDusk = hour >= 16 && hour < 19;

  let index;

  // Thunderstorms
  if ([95, 96, 99].includes(code)) {
    index = isNight ? 13 : 12;
  }
  // Rain, drizzle and rain showers
  else if (
    [51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(code)
  ) {
    index = isNight ? 10 : 9;
  }
  // Cloud, fog and snow conditions
  else if ([2, 3, 45, 48, 71, 73, 75, 77, 85, 86].includes(code)) {
    index = 8;
  }
  // Clear conditions: select by local time
  else if (isDawn) {
    index = 0;
  } else if (isMorning) {
    index = 1;
  } else if (isAfternoon) {
    const numericTemperature = Number(temperature);

    if (Number.isFinite(numericTemperature) && numericTemperature >= 32) {
      index = 4;
    } else if (
      Number.isFinite(numericTemperature) &&
      numericTemperature <= 20
    ) {
      index = 3;
    } else {
      index = 2;
    }
  } else if (isDusk) {
    index = 5;
  } else if (isNight) {
    index = 7;
  } else {
    index = 6;
  }

  return {
    ...WEATHER_SCENES[index],
    index,
  };
}

function getWeatherDescription(code) {
  return WEATHER_CODES[Number(code)] || "Weather Unavailable";
}


function getWeatherAccent(code, isDay, time) {
  const value = Number(code);
  const day = isDay === true || Number(isDay) === 1;
  const match = String(time || "").match(/T(\d{2}):/);
  const hour = match ? Number(match[1]) : new Date().getHours();

  if ([95, 96, 99].includes(value)) return day ? "#F59E0B" : "#A78BFA";
  if ([71, 73, 75, 77, 85, 86].includes(value)) return "#7DD3FC";
  if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(value)) return day ? "#38BDF8" : "#60A5FA";
  if ([2, 3, 45, 48].includes(value)) return day ? "#94A3B8" : "#64748B";
  if (!day) return "#93C5FD";
  if ((hour >= 5 && hour < 7) || (hour >= 16 && hour < 19)) return "#FDBA74";
  return "#FBBF24";
}

function blendSceneAccent(baseHex, imageRgb) {
  const match = /^#?([0-9a-f]{6})$/i.exec(baseHex || "");
  const base = match
    ? [parseInt(match[1].slice(0, 2), 16), parseInt(match[1].slice(2, 4), 16), parseInt(match[1].slice(4, 6), 16)]
    : [56, 189, 248];
  const blended = base.map((value, index) => Math.round(value * 0.72 + imageRgb[index] * 0.28));
  return `rgb(${blended.join(", ")})`;
}

function WeatherIcon({ code, size = 25, isDay = true, accentColor }) {
  const generatedId = useId().replace(/:/g, "");
  const gradientId = `wx-${generatedId}`;
  const value = Number(code);
  const day = isDay === true || Number(isDay) === 1;
  const accent = accentColor || getWeatherAccent(value, day);
  const iconStyle = {
    "--wx-accent": accent,
    "--wx-sun-light": day ? "#FFF9C4" : "#E0E7FF",
    "--wx-sun-mid": accent,
    "--wx-sun-dark": day ? "#F59B19" : "#6366F1",
    "--wx-cloud-light": "#FFFFFF",
    "--wx-cloud-mid": "#E7F1FC",
    "--wx-cloud-dark": accent,
    "--wx-cloud-side-light": accent,
    "--wx-cloud-side-dark": "#475569",
    "--wx-rain-light": "#CFFAFE",
    "--wx-rain-mid": accent,
    "--wx-rain-dark": "#2563EB",
    "--wx-snow-light": "#FFFFFF",
    "--wx-snow-dark": accent,
    "--wx-bolt-light": "#FFF7A8",
    "--wx-bolt-dark": accent,
  };

  const isClear = [0, 1].includes(value);
  const isPartlyCloudy = value === 2;
  const isCloudy = [3, 45, 48].includes(value);
  const isDrizzle = [51, 53, 55, 56, 57].includes(value);
  const isRain = [61, 63, 65, 66, 67, 80, 81, 82].includes(value);
  const isSnow = [71, 73, 75, 77, 85, 86].includes(value);
  const isStorm = [95, 96, 99].includes(value);

  const showSun = day && (isClear || isPartlyCloudy);
  const showMoon = !day && (isClear || isPartlyCloudy);

  const showCloud =
    isPartlyCloudy ||
    isCloudy ||
    isDrizzle ||
    isRain ||
    isSnow ||
    isStorm;

  return (
    <svg
      className="weather-3d-icon"
      width={size * 1.7}
      height={size * 1.5}
      style={iconStyle}
      viewBox="0 0 120 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label={getWeatherDescription(value)}
    >
      <defs>
        <linearGradient id={`${gradientId}-sun`} x1="27" y1="12" x2="67" y2="65">
          <stop offset="0%" stopColor="var(--wx-sun-light)" />
          <stop offset="38%" stopColor="var(--wx-sun-mid)" />
          <stop offset="100%" stopColor="var(--wx-sun-dark)" />
        </linearGradient>

        <linearGradient id={`${gradientId}-cloud`} x1="35" y1="24" x2="80" y2="83">
          <stop offset="0%" stopColor="var(--wx-cloud-light)" />
          <stop offset="40%" stopColor="var(--wx-cloud-mid)" />
          <stop offset="100%" stopColor="var(--wx-cloud-dark)" />
        </linearGradient>

        <linearGradient id={`${gradientId}-cloud-side`} x1="50" y1="48" x2="70" y2="91">
          <stop offset="0%" stopColor="var(--wx-cloud-side-light)" />
          <stop offset="100%" stopColor="var(--wx-cloud-side-dark)" />
        </linearGradient>

        <linearGradient id={`${gradientId}-rain`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="var(--wx-rain-light)" />
          <stop offset="45%" stopColor="var(--wx-rain-mid)" />
          <stop offset="100%" stopColor="var(--wx-rain-dark)" />
        </linearGradient>

        <linearGradient id={`${gradientId}-snow`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="var(--wx-cloud-light)" />
          <stop offset="100%" stopColor="var(--wx-snow-dark)" />
        </linearGradient>

        <linearGradient id={`${gradientId}-bolt`} x1="35" y1="48" x2="68" y2="92">
          <stop offset="0%" stopColor="var(--wx-bolt-light)" />
          <stop offset="100%" stopColor="var(--wx-bolt-dark)" />
        </linearGradient>

        <filter id={`${gradientId}-shadow`} x="-30%" y="-30%" width="160%" height="180%">
          <feGaussianBlur stdDeviation="3" />
        </filter>
      </defs>

      {/* SUN */}
      {showSun && (
        <g>
          <circle cx="43" cy="37" r="28" fill="#F6A623" opacity=".14" />
          <g
            stroke="var(--wx-accent)"
            strokeWidth="4.5"
            strokeLinecap="round"
          >
            <path d="M43 3V10" />
            <path d="M43 64V71" />
            <path d="M9 37H16" />
            <path d="M70 37H77" />
            <path d="M19 13L24 18" />
            <path d="M62 56L67 61" />
            <path d="M67 13L62 18" />
            <path d="M24 56L19 61" />
          </g>
          <circle cx="43" cy="37" r="23" fill="#D77B12" opacity=".35" />
          <circle cx="41" cy="34" r="21" fill={`url(#${gradientId}-sun)`} />
          <ellipse
            cx="33"
            cy="25"
            rx="9"
            ry="5"
            fill="#FFFFFF"
            opacity=".65"
            transform="rotate(-25 33 25)"
          />
          <ellipse
            cx="49"
            cy="44"
            rx="7"
            ry="3"
            fill="#F6A11C"
            opacity=".25"
          />
        </g>
      )}

      {/* MOON — standalone crescent, no circular background */}
      {showMoon && (
        <g>
          <path
            d="M57 15C54 30 61 47 76 54C68 65 53 70 40 64C24 57 18 39 25 24C31 12 45 8 57 15Z"
            fill="#CBD5E1"
          />

          <circle cx="37" cy="29" r="2" fill="#94A3B8" opacity=".5" />
          <circle cx="48" cy="48" r="3" fill="#94A3B8" opacity=".4" />
        </g>
      )}

      {/* CLOUD SHADOW */}
      {showCloud && (
        <ellipse
          cx="65"
          cy="80"
          rx="39"
          ry="8"
          fill="#254568"
          opacity=".2"
          filter={`url(#${gradientId}-shadow)`}
        />
      )}

      {/* CLOUD BODY */}
      {showCloud && (
        <g>
          <path
            d="M27 72C16 72 10 64 12 54C13 45 21 39 31 40C34 25 46 18 59 22C70 25 75 34 76 43C89 38 103 47 103 60C103 68 96 75 85 75H27Z"
            fill={`url(#${gradientId}-cloud-side)`}
          />
          <path
            d="M22 62C22 53 29 47 38 48C41 34 51 28 62 31C72 33 77 42 77 51C87 46 98 53 97 63C96 70 90 73 82 73H34C27 73 22 69 22 62Z"
            fill={`url(#${gradientId}-cloud)`}
          />
          <path
            d="M39 43C44 33 56 30 65 37"
            stroke="#FFFFFF"
            strokeWidth="4"
            strokeLinecap="round"
            opacity=".85"
          />
          <path
            d="M27 61C29 54 34 52 40 53"
            stroke="#FFFFFF"
            strokeWidth="2.5"
            strokeLinecap="round"
            opacity=".55"
          />
        </g>
      )}

      {/* DRIZZLE */}
      {isDrizzle && (
        <g fill={`url(#${gradientId}-rain)`}>
          <path d="M34 75C34 75 27 85 27 89C27 93 30 95 34 95C38 95 41 92 40 88C40 84 34 75 34 75Z" />
          <path d="M57 77C57 77 50 87 50 91C50 95 53 97 57 97C61 97 64 94 63 90C63 86 57 77 57 77Z" />
          <path d="M80 75C80 75 73 85 73 89C73 93 76 95 80 95C84 95 87 92 86 88C86 84 80 75 80 75Z" />
        </g>
      )}

      {/* HEAVY RAIN */}
      {isRain && (
        <g fill={`url(#${gradientId}-rain)`}>
          <path d="M32 74C32 74 23 87 23 91C23 95 26 98 31 98C36 98 39 94 38 90C38 86 32 74 32 74Z" />
          <path d="M58 77C58 77 49 90 49 94C49 98 52 100 57 100C62 100 65 96 64 92C64 88 58 77 58 77Z" />
          <path d="M84 74C84 74 75 87 75 91C75 95 78 98 83 98C88 98 91 94 90 90C90 86 84 74 84 74Z" />
        </g>
      )}

      {/* SNOW */}
      {isSnow && (
        <g
          stroke="var(--wx-snow-dark)"
          strokeWidth="2.5"
          strokeLinecap="round"
        >
          {[32, 58, 84].map((x, index) => (
            <g key={x} transform={`translate(${x} ${86 + (index === 1 ? 4 : 0)})`}>
              <path d="M0 -7V7M-6 -3L6 3M-6 3L6 -3" />
              <circle r="3.2" fill={`url(#${gradientId}-snow)`} stroke="none" />
            </g>
          ))}
        </g>
      )}

      {/* THUNDER */}
      {isStorm && (
        <g>
          <path
            d="M62 65L45 84H57L49 101L77 76H63L71 62Z"
            fill="#D98516"
            opacity=".4"
            transform="translate(2 2)"
          />
          <path
            d="M62 63L45 82H57L49 99L77 74H63L71 60Z"
            fill={`url(#${gradientId}-bolt)`}
            stroke="var(--wx-bolt-dark)"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M65 67L56 79"
            stroke="#FFFFFF"
            strokeWidth="2"
            strokeLinecap="round"
            opacity=".8"
          />
        </g>
      )}

      {/* FOG */}
      {isCloudy && (
        <g
          stroke="var(--wx-cloud-dark)"
          strokeWidth="4"
          strokeLinecap="round"
          opacity=".9"
        >
          <path d="M22 82H94" />
          <path d="M31 91H83" />
        </g>
      )}
    </svg>
  );
}


// Avoid timezone shifts when API timestamps are local ISO strings.
function formatHour(value) {
  if (!value) return "--";

  const match = String(value).match(/T(\d{2}):(\d{2})/);

  if (match) {
    const hour = Number(match[1]);
    const suffix = hour >= 12 ? "PM" : "AM";
    const displayHour = hour % 12 || 12;

    return `${displayHour} ${suffix}`;
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return String(value).slice(-5);
  }

  return date.toLocaleTimeString([], {
    hour: "numeric",
    hour12: true,
  });
}

function formatDay(value, index) {
  if (!value) return "--";
  if (index === 0) return "Today";

  const date = new Date(`${value}T12:00:00`);

  if (Number.isNaN(date.getTime())) {
    return String(value);
  }

  return date.toLocaleDateString([], {
    weekday: "short",
  });
}

function MetricCard({ icon: Icon, label, value, unit, detail }) {
  return (
    <article className="command-metric gsap-metric">
      <div className="command-metric-top">
        <span className="command-metric-icon">
          <Icon size={18} />
        </span>

        <span className="command-metric-label">{label}</span>
      </div>

      <div className="command-metric-value">
        {value ?? "--"}
        <small>{unit}</small>
      </div>

      <p>{detail}</p>
    </article>
  );
}

function PanelHeading({ icon: Icon, title, description }) {
  return (
    <div className="command-panel-heading">
      <div className="command-panel-heading-icon">
        <Icon size={18} />
      </div>

      <div>
        <h2>{title}</h2>
        <p>{description}</p>
      </div>
    </div>
  );
}

function normalizeWeatherResponse(data) {
  const root = data?.data || data || {};
  const nested = root?.weather || {};

  return {
    current: root.current || nested.current || EMPTY_OBJECT,
    hourly: root.hourly || nested.hourly || EMPTY_OBJECT,
    daily: root.daily || nested.daily || EMPTY_OBJECT,
  };
}

async function getReadableLocationName(latitude, longitude) {
  const params = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    localityLanguage: "en",
  });

  const response = await fetch(
    `https://api.bigdatacloud.net/data/reverse-geocode-client?${params.toString()}`,
    {
      headers: {
        Accept: "application/json",
      },
    }
  );

  if (!response.ok) {
    throw new Error("Reverse geocoding failed.");
  }

  const data = await response.json();

  const parts = [
    data.locality,
    data.city,
    data.principalSubdivision,
    data.countryName,
  ].filter(Boolean);

  const uniqueParts = [...new Set(parts)];

  return uniqueParts.length ? uniqueParts.join(", ") : null;
}

/* ==========================================
   WEATHER THEME STYLES
========================================== */

function WeatherThemeStyles() {
  return (
    <style>{`

      .weather-command-page {
        transition:
          background-color 300ms ease,
          color 300ms ease;
      }

      /* LIGHT THEME */

      .weather-command-page[data-theme="light"] {
        --weather-bg: #f4f7fb;
        --weather-panel: #ffffff;
        --weather-panel-secondary: #eef3f8;
        --weather-text: #172033;
        --weather-muted: #64748b;
        --weather-border: #dbe3ee;

        background: #f4f7fb;
        color: #172033;
      }

      .weather-command-page[data-theme="light"] .command-content {
        color: #172033;
      }

      .weather-command-page[data-theme="light"] .command-header h1,
      .weather-command-page[data-theme="light"] .command-current-card h2,
      .weather-command-page[data-theme="light"] .command-panel-heading h2 {
        color: #172033;
      }

      .weather-command-page[data-theme="light"] .command-header p,
      .weather-command-page[data-theme="light"] .command-panel-heading p,
      .weather-command-page[data-theme="light"] .command-label,
      .weather-command-page[data-theme="light"] .command-metric-label,
      .weather-command-page[data-theme="light"] .command-metric p {
        color: #64748b;
      }

      .weather-command-page[data-theme="light"] .command-current-card,
      .weather-command-page[data-theme="light"] .command-condition-card,
      .weather-command-page[data-theme="light"] .command-metric,
      .weather-command-page[data-theme="light"] .command-panel {
        background: #ffffff;
        color: #172033;
        border-color: #dbe3ee;
      }

      .weather-command-page[data-theme="light"] .command-condition-list,
      .weather-command-page[data-theme="light"] .command-condition-list span,
      .weather-command-page[data-theme="light"] .command-condition-list strong {
        color: #172033;
      }

      .weather-command-page[data-theme="light"] .command-metric-value {
        color: #172033;
      }

      .weather-command-page[data-theme="light"] .command-location-bar {
        background: transparent !important;
        border-color: transparent !important;
        box-shadow: none !important;
      }

      .weather-command-page[data-theme="light"] .command-search,
      .weather-command-page[data-theme="light"] .command-coordinate-form {
        background: #ffffff;
        border-color: #dbe3ee;
      }

      .weather-command-page[data-theme="light"] .command-search input,
      .weather-command-page[data-theme="light"] .command-coordinate-form input {
        color: #172033;
        background: #f8fafc;
        border-color: #dbe3ee;
      }

      .weather-command-page[data-theme="light"] .command-search input::placeholder,
      .weather-command-page[data-theme="light"] .command-coordinate-form input::placeholder {
        color: #94a3b8;
      }

      .weather-command-page[data-theme="light"] .command-refresh,
      .weather-command-page[data-theme="light"] .command-location-action {
        color: #172033;
        background: #ffffff;
        border-color: #cbd5e1;
      }

      .weather-command-page[data-theme="light"] .command-search-results {
        background: transparent !important;
        color: #172033 !important;
        border: none !important;
        box-shadow: none !important;
        opacity: 1 !important;
        visibility: visible !important;
        z-index: 100 !important;
      }

      .weather-command-page[data-theme="light"] .command-search-results button {
        color: #172033 !important;
        background: #ffffff;
        border-color: #e2e8f0;
      }

      .weather-command-page[data-theme="light"] .command-search-results button strong,
      .weather-command-page[data-theme="light"] .command-search-results button small {
        color: #172033 !important;
      }

      .weather-command-page[data-theme="light"] .command-search-results button:hover {
        background: #f1f5f9 !important;
      }

      .weather-command-page[data-theme="light"] .command-hourly-item,
      .weather-command-page[data-theme="light"] .weather-daily-row {
        color: #172033;
        border-color: #dbe3ee;
      }

      .weather-command-page[data-theme="light"] .command-hour-time,
      .weather-command-page[data-theme="light"] .command-hour-rain,
      .weather-command-page[data-theme="light"] .weather-daily-day,
      .weather-command-page[data-theme="light"] .weather-daily-icon small,
      .weather-command-page[data-theme="light"] .weather-daily-rain {
        color: #64748b;
      }

      .weather-command-page[data-theme="light"] .command-risk-item {
        background: #f8fafc;
        border-color: #dbe3ee;
      }

      .weather-command-page[data-theme="light"] .command-risk-item strong,
      .weather-command-page[data-theme="light"] .command-risk-item p {
        color: #172033;
      }

      .weather-command-page[data-theme="light"] .command-risk-disclaimer {
        color: #64748b;
      }

      .weather-command-page[data-theme="light"] .command-footer {
        color: #64748b;
        border-color: #dbe3ee;
      }

      .weather-command-page[data-theme="light"] .command-loading {
        color: #475569;
      }

      .weather-command-page[data-theme="light"] .command-current-temperature,
      .weather-command-page[data-theme="light"] .command-current-description {
        color: #172033;
      }

      .weather-command-page[data-theme="light"] .command-current-bottom {
        color: #64748b;
      }

      .weather-command-page[data-theme="light"] .command-panel-heading-icon,
      .weather-command-page[data-theme="light"] .command-metric-icon {
        background: #eef2f7;
        color: #334155;
      }

      .weather-command-page[data-theme="light"] .command-error {
        color: #991b1b;
        background: #fef2f2;
        border-color: #fecaca;
      }

      .weather-command-page[data-theme="light"] .weather-temperature-track {
        background: #e2e8f0;
      }

      .weather-command-page[data-theme="light"] .command-current-scene {
        color: #ffffff;
      }

      .weather-command-page[data-theme="light"] .recharts-tooltip-wrapper {
        color: #172033;
      }

      /* ======================================
         CINEMATIC WEATHER SCENE
      ====================================== */

      .command-current-scene {
        position: relative;
        overflow: hidden;
        isolation: isolate;
        background: #07111b;
        border-radius: inherit;
        transform: translateZ(0);
      }

      .command-current-scene-image {
        display: block;
        width: 100%;
        height: 100%;
        object-fit: cover;
        object-position: center;
        transform-origin: center center;
        will-change: transform, opacity, filter;
        backface-visibility: hidden;
        opacity: 0;
        transition: opacity 1.4s ease-in-out;
      }

      .command-current-scene-image.is-loaded {
        opacity: 1;
      }

      .weather-image-loader {
        position: absolute;
        inset: 0;
        z-index: 3;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 12px;
        overflow: hidden;
        color: rgba(255, 255, 255, 0.85);
        background: #101d2b;
        font-size: 0.75rem;
        letter-spacing: 0.12em;
        text-transform: uppercase;
      }

      .weather-image-shimmer {
        position: absolute;
        inset: 0;
        background: linear-gradient(
          110deg,
          transparent 20%,
          rgba(255, 255, 255, 0.09) 45%,
          transparent 70%
        );
        transform: translateX(-100%);
        animation: weather-image-shimmer 1.8s ease-in-out infinite;
      }

      .weather-image-spinner {
        position: relative;
        animation: weather-image-spin 1.2s linear infinite;
      }

      .weather-image-loader span {
        position: relative;
      }

      .weather-image-fallback {
        position: absolute;
        inset: 0;
        z-index: 2;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 12px;
        color: rgba(255, 255, 255, 0.75);
        background: #101d2b;
        font-size: 0.8rem;
      }

      @keyframes weather-image-shimmer {
        to {
          transform: translateX(100%);
        }
      }

      @keyframes weather-image-spin {
        to {
          transform: rotate(360deg);
        }
      }

      .command-current-scene::before {
        content: "";
        position: absolute;
        inset: 0;
        z-index: 1;
        pointer-events: none;

        background:
          linear-gradient(
            180deg,
            rgba(4, 12, 22, 0.04) 0%,
            rgba(4, 12, 22, 0.08) 38%,
            rgba(4, 12, 22, 0.72) 100%
          ),
          linear-gradient(
            90deg,
            rgba(4, 12, 22, 0.22),
            transparent 65%
          );
      }

      .command-current-scene::after {
        content: "";
        position: absolute;
        inset: 0;
        z-index: 1;
        pointer-events: none;
        border: 1px solid rgba(255, 255, 255, 0.12);
        box-shadow: inset 0 0 70px rgba(0, 0, 0, 0.22);
      }

      .command-current-scene-label {
        position: absolute;
        z-index: 2;
        right: 18px;
        bottom: 14px;
        left: auto;

        width: fit-content;
        max-width: calc(100% - 36px);
        padding: 7px 14px;

        color: #ffffff;
        background: rgba(5, 10, 24, 0.78);
        border: 1px solid rgba(255, 255, 255, 0.14);
        border-radius: 12px;

        font-size: 0.68rem;
        font-weight: 600;
        letter-spacing: 0.18em;
        line-height: 1;
        text-transform: uppercase;

        text-shadow: 0 2px 8px rgba(0, 0, 0, 0.5);
        backdrop-filter: blur(10px);
        -webkit-backdrop-filter: blur(10px);
        pointer-events: none;
      }

      @media (max-width: 640px) {
        .command-current-scene-label {
          left: 12px;
          bottom: 12px;
          padding: 6px 10px;
          font-size: 0.6rem;
        }
      }

      /* Smooth button and card interactions */

      .command-refresh,
      .command-location-action,
      .command-search button,
      .command-coordinate-form button {
        transition:
          transform 220ms ease,
          box-shadow 220ms ease,
          background-color 220ms ease;
      }

      .command-refresh:hover:not(:disabled),
      .command-location-action:hover:not(:disabled) {
        transform: translateY(-2px);
      }

      .command-refresh:disabled,
      .command-location-action:disabled {
        cursor: not-allowed;
        opacity: 0.65;
      }

      /* Reduced motion accessibility */

      @media (prefers-reduced-motion: reduce) {
        .weather-command-page,
        .command-refresh,
        .command-location-action {
          transition: none !important;
        }

        .command-current-scene-image {
          transform: none !important;
          filter: none !important;
        }

        .command-scene-image-controls {
          transition: none !important;
        }
      }

      /* ======================================
         EXPANDED CURRENT-WEATHER IMAGE HERO
      ====================================== */

      .command-current-card {
        overflow: visible;
      }

      /* Keep the current-weather icon free of its red square container. */
      .command-current-code {
        background: transparent !important;
        border: 0 !important;
        box-shadow: none !important;
        border-radius: 0 !important;
        padding: 0 !important;
      }

      .command-current-scene {
        height: clamp(210px, 23vw, 260px);
        min-height: 210px;
        width: 100%;
        border-radius: 20px;
        margin-top: 14px;
        position: relative;
      }

      .command-current-scene-image {
        position: absolute;
        inset: 0;
        height: 100%;
        width: 100%;
        object-fit: cover;
        object-position: center 48%;
      }

      .command-current-scene::before {
        background:
          linear-gradient(90deg, rgba(0, 0, 0, 0.22), transparent 72%),
          linear-gradient(0deg, rgba(0, 0, 0, 0.20), transparent 62%);
      }

      .command-scene-overlay {
        position: absolute;
        z-index: 4;
        left: clamp(16px, 2.6vw, 28px);
        bottom: clamp(14px, 2vw, 22px);
        max-width: min(82%, 620px);
        color: var(--scene-text, #ffffff);
        pointer-events: none;
        transition: color 250ms ease;
      }

      .command-scene-eyebrow {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        margin-bottom: 7px;
        padding: 5px 9px;
        border: 1px solid var(--scene-border, rgba(255,255,255,.25));
        border-radius: 999px;
        background: var(--scene-chip, rgba(3,10,20,.24));
        color: inherit;
        font-size: .68rem;
        font-weight: 750;
        letter-spacing: .16em;
        text-transform: uppercase;
        backdrop-filter: blur(12px);
        -webkit-backdrop-filter: blur(12px);
      }

      .command-scene-weather-line {
        display: flex;
        align-items: center;
        gap: 10px;
      }

      .command-scene-weather-icon {
        display: grid;
        place-items: center;
        flex: 0 0 40px;
        width: 40px;
        height: 40px;
        padding: 0;
        border: 0;
        border-radius: 0;
        background: transparent;
        box-shadow: none;
        backdrop-filter: none;
        -webkit-backdrop-filter: none;
      }

      .command-scene-weather-icon .weather-3d-icon {
        display: block;
        filter: drop-shadow(0 2px 7px var(--scene-accent, #38BDF8));
      }

      .command-current-temperature {
        color: inherit !important;
        font-size: clamp(2.8rem, 5.2vw, 4.1rem);
        font-weight: 800;
        letter-spacing: -.075em;
        line-height: .94;
        text-shadow: var(--scene-shadow, 0 3px 18px rgba(0,0,0,.42));
      }

      .command-current-temperature span {
        font-size: .43em;
        vertical-align: top;
        margin-left: 5px;
        letter-spacing: -.03em;
      }

      .command-current-description {
        margin-top: 5px;
        color: inherit !important;
        font-size: clamp(.95rem, 1.6vw, 1.25rem);
        font-weight: 700;
        letter-spacing: -.025em;
        text-shadow: var(--scene-shadow, 0 3px 18px rgba(0,0,0,.42));
      }

      .command-current-bottom {
        display: flex;
        flex-wrap: wrap;
        gap: 8px 16px;
        margin-top: 8px;
        color: inherit !important;
        font-size: .72rem;
        font-weight: 600;
        text-shadow: var(--scene-shadow, 0 2px 12px rgba(0,0,0,.4));
      }

      .command-current-bottom span {
        display: inline-flex;
        align-items: center;
        gap: 7px;
      }

      .command-scene-image-controls {
        position: absolute;
        z-index: 5;
        top: 18px;
        right: 18px;
        display: flex;
        align-items: center;
        gap: 8px;
      }

      .command-scene-image-controls button {
        display: grid;
        place-items: center;
        width: 42px;
        height: 42px;
        padding: 0;
        color: #fff;
        background: rgba(4, 12, 22, .46);
        border: 1px solid rgba(255,255,255,.28);
        border-radius: 50%;
        cursor: pointer;
        backdrop-filter: blur(12px);
        -webkit-backdrop-filter: blur(12px);
        transition: transform 180ms ease, background 180ms ease;
      }

      .command-scene-image-controls button:hover {
        transform: scale(1.07);
        background: rgba(4, 12, 22, .72);
      }

      .command-scene-image-count {
        min-width: 62px;
        padding: 8px 10px;
        color: #fff;
        background: rgba(4, 12, 22, .46);
        border: 1px solid rgba(255,255,255,.24);
        border-radius: 999px;
        text-align: center;
        font-size: .7rem;
        font-weight: 700;
        letter-spacing: .08em;
        backdrop-filter: blur(12px);
        -webkit-backdrop-filter: blur(12px);
      }

      .command-current-scene-label {
        z-index: 4;
        bottom: 18px;
        right: 20px;
      }

      @media (max-width: 700px) {
        .command-current-scene {
          height: 220px;
          min-height: 220px;
          border-radius: 16px;
        }

        .command-scene-overlay {
          left: 15px;
          right: 12px;
          bottom: 12px;
          max-width: calc(100% - 27px);
        }

        .command-current-temperature {
          font-size: clamp(2.65rem, 12vw, 3.5rem);
        }

        .command-scene-weather-icon {
          width: 35px;
          height: 35px;
        }

        .command-scene-eyebrow {
          font-size: .56rem;
          letter-spacing: .1em;
          margin-bottom: 5px;
          padding: 4px 7px;
        }

        .command-current-description {
          font-size: .95rem;
          margin-top: 5px;
        }

        .command-current-bottom {
          font-size: .65rem;
          gap: 6px 12px;
          margin-top: 6px;
        }

        .command-current-scene-label {
          display: inline-flex;
          top: 10px;
          right: 10px;
          bottom: auto;
          font-size: .58rem;
        }

        .command-scene-image-controls {
          display: none;
        }
      }

      @media (max-width: 420px) {
        .command-current-scene {
          height: 210px;
          min-height: 210px;
        }

        .command-current-temperature {
          font-size: 2.6rem;
        }
      }

    `}</style>
  );
}

function WeatherSceneImage({
  weatherScene,
  temperature,
  description,
  weatherCode,
  feelsLike,
  updatedAt,
  isDay,
  accentColor,
}) {
  const [activeIndex, setActiveIndex] = useState(
    Number.isInteger(weatherScene?.index) ? weatherScene.index : 0
  );
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [textIsDark, setTextIsDark] = useState(false);
  const [sceneAccent, setSceneAccent] = useState(null);
  const activeScene = WEATHER_SCENES[activeIndex] || weatherScene;

  useEffect(() => {
    if (Number.isInteger(weatherScene?.index)) {
      setActiveIndex(weatherScene.index);
    }
  }, [weatherScene?.index]);

  useEffect(() => {
    setLoaded(false);
    setFailed(false);
    setSceneAccent(null);
  }, [activeIndex]);

  const handleImageLoad = (event) => {
    setLoaded(true);
    setFailed(false);

    // Sample the part of the photo behind the temperature and condition.
    // The image is same-origin (/weather), so canvas pixel sampling is allowed.
    try {
      const image = event.currentTarget;
      const canvas = document.createElement("canvas");
      canvas.width = 48;
      canvas.height = 32;

      const context = canvas.getContext("2d", { willReadFrequently: true });
      if (!context || !image.naturalWidth || !image.naturalHeight) return;

      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      const pixels = context.getImageData(2, 17, 22, 13).data;

      let luminanceTotal = 0;
      let redTotal = 0;
      let greenTotal = 0;
      let blueTotal = 0;
      let samples = 0;

      for (let i = 0; i < pixels.length; i += 4) {
        const alpha = pixels[i + 3] / 255;
        if (alpha < 0.2) continue;

        const luminance =
          0.2126 * pixels[i] +
          0.7152 * pixels[i + 1] +
          0.0722 * pixels[i + 2];

        luminanceTotal += luminance;
        redTotal += pixels[i];
        greenTotal += pixels[i + 1];
        blueTotal += pixels[i + 2];
        samples += 1;
      }

      const averageLuminance = samples
        ? luminanceTotal / samples
        : 0;

      setTextIsDark(averageLuminance > 155);
      if (samples) {
        const imageRgb = [
          Math.round(redTotal / samples),
          Math.round(greenTotal / samples),
          Math.round(blueTotal / samples),
        ];
        const baseAccent = accentColor || getWeatherAccent(weatherCode, isDay);
        setSceneAccent(blendSceneAccent(baseAccent, imageRgb));
      }
    } catch (error) {
      // If pixel sampling is unavailable, retain the accessible white default.
      setTextIsDark(false);
    }
  };

  const sceneTextStyle = {
    "--scene-text": textIsDark ? "#111827" : "#ffffff",
    "--scene-shadow": textIsDark
      ? "0 1px 3px rgba(255,255,255,.24)"
      : "0 3px 18px rgba(0,0,0,.52)",
    "--scene-chip": textIsDark
      ? "rgba(255,255,255,.38)"
      : "rgba(3,10,20,.34)",
    "--scene-border": textIsDark
      ? "rgba(15,23,42,.22)"
      : "rgba(255,255,255,.28)",
    "--scene-accent": sceneAccent || accentColor || "#38BDF8",
  };

  return (
    <div
      className="command-current-scene"
      aria-label="Weather photo carousel"
    >
      {!loaded && !failed && (
        <div className="weather-image-loader">
          <div className="weather-image-shimmer" />
          <RefreshCw
            className="weather-image-spinner"
            size={25}
          />
          <span>Loading weather scene...</span>
        </div>
      )}

      {!failed && (
        <img
          key={activeScene.image}
          src={activeScene.image}
          alt={`${activeScene.label} atmospheric photograph`}
          className={`command-current-scene-image ${
            loaded ? "is-loaded" : ""
          }`}
          loading="eager"
          decoding="async"
          onLoad={handleImageLoad}
          onError={() => {
            console.error(
              "Weather scene image could not load:",
              activeScene.image
            );
            setFailed(true);
            setLoaded(false);
          }}
        />
      )}

      {failed && (
        <div className="weather-image-fallback">
          <Cloud size={36} />
          <span>Weather scene unavailable</span>
        </div>
      )}

      <div
        className="command-scene-overlay"
        style={sceneTextStyle}
      >
        <span className="command-scene-eyebrow">
          <Activity size={13} />
          LIVE WEATHER · CURRENT CONDITIONS
        </span>

        <div className="command-scene-weather-line">
          <div className="command-scene-weather-icon">
            <WeatherIcon
              code={weatherCode}
              size={40}
              isDay={isDay}
              accentColor={sceneAccent || accentColor}
            />
          </div>

          <div className="command-current-temperature">
            {temperature ?? "--"}
            <span>°C</span>
          </div>
        </div>

        <div className="command-current-description">
          {description}
        </div>

        <div className="command-current-bottom">
          <span>
            <Thermometer size={15} />
            Feels like {feelsLike ?? "--"}°C
          </span>

          <span>
            <Clock3 size={15} />
            {updatedAt}
          </span>
        </div>
      </div>

      <span className="command-current-scene-label">
        {activeScene.label}
      </span>
    </div>
  );
}

function getIsDayFromTime(time) {
  const match = String(time || "").match(/T(\d{2}):/);
  const hour = match ? Number(match[1]) : new Date().getHours();
  return hour >= 6 && hour < 19 ? 1 : 0;
}

/* ==========================================
   WEATHER PAGE
========================================== */

export default function WeatherPage() {
  const { theme } = useTheme();

  const [weather, setWeather] = useState(null);

  const [latitude, setLatitude] = useState(
    INITIAL_LOCATION.latitude
  );

  const [longitude, setLongitude] = useState(
    INITIAL_LOCATION.longitude
  );

  const [locationName, setLocationName] = useState(
    INITIAL_LOCATION.name
  );

  const [locating, setLocating] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);

  const [showCoordinates, setShowCoordinates] = useState(false);

  const [draftLat, setDraftLat] = useState(
    String(INITIAL_LOCATION.latitude)
  );

  const [draftLon, setDraftLon] = useState(
    String(INITIAL_LOCATION.longitude)
  );

  const activeWeatherRequest = useRef(null);
  const activeSearchRequest = useRef(null);
  const pageRef = useRef(null);

  /* ==========================================
     TIME-BASED WEATHER IMAGE
  ========================================== */

  const [weatherScene, setWeatherScene] = useState(
    () => getWeatherImageByTime(null, null)
  );


  /* ==========================================
     MAIN GSAP PAGE ANIMATIONS
  ========================================== */

  useEffect(() => {
    const page = pageRef.current;

    if (!page) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (prefersReducedMotion) return;

    const ctx = gsap.context(() => {
      // ------------------------------------------
      // SAFE ELEMENT LOOKUPS — SCOPED TO THIS PAGE
      // ------------------------------------------

      const header = page.querySelector(".gsap-header");
      const location = page.querySelector(".gsap-location");
      const currentCards = page.querySelectorAll(".gsap-current");
      const temperature = page.querySelector(
        ".command-current-temperature"
      );

      const metrics = page.querySelectorAll(".gsap-metric");
      const reveals = page.querySelectorAll(".gsap-reveal");

      const hourlyTimeline = page.querySelector(
        ".command-hourly-timeline"
      );

      const dailyList = page.querySelector(".weather-daily-list");
      const riskList = page.querySelector(".command-risk-list");
      const footer = page.querySelector(".gsap-footer");

      const ambientOne = page.querySelector(".command-ambient-one");
      const ambientTwo = page.querySelector(".command-ambient-two");

      // ------------------------------------------
      // HEADER
      // ------------------------------------------

      if (header) {
        gsap.from(header, {
          opacity: 0,
          y: 35,
          duration: 0.9,
          ease: "power3.out",
        });
      }

      // ------------------------------------------
      // LOCATION
      // ------------------------------------------

      if (location) {
        gsap.from(location, {
          opacity: 0,
          y: 25,
          duration: 0.75,
          delay: 0.15,
          ease: "power3.out",
        });
      }

      // ------------------------------------------
      // CURRENT WEATHER CARDS
      // ------------------------------------------

      if (currentCards.length) {
        gsap.from(currentCards, {
          opacity: 0,
          y: 45,
          scale: 0.98,
          duration: 0.9,
          stagger: 0.18,
          delay: 0.2,
          ease: "power3.out",
        });
      }

      if (temperature) {
        gsap.from(temperature, {
          opacity: 0,
          y: 25,
          scale: 0.92,
          duration: 1,
          delay: 0.45,
          ease: "back.out(1.5)",
        });
      }

      // ------------------------------------------
      // METRIC CARDS
      // ------------------------------------------

      metrics.forEach((element) => {
        gsap.from(element, {
          opacity: 0,
          y: 35,
          duration: 0.7,
          ease: "power2.out",
          scrollTrigger: {
            trigger: element,
            start: "top 90%",
            once: true,
          },
        });
      });

      // ------------------------------------------
      // REVEAL SECTIONS
      // ------------------------------------------

      reveals.forEach((element) => {
        gsap.from(element, {
          opacity: 0,
          y: 45,
          duration: 0.85,
          ease: "power3.out",
          scrollTrigger: {
            trigger: element,
            start: "top 88%",
            once: true,
          },
        });
      });

      // ------------------------------------------
      // HOURLY FORECAST
      // ------------------------------------------

      if (hourlyTimeline) {
        const hours = hourlyTimeline.querySelectorAll(".gsap-hour");

        if (hours.length) {
          gsap.from(hours, {
            opacity: 0,
            y: 25,
            duration: 0.55,
            stagger: 0.045,
            ease: "power2.out",
            scrollTrigger: {
              trigger: hourlyTimeline,
              start: "top 88%",
              once: true,
            },
          });
        }
      }

      // ------------------------------------------
      // DAILY FORECAST
      // ------------------------------------------

      if (dailyList) {
        const dailyItems = dailyList.querySelectorAll(".gsap-daily");

        if (dailyItems.length) {
          gsap.from(dailyItems, {
            opacity: 0,
            x: -25,
            duration: 0.6,
            stagger: 0.09,
            ease: "power2.out",
            scrollTrigger: {
              trigger: dailyList,
              start: "top 88%",
              once: true,
            },
          });
        }
      }

      // ------------------------------------------
      // WEATHER RISK LIST
      // ------------------------------------------

      if (riskList) {
        const riskItems = riskList.querySelectorAll(".gsap-risk");

        if (riskItems.length) {
          gsap.from(riskItems, {
            opacity: 0,
            x: 25,
            duration: 0.65,
            stagger: 0.12,
            ease: "power2.out",
            scrollTrigger: {
              trigger: riskList,
              start: "top 88%",
              once: true,
            },
          });
        }
      }

      // ------------------------------------------
      // FOOTER
      // ------------------------------------------

      if (footer) {
        gsap.from(footer, {
          opacity: 0,
          y: 25,
          duration: 0.8,
          ease: "power2.out",
          scrollTrigger: {
            trigger: footer,
            start: "top 95%",
            once: true,
          },
        });
      }

      // ------------------------------------------
      // AMBIENT BACKGROUND ANIMATIONS
      // ------------------------------------------

      if (ambientOne) {
        gsap.to(ambientOne, {
          x: 35,
          y: -25,
          duration: 7,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
        });
      }

      if (ambientTwo) {
        gsap.to(ambientTwo, {
          x: -30,
          y: 30,
          duration: 9,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
        });
      }
    }, page);

    ScrollTrigger.refresh();

    return () => {
      ctx.revert();
    };
  }, []);

  /* ==========================================
     CINEMATIC WEATHER IMAGE TRANSITION
  ========================================== */

  useEffect(() => {
    const page = pageRef.current;

    if (!page) return;

    const image = page.querySelector(
      ".command-current-scene-image"
    );

    if (!image) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (prefersReducedMotion) {
      gsap.set(image, {
        scale: 1,
        filter: "brightness(1)",
      });

      return;
    }

    const ctx = gsap.context(() => {
      const cinematicTimeline = gsap.timeline({
        defaults: {
          overwrite: "auto",
        },
      });

      // Cinematic image entrance.
      // CSS handles the opacity fade after the image has loaded.
      cinematicTimeline.fromTo(
        image,
        {
          scale: 1.2,
          filter: "brightness(0.45)",
        },
        {
          scale: 1.04,
          filter: "brightness(1)",
          duration: 1.8,
          ease: "power3.out",
        }
      );

      // Slow atmospheric camera movement.
      cinematicTimeline.to(image, {
        scale: 1.13,
        duration: 18,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
      });
    }, page);

    return () => {
      ctx.revert();
    };
  }, [weatherScene.image]);

  /* ==========================================
     FETCH WEATHER
  ========================================== */

  const fetchWeather = useCallback(
    async (lat, lon, isRefresh = false) => {
      activeWeatherRequest.current?.abort();

      const controller = new AbortController();
      activeWeatherRequest.current = controller;

      let timedOut = false;

      setLoading(true);
      setRefreshing(isRefresh);
      setError("");

      const timeout = window.setTimeout(() => {
        timedOut = true;
        controller.abort();
      }, 30000);

      try {
        const params = new URLSearchParams({
          latitude: String(lat),
          longitude: String(lon),
        });

        const response = await fetch(
          `${WEATHER_ENDPOINT}?${params.toString()}`,
          {
            method: "GET",
            signal: controller.signal,
            headers: {
              Accept: "application/json",
            },
          }
        );

        if (!response.ok) {
          throw new Error(
            `Weather API returned HTTP ${response.status}.`
          );
        }

        const data = await response.json();

        if (!data || typeof data !== "object") {
          throw new Error(
            "Invalid weather response received."
          );
        }

        const normalized = normalizeWeatherResponse(data);

        if (
          !Object.keys(normalized.current).length &&
          !Object.keys(normalized.hourly).length &&
          !Object.keys(normalized.daily).length
        ) {
          throw new Error(
            "The weather API returned no usable forecast data."
          );
        }

        if (!controller.signal.aborted) {
          setWeather(normalized);
        }
      } catch (err) {
        if (err.name === "AbortError") {
          if (
            timedOut &&
            activeWeatherRequest.current === controller
          ) {
            setError(
              "Weather request timed out. Please retry."
            );
          }
        } else {
          console.error("Weather request failed:", err);

          if (!controller.signal.aborted) {
            setError(
              err.message ||
              "Unable to retrieve weather data."
            );
          }
        }
      } finally {
        window.clearTimeout(timeout);

        if (activeWeatherRequest.current === controller) {
          activeWeatherRequest.current = null;
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    []
  );

  useEffect(() => {
    fetchWeather(latitude, longitude);

    return () => {
      activeWeatherRequest.current?.abort();
    };
  }, [latitude, longitude, fetchWeather]);

  /* ==========================================
     NORMALIZE WEATHER DATA
  ========================================== */

  const current = weather?.current || EMPTY_OBJECT;
  const hourly = weather?.hourly || EMPTY_OBJECT;
  const daily = weather?.daily || EMPTY_OBJECT;

  const temperature =
    current.temperature_2m ??
    current.temperature ??
    current.temp;

  const feelsLike =
    current.apparent_temperature ??
    current.feels_like;

  const humidity =
    current.relative_humidity_2m ??
    current.humidity;

  const windSpeed =
    current.wind_speed_10m ??
    current.wind_speed;

  const windDirection =
    current.wind_direction_10m ??
    current.wind_direction;

  const precipitation =
    current.precipitation ??
    current.rain;

  const pressure =
    current.pressure_msl ??
    current.surface_pressure;

  const visibility = current.visibility;

  const weatherCode =
    current.weather_code ??
    current.weathercode ??
    0;

  useEffect(() => {
    const updateScene = () => {
      const nextScene = getWeatherImageByTime(
        weatherCode,
        temperature,
        current.time
      );
      setWeatherScene((previous) =>
        previous?.index === nextScene.index ? previous : nextScene
      );
    };

    updateScene();
    const timer = window.setInterval(updateScene, 60 * 1000);
    return () => window.clearInterval(timer);
  }, [weatherCode, temperature, current.time]);

  const updatedAt = current.time || "Unavailable";

  /* ==========================================
     HOURLY FORECAST
  ========================================== */

  const hourlyItems = useMemo(() => {
    const times = hourly.time || EMPTY_ARRAY;

    return times.slice(0, 24).map((time, index) => ({
      time,
      label: formatHour(time),

      temperature:
        hourly.temperature_2m?.[index] ?? null,

      rain:
        hourly.precipitation?.[index] ?? 0,

      probability:
        hourly.precipitation_probability?.[index] ?? 0,

      code:
        hourly.weather_code?.[index] ?? 0,
      isDay: getIsDayFromTime(time),
    }));
  }, [hourly]);

  /* ==========================================
     DAILY FORECAST
  ========================================== */

  const dailyItems = useMemo(() => {
    const times = daily.time || EMPTY_ARRAY;

    return times.slice(0, 7).map((time, index) => ({
      date: time,
      day: formatDay(time, index),

      max:
        daily.temperature_2m_max?.[index] ?? null,

      min:
        daily.temperature_2m_min?.[index] ?? null,

      rainProbability:
        daily.precipitation_probability_max?.[index] ?? 0,

      rainAmount:
        daily.precipitation_sum?.[index] ?? 0,

      code:
        daily.weather_code?.[index] ?? 0,
    }));
  }, [daily]);

  /* ==========================================
     WEATHER RISK INDICATORS
  ========================================== */

  const riskItems = useMemo(() => {
    const items = [];

    if (
      precipitation != null &&
      Number(precipitation) >= 10
    ) {
      items.push({
        level: "warning",
        title: "Elevated Precipitation",
        description:
          "Current precipitation is elevated. Monitor local weather conditions.",
      });
    }

    if (
      windSpeed != null &&
      Number(windSpeed) >= 40
    ) {
      items.push({
        level: "warning",
        title: "Strong Wind Conditions",
        description:
          "Wind speed is elevated. Exercise caution in exposed areas.",
      });
    }

    if (
      temperature != null &&
      Number(temperature) >= 40
    ) {
      items.push({
        level: "warning",
        title: "High Temperature",
        description:
          "High temperatures may increase heat stress.",
      });
    }

    if ([95, 96, 99].includes(Number(weatherCode))) {
      items.push({
        level: "danger",
        title: "Thunderstorm Conditions",
        description:
          "Thunderstorm conditions detected. Monitor official warnings.",
      });
    }

    if (items.length === 0) {
      items.push({
        level: "normal",
        title: "No Threshold Triggered",
        description:
          "No configured weather indicator is currently triggered.",
      });
    }

    return items;
  }, [
    precipitation,
    windSpeed,
    temperature,
    weatherCode,
  ]);

  /* ==========================================
     LOCATION SEARCH
  ========================================== */

  const searchLocations = async (event) => {
    event.preventDefault();

    const query = searchQuery.trim();

    if (!query) return;

    activeSearchRequest.current?.abort();

    const controller = new AbortController();
    activeSearchRequest.current = controller;

    setSearching(true);
    setSearchResults([]);
    setError("");

    try {
      const params = new URLSearchParams({
        name: query,
        count: "6",
        language: "en",
        format: "json",
      });

      const response = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?${params.toString()}`,
        {
          signal: controller.signal,
          headers: {
            Accept: "application/json",
          },
        }
      );

      if (!response.ok) {
        throw new Error("Location search failed.");
      }

      const data = await response.json();
      const results = data.results || [];

      if (!controller.signal.aborted) {
        setSearchResults(results);

        if (!results.length) {
          setError("No matching locations found.");
        }
      }
    } catch (err) {
      if (err.name !== "AbortError") {
        setError(
          err.message || "Unable to search locations."
        );
      }
    } finally {
      if (activeSearchRequest.current === controller) {
        activeSearchRequest.current = null;
        setSearching(false);
      }
    }
  };

  const selectLocation = (place) => {
    if (
      !Number.isFinite(Number(place.latitude)) ||
      !Number.isFinite(Number(place.longitude))
    ) {
      setError(
        "The selected location has invalid coordinates."
      );
      return;
    }

    activeSearchRequest.current?.abort();

    setLatitude(Number(place.latitude));
    setLongitude(Number(place.longitude));

    setLocationName(
      [place.name, place.admin1, place.country]
        .filter(Boolean)
        .join(", ")
    );

    setDraftLat(String(place.latitude));
    setDraftLon(String(place.longitude));

    setSearchResults([]);
    setSearchQuery("");
    setError("");
  };

  /* ==========================================
     CURRENT LOCATION / GPS
  ========================================== */

  const useMyLocation = () => {
    if (!navigator.geolocation) {
      setError(
        "Geolocation is not supported by this browser."
      );
      return;
    }

    setError("");
    setLocating(true);

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const lat = position.coords.latitude;
        const lon = position.coords.longitude;

        setLatitude(lat);
        setLongitude(lon);

        setDraftLat(String(lat));
        setDraftLon(String(lon));

        setLocationName("Finding place name...");
        setSearchResults([]);

        try {
          const readableName = await getReadableLocationName(
            lat,
            lon
          );

          setLocationName(
            readableName ||
            `Location (${lat.toFixed(4)}, ${lon.toFixed(4)})`
          );
        } catch (err) {
          console.error(
            "Reverse geocoding failed:",
            err
          );

          setLocationName(
            `Location (${lat.toFixed(4)}, ${lon.toFixed(4)})`
          );
        } finally {
          setLocating(false);
        }
      },
      (err) => {
        console.error("Geolocation error:", err);

        setLocating(false);

        setError(
          err.code === 1
            ? "Location permission denied. Allow location access in your browser."
            : "Unable to retrieve your location. Please try again."
        );
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 60000,
      }
    );
  };

  /* ==========================================
     MANUAL COORDINATES
  ========================================== */

  const applyCoordinates = (event) => {
    event.preventDefault();

    const lat = Number(draftLat);
    const lon = Number(draftLon);

    if (
      draftLat.trim() === "" ||
      draftLon.trim() === "" ||
      !Number.isFinite(lat) ||
      !Number.isFinite(lon) ||
      lat < -90 ||
      lat > 90 ||
      lon < -180 ||
      lon > 180
    ) {
      setError(
        "Enter valid coordinates. Latitude: -90 to 90, longitude: -180 to 180."
      );
      return;
    }

    setLatitude(lat);
    setLongitude(lon);
    setLocationName("Custom Coordinates");

    setSearchResults([]);
    setError("");
    setShowCoordinates(false);
  };

  /* ==========================================
     REFRESH
  ========================================== */

  const handleRefresh = () => {
    fetchWeather(latitude, longitude, true);
  };

  /* ==========================================
     CHART DATA
  ========================================== */

  const temperatureChart = hourlyItems.filter(
    (item) => item.temperature !== null
  );

  const rainfallChart = hourlyItems.slice(0, 12);

  const isDay = current.is_day == null
    ? getIsDayFromTime(current.time)
    : Number(current.is_day) === 1;
  const currentIconAccent = getWeatherAccent(weatherCode, isDay, current.time);

  /* ==========================================
     RENDER
  ========================================== */

  return (
    <>
      <TopNavigation />

      <main
        ref={pageRef}
        className="weather-command-page"
        data-theme={theme}
      >
        <WeatherThemeStyles />

        <WeatherBackground
          weatherCode={weatherCode}
          temperature={Number(temperature) || 0}
          isDay={isDay}
          time={current.time}
        />

        <div className="command-ambient command-ambient-one" />
        <div className="command-ambient command-ambient-two" />

        <div className="command-content">

          {/* HEADER */}

          <header className="command-header gsap-header">
            <div>
              <div className="command-kicker">
                <Activity size={15} />
                SANKAT-MITRA / WEATHER MONITORING
              </div>

              <h1>WEATHER FORECAST</h1>

              <p>
                Atmospheric monitoring, forecast intelligence and
                weather risk indicators.
              </p>
            </div>

            <div className="command-header-actions">
              <div
                className="command-live-indicator"
                style={{ color: "#56c4ff" }}
              >
                <span />
                WEATHER MONITORING
              </div>

              <button
                className="command-refresh"
                onClick={handleRefresh}
                disabled={loading}
                type="button"
              >
                <RefreshCw
                  size={16}
                  className={
                    refreshing ? "command-spin" : ""
                  }
                />
                Refresh
              </button>
            </div>
          </header>

          {/* LOCATION SEARCH */}

          <section className="command-location-bar gsap-location">
            <form
              className="command-search"
              onSubmit={searchLocations}
            >
              <Search size={17} />

              <input
                type="text"
                value={searchQuery}
                onChange={(event) =>
                  setSearchQuery(event.target.value)
                }
                placeholder="Search city, district or region..."
              />

              <button type="submit" disabled={searching}>
                {searching ? "Searching..." : "Search"}
              </button>
            </form>

            <button
              className="command-location-action"
              onClick={useMyLocation}
              type="button"
              disabled={locating}
            >
              <LocateFixed size={16} />
              {locating ? "Locating..." : "My Location"}
            </button>

            <button
              className="command-location-action"
              onClick={() =>
                setShowCoordinates((value) => !value)
              }
              type="button"
            >
              <Compass size={16} />
              Coordinates
            </button>
          </section>

          {/* SEARCH RESULTS */}

          {searchResults.length > 0 && (
            <div className="command-search-results gsap-reveal">
              {searchResults.map((place) => (
                <button
                  key={`${place.id}-${place.latitude}-${place.longitude}`}
                  onClick={() => selectLocation(place)}
                  type="button"
                >
                  <MapPin size={17} />

                  <span>
                    <strong>{place.name}</strong>

                    <small>
                      {[place.admin1, place.country]
                        .filter(Boolean)
                        .join(", ")}
                    </small>
                  </span>
                </button>
              ))}
            </div>
          )}

          {/* MANUAL COORDINATES */}

          {showCoordinates && (
            <form
              className="command-coordinate-form gsap-reveal"
              onSubmit={applyCoordinates}
            >
              <input
                type="number"
                step="any"
                value={draftLat}
                onChange={(event) =>
                  setDraftLat(event.target.value)
                }
                placeholder="Latitude"
                aria-label="Latitude"
              />

              <input
                type="number"
                step="any"
                value={draftLon}
                onChange={(event) =>
                  setDraftLon(event.target.value)
                }
                placeholder="Longitude"
                aria-label="Longitude"
              />

              <button type="submit">Apply</button>
            </form>
          )}

          {/* ERROR */}

          {error && (
            <div className="command-error gsap-reveal">
              <AlertTriangle size={17} />
              <span>{error}</span>
            </div>
          )}

          {/* CURRENT WEATHER */}

          <section className="command-current-grid">

            <article className="command-current-card gsap-current">
              <div className="command-current-top">
                <div>
                  <span className="command-label">
                    CURRENT WEATHER
                  </span>

                  <h2>
                    <MapPin size={17} />
                    {locationName}
                  </h2>
                </div>

                <div className="command-current-code">
                  <WeatherIcon
                    code={weatherCode}
                    size={42}
                    isDay={isDay}
                    accentColor={currentIconAccent}
                  />
                </div>
              </div>

              {/* CINEMATIC TIME-BASED IMAGE */}

              <WeatherSceneImage
                weatherScene={weatherScene}
                temperature={temperature}
                description={
                  loading && !weather
                    ? "Retrieving current conditions..."
                    : getWeatherDescription(weatherCode)
                }
                weatherCode={weatherCode}
                feelsLike={feelsLike}
                updatedAt={updatedAt}
                isDay={isDay}
                accentColor={currentIconAccent}
              />
            </article>

            {/* ATMOSPHERIC CONDITIONS */}

            <article className="command-condition-card gsap-current">
              <div className="command-condition-heading">
                <span className="command-label">
                  ATMOSPHERIC CONDITIONS
                </span>

                <Gauge size={18} />
              </div>

              <div className="command-condition-list">
                <div>
                  <span>
                    <Droplets size={16} />
                    Humidity
                  </span>

                  <strong>{humidity ?? "--"}%</strong>
                </div>

                <div>
                  <span>
                    <Wind size={16} />
                    Wind Speed
                  </span>

                  <strong>{windSpeed ?? "--"} km/h</strong>
                </div>

                <div>
                  <span>
                    <Compass size={16} />
                    Wind Direction
                  </span>

                  <strong>{windDirection ?? "--"}°</strong>
                </div>

                <div>
                  <span>
                    <Umbrella size={16} />
                    Precipitation
                  </span>

                  <strong>{precipitation ?? "--"} mm</strong>
                </div>
              </div>
            </article>
          </section>

          {/* METRICS */}

          <section className="command-metrics-grid">
            <MetricCard
              icon={Thermometer}
              label="Feels Like"
              value={feelsLike}
              unit="°C"
              detail="Perceived temperature"
            />

            <MetricCard
              icon={Droplets}
              label="Humidity"
              value={humidity}
              unit="%"
              detail="Relative humidity"
            />

            <MetricCard
              icon={Wind}
              label="Wind"
              value={windSpeed}
              unit="km/h"
              detail="Current wind speed"
            />

            <MetricCard
              icon={Gauge}
              label="Pressure"
              value={pressure}
              unit="hPa"
              detail="Atmospheric pressure"
            />

            <MetricCard
              icon={Eye}
              label="Visibility"
              value={
                visibility != null
                  ? (Number(visibility) / 1000).toFixed(1)
                  : "--"
              }
              unit="km"
              detail="Horizontal visibility"
            />
          </section>

          {/* ANALYTICS */}

          <section className="command-analytics-grid">

            {/* TEMPERATURE CHART */}

            <article className="command-panel gsap-reveal">
              <PanelHeading
                icon={Activity}
                title="Temperature Trend"
                description="Next 24 hours"
              />

              <div className="command-chart">
                {temperatureChart.length > 0 ? (
                  <ResponsiveContainer
                    width="100%"
                    height="100%"
                  >
                    <AreaChart data={temperatureChart}>
                      <defs>
                        <linearGradient
                          id="commandTempGradient"
                          x1="0"
                          y1="0"
                          x2="0"
                          y2="1"
                        >
                          <stop
                            offset="0%"
                            stopColor="#ef4444"
                            stopOpacity={0.4}
                          />

                          <stop
                            offset="100%"
                            stopColor="#ef4444"
                            stopOpacity={0}
                          />
                        </linearGradient>
                      </defs>

                      <CartesianGrid
                        stroke="rgba(255,255,255,.07)"
                        vertical={false}
                      />

                      <XAxis
                        dataKey="label"
                        tick={{
                          fill: "#94a3b8",
                          fontSize: 10,
                        }}
                        axisLine={false}
                        tickLine={false}
                      />

                      <YAxis
                        tick={{
                          fill: "#94a3b8",
                          fontSize: 10,
                        }}
                        axisLine={false}
                        tickLine={false}
                        unit="°"
                      />

                      <Tooltip
                        contentStyle={{
                          background: "#101827",
                          border: "1px solid #334155",
                          borderRadius: 10,
                          color: "#fff",
                        }}
                        formatter={(value) => [
                          `${value} °C`,
                          "Temperature",
                        ]}
                      />

                      <Area
                        type="monotone"
                        dataKey="temperature"
                        name="Temperature"
                        stroke="#f87171"
                        strokeWidth={2.5}
                        fill="url(#commandTempGradient)"
                        connectNulls
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="command-loading">
                    Temperature forecast unavailable.
                  </div>
                )}
              </div>
            </article>

            {/* RAINFALL CHART */}

            <article className="command-panel gsap-reveal">
              <PanelHeading
                icon={CloudRain}
                title="Rainfall Probability"
                description="Hourly precipitation probability"
              />

              <div className="command-chart">
                {rainfallChart.length > 0 ? (
                  <ResponsiveContainer
                    width="100%"
                    height="100%"
                  >
                    <BarChart data={rainfallChart}>
                      <CartesianGrid
                        stroke="rgba(255,255,255,.07)"
                        vertical={false}
                      />

                      <XAxis
                        dataKey="label"
                        tick={{
                          fill: "#94a3b8",
                          fontSize: 10,
                        }}
                        axisLine={false}
                        tickLine={false}
                      />

                      <YAxis
                        domain={[0, 100]}
                        tick={{
                          fill: "#94a3b8",
                          fontSize: 10,
                        }}
                        axisLine={false}
                        tickLine={false}
                        unit="%"
                      />

                      <Tooltip
                        contentStyle={{
                          background: "#101827",
                          border: "1px solid #334155",
                          borderRadius: 10,
                          color: "#fff",
                        }}
                        formatter={(value) => [
                          `${value}%`,
                          "Rain probability",
                        ]}
                      />

                      <Bar
                        dataKey="probability"
                        name="Rain probability"
                        fill="#38bdf8"
                        radius={[5, 5, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="command-loading">
                    Rainfall forecast unavailable.
                  </div>
                )}
              </div>
            </article>
          </section>

          {/* HOURLY TIMELINE */}

          <section className="command-panel gsap-reveal">
            <PanelHeading
              icon={Sunrise}
              title="Hourly Forecast Timeline"
              description="Upcoming 24-hour conditions"
            />

            <div className="command-hourly-timeline">
              {hourlyItems.length > 0 ? (
                hourlyItems.map((item, index) => (
                  <article
                    className="command-hourly-item gsap-hour"
                    key={`${item.time}-${index}`}
                  >
                    <span className="command-hour-time">
                      {index === 0 ? "NOW" : item.label}
                    </span>

                    <WeatherIcon
                      code={item.code}
                      size={26}
                      isDay={item.isDay}
                      accentColor={getWeatherAccent(item.code, item.isDay, item.time)}
                    />

                    <strong>
                      {item.temperature ?? "--"}°
                    </strong>

                    <span className="command-hour-rain">
                      <Droplets size={12} />
                      {item.probability}%
                    </span>
                  </article>
                ))
              ) : (
                <div className="command-loading">
                  Hourly forecast unavailable.
                </div>
              )}
            </div>
          </section>

          {/* DAILY FORECAST AND RISK MONITOR */}

          <section className="command-bottom-grid">

            {/* SEVEN-DAY FORECAST */}

            <section className="command-panel weather-seven-day-panel gsap-reveal">
              <PanelHeading
                icon={Sunset}
                title="Seven-Day Forecast"
                description="Daily temperature and precipitation outlook"
              />

              <div className="weather-daily-list">
                {dailyItems.slice(0, 7).map((item, index) => (
                  <div
                    className="weather-daily-row gsap-daily"
                    key={item.date || index}
                  >
                    <span className="weather-daily-day">
                      {item.day}
                    </span>

                    <div className="weather-daily-icon">
                      <WeatherIcon
                        code={item.code}
                        size={23}
                        isDay={true}
                        accentColor={getWeatherAccent(item.code, true)}
                      />

                      <small>
                        {getWeatherDescription(item.code)}
                      </small>
                    </div>

                    <div className="weather-daily-range">
                      <span>{item.min ?? "--"}°</span>

                      <div className="weather-temperature-track">
                        <div
                          className="weather-temperature-fill"
                          style={{
                            width:
                              item.max != null &&
                              item.min != null
                                ? `${Math.min(
                                    100,
                                    Math.max(
                                      12,
                                      ((Number(item.max) -
                                        Number(item.min)) /
                                        20) *
                                        100
                                    )
                                  )}%`
                                : "12%",
                          }}
                        />
                      </div>

                      <strong>
                        {item.max ?? "--"}°
                      </strong>
                    </div>

                    <span className="weather-daily-rain">
                      <Droplets size={14} />
                      {item.rainProbability ?? 0}%
                    </span>
                  </div>
                ))}
              </div>
            </section>

            {/* WEATHER RISK MONITOR */}

            <article className="command-panel gsap-reveal">
              <PanelHeading
                icon={ShieldCheck}
                title="Weather Risk Monitor"
                description="Configured threshold indicators"
              />

              <div className="command-risk-list">
                {riskItems.map((item, index) => (
                  <div
                    className={`command-risk-item risk-${item.level} gsap-risk`}
                    key={`${item.title}-${index}`}
                  >
                    <span className="command-risk-icon">
                      {item.level === "normal" ? (
                        <ShieldCheck size={18} />
                      ) : (
                        <AlertTriangle size={18} />
                      )}
                    </span>

                    <div>
                      <strong>{item.title}</strong>
                      <p>{item.description}</p>
                    </div>

                    <span className="command-risk-level">
                      {item.level.toUpperCase()}
                    </span>
                  </div>
                ))}
              </div>

              <div className="command-risk-disclaimer">
                These indicators are informational only. They are not
                official IMD alerts or flood warnings.
              </div>
            </article>
          </section>

          {/* FOOTER */}

          <footer className="command-footer gsap-footer">
            <div>
              <Activity size={16} />
              SANKAT-MITRA WEATHER OPERATIONS
            </div>

            <span>
              {latitude.toFixed(4)}, {longitude.toFixed(4)}
            </span>

            <span>
              Forecast source: Open-Meteo
            </span>
          </footer>

        </div>
      </main>
    </>
  );
}