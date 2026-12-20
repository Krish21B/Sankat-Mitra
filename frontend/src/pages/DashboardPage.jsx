
import {
  useEffect,
  useRef,
  useState,
  useCallback,
  useId,
} from "react";

import { Link } from "react-router-dom";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

import {
  Sun,
  Moon,
  Waves,
  ThermometerSun,
  Activity,
  Wind,
  House,
  Hospital,
  PhoneCall,
  MapPin,
  Map,
  CloudSun,
  Gauge,
  ArrowUpRight,
  Bot,
  Newspaper,
  Siren,
  ShieldCheck,
  RefreshCw,
  ExternalLink,
  Satellite,
  ChevronRight,
  Cloud,
  LocateFixed,
  CalendarDays,
  Radio,
  Languages,
} from "lucide-react";

import TopNavigation from "../components/TopNavigation";
import SatelliteImagePanel from "../components/SatelliteImagePanel";
import DashboardEarthCanvas from "../components/DashboardEarthCanvas";
import { useTheme } from "../context/ThemeContext";

gsap.registerPlugin(ScrollTrigger);

const API_BASE = (
  import.meta.env.VITE_API_BASE_URL || ""
).replace(/\/$/, "");


const SUPPORTED_TRANSLATION_LANGUAGES = {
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
  mni: "Manipuri (Meitei)",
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

function getDashboardTranslationKey(article, summary) {
  return [
    article.id || article.source_url || article.title || "",
    article.title || "",
    summary || "",
  ].join("::");
}

function useDashboardTranslation() {
  const [translationOpen, setTranslationOpen] = useState(false);
  const [selectedLanguage, setSelectedLanguage] = useState("original");
  const [translations, setTranslations] = useState({});
  const [translating, setTranslating] = useState(false);
  const [translationMessage, setTranslationMessage] = useState("");

  const translateArticles = async (
    articles,
    targetLanguage,
    getSummary
  ) => {
    if (!targetLanguage || targetLanguage === "original") {
      setSelectedLanguage("original");
      setTranslationMessage("");
      return;
    }

    if (!SUPPORTED_TRANSLATION_LANGUAGES[targetLanguage]) {
      setTranslationMessage("Unsupported translation language.");
      return;
    }

    if (!Array.isArray(articles) || articles.length === 0) {
      setTranslationMessage("No articles available to translate.");
      return;
    }

    setSelectedLanguage(targetLanguage);
    setTranslating(true);
    setTranslationMessage("");

    try {
      const results = await Promise.allSettled(
        articles.map(async (article) => {
          const originalTitle = article.title || "";
          const originalSummary = getSummary(article) || "";

          if (!originalTitle.trim()) {
            throw new Error("Article title is empty.");
          }

          const key = getDashboardTranslationKey(
            article,
            originalSummary
          );

          const response = await fetch(
            `${API_BASE}/api/alerts/news/translate`,
            {
              method: "POST",
              headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                article_id: String(
                  article.id ||
                  article.source_url ||
                  originalTitle
                ),
                title: originalTitle,
                summary: originalSummary,
                target_language: targetLanguage,
              }),
            }
          );

          if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));

            throw new Error(
              errorData.detail?.error ||
              errorData.detail ||
              `Translation failed (HTTP ${response.status}).`
            );
          }

          const data = await response.json();

          if (
            data.translation_status !== "success" ||
            typeof data.translated_title !== "string" ||
            !data.translated_title.trim() ||
            typeof data.translated_summary !== "string"
          ) {
            throw new Error("Invalid translation response.");
          }

          return {
            key,
            title: data.translated_title,
            summary: data.translated_summary,
            language: targetLanguage,
          };
        })
      );

      const successful = results
        .filter((result) => result.status === "fulfilled")
        .map((result) => result.value);

      const failed = results.length - successful.length;

      setTranslations((previous) => {
        const updated = { ...previous };

        successful.forEach((item) => {
          updated[item.key] = item;
        });

        return updated;
      });

      if (failed > 0) {
        setTranslationMessage(
          `${successful.length} translated, ${failed} failed. Original text is retained for failed articles.`
        );
      } else {
        setTranslationMessage(
          `Translated into ${SUPPORTED_TRANSLATION_LANGUAGES[targetLanguage]}.`
        );
      }
    } catch (error) {
      setTranslationMessage(
        error.message || "Translation failed."
      );
    } finally {
      setTranslating(false);
    }
  };

  const getTranslatedTitle = (article, summary) => {
    if (selectedLanguage === "original") {
      return article.title || "";
    }

    const key = getDashboardTranslationKey(article, summary);

    return translations[key]?.title || article.title || "";
  };

  const getTranslatedSummary = (article, summary) => {
    if (selectedLanguage === "original") {
      return summary || "";
    }

    const key = getDashboardTranslationKey(article, summary);

    return translations[key]?.summary || summary || "";
  };

  return {
    translationOpen,
    setTranslationOpen,
    selectedLanguage,
    translations,
    translating,
    translationMessage,
    translateArticles,
    getTranslatedTitle,
    getTranslatedSummary,
  };
}


// =====================================================
// DATE AND LOCATION HELPERS
// =====================================================

function getIndiaDate() {
  return new Intl.DateTimeFormat("en-IN", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(new Date());
}

function getIndiaHour() {
  return Number(
    new Intl.DateTimeFormat("en-IN", {
      hour: "2-digit",
      hourCycle: "h23",
      timeZone: "Asia/Kolkata",
    }).format(new Date())
  );
}

async function getReadableLocation(latitude, longitude) {
  const params = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    localityLanguage: "en",
  });

  const response = await fetch(
    `https://api.bigdatacloud.net/data/reverse-geocode-client?${params}`
  );

  if (!response.ok) {
    throw new Error("Unable to retrieve location name.");
  }

  const data = await response.json();

  const parts = [
    data.locality,
    data.city,
    data.principalSubdivision,
    data.countryName,
  ]
    .filter((item) => typeof item === "string" && item.trim())
    .map((item) => item.trim());

  return [...new Set(parts)].join(", ") || null;
}

// =====================================================
// DASHBOARD EARTH HERO
// =====================================================

