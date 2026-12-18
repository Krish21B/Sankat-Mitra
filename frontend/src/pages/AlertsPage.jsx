
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Link } from "react-router-dom";

import {
  Activity,
  AlertTriangle,
  Bell,
  CloudRain,
  CloudSun,
  LocateFixed,
  MapPin,
  RefreshCw,
  Search,
  Satellite,
  ShieldCheck,
  ThermometerSun,
  Wind,
  Droplets,
  Clock,
  ExternalLink,
  X,
  Languages,
} from "lucide-react";

import TopNavigation from "../components/TopNavigation";
import { useTheme } from "../context/ThemeContext";

// =====================================================
// API CONFIGURATION
// =====================================================

const API_BASE = (
  import.meta.env.VITE_API_BASE_URL || ""
).replace(/\/$/, "");

const CATEGORIES = [
  "All",
  "Flood",
  "Cyclone",
  "Earthquake",
  "Heavy Rain",
  "Landslide",
  "Drought",
  "Heatwave",
  "Wildfire",
  "Avalanche",
  "Cold Wave",
  "Fog",
  "Heavy Snow",
  "Thunderstorm",
  "Tsunami",
  "Other",
];

// =====================================================
// SUPPORTED TRANSLATION LANGUAGES
// =====================================================

const SUPPORTED_LANGUAGE_NAMES = {
  en: "English",
  as: "Assamese",
  bn: "Bengali",
  brx: "Bodo",
  doi: "Dogri",
  gu: "Gujarati",
  hi: "Hindi",
  kn: "Kannada",
  ks: "Kashmiri",
  kok: "Konkani",
  mai: "Maithili",
  ml: "Malayalam",
  mni: "Manipuri",
  mr: "Marathi",
  ne: "Nepali",
  or: "Odia",
  pa: "Punjabi",
  sa: "Sanskrit",
  sat: "Santali",
  sd: "Sindhi",
  ta: "Tamil",
  te: "Telugu",
  ur: "Urdu",
};

const INDIA_LOCATION = {
  name: "India",
  displayName: "All India",
  scope: "country",
};

const CATEGORY_ICONS = {
  Flood: CloudRain,
  Cyclone: Wind,
  Earthquake: Activity,
  "Heavy Rain": CloudRain,
  Landslide: AlertTriangle,
  Drought: ThermometerSun,
  Heatwave: ThermometerSun,
  Wildfire: AlertTriangle,
  Avalanche: AlertTriangle,
  "Cold Wave": CloudSun,
  Fog: CloudSun,
  "Heavy Snow": CloudRain,
  Thunderstorm: CloudRain,
  Tsunami: CloudRain,
};

// =====================================================
// HELPERS
// =====================================================

async function apiRequest(url) {
  const response = await fetch(url, {
    headers: {
      Accept: "application/json",
    },
  });

  if (!response.ok) {
    let message = `Request failed: HTTP ${response.status}`;

    try {
      const data = await response.json();
      const detail = data.detail;

      if (typeof detail === "string") {
        message = detail;
      } else if (detail?.message) {
        message = detail.message;
      } else if (detail?.error) {
        message = detail.error;
      }
    } catch {
      // Keep the original HTTP error.
    }

    throw new Error(message);
  }

  return response;
}

function formatDate(value) {
  if (!value) return "Date unavailable";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Date unavailable";
  }

  return date.toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function categoryColor(category) {
  const colors = {
    Flood: "text-blue-300 bg-blue-500/10 border-blue-500/30",
    Cyclone: "text-purple-300 bg-purple-500/10 border-purple-500/30",
    Earthquake: "text-red-300 bg-red-500/10 border-red-500/30",
    "Heavy Rain": "text-sky-300 bg-sky-500/10 border-sky-500/30",
    Landslide: "text-orange-300 bg-orange-500/10 border-orange-500/30",
    Drought: "text-yellow-300 bg-yellow-500/10 border-yellow-500/30",
    Heatwave: "text-orange-300 bg-orange-500/10 border-orange-500/30",
    Wildfire: "text-red-300 bg-red-500/10 border-red-500/30",
  };

  return (
    colors[category] ||
    "text-slate-300 bg-slate-500/10 border-slate-500/30"
  );
}

function buildLocationParams(location) {
  const params = new URLSearchParams();

  const isCountryWide =
    !location ||
    location.scope === "country" ||
    location.name === "India";

  if (!isCountryWide && location.name) {
    params.set("location", location.name);
  }

  return params;
}

function getAlertArray(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.alerts)) return data.alerts;
  if (Array.isArray(data?.data)) return data.data;

  return [];
}

// =====================================================
// ALERT TRANSLATION ID
// =====================================================

function getAlertTranslationId(alert, index) {
  if (alert.source_record_id) {
    return `${alert.publisher || "source"}-${alert.source_record_id}`;
  }

  return (
    alert.id ||
    `${alert.publisher || "alert"}-${alert.published_at || "undated"}-${index}`
  );
}

// =====================================================
// PAGE THEME STYLES
// =====================================================

