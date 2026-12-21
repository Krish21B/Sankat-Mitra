
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  Activity,
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  Clock,
  CloudRain,
  Cpu,
  Database,
  FileText,
  Languages,
  Mail,
  Newspaper,
  Phone,
  Radio,
  RefreshCw,
  Search,
  Server,
  ShieldCheck,
  Users,
  UserCheck,
  XCircle,
} from "lucide-react";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

import TopNavigation from "../components/TopNavigation";
import CinematicEarth from "../components/CinematicEarth";

import {
  getAdminDashboard,
  getAdminUsers,
  getAdminMonitoringData,
} from "../services/auth";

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

// ============================================
// UTILITIES
// ============================================

function getArray(value) {
  return Array.isArray(value) ? value : [];
}

function formatNumber(value) {
  return Number(value || 0).toLocaleString("en-IN");
}

function formatDate(value) {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Not available";
  }

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatDateTime(value) {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Not available";
  }

  return date.toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function getStatusLabel(status) {
  if (!status) return "Unknown";

  return String(status)
    .replaceAll("_", " ")
    .replace(/\b\w/g, (character) =>
      character.toUpperCase()
    );
}

function getAdminTranslationKey(article, summary) {
  return [
    article.id ||
      article.article_id ||
      article.source_url ||
      article.title ||
      "",
    article.title || "",
    summary || "",
  ].join("::");
}

// ============================================
// TRANSLATION
// ============================================

function useAdminTranslation() {
  const [selectedLanguage, setSelectedLanguage] =
    useState("original");

  const [translations, setTranslations] = useState({});
  const [translating, setTranslating] = useState(false);
  const [translationMessage, setTranslationMessage] =
    useState("");

  const requestRef = useRef(0);

  const translateArticles = useCallback(
    async (articles, targetLanguage, getSummary) => {
      const requestId = ++requestRef.current;

      if (targetLanguage === "original") {
        setSelectedLanguage("original");
        setTranslationMessage("");
        setTranslating(false);
        return;
      }

      if (!SUPPORTED_TRANSLATION_LANGUAGES[targetLanguage]) {
        setTranslationMessage(
          "Unsupported translation language."
        );
        return;
      }

      if (!articles.length) {
        setTranslationMessage(
          "No articles available to translate."
        );
        return;
      }

      setSelectedLanguage(targetLanguage);
      setTranslating(true);
      setTranslationMessage("");

      try {
        const results = await Promise.allSettled(
          articles.map(async (article) => {
            const title = article.title || "";
            const summary = getSummary(article) || "";

            if (!title.trim()) {
              throw new Error("Article title is empty.");
            }

            const key = getAdminTranslationKey(
              article,
              summary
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
                      article.article_id ||
                      article.source_url ||
                      title
                  ),
                  title,
                  summary,
                  target_language: targetLanguage,
                }),
              }
            );

            if (!response.ok) {
              const errorData = await response
                .json()
                .catch(() => ({}));

              throw new Error(
                errorData.detail?.error ||
                  errorData.detail ||
                  `Translation failed (${response.status}).`
              );
            }

            const data = await response.json();

            if (
              data.translation_status !== "success" ||
              typeof data.translated_title !== "string" ||
              !data.translated_title.trim() ||
              typeof data.translated_summary !== "string"
            ) {
              throw new Error(
                "Invalid translation response."
              );
            }

            return {
              key,
              title: data.translated_title,
              summary: data.translated_summary,
            };
          })
        );

        if (requestId !== requestRef.current) return;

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

        setTranslationMessage(
          failed
            ? `${successful.length} translated, ${failed} failed. Original text retained for failures.`
            : `Translated into ${SUPPORTED_TRANSLATION_LANGUAGES[targetLanguage]}.`
        );
      } catch (error) {
        if (requestId === requestRef.current) {
          setTranslationMessage(
            error.message || "Translation failed."
          );
        }
      } finally {
        if (requestId === requestRef.current) {
          setTranslating(false);
        }
      }
    },
    []
  );

  const getTranslatedTitle = useCallback(
    (article, summary) => {
      if (selectedLanguage === "original") {
        return article.title || "";
      }

      const key = getAdminTranslationKey(
        article,
        summary
      );

      return (
        translations[key]?.title ||
        article.title ||
        ""
      );
    },
    [selectedLanguage, translations]
  );

  const getTranslatedSummary = useCallback(
    (article, summary) => {
      if (selectedLanguage === "original") {
        return summary || "";
      }

      const key = getAdminTranslationKey(
        article,
        summary
      );

      return (
        translations[key]?.summary ||
        summary ||
        ""
      );
    },
    [selectedLanguage, translations]
  );

  useEffect(() => {
    return () => {
      requestRef.current += 1;
    };
  }, []);

  return {
    selectedLanguage,
    translating,
    translationMessage,
    translateArticles,
    getTranslatedTitle,
    getTranslatedSummary,
  };
}

// ============================================
// CINEMATIC SCROLL + HOVER MOTION
// ============================================

