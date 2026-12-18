
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

import {
  Newspaper,
  Search,
  RefreshCw,
  ExternalLink,
  CalendarDays,
  MapPin,
  ShieldCheck,
  AlertTriangle,
  Waves,
  Wind,
  ThermometerSun,
  Mountain,
  CloudRain,
  Activity,
  Filter,
  Clock,
  Radio,
  Flame,
  Languages,
} from "lucide-react";

import TopNavigation from "../components/TopNavigation";
import { useTheme } from "../context/ThemeContext";

import "../layouts/news-page.css";

gsap.registerPlugin(ScrollTrigger);

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || ""
).replace(/\/$/, "");

const categories = [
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

const categoryIcons = {
  Flood: Waves,
  Cyclone: Wind,
  Earthquake: Activity,
  "Heavy Rain": CloudRain,
  Landslide: Mountain,
  Drought: ThermometerSun,
  Heatwave: Flame,
  Wildfire: Flame,
  Other: Newspaper,
};

const officialSources = [
  {
    name: "NDMA SACHET",
    description: "National and state disaster alerts",
    url: "https://sachet.ndma.gov.in/",
    type: "Official alerts",
  },
  {
    name: "NDRF",
    description: "Rescue operations and disaster updates",
    url: "https://ndrf.gov.in/en/event/latest-updates",
    type: "Government",
  },
  {
    name: "PIB",
    description: "Government press releases",
    url: "https://pib.gov.in/",
    type: "Government",
  },
  {
    name: "NDRF News Clippings",
    description: "Reports from external news publishers",
    url: "https://ndrf.gov.in/en/news-clippings.html",
    type: "News references",
  },
];

/* ==========================================
   DISASTER CATEGORY KEYWORDS
========================================== */

const disasterKeywords = {
  Flood: [
    "flood",
    "floods",
    "flooding",
    "flash flood",
    "flash flooding",
    "river overflow",
    "inundation",
    "waterlogging",
    "urban flooding",
  ],

  Cyclone: [
    "cyclone",
    "tropical storm",
    "tropical cyclone",
    "hurricane",
    "typhoon",
    "storm surge",
  ],

  Earthquake: [
    "earthquake",
    "seismic",
    "tremor",
    "aftershock",
    "magnitude",
  ],

  "Heavy Rain": [
    "heavy rain",
    "heavy rainfall",
    "extremely heavy rain",
    "rainstorm",
    "cloudburst",
    "intense rainfall",
    "torrential rain",
    "excessive rainfall",
  ],

  Landslide: [
    "landslide",
    "landslides",
    "mudslide",
    "rockslide",
    "slope failure",
    "debris flow",
  ],

  Drought: [
    "drought",
    "water scarcity",
    "water shortage",
    "dry spell",
    "dry conditions",
  ],

  Heatwave: [
    "heatwave",
    "heat wave",
    "extreme heat",
    "heat stress",
    "high temperature",
    "record temperature",
  ],

  Wildfire: [
    "wildfire",
    "forest fire",
    "forest fires",
    "bushfire",
    "vegetation fire",
  ],

  Avalanche: [
    "avalanche",
    "snow slide",
    "snow avalanche",
  ],

  "Cold Wave": [
    "cold wave",
    "coldwave",
    "extreme cold",
    "cold spell",
    "severe cold",
  ],

  Fog: [
    "dense fog",
    "heavy fog",
    "thick fog",
    "low visibility",
  ],

  "Heavy Snow": [
    "heavy snow",
    "heavy snowfall",
    "blizzard",
    "snowstorm",
    "snowfall",
  ],

  Thunderstorm: [
    "thunderstorm",
    "thunderstorms",
    "lightning",
    "lightning strike",
    "hailstorm",
    "hail storm",
  ],

  Tsunami: [
    "tsunami",
    "tidal wave",
    "tsunami warning",
  ],
};

/* ==========================================
   DATE FORMATTER
========================================== */

function formatDate(value) {
  if (!value) return "Date unavailable";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Date unavailable";
  }

  return date.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/* ==========================================
   DISASTER FILTER HELPERS
========================================== */

function normalizeText(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/[_-]/g, " ")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function containsKeyword(text, keyword) {
  const normalizedText = ` ${normalizeText(text)} `;
  const normalizedKeyword = ` ${normalizeText(keyword)} `;

  return normalizedText.includes(normalizedKeyword);
}

function getArticleText(article) {
  return [
    article.category,
    article.title,
    article.summary,
    article.description,
    article.content,
    article.publisher,
    article.source,
    article.location,
  ]
    .filter(Boolean)
    .join(" ");
}

function getArticleCategories(article) {
  const detectedCategories = new Set();

  const explicitCategory = normalizeText(article.category);

  // Check the category supplied by the API.
  for (const category of categories) {
    if (category === "All" || category === "Other") continue;

    if (
      explicitCategory === normalizeText(category) ||
      (disasterKeywords[category] || []).some((keyword) =>
        containsKeyword(explicitCategory, keyword)
      )
    ) {
      detectedCategories.add(category);
    }
  }

  // Detect disaster types from the article text.
  const articleText = getArticleText(article);

  for (const [category, keywords] of Object.entries(
    disasterKeywords
  )) {
    if (
      keywords.some((keyword) =>
        containsKeyword(articleText, keyword)
      )
    ) {
      detectedCategories.add(category);
    }
  }

  // Classify unrecognized articles as Other.
  if (detectedCategories.size === 0) {
    detectedCategories.add("Other");
  }

  return detectedCategories;
}

/* ==========================================
   NEWS THEME STYLES
========================================== */

function NewsThemeStyles() {
  return (
    <style>{`
      .news-page {
        transition: background-color 300ms ease, color 300ms ease;
      }

      .news-page[data-theme="light"] {
        background: #f1f5f9 !important;
        color: #172033 !important;
        color-scheme: light;
      }

      .news-page[data-theme="light"] .gsap-news-header {
        background: linear-gradient(
          135deg,
          #ffffff 0%,
          #f1f5f9 55%,
          #e8eef7 100%
        ) !important;
        border-color: #d5deea !important;
        box-shadow: 0 15px 40px rgba(15, 23, 42, 0.08);
      }

      .news-page[data-theme="light"] .gsap-news-title.text-3xl,
      .news-page[data-theme="light"] .gsap-news-title.text-4xl {
        color: #172033 !important;
      }

      .news-page[data-theme="light"] .gsap-news-header p {
        color: #64748b !important;
      }

      .news-page[data-theme="light"] .gsap-news-stat {
        background: #ffffff !important;
        border-color: #dbe3ee !important;
        box-shadow: 0 8px 24px rgba(15, 23, 42, 0.04);
      }

      .news-page[data-theme="light"] .gsap-news-stat .text-white {
        color: #172033 !important;
      }

      .news-page[data-theme="light"] .gsap-news-stat .text-slate-400,
      .news-page[data-theme="light"] .gsap-news-stat .text-slate-500 {
        color: #64748b !important;
      }

      .news-page[data-theme="light"] input {
        background: #ffffff !important;
        color: #172033 !important;
        border-color: #cbd5e1 !important;
      }

      .news-page[data-theme="light"] input::placeholder {
        color: #94a3b8 !important;
      }

      .news-page[data-theme="light"] input:focus {
        border-color: #ef4444 !important;
      }

      .news-page[data-theme="light"] .space-y-4 > div:first-child {
        color: #334155 !important;
      }

      .news-page[data-theme="light"] button.border-slate-700.bg-\\[\\#0d1b2a\\] {
        background: #ffffff !important;
        color: #475569 !important;
        border-color: #dbe3ee !important;
      }

      .news-page[data-theme="light"] button.border-slate-700.bg-\\[\\#0d1b2a\\]:hover {
        background: #f1f5f9 !important;
        color: #172033 !important;
      }

      .news-page[data-theme="light"] button.bg-red-600 {
        color: #ffffff !important;
      }

      .news-page[data-theme="light"] h2.text-white,
      .news-page[data-theme="light"] h3.text-white {
        color: #172033 !important;
      }

      .news-page[data-theme="light"] .text-slate-400,
      .news-page[data-theme="light"] .text-slate-500 {
        color: #64748b !important;
      }

      .news-page[data-theme="light"] .news-card {
        background: #ffffff !important;
        color: #172033 !important;
        border-color: #dbe3ee !important;
        box-shadow: 0 10px 28px rgba(15, 23, 42, 0.06);
      }

      .news-page[data-theme="light"] .news-card h3 {
        color: #172033 !important;
      }

      .news-page[data-theme="light"] .news-card h3:hover {
        color: #dc2626 !important;
      }

      .news-page[data-theme="light"] .news-card p {
        color: #64748b !important;
      }

      .news-page[data-theme="light"] .news-card .text-slate-300 {
        color: #475569 !important;
      }

      .news-page[data-theme="light"] .news-card .text-slate-500 {
        color: #64748b !important;
      }

      .news-page[data-theme="light"] .news-card .border-slate-700\\/60 {
        border-color: #e2e8f0 !important;
      }

      .news-page[data-theme="light"] .news-card .bg-slate-800 {
        background: #f1f5f9 !important;
      }

      .news-page[data-theme="light"] .news-card .text-white {
        color: #172033 !important;
      }

      .news-page[data-theme="light"] .news-card a {
        color: #172033 !important;
        background: #f1f5f9 !important;
        border-color: #cbd5e1 !important;
      }

      .news-page[data-theme="light"] .news-card a:hover {
        background: #e2e8f0 !important;
        border-color: #ef4444 !important;
      }

      .news-page[data-theme="light"] .news-source-card {
        background: #ffffff !important;
        border-color: #dbe3ee !important;
      }

      .news-page[data-theme="light"] .news-source-card h3 {
        color: #172033 !important;
      }

      .news-page[data-theme="light"] .news-source-card p {
        color: #64748b !important;
      }

      .news-page[data-theme="light"] .news-source-card:hover {
        background: #f8fafc !important;
        border-color: #94a3b8 !important;
      }

      .news-page[data-theme="light"] .bg-\\[\\#0d1b2a\\] {
        background: #ffffff !important;
      }

      .news-page[data-theme="light"] .border-slate-700 {
        border-color: #dbe3ee !important;
      }

      .news-page[data-theme="light"] .text-white {
        color: #172033 !important;
      }

      .news-page[data-theme="light"] button.bg-red-600,
      .news-page[data-theme="light"] button.bg-red-600 .text-white {
        color: #ffffff !important;
      }

      .news-page[data-theme="light"] .bg-red-950\\/20 {
        background: #fef2f2 !important;
      }

      .news-page[data-theme="light"] .bg-emerald-950\\/20 {
        background: #ecfdf5 !important;
        border-color: #a7f3d0 !important;
      }

      .news-page[data-theme="light"] .text-emerald-100\\/70,
      .news-page[data-theme="light"] .text-emerald-300 {
        color: #047857 !important;
      }

      .news-page[data-theme="light"] footer {
        border-color: #dbe3ee !important;
        color: #64748b !important;
      }

      @media (prefers-reduced-motion: reduce) {
        .news-page {
          transition: none;
        }
      }
    `}</style>
  );
}

/* ==========================================
   NEWS CARD
========================================== */

function NewsCard({ article, targetLanguage }) {
  const category = article.category || "Other";
  const Icon = categoryIcons[category] || Newspaper;

  const isTranslated =
    targetLanguage !== "original" &&
    article.translation_status === "success" &&
    article.target_language === targetLanguage;

  const displayTitle = isTranslated
    ? article.translated_title
    : article.original_title || article.title;

  const displaySummary = isTranslated
    ? article.translated_summary
    : article.original_summary || article.summary || "";

  return (
    <article className="news-card gsap-news-card group flex h-full flex-col rounded-2xl border border-slate-700/60 bg-[#0d1b2a] p-5 shadow-lg transition duration-300 hover:-translate-y-1 hover:border-slate-500 hover:shadow-xl">

      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="inline-flex items-center gap-2 rounded-full border border-slate-600/50 bg-slate-800 px-3 py-1 text-xs font-semibold text-slate-300">
          <Icon size={14} />
          {category}
        </span>

        <span className="rounded-full border border-blue-500/30 bg-blue-500/10 px-3 py-1 text-xs font-semibold text-blue-300">
          News Article
        </span>
      </div>

      <h3 className="mt-4 text-lg font-bold leading-7 text-white transition group-hover:text-red-300">
        {displayTitle || "Untitled report"}
      </h3>

      {displaySummary && (
        <p className="mt-3 whitespace-pre-line text-sm leading-6 text-slate-400">
          {displaySummary}
        </p>
      )}

      {isTranslated && (
        <span className="mt-4 inline-flex w-fit items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-400">
          <Languages size={13} />
          Translated into {SUPPORTED_LANGUAGE_NAMES[targetLanguage] || targetLanguage}
        </span>
      )}

      <div className="mt-4 flex flex-wrap gap-3 text-xs text-slate-500">
        {article.location && (
          <span className="flex items-center gap-1">
            <MapPin size={13} />
            {article.location}
          </span>
        )}

        <span className="flex items-center gap-1">
          <CalendarDays size={13} />
          {formatDate(article.published_at)}
        </span>
      </div>

      <div className="mt-auto mt-5 border-t border-slate-700/60 pt-4">
        <div className="mb-3 flex items-center justify-between gap-2">
          <span className="flex items-center gap-2 text-sm font-semibold text-slate-300">
            <ShieldCheck size={15} className="text-emerald-400" />
            {article.publisher || "Unknown publisher"}
          </span>

          {article.verified && (
            <span className="text-xs text-emerald-400">
              Source verified
            </span>
          )}
        </div>

        {article.source_url ? (
          <a
            href={article.source_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-600 bg-slate-800 px-4 py-3 text-sm font-semibold text-white transition hover:border-red-500/50 hover:bg-slate-700"
          >
            Read Original Publication
            <ExternalLink size={15} />
          </a>
        ) : (
          <span className="block rounded-xl bg-slate-800 px-4 py-3 text-center text-sm text-slate-500">
            Original link unavailable
          </span>
        )}
      </div>
    </article>
  );
}

/* ==========================================
   OFFICIAL SOURCE CARD
========================================== */

function SourceCard({ source }) {
  return (
    <a
      href={source.url}
      target="_blank"
      rel="noopener noreferrer"
      className="news-source-card flex items-center justify-between gap-3 rounded-xl border border-slate-700/60 bg-[#0d1b2a] p-4 transition hover:border-slate-500 hover:bg-slate-800"
    >
      <div>
        <h3 className="font-semibold text-white">
          {source.name}
        </h3>

        <p className="mt-1 text-xs leading-5 text-slate-400">
          {source.description}
        </p>

        <span className="mt-2 inline-block text-xs text-emerald-400">
          {source.type}
        </span>
      </div>

      <ExternalLink
        size={17}
        className="shrink-0 text-slate-400"
      />
    </a>
  );
}

/* ==========================================
   MAIN NEWS PAGE
========================================== */

export default function NewsPage() {
  const { theme } = useTheme();
  const [selectedLanguage, setSelectedLanguage] = useState("original");
  const [articles, setArticles] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState(null);

  const pageRef = useRef(null);
  const cardsRef = useRef(null);

  // ==========================================
  // FETCH DISASTER NEWS
  // ==========================================

  const fetchNews = useCallback(async (
    forceRefresh = false,
    targetLanguage = "original"
  ) => {
    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams({
        limit: "100",
        language: targetLanguage,
      });

      if (forceRefresh) {
        params.set("refresh", "true");
      }

      const response = await fetch(
        `${API_BASE_URL}/api/alerts/news?${params.toString()}`,
        {
          headers: {
            Accept: "application/json",
          },
        }
      );

      if (!response.ok) {
        throw new Error(
          `Disaster news API returned HTTP ${response.status}`
        );
      }

      const data = await response.json();

      setArticles(
        Array.isArray(data.news) ? data.news : []
      );

      setLastUpdated(data.last_updated || null);
    } catch (err) {
      console.error("Disaster news loading failed:", err);

      setError(
        err.message ||
          "Unable to connect to the disaster news service."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  // ==========================================
  // INITIAL LOAD
  // ==========================================

  useEffect(() => {
    fetchNews();
  }, [fetchNews]);

  // ==========================================
  // CATEGORY AND SEARCH FILTERING
  // ==========================================

  const filteredArticles = useMemo(() => {
    const query = normalizeText(search);

    return articles.filter((article) => {
      const articleCategories = getArticleCategories(article);

      const matchesCategory =
        selectedCategory === "All" ||
        articleCategories.has(selectedCategory);

      const searchableFields = [
        article.title,
        article.summary,
        article.original_title,
        article.original_summary,
        article.translated_title,
        article.translated_summary,
        article.description,
        article.content,
        article.publisher,
        article.source,
        article.location,
        article.category,
      ];

      const searchableText = normalizeText(
        searchableFields.filter(Boolean).join(" ")
      );

      const matchesSearch =
        !query || searchableText.includes(query);

      return matchesCategory && matchesSearch;
    });
  }, [articles, selectedCategory, search]);

  // ==========================================
  // UNIQUE DISASTER CATEGORY COUNT
  // ==========================================

  const categoryCount = useMemo(() => {
    const detectedCategories = new Set();

    articles.forEach((article) => {
      getArticleCategories(article).forEach((category) => {
        detectedCategories.add(category);
      });
    });

    return detectedCategories.size;
  }, [articles]);

  // ==========================================
  // GSAP PAGE ENTRANCE ANIMATION
  // ==========================================

  useEffect(() => {
    const page = pageRef.current;

    if (!page) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (prefersReducedMotion) return;

    const ctx = gsap.context(() => {
      gsap.from(".gsap-news-header", {
        opacity: 0,
        y: 45,
        duration: 1,
        ease: "power3.out",
      });

      gsap.from(".gsap-news-kicker", {
        opacity: 0,
        y: 15,
        duration: 0.7,
        delay: 0.2,
        ease: "power2.out",
      });

      gsap.from(".gsap-news-title", {
        opacity: 0,
        y: 30,
        duration: 0.9,
        delay: 0.25,
        ease: "power3.out",
      });

      gsap.from(".gsap-news-actions", {
        opacity: 0,
        y: 20,
        duration: 0.7,
        delay: 0.4,
        ease: "power3.out",
      });

      gsap.from(".gsap-news-stat", {
        opacity: 0,
        y: 35,
        scale: 0.96,
        duration: 0.75,
        stagger: 0.15,
        delay: 0.25,
        ease: "power3.out",
      });

      gsap.from(".gsap-news-search", {
        opacity: 0,
        y: 25,
        duration: 0.7,
        delay: 0.35,
        ease: "power2.out",
      });


      const filterBox = page.querySelector(".gsap-news-filter-box");
      const filterButtons = page.querySelectorAll(
        ".gsap-news-filter-option"
      );

      if (filterBox) {
        gsap.fromTo(
          filterBox,
          {
            opacity: 0,
            y: 35,
            scale: 0.97,
          },
          {
            opacity: 1,
            y: 0,
            scale: 1,
            duration: 0.8,
            delay: 0.35,
            ease: "power3.out",
            scrollTrigger: {
              trigger: filterBox,
              start: "top 88%",
              toggleActions: "play none none none",
            },
          }
        );
      }

      if (filterButtons.length) {
        gsap.fromTo(
          filterButtons,
          {
            opacity: 0,
            y: 15,
            scale: 0.94,
          },
          {
            opacity: 1,
            y: 0,
            scale: 1,
            duration: 0.45,
            stagger: 0.045,
            ease: "back.out(1.5)",
            scrollTrigger: {
              trigger: filterBox,
              start: "top 85%",
              toggleActions: "play none none none",
            },
          }
        );
      }
      gsap.from(".gsap-news-section-heading", {
        opacity: 0,
        y: 25,
        duration: 0.75,
        scrollTrigger: {
          trigger: ".gsap-news-section-heading",
          start: "top 90%",
          once: true,
        },
      });

      gsap.from(".news-source-card", {
        opacity: 0,
        y: 35,
        duration: 0.7,
        stagger: 0.12,
        ease: "power2.out",
        scrollTrigger: {
          trigger: ".gsap-source-section",
          start: "top 85%",
          once: true,
        },
      });

      gsap.from(".gsap-news-transparency", {
        opacity: 0,
        y: 35,
        duration: 0.8,
        ease: "power3.out",
        scrollTrigger: {
          trigger: ".gsap-news-transparency",
          start: "top 90%",
          once: true,
        },
      });

      gsap.from(".gsap-news-footer", {
        opacity: 0,
        y: 20,
        duration: 0.7,
        scrollTrigger: {
          trigger: ".gsap-news-footer",
          start: "top 95%",
          once: true,
        },
      });
    }, page);

    return () => {
      ctx.revert();
    };
  }, []);

  // ==========================================
  // GSAP NEWS CARD ANIMATION
  // ==========================================

  useEffect(() => {
    const container = cardsRef.current;

    if (!container) return;

    const cards = container.querySelectorAll(".gsap-news-card");

    if (!cards.length) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (prefersReducedMotion) return;

    const animation = gsap.fromTo(
      cards,
      {
        opacity: 0,
        y: 35,
        scale: 0.97,
      },
      {
        opacity: 1,
        y: 0,
        scale: 1,
        duration: 0.65,
        stagger: 0.07,
        ease: "power3.out",
        clearProps: "transform",
      }
    );

    return () => {
      animation.kill();
    };
  }, [filteredArticles, loading]);

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <>
      <TopNavigation />

      <main
        ref={pageRef}
        className="news-page min-h-screen bg-[#07111b] px-4 py-8 text-white sm:px-6 lg:px-8"
        data-theme={theme}
      >
        <NewsThemeStyles />

        <div className="mx-auto max-w-7xl">

          {/* HEADER */}

          <section className="gsap-news-header relative mb-8 overflow-hidden rounded-3xl border border-slate-700/60 bg-gradient-to-br from-[#10263b] via-[#0d1b2a] to-[#07111b] p-6 shadow-xl sm:p-8">
            <div className="news-header-glow pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-red-600/10 blur-3xl" />

            <div className="relative max-w-3xl">
              <div className="gsap-news-kicker mb-4 inline-flex items-center gap-2 rounded-full border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-sm font-medium text-red-300">
                <Newspaper size={16} />
                Disaster Intelligence News
              </div>

              <h1 className="gsap-news-title text-3xl font-bold tracking-tight sm:text-4xl">
                Disaster News & Updates
              </h1>

              <p className="gsap-news-title mt-3 text-sm leading-7 text-slate-400 sm:text-base">
                Follow disaster-related reports, government
                announcements and emergency updates from their
                original publishers.
              </p>

              <div className="gsap-news-actions mt-6 flex flex-wrap items-center gap-3">
                <button
                  onClick={() => fetchNews(true)}
                  disabled={loading}
                  className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <RefreshCw
                    size={16}
                    className={loading ? "animate-spin" : ""}
                  />
                  Refresh News
                </button>

                <span className="flex items-center gap-2 text-xs text-slate-400">
                  <Radio size={15} className="text-emerald-400" />
                  Publisher-linked news feed
                </span>
              </div>
            </div>
          </section>

          {/* STATISTICS */}

          <section className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="gsap-news-stat rounded-2xl border border-slate-700/60 bg-[#0d1b2a] p-5">
              <div className="flex items-center justify-between">
                <span className="text-sm text-slate-400">
                  Total Reports
                </span>
                <Newspaper className="text-blue-400" size={20} />
              </div>

              <p className="mt-3 text-3xl font-bold text-white">
                {articles.length}
              </p>

              <p className="mt-1 text-xs text-slate-500">
                Loaded from connected sources
              </p>
            </div>

            <div className="gsap-news-stat rounded-2xl border border-slate-700/60 bg-[#0d1b2a] p-5">
              <div className="flex items-center justify-between">
                <span className="text-sm text-slate-400">
                  News Articles
                </span>
                <Newspaper className="text-cyan-400" size={20} />
              </div>

              <p className="mt-3 text-3xl font-bold text-white">
                {articles.length}
              </p>

              <p className="mt-1 text-xs text-slate-500">
                Original publisher reports
              </p>
            </div>

            <div className="gsap-news-stat rounded-2xl border border-slate-700/60 bg-[#0d1b2a] p-5">
              <div className="flex items-center justify-between">
                <span className="text-sm text-slate-400">
                  Disaster Categories
                </span>
                <AlertTriangle
                  className="text-amber-400"
                  size={20}
                />
              </div>

              <p className="mt-3 text-3xl font-bold text-white">
                {categoryCount}
              </p>

              <p className="mt-1 text-xs text-slate-500">
                Categories represented in current news
              </p>
            </div>
          </section>

          {/* SEARCH */}

          <section className="gsap-news-search mb-6">
            <div className="relative">
              <Search
                size={19}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
              />

              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search disaster, location, headline or publisher..."
                className="w-full rounded-xl border border-slate-700 bg-[#0d1b2a] py-4 pl-12 pr-4 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-red-500"
              />
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <label
                htmlFor="news-language"
                className="text-sm font-semibold text-slate-300"
              >
                Translate news:
              </label>

              <select
                id="news-language"
                value={selectedLanguage}
                disabled={loading}
                onChange={(event) => {
                  const language = event.target.value;

                  setSelectedLanguage(language);
                  fetchNews(false, language);
                }}
                className="min-w-52 rounded-xl border border-slate-700 bg-[#0d1b2a] px-4 py-3 text-sm text-white outline-none transition focus:border-red-500 disabled:opacity-50"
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

              <span className="text-xs text-slate-500">
                Select a language to translate disaster news.
              </span>
            </div>
          </section>

          {/* CATEGORY FILTERS */}

          <section className="news-disaster-filter gsap-news-filter-box mb-8 rounded-2xl border border-slate-700/60 bg-[#0d1b2a] p-5">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-sm font-bold text-white">
                <Filter size={18} className="text-red-400" />
                Filter by Disaster
              </div>

              {selectedCategory !== "All" && (
                <button
                  type="button"
                  onClick={() => setSelectedCategory("All")}
                  className="text-xs font-semibold text-red-400 hover:text-red-300"
                >
                  Reset filter
                </button>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              {categories.map((category) => {
                const Icon = categoryIcons[category];

                const active = selectedCategory === category;

                return (
                  <button
                    key={category}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setSelectedCategory(category)}
                    className={`gsap-news-filter-option inline-flex cursor-pointer items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-all duration-200 ${
                      active
                        ? "border-red-500 bg-red-600 text-white shadow-lg shadow-red-950/30"
                        : "border-slate-600 bg-slate-900 text-slate-300 hover:border-red-500 hover:bg-slate-800 hover:text-white"
                    }`}
                  >
                    {Icon && <Icon size={15} />}
                    {category}
                  </button>
                );
              })}
            </div>

            <p className="mt-4 text-xs text-slate-400">
              Showing {filteredArticles.length} of {articles.length} reports
            </p>
          </section>

          {/* NEWS LIST */}

          <section className="mb-12">
            <div className="gsap-news-section-heading mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-2xl font-bold text-white">
                  Latest Disaster Updates
                </h2>

                <p className="mt-1 text-sm text-slate-400">
                  {filteredArticles.length} matching reports
                </p>

                {(selectedCategory !== "All" || search.trim() !== "") && (
                  <button
                    onClick={() => {
                      setSelectedCategory("All");
                      setSearch("");
                    }}
                    className="mt-3 inline-flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs font-semibold text-red-400 transition hover:bg-red-500/20"
                  >
                    <RefreshCw size={13} />
                    Clear all filters
                  </button>
                )}
              </div>

              {lastUpdated && (
                <span className="flex items-center gap-2 text-xs text-slate-500">
                  <Clock size={14} />
                  Updated: {formatDate(lastUpdated)}
                </span>
              )}
            </div>

            {loading && (
              <div className="rounded-2xl border border-slate-700 bg-[#0d1b2a] p-10 text-center">
                <RefreshCw
                  size={28}
                  className="mx-auto animate-spin text-red-400"
                />

                <p className="mt-4 font-semibold text-white">
                  Loading disaster updates...
                </p>

                <p className="mt-2 text-sm text-slate-400">
                  Connecting to the Sankat-Mitra news service.
                </p>
              </div>
            )}

            {!loading && error && (
              <div className="rounded-2xl border border-red-500/30 bg-red-950/20 p-7 text-center">
                <AlertTriangle
                  size={28}
                  className="mx-auto text-red-400"
                />

                <p className="mt-3 font-semibold text-white">
                  News service unavailable
                </p>

                <p className="mt-2 text-sm text-slate-400">
                  {error}
                </p>

                <button
                  onClick={() => fetchNews(true, selectedLanguage)}
                  className="mt-5 rounded-xl bg-red-600 px-5 py-3 text-sm font-bold text-white hover:bg-red-700"
                >
                  Try Again
                </button>
              </div>
            )}

            {!loading && !error && filteredArticles.length === 0 && (
              <div className="rounded-2xl border border-slate-700 bg-[#0d1b2a] p-10 text-center">
                <Newspaper
                  size={32}
                  className="mx-auto text-slate-500"
                />

                <h3 className="mt-4 font-semibold text-white">
                  No matching reports found
                </h3>

                <p className="mt-2 text-sm text-slate-400">
                  Try another category or search term.
                </p>
              </div>
            )}

            {!loading && !error && filteredArticles.length > 0 && (
              <div
                ref={cardsRef}
                className="grid grid-cols-1 gap-5 lg:grid-cols-2"
              >
                {filteredArticles.map((article, index) => (
                  <NewsCard
                    key={
                      article.id ||
                      article.source_url ||
                      `${article.title}-${index}`
                    }
                    article={article}
                    targetLanguage={selectedLanguage}
                  />
                ))}
              </div>
            )}
          </section>

          {/* OFFICIAL AND AUTHORIZED SOURCES */}

          <section className="gsap-source-section mb-8">
            <div className="mb-5">
              <h2 className="text-2xl font-bold text-white">
                Official & Authorized Sources
              </h2>

              <p className="mt-1 text-sm text-slate-400">
                Open the original publisher or government source.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {officialSources.map((source) => (
                <SourceCard key={source.name} source={source} />
              ))}
            </div>
          </section>

          {/* TRANSPARENCY */}

          <section className="gsap-news-transparency rounded-2xl border border-emerald-500/20 bg-emerald-950/20 p-5">
            <div className="flex gap-3">
              <ShieldCheck
                size={22}
                className="mt-0.5 shrink-0 text-emerald-400"
              />

              <div>
                <h3 className="font-bold text-emerald-300">
                  Original-source publishing policy
                </h3>

                <p className="mt-2 text-sm leading-6 text-emerald-100/70">
                  Sankat-Mitra displays publisher attribution and
                  links readers to original reports. Headlines and
                  summaries should be derived from source
                  publications. Full articles remain on their
                  publishers' websites. Official government alerts
                  are displayed separately from independent news
                  reports.
                </p>
              </div>
            </div>
          </section>

          {/* FOOTER */}

          <footer className="gsap-news-footer mt-8 border-t border-slate-700/60 pt-5 text-xs leading-6 text-slate-500">
            News availability depends on connected publisher feeds
            and source update frequency. Always consult the
            responsible government authority for urgent safety
            instructions.
          </footer>
        </div>
      </main>
    </>
  );
}