function AlertsThemeStyles() {
  return (
    <style>{`
      .alerts-page {
        position: relative;
        width: 100%;
        max-width: 100%;
        min-width: 0;
        background: var(--app-bg, #07111b);
        color: var(--app-text, #f8fafc);
        overflow-x: clip;
        transition:
          background-color 300ms ease,
          color 300ms ease;
      }

      .alerts-page *,
      .alerts-page *::before,
      .alerts-page *::after {
        box-sizing: border-box;
      }

      .alerts-page[data-theme="light"] {
        background: #f4f7fb;
        color: #172033;
      }

      .alerts-page[data-theme="light"] [class*="bg-[#111f2e]"] {
        background-color: #ffffff !important;
      }

      .alerts-page[data-theme="light"] [class*="bg-[#0b1723]"] {
        background-color: #f1f5f9 !important;
      }

      .alerts-page[data-theme="light"] [class*="bg-[#07111b]"] {
        background-color: #eaf0f7 !important;
      }

      .alerts-page[data-theme="light"] [class~="border-slate-800"],
      .alerts-page[data-theme="light"] [class~="border-slate-700"] {
        border-color: #dbe3ee !important;
      }

      .alerts-page[data-theme="light"] [class~="hover:border-slate-600"]:hover,
      .alerts-page[data-theme="light"] [class~="hover:border-slate-500"]:hover {
        border-color: #94a3b8 !important;
      }

      .alerts-page[data-theme="light"] [class~="text-white"]:not(button) {
        color: #172033 !important;
      }

      .alerts-page[data-theme="light"] button.text-white {
        color: #172033 !important;
      }

      .alerts-page[data-theme="light"] button.bg-red-600,
      .alerts-page[data-theme="light"] button[class*="bg-red-600"] {
        color: #ffffff !important;
      }

      .alerts-page[data-theme="light"] [class~="text-slate-300"] {
        color: #475569 !important;
      }

      .alerts-page[data-theme="light"] [class~="text-slate-400"] {
        color: #64748b !important;
      }

      .alerts-page[data-theme="light"] [class~="text-slate-500"] {
        color: #64748b !important;
      }

      .alerts-page[data-theme="light"] input {
        color: #172033;
      }

      .alerts-page[data-theme="light"] input::placeholder {
        color: #94a3b8;
      }

      .alerts-page[data-theme="light"] [class~="hover:bg-slate-800"]:hover {
        background-color: #e2e8f0 !important;
      }

      .alerts-page[data-theme="light"] .text-red-300,
      .alerts-page[data-theme="light"] .text-blue-300,
      .alerts-page[data-theme="light"] .text-sky-300,
      .alerts-page[data-theme="light"] .text-purple-300,
      .alerts-page[data-theme="light"] .text-orange-300,
      .alerts-page[data-theme="light"] .text-yellow-300,
      .alerts-page[data-theme="light"] .text-emerald-300,
      .alerts-page[data-theme="light"] .text-amber-300,
      .alerts-page[data-theme="light"] .text-cyan-300 {
        color: inherit;
      }

      .alerts-page[data-theme="light"] [class*="border-dashed"] {
        border-color: #cbd5e1 !important;
      }

      .alerts-page,
      .alerts-page section,
      .alerts-page article,
      .alerts-page aside,
      .alerts-page footer {
        transition:
          background-color 300ms ease,
          border-color 300ms ease,
          color 300ms ease;
      }

      /* MOBILE LAYOUT FIXES */

      @media (max-width: 640px) {
        .alerts-page {
          width: 100%;
          max-width: 100%;
          min-width: 0;
          overflow-x: clip;
        }

        .alerts-page main {
          width: 100%;
          max-width: 100%;
          min-width: 0;
          padding-left: 12px;
          padding-right: 12px;
          padding-top: 16px;
        }

        .alerts-page main > *,
        .alerts-page .grid,
        .alerts-page aside,
        .alerts-page section,
        .alerts-page article {
          min-width: 0;
          max-width: 100%;
        }

        .alerts-page h1,
        .alerts-page h2,
        .alerts-page h3,
        .alerts-page p,
        .alerts-page span {
          overflow-wrap: anywhere;
        }

        .alerts-page article {
          overflow: hidden;
        }

        .alerts-page input {
          width: 100%;
          min-width: 0;
          max-width: 100%;
        }

        .alerts-page button {
          max-width: 100%;
        }

        .alerts-page img {
          max-width: 100%;
        }

        .alerts-page .mobile-wrap {
          min-width: 0;
          overflow-wrap: anywhere;
        }

        .alerts-page .mobile-metadata {
          min-width: 0;
          max-width: 100%;
          overflow-wrap: anywhere;
        }

        .alerts-page .category-filter {
          width: 100%;
          max-width: 100%;
          min-width: 0;
          overflow-x: auto;
          overscroll-behavior-x: contain;
          -webkit-overflow-scrolling: touch;
        }

        .alerts-page .min-w-0 {
          min-width: 0;
        }
      }

      @media (max-width: 380px) {
        .alerts-page main {
          padding-left: 10px;
          padding-right: 10px;
        }

        .alerts-page .mobile-compact {
          padding: 10px;
        }
      }
    `}</style>
  );
}

// =====================================================
// SMALL COMPONENTS
// =====================================================

function StatCard({ title, value, subtitle, Icon }) {
  return (
    <div className="mobile-compact min-w-0 rounded-xl border border-slate-800 bg-[#111f2e] p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="min-w-0 text-xs text-slate-400">{title}</p>
        <Icon size={19} className="shrink-0 text-red-400" />
      </div>

      <p className="mt-3 break-words text-2xl font-bold text-white">
        {value}
      </p>

      <p className="mt-1 break-words text-[10px] text-slate-500">
        {subtitle}
      </p>
    </div>
  );
}

// =====================================================
// ALERT CARD
// =====================================================

