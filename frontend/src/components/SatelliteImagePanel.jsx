
import React, {
  lazy,
  Suspense,
  useEffect,
  useRef,
  useState,
} from "react";

const EmbeddedWorldview = lazy(() => import("./EmbeddedWorldview"));

export default function SatelliteImagePanel() {
  const sectionRef = useRef(null);
  const [shouldLoad, setShouldLoad] = useState(false);

  useEffect(() => {
    const section = sectionRef.current;

    if (!section) return;

    if (!("IntersectionObserver" in window)) {
      setShouldLoad(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShouldLoad(true);
          observer.disconnect();
        }
      },
      {
        root: null,
        rootMargin: "150px 0px",
        threshold: 0,
      }
    );

    observer.observe(section);

    return () => observer.disconnect();
  }, []);

  const mapPlaceholder =
    "flex min-h-[520px] items-center justify-center rounded-xl bg-slate-900/60 text-sm text-slate-400 sm:min-h-[600px]";

  return (
    <section
      ref={sectionRef}
      className="w-full min-w-0 max-w-full overflow-hidden rounded-2xl border border-slate-700/70 bg-[#111f2e]"
    >
      {/* PANEL HEADER */}
      <div className="grid grid-cols-1 gap-3 border-b border-slate-700/70 px-3 py-3 sm:flex sm:items-center sm:justify-between sm:px-5 sm:py-4">
        <div className="min-w-0">
          <h2 className="text-sm font-bold text-white sm:text-base">
            India-Wide NASA Satellite Monitoring
          </h2>

          <p className="mt-1 text-xs leading-relaxed text-slate-400">
            Satellite imagery and precipitation monitoring
            across India.
          </p>
        </div>

        <div className="inline-flex w-fit items-center gap-3 rounded-lg border border-cyan-700/40 bg-cyan-500/10 px-3 py-2 sm:block">
          <p className="text-xs font-semibold text-cyan-300">
            NASA GIBS
          </p>

          <p className="text-[10px] text-slate-400">
            VIIRS + GPM IMERG
          </p>
        </div>
      </div>

      {/* INDIA-WIDE SATELLITE MAP */}
      <div className="w-full min-w-0 p-2.5 sm:p-4">
        {!shouldLoad ? (
          <div
            className={mapPlaceholder}
            aria-label="Satellite map will load when approaching the viewport"
          >
            Preparing NASA satellite monitoring...
          </div>
        ) : (
          <Suspense
            fallback={
              <div className={mapPlaceholder}>
                Loading NASA satellite map...
              </div>
            }
          >
            <EmbeddedWorldview
              onLoad={() => {
                console.log(
                  "Sankat-Mitra: India-wide NASA satellite map loaded"
                );
              }}
              onError={() => {
                console.error(
                  "Sankat-Mitra: India-wide NASA satellite map failed"
                );
              }}
            />
          </Suspense>
        )}
      </div>

      {/* DATA INFORMATION */}
      <div className="border-t border-slate-700/70 px-3 py-3 sm:px-4">
        <p className="text-[10px] leading-relaxed text-slate-400">
          Source: NASA Global Imagery Browse Services (GIBS).
          Satellite imagery: VIIRS NOAA-20.
          Precipitation visualization: GPM IMERG.
          Coverage: India-wide viewing extent.
        </p>

        <p className="mt-2 text-[10px] leading-relaxed text-amber-400/80">
          Satellite visualization only. Not a validated
          rainfall observation or operational flood forecast.
        </p>
      </div>
    </section>
  );
}