function useCinematicMotion(
  rootRef,
  loading,
  dashboard,
  userCount,
  monitoring
) {
  useEffect(() => {
    const root = rootRef.current;

    if (!root) return undefined;

    const motionPreference = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    );

    if (motionPreference.matches) {
      ScrollTrigger.getAll().forEach((trigger) => {
        if (root.contains(trigger.trigger)) trigger.kill();
      });
      gsap.set(root.querySelectorAll("[data-cinematic-section], [data-cinematic-heading], [data-cinematic-item]"), {
        clearProps: "all",
      });
      return undefined;
    }

    let refreshFrame = 0;
    let secondRefreshFrame = 0;
    let resizeObserver;

    const context = gsap.context(() => {
      // Section reveals are tied to the actual page scroll position.
      root.querySelectorAll("[data-cinematic-section]").forEach((section) => {
        gsap.fromTo(
          section,
          {
            autoAlpha: 0,
            y: 56,
            scale: 0.985,
          },
          {
            autoAlpha: 1,
            y: 0,
            scale: 1,
            duration: 0.85,
            ease: "power3.out",
            clearProps: "transform",
            scrollTrigger: {
              trigger: section,
              start: "top 88%",
              toggleActions: "play none none reverse",
              invalidateOnRefresh: true,
            },
          }
        );
      });

      // Headings receive a separate, shorter entrance.
      root.querySelectorAll("[data-cinematic-heading]").forEach((heading) => {
        gsap.fromTo(
          heading,
          {
            autoAlpha: 0,
            x: -24,
            filter: "blur(4px)",
          },
          {
            autoAlpha: 1,
            x: 0,
            filter: "blur(0px)",
            duration: 0.7,
            ease: "power3.out",
            scrollTrigger: {
              trigger: heading,
              start: "top 91%",
              toggleActions: "play none none reverse",
              invalidateOnRefresh: true,
            },
          }
        );
      });

      // Cards animate in sequence when their own grid enters the viewport.
      root.querySelectorAll("[data-cinematic-stagger]").forEach((container) => {
        const items = container.querySelectorAll("[data-cinematic-item]");
        if (!items.length) return;

        gsap.fromTo(
          items,
          {
            autoAlpha: 0,
            y: 24,
          },
          {
            autoAlpha: 1,
            y: 0,
            duration: 0.6,
            stagger: 0.09,
            ease: "power3.out",
            scrollTrigger: {
              trigger: container,
              start: "top 88%",
              toggleActions: "play none none reverse",
              invalidateOnRefresh: true,
            },
          }
        );
      });
    }, root);

    // Delegated pointer handling also covers cards rendered after API responses.
    const hoverSelector = "[data-cinematic-hover]";

    const handlePointerOver = (event) => {
      const target = event.target instanceof Element
        ? event.target.closest(hoverSelector)
        : null;

      if (!target || !root.contains(target)) return;
      if (event.relatedTarget && target.contains(event.relatedTarget)) return;

      gsap.to(target, {
        y: -4,
        scale: 1.008,
        duration: 0.24,
        ease: "power2.out",
        overwrite: "auto",
      });
    };

    const handlePointerOut = (event) => {
      const target = event.target instanceof Element
        ? event.target.closest(hoverSelector)
        : null;

      if (!target || !root.contains(target)) return;
      if (event.relatedTarget && target.contains(event.relatedTarget)) return;

      gsap.to(target, {
        y: 0,
        scale: 1,
        duration: 0.28,
        ease: "power2.out",
        overwrite: "auto",
      });
    };

    root.addEventListener("pointerover", handlePointerOver);
    root.addEventListener("pointerout", handlePointerOut);

    const refreshAfterLayout = () => {
      cancelAnimationFrame(refreshFrame);
      cancelAnimationFrame(secondRefreshFrame);

      // Two frames allow React's committed DOM and browser layout to settle.
      refreshFrame = requestAnimationFrame(() => {
        secondRefreshFrame = requestAnimationFrame(() => {
          ScrollTrigger.refresh();
        });
      });
    };

    refreshAfterLayout();

    // Refresh when async content changes the page's measured dimensions.
    if (typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(refreshAfterLayout);
      resizeObserver.observe(root);
    }

    window.addEventListener("load", refreshAfterLayout);

    const fontsReady = document.fonts?.ready;
    if (fontsReady && typeof fontsReady.then === "function") {
      fontsReady.then(refreshAfterLayout).catch(() => {});
    }

    return () => {
      cancelAnimationFrame(refreshFrame);
      cancelAnimationFrame(secondRefreshFrame);
      resizeObserver?.disconnect();
      window.removeEventListener("load", refreshAfterLayout);
      root.removeEventListener("pointerover", handlePointerOver);
      root.removeEventListener("pointerout", handlePointerOut);
      context.revert();
      gsap.killTweensOf(root.querySelectorAll(hoverSelector));
    };
  }, [rootRef, loading, dashboard, userCount, monitoring]);
}

// ============================================
// SHARED COMPONENTS
// ============================================

function Panel({ children, className = "" }) {
  return (
    <div
      data-cinematic-hover
      className={`admin-panel rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-[#20334b] dark:bg-[#0b1b30] ${className}`}
    >
      {children}
    </div>
  );
}

function SectionHeading({
  icon: Icon,
  title,
  description,
}) {
  return (
    <div
      data-cinematic-heading
      className="mb-5 flex items-start gap-3"
    >
      <div className="rounded-xl border border-red-500/20 bg-red-500/10 p-2.5 text-red-600 dark:text-[#ff5266]">
        <Icon size={20} />
      </div>

      <div>
        <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
          {title}
        </h2>

        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          {description}
        </p>
      </div>
    </div>
  );
}

function StatCard({
  title,
  value,
  description,
  icon: Icon,
  accent = "red",
}) {
  const colors = {
    red: "text-red-500 bg-red-500/10 border-red-500/20",
    blue: "text-blue-500 bg-blue-500/10 border-blue-500/20",
    green:
      "text-emerald-500 bg-emerald-500/10 border-emerald-500/20",
    purple:
      "text-violet-500 bg-violet-500/10 border-violet-500/20",
  };

  return (
    <Panel className="group relative overflow-hidden p-5 transition-all duration-300 hover:border-red-500/40 hover:shadow-xl hover:shadow-red-500/5">
      <div className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full bg-red-500/5 blur-2xl transition group-hover:bg-red-500/15" />

      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold tracking-wide text-slate-500 dark:text-slate-400">
            {title}
          </p>

          <h3 className="mt-3 text-3xl font-black tracking-tight text-slate-900 dark:text-white">
            {formatNumber(value)}
          </h3>

          <p className="mt-2 text-xs text-slate-500 dark:text-slate-500">
            {description}
          </p>
        </div>

        <div
          className={`rounded-xl border p-3 ${colors[accent] || colors.red}`}
        >
          <Icon size={21} />
        </div>
      </div>
    </Panel>
  );
}

function StatusBadge({ active }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
        active
          ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
          : "border-red-500/20 bg-red-500/10 text-red-600 dark:text-red-400"
      }`}
    >
      {active ? (
        <CheckCircle2 size={13} />
      ) : (
        <XCircle size={13} />
      )}

      {active ? "Active" : "Inactive"}
    </span>
  );
}

function RoleBadge({ role }) {
  const admin = role === "admin";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
        admin
          ? "border-red-500/20 bg-red-500/10 text-red-600 dark:text-red-400"
          : "border-slate-200 bg-slate-100 text-slate-600 dark:border-white/10 dark:bg-white/5 dark:text-slate-300"
      }`}
    >
      {admin && <ShieldCheck size={13} />}
      {admin ? "Administrator" : "User"}
    </span>
  );
}