function DashboardEarthHero({
  location,
  setLocation,
  setCoordinates,
  theme,
  onLocationDetected,
}) {
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState("");
  const isLight = theme === "light";
  const displayDate = getIndiaDate();

  const detectLocation = () => {
    if (!navigator.geolocation) {
      setLocationError(
        "Location is not supported by this browser."
      );
      return;
    }

    setLocating(true);
    setLocationError("");
    setLocation("Detecting your location...");

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        let readableLocation = null;

        setCoordinates({ latitude, longitude });
        setLocation("Finding your place name...");

        try {
          readableLocation = await getReadableLocation(
            latitude,
            longitude
          );

          if (!readableLocation) {
            throw new Error("Location name unavailable.");
          }

          setLocation(readableLocation);
        } catch (error) {
          console.error(error);
          setLocation("Location name unavailable");

          setLocationError(
            "Your GPS location was detected, but its place name could not be retrieved."
          );
        } finally {
          setLocating(false);
        }

        onLocationDetected?.(readableLocation);
      },
      (error) => {
        console.error(error);
        setLocating(false);

        setLocationError(
          error.code === 1
            ? "Location permission denied. Please allow location access."
            : error.code === 2
              ? "Your current location could not be determined."
              : "Location request timed out. Please try again."
        );
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 60000,
      }
    );
  };

  return (
    <section
      data-theme={isLight ? "light" : "dark"}
      className="disaster-earth-hero relative isolate overflow-hidden"
      aria-label="Sankat-Mitra disaster management platform"
    >
      <div className="earth-hero-transition-layer">
      <div className="earth-background" />
      <div className="earth-background-grid" />
      <div className="earth-canvas-layer" aria-hidden="true">
        <DashboardEarthCanvas />
      </div>

      <div className="earth-vignette" />

      <div className="earth-hero-content relative z-10">
        <div className="earth-hero-top earth-hero-copy">
          <div className="earth-platform-label">
            <ShieldCheck size={16} />
            <span>
              Disaster Monitoring & Early Warning Platform
            </span>
          </div>

          <div className="earth-date">
            <CalendarDays size={15} />
            <span>{displayDate}</span>
          </div>
            <div></div>
        </div>

        <div className="earth-hero-main">
          <div className="earth-hero-copy">
            <h1 className="earth-hero-heading">
              <span className="sankat-mitra-gradient">Sankat-Mitra</span>
              <span className="earth-hero-subtitle">Disaster Management Platform</span>
            </h1>

            <h2 className="earth-hero-slogan">
              <span />
              Predict Risks. Protect Lives.
            </h2>

            <p className="earth-hero-description">
              Sankat-Mitra brings disaster prediction, early
              warnings, satellite monitoring and emergency
              preparedness together in one platform.
            </p>

            <div className="earth-hero-actions">
              <div className="earth-location" aria-live="polite">
                <MapPin size={15} />
                <span>{location || "Location not set"}</span>
              </div>

              <button
                type="button"
                onClick={detectLocation}
                disabled={locating}
                className="earth-location-button"
              >
                <LocateFixed size={15} />
                {locating ? "Locating..." : "Use My Location"}
              </button>

              <Link to="/map" className="earth-map-button">
                Explore Map
                <ArrowUpRight size={15} />
              </Link>
            </div>

            {locationError && (
              <p className="earth-location-error" role="alert">
                {locationError}
              </p>
            )}
          </div>
        </div>

        <div className="earth-scroll-prompt">
          <span />
          SCROLL TO EXPLORE
          <span />
        </div>

        <div className="earth-hero-footer earth-hero-copy">
          <div>
            <i className="earth-live-indicator" />
            Disaster Management platform
          </div>

          <div>
            <Satellite size={15} />
            Satellite monitoring
          </div>

          <div>
            <Radio size={15} />
            Official alert monitoring
          </div>
        </div>
      </div>

      <style>{`
        .disaster-earth-hero {
          display: block;
          margin-top: 0;
          --hero-text: #ffffff;
          --hero-muted: rgba(255,255,255,.74);
          --hero-border: rgba(255,255,255,.18);
          --hero-surface: rgba(0,0,0,.38);
          --hero-button-surface: rgba(255,255,255,.07);

          position: relative;
          width: 100%;
          height: min(900px, 100svh);
          min-height: 680px;
          color: var(--hero-text);
          background: #020711;
          border: none;
          border-radius: 0;
          isolation: isolate;
          box-shadow: none;
          overflow: hidden;
        }

        .disaster-earth-hero[data-theme="light"] {
          --hero-text: #101c2d;
          --hero-muted: rgba(16,28,45,.78);
          --hero-border: rgba(27,54,85,.22);
          --hero-surface: rgba(255,255,255,.76);
          --hero-button-surface: rgba(255,255,255,.66);

          background: #eaf1f9;
        }

        .earth-background {
          position: absolute;
          inset: 0;
          z-index: -5;
          background:
            radial-gradient(ellipse at 75% 45%, rgba(19,75,145,.34), transparent 44%),
            radial-gradient(ellipse at 20% 85%, rgba(132,22,34,.19), transparent 38%),
            linear-gradient(125deg, #02050b, #071629 55%, #02050a);
        }

        .earth-hero-transition-layer {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          transform-origin: center center;
          will-change: transform, opacity, filter;
          backface-visibility: hidden;
          overflow: hidden;
        }

        .disaster-earth-hero[data-theme="light"] .earth-background {
          background:
            radial-gradient(ellipse at 75% 45%, rgba(65,139,220,.27), transparent 46%),
            radial-gradient(ellipse at 20% 85%, rgba(220,55,65,.10), transparent 40%),
            linear-gradient(125deg, #f5f8fd, #e6effa 55%, #d9e7f6);
        }

        .earth-background-grid {
          position: absolute;
          inset: 0;
          z-index: -4;
          opacity: .16;
          background-image:
            linear-gradient(rgba(150,180,220,.14) 1px, transparent 1px),
            linear-gradient(90deg, rgba(150,180,220,.14) 1px, transparent 1px);
          background-size: 65px 65px;
          mask-image: linear-gradient(90deg, black, transparent 90%);
        }

        .disaster-earth-hero[data-theme="light"] .earth-background-grid {
          opacity: .28;
          background-image:
            linear-gradient(rgba(35,75,120,.12) 1px, transparent 1px),
            linear-gradient(90deg, rgba(35,75,120,.12) 1px, transparent 1px);
        }

        .earth-canvas-layer {
          position: absolute;
          inset: 0;
          z-index: -1;
          pointer-events: none;
          overflow: hidden;
        }

        .earth-canvas-layer canvas {
          display: block;
          width: 100%;
          height: 100%;
        }

        .earth-vignette {
          position: absolute;
          inset: 0;
          z-index: 0;
          pointer-events: none;
          background:
            linear-gradient(
              90deg,
              #020711 0%,
              rgba(2,7,17,.96) 29%,
              rgba(2,7,17,.38) 67%,
              rgba(2,7,17,.42)
            ),
            linear-gradient(
              0deg,
              rgba(2,7,17,.86),
              transparent 28%,
              transparent 80%,
              rgba(2,7,17,.35)
            );
        }

        .disaster-earth-hero[data-theme="light"] .earth-vignette {
          background:
            linear-gradient(
              90deg,
              rgba(239,246,255,.96) 0%,
              rgba(239,246,255,.87) 29%,
              rgba(239,246,255,.32) 67%,
              rgba(239,246,255,.12)
            ),
            linear-gradient(
              0deg,
              rgba(226,237,250,.62),
              transparent 28%,
              transparent 80%,
              rgba(255,255,255,.28)
            );
        }

        .earth-hero-content {
          position: relative;
          height: 100%;
          min-height: 680px;
          max-width: 1750px;
          margin: auto;
          padding: clamp(25px,4vw,58px) clamp(20px,5vw,76px) 24px;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
        }

        .earth-hero-top {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 15px;
        }

        .earth-platform-label {
          display: flex;
          align-items: center;
          gap: 10px;
          color: var(--hero-muted);
          font-size: 10px;
          font-weight: 700;
          letter-spacing: .18em;
          text-transform: uppercase;
        }

        .earth-platform-label svg {
          color: #f04444;
          flex-shrink: 0;
        }

        .earth-date {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 9px;
          min-height: 36px;
          padding: 0 13px;
          color: var(--hero-muted);
          border: 1px solid var(--hero-border);
          background: var(--hero-surface);
          backdrop-filter: blur(12px);
          font-size: 10px;
          font-weight: 700;
          letter-spacing: .04em;
          white-space: nowrap;
        }

        .earth-date svg {
          color: #ed3939;
          flex-shrink: 0;
        }

        .earth-hero-main {
          flex: 1;
          display: flex;
          align-items: center;
          padding: 35px 0;
        }

        .earth-hero-copy {
          position: relative;
          z-index: 2;
          max-width: 850px;
        }

        .earth-hero-heading {
          display: flex;
          flex-direction: column;
          margin: 0;
          color: var(--hero-text);
          font-size: clamp(38px,5.2vw,76px);
          font-weight: 900;
          letter-spacing: -.065em;
          line-height: 1.02;
          text-transform: uppercase;
          text-shadow: 0 8px 45px rgba(0,0,0,.18);
        }

        .sankat-mitra-gradient {
          background: var(--sankat-brand-gradient);
          -webkit-background-clip: text;
          background-clip: text;
          -webkit-text-fill-color: transparent;
          color: transparent;
          display: inline-block;
          transition: background 0.4s ease;
        }

        .earth-hero-heading span:last-child {
          color: var(--hero-text);
          opacity: .85;
        }

        .earth-hero-slogan {
          display: flex;
          align-items: center;
          gap: 12px;
          margin-top: 24px;
          color: #ed3939;
          font-size: clamp(17px,2vw,25px);
          font-weight: 800;
        }

        .earth-hero-slogan span {
          width: 32px;
          height: 2px;
          background: #ed3030;
          flex-shrink: 0;
        }

        .earth-hero-description {
          max-width: 530px;
          margin-top: 17px;
          color: var(--hero-muted);
          font-size: 14px;
          line-height: 1.9;
        }

        .earth-hero-actions {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 10px;
          margin-top: 27px;
        }

        .earth-location,
        .earth-location-button,
        .earth-map-button {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 9px;
          min-height: 44px;
          padding: 0 14px;
          font-size: 11px;
          text-decoration: none;
        }

        .earth-location {
          color: var(--hero-text);
          border: 1px solid var(--hero-border);
          background: var(--hero-surface);
          backdrop-filter: blur(12px);
        }

        .earth-location svg {
          color: #ff4848;
          flex-shrink: 0;
        }

        .earth-location span {
          overflow-wrap: anywhere;
        }

        .earth-location-button {
          border: 1px solid #ed3030;
          background: #ed3030;
          color: #ffffff;
          font-weight: 800;
          cursor: pointer;
          transition: transform .25s ease, background .25s ease;
        }

        .earth-location-button:disabled {
          opacity: .6;
          cursor: wait;
        }

        .earth-map-button {
          color: var(--hero-text);
          border: 1px solid var(--hero-border);
          background: var(--hero-button-surface);
          font-weight: 800;
          transition: transform .25s ease, background .25s ease;
        }

        .earth-location-button:hover:not(:disabled),
        .earth-map-button:hover {
          transform: translateY(-2px);
        }

        .earth-location-error {
          margin-top: 10px;
          color: #ed3939;
          font-size: 11px;
        }

        .earth-scroll-prompt {
          position: absolute;
          bottom: 93px;
          left: 50%;
          transform: translateX(-50%);
          display: flex;
          align-items: center;
          gap: 13px;
          color: var(--hero-muted);
          font-size: 8px;
          letter-spacing: .23em;
          white-space: nowrap;
          pointer-events: none;
        }

        .earth-scroll-prompt span {
          width: 32px;
          height: 1px;
          background: var(--hero-border);
        }

        .earth-hero-footer {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 20px;
          padding-top: 20px;
          border-top: 1px solid var(--hero-border);
        }

        .earth-hero-footer > div {
          display: flex;
          align-items: center;
          gap: 9px;
          color: var(--hero-muted);
          font-size: 10px;
        }

        .earth-hero-footer svg {
          color: #ff4848;
        }

        .earth-live-indicator {
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: #34d399;
          box-shadow: 0 0 12px #34d399;
          animation: earthLivePulse 2s infinite;
        }

        @keyframes earthLivePulse {
          50% {
            opacity: .4;
          }
        }

        @media(max-width: 767px) {
          .disaster-earth-hero {
            height: 790px;
            min-height: 790px;
          }

          .earth-hero-content {
            min-height: 790px;
            padding: 26px 18px 20px;
          }

          .earth-hero-top {
            flex-wrap: wrap;
            align-items: flex-start;
          }

          .earth-platform-label {
            max-width: 100%;
            font-size: 9px;
            letter-spacing: .12em;
          }

          .earth-date {
            order: 3;
            width: fit-content;
            font-size: 9px;
          }

          .earth-hero-main {
            align-items: flex-start;
            padding-top: 65px;
          }

          .earth-hero-heading {
            font-size: clamp(34px,9vw,55px);
          }

          .earth-hero-slogan {
            font-size: 19px;
          }

          .earth-hero-description {
            font-size: 13px;
          }

          .earth-hero-actions {
            align-items: stretch;
          }

          .earth-location {
            flex: 1 1 100%;
            justify-content: flex-start;
            overflow-wrap: anywhere;
          }

          .earth-location-button,
          .earth-map-button {
            flex: 1 1 100%;
          }

          .earth-scroll-prompt {
            bottom: 118px;
          }

          .earth-hero-footer {
            gap: 13px 20px;
          }

          .earth-hero-footer > div {
            font-size: 9px;
          }
        }

        .location-alert-overlay {
          position: fixed;
          inset: 0;
          z-index: 99999;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 20px;
          background: rgba(0, 0, 0, 0.75);
          backdrop-filter: blur(8px);
          -webkit-backdrop-filter: blur(8px);
        }

        .location-alert-popup {
          width: min(520px, 100%);
          max-height: 80vh;
          overflow-y: auto;
          padding: 24px;
          border: 1px solid rgba(148, 163, 184, 0.35);
          border-radius: 18px;
          background: #101b2b;
          color: #f8fafc;
          opacity: 1;
          box-shadow: 0 24px 70px rgba(0, 0, 0, 0.55);
        }

        .dashboard-page[data-theme="light"] .location-alert-popup {
          background: #ffffff;
          color: #172033;
          border-color: #cbd5e1;
        }

        .location-alert-header {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 16px;
          margin-bottom: 20px;
        }

        .location-alert-header h2 {
          margin: 0;
          font-size: 20px;
          font-weight: 700;
          color: inherit;
        }

        .location-alert-header p {
          margin-top: 6px;
          color: #94a3b8;
          font-size: 13px;
        }

        .dashboard-page[data-theme="light"] .location-alert-header p {
          color: #64748b;
        }

        .location-alert-header button {
          border: 0;
          background: transparent;
          color: inherit;
          font-size: 28px;
          cursor: pointer;
        }

        .location-alert-list {
          display: grid;
          gap: 12px;
        }

        .location-alert-item {
          padding: 15px;
          border: 1px solid rgba(148, 163, 184, 0.3);
          border-radius: 12px;
          background: #172438;
        }

        .dashboard-page[data-theme="light"] .location-alert-item {
          background: #f1f5f9;
          border-color: #cbd5e1;
        }

        .location-alert-item h3 {
          margin: 0 0 8px;
          font-size: 16px;
          font-weight: 700;
          color: inherit;
        }

        .location-alert-item p {
          margin: 6px 0;
          font-size: 13px;
          color: #cbd5e1;
        }

        .dashboard-page[data-theme="light"] .location-alert-item p {
          color: #334155;
        }

        .location-alert-item a {
          display: inline-block;
          margin-top: 10px;
          color: #60a5fa;
          text-decoration: underline;
        }

        .dashboard-page[data-theme="light"] .location-alert-item a {
          color: #1d4ed8;
        }

        @media(prefers-reduced-motion: reduce) {
          .earth-live-indicator {
            animation: none;
          }

          .earth-location-button,
          .earth-map-button {
            transition: none;
          }
        }
      `}</style>
      </div>
    </section>
  );
}

// =====================================================
// DEMONSTRATION RISK DATA
// =====================================================

const DISASTER_SCENES = {
  flood: "/disaster/flood.webp",
  rainfall: "/disaster/rainfall.webp",
  earthquake: "/disaster/earthquake.webp",
  cyclone: "/disaster/cyclone.webp",
  heat: "/disaster/heatwave.webp",
  drought: "/disaster/drought.webp",
};

const WEATHER_ASSET_BASE = "/weather";