function AlertCard({ alert, translation, targetLanguage }) {
  const category = alert.category || "Other";
  const Icon = CATEGORY_ICONS[category] || AlertTriangle;

  const severity = String(alert.severity || "UNKNOWN").toUpperCase();
  const status = String(alert.alert_status || "unknown").toLowerCase();

  const isTranslated =
    targetLanguage !== "original" &&
    translation?.translation_status === "success" &&
    translation?.target_language === targetLanguage;

  const displayTitle = isTranslated
    ? translation.translated_title
    : alert.title;

  const displaySummary = isTranslated
    ? translation.translated_summary
    : alert.summary;

  const severityStyle = {
    ALERT: "border-red-500/30 bg-red-500/10 text-red-300",
    WARNING: "border-red-500/30 bg-red-500/10 text-red-300",
    WATCH: "border-amber-500/30 bg-amber-500/10 text-amber-300",
    LOW: "border-slate-500/30 bg-slate-500/10 text-slate-300",
    MEDIUM: "border-orange-500/30 bg-orange-500/10 text-orange-300",
  };

  const statusStyle = {
    active: "border-red-500/30 bg-red-500/10 text-red-300",
    upcoming: "border-blue-500/30 bg-blue-500/10 text-blue-300",
    expired: "border-slate-500/30 bg-slate-500/10 text-slate-400",
    unknown: "border-slate-500/30 bg-slate-500/10 text-slate-400",
  };

  return (
    <article className="mobile-compact min-w-0 overflow-hidden rounded-xl border border-slate-800 bg-[#111f2e] p-4 transition hover:border-slate-600">
      <div className="flex min-w-0 items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-500/10">
          <Icon size={20} className="text-red-400" />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`rounded-full border px-2 py-1 text-[10px] ${categoryColor(category)}`}
            >
              {category}
            </span>

            {alert.verified === true && (
              <span className="flex items-center gap-1 text-[10px] text-emerald-400">
                <ShieldCheck size={12} />
                Verified source
              </span>
            )}
          </div>

          <h3 className="mobile-wrap mt-3 break-words text-sm font-semibold leading-relaxed text-white">
            {displayTitle || "Official disaster alert"}
          </h3>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span
              className={`rounded-full border px-2 py-1 text-[10px] ${
                severityStyle[severity] ||
                "border-slate-700 bg-slate-500/10 text-slate-300"
              }`}
            >
              Severity: {severity}
            </span>

            <span
              className={`rounded-full border px-2 py-1 text-[10px] ${
                statusStyle[status] || statusStyle.unknown
              }`}
            >
              {status === "unknown"
                ? "Status unknown"
                : status.charAt(0).toUpperCase() + status.slice(1)}
            </span>

            <span
              className={`rounded-full border px-2 py-1 text-[10px] ${
                alert.disseminated === true
                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                  : alert.disseminated === false
                    ? "border-amber-500/30 bg-amber-500/10 text-amber-300"
                    : "border-slate-700 bg-slate-500/10 text-slate-400"
              }`}
            >
              {alert.disseminated === true
                ? "Disseminated"
                : alert.disseminated === false
                  ? "Not disseminated"
                  : "Dissemination unknown"}
            </span>
          </div>

          <p className="mobile-wrap mt-3 break-words text-xs leading-relaxed text-slate-400">
            {displaySummary || "No additional description available."}
          </p>

          {isTranslated && (
            <div className="mt-3 flex items-center gap-2 text-[10px] font-semibold text-emerald-400">
              <Languages size={13} />
              Translated into{" "}
              {translation.language_name ||
                SUPPORTED_LANGUAGE_NAMES[targetLanguage] ||
                targetLanguage}
            </div>
          )}

          <div className="mobile-metadata mt-4 flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2 text-[10px] text-slate-500">
            <span className="flex min-w-0 items-center gap-1 break-words">
              <Bell size={12} className="shrink-0" />
              <span className="break-words">
                {alert.publisher || "Official source"}
              </span>
            </span>

            {alert.location && (
              <span className="flex min-w-0 items-center gap-1 break-words">
                <MapPin size={12} className="shrink-0" />
                <span className="break-words">{alert.location}</span>
              </span>
            )}

            <span className="flex min-w-0 items-center gap-1 break-words">
              <Clock size={12} className="shrink-0" />
              <span className="break-words">
                Published: {formatDate(alert.published_at)}
              </span>
            </span>
          </div>

          {(alert.effective_start_time || alert.effective_end_time) && (
            <div className="mt-3 min-w-0 rounded-lg border border-slate-800 bg-[#0b1723] p-3">
              <p className="mb-2 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                Official effective period
              </p>

              <p className="break-words text-[10px] text-slate-300">
                Starts: {formatDate(alert.effective_start_time)}
              </p>

              <p className="mt-1 break-words text-[10px] text-slate-300">
                Ends: {formatDate(alert.effective_end_time)}
              </p>
            </div>
          )}

          {alert.source_url && (
            <a
              href={alert.source_url}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex max-w-full items-center gap-1 text-xs font-semibold text-blue-400 hover:text-blue-300"
            >
              <span className="break-words">Open official source website</span>
              <ExternalLink size={12} className="shrink-0" />
            </a>
          )}
        </div>
      </div>
    </article>
  );
}

// =====================================================
// WEATHER COMPONENT
// =====================================================