function ServiceStatus({
  title,
  status,
  description,
}) {
  const normalized = String(status || "").toLowerCase();

  const healthy = [
    "healthy",
    "available",
    "operational",
  ].includes(normalized);

  const warning = [
    "partial",
    "degraded",
  ].includes(normalized);

  const color = healthy
    ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
    : warning
      ? "border-amber-500/20 bg-amber-500/10 text-amber-600 dark:text-amber-400"
      : "border-red-500/20 bg-red-500/10 text-red-600 dark:text-red-400";

  return (
    <div className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-[#20334b] dark:bg-[#071426]">
      <div className="min-w-0">
        <p className="text-sm font-semibold text-slate-900 dark:text-white">
          {title}
        </p>

        {description && (
          <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            {description}
          </p>
        )}
      </div>

      <span
        className={`shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-bold ${color}`}
      >
        {getStatusLabel(status)}
      </span>
    </div>
  );
}

function TranslationSelector({
  translation,
  articles,
  getSummary,
  label,
}) {
  return (
    <div className="space-y-2">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <span className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
          <Languages size={15} />
          Translate {label}
        </span>

        <select
          value={translation.selectedLanguage}
          disabled={
            translation.translating ||
            !articles.length
          }
          onChange={(event) =>
            translation.translateArticles(
              articles,
              event.target.value,
              getSummary
            )
          }
          aria-label={`${label} translation language`}
          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 outline-none transition focus:border-red-500 disabled:opacity-50 sm:w-auto dark:border-[#29415d] dark:bg-[#071426] dark:text-white"
        >
          <option value="original">
            Original language
          </option>

          {Object.entries(
            SUPPORTED_TRANSLATION_LANGUAGES
          ).map(([code, name]) => (
            <option key={code} value={code}>
              {name}
            </option>
          ))}
        </select>
      </div>

      {translation.translating && (
        <p
          role="status"
          className="flex items-center gap-2 text-xs text-red-500"
        >
          <RefreshCw
            size={13}
            className="animate-spin"
          />
          Translating {label.toLowerCase()}...
        </p>
      )}

      {!translation.translating &&
        translation.translationMessage && (
          <p
            role="status"
            className="text-xs text-slate-500 dark:text-slate-400"
          >
            {translation.translationMessage}
          </p>
        )}
    </div>
  );
}

function SourceList({ sources }) {
  if (
    !sources ||
    (Array.isArray(sources) && !sources.length)
  ) {
    return (
      <p className="text-xs text-slate-500 dark:text-slate-400">
        Source details are not available.
      </p>
    );
  }

  const entries = Array.isArray(sources)
    ? sources.map((source, index) => [
        source?.name ||
          source?.source ||
          `Source ${index + 1}`,
        source,
      ])
    : Object.entries(sources);

  return (
    <div className="space-y-3">
      {entries.slice(0, 12).map(([name, source], index) => {
        const status =
          typeof source === "string"
            ? source
            : source?.status ||
              (source?.available === true
                ? "healthy"
                : source?.available === false
                  ? "unavailable"
                  : "unknown");

        const healthy = [
          "healthy",
          "available",
          "operational",
        ].includes(String(status).toLowerCase());

        return (
          <div
            key={`${name}-${index}`}
            className="flex items-center justify-between gap-3 border-b border-slate-100 pb-2 last:border-0 dark:border-white/5"
          >
            <span className="truncate text-xs font-medium text-slate-700 dark:text-slate-300">
              {name}
            </span>

            <span
              className={`shrink-0 text-[11px] font-semibold ${
                healthy
                  ? "text-emerald-500"
                  : "text-red-500"
              }`}
            >
              {getStatusLabel(status)}
            </span>
          </div>
        );
      })}
    </div>
  );
}

function MonitoringSection({
  title,
  description,
  icon: Icon,
  children,
}) {
  return (
    <Panel className="p-5">
      <SectionHeading
        icon={Icon}
        title={title}
        description={description}
      />

      {children}
    </Panel>
  );
}

function LoadingSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {[1, 2, 3].map((item) => (
          <div
            key={item}
            className="h-36 animate-pulse rounded-2xl bg-slate-200 dark:bg-[#12243a]"
          />
        ))}
      </div>

      <div className="h-80 animate-pulse rounded-2xl bg-slate-200 dark:bg-[#12243a]" />
    </div>
  );
}

// ============================================
// CINEMATIC HERO
// ============================================