const WEATHER_SCENES = {
  clear: {
    dawn: `${WEATHER_ASSET_BASE}/clear-dawn.webp`,
    day: `${WEATHER_ASSET_BASE}/clear-day.webp`,
    afternoon: `${WEATHER_ASSET_BASE}/clear-afternoon.webp`,
    hot: `${WEATHER_ASSET_BASE}/clear-hot-day.webp`,
    dusk: `${WEATHER_ASSET_BASE}/clear-dusk.webp`,
    night: `${WEATHER_ASSET_BASE}/clear-night.webp`,
  },
  cloudy: {
    day: `${WEATHER_ASSET_BASE}/cloudy-day.webp`,
    night: `${WEATHER_ASSET_BASE}/moon.webp`,
  },
  rain: {
    day: `${WEATHER_ASSET_BASE}/rainy-day.webp`,
    night: `${WEATHER_ASSET_BASE}/rainy-night.webp`,
  },
  storm: {
    day: `${WEATHER_ASSET_BASE}/strom-day.webp`,
    night: `${WEATHER_ASSET_BASE}/strom-night.webp`,
  },
  fog: {
    day: `${WEATHER_ASSET_BASE}/cloudy-day.webp`,
    night: `${WEATHER_ASSET_BASE}/fool-moon.webp`,
  },
  snow: {
    day: `${WEATHER_ASSET_BASE}/cloudy-day.webp`,
    night: `${WEATHER_ASSET_BASE}/fool-moon.webp`,
  },
};

const riskCards = [
  {
    title: "Flood Risk",
    image: DISASTER_SCENES.flood,
    level: "Moderate",
    score: 48,
    Icon: Waves,
    color: "text-sky-400",
    bg: "bg-sky-500/10",
    border: "border-sky-500/30",
    bar: "bg-sky-400",
  },
  {
    title: "Rainfall Risk",
    image: DISASTER_SCENES.rainfall,
    level: "Low",
    score: 22,
    Icon: Cloud,
    color: "text-cyan-300",
    bg: "bg-cyan-500/10",
    border: "border-cyan-500/30",
    bar: "bg-cyan-400",
  },
  {
    title: "Earthquake Risk",
    image: DISASTER_SCENES.earthquake,
    level: "Low",
    score: 12,
    Icon: Activity,
    color: "text-red-400",
    bg: "bg-red-500/10",
    border: "border-red-500/30",
    bar: "bg-red-500",
  },
  {
    title: "Cyclone Risk",
    image: DISASTER_SCENES.cyclone,
    level: "Low",
    score: 15,
    Icon: Wind,
    color: "text-violet-300",
    bg: "bg-violet-500/10",
    border: "border-violet-500/30",
    bar: "bg-violet-400",
  },
  {
    title: "Heatwave Risk",
    image: DISASTER_SCENES.heat,
    level: "Low",
    score: 18,
    Icon: ThermometerSun,
    color: "text-amber-300",
    bg: "bg-amber-500/10",
    border: "border-amber-500/30",
    bar: "bg-amber-400",
  },
  {
    title: "Drought Risk",
    image: DISASTER_SCENES.drought,
    level: "Low",
    score: 10,
    Icon: Sun,
    color: "text-yellow-300",
    bg: "bg-yellow-500/10",
    border: "border-yellow-500/30",
    bar: "bg-yellow-400",
  },
];

const quickActions = [
  {
    title: "Explore Risk Map",
    description: "Monitor disaster-prone locations",
    path: "/map",
    Icon: Map,
    color: "text-teal-400",
    bg: "bg-teal-500/15",
  },
  {
    title: "Find Shelters",
    description: "Locate nearby relief shelters",
    path: "/map",
    Icon: House,
    color: "text-orange-400",
    bg: "bg-orange-500/15",
  },
  {
    title: "Find Hospitals",
    description: "Access medical assistance",
    path: "/map",
    Icon: Hospital,
    color: "text-red-400",
    bg: "bg-red-500/15",
  },
  {
    title: "Emergency Contacts",
    description: "Important emergency numbers",
    path: "/contacts",
    Icon: PhoneCall,
    color: "text-pink-400",
    bg: "bg-pink-500/15",
  },
  {
    title: "Latest News",
    description: "Independent disaster news",
    path: "/news",
    Icon: Newspaper,
    color: "text-blue-400",
    bg: "bg-blue-500/15",
  },
  {
    title: "AI Disaster Assistant",
    description: "Get preparedness guidance",
    path: "/chatbot",
    Icon: Bot,
    color: "text-violet-400",
    bg: "bg-violet-500/15",
  },
];

// =====================================================
// HELPERS
// =====================================================

function formatDate(value) {
  if (!value) return "Time unavailable";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return String(value);
  }

  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  });
}

function getAqiInfo(value) {
  if (
    value === null ||
    value === undefined ||
    !Number.isFinite(Number(value))
  ) {
    return {
      label: "Unavailable",
      color: "text-slate-400",
      bg: "bg-slate-500/10",
      border: "border-slate-500/30",
    };
  }

  const aqi = Number(value);

  if (aqi <= 20) {
    return {
      label: "Good",
      color: "text-emerald-400",
      bg: "bg-emerald-500/10",
      border: "border-emerald-500/30",
    };
  }

  if (aqi <= 40) {
    return {
      label: "Fair",
      color: "text-lime-400",
      bg: "bg-lime-500/10",
      border: "border-lime-500/30",
    };
  }

  if (aqi <= 60) {
    return {
      label: "Moderate",
      color: "text-yellow-400",
      bg: "bg-yellow-500/10",
      border: "border-yellow-500/30",
    };
  }

  if (aqi <= 80) {
    return {
      label: "Poor",
      color: "text-orange-400",
      bg: "bg-orange-500/10",
      border: "border-orange-500/30",
    };
  }

  if (aqi <= 100) {
    return {
      label: "Very Poor",
      color: "text-red-400",
      bg: "bg-red-500/10",
      border: "border-red-500/30",
    };
  }

  return {
    label: "Extremely Poor",
    color: "text-purple-400",
    bg: "bg-purple-500/10",
    border: "border-purple-500/30",
  };
}

function getDisplayValue(value) {
  if (
    value === null ||
    value === undefined ||
    !Number.isFinite(Number(value))
  ) {
    return "—";
  }

  return Number(value).toFixed(1);
}

// =====================================================
// GSAP REVEAL WRAPPER
// =====================================================

function Reveal({ children, delay = 0, className = "" }) {
  return (
    <div
      data-gsap-reveal
      data-gsap-delay={delay}
      className={`dashboard-scroll-reveal ${className}`.trim()}
    >
      {children}
    </div>
  );
}

// =====================================================
// SCROLL PROGRESS
// =====================================================

function ScrollProgress() {
  const progressRef = useRef(null);

  useEffect(() => {
    let frameId = null;

    const updateProgress = () => {
      if (frameId !== null) return;

      frameId = requestAnimationFrame(() => {
        const scrollable =
          document.documentElement.scrollHeight -
          window.innerHeight;

        const percentage =
          scrollable > 0
            ? (window.scrollY / scrollable) * 100
            : 0;

        if (progressRef.current) {
          progressRef.current.style.width =
            `${Math.min(100, Math.max(0, percentage))}%`;
        }

        frameId = null;
      });
    };

    window.addEventListener("scroll", updateProgress, {
      passive: true,
    });

    window.addEventListener("resize", updateProgress);

    updateProgress();

    return () => {
      window.removeEventListener("scroll", updateProgress);
      window.removeEventListener("resize", updateProgress);

      if (frameId !== null) {
        cancelAnimationFrame(frameId);
      }
    };
  }, []);

  return (
    <div className="fixed top-0 left-0 right-0 z-[100] h-[2px] bg-transparent pointer-events-none">
      <div
        ref={progressRef}
        className="h-full bg-red-500 shadow-[0_0_12px_rgba(239,68,68,.8)]"
        style={{ width: "0%" }}
      />
    </div>
  );
}

// =====================================================
// GLOBAL ANIMATION STYLES
// =====================================================

