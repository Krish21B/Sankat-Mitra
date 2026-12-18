
import React, { useMemo, useState } from "react";

function getTodayUTC() {
  return new Date().toISOString().slice(0, 10);
}

export default function PrecipitationViewer() {
  const [selectedDate, setSelectedDate] = useState(getTodayUTC());
  const [viewerLoading, setViewerLoading] = useState(true);
  const [viewerError, setViewerError] = useState(false);

  const today = getTodayUTC();

  const worldviewUrl = useMemo(() => {
    const params = new URLSearchParams({
      em: "true",
      p: "geographic",
      l: [
        "IMERG_Rain_Rate",
        "Coastlines",
        "Reference_Labels(hidden)",
        "Reference_Features(hidden)",
      ].join(","),
      t: `${selectedDate}T12:00:00Z`,
    });

    return `https://worldview.earthdata.nasa.gov/?${params.toString()}`;
  }, [selectedDate]);

  function handleDateChange(event) {
    setSelectedDate(event.target.value);
    setViewerLoading(true);
    setViewerError(false);
  }

  function handleLatestDate() {
    setSelectedDate(today);
    setViewerLoading(true);
    setViewerError(false);
  }

  return (
    <div className="flex min-h-screen w-full min-w-0 flex-col overflow-x-hidden bg-[#09090b] text-white">

      {/* HEADER */}

      <header className="border-b border-zinc-800 bg-[#111114] px-3 py-4 sm:px-6">

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">

          <div className="min-w-0">
            <h1 className="text-lg font-bold tracking-wide sm:text-xl">
              India-Wide NASA Precipitation Viewer
            </h1>

            <p className="mt-1 text-xs leading-relaxed text-zinc-400">
              GPM IMERG satellite precipitation visualization
              across India.
            </p>
          </div>

          <div className="w-fit rounded-lg border border-cyan-800 bg-cyan-950/40 px-3 py-2">
            <p className="text-xs font-semibold text-cyan-300">
              NASA GPM IMERG
            </p>

            <p className="mt-1 text-[10px] text-zinc-300">
              Precipitation rate · mm/hr
            </p>
          </div>

        </div>

      </header>

      {/* CONTROLS */}

      <section className="border-b border-zinc-800 bg-[#151519] px-3 py-3 sm:px-6">

        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">

          <div className="min-w-0 flex-1 sm:flex-none">
            <label
              htmlFor="precipitation-date"
              className="mb-1 block text-xs text-zinc-400"
            >
              Select imagery date
            </label>

            <input
              id="precipitation-date"
              type="date"
              value={selectedDate}
              max={today}
              onChange={handleDateChange}
              className="min-h-10 w-full rounded-md border border-zinc-700 bg-[#09090b] px-3 py-2 text-sm text-white sm:w-auto"
            />
          </div>

          <div className="text-xs text-zinc-400">
            Product: IMERG Rain Rate
          </div>

          <div className="grid grid-cols-2 gap-2 sm:flex">

            <button
              type="button"
              onClick={handleLatestDate}
              className="min-h-10 rounded-md border border-zinc-700 px-3 py-2 text-xs text-zinc-200 transition-colors hover:bg-zinc-800"
            >
              Latest date
            </button>

            <a
              href={worldviewUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-10 items-center justify-center rounded-md bg-cyan-700 px-3 py-2 text-center text-xs font-medium text-white transition-colors hover:bg-cyan-600"
            >
              Open NASA Worldview
            </a>

          </div>

        </div>

      </section>

      {/* VIEWER */}

      <main className="relative min-h-[550px] w-full min-w-0 flex-1 bg-[#111114] sm:min-h-[650px]">

        {viewerLoading && !viewerError && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-[#111114] px-4">
            <div className="text-center">

              <div className="mx-auto mb-3 h-8 w-8 animate-spin rounded-full border-2 border-cyan-500 border-t-transparent" />

              <p className="text-sm text-zinc-300">
                Loading NASA precipitation imagery...
              </p>

              <p className="mt-2 text-xs text-zinc-500">
                Connecting to NASA Worldview
              </p>

            </div>
          </div>
        )}

        {viewerError ? (
          <div className="flex min-h-[550px] flex-col items-center justify-center gap-3 px-5 text-center">

            <p className="font-semibold text-red-400">
              NASA Worldview could not be displayed.
            </p>

            <p className="max-w-md text-sm leading-relaxed text-zinc-400">
              The embedded viewer may be unavailable or
              restricted by browser security settings.
              Open NASA Worldview directly to view the data.
            </p>

            <a
              href={worldviewUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-md bg-cyan-700 px-4 py-2 text-sm font-medium text-white"
            >
              Open NASA Worldview
            </a>

          </div>
        ) : (
          <iframe
            key={worldviewUrl}
            title="NASA India-wide GPM IMERG Precipitation Viewer"
            src={worldviewUrl}
            className="absolute inset-0 h-full w-full border-0"
            allowFullScreen
            loading="eager"
            referrerPolicy="strict-origin-when-cross-origin"
            onLoad={() => {
              setViewerLoading(false);
              setViewerError(false);
            }}
            onError={() => {
              setViewerLoading(false);
              setViewerError(true);
            }}
          />
        )}

      </main>

      {/* FOOTER */}

      <footer className="border-t border-zinc-800 bg-[#111114] px-3 py-3 sm:px-6">

        <p className="text-[10px] leading-relaxed text-zinc-500 sm:text-xs">
          Data visualization: NASA Global Precipitation Measurement
          (GPM) IMERG. Precipitation rate is expressed in mm/hr.
          Imagery availability and processing latency depend on
          NASA data publication.
        </p>

        <p className="mt-2 text-[10px] leading-relaxed text-amber-400/80">
          Satellite visualization only. Not a substitute for
          validated IMD rainfall observations or operational
          flood forecasts.
        </p>
      </footer>
    </div>
  );
}