function CinematicCommandHero({
  statistics,
  alertTotal,
  newsTotal,
  alertStatus,
  newsStatus,
  floodStatus,
}) {
  const telemetry = [
    {
      label: "REGISTERED USERS",
      value: statistics.total_users,
      status: "ACCOUNT NETWORK",
      icon: Users,
    },
    {
      label: "DISASTER ALERTS",
      value: alertTotal,
      status: alertStatus || "MONITORING",
      icon: Radio,
    },
    {
      label: "NEWS ARTICLES",
      value: newsTotal,
      status: newsStatus || "COLLECTING",
      icon: Newspaper,
    },
    {
      label: "FLOOD PREDICTION",
      value: "DISABLED",
      status: floodStatus || "VALIDATION PENDING",
      icon: ShieldCheck,
    },
  ];

  return (
    <section className="admin-hero relative mb-10 overflow-hidden rounded-3xl border border-red-500/20 bg-[#071426] text-white shadow-2xl shadow-blue-950/10">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-32 -top-40 h-96 w-96 rounded-full bg-red-600/10 blur-[110px]" />
        <div className="absolute -bottom-40 right-0 h-96 w-96 rounded-full bg-blue-500/15 blur-[120px]" />

        <div
          className="absolute inset-0 opacity-[0.08]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,.16) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.16) 1px, transparent 1px)",
            backgroundSize: "42px 42px",
          }}
        />
      </div>

      <div className="relative grid items-center gap-3 p-5 sm:p-8 lg:grid-cols-[0.9fr_1.1fr] lg:p-10">
        <div className="relative z-10">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-red-400/30 bg-red-500/10 px-3 py-2 text-[10px] font-bold tracking-[.2em] text-red-300">
            <span className="h-2 w-2 animate-pulse rounded-full bg-red-400" />
            DISASTER INTELLIGENCE NETWORK
          </div>

          <p className="text-[10px] font-semibold tracking-[.35em] text-blue-200/60">
            SANKAT-MITRA / COMMAND
          </p>

          <h2 className="mt-3 max-w-xl text-3xl font-black leading-tight tracking-tight sm:text-5xl">
            Intelligence
            <span className="block bg-gradient-to-r from-red-400 via-rose-300 to-red-600 bg-clip-text text-transparent">
              At A Glance.
            </span>
          </h2>

          <p className="mt-4 max-w-lg text-sm leading-7 text-blue-100/60">
            Centralized visibility into disaster alerts,
            news intelligence, platform activity and
            operational service health.
          </p>

          <div className="mt-7 flex flex-wrap gap-3">
            <div
              data-cinematic-hover
              className="rounded-xl border border-white/10 bg-white/[0.045] px-4 py-3 backdrop-blur-xl"
            >
              <p className="text-[9px] font-semibold tracking-[.18em] text-blue-200/50">
                CONTROL NETWORK
              </p>

              <p className="mt-1 flex items-center gap-2 text-sm font-bold text-emerald-400">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                CONNECTED
              </p>
            </div>

            <div
              data-cinematic-hover
              className="rounded-xl border border-white/10 bg-white/[0.045] px-4 py-3 backdrop-blur-xl"
            >
              <p className="text-[9px] font-semibold tracking-[.18em] text-blue-200/50">
                MONITORING MODE
              </p>

              <p className="mt-1 text-sm font-bold text-white">
                READ ONLY
              </p>
            </div>
          </div>
        </div>

        <div className="relative mx-auto w-full max-w-[520px]">
          <div className="absolute inset-0 rounded-full bg-blue-500/10 blur-3xl" />
          <div className="absolute inset-[7%] rounded-full border border-red-400/20" />
          <div className="absolute inset-[2%] rounded-full border border-dashed border-blue-300/20" />

          <div className="relative aspect-square w-full">
            <CinematicEarth />
          </div>

          <div className="absolute left-0 top-[17%] rounded-xl border border-white/10 bg-[#071426]/80 px-3 py-2 backdrop-blur-xl">
            <p className="text-[9px] tracking-wider text-blue-200/50">
              EARTH SYSTEM
            </p>
            <p className="mt-1 text-xs font-bold text-emerald-400">
              MONITORING
            </p>
          </div>

          <div className="absolute bottom-[12%] right-0 rounded-xl border border-white/10 bg-[#071426]/80 px-3 py-2 backdrop-blur-xl">
            <p className="text-[9px] tracking-wider text-blue-200/50">
              INTELLIGENCE
            </p>
            <p className="mt-1 text-xs font-bold text-red-400">
              LIVE FEEDS
            </p>
          </div>
        </div>
      </div>

      <div className="relative grid grid-cols-2 border-t border-white/10 bg-black/20 sm:grid-cols-4">
        {telemetry.map((item, index) => {
          const Icon = item.icon;

          return (
            <div
              key={item.label}
              data-cinematic-hover
              className={`min-w-0 p-4 sm:p-5 ${
                index < 3 ? "border-r border-white/10" : ""
              } ${
                index > 1
                  ? "border-t border-white/10 sm:border-t-0"
                  : ""
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-[9px] font-semibold tracking-[.13em] text-blue-100/45">
                  {item.label}
                </p>

                <Icon
                  size={14}
                  className="shrink-0 text-red-400"
                />
              </div>

              <p className="mt-2 truncate text-xl font-black text-white sm:text-2xl">
                {typeof item.value === "number"
                  ? formatNumber(item.value)
                  : item.value || "0"}
              </p>

              <p className="mt-1 truncate text-[9px] font-medium tracking-wider text-red-300/80">
                {item.status}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}

// ============================================
// ADMIN PAGE
// ============================================

export default function AdminPage() {
  const rootRef = useRef(null);
  const requestSequence = useRef(0);
  const hasLoaded = useRef(false);

  const [dashboard, setDashboard] = useState(null);
  const [users, setUsers] = useState([]);

  const [monitoring, setMonitoring] = useState({
    alertSummary: null,
    alertHealth: null,
    alerts: null,
    newsHealth: null,
    news: null,
    floodHealth: null,
  });

  const [monitoringErrors, setMonitoringErrors] =
    useState({});

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const [searchTerm, setSearchTerm] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  const alertTranslation = useAdminTranslation();
  const newsTranslation = useAdminTranslation();

  useCinematicMotion(rootRef, loading, dashboard, users.length, monitoring);

  // ------------------------------------------
  // Load administrator data
  // ------------------------------------------

  const loadAdminData = useCallback(async () => {
    const requestId = ++requestSequence.current;

    setRefreshing(true);
    setError("");

    if (!hasLoaded.current) {
      setLoading(true);
    }

    const [adminResult, monitoringResult] =
      await Promise.allSettled([
        Promise.all([
          getAdminDashboard(),
          getAdminUsers(),
        ]),
        getAdminMonitoringData(),
      ]);

    if (requestId !== requestSequence.current) {
      return;
    }

    if (adminResult.status === "fulfilled") {
      const [dashboardData, userData] =
        adminResult.value;

      setDashboard(dashboardData);
      setUsers(
        Array.isArray(userData) ? userData : []
      );
    } else {
      setError(
        adminResult.reason?.message ||
          "Unable to load administrator information."
      );
    }

    if (monitoringResult.status === "fulfilled") {
      setMonitoring(
        monitoringResult.value?.data || {}
      );

      setMonitoringErrors(
        monitoringResult.value?.errors || {}
      );
    } else {
      setMonitoringErrors({
        monitoring:
          monitoringResult.reason?.message ||
          "Monitoring information is unavailable.",
      });
    }

    hasLoaded.current = true;
    setLoading(false);
    setRefreshing(false);
  }, []);

  useEffect(() => {
    loadAdminData();

    return () => {
      requestSequence.current += 1;
    };
  }, [loadAdminData]);

  // ------------------------------------------
  // User filters
  // ------------------------------------------

  const filteredUsers = useMemo(() => {
    const search = searchTerm.trim().toLowerCase();

    return users.filter((user) => {
      const matchesSearch =
        !search ||
        String(user.id ?? "").includes(search) ||
        (user.full_name || "")
          .toLowerCase()
          .includes(search) ||
        (user.email || "")
          .toLowerCase()
          .includes(search);

      const matchesRole =
        roleFilter === "all" ||
        user.role === roleFilter;

      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "active" && user.is_active) ||
        (statusFilter === "inactive" && !user.is_active);

      return (
        matchesSearch &&
        matchesRole &&
        matchesStatus
      );
    });
  }, [
    users,
    searchTerm,
    roleFilter,
    statusFilter,
  ]);

  // ------------------------------------------
  // Derived monitoring values
  // ------------------------------------------

  const statistics = dashboard?.statistics || {};

  const alertSummary = monitoring.alertSummary || {};
  const alertHealth = monitoring.alertHealth || {};
  const newsHealth = monitoring.newsHealth || {};
  const floodHealth = monitoring.floodHealth || {};

  const alertItems = getArray(
    monitoring.alerts?.alerts
  );

  const newsItems = getArray(
    monitoring.news?.articles
  );

  const recentAlerts = alertItems.slice(0, 5);
  const recentNews = newsItems.slice(0, 5);

  const alertTotal =
    alertSummary.total_alerts ??
    monitoring.alerts?.total ??
    0;

  const categoryCounts =
    alertSummary.category_counts || {};

  const floodIsLoaded =
    floodHealth.model_loaded === true;

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <div
      ref={rootRef}
      className="admin-command-page min-h-screen bg-[#f7f8fa] text-slate-900 transition-colors duration-300 dark:bg-[#06111f] dark:text-white"
    >
      <style>{`
        .admin-command-page {
          --admin-red: #c9273b;
          --admin-metal: #aeb8c7;
        }

        .admin-panel {
          transform-origin: center center;
          transition:
            border-color .3s ease,
            box-shadow .3s ease;
        }

        .admin-panel:hover {
          border-color: rgba(201, 39, 59, .4);
          box-shadow: 0 16px 40px rgba(15, 23, 42, .07);
        }

        .dark .admin-panel:hover {
          box-shadow: 0 16px 40px rgba(0, 0, 0, .2);
        }

        .admin-command-page select,
        .admin-command-page input {
          color-scheme: light;
        }

        .dark .admin-command-page select,
        .dark .admin-command-page input {
          color-scheme: dark;
        }

        .admin-hero {
          isolation: isolate;
        }

        .admin-command-page [data-cinematic-hover] {
          transform-origin: center center;
          will-change: transform;
        }

        .admin-command-page [data-cinematic-section] {
          will-change: transform, opacity;
        }

        .admin-command-page button {
          transition:
            border-color .25s ease,
            background-color .25s ease,
            color .25s ease,
            box-shadow .25s ease;
        }

        .admin-command-page button:focus-visible,
        .admin-command-page select:focus-visible,
        .admin-command-page input:focus-visible {
          outline: 2px solid #dc3545;
          outline-offset: 3px;
        }

        @media (prefers-reduced-motion: reduce) {
          .admin-panel,
          .admin-command-page button {
            transition: none;
          }

          .admin-command-page [data-cinematic-section],
          .admin-command-page [data-cinematic-hover] {
            will-change: auto;
          }
        }
      `}</style>

      <TopNavigation />

      <main className="mx-auto max-w-[1600px] px-4 pb-14 pt-8 sm:px-6 lg:px-8">

        {/* PAGE HEADER */}

        <section data-cinematic-section className="mb-8 flex flex-col justify-between gap-5 md:flex-row md:items-center">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-red-500/20 bg-red-500/10 px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-red-600 dark:text-red-400">
              <ShieldCheck size={14} />
              Restricted administrator area
            </div>

            <h1 className="text-3xl font-black tracking-tight sm:text-4xl">
              Administration
              <span className="text-red-600 dark:text-red-400">
                {" "}Center
              </span>
            </h1>

            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              Disaster intelligence, operational visibility and
              platform administration.
            </p>
          </div>

          <button
            type="button"
            data-cinematic-hover
            onClick={loadAdminData}
            disabled={refreshing}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold shadow-sm transition hover:border-red-500 hover:text-red-600 disabled:opacity-50 dark:border-[#263c55] dark:bg-[#0b1b30] dark:text-white dark:hover:text-red-400"
          >
            <RefreshCw
              size={17}
              className={refreshing ? "animate-spin" : ""}
            />
            {refreshing ? "Refreshing..." : "Refresh Data"}
          </button>
        </section>

        {/* CINEMATIC HERO */}

        <div data-cinematic-section>
        <CinematicCommandHero
          statistics={statistics}
          alertTotal={alertTotal}
          newsTotal={
            monitoring.news?.total ?? newsItems.length
          }
          alertStatus={alertHealth.status}
          newsStatus={newsHealth.status}
          floodStatus={
            floodIsLoaded
              ? "MODEL LOADED"
              : "NOT DEPLOYED"
          }
        />
        </div>

        {/* ADMIN IDENTITY */}

        {dashboard?.admin && (
          <section
            data-cinematic-section
            className="mb-8"
          >
            <Panel className="border-red-500/20 bg-gradient-to-r from-red-500/5 via-white to-white p-5 dark:from-red-500/10 dark:via-[#0b1b30] dark:to-[#0b1b30]">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-red-600 dark:text-red-400">
                    Authenticated administrator
                  </p>

                  <h2 className="mt-1 text-lg font-bold">
                    {dashboard.admin.full_name}
                  </h2>

                  <p className="mt-1 flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
                    <Mail size={14} />
                    {dashboard.admin.email}
                  </p>
                </div>

                <RoleBadge role={dashboard.admin.role} />
              </div>
            </Panel>
          </section>
        )}

        {/* ERROR */}

        {error && (
          <div
            role="alert"
            className="mb-6 flex items-start gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-600 dark:text-red-400"
          >
            <AlertCircle
              size={20}
              className="shrink-0"
            />

            <div>
              <p className="font-semibold">
                Administrator data could not be loaded.
              </p>

              <p className="mt-1">{error}</p>

              <button
                type="button"
                onClick={loadAdminData}
                className="mt-2 font-semibold underline"
              >
                Try again
              </button>
            </div>
          </div>
        )}

        {loading ? (
          <LoadingSkeleton />
        ) : (
          <>

            {/* PLATFORM OVERVIEW */}

            <section
              data-cinematic-section
              data-cinematic-stagger
              className="mb-10"
            >
              <SectionHeading
                icon={Activity}
                title="Platform Overview"
                description="Account and administrator statistics."
              />

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                <div data-cinematic-item>
                  <StatCard
                    title="Total Registered Users"
                    value={statistics.total_users}
                    description="All registered accounts"
                    icon={Users}
                    accent="red"
                  />
                </div>

                <div data-cinematic-item>
                  <StatCard
                    title="Active Accounts"
                    value={statistics.active_users}
                    description="Accounts currently active"
                    icon={UserCheck}
                    accent="green"
                  />
                </div>

                <div data-cinematic-item>
                  <StatCard
                    title="Administrator Accounts"
                    value={statistics.admin_users}
                    description="Accounts with administrator role"
                    icon={ShieldCheck}
                    accent="purple"
                  />
                </div>
              </div>
            </section>

            {/* DISASTER MONITORING */}

            <section
              data-cinematic-section
              className="mb-10"
            >
              <SectionHeading
                icon={Radio}
                title="Disaster Monitoring"
                description="Official alerts and disaster-related news intelligence."
              />

              <div
                data-cinematic-stagger
                className="grid grid-cols-1 gap-5 lg:grid-cols-2"
              >

                {/* OFFICIAL ALERTS */}

                <div data-cinematic-item>
                  <MonitoringSection
                    title="Official Disaster Alerts"
                    description="Read-only overview of verified disaster alerts."
                    icon={CloudRain}
                  >
                    <div className="mb-4 grid grid-cols-2 gap-3">
                      <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-[#20334b] dark:bg-[#071426]">
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Current alerts
                        </p>

                        <p className="mt-2 text-2xl font-black">
                          {formatNumber(alertTotal)}
                        </p>
                      </div>

                      <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-[#20334b] dark:bg-[#071426]">
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Available sources
                        </p>

                        <p className="mt-2 text-2xl font-black">
                          {formatNumber(
                            alertHealth.available_sources
                          )}
                        </p>
                      </div>
                    </div>

                    <ServiceStatus
                      title="Alert collection service"
                      status={alertHealth.status || "unknown"}
                      description={
                        alertHealth.last_updated
                          ? `Last updated: ${formatDateTime(alertHealth.last_updated)}`
                          : "Service health reported by the alert API."
                      }
                    />

                    <div className="mt-5">
                      <p className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Alert categories
                      </p>

                      {Object.keys(categoryCounts).length ? (
                        <div className="flex flex-wrap gap-2">
                          {Object.entries(categoryCounts).map(
                            ([category, count]) => (
                              <span
                                key={category}
                                data-cinematic-hover
                                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-[#263c55] dark:bg-[#071426]"
                              >
                                <span className="font-semibold">
                                  {category}
                                </span>

                                <span className="ml-2 font-bold text-red-600 dark:text-red-400">
                                  {formatNumber(count)}
                                </span>
                              </span>
                            )
                          )}
                        </div>
                      ) : (
                        <p className="text-xs text-slate-500">
                          No category statistics available.
                        </p>
                      )}
                    </div>

                    <div className="mt-5 space-y-4">
                      <div>
                        <p className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                          Recent verified alerts
                        </p>

                        <TranslationSelector
                          translation={alertTranslation}
                          articles={recentAlerts}
                          getSummary={(alert) =>
                            alert.summary || ""
                          }
                          label="official alerts"
                        />
                      </div>

                      {recentAlerts.length ? (
                        <div className="space-y-3">
                          {recentAlerts.map((alert, index) => {
                            const summary = alert.summary || "";

                            return (
                              <article
                                key={
                                  alert.id ||
                                  `${alert.title}-${index}`
                                }
                                data-cinematic-hover
                                className="rounded-xl border border-slate-200 bg-white p-3 dark:border-[#20334b] dark:bg-[#071426]"
                              >
                                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                                  {alertTranslation.getTranslatedTitle(
                                    alert,
                                    summary
                                  ) ||
                                    alert.headline ||
                                    "Untitled alert"}
                                </h3>

                                {summary && (
                                  <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                                    {alertTranslation.getTranslatedSummary(
                                      alert,
                                      summary
                                    )}
                                  </p>
                                )}

                                <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-500">
                                  {alert.category && (
                                    <span>{alert.category}</span>
                                  )}

                                  {alert.location && (
                                    <span>{alert.location}</span>
                                  )}

                                  {(alert.issued_at ||
                                    alert.published_at) && (
                                    <span>
                                      {formatDateTime(
                                        alert.issued_at ||
                                          alert.published_at
                                      )}
                                    </span>
                                  )}
                                </div>
                              </article>
                            );
                          })}
                        </div>
                      ) : (
                        <p className="text-xs text-slate-500">
                          No recent alert records returned.
                        </p>
                      )}
                    </div>

                    {monitoringErrors.alertSummary && (
                      <p className="mt-3 text-xs text-red-500">
                        Alert summary:{" "}
                        {monitoringErrors.alertSummary}
                      </p>
                    )}

                    {monitoringErrors.alerts && (
                      <p className="mt-2 text-xs text-red-500">
                        Alert feed: {monitoringErrors.alerts}
                      </p>
                    )}
                  </MonitoringSection>
                </div>

                {/* NEWS */}

                <div data-cinematic-item>
                  <MonitoringSection
                    title="Disaster News Monitoring"
                    description="Disaster-related news feed and collector health."
                    icon={Newspaper}
                  >
                    <div className="mb-4 grid grid-cols-2 gap-3">
                      <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-[#20334b] dark:bg-[#071426]">
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Feed articles
                        </p>

                        <p className="mt-2 text-2xl font-black">
                          {formatNumber(
                            monitoring.news?.total ??
                              newsItems.length
                          )}
                        </p>
                      </div>

                      <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-[#20334b] dark:bg-[#071426]">
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Available sources
                        </p>

                        <p className="mt-2 text-2xl font-black">
                          {formatNumber(
                            newsHealth.available_sources
                          )}
                        </p>
                      </div>
                    </div>

                    <ServiceStatus
                      title="News collection service"
                      status={newsHealth.status || "unknown"}
                      description={
                        newsHealth.last_updated
                          ? `Last updated: ${formatDateTime(newsHealth.last_updated)}`
                          : "Service health reported by the news API."
                      }
                    />

                    <div className="mt-5 space-y-4">
                      <div>
                        <p className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                          Recent disaster news
                        </p>

                        <TranslationSelector
                          translation={newsTranslation}
                          articles={recentNews}
                          getSummary={(article) =>
                            article.summary ||
                            article.description ||
                            ""
                          }
                          label="disaster news"
                        />
                      </div>

                      {recentNews.length ? (
                        <div className="space-y-3">
                          {recentNews.map((article, index) => {
                            const summary =
                              article.summary ||
                              article.description ||
                              "";

                            return (
                              <article
                                key={
                                  article.id ||
                                  article.article_id ||
                                  `${article.title}-${index}`
                                }
                                data-cinematic-hover
                                className="rounded-xl border border-slate-200 bg-white p-3 dark:border-[#20334b] dark:bg-[#071426]"
                              >
                                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                                  {newsTranslation.getTranslatedTitle(
                                    article,
                                    summary
                                  ) ||
                                    article.headline ||
                                    "Untitled article"}
                                </h3>

                                {summary && (
                                  <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                                    {newsTranslation.getTranslatedSummary(
                                      article,
                                      summary
                                    )}
                                  </p>
                                )}

                                <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-500">
                                  {article.category && (
                                    <span>{article.category}</span>
                                  )}

                                  {article.publisher && (
                                    <span>{article.publisher}</span>
                                  )}

                                  {(article.published_at ||
                                    article.pub_date) && (
                                    <span>
                                      {formatDateTime(
                                        article.published_at ||
                                          article.pub_date
                                      )}
                                    </span>
                                  )}
                                </div>
                              </article>
                            );
                          })}
                        </div>
                      ) : (
                        <p className="text-xs text-slate-500">
                          No recent news articles returned.
                        </p>
                      )}
                    </div>

                    {monitoringErrors.news && (
                      <p className="mt-3 text-xs text-red-500">
                        News feed: {monitoringErrors.news}
                      </p>
                    )}
                  </MonitoringSection>
                </div>
              </div>
            </section>

            {/* SYSTEM MONITORING */}

            <section
              data-cinematic-section
              className="mb-10"
            >
              <SectionHeading
                icon={Server}
                title="System Monitoring"
                description="Operational health of alert and news collection services."
              />

              <div
                data-cinematic-stagger
                className="grid grid-cols-1 gap-5 lg:grid-cols-2"
              >
                <div data-cinematic-item>
                  <MonitoringSection
                    title="Alert Source Health"
                    description="Availability reported by alert collectors."
                    icon={Database}
                  >
                    <div className="mb-4 grid grid-cols-2 gap-3">
                      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-[#20334b] dark:bg-[#071426]">
                        <p className="text-xs text-slate-500">
                          Available
                        </p>

                        <p className="mt-1 text-xl font-black text-emerald-500">
                          {formatNumber(
                            alertHealth.available_sources
                          )}
                        </p>
                      </div>

                      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-[#20334b] dark:bg-[#071426]">
                        <p className="text-xs text-slate-500">
                          Unavailable
                        </p>

                        <p className="mt-1 text-xl font-black text-red-500">
                          {formatNumber(
                            alertHealth.unavailable_sources
                          )}
                        </p>
                      </div>
                    </div>

                    <SourceList
                      sources={alertHealth.sources || {}}
                    />

                    {monitoringErrors.alertHealth && (
                      <p className="mt-3 text-xs text-red-500">
                        {monitoringErrors.alertHealth}
                      </p>
                    )}
                  </MonitoringSection>
                </div>

                <div data-cinematic-item>
                  <MonitoringSection
                    title="News Source Health"
                    description="Availability reported by news collectors."
                    icon={FileText}
                  >
                    <div className="mb-4 grid grid-cols-2 gap-3">
                      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-[#20334b] dark:bg-[#071426]">
                        <p className="text-xs text-slate-500">
                          Available
                        </p>

                        <p className="mt-1 text-xl font-black text-emerald-500">
                          {formatNumber(
                            newsHealth.available_sources
                          )}
                        </p>
                      </div>

                      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-[#20334b] dark:bg-[#071426]">
                        <p className="text-xs text-slate-500">
                          Unavailable
                        </p>

                        <p className="mt-1 text-xl font-black text-red-500">
                          {formatNumber(
                            newsHealth.unavailable_sources
                          )}
                        </p>
                      </div>
                    </div>

                    <SourceList
                      sources={newsHealth.sources || {}}
                    />

                    {monitoringErrors.newsHealth && (
                      <p className="mt-3 text-xs text-red-500">
                        {monitoringErrors.newsHealth}
                      </p>
                    )}
                  </MonitoringSection>
                </div>
              </div>
            </section>

            {/* FLOOD ML MONITORING */}

            <section
              data-cinematic-section
              className="mb-10"
            >
              <SectionHeading
                icon={Cpu}
                title="Flood ML Monitoring"
                description="Model deployment and availability monitoring."
              />

              <Panel className="border-red-500/20 p-5">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <CloudRain
                        size={21}
                        className="text-red-500"
                      />

                      <h3 className="text-base font-bold">
                        Flood Prediction Service
                      </h3>
                    </div>

                    <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-500 dark:text-slate-400">
                      Deployment and model availability monitoring.
                      Prediction remains disabled until independent
                      validation and deployment approval are complete.
                    </p>
                  </div>

                  <span className="inline-flex w-fit items-center gap-2 rounded-full border border-red-500/20 bg-red-500/10 px-3 py-1.5 text-xs font-bold text-red-600 dark:text-red-400">
                    <XCircle size={14} />
                    {floodIsLoaded
                      ? "Model loaded"
                      : "Not deployed"}
                  </span>
                </div>

                <div
                  data-cinematic-stagger
                  className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4"
                >
                  {[
                    [
                      "Service status",
                      getStatusLabel(
                        floodHealth.status || "unknown"
                      ),
                    ],
                    [
                      "Model name",
                      floodHealth.model_name || "Not deployed",
                    ],
                    [
                      "Model loaded",
                      floodIsLoaded ? "Yes" : "No",
                    ],
                    [
                      "Feature count",
                      formatNumber(
                        floodHealth.feature_count
                      ),
                    ],
                  ].map(([label, value]) => (
                    <div
                      key={label}
                      data-cinematic-item
                      data-cinematic-hover
                      className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-[#20334b] dark:bg-[#071426]"
                    >
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {label}
                      </p>

                      <p className="mt-2 break-words text-lg font-bold">
                        {value}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="mt-4 rounded-xl border border-amber-500/20 bg-amber-500/5 p-4">
                  <p className="text-sm font-semibold text-amber-600 dark:text-amber-400">
                    Independent validation pending
                  </p>

                  <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    The flood prediction model has not been approved
                    for deployment. This dashboard does not activate
                    the model or submit prediction requests.
                  </p>
                </div>

                {monitoringErrors.floodHealth && (
                  <p className="mt-3 text-xs text-red-500">
                    Flood health endpoint:{" "}
                    {monitoringErrors.floodHealth}
                  </p>
                )}
              </Panel>
            </section>

            {/* REGISTERED USERS */}

            <section
              data-cinematic-section
              className="mb-10 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-[#20334b] dark:bg-[#0b1b30]"
            >
              <div className="flex flex-col justify-between gap-4 border-b border-slate-200 p-5 dark:border-[#20334b] lg:flex-row lg:items-center">
                <div>
                  <h2 className="text-lg font-bold">
                    Registered Users
                  </h2>

                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    {formatNumber(filteredUsers.length)} accounts displayed
                  </p>
                </div>

                <div className="flex flex-col gap-3 sm:flex-row">
                  <div className="relative">
                    <Search
                      size={16}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />

                    <input
                      type="search"
                      value={searchTerm}
                      onChange={(event) =>
                        setSearchTerm(event.target.value)
                      }
                      placeholder="Search name, email or ID..."
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-red-500 sm:w-64 dark:border-[#29415d] dark:bg-[#071426] dark:text-white"
                    />
                  </div>

                  <select
                    value={roleFilter}
                    onChange={(event) =>
                      setRoleFilter(event.target.value)
                    }
                    aria-label="Filter users by role"
                    className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-red-500 dark:border-[#29415d] dark:bg-[#071426] dark:text-white"
                  >
                    <option value="all">All Roles</option>
                    <option value="admin">
                      Administrators
                    </option>
                    <option value="user">Users</option>
                  </select>

                  <select
                    value={statusFilter}
                    onChange={(event) =>
                      setStatusFilter(event.target.value)
                    }
                    aria-label="Filter users by status"
                    className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-red-500 dark:border-[#29415d] dark:bg-[#071426] dark:text-white"
                  >
                    <option value="all">All Status</option>
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[900px] text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500 dark:bg-[#071426] dark:text-slate-400">
                    <tr>
                      <th className="px-5 py-4 font-semibold">
                        User
                      </th>

                      <th className="px-5 py-4 font-semibold">
                        Contact
                      </th>

                      <th className="px-5 py-4 font-semibold">
                        Role
                      </th>

                      <th className="px-5 py-4 font-semibold">
                        Status
                      </th>

                      <th className="px-5 py-4 font-semibold">
                        Registered
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                    {filteredUsers.length ? (
                      filteredUsers.map((user) => (
                        <tr
                          key={user.id}
                          data-cinematic-hover
                          className="transition hover:bg-slate-50 dark:hover:bg-white/[0.025]"
                        >
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-3">
                              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-red-500/20 bg-red-500/10 font-bold text-red-500">
                                {(user.full_name || "U")
                                  .charAt(0)
                                  .toUpperCase()}
                              </div>

                              <div>
                                <p className="font-semibold">
                                  {user.full_name || "Unknown"}
                                </p>

                                <p className="mt-1 text-xs text-slate-500">
                                  ID: {user.id}
                                </p>
                              </div>
                            </div>
                          </td>

                          <td className="px-5 py-4">
                            <div className="space-y-1.5">
                              <p className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                                <Mail
                                  size={13}
                                  className="text-slate-400"
                                />
                                {user.email || "Not provided"}
                              </p>

                              <p className="flex items-center gap-2 text-xs text-slate-500">
                                <Phone size={13} />
                                {user.phone || "Not provided"}
                              </p>
                            </div>
                          </td>

                          <td className="px-5 py-4">
                            <RoleBadge role={user.role} />
                          </td>

                          <td className="px-5 py-4">
                            <StatusBadge
                              active={user.is_active}
                            />
                          </td>

                          <td className="px-5 py-4">
                            <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400">
                              <CalendarDays
                                size={15}
                                className="text-slate-400"
                              />
                              {formatDate(user.created_at)}
                            </div>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td
                          colSpan={5}
                          className="px-5 py-16 text-center"
                        >
                          <Search
                            size={30}
                            className="mx-auto mb-3 text-slate-400"
                          />

                          <p className="font-semibold">
                            No users found
                          </p>

                          <p className="mt-1 text-sm text-slate-500">
                            Try changing your search or filters.
                          </p>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              <div className="flex flex-col justify-between gap-2 border-t border-slate-200 px-5 py-4 text-xs text-slate-500 sm:flex-row sm:items-center dark:border-[#20334b]">
                <p>
                  Showing {formatNumber(filteredUsers.length)} of{" "}
                  {formatNumber(users.length)} registered accounts
                </p>

                <p className="flex items-center gap-1.5">
                  <Clock size={13} />
                  Data retrieved from the server
                </p>
              </div>
            </section>
          </>
        )}

      </main>

      <footer className="relative z-10 mt-10 border-t border-slate-200 bg-white/90 px-4 py-6 backdrop-blur-xl dark:border-[#20334b] dark:bg-[#071426]/95 sm:px-6 lg:px-8">
        <div className="mx-auto flex w-full max-w-[1600px] flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex max-w-3xl items-start gap-3">
            <ShieldCheck
              size={20}
              className="mt-0.5 shrink-0 text-red-600 dark:text-red-400"
            />
            <div>
              <p className="text-sm font-bold tracking-wide text-slate-900 dark:text-white">
                Administrator security
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                This dashboard provides read-only account and service monitoring. Administrative APIs are protected by backend authentication and administrator-role verification; disaster feeds and service health are shown for monitoring purposes only.
              </p>
            </div>
          </div>

          <p className="shrink-0 text-[11px] font-medium tracking-wide text-slate-500 dark:text-slate-500 sm:pt-1 sm:text-right">
            SANKAT-MITRA <span className="mx-1 text-red-500">/</span> ADMIN CONSOLE
          </p>
        </div>
      </footer>
    </div>
  );
}