function DashboardAnimationStyles() {
  return (
    <style>{`
      html {
        scroll-behavior: smooth;
        scroll-padding-top: 76px;
      }

      body {
        overscroll-behavior-y: none;
      }

      .dashboard-page {
        scroll-behavior: smooth;
      }

      .earth-canvas-layer,
      .earth-vignette,
      .earth-background,
      .earth-background-grid {
        will-change: transform;
      }

      .dashboard-scroll-reveal {
        transform-origin: center top;
      }

      .hero-ambient {
        animation: heroAmbient 18s ease-in-out infinite alternate;
      }

      .hero-float {
        animation: heroFloat 7s ease-in-out infinite;
      }

      .hero-scan {
        animation: heroScan 8s linear infinite;
      }

      .live-dot {
        animation: livePulse 2s ease-in-out infinite;
      }

      .ticker-track {
        animation: tickerScroll 35s linear infinite;
      }

      .ticker-track:hover {
        animation-play-state: paused;
      }

      .dashboard-grid {
        background-image:
          linear-gradient(rgba(148,163,184,.035) 1px, transparent 1px),
          linear-gradient(90deg, rgba(148,163,184,.035) 1px, transparent 1px);
        background-size: 42px 42px;
      }

      .dashboard-card {
        transition:
          transform 420ms cubic-bezier(.2,.75,.25,1),
          border-color 300ms ease,
          box-shadow 420ms ease;
        transform: translateZ(0);
        backface-visibility: hidden;
      }

      /* Cinematic photographic cards: keep imagery contained and text legible. */
      .risk-scene-card,
      .weather-condition-scene {
        position: relative;
        isolation: isolate;
        overflow: hidden;
      }

      .risk-scene-card::before {
        content: "";
        position: absolute;
        inset: 0;
        z-index: -2;
        background-image: var(--scene-image);
        background-size: cover;
        background-position: center;
        transform: scale(1.025);
        transition: transform 1100ms cubic-bezier(.2,.7,.2,1), filter 650ms ease;
        filter: saturate(1.04) contrast(1.08);
      }

      .weather-condition-image {
        position: absolute;
        inset: 0;
        z-index: -2;
        display: block;
        width: 100%;
        height: 100%;
        object-fit: cover;
        object-position: center;
        transform: scale(1.025);
        filter: saturate(1.04) contrast(1.08);
        transition: transform 650ms ease, filter 450ms ease;
        pointer-events: none;
      }

      .risk-scene-card::after,
      .weather-condition-scene::after {
        content: "";
        position: absolute;
        inset: 0;
        z-index: -1;
        pointer-events: none;
        background: linear-gradient(110deg, rgba(3,10,22,.88) 0%, rgba(3,10,22,.63) 48%, rgba(3,10,22,.22) 100%), linear-gradient(0deg, rgba(3,10,22,.30), transparent 65%);
        transition: background 350ms ease;
      }

      .risk-scene-content,
      .weather-condition-content {
        position: relative;
        z-index: 1;
      }

      .risk-scene-card .risk-title { color: #fff; }
      .risk-scene-card .risk-score { color: rgba(255,255,255,.78); }
      .risk-scene-card .risk-track { background: rgba(2,8,18,.62); }

      .weather-condition-scene {
        color: #fff;
        background: #0b1723;
      }
      .weather-condition-scene .weather-muted { color: rgba(255,255,255,.82); }
      .weather-condition-scene .weather-3d-icon {
        display: block;
        flex: 0 0 auto;
        overflow: visible;
        filter: drop-shadow(0 5px 10px rgba(0,0,0,.28));
      }

      .dashboard-page[data-theme="light"] .risk-scene-card::after {
        background: linear-gradient(110deg, rgba(9,22,39,.78) 0%, rgba(9,22,39,.53) 50%, rgba(9,22,39,.24) 100%), linear-gradient(0deg, rgba(9,22,39,.28), transparent 65%);
      }

      /* Keep the photographic weather scene dark in both themes so foreground
         text remains readable regardless of the image's colors. */
      .dashboard-page[data-theme="light"] .weather-condition-scene::after {
        background:
          linear-gradient(
            105deg,
            rgba(3,10,22,.10) 0%,
            rgba(3,10,22,.05) 52%,
            rgba(3,10,22,.02) 100%
          ),
          linear-gradient(
            0deg,
            rgba(3,10,22,.06),
            transparent 70%
          );
      }

      .dashboard-page[data-theme="light"] .weather-condition-scene {
        color: #67e8f9;
        border-color: rgba(56,189,248,.42);
      }
      .dashboard-page[data-theme="light"] .weather-condition-scene .weather-muted {
        color: #bae6fd;
      }
      .dashboard-page[data-theme="light"] .weather-condition-scene .weather-condition-content {
        text-shadow: 0 1px 3px rgba(0,0,0,.95), 0 0 12px rgba(0,0,0,.7);
      }
      .dashboard-page[data-theme="light"] .weather-condition-scene .weather-condition-content p,
      .dashboard-page[data-theme="light"] .weather-condition-scene .weather-condition-content span {
        text-shadow: 0 1px 3px rgba(0,0,0,.95), 0 0 12px rgba(0,0,0,.7);
      }
      .dashboard-page[data-theme="light"] .weather-condition-scene .weather-condition-content .text-4xl,
      .dashboard-page[data-theme="light"] .weather-condition-scene .weather-condition-content .sm\\:text-5xl {
        color: #7dd3fc;
      }
      .dashboard-page[data-theme="light"] .weather-condition-scene .weather-condition-content > div:first-child > div:first-child > p:nth-child(2) {
        color: #67e8f9;
      }
      .dashboard-page[data-theme="light"] .weather-location-panel { background: rgba(255,255,255,.82); border-color: rgba(51,65,85,.18); }
      .dashboard-page[data-theme="light"] .weather-location-panel .weather-location-title { color: #1e293b; }
      .dashboard-page[data-theme="light"] .weather-location-panel .weather-location-detail { color: #64748b; }
      .dashboard-page[data-theme="light"] .weather-aqi-panel { background: rgba(255,255,255,.78); }
      .dashboard-page[data-theme="light"] .weather-snapshot-panel { background: #f7f9fc; border-color: rgba(51,65,85,.18); }
      .dashboard-page[data-theme="light"] .weather-heading { color: #17243a; }
      .dashboard-page[data-theme="light"] .weather-subtitle { color: #64748b; }
      .dashboard-page[data-theme="light"] .weather-refresh-button { color: #475569; border-color: rgba(71,85,105,.28); }
      .dashboard-page[data-theme="light"] .weather-pollutant-card { background: #eef3f9; border-color: rgba(71,85,105,.16); }
      .dashboard-page[data-theme="light"] .weather-pollutant-label { color: #64748b; }
      .dashboard-page[data-theme="light"] .weather-pollutant-value { color: #17243a; }
      .dashboard-page[data-theme="light"] .weather-snapshot-panel .text-slate-300 { color: #475569; }
      .dashboard-page[data-theme="light"] .weather-snapshot-panel .text-slate-500 { color: #64748b; }

      @media (hover: hover) and (pointer: fine) {
        .risk-scene-card:hover::before,
        .weather-condition-scene:hover::before {
          transform: scale(1.12);
          filter: saturate(1.12) contrast(1.1);
        }
      }

      @media (prefers-reduced-motion: reduce) {
        .risk-scene-card::before,
        .weather-condition-image {
          transition: none !important;
        }
      }

      @media (hover: hover) and (pointer: fine) {
        /* Apply one consistent lift to every disaster risk card. */
        .dashboard-page .risk-scene-card:hover {
          transform: translate3d(0, -5px, 0) !important;
          border-color: rgba(239,68,68,.4);
          box-shadow: 0 14px 32px rgba(0,0,0,.2);
        }

        .dashboard-card:hover {
          transform: translate3d(0,-5px,0);
          border-color: rgba(239,68,68,.4);
          box-shadow: 0 14px 32px rgba(0,0,0,.2);
        }
      }

      .dashboard-scroll-reveal {
        position: relative;
        transform: translateZ(0);
        backface-visibility: hidden;
      }

      [data-gsap-card] {
        backface-visibility: hidden;
      }

      .dashboard-page {
        isolation: isolate;
      }

      .dashboard-page,
      .dashboard-page * {
        scrollbar-width: none;
        -ms-overflow-style: none;
      }

      .dashboard-page::-webkit-scrollbar,
      .dashboard-page *::-webkit-scrollbar {
        display: none;
        width: 0;
        height: 0;
      }

      .dashboard-page main {
        position: relative;
      }

      .dashboard-page section {
        scroll-margin-top: 90px;
      }

      .dashboard-page .dashboard-card {
        transform-style: preserve-3d;
      }

      @keyframes heroAmbient {
        from { transform: scale(1); }
        to { transform: scale(1.12); }
      }

      @keyframes heroFloat {
        0%, 100% { transform: translateY(0); }
        50% { transform: translateY(-12px); }
      }

      @keyframes heroScan {
        0% { transform: translateY(-100%); }
        100% { transform: translateY(500%); }
      }

      @keyframes livePulse {
        0%, 100% {
          opacity: 1;
          box-shadow: 0 0 0 0 rgba(52,211,153,.4);
        }
        50% {
          opacity: .55;
          box-shadow: 0 0 0 7px rgba(52,211,153,0);
        }
      }

      @keyframes tickerScroll {
        from { transform: translateX(0); }
        to { transform: translateX(-50%); }
      }

      @media (max-width: 767px) {
        .dashboard-page {
          width: 100%;
          max-width: 100%;
          overflow-x: clip;
          overflow-y: visible;
          -webkit-overflow-scrolling: touch;
          overscroll-behavior-y: auto;
          touch-action: pan-y pinch-zoom;
        }

        .dashboard-page main {
          width: 100%;
          min-width: 0;
          overflow: visible;
          touch-action: pan-y pinch-zoom;
        }

        .dashboard-page .dashboard-hero {
          min-height: auto;
          border-radius: 16px;
        }

        .dashboard-page .dashboard-hero h1 {
          font-size: clamp(1.65rem, 7vw, 2.35rem);
          line-height: 1.2;
          overflow-wrap: anywhere;
        }

        .dashboard-page .dashboard-hero p {
          line-height: 1.65;
        }

        .dashboard-page .dashboard-hero .hero-content-item {
          max-width: 100%;
        }

        .dashboard-page .dashboard-hero .hero-content-item.flex-wrap {
          align-items: stretch;
          gap: 9px;
        }

        .dashboard-page .dashboard-hero .hero-content-item.flex-wrap > button,
        .dashboard-page .dashboard-hero .hero-content-item.flex-wrap > a {
          min-height: 44px;
          justify-content: center;
        }

        .dashboard-page .grid {
          min-width: 0;
        }

        .dashboard-page section,
        .dashboard-page article,
        .dashboard-page footer {
          min-width: 0;
        }

        .dashboard-page button,
        .dashboard-page a {
          -webkit-tap-highlight-color: transparent;
          touch-action: manipulation;
        }

        .dashboard-page button {
          min-height: 40px;
        }

        .dashboard-page .dashboard-card {
          will-change: auto;
          transition:
            border-color 180ms ease,
            background-color 180ms ease;
        }

        .dashboard-page .dashboard-card:hover {
          transform: none !important;
          box-shadow: none;
        }

        .dashboard-page .ticker-track {
          animation-duration: 55s;
        }

        .dashboard-page .dashboard-grid {
          background-size: 32px 32px;
        }

        .dashboard-page .emergency-sos > div:last-child {
          width: 100%;
        }

        .dashboard-page .emergency-sos a {
          flex: 1 1 auto;
          min-height: 44px;
        }

        .dashboard-scroll-reveal {
          will-change: opacity, transform;
        }
      }

      @media (max-width: 480px) {
        .dashboard-page .dashboard-card {
          border-radius: 10px;
        }

        .dashboard-page .grid.grid-cols-2 {
          column-gap: 9px;
          row-gap: 9px;
        }
      }

      @media (hover: none), (pointer: coarse) {
        .dashboard-card:hover {
          transform: none !important;
          box-shadow: none !important;
        }

        .ticker-track:hover {
          animation-play-state: running;
        }
      }

      @media (prefers-reduced-motion: reduce) {
        html {
          scroll-behavior: auto !important;
        }

        .hero-ambient,
        .hero-float,
        .hero-scan,
        .live-dot,
        .ticker-track {
          animation: none !important;
        }

        .earth-hero-transition-layer {
          transform: translateZ(0);
          backface-visibility: hidden;
        }

        .dashboard-card,
        .dashboard-scroll-reveal {
          transition: none !important;
          will-change: auto !important;
        }

        .dashboard-page .dashboard-card {
          transform: none !important;
        }

        html {
          scroll-behavior: auto !important;
        }
      }
    `}</style>
  );
}

function SkeletonBlock({ className = "" }) {
  return (
    <div
      aria-hidden="true"
      className={`skeleton-shimmer rounded-md ${className}`}
    />
  );
}

function FeedSkeleton({ count = 2 }) {
  return (
    <div
      className="space-y-3"
      aria-label="Loading content"
      aria-busy="true"
    >
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={index}
          className="rounded-lg border border-slate-700/50 bg-slate-800/40 p-4"
        >
          <div className="flex items-center gap-2 mb-3">
            <SkeletonBlock className="h-5 w-24" />
            <SkeletonBlock className="h-3 w-20" />
          </div>

          <SkeletonBlock className="h-4 w-[85%] mb-2" />
          <SkeletonBlock className="h-3 w-full mb-2" />
          <SkeletonBlock className="h-3 w-[65%]" />

          <div className="mt-4 pt-3 border-t border-slate-700/50 flex justify-between">
            <SkeletonBlock className="h-3 w-24" />
            <SkeletonBlock className="h-3 w-16" />
          </div>
        </div>
      ))}
    </div>
  );
}

function WeatherSkeleton() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" aria-busy="true">
      <div className="rounded-xl border border-slate-700 bg-slate-800/40 p-4">
        <SkeletonBlock className="h-3 w-40 mb-5" />
        <SkeletonBlock className="h-10 w-24 mb-3" />
        <SkeletonBlock className="h-3 w-20" />
      </div>

      <div className="rounded-xl border border-slate-700 bg-slate-800/40 p-4">
        <SkeletonBlock className="h-3 w-32 mb-5" />
        <SkeletonBlock className="h-5 w-3/4 mb-3" />
        <SkeletonBlock className="h-3 w-1/2 mb-2" />
        <SkeletonBlock className="h-3 w-1/2" />
      </div>
    </div>
  );
}


// =====================================================
// DEFERRED SATELLITE PANEL
// Keeps the panel's layout space reserved and mounts the
// map only when it approaches the viewport.
// =====================================================

function DeferredSatellitePanel() {
  const containerRef = useRef(null);
  const [shouldMount, setShouldMount] = useState(false);

  useEffect(() => {
    const node = containerRef.current;
    if (!node || shouldMount) return undefined;

    if (typeof IntersectionObserver === "undefined") {
      setShouldMount(true);
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShouldMount(true);
          observer.disconnect();
        }
      },
      { root: null, rootMargin: "700px 0px", threshold: 0 }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [shouldMount]);

  return (
    <div
      ref={containerRef}
      className="min-w-0 min-h-[520px] sm:min-h-[600px] rounded-2xl overflow-hidden"
      aria-label="Satellite monitoring panel"
    >
      {shouldMount ? (
        <SatelliteImagePanel />
      ) : (
        <div
          className="min-h-[520px] sm:min-h-[600px] w-full bg-[#111f2e] flex flex-col items-center justify-center gap-3 text-slate-400"
          aria-label="Satellite panel will load when it approaches the screen"
          aria-busy="true"
        >
          <Satellite size={25} className="text-slate-500" />
          <span className="text-xs">Satellite imagery loads on approach</span>
          <span className="h-1 w-32 overflow-hidden rounded-full bg-slate-700">
            <span className="block h-full w-1/2 rounded-full bg-red-500/70" />
          </span>
        </div>
      )}
    </div>
  );
}