function WeatherCard({ weather, loading, error }) {
  if (loading) {
    return (
      <div className="rounded-xl border border-slate-800 bg-[#111f2e] p-5 text-sm text-slate-400">
        Loading weather forecast...
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-slate-800 bg-[#111f2e] p-5 text-xs text-amber-300">
        Weather unavailable: {error}
      </div>
    );
  }

  if (!weather?.current) {
    return (
      <div className="rounded-xl border border-slate-800 bg-[#111f2e] p-5 text-xs text-slate-400">
        Select a location to load its weather forecast.
      </div>
    );
  }

  const current = weather.current;

  const metrics = [
    {
      label: "Temperature",
      value:
        current.temperature_2m != null
          ? `${current.temperature_2m}°C`
          : "—",
      Icon: ThermometerSun,
    },
    {
      label: "Humidity",
      value:
        current.relative_humidity_2m != null
          ? `${current.relative_humidity_2m}%`
          : "—",
      Icon: Droplets,
    },
    {
      label: "Rainfall",
      value:
        current.precipitation != null
          ? `${current.precipitation} mm`
          : "—",
      Icon: CloudRain,
    },
    {
      label: "Wind speed",
      value:
        current.wind_speed_10m != null
          ? `${current.wind_speed_10m} km/h`
          : "—",
      Icon: Wind,
    },
  ];

  return (
    <section className="min-w-0 rounded-xl border border-slate-800 bg-[#111f2e] p-4">
      <div className="mb-4 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h2 className="text-sm font-bold text-white">
            Current Weather
          </h2>

          <p className="mt-1 text-[10px] text-slate-500">
            Open-Meteo forecast
          </p>
        </div>

        <CloudSun size={23} className="shrink-0 text-blue-400" />
      </div>

      <div className="grid grid-cols-2 gap-3">
        {metrics.map(({ label, value, Icon }) => (
          <div
            key={label}
            className="min-w-0 rounded-lg bg-[#0b1723] p-3"
          >
            <Icon size={17} className="text-blue-400" />

            <p className="mt-2 break-words text-[10px] text-slate-500">
              {label}
            </p>

            <p className="mt-1 break-words text-sm font-bold text-white">
              {value}
            </p>
          </div>
        ))}
      </div>

      {weather.daily?.time?.length > 0 && (
        <div className="mt-5 min-w-0">
          <h3 className="mb-3 text-xs font-semibold text-white">
            Seven-day forecast
          </h3>

          <div className="space-y-2">
            {weather.daily.time.map((day, index) => (
              <div
                key={day}
                className="grid min-w-0 grid-cols-2 items-center gap-x-2 gap-y-1 rounded-lg bg-[#0b1723] px-3 py-2 text-xs sm:grid-cols-[minmax(0,1fr)_auto_auto]"
              >
                <span className="min-w-0 break-words text-slate-400">
                  {new Date(`${day}T00:00:00`).toLocaleDateString(
                    "en-IN",
                    {
                      weekday: "short",
                      day: "numeric",
                    }
                  )}
                </span>

                <span className="min-w-0 break-words text-right text-white sm:text-left">
                  {weather.daily.temperature_2m_min?.[index] ?? "—"}
                  {" / "}
                  {weather.daily.temperature_2m_max?.[index] ?? "—"}°C
                </span>

                <span className="col-span-2 break-words text-blue-300 sm:col-span-1 sm:text-right">
                  {weather.daily.precipitation_probability_max?.[index] != null
                    ? `${weather.daily.precipitation_probability_max[index]}% rain`
                    : "—"}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

// =====================================================
// MAIN ALERT PAGE
// =====================================================

export default function AlertsPage() {
  const { theme } = useTheme();

  // LOCATION

  const [location, setLocation] = useState(INDIA_LOCATION);
  const [searchInput, setSearchInput] = useState("");
  const [locationError, setLocationError] = useState("");
  const [locating, setLocating] = useState(false);

  const isIndiaWide =
    location?.scope === "country" || location?.name === "India";

  const monitoringLocation = isIndiaWide
    ? "All India"
    : location?.name || "All India";

  // ALERTS

  const [alerts, setAlerts] = useState([]);
  const [category, setCategory] = useState("All");
  const [summary, setSummary] = useState(null);
  const [sources, setSources] = useState([]);

  // ALERT TRANSLATION

  const [selectedLanguage, setSelectedLanguage] = useState("original");
  const [translatedAlerts, setTranslatedAlerts] = useState({});
  const [translationLoading, setTranslationLoading] = useState(false);
  const [translationError, setTranslationError] = useState("");
  const translationRunRef = useRef(0);

  // LOADING AND ERRORS

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [summaryError, setSummaryError] = useState("");

  // WEATHER

  const [weather, setWeather] = useState(null);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [weatherError, setWeatherError] = useState("");

  // SATELLITE

  const [satelliteError, setSatelliteError] = useState("");
  const [satelliteLoading, setSatelliteLoading] = useState(false);

  // ===================================================
  // ALERT API
  // ===================================================

  const fetchAlerts = useCallback(
    async (
      selectedLocation = INDIA_LOCATION,
      selectedCategory = "All",
      refresh = false
    ) => {
      const params = buildLocationParams(selectedLocation);

      if (selectedCategory !== "All") {
        params.set("category", selectedCategory);
      }

      params.set("limit", "100");

      if (refresh) {
        params.set("refresh", "true");
      }

      const query = params.toString();
      const url = `${API_BASE}/api/alerts?${query}`;

      const response = await apiRequest(url);
      const data = await response.json();

      setAlerts(getAlertArray(data));

      setSources(
        Array.isArray(data?.sources) ? data.sources : []
      );

      return data;
    },
    []
  );

  // ===================================================
  // SUMMARY API
  // ===================================================

  const fetchSummary = useCallback(async (selectedLocation = INDIA_LOCATION) => {
    const params = buildLocationParams(selectedLocation);
    const query = params.toString();

    const url = query
      ? `${API_BASE}/api/alerts/summary?${query}`
      : `${API_BASE}/api/alerts/summary`;

    const response = await apiRequest(url);
    const data = await response.json();

    setSummary(data);
    setSummaryError("");

    return data;
  }, []);

  // ===================================================
  // INITIAL INDIA DATA
  // ===================================================

  const loadInitialData = useCallback(async () => {
    setLoading(true);
    setError("");
    setSummaryError("");

    setLocation(INDIA_LOCATION);
    setCategory("All");

    const [alertResult, summaryResult] = await Promise.allSettled([
      fetchAlerts(INDIA_LOCATION, "All", false),
      fetchSummary(INDIA_LOCATION),
    ]);

    if (alertResult.status === "rejected") {
      setError(
        alertResult.reason?.message ||
          "Unable to load nationwide disaster alerts."
      );
    }

    if (summaryResult.status === "rejected") {
      setSummaryError(
        summaryResult.reason?.message ||
          "Nationwide alert summary is unavailable."
      );

      console.error(
        "India alert summary error:",
        summaryResult.reason
      );
    }

    setLoading(false);
  }, [fetchAlerts, fetchSummary]);

  useEffect(() => {
    loadInitialData();
  }, [loadInitialData]);

  // ===================================================
  // BULK ALERT TRANSLATION
  // ===================================================

  useEffect(() => {
    const runId = ++translationRunRef.current;

    if (selectedLanguage === "original" || alerts.length === 0) {
      setTranslatedAlerts({});
      setTranslationLoading(false);
      setTranslationError("");
      return;
    }

    let cancelled = false;

    async function translateAllAlerts() {
      setTranslationLoading(true);
      setTranslationError("");

      const translated = {};
      let failedCount = 0;
      let nextIndex = 0;

      // Limit simultaneous translation requests to avoid
      // overloading the translation service.

      const workerCount = Math.min(5, alerts.length);

      async function translationWorker() {
        while (nextIndex < alerts.length) {
          const index = nextIndex++;
          const alert = alerts[index];
          const articleId = getAlertTranslationId(alert, index);

          try {
            const response = await fetch(
              `${API_BASE}/api/alerts/news/translate`,
              {
                method: "POST",
                headers: {
                  Accept: "application/json",
                  "Content-Type": "application/json",
                },
                body: JSON.stringify({
                  article_id: articleId,
                  title: alert.title || "Official disaster alert",
                  summary: alert.summary || "",
                  target_language: selectedLanguage,
                }),
              }
            );

            if (!response.ok) {
              throw new Error(
                `Translation failed: HTTP ${response.status}`
              );
            }

            const data = await response.json();

            if (data.translation_status === "success") {
              translated[articleId] = data;
            } else {
              failedCount += 1;
            }
          } catch (err) {
            failedCount += 1;
            console.error(
              `Alert translation failed for ${articleId}:`,
              err
            );
          }
        }
      }

      await Promise.all(
        Array.from(
          { length: workerCount },
          () => translationWorker()
        )
      );

      if (cancelled || runId !== translationRunRef.current) {
        return;
      }

      setTranslatedAlerts(translated);

      setTranslationError(
        failedCount > 0
          ? `${failedCount} alert(s) could not be translated. Original text is retained for those alerts.`
          : ""
      );

      setTranslationLoading(false);
    }

    translateAllAlerts().catch((err) => {
      if (cancelled || runId !== translationRunRef.current) {
        return;
      }

      console.error("Bulk alert translation failed:", err);

      setTranslationError(
        err.message || "Unable to translate official alerts."
      );

      setTranslationLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [alerts, selectedLanguage]);

  // ===================================================
  // WEATHER API
  // ===================================================

  const fetchWeather = useCallback(async (selectedLocation) => {
    if (
      selectedLocation?.latitude == null ||
      selectedLocation?.longitude == null
    ) {
      setWeather(null);
      setWeatherError("");
      setWeatherLoading(false);
      return;
    }

    setWeatherLoading(true);
    setWeatherError("");
    setWeather(null);

    try {
      const params = new URLSearchParams({
        latitude: String(selectedLocation.latitude),
        longitude: String(selectedLocation.longitude),
      });

      const response = await apiRequest(
        `${API_BASE}/api/weather/forecast?${params.toString()}`
      );

      setWeather(await response.json());
    } catch (err) {
      setWeatherError(err.message || "Unable to load weather.");
    } finally {
      setWeatherLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchWeather(location);
  }, [location, fetchWeather]);

  // ===================================================
  // LOCATION SEARCH
  // ===================================================

  async function searchLocation(event) {
    event.preventDefault();

    const query = searchInput.trim();

    if (query.length < 2) {
      setLocationError("Enter a city, district or state name.");
      return;
    }

    setLocationError("");
    setLoading(true);
    setError("");
    setSummaryError("");

    try {
      const url = new URL(
        "https://nominatim.openstreetmap.org/search"
      );

      url.searchParams.set("q", query);
      url.searchParams.set("format", "jsonv2");
      url.searchParams.set("limit", "1");
      url.searchParams.set("countrycodes", "in");

      const response = await fetch(url.toString());

      if (!response.ok) {
        throw new Error("Location search service is unavailable.");
      }

      const results = await response.json();

      if (!results.length) {
        throw new Error("Location not found. Try another name.");
      }

      const place = results[0];

      const selectedLocation = {
        name: query,
        displayName: place.display_name,
        latitude: Number(place.lat),
        longitude: Number(place.lon),
        scope: "local",
      };

      setLocation(selectedLocation);

      const [alertResult, summaryResult] = await Promise.allSettled([
        fetchAlerts(selectedLocation, category, false),
        fetchSummary(selectedLocation),
      ]);

      if (alertResult.status === "rejected") {
        throw alertResult.reason;
      }

      if (summaryResult.status === "rejected") {
        setSummaryError(
          summaryResult.reason?.message ||
            "Location summary is unavailable."
        );
      }
    } catch (err) {
      setError(err.message || "Unable to search this location.");
      setAlerts([]);
    } finally {
      setLoading(false);
    }
  }

  // ===================================================
  // CURRENT LOCATION
  // ===================================================

  function useCurrentLocation() {
    if (!navigator.geolocation) {
      setLocationError(
        "Your browser does not support location detection."
      );
      return;
    }

    setLocating(true);
    setLocationError("");

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;

        try {
          const url = new URL(
            "https://nominatim.openstreetmap.org/reverse"
          );

          url.searchParams.set("lat", String(latitude));
          url.searchParams.set("lon", String(longitude));
          url.searchParams.set("format", "jsonv2");

          const response = await fetch(url.toString());

          if (!response.ok) {
            throw new Error("Unable to identify your location.");
          }

          const result = await response.json();
          const address = result.address || {};

          const name =
            address.city ||
            address.town ||
            address.village ||
            address.county ||
            address.state ||
            "Current location";

          const selectedLocation = {
            name,
            displayName: result.display_name || name,
            latitude,
            longitude,
            scope: "local",
          };

          setLocation(selectedLocation);
          setSearchInput(name);
          setLoading(true);
          setError("");
          setSummaryError("");

          const [alertResult, summaryResult] = await Promise.allSettled([
            fetchAlerts(selectedLocation, category, false),
            fetchSummary(selectedLocation),
          ]);

          if (alertResult.status === "rejected") {
            throw alertResult.reason;
          }

          if (summaryResult.status === "rejected") {
            setSummaryError(
              summaryResult.reason?.message ||
                "Location summary is unavailable."
            );
          }
        } catch (err) {
          setError(
            err.message || "Unable to load current-location alerts."
          );
        } finally {
          setLoading(false);
          setLocating(false);
        }
      },
      () => {
        setLocationError(
          "Location permission denied or unavailable. Allow browser location access."
        );

        setLocating(false);
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 60000,
      }
    );
  }

  // ===================================================
  // CATEGORY FILTER
  // ===================================================

  async function changeCategory(nextCategory) {
    setCategory(nextCategory);
    setLoading(true);
    setError("");

    try {
      await fetchAlerts(location, nextCategory, false);
    } catch (err) {
      setError(err.message || "Unable to filter alerts.");
      setAlerts([]);
    } finally {
      setLoading(false);
    }
  }

  // ===================================================
  // REFRESH
  // ===================================================

  async function refreshData() {
    setRefreshing(true);
    setLoading(true);
    setError("");
    setSummaryError("");

    const [alertResult, summaryResult] = await Promise.allSettled([
      fetchAlerts(location, category, true),
      fetchSummary(location),
    ]);

    if (alertResult.status === "rejected") {
      setError(
        alertResult.reason?.message || "Unable to refresh alerts."
      );
    }

    if (summaryResult.status === "rejected") {
      setSummaryError(
        summaryResult.reason?.message || "Unable to refresh summary."
      );
    }

    setRefreshing(false);
    setLoading(false);
  }

  // ===================================================
  // RETURN TO ALL INDIA
  // ===================================================

  async function clearLocation() {
    setLocation(INDIA_LOCATION);
    setSearchInput("");
    setLocationError("");
    setCategory("All");
    setLoading(true);
    setError("");
    setSummaryError("");

    const [alertResult, summaryResult] = await Promise.allSettled([
      fetchAlerts(INDIA_LOCATION, "All", true),
      fetchSummary(INDIA_LOCATION),
    ]);

    if (alertResult.status === "rejected") {
      setError(
        alertResult.reason?.message ||
          "Unable to load nationwide alerts."
      );
    }

    if (summaryResult.status === "rejected") {
      setSummaryError(
        summaryResult.reason?.message ||
          "Unable to load nationwide summary."
      );
    }

    setLoading(false);
  }

  // ===================================================
  // SATELLITE IMAGE URL
  // ===================================================

  const satelliteUrl = useMemo(() => {
    if (
      isIndiaWide ||
      location?.latitude == null ||
      location?.longitude == null
    ) {
      return null;
    }

    const lat = location.latitude;
    const lon = location.longitude;

    const params = new URLSearchParams({
      west: String(lon - 0.2),
      south: String(lat - 0.2),
      east: String(lon + 0.2),
      north: String(lat + 0.2),
      width: "768",
      height: "768",
    });

    return `${API_BASE}/api/satellite/image?${params.toString()}`;
  }, [location, isIndiaWide]);

  useEffect(() => {
    setSatelliteError("");
    setSatelliteLoading(Boolean(satelliteUrl));
  }, [satelliteUrl]);

  // ===================================================
  // SOURCE COUNTS
  // ===================================================

  const availableSources = sources.filter(
    (source) => source.status === "success"
  ).length;

  const unavailableSources = sources.filter(
    (source) => source.status === "unavailable"
  ).length;

  // ===================================================
  // RENDER
  // =====================================================

  return (
    <>
      <TopNavigation />

      <div
        className="alerts-page min-h-screen w-full"
        data-theme={theme}
      >
        <AlertsThemeStyles />

        <main className="mx-auto w-full max-w-[1800px] min-w-0 px-3 py-5 sm:px-5 lg:px-8">

          {/* HEADER */}

          <div className="mb-6 flex min-w-0 flex-col justify-between gap-4 md:flex-row md:items-center">
            <div className="min-w-0">
              <div className="mb-2 flex flex-wrap items-center gap-2 text-[10px] font-semibold uppercase tracking-widest text-red-400">
                <ShieldCheck size={14} className="shrink-0" />
                Disaster monitoring system
              </div>

              <h1 className="break-words text-2xl font-extrabold sm:text-3xl">
                Disaster Alerts & Monitoring
              </h1>

              <p className="mt-2 max-w-2xl text-xs leading-relaxed text-slate-400 sm:text-sm">
                Monitor official disaster alerts, weather forecasts and satellite observations across India.
              </p>
            </div>

            <button
              onClick={refreshData}
              disabled={refreshing || loading}
              className="flex w-full shrink-0 items-center justify-center gap-2 rounded-lg border border-slate-700 bg-[#111f2e] px-4 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50 sm:w-auto"
            >
              <RefreshCw
                size={15}
                className={refreshing ? "animate-spin" : ""}
              />
              {refreshing ? "Refreshing..." : "Refresh data"}
            </button>
          </div>

          {/* LOCATION SEARCH */}

          <section className="mb-6 min-w-0 rounded-xl border border-slate-800 bg-[#111f2e] p-4">
            <div className="mb-3 flex min-w-0 flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div className="min-w-0">
                <h2 className="text-sm font-bold text-white">
                  Monitoring location
                </h2>

                <p className="mt-1 text-[10px] text-slate-500">
                  The default view covers all India.
                </p>
              </div>

              <span className="flex max-w-full min-w-0 items-center gap-1 self-start break-words rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-[10px] text-emerald-300 sm:self-center">
                <MapPin size={12} className="shrink-0" />
                <span className="break-words">{monitoringLocation}</span>
              </span>
            </div>

            <form
              onSubmit={searchLocation}
              className="flex min-w-0 flex-col gap-2 sm:flex-row sm:flex-wrap"
            >
              <div className="relative min-w-0 flex-1">
                <Search
                  size={17}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
                />

                <input
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  placeholder="Search city, district or state..."
                  className="h-11 w-full min-w-0 rounded-lg border border-slate-700 bg-[#0b1723] pl-10 pr-3 text-sm text-white outline-none placeholder:text-slate-500 focus:border-red-500"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="flex h-11 w-full shrink-0 items-center justify-center gap-2 rounded-lg bg-red-600 px-5 text-xs font-bold text-white hover:bg-red-700 disabled:opacity-50 sm:w-auto"
              >
                <Search size={15} />
                Search
              </button>

              <button
                type="button"
                onClick={useCurrentLocation}
                disabled={locating}
                className="flex h-11 w-full shrink-0 items-center justify-center gap-2 rounded-lg border border-slate-700 bg-[#0b1723] px-4 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50 sm:w-auto"
              >
                <LocateFixed size={15} />
                {locating ? "Locating..." : "My location"}
              </button>

              {!isIndiaWide && (
                <button
                  type="button"
                  onClick={clearLocation}
                  className="flex h-11 w-full shrink-0 items-center justify-center gap-2 rounded-lg border border-slate-700 px-3 text-xs text-slate-300 hover:bg-slate-800 sm:w-auto"
                >
                  <X size={15} />
                  All India
                </button>
              )}
            </form>

            {locationError && (
              <p className="mt-3 break-words text-xs text-red-300">
                {locationError}
              </p>
            )}

            {location?.displayName && (
              <p className="mt-2 break-words text-[10px] text-slate-500">
                Selected area: {location.displayName}
              </p>
            )}
          </section>

          {/* SUMMARY */}

          <section className="mb-6 grid min-w-0 grid-cols-2 gap-3 xl:grid-cols-4">
            <StatCard
              title="Official alerts"
              value={summary?.total_alerts ?? alerts.length}
              subtitle="Alert records returned by API"
              Icon={Bell}
            />

            <StatCard
              title="Available sources"
              value={summary?.available_sources ?? availableSources}
              subtitle="Sources reporting success"
              Icon={ShieldCheck}
            />

            <StatCard
              title="Unavailable sources"
              value={summary?.unavailable_sources ?? unavailableSources}
              subtitle="Source connection issues"
              Icon={AlertTriangle}
            />

            <StatCard
              title="Monitoring area"
              value={isIndiaWide ? "India" : "Local"}
              subtitle={monitoringLocation}
              Icon={MapPin}
            />
          </section>

          {/* MAIN GRID */}

          <div className="grid min-w-0 grid-cols-1 gap-5 xl:grid-cols-3">

            {/* LEFT COLUMN: ALERTS + SATELLITE */}

            <div className="min-w-0 space-y-5 xl:col-span-2">

              {/* OFFICIAL ALERTS */}

              <section className="min-w-0 overflow-hidden rounded-xl border border-slate-800 bg-[#0b1723] p-3 sm:p-5">
                <div className="mb-4 flex min-w-0 flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div className="min-w-0">
                    <h2 className="text-base font-bold text-white">
                      Official Disaster Alerts
                    </h2>

                    <p className="mt-1 break-words text-[10px] text-slate-500">
                      {monitoringLocation} · Official alert API
                    </p>
                  </div>

                  <span className="shrink-0 self-start rounded-full border border-slate-700 px-3 py-1 text-[10px] text-slate-400 sm:self-center">
                    {alerts.length} results
                  </span>
                </div>

                {/* BULK TRANSLATION SELECTOR */}

                <div className="mb-4 flex min-w-0 flex-wrap items-center gap-3">
                  <label
                    htmlFor="alerts-language"
                    className="text-xs font-semibold text-slate-300"
                  >
                    Translate all alerts:
                  </label>

                  <select
                    id="alerts-language"
                    value={selectedLanguage}
                    disabled={loading}
                    onChange={(event) =>
                      setSelectedLanguage(event.target.value)
                    }
                    className="max-w-full rounded-lg border border-slate-700 bg-[#111f2e] px-3 py-2 text-xs text-white outline-none transition focus:border-red-500 disabled:opacity-50"
                  >
                    <option value="original">Original language</option>

                    {Object.entries(SUPPORTED_LANGUAGE_NAMES).map(
                      ([code, name]) => (
                        <option key={code} value={code}>
                          {name}
                        </option>
                      )
                    )}
                  </select>

                  {translationLoading && (
                    <span className="flex items-center gap-2 text-[10px] text-blue-300">
                      <RefreshCw
                        size={13}
                        className="animate-spin"
                      />
                      Translating all alerts...
                    </span>
                  )}
                </div>

                {translationError && (
                  <div className="mb-4 rounded-lg border border-amber-500/20 bg-amber-500/5 p-3 text-[10px] leading-relaxed text-amber-300">
                    {translationError}
                  </div>
                )}

                {/* CATEGORY FILTER */}

                <div className="category-filter mb-4 -mx-1 flex min-w-0 gap-2 overflow-x-auto px-1 pb-3 [scrollbar-width:thin]">
                  {CATEGORIES.map((item) => (
                    <button
                      key={item}
                      onClick={() => changeCategory(item)}
                      disabled={loading}
                      className={`shrink-0 whitespace-nowrap rounded-lg border px-3 py-2 text-[10px] font-semibold transition ${
                        category === item
                          ? "border-red-500 bg-red-600 text-white"
                          : "border-slate-700 bg-[#111f2e] text-slate-400 hover:border-slate-500"
                      } disabled:opacity-50`}
                    >
                      {item}
                    </button>
                  ))}
                </div>

                {error && (
                  <div className="mb-4 min-w-0 break-words rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-300">
                    <p className="font-semibold">
                      Backend connection or data error
                    </p>

                    <p className="mt-1">{error}</p>

                    <p className="mt-2 break-all text-[10px] text-red-200/70">
                      API address: {API_BASE}
                    </p>
                  </div>
                )}

                {summaryError && (
                  <div className="mb-4 break-words rounded-lg border border-amber-500/20 bg-amber-500/5 p-3 text-xs text-amber-300">
                    Alert summary unavailable: {summaryError}
                  </div>
                )}

                {loading ? (
                  <div className="py-12 text-center text-sm text-slate-400">
                    Loading official alerts...
                  </div>
                ) : alerts.length > 0 ? (
                  <div className="min-w-0 space-y-3">
                    {alerts.map((alert, index) => {
                      const articleId = getAlertTranslationId(
                        alert,
                        index
                      );

                      return (
                        <AlertCard
                          key={articleId}
                          alert={alert}
                          translation={translatedAlerts[articleId]}
                          targetLanguage={selectedLanguage}
                        />
                      );
                    })}
                  </div>
                ) : (
                  <div className="rounded-xl border border-dashed border-slate-700 bg-[#111f2e]/60 px-4 py-12 text-center">
                    <ShieldCheck
                      size={30}
                      className="mx-auto text-slate-500"
                    />

                    <h3 className="mt-3 text-sm font-semibold text-white">
                      No official alerts found
                    </h3>

                    <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-slate-400">
                      No matching alerts were returned by the configured official sources. This does not guarantee that no hazard exists.
                    </p>
                  </div>
                )}
              </section>

              {/* SATELLITE OBSERVATION */}

              <section className="min-w-0 overflow-hidden rounded-xl border border-slate-800 bg-[#111f2e]">
                <div className="flex min-w-0 flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center">
                  <div className="min-w-0">
                    <h2 className="flex items-center gap-2 text-sm font-bold text-white">
                      <Satellite size={18} className="shrink-0 text-cyan-400" />
                      Satellite Observation
                    </h2>

                    <p className="mt-1 text-[10px] text-slate-500">
                      Copernicus Sentinel-2 imagery
                    </p>
                  </div>

                  <span className="max-w-full self-start rounded-full border border-cyan-500/20 bg-cyan-500/10 px-3 py-1 text-[10px] text-cyan-300 sm:self-center">
                    30-day search window
                  </span>
                </div>

                {satelliteUrl ? (
                  <div className="min-w-0 border-t border-slate-800">
                    <div className="relative min-h-[180px] bg-[#07111b] sm:min-h-[220px]">
                      {satelliteLoading && (
                        <div className="absolute inset-0 z-10 flex items-center justify-center text-xs text-slate-400">
                          Loading satellite imagery...
                        </div>
                      )}

                      <img
                        src={satelliteUrl}
                        alt={`Sentinel-2 imagery near ${monitoringLocation}`}
                        className="aspect-video w-full bg-[#07111b] object-contain"
                        onLoad={() => {
                          setSatelliteLoading(false);
                          setSatelliteError("");
                        }}
                        onError={() => {
                          setSatelliteLoading(false);
                          setSatelliteError(
                            "Satellite imagery could not be loaded. Check the backend satellite endpoint."
                          );
                        }}
                      />
                    </div>

                    {satelliteError && (
                      <p className="break-words p-4 text-xs text-amber-300">
                        {satelliteError}
                      </p>
                    )}

                    <p className="break-words p-3 text-[10px] leading-relaxed text-slate-500">
                      Requested imagery window: most recent 30 days. The image endpoint does not currently provide the actual acquisition timestamp. Cloud cover and image availability can affect the returned image.
                    </p>
                  </div>
                ) : (
                  <div className="border-t border-slate-800 px-4 py-12 text-center sm:px-5">
                    <Satellite
                      size={34}
                      className="mx-auto text-slate-500"
                    />

                    <h3 className="mt-3 text-sm font-semibold text-white">
                      Select a location for satellite imagery
                    </h3>

                    <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-slate-400">
                      Search an Indian city, district or state, or use your current location. An India-wide image is not requested because the satellite endpoint limits the area size.
                    </p>
                  </div>
                )}
              </section>
            </div>

            {/* RIGHT COLUMN: CATEGORIES AND WEATHER */}

            <aside className="min-w-0 space-y-5">

              {/* CATEGORY SUMMARY */}

              <section className="min-w-0 rounded-xl border border-slate-800 bg-[#111f2e] p-4">
                <h2 className="mb-4 text-sm font-bold text-white">
                  Alert categories
                </h2>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-2">
                  {CATEGORIES.filter((item) => item !== "All").map((item) => (
                    <div
                      key={item}
                      className="min-w-0 rounded-lg border border-slate-800 bg-[#0b1723] p-3"
                    >
                      <p className="break-words text-[10px] text-slate-400">
                        {item}
                      </p>

                      <p className="mt-2 text-lg font-bold text-white">
                        {summary?.category_counts?.[item] ?? 0}
                      </p>
                    </div>
                  ))}
                </div>
              </section>

              {/* WEATHER FORECAST */}

              <WeatherCard
                weather={weather}
                loading={weatherLoading}
                error={weatherError}
              />

              {/* WEATHER LINK */}

              <Link
                to="/weather"
                className="flex min-w-0 items-center justify-between gap-3 rounded-xl border border-slate-800 bg-[#111f2e] p-4 transition hover:border-slate-600"
              >
                <div className="min-w-0">
                  <p className="break-words text-sm font-semibold text-white">
                    Full Weather Forecast
                  </p>

                  <p className="mt-1 break-words text-[10px] text-slate-500">
                    Open detailed weather monitoring
                  </p>
                </div>

                <CloudSun size={22} className="shrink-0 text-blue-400" />
              </Link>

              {/* DATA SOURCES */}

              <section className="min-w-0 rounded-xl border border-slate-800 bg-[#111f2e] p-4">
                <h2 className="flex items-center gap-2 text-sm font-bold text-white">
                  <Activity size={17} className="shrink-0 text-emerald-400" />
                  Data source status
                </h2>

                <p className="mt-1 text-[10px] text-slate-500">
                  Status reported by the backend collector
                </p>

                <div className="mt-4 min-w-0 space-y-3">
                  {sources.length > 0 ? (
                    sources.map((source, index) => {
                      const sourceAvailable =
                        source.status === "success";

                      return (
                        <div
                          key={`${source.group || "source"}-${source.name || index}`}
                          className="flex min-w-0 items-center justify-between gap-3"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="break-words text-xs text-slate-300">
                              {source.name || "Unknown source"}
                            </p>

                            <p className="break-words text-[9px] text-slate-500">
                              {source.group === "official"
                                ? "Official source"
                                : source.group === "media"
                                  ? "Media source"
                                  : source.group || "Source"} ·{" "}
                              {source.article_count ?? 0} records
                            </p>
                          </div>

                          <span
                            className={`shrink-0 rounded-full px-2 py-1 text-[9px] ${
                              sourceAvailable
                                ? "bg-emerald-500/10 text-emerald-300"
                                : "bg-red-500/10 text-red-300"
                            }`}
                          >
                            {source.status || "unknown"}
                          </span>
                        </div>
                      );
                    })
                  ) : (
                    <p className="text-xs text-slate-500">
                      Source information is not available yet.
                    </p>
                  )}
                </div>
              </section>

              {/* IMPORTANT INFORMATION */}

              <section className="min-w-0 rounded-xl border border-amber-500/20 bg-amber-500/5 p-4">
                <h2 className="flex items-center gap-2 text-sm font-bold text-amber-300">
                  <AlertTriangle size={17} className="shrink-0" />
                  Important information
                </h2>

                <ul className="mt-3 space-y-3 break-words text-[11px] leading-relaxed text-slate-400">
                  <li>
                    • Official alerts and media reports are different. This page displays records returned by the official-alert API.
                  </li>

                  <li>
                    • Weather forecasts describe expected weather conditions. They are not automatically official disaster warnings.
                  </li>

                  <li>
                    • Satellite imagery shows observations within a requested time window, not future conditions.
                  </li>

                  <li>
                    • Location filtering currently uses text matching, not geographic distance.
                  </li>

                  <li>
                    • Flood ML predictions are excluded until the production flood predictor is validated.
                  </li>
                </ul>
              </section>
            </aside>
          </div>

          {/* FOOTER */}

          <footer className="mt-8 border-t border-slate-800 py-5 text-center text-[10px] text-slate-500">
            Sankat-Mitra · Disaster Monitoring & Early Warning Platform

            <p className="mt-1">
              Always follow instructions from official government and emergency authorities.
            </p>
          </footer>
        </main>
      </div>
    </>
  );
}