// =====================================================
// SECTION HEADING
// =====================================================

function SectionHeading({ title, subtitle, action }) {
  return (
    <div className="flex items-center justify-between gap-3 mb-4">
      <div className="min-w-0">
        <h2 className="text-sm sm:text-base font-bold text-white">
          {title}
        </h2>

        {subtitle && (
          <p className="text-xs text-slate-400 mt-1">
            {subtitle}
          </p>
        )}
      </div>

      {action}
    </div>
  );
}

// =====================================================
// RISK OVERVIEW
// =====================================================

function RiskOverview() {
  return (
    <section>
      <SectionHeading
        title="Disaster Risk Overview"
        subtitle="Real-time risk indicators across major categories"
        action={
          <span className="shrink-0 text-[10px] text-amber-400 border border-amber-500/20 bg-amber-500/10 rounded-full px-2.5 py-1">
            DEMONSTRATION DATA
          </span>
        }
      />

      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3">
        {riskCards.map((item) => {
          const Icon = item.Icon;

          return (
            <div
              key={item.title}
              data-gsap-card
              className={`dashboard-card risk-scene-card min-h-[142px] h-full min-w-0 rounded-xl border ${item.border} p-3 sm:p-4`}
              style={{ "--scene-image": `url("${item.image}")` }}
            >
              <div className="risk-scene-content">
                <div className="flex items-center gap-3">
                  <div className={`shrink-0 p-2 rounded-xl bg-black/25 backdrop-blur-sm ${item.color}`}>
                    <Icon size={25} strokeWidth={2.2} />
                  </div>
                  <div className="min-w-0">
                    <p className="risk-title text-xs sm:text-sm font-semibold leading-tight">
                      {item.title}
                    </p>
                    <p className={`text-sm font-bold mt-1 ${item.color}`}>
                      {item.level}
                    </p>
                  </div>
                </div>

                <div className="flex items-baseline gap-1 mt-3">
                  <span className="risk-title text-lg font-extrabold tabular-nums">{item.score}</span>
                  <span className="risk-score text-[10px]">/100</span>
                </div>

                <div className="risk-track w-full h-1.5 rounded-full mt-3 overflow-hidden">
                  <div
                    data-gsap-risk-bar
                    className={`h-full rounded-full ${item.bar}`}
                    style={{
                      width: `${item.score}%`,
                      transformOrigin: "left center",
                    }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

// =====================================================
// WEATHER AND AIR QUALITY
// =====================================================

function getWeatherCondition(code) {
  if (code === null || code === undefined || code === "") {
    return "Weather condition unavailable";
  }
  const value = Number(code);
  if (!Number.isFinite(value)) return "Weather condition unavailable";
  if (value === 0) return "Clear sky";
  if (value === 1) return "Mainly clear";
  if (value === 2) return "Partly cloudy";
  if (value === 3) return "Overcast";
  if (value === 45 || value === 48) return "Foggy conditions";
  if ([51, 53, 55].includes(value)) return "Drizzle";
  if ([56, 57].includes(value)) return "Freezing drizzle";
  if ([61, 63, 65].includes(value)) return "Rain";
  if ([66, 67].includes(value)) return "Freezing rain";
  if ([71, 73, 75, 77].includes(value)) return "Snowfall";
  if ([80, 81, 82].includes(value)) return "Rain showers";
  if ([85, 86].includes(value)) return "Snow showers";
  if (value === 95) return "Thunderstorm";
  if (value === 96 || value === 99) return "Thunderstorm with hail";
  return "Variable conditions";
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

function getWeatherIconAsset(code, isDay = true) {
  const value = Number(code);
  const day = isDay === true || Number(isDay) === 1;

  let assetNumber;
  if (value === 0) assetNumber = day ? 44 : 49;
  else if (value === 1) assetNumber = day ? 1 : 18;
  else if (value === 2) assetNumber = day ? 7 : 19;
  else if (value === 3) assetNumber = day ? 53 : 61;
  else if ([45, 48].includes(value)) assetNumber = day ? 38 : 40;
  else if ([51, 53, 55, 56, 57].includes(value)) assetNumber = day ? 2 : 30;
  else if ([61, 63, 65, 66, 67].includes(value)) assetNumber = day ? 10 : 20;
  else if ([71, 73, 75, 77].includes(value)) assetNumber = day ? 6 : 28;
  else if ([80, 81, 82].includes(value)) assetNumber = day ? 3 : 17;
  else if ([85, 86].includes(value)) assetNumber = day ? 8 : 29;
  else if ([95, 96, 99].includes(value)) assetNumber = day ? 9 : 22;
  else assetNumber = day ? 53 : 61;

  return `${import.meta.env.BASE_URL}weather_transparent_icon/weather_icon_${String(assetNumber).padStart(2, "0")}.webp`;
}

function WeatherIcon({ code, size = 25, isDay = true }) {
  const value = Number(code);
  const condition = getWeatherCondition(value);
  const dimension = Math.max(20, Number(size) * 1.65);

  return (
    <img
      className="weather-3d-icon"
      src={getWeatherIconAsset(value, isDay)}
      width={dimension}
      height={dimension}
      alt={condition}
      title={condition}
      loading="lazy"
      decoding="async"
      draggable="false"
      style={{
        display: "block",
        width: `${dimension}px`,
        height: `${dimension}px`,
        maxWidth: "none",
        objectFit: "contain",
        objectPosition: "center",
        flex: "0 0 auto",
      }}
    />
  );
}

function getWeatherScene(code, hour, temperature) {
  const value = Number(code);
  const validCode = code !== null && code !== undefined && code !== "" && Number.isFinite(value);
  const isNight = hour < 5 || hour >= 19;
  const period = isNight ? "night" : "day";

  if (validCode && value >= 95) return WEATHER_SCENES.storm[period];
  if (validCode && ((value >= 51 && value <= 67) || (value >= 80 && value <= 82))) {
    return WEATHER_SCENES.rain[period];
  }
  if (validCode && value >= 71 && value <= 86) return WEATHER_SCENES.snow[period];
  if (validCode && (value === 45 || value === 48)) return WEATHER_SCENES.fog[period];
  if (validCode && value >= 2 && value <= 3) return WEATHER_SCENES.cloudy[period];

  if (validCode && (value === 0 || value === 1)) {
    if (isNight) return WEATHER_SCENES.clear.night;
    if (hour >= 5 && hour < 8) return WEATHER_SCENES.clear.dawn;
    if (hour >= 8 && hour < 11) return WEATHER_SCENES.clear.day;
    if (hour >= 11 && hour < 15) {
      return Number(temperature) >= 38
        ? WEATHER_SCENES.clear.hot
        : WEATHER_SCENES.clear.afternoon;
    }
    if (hour >= 15 && hour < 19) return WEATHER_SCENES.clear.dusk;
  }

  return WEATHER_SCENES.cloudy[period];
}
function WeatherSnapshot({ coordinates, location }) {
  const [localHour, setLocalHour] = useState(() => getIndiaHour());
  const isDaytime = localHour >= 5 && localHour < 19;

  useEffect(() => {
    const updateLocalHour = () => setLocalHour(getIndiaHour());
    updateLocalHour();
    const clock = setInterval(updateLocalHour, 60 * 1000);
    return () => clearInterval(clock);
  }, []);

  const [aqiData, setAqiData] = useState(null);
  const [weatherData, setWeatherData] = useState(null);
  const weatherTimeMatch = String(weatherData?.time || "").match(/T(\d{2}):/);
  const weatherSceneHour = weatherTimeMatch ? Number(weatherTimeMatch[1]) : localHour;
  const currentIsDay = weatherData?.isDay ?? isDaytime;
  const weatherSceneImage = weatherData
    ? getWeatherScene(
        weatherData.code,
        weatherSceneHour,
        weatherData.temperature
      )
    : null;
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [weatherError, setWeatherError] = useState("");
  const [lastUpdated, setLastUpdated] = useState(null);

  const fetchWeather = useCallback(async (signal) => {
    const params = new URLSearchParams({
      latitude: String(coordinates.latitude),
      longitude: String(coordinates.longitude),
    });

    const response = await fetch(
      `${API_BASE}/api/weather/forecast?${params.toString()}`,
      {
        headers: { Accept: "application/json" },
        signal,
      }
    );

    if (!response.ok) {
      throw new Error(`Weather API returned HTTP ${response.status}`);
    }

    const data = await response.json();

    if (!data || typeof data !== "object") {
      throw new Error("Invalid weather response received.");
    }

    // Match WeatherPage's response normalization: {data?}.{weather?}.{current?}
    const root = data.data || data;
    const nested = root.weather || {};
    const current =
      root.current ||
      nested.current ||
      root.current_weather ||
      root.current_conditions ||
      root;

    const temperature =
      current.temperature_2m ??
      current.temperature ??
      current.temp ??
      current.temperature_c ??
      null;
    const code =
      current.weather_code ??
      current.weathercode ??
      current.condition_code ??
      current.code ??
      null;
    const wind =
      current.wind_speed_10m ??
      current.wind_speed ??
      current.windspeed ??
      null;
    const humidity =
      current.relative_humidity_2m ??
      current.humidity ??
      null;
    const time = current.time || root.time || data.time || null;
    const timeMatch = String(time || "").match(/T(\d{2}):/);
    const apiHour = timeMatch ? Number(timeMatch[1]) : getIndiaHour();
    const isDay = apiHour >= 6 && apiHour < 19;

    setWeatherData({
      temperature,
      code: code ?? 0,
      condition:
        current.weather_description ||
        current.condition ||
        current.description ||
        getWeatherCondition(code),
      wind,
      humidity,
      time,
      isDay,
      feelsLike:
        current.apparent_temperature ??
        current.feels_like ??
        null,
    });
    setWeatherError("");
  }, [coordinates.latitude, coordinates.longitude]);

  const fetchAQI = useCallback(async (signal) => {
    const params = new URLSearchParams({
      latitude: String(coordinates.latitude),
      longitude: String(coordinates.longitude),
    });

    const response = await fetch(
      `${API_BASE}/api/air-quality/current?${params.toString()}`,
      {
        headers: { Accept: "application/json" },
        signal,
      }
    );

    if (!response.ok) {
      throw new Error(`Air quality API returned HTTP ${response.status}`);
    }

    const data = await response.json();
    const current = data.current || data;

    setAqiData({
      european_aqi: current.european_aqi ?? null,
      pm2_5: current.pm2_5 ?? null,
      pm10: current.pm10 ?? null,
      ozone: current.ozone ?? null,
      nitrogen_dioxide: current.nitrogen_dioxide ?? null,
      time: current.time || data.time || null,
    });

    setLastUpdated(new Date().toISOString());
    setError("");
  }, [coordinates.latitude, coordinates.longitude]);

  useEffect(() => {
    let active = true;
    let currentController = null;

    const load = async () => {
      currentController?.abort();
      const controller = new AbortController();
      currentController = controller;

      const [aqiResult, weatherResult] = await Promise.allSettled([
        fetchAQI(controller.signal),
        fetchWeather(controller.signal),
      ]);

      if (!active || controller.signal.aborted) return;

      if (aqiResult.status === "rejected" && aqiResult.reason?.name !== "AbortError") {
        setError(aqiResult.reason?.message || "Unable to load air quality data.");
      }

      if (weatherResult.status === "rejected" && weatherResult.reason?.name !== "AbortError") {
        setWeatherError(weatherResult.reason?.message || "Unable to load weather conditions.");
      }

      setLoading(false);
    };

    setLoading(true);
    load();

    const interval = setInterval(load, 10 * 60 * 1000);

    return () => {
      active = false;
      currentController?.abort();
      clearInterval(interval);
    };
  }, [fetchAQI, fetchWeather]);

  const refreshWeatherAndAQI = async () => {
    setRefreshing(true);

    const [aqiResult, weatherResult] = await Promise.allSettled([
      fetchAQI(),
      fetchWeather(),
    ]);

    if (aqiResult.status === "rejected") {
      setError(aqiResult.reason?.message || "Unable to refresh AQI.");
    }
    if (weatherResult.status === "rejected") {
      setWeatherError(weatherResult.reason?.message || "Unable to refresh weather.");
    }

    setRefreshing(false);
  };

  const aqi = aqiData?.european_aqi;
  const aqiInfo = getAqiInfo(aqi);

  const pollutants = [
    {
      label: "PM2.5",
      value: aqiData?.pm2_5,
      unit: "µg/m³",
      Icon: Wind,
    },
    {
      label: "PM10",
      value: aqiData?.pm10,
      unit: "µg/m³",
      Icon: Cloud,
    },
    {
      label: "Ozone",
      value: aqiData?.ozone,
      unit: "µg/m³",
      Icon: Sun,
    },
    {
      label: "Nitrogen Dioxide",
      value: aqiData?.nitrogen_dioxide,
      unit: "µg/m³",
      Icon: Activity,
    },
  ];

  return (
    <section className="weather-snapshot-panel h-full min-w-0 rounded-xl bg-[#111f2e] border border-slate-800 p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3 mb-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <CloudSun size={18} className="text-blue-400 shrink-0" />

            <h2 className="weather-heading text-sm sm:text-base font-bold text-white">
              Weather & Air Quality
            </h2>
          </div>

          <p className="weather-subtitle text-[10px] text-slate-400 mt-1 break-words">
            Live weather and air quality monitoring for {location}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={refreshWeatherAndAQI}
            disabled={refreshing || loading}
            title="Refresh weather and air quality"
            className="weather-refresh-button p-2 rounded-lg border border-slate-700 text-slate-400 hover:text-white hover:border-red-500 transition disabled:opacity-50"
          >
            <RefreshCw
              size={14}
              className={refreshing ? "animate-spin" : ""}
            />
          </button>

          <Link
            to="/weather"
            className="text-[10px] text-blue-400 hover:text-blue-300 whitespace-nowrap"
          >
            Full forecast →
          </Link>
        </div>
      </div>

      {error && (
        <div className="mb-3 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-300 break-words">
          Air quality data unavailable: {error}
        </div>
      )}

      {weatherError && (
        <div className="mb-3 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-300 break-words">
          Weather condition unavailable: {weatherError}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div
          className="weather-condition-scene min-h-[190px] rounded-xl border border-slate-600/50 p-4 sm:p-5"
        >
          {weatherSceneImage && (
            <img
              className="weather-condition-image"
              src={weatherSceneImage}
              alt=""
              aria-hidden="true"
              loading="lazy"
              fetchPriority="high"
              decoding="async"
              draggable="false"
            />
          )}
          <div className="weather-condition-content h-full flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="weather-muted text-[10px] font-semibold uppercase tracking-[.16em]">Current weather</p>
                <p className="text-sm font-bold mt-1">{weatherData?.condition || (loading ? "Loading conditions..." : "Condition unavailable")}</p>
                <span className="inline-flex items-center gap-1 mt-2 rounded-full border border-white/20 bg-black/20 px-2 py-1 text-[9px] font-semibold tracking-wide">
                  {currentIsDay ? <Sun size={11} /> : <Moon size={11} />}
                  {currentIsDay ? "DAY SCENE" : "NIGHT SCENE"}
                </span>
              </div>
              <WeatherIcon
                code={weatherData?.code ?? 0}
                size={29}
                isDay={currentIsDay}
                accentColor={getWeatherAccent(
                  weatherData?.code ?? 0,
                  currentIsDay,
                  weatherData?.time
                )}
              />
            </div>

            <div className="flex items-end justify-between gap-3">
              <div>
                <p className="text-4xl sm:text-5xl font-black tracking-tight">
                  {weatherData?.temperature !== null && weatherData?.temperature !== undefined && Number.isFinite(Number(weatherData.temperature))
                    ? `${Math.round(Number(weatherData.temperature))}°`
                    : "—"}
                </p>
                <p className="weather-muted text-[10px] mt-1">{location}</p>
              </div>
              <div className="text-right text-[10px] leading-5 weather-muted">
                <p>Wind: {weatherData?.wind !== null && weatherData?.wind !== undefined ? `${getDisplayValue(weatherData.wind)} km/h` : "—"}</p>
                <p>Humidity: {weatherData?.humidity !== null && weatherData?.humidity !== undefined && Number.isFinite(Number(weatherData.humidity)) ? `${Math.round(Number(weatherData.humidity))}%` : "—"}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="weather-location-panel rounded-xl border border-slate-700 bg-[#0b1723] p-4 min-w-0 flex flex-col justify-between">
          <div className="flex items-center gap-2 text-slate-300">
            <MapPin size={17} className="text-red-400 shrink-0" />
            <p className="weather-location-title text-xs">Monitoring Location</p>
          </div>

          <div className="mt-4">
            <p className="weather-location-title text-sm font-bold break-words">
              {location}
            </p>
            <p className="weather-location-detail text-[10px] mt-2">
              Latitude: {coordinates.latitude.toFixed(4)}
            </p>
            <p className="weather-location-detail text-[10px] mt-1">
              Longitude: {coordinates.longitude.toFixed(4)}
            </p>
          </div>
          <Link to="/weather" className="mt-4 inline-flex items-center gap-1 text-[10px] font-semibold text-blue-400 hover:text-blue-300">
            View local forecast <ArrowUpRight size={12} />
          </Link>
        </div>
      </div>

      <div className={`weather-aqi-panel mt-3 rounded-xl border ${aqiInfo.border} ${aqiInfo.bg} p-4`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs text-slate-300">European Air Quality Index</p>
            <p className="text-[9px] text-slate-400 mt-1">Air quality measurement for {location}</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-right">
              {loading ? (
                <div className="h-9 w-16 rounded bg-slate-700/60 animate-pulse" />
              ) : (
                <p className={`text-3xl font-black ${aqiInfo.color}`}>
                  {aqi !== null && aqi !== undefined ? Math.round(Number(aqi)) : "—"}
                </p>
              )}
              <p className={`text-xs font-bold ${aqiInfo.color}`}>{aqiInfo.label}</p>
            </div>
            <Gauge size={25} className={aqiInfo.color} />
          </div>
        </div>
        <p className="text-[9px] text-slate-400 mt-3">
          European AQI scale · Higher values indicate poorer air quality
        </p>
      </div>

      <div className="mt-4">
        <p className="text-xs font-semibold text-slate-300 mb-3">
          Atmospheric Pollutants
        </p>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {pollutants.map((item) => {
            const Icon = item.Icon;

            return (
              <div
                key={item.label}
                data-gsap-card
                className="dashboard-card weather-pollutant-card min-w-0 rounded-lg border border-slate-800 bg-[#0b1723] p-3"
              >
                <Icon size={16} className="text-blue-400 mb-2" />

                <p className="weather-pollutant-label text-[10px] text-slate-400">
                  {item.label}
                </p>

                <p className="weather-pollutant-value text-sm font-bold text-white mt-1">
                  {loading ? "..." : getDisplayValue(item.value)}
                </p>

                <p className="text-[9px] text-slate-500">
                  {item.unit}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 mt-4 pt-3 border-t border-slate-800">
        <span className="text-[9px] text-slate-500">
          Source: Existing Sankat-Mitra air-quality API
        </span>

        <span className="text-[9px] text-slate-500">
          Updated: {formatDate(lastUpdated)}
        </span>
      </div>
    </section>
  );
}

// =====================================================
// LATEST OFFICIAL ALERTS
// =====================================================

function LatestAlerts() {
  const [alerts, setAlerts] = useState([]);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [loading, setLoading] = useState(true);
    const {
    translationOpen,
    setTranslationOpen,
    selectedLanguage,
    translating,
    translationMessage,
    translateArticles,
    getTranslatedTitle,
    getTranslatedSummary,
  } = useDashboardTranslation();
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const loadAlerts = useCallback(async (forceRefresh = false) => {
    try {
      if (forceRefresh) setRefreshing(true);

      const params = new URLSearchParams({ limit: "5" });

      if (forceRefresh) {
        params.set("refresh", "true");
      }

      const response = await fetch(
        `${API_BASE}/api/alerts?${params.toString()}`,
        {
          headers: { Accept: "application/json" },
        }
      );

      if (!response.ok) {
        throw new Error(`Alert API returned HTTP ${response.status}`);
      }

      const data = await response.json();

      setAlerts(Array.isArray(data.alerts) ? data.alerts : []);
      setLastUpdated(data.last_updated || null);
      setError("");
    } catch (err) {
      setError(err.message || "Unable to load official alerts.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadAlerts();

    const interval = setInterval(() => {
      loadAlerts(false);
    }, 60000);

    return () => clearInterval(interval);
  }, [loadAlerts]);

  return (
    <section className="min-w-0 rounded-xl border border-slate-700/60 bg-slate-900/70 p-4 sm:p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-semibold text-white">
              Latest Official Alerts
            </h2>

            <span className="flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-1 text-[10px] font-medium text-emerald-400">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
              AUTO-REFRESH
            </span>
          </div>

          <p className="mt-1 text-xs text-slate-400">
            Verified official disaster warnings
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => setTranslationOpen((value) => !value)}
            disabled={translating || alerts.length === 0}
            title="Translate official alerts"
            aria-label="Translate official alerts"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-600 text-slate-300 transition hover:border-red-500 hover:text-white disabled:opacity-50"
          >
            <Languages size={16} />
          </button>

          <button
            type="button"
            onClick={() => loadAlerts(true)}
            disabled={refreshing}
            className="flex shrink-0 items-center gap-2 rounded-lg border border-slate-600 px-3 py-2 text-xs text-slate-300 transition hover:border-red-500 hover:text-white disabled:opacity-50"
          >
            <RefreshCw
              size={13}
              className={refreshing ? "animate-spin" : ""}
            />
            {refreshing ? "Refreshing..." : "Refresh"}
          </button>
        </div>
      </div>

      {translationOpen && (
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <select
            value={selectedLanguage}
            disabled={translating}
            onChange={(event) =>
              translateArticles(
                alerts,
                event.target.value,
                (article) => article.summary || ""
              )
            }
            className="max-w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 shadow-sm outline-none transition focus:border-blue-500 focus:ring-1 focus:ring-blue-500 disabled:opacity-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200"
          >
            <option value="original">Original language</option>
            {Object.entries(SUPPORTED_TRANSLATION_LANGUAGES).map(
              ([code, name]) => (
                <option key={code} value={code}>
                  {name}
                </option>
              )
            )}
          </select>

          {translating && (
            <span className="text-xs text-slate-400">
              Translating alerts...
            </span>
          )}
        </div>
      )}

      {translationMessage && (
        <p className="mb-3 text-xs text-slate-400" role="status">
          {translationMessage}
        </p>
      )}

      {error && (
        <div className="mb-3 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-300 break-words">
          Unable to retrieve official alerts: {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-3 py-3">
          {[1, 2].map((item) => (
            <div
              key={item}
              className="h-24 rounded-lg bg-slate-800/60 animate-pulse"
            />
          ))}
        </div>
      ) : alerts.length === 0 ? (
        <div className="rounded-lg border border-slate-700/50 bg-slate-800/30 py-8 text-center">
          <ShieldCheck
            size={28}
            className="mx-auto text-slate-500 mb-2"
          />

          <p className="text-sm text-slate-300">
            No verified official alerts available.
          </p>

          <p className="mt-1 text-xs text-slate-500">
            The feed will automatically check again.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {alerts.map((alert) => (
            <article
              key={[
                alert.id,
                alert.publisher,
                alert.title,
                alert.location,
              ].map((value) => String(value ?? "").trim()).join("::")}
              data-gsap-card
              className="dashboard-card min-w-0 rounded-lg border border-slate-700/50 bg-slate-800/40 p-3 sm:p-4"
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-md bg-red-500/10 px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-red-400">
                  {alert.disaster_type || alert.category || "Disaster Alert"}
                </span>

                {alert.severity && (
                  <span className="text-[10px] font-medium uppercase text-amber-400">
                    {alert.severity}
                  </span>
                )}

                {alert.alert_status && (
                  <span className="text-[10px] text-slate-400">
                    Status: {alert.alert_status}
                  </span>
                )}
              </div>

              <h3 className="mt-2 text-sm font-semibold text-white break-words">
                {getTranslatedTitle(alert, alert.summary || "") ||
                "Official disaster alert"}
              </h3>

              {alert.summary && (
                <p className="mt-1 line-clamp-2 text-xs leading-5 text-slate-400 break-words">
                  {getTranslatedSummary(alert, alert.summary || "")}
                </p>
              )}

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-500">
                <span>
                  {alert.location || "Location not specified"}
                </span>

                <span>{formatDate(alert.published_at)}</span>
              </div>

              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-slate-700/50 pt-2">
                <span className="text-[10px] text-slate-400">
                  Source: {alert.publisher || alert.source || "Official source"}
                </span>

                {alert.source_url && (
                  <a
                    href={alert.source_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1 text-[10px] font-medium text-red-400 hover:text-red-300"
                  >
                    View source
                    <ExternalLink size={11} />
                  </a>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-700/50 pt-3">
        <span className="text-[10px] text-slate-500">
          Auto-check: every 60 seconds
        </span>

        <span className="text-[10px] text-slate-500">
          Updated: {formatDate(lastUpdated)}
        </span>
      </div>
    </section>
  );
}

// =====================================================
// INDEPENDENT DISASTER NEWS
// =====================================================

function LatestNews() {
  const [news, setNews] = useState([]);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [loading, setLoading] = useState(true);
    const {
    translationOpen,
    setTranslationOpen,
    selectedLanguage,
    translating,
    translationMessage,
    translateArticles,
    getTranslatedTitle,
    getTranslatedSummary,
  } = useDashboardTranslation();
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const loadNews = useCallback(async (forceRefresh = false) => {
    try {
      if (forceRefresh) setRefreshing(true);

      const params = new URLSearchParams({ limit: "5" });

      if (forceRefresh) {
        params.set("refresh", "true");
      }

      const response = await fetch(
        `${API_BASE}/api/alerts/news?${params.toString()}`,
        {
          headers: { Accept: "application/json" },
        }
      );

      if (!response.ok) {
        throw new Error(`News API returned HTTP ${response.status}`);
      }

      const data = await response.json();

      setNews(Array.isArray(data.news) ? data.news : []);
      setLastUpdated(data.last_updated || null);
      setError("");
    } catch (err) {
      setError(err.message || "Unable to load disaster news.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadNews();

    const interval = setInterval(() => {
      loadNews(false);
    }, 120000);

    return () => clearInterval(interval);
  }, [loadNews]);

  const tickerItems = news.length ? [...news, ...news] : [];



  return (
    <section className="h-full min-w-0 rounded-xl border border-slate-700/60 bg-slate-900/70 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <Newspaper size={17} className="text-blue-400 shrink-0" />

            <h2 className="text-lg font-semibold text-white">
              Disaster News
            </h2>
          </div>

          <p className="mt-1 text-xs text-slate-400">
            Independent disaster-related news coverage
          </p>
        </div>

                <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => setTranslationOpen((value) => !value)}
            disabled={translating || news.length === 0}
            title="Translate disaster news"
            aria-label="Translate disaster news"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-600 text-slate-300 transition hover:border-blue-500 hover:text-white disabled:opacity-50"
          >
            <Languages size={16} />
          </button>

          <button
            type="button"
            onClick={() => loadNews(true)}
            disabled={refreshing}
            className="flex shrink-0 items-center gap-2 rounded-lg border border-slate-600 px-3 py-2 text-xs text-slate-300 transition hover:border-blue-500 hover:text-white disabled:opacity-50"
          >
            <RefreshCw
              size={13}
              className={refreshing ? "animate-spin" : ""}
            />
            {refreshing ? "Refreshing..." : "Refresh"}
          </button>
        </div>
      </div>

      {translationOpen && (
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <select
            value={selectedLanguage}
            disabled={translating}
            onChange={(event) =>
              translateArticles(
                news,
                event.target.value,
                (article) => article.summary || article.description || ""
              )
            }
            className="max-w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 shadow-sm outline-none transition focus:border-blue-500 focus:ring-1 focus:ring-blue-500 disabled:opacity-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200"
          >
            <option value="original">Original language</option>
            {Object.entries(SUPPORTED_TRANSLATION_LANGUAGES).map(
              ([code, name]) => (
                <option key={code} value={code}>
                  {name}
                </option>
              )
            )}
          </select>

          {translating && (
            <span className="text-xs text-slate-400">
              Translating news...
            </span>
          )}
        </div>
      )}

      {translationMessage && (
        <p className="mb-3 text-xs text-slate-400" role="status">
          {translationMessage}
        </p>
      )}

      {error && (
        <div className="mb-3 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-300 break-words">
          Unable to retrieve disaster news: {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-3">
          {[1, 2].map((item) => (
            <div
              key={item}
              className="h-20 rounded-lg bg-slate-800/60 animate-pulse"
            />
          ))}
        </div>
      ) : news.length === 0 ? (
        <div className="rounded-lg border border-slate-700/50 bg-slate-800/30 py-8 text-center">
          <Newspaper
            size={27}
            className="mx-auto text-slate-500 mb-2"
          />

          <p className="text-sm text-slate-300">
            No independent disaster news available.
          </p>

          <p className="mt-1 text-xs text-slate-500">
            The feed will automatically check again.
          </p>
        </div>
      ) : (
        <>
          <div className="mb-4 overflow-hidden rounded-lg border border-blue-500/20 bg-blue-500/5 py-3">
            <div className="flex items-center gap-3 px-3 mb-2">
              <span className="text-[9px] font-bold uppercase tracking-widest text-blue-400">
                News ticker
              </span>

              <span className="h-px flex-1 bg-blue-500/20" />
            </div>

            <div className="overflow-hidden whitespace-nowrap">
              <div className="ticker-track inline-flex min-w-max items-center">
                {tickerItems.map((item, index) => (
                  <span
                    key={`${item.title}-${index}`}
                    className="inline-flex items-center gap-3 px-5 text-xs text-slate-300"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-400 shrink-0" />
                    {getTranslatedTitle(
                      item,
                      item.summary || item.description || ""
                    )}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-3">
            {news.map((article, index) => (
              <article
                key={article.id || article.source_url || article.title || index}
                data-gsap-card
                className="dashboard-card min-w-0 rounded-lg border border-slate-700/50 bg-slate-800/40 p-3 sm:p-4"
              >
                <div className="min-w-0">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-blue-500/10 px-2 py-1 text-[10px] font-semibold uppercase text-blue-400">
                        {article.category || "Disaster News"}
                      </span>
                      <span className="text-[10px] text-slate-500">
                        {article.publisher || article.source || "News source"}
                      </span>
                    </div>

                    <h3 className="mt-2 text-sm font-semibold text-white break-words line-clamp-2">
                      {getTranslatedTitle(
                        article,
                        article.summary || article.description || ""
                      )}
                    </h3>

                    {(article.summary || article.description) && (
                      <p className="mt-1 text-xs leading-5 text-slate-400 line-clamp-2 break-words">
                        {getTranslatedSummary(
                          article,
                          article.summary || article.description || ""
                        )}
                      </p>
                    )}

                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[10px] text-slate-500">
                        {formatDate(article.published_at)}
                      </span>

                      {article.source_url && (
                        <a
                          href={article.source_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-1 text-[10px] font-medium text-blue-400 hover:text-blue-300"
                        >
                          Read story
                          <ExternalLink size={11} />
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-700/50 pt-3">
        <span className="text-[10px] text-slate-500">
          Independent news feed
        </span>

        <Link
          to="/news"
          className="text-[10px] font-semibold text-blue-400 hover:text-blue-300 flex items-center gap-1"
        >
          All news
          <ChevronRight size={12} />
        </Link>
      </div>

      <p className="mt-2 text-[9px] text-slate-600">
        Updated: {formatDate(lastUpdated)}
      </p>
    </section>
  );
}

// =====================================================
// QUICK ACCESS
// =====================================================

function QuickAccess() {
  return (
    <section className="h-full min-w-0 rounded-xl bg-[#111f2e] border border-slate-800 p-4 sm:p-5">
      <SectionHeading
        title="Quick Access"
        subtitle="Frequently used services"
      />

      <div className="grid grid-cols-2 gap-3">
        {quickActions.map((item) => {
          const Icon = item.Icon;

          return (
            <Link
              key={item.title}
              to={item.path}
              data-gsap-card
              className="dashboard-card block min-w-0 min-h-[115px] h-full rounded-xl bg-[#0b1723] border border-slate-800 p-3 group"
            >
              <div className={`${item.bg} ${item.color} w-9 h-9 rounded-lg flex items-center justify-center`}>
                <Icon size={19} />
              </div>

              <h3 className="text-xs font-semibold text-white mt-3 break-words">
                {item.title}
              </h3>

              <p className="text-[9px] text-slate-400 mt-1 break-words">
                {item.description}
              </p>

              <ArrowUpRight
                size={13}
                className="text-slate-500 mt-2 ml-auto group-hover:text-white transition"
              />
            </Link>
          );
        })}
      </div>
    </section>
  );
}

// =====================================================
// EMERGENCY SOS
// =====================================================

function EmergencySOS() {
  return (
    <section
      id="emergency-sos"
      className="emergency-sos relative overflow-hidden rounded-xl border border-red-500/30 bg-gradient-to-r from-red-950/70 via-[#111f2e] to-[#111f2e] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
    >
      <div className="absolute w-40 h-40 rounded-full border border-red-500/10 right-[20%] top-[-90px] pointer-events-none" />

      <div className="relative flex items-center gap-3 min-w-0">
        <div className="w-12 h-12 shrink-0 rounded-xl bg-red-600/20 flex items-center justify-center text-red-400">
          <Siren size={25} className="live-dot" />
        </div>

        <div className="min-w-0">
          <h2 className="text-sm font-bold text-white">
            Emergency Assistance
          </h2>

          <p className="text-[10px] text-slate-300 mt-1">
            Need immediate help? Access emergency services.
          </p>
        </div>
      </div>

      <div className="relative flex flex-wrap gap-2">
        <a
          href="tel:112"
          className="flex items-center justify-center gap-2 rounded-lg bg-red-600 hover:bg-red-700 px-4 py-2.5 text-xs font-bold text-white transition shadow-lg shadow-red-950/30"
        >
          <PhoneCall size={14} />
          Call 112
        </a>

        <Link
          to="/contacts"
          className="flex items-center justify-center gap-2 rounded-lg border border-slate-600 bg-slate-800 hover:bg-slate-700 px-4 py-2.5 text-xs text-white transition"
        >
          All Contacts
          <ArrowUpRight size={13} />
        </Link>
      </div>
    </section>
  );
}

// =====================================================
// FOOTER
// =====================================================

function DashboardFooter() {
  return (
    <footer className="border-t border-slate-800 mt-8 py-5 flex flex-col sm:flex-row justify-between gap-2 text-[10px] text-slate-500">
      <p>
        <span className="text-white font-semibold">
          Sankat-Mitra
        </span>
        {" "} | Predict • Alert • Protect
      </p>

      <p>
        Disaster preparedness is everyone's responsibility.
      </p>
    </footer>
  );
}

// =====================================================
// MAIN DASHBOARD
// =====================================================

export default function DashboardPage() {
  const dashboardRef = useRef(null);

  const { theme } = useTheme();

  const [location, setLocation] = useState(
    "Kolkata, West Bengal"
  );

  const [coordinates, setCoordinates] = useState({
    latitude: 22.5726,
    longitude: 88.3639,
  });

  const [locationAlerts, setLocationAlerts] = useState([]);
  const [locationAlertLoading, setLocationAlertLoading] = useState(false);
  const [locationAlertError, setLocationAlertError] = useState("");
  const [showLocationAlertPopup, setShowLocationAlertPopup] = useState(false);
  const [locationAlertArea, setLocationAlertArea] = useState("");
  const shownLocationAlertIds = useRef(new Set());

  const checkLocationAlerts = async (locality) => {
    setShowLocationAlertPopup(true);
    setLocationAlertLoading(true);
    setLocationAlertError("");
    setLocationAlerts([]);
    setLocationAlertArea(locality || "Your current area");

    try {
      const params = new URLSearchParams({
        limit: "20",
        refresh: "false",
      });

      // Use the detected locality/city, not the full address.
      if (locality) {
        params.set("location", locality);
      }

      const response = await fetch(
        `${API_BASE}/api/alerts?${params.toString()}`
      );

      if (!response.ok) {
        throw new Error("Unable to retrieve official disaster alerts.");
      }

      const data = await response.json();

      const alerts = Array.isArray(data.alerts) ? data.alerts : [];

      // Prevent previously displayed alerts from appearing again.
      const newAlerts = alerts.filter((alert) => {
        const id = alert.id || alert.source_url || alert.title;

        if (!id || shownLocationAlertIds.current.has(id)) {
          return false;
        }

        shownLocationAlertIds.current.add(id);
        return true;
      });

      setLocationAlerts(newAlerts);
    } catch (error) {
      setLocationAlertError(
        error.message || "Unable to check disaster alerts."
      );
    } finally {
      setLocationAlertLoading(false);
    }
  };

  useEffect(() => {
    const root = dashboardRef.current;
    if (!root) return;

    const motionQuery = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    );

    const ctx = gsap.context(() => {
      const hero = root.querySelector(".disaster-earth-hero");

      // Respect reduced-motion before creating any ScrollTrigger tweens.
      if (motionQuery.matches) {
        gsap.set(
          root.querySelectorAll(
            ".earth-hero-top, .earth-hero-main, .earth-scroll-prompt, .earth-hero-footer, [data-gsap-reveal], [data-gsap-card], [data-gsap-risk-bar]"
          ),
          {
            autoAlpha: 1,
            x: 0,
            y: 0,
            scale: 1,
            clearProps: "all",
          }
        );
        return;
      }

      // ===================================================
      // CINEMATIC HERO → SATELLITE TRANSITION
      // ===================================================

      const heroTransition = hero?.querySelector(
        ".earth-hero-transition-layer"
      );

      if (hero && heroTransition) {
        gsap.set(heroTransition, {
          transformOrigin: "center center",
          force3D: true,
        });

        gsap.to(heroTransition, {
          scale: 0.90,
          y: -35,
          opacity: 0.42,
          filter: "blur(1px)",
          ease: "none",

          scrollTrigger: {
            trigger: hero,
            start: "top top",
            end: "bottom 35%",
            scrub: 1.3,
            invalidateOnRefresh: true,
          },
        });
      }

      const heroItems = hero
        ? hero.querySelectorAll(
            ".earth-hero-top, .earth-hero-main, .earth-scroll-prompt, .earth-hero-footer"
          )
        : [];

      const revealElements = gsap.utils.toArray(
        root.querySelectorAll("[data-gsap-reveal]")
      );

      const cards = gsap.utils.toArray(
        root.querySelectorAll("[data-gsap-card]")
      );

      const riskBars = gsap.utils.toArray(
        root.querySelectorAll("[data-gsap-risk-bar]")
      );

      // Soft hero entrance. The hero never fades away on scroll.
      if (heroItems.length) {
        gsap.fromTo(
          heroItems,
          { autoAlpha: 0, y: 20 },
          {
            autoAlpha: 1,
            y: 0,
            duration: 0.9,
            stagger: 0.1,
            ease: "power2.out",
            clearProps: "transform,opacity,visibility",
          }
        );
      }

      // Very light Earth parallax.
      const earthVisual = hero?.querySelector(
        ".earth-canvas-layer"
      );

      if (hero && earthVisual) {
        gsap.to(earthVisual, {
          yPercent: 5,
          scale: 1.035,
          ease: "none",
          scrollTrigger: {
            trigger: hero,
            start: "top top",
            end: "bottom top",
            scrub: 1.5,
            invalidateOnRefresh: true,
          },
        });
      }

      // Lightweight section reveals: no blur and no large scale changes.
      revealElements.forEach((section) => {
        gsap.fromTo(
          section,
          {
            autoAlpha: 0,
            y: 34,
          },
          {
            autoAlpha: 1,
            y: 0,
            ease: "power2.out",
            immediateRender: false,
            scrollTrigger: {
              trigger: section,
              start: "top 90%",
              end: "top 66%",
              scrub: 1.2,
              invalidateOnRefresh: true,
            },
          }
        );
      });

      // Gentle card entrance.
      cards.forEach((card) => {
        gsap.fromTo(
          card,
          {
            autoAlpha: 0,
            y: 18,
          },
          {
            autoAlpha: 1,
            y: 0,
            ease: "power2.out",
            immediateRender: false,
            scrollTrigger: {
              trigger: card,
              start: "top 94%",
              end: "top 76%",
              scrub: 1,
              invalidateOnRefresh: true,
            },
          }
        );
      });

      // Risk bars animate only their horizontal scale.
      riskBars.forEach((bar) => {
        gsap.fromTo(
          bar,
          { scaleX: 0 },
          {
            scaleX: 1,
            ease: "power2.out",
            immediateRender: false,
            scrollTrigger: {
              trigger: bar,
              start: "top 95%",
              end: "top 72%",
              scrub: 1,
            },
          }
        );
      });

      ScrollTrigger.refresh();
    }, root);

    const refresh = () => ScrollTrigger.refresh();

    window.addEventListener("load", refresh);
    window.addEventListener("resize", refresh);

    const resizeObserver =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => ScrollTrigger.refresh())
        : null;

    resizeObserver?.observe(root);

    return () => {
      window.removeEventListener("load", refresh);
      window.removeEventListener("resize", refresh);
      resizeObserver?.disconnect();
      ctx.revert();
    };
  }, []);

  return (
    <>
      <TopNavigation />

      <div
        ref={dashboardRef}
        data-theme={theme}
        className="dashboard-page min-h-screen w-full overflow-x-hidden bg-[var(--app-bg)] text-[var(--app-text)] transition-colors duration-300"
      >
        <DashboardAnimationStyles />

        <ScrollProgress />

        <main className="relative w-full min-h-[calc(100vh-68px)] mt-0 pt-0">
          <div className="absolute inset-0 dashboard-grid pointer-events-none opacity-30" />

          {/* FULL-WIDTH HERO: directly attached to the navigation bar */}

          <div className="relative z-10 w-full m-0 p-0">
            <DashboardEarthHero
              location={location}
              setLocation={setLocation}
              setCoordinates={setCoordinates}
              theme={theme}
              onLocationDetected={checkLocationAlerts}
            />
          </div>

          {/* DASHBOARD CONTENT */}

          <div className="relative z-10 w-full max-w-[1800px] mx-auto px-3 sm:px-5 lg:px-8 pt-8 sm:pt-10 pb-7">

            {/* RISK OVERVIEW */}

            <Reveal>
              <div className="mb-7">
                <RiskOverview />
              </div>
            </Reveal>

            {/* SATELLITE MONITORING */}

            <Reveal>
              <div className="mb-7 min-w-0">
                <SectionHeading
                  title="Satellite Forecasting"
                  subtitle="Earth observation and satellite-based monitoring"
                />

                <div className="min-w-0 rounded-2xl overflow-hidden border border-slate-700/60 bg-[#111f2e]">
                  <DeferredSatellitePanel />
                </div>
              </div>
            </Reveal>

            {/* EMERGENCY SOS */}

            <Reveal>
              <div className="mb-7">
                <EmergencySOS />
              </div>
            </Reveal>

            {/* OFFICIAL ALERTS AND TEXT-ONLY NEWS */}

            <div className="grid min-w-0 grid-cols-1 xl:grid-cols-2 gap-5 mb-7 items-start">
              <Reveal>
                <LatestAlerts />
              </Reveal>

              <Reveal delay={100}>
                <LatestNews />
              </Reveal>
            </div>

            {/* WEATHER AND QUICK ACCESS */}

            <div className="grid min-w-0 grid-cols-1 xl:grid-cols-2 gap-5 items-stretch">
              <Reveal>
                <WeatherSnapshot
                  coordinates={coordinates}
                  location={location}
                />
              </Reveal>

              <Reveal delay={100}>
                <QuickAccess />
              </Reveal>
            </div>

            {/* FOOTER */}

            <Reveal>
              <DashboardFooter />
            </Reveal>
          </div>
        </main>
        {showLocationAlertPopup && (
          <div className="location-alert-overlay">
            <div className="location-alert-popup">
              <div className="location-alert-header">
                <div>
                  <h2>Official Disaster Alerts</h2>
                  <p>{locationAlertArea}</p>
                </div>

                <button
                  type="button"
                  onClick={() => setShowLocationAlertPopup(false)}
                  aria-label="Close disaster alerts"
                >
                  ×
                </button>
              </div>

              {locationAlertLoading ? (
                <p>Checking for official disaster alerts...</p>
              ) : locationAlertError ? (
                <p>{locationAlertError}</p>
              ) : locationAlerts.length === 0 ? (
                <p>No new matching official disaster alerts found.</p>
              ) : (
                <div className="location-alert-list">
                  {locationAlerts.map((alert, index) => (
                    <article
                      key={alert.id || alert.source_url || index}
                      className="location-alert-item"
                    >
                      <h3>{alert.title}</h3>

                      <p>
                        {alert.disaster_type || alert.category || "Disaster Alert"}
                      </p>

                      {alert.severity && (
                        <span>{alert.severity}</span>
                      )}

                      {alert.location && <p>{alert.location}</p>}

                      {alert.summary && <p>{alert.summary}</p>}

                      {alert.source_url && (
                        <a
                          href={alert.source_url}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          View Official Source
                        </a>
                      )}
                    </article>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </>
  );
}