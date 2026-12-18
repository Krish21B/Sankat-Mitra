
import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import {
  Map as MapLibreMap,
  NavigationControl,
  setWorkerUrl,
} from "maplibre-gl";

import mapLibreWorkerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";

import "maplibre-gl/dist/maplibre-gl.css";

// -------------------------------------------------------
// MAPLIBRE WORKER
// -------------------------------------------------------

setWorkerUrl(mapLibreWorkerUrl);

// -------------------------------------------------------
// NASA GIBS CONFIGURATION
// -------------------------------------------------------

const GIBS_BASE =
  "https://gibs.earthdata.nasa.gov/wmts/epsg3857/best";

const GIBS_WMS =
  "https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi";

const SATELLITE_LAYER =
  "VIIRS_NOAA20_CorrectedReflectance_TrueColor";

const PRECIPITATION_LAYER =
  "IMERG_Precipitation_Rate_30min";

const SATELLITE_MATRIX =
  "GoogleMapsCompatible_Level9";

const PRECIPITATION_MATRIX =
  "GoogleMapsCompatible_Level6";

const VIIRS_START_DATE = "2015-11-24";

// -------------------------------------------------------
// INDIA CAMERA CONFIGURATION
// -------------------------------------------------------

const INDIA_CENTER = [78.96, 22.59];

const INDIA_INITIAL_ZOOM = 3.5;
const INDIA_FOCUS_ZOOM = 3.8;

const INDIA_MIN_ZOOM = 2.8;
const INDIA_MAX_ZOOM = 8;

// -------------------------------------------------------
// GLOBAL BLUE MARBLE IMAGE
// -------------------------------------------------------

const BLUE_MARBLE_URL =
  `${GIBS_WMS}?` +
  "SERVICE=WMS" +
  "&VERSION=1.3.0" +
  "&REQUEST=GetMap" +
  "&LAYERS=BlueMarble_NextGeneration" +
  "&STYLES=" +
  "&FORMAT=image/jpeg" +
  "&TRANSPARENT=false" +
  "&WIDTH=2048" +
  "&HEIGHT=1024" +
  "&CRS=EPSG:4326" +
  "&BBOX=-90,-180,90,180";

const EARTH_IMAGE_COORDINATES = [
  [-180, 85.05112878],
  [180, 85.05112878],
  [180, -85.05112878],
  [-180, -85.05112878],
];

// -------------------------------------------------------
// DATE HELPERS
// -------------------------------------------------------

function formatDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function getYesterday() {
  const date = new Date();
  date.setDate(date.getDate() - 1);

  return formatDate(date);
}

function addDays(dateString, amount) {
  const date = new Date(`${dateString}T12:00:00`);

  date.setDate(date.getDate() + amount);

  return formatDate(date);
}

// -------------------------------------------------------
// NASA GIBS TILE URLS
// -------------------------------------------------------

function getSatelliteTileUrl(date) {
  return (
    `${GIBS_BASE}/${SATELLITE_LAYER}/default/${date}/` +
    `${SATELLITE_MATRIX}/{z}/{y}/{x}.jpg`
  );
}

function getPrecipitationTileUrl(date) {
  const timestamp = `${date}T12:00:00Z`;

  return (
    `${GIBS_BASE}/${PRECIPITATION_LAYER}/default/${timestamp}/` +
    `${PRECIPITATION_MATRIX}/{z}/{y}/{x}.png`
  );
}

// -------------------------------------------------------
// COMPONENT
// -------------------------------------------------------

export default function EmbeddedWorldview({
  onLoad,
  onError,
}) {
  const mapElementRef = useRef(null);
  const mapRef = useRef(null);

  const playTimerRef = useRef(null);

  // Dedicated navigation control destination.
  const navigationControlsRef = useRef(null);

  const onLoadRef = useRef(onLoad);
  const onErrorRef = useRef(onError);

  onLoadRef.current = onLoad;
  onErrorRef.current = onError;

  const [mapReady, setMapReady] = useState(false);
  const [error, setError] = useState("");

  const [selectedDate, setSelectedDate] = useState(
    getYesterday()
  );

  const [latestDate] = useState(getYesterday());

  const [showSatellite, setShowSatellite] = useState(true);

  const [showPrecipitation, setShowPrecipitation] =
    useState(true);

  const [precipitationOpacity, setPrecipitationOpacity] =
    useState(65);

  const [isPlaying, setIsPlaying] = useState(false);
  const [showObservationControls, setShowObservationControls] =
  useState(true);

  const [showLayerControls, setShowLayerControls] =
    useState(true);

  // -----------------------------------------------------
  // INITIALIZE INDIA-FOCUSED 3D GLOBE
  // -----------------------------------------------------

  useEffect(() => {
    if (!mapElementRef.current || mapRef.current) {
      return;
    }

    let map;

    try {
      map = new MapLibreMap({
        container: mapElementRef.current,

        center: INDIA_CENTER,
        zoom: INDIA_INITIAL_ZOOM,

        pitch: 0,
        bearing: 0,

        minZoom: INDIA_MIN_ZOOM,
        maxZoom: INDIA_MAX_ZOOM,

        attributionControl: false,
        renderWorldCopies: false,

        style: {
          version: 8,

          // -----------------------------------------------
          // GLOBE SKY
          // -----------------------------------------------

          sky: {
            "sky-color": "#020617",
            "sky-horizon-blend": 0.25,
            "horizon-color": "#0b1d35",
            "horizon-fog-blend": 0.2,
            "atmosphere-blend": 0.85,
          },

          // -----------------------------------------------
          // SOURCES
          // -----------------------------------------------

          sources: {
            earthBase: {
              type: "image",
              url: BLUE_MARBLE_URL,
              coordinates: EARTH_IMAGE_COORDINATES,
            },

            nasaSatellite: {
              type: "raster",

              tiles: [
                getSatelliteTileUrl(getYesterday()),
              ],

              tileSize: 256,
              minzoom: 0,
              maxzoom: 9,

              attribution:
                'Satellite imagery: <a href="https://earthdata.nasa.gov/" target="_blank" rel="noopener noreferrer">NASA GIBS</a>',
            },
          },

          // -----------------------------------------------
          // LAYERS
          // -----------------------------------------------

          layers: [
            {
              id: "earth-background",

              type: "background",

              paint: {
                "background-color": "#030914",
              },
            },

            {
              id: "earth-base-layer",

              type: "raster",

              source: "earthBase",

              paint: {
                "raster-opacity": 1,
                "raster-fade-duration": 0,
              },
            },

            {
              id: "nasa-satellite",

              type: "raster",

              source: "nasaSatellite",

              layout: {
                visibility: "visible",
              },

              paint: {
                "raster-opacity": 1,
                "raster-fade-duration": 250,
              },
            },
          ],
        },
      });

      mapRef.current = map;

      // -----------------------------------------------
      // NAVIGATION CONTROL
      // -----------------------------------------------

      map.addControl(
        new NavigationControl({
          showCompass: true,
          showZoom: true,
          visualizePitch: true,
        }),
        "top-left"
      );

      // -----------------------------------------------
      // GLOBE PROJECTION
      // -----------------------------------------------

      map.on("style.load", () => {
        if (mapRef.current !== map) return;

        try {
          map.setProjection({
            type: "globe",
          });

          map.setRenderWorldCopies(false);

          console.log(
            "Sankat-Mitra: 3D globe projection enabled."
          );
        } catch (projectionError) {
          console.error(
            "Globe projection initialization failed:",
            projectionError
          );
        }
      });

      // -----------------------------------------------
      // MAP LOAD
      // -----------------------------------------------

      map.on("load", () => {
        if (mapRef.current !== map) return;

        map.jumpTo({
          center: INDIA_CENTER,
          zoom: INDIA_INITIAL_ZOOM,
          pitch: 0,
          bearing: 0,
        });

        map.setMinZoom(INDIA_MIN_ZOOM);
        map.setMaxZoom(INDIA_MAX_ZOOM);

        // ---------------------------------------------
        // MOVE NAVIGATION CONTROLS BELOW FOCUS INDIA
        // ---------------------------------------------

        const navigationGroup = map
          .getContainer()
          .querySelector(
            ".maplibregl-ctrl-top-left .maplibregl-ctrl-group"
          );

        if (
          navigationGroup &&
          navigationControlsRef.current
        ) {
          navigationControlsRef.current.appendChild(
            navigationGroup
          );

          navigationGroup.style.margin = "0";

          console.log(
            "Sankat-Mitra: navigation controls moved below Focus India."
          );
        } else {
          console.warn(
            "Sankat-Mitra: navigation control container not found."
          );
        }

        setMapReady(true);
        setError("");

        console.log(
          "Sankat-Mitra: India-focused 3D Earth initialized."
        );

        console.log(
          "Sankat-Mitra: India camera zoom:",
          INDIA_INITIAL_ZOOM
        );

        onLoadRef.current?.(map);
      });

      // -----------------------------------------------
      // MAP ERRORS
      // -----------------------------------------------

      map.on("error", (event) => {
        console.error(
          "MapLibre / NASA GIBS error:",
          event.error || event
        );
      });

    } catch (err) {
      console.error(
        "NASA globe initialization failed:",
        err
      );

      setError(
        err.message ||
        "Unable to initialize NASA satellite globe."
      );

      onErrorRef.current?.(err);
    }

    // -----------------------------------------------
    // CLEANUP
    // -----------------------------------------------

    return () => {
      if (playTimerRef.current) {
        window.clearInterval(playTimerRef.current);
        playTimerRef.current = null;
      }

      if (map) {
        map.remove();
      }

      mapRef.current = null;
      setMapReady(false);
    };
  }, []);

  // -----------------------------------------------------
  // INDIA FOCUS
  // -----------------------------------------------------

  const focusIndia = useCallback(() => {
    const map = mapRef.current;

    if (!map) return;

    map.flyTo({
      center: INDIA_CENTER,
      zoom: INDIA_FOCUS_ZOOM,
      pitch: 0,
      bearing: 0,
      duration: 1800,
      essential: true,
    });
  }, []);

  // -----------------------------------------------------
  // UPDATE SATELLITE DATE
  // -----------------------------------------------------

  useEffect(() => {
    const map = mapRef.current;

    if (!mapReady || !map) return;

    const satelliteSource =
      map.getSource("nasaSatellite");

    if (satelliteSource) {
      satelliteSource.setTiles([
        getSatelliteTileUrl(selectedDate),
      ]);

      map.triggerRepaint();
    }
  }, [mapReady, selectedDate]);

  // -----------------------------------------------------
  // PRECIPITATION SOURCE AND LAYER
  // -----------------------------------------------------

  useEffect(() => {
    const map = mapRef.current;

    if (!mapReady || !map) return;

    const sourceId = "nasa-precipitation";
    const layerId = "nasa-precipitation-layer";

    try {
      if (map.getLayer(layerId)) {
        map.removeLayer(layerId);
      }

      if (map.getSource(sourceId)) {
        map.removeSource(sourceId);
      }

      if (!showPrecipitation) return;

      map.addSource(sourceId, {
        type: "raster",

        tiles: [
          getPrecipitationTileUrl(selectedDate),
        ],

        tileSize: 256,
        minzoom: 0,
        maxzoom: 6,
      });

      map.addLayer({
        id: layerId,

        type: "raster",

        source: sourceId,

        paint: {
          "raster-opacity":
            precipitationOpacity / 100,

          "raster-resampling": "linear",
          "raster-fade-duration": 200,
        },
      });

    } catch (err) {
      console.error(
        "NASA precipitation layer error:",
        err
      );

      onErrorRef.current?.(err);
    }
  }, [
    mapReady,
    selectedDate,
    showPrecipitation,
  ]);

  // -----------------------------------------------------
  // UPDATE PRECIPITATION OPACITY
  // -----------------------------------------------------

  useEffect(() => {
    const map = mapRef.current;

    if (!mapReady || !map) return;

    const layerId = "nasa-precipitation-layer";

    if (map.getLayer(layerId)) {
      map.setPaintProperty(
        layerId,
        "raster-opacity",
        precipitationOpacity / 100
      );
    }
  }, [mapReady, precipitationOpacity]);

  // -----------------------------------------------------
  // SATELLITE VISIBILITY
  // -----------------------------------------------------

  useEffect(() => {
    const map = mapRef.current;

    if (!mapReady || !map) return;

    if (map.getLayer("nasa-satellite")) {
      map.setLayoutProperty(
        "nasa-satellite",
        "visibility",
        showSatellite ? "visible" : "none"
      );
    }
  }, [mapReady, showSatellite]);

  // -----------------------------------------------------
  // DATE NAVIGATION
  // -----------------------------------------------------

  const changeDate = useCallback(
    (amount) => {
      setSelectedDate((currentDate) => {
        const nextDate = addDays(currentDate, amount);

        if (nextDate < VIIRS_START_DATE) {
          return VIIRS_START_DATE;
        }

        if (nextDate > latestDate) {
          return latestDate;
        }

        return nextDate;
      });
    },
    [latestDate]
  );

  const handleDateChange = (event) => {
    const value = event.target.value;

    if (
      value &&
      value >= VIIRS_START_DATE &&
      value <= latestDate
    ) {
      setSelectedDate(value);
    }
  };

  // -----------------------------------------------------
  // DATE PLAYBACK
  // -----------------------------------------------------

  useEffect(() => {
    if (!isPlaying) return;

    playTimerRef.current = window.setInterval(() => {
      setSelectedDate((currentDate) => {
        if (currentDate >= latestDate) {
          setIsPlaying(false);
          return currentDate;
        }

        return addDays(currentDate, 1);
      });
    }, 1200);

    return () => {
      if (playTimerRef.current) {
        window.clearInterval(playTimerRef.current);
        playTimerRef.current = null;
      }
    };
  }, [isPlaying, latestDate]);

  // -----------------------------------------------------
  // ERROR SCREEN
  // -----------------------------------------------------

  if (error) {
    return (
      <div className="flex min-h-[450px] items-center justify-center rounded-xl bg-[#030914] p-6 text-center text-white">
        <div>
          <h3 className="text-lg font-bold text-red-400">
            NASA Globe Initialization Failed
          </h3>

          <p className="mt-3 text-sm text-gray-300">
            {error}
          </p>

          <p className="mt-3 text-xs text-gray-500">
            Check the browser console and NASA GIBS requests.
          </p>
        </div>
      </div>
    );
  }

  // -----------------------------------------------------
  // GLOBE VIEWER
  // -----------------------------------------------------

  return (
    <div className="sankat-worldview relative h-[520px] min-h-[450px] w-full overflow-hidden rounded-xl bg-[#030914] sm:h-[600px]">

      {/* THEME-INDEPENDENT NAVIGATION CONTROL STYLING */}

      <style>
        {`
          .sankat-worldview .india-navigation-controls {
            pointer-events: auto !important;
          }

          .sankat-worldview .india-navigation-controls .maplibregl-ctrl-group {
            display: flex !important;
            flex-direction: column !important;
            overflow: hidden !important;
            margin: 0 !important;
            padding: 0 !important;
            border: 1px solid rgba(103, 232, 249, 0.35) !important;
            border-radius: 8px !important;
            background: #07111f !important;
            box-shadow: 0 5px 16px rgba(0, 0, 0, 0.4) !important;
          }

          .sankat-worldview .india-navigation-controls .maplibregl-ctrl-group button {
            width: 30px !important;
            height: 30px !important;
            min-width: 30px !important;
            min-height: 30px !important;
            padding: 0 !important;
            border: 0 !important;
            border-radius: 0 !important;
            background-color: #07111f !important;
            color: #ffffff !important;
            box-shadow: none !important;
          }

          .sankat-worldview .india-navigation-controls .maplibregl-ctrl-group button + button {
            border-top: 1px solid rgba(255, 255, 255, 0.13) !important;
          }

          .sankat-worldview .india-navigation-controls .maplibregl-ctrl-group button:hover {
            background-color: #123044 !important;
          }

          .sankat-worldview .india-navigation-controls .maplibregl-ctrl-group button:focus-visible {
            outline: 2px solid #67e8f9 !important;
            outline-offset: -2px !important;
          }

          .sankat-worldview .india-navigation-controls .maplibregl-ctrl-icon {
            width: 16px !important;
            height: 16px !important;
            margin: auto !important;
            background-size: 16px 16px !important;
            filter: brightness(0) invert(1) !important;
            opacity: 0.95 !important;
          }

          @media (max-width: 640px) {
            .sankat-worldview .india-navigation-controls .maplibregl-ctrl-group button {
              width: 28px !important;
              height: 28px !important;
              min-width: 28px !important;
              min-height: 28px !important;
            }

            .sankat-worldview .india-navigation-controls .maplibregl-ctrl-icon {
              width: 14px !important;
              height: 14px !important;
              background-size: 14px 14px !important;
            }
          }
        `}
      </style>

      {/* MAPLIBRE / NASA ATTRIBUTION — BOTTOM LEFT */}

      <div className="absolute bottom-2 left-3 z-30 rounded-md bg-black/75 px-2 py-1 text-[10px] text-gray-300 shadow backdrop-blur-sm">
        <a
          href="https://maplibre.org/"
          target="_blank"
          rel="noopener noreferrer"
          className="text-cyan-300 hover:underline"
        >
          MapLibre
        </a>
        {" | Satellite imagery: "}
        <a
          href="https://earthdata.nasa.gov/"
          target="_blank"
          rel="noopener noreferrer"
          className="text-cyan-300 hover:underline"
        >
          NASA GIBS
        </a>
      </div>

      {/* 3D EARTH GLOBE */}

      <div
        ref={mapElementRef}
        className="absolute inset-0 h-full w-full"
      />

      {/* NAVIGATION CONTROLS DESTINATION */}

      <div
        ref={navigationControlsRef}
        className="india-navigation-controls absolute left-3 top-[140px] z-30 flex flex-col items-start"
        aria-label="Globe navigation controls"
      />

      {/* LOADING OVERLAY */}

      {!mapReady && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-[#030914] text-white">
          <div className="text-center">

            <div className="mx-auto mb-4 h-9 w-9 animate-spin rounded-full border-2 border-cyan-500 border-t-transparent" />

            <p className="text-sm font-medium">
              Initializing NASA Earth...
            </p>

            <p className="mt-2 text-xs text-gray-400">
              Loading India-focused global imagery
            </p>

          </div>
        </div>
      )}

      {mapReady && (
        <>
          {/* TITLE */}

          <div className="absolute left-3 top-3 z-10 rounded-lg border border-white/10 bg-black/80 px-4 py-3 text-white shadow-xl backdrop-blur-md">

            <div className="flex items-center gap-2">

              <span className="h-2 w-2 animate-pulse rounded-full bg-green-400" />

              <span className="text-sm font-bold !text-white">
                INDIA EARTH INTELLIGENCE
              </span>

            </div>

            <p className="mt-1 text-[10px] text-gray-300">
              India-focused 3D Earth satellite and precipitation monitoring
            </p>

          </div>

          {/* INDIA FOCUS BUTTON */}

          <button
            type="button"
            onClick={focusIndia}
            className="absolute left-3 top-[91px] z-20 rounded-lg border border-cyan-400/30 bg-black/85 px-3 py-2 text-xs font-semibold !text-cyan-300 shadow-xl backdrop-blur-md transition hover:bg-black"
          >
            Focus India
          </button>

          {/* LAYER CONTROLS */}

          <div className="absolute right-3 top-[88px] z-20 flex flex-col items-end gap-2 sm:top-3">

            <button
              type="button"
              onClick={() =>
                setShowLayerControls((current) => !current)
              }
              aria-expanded={showLayerControls}
              aria-label={
                showLayerControls
                  ? "Hide satellite layer controls"
                  : "Show satellite layer controls"
              }
              className="flex items-center gap-2 rounded-lg border border-white/10 bg-black/85 px-3 py-2 text-xs font-semibold !text-white shadow-xl backdrop-blur-md transition-colors hover:bg-black"
            >

              <span className="text-cyan-300">
                {showLayerControls ? "✕" : "☰"}
              </span>

              {showLayerControls ? "Hide Layers" : "Show Layers"}

            </button>

            {showLayerControls && (
              <div className="w-44 max-w-[calc(100vw-24px)] rounded-lg border border-white/10 bg-black/85 p-3 text-white shadow-xl backdrop-blur-md sm:w-48">

                <p className="mb-3 text-xs font-bold uppercase tracking-wide text-cyan-300">
                  Satellite Layers
                </p>

                {/* VIIRS */}

                <label className="mb-3 flex cursor-pointer items-center gap-2 text-xs !text-white">

                  <input
                    type="checkbox"
                    checked={showSatellite}
                    onChange={(event) =>
                      setShowSatellite(event.target.checked)
                    }
                    className="accent-cyan-500"
                  />

                  VIIRS Satellite

                </label>

                {/* GPM */}

                <label className="flex cursor-pointer items-center gap-2 text-xs !text-white">

                  <input
                    type="checkbox"
                    checked={showPrecipitation}
                    onChange={(event) =>
                      setShowPrecipitation(event.target.checked)
                    }
                    className="accent-cyan-500"
                  />

                  GPM Precipitation

                </label>

                {/* PRECIPITATION OPACITY */}

                {showPrecipitation && (
                  <div className="mt-3 border-t border-white/10 pt-3">

                    <div className="mb-2 flex justify-between">

                      <span className="text-[10px] text-gray-300">
                        Precipitation opacity
                      </span>

                      <span className="text-[10px] text-cyan-300">
                        {precipitationOpacity}%
                      </span>

                    </div>

                    <input
                      type="range"
                      min="0"
                      max="100"
                      step="5"
                      value={precipitationOpacity}
                      onChange={(event) =>
                        setPrecipitationOpacity(
                          Number(event.target.value)
                        )
                      }
                      className="w-full accent-cyan-500"
                    />

                  </div>
                )}

              </div>
            )}

          </div>

                    {/* OBSERVATION CONTROLS */}

          {showObservationControls ? (
            <div className="absolute bottom-3 left-3 right-3 z-20 rounded-lg border border-white/10 bg-black/85 p-3 text-white shadow-xl backdrop-blur-md sm:bottom-4 sm:left-4 sm:right-4">

              {/* PANEL HEADER */}

              <div className="mb-3 flex items-center justify-between gap-2">

                <p className="text-[10px] font-bold uppercase tracking-wider text-cyan-300">
                  Satellite Observation
                </p>

                <button
                  type="button"
                  onClick={() => setShowObservationControls(false)}
                  aria-label="Hide observation controls"
                  className="rounded-md border border-white/20 bg-white/5 px-3 py-1.5 text-[10px] font-semibold !text-white transition hover:border-red-400/50 hover:bg-red-500/20 hover:!text-red-300"
                >
                  Hide
                </button>

              </div>

              {/* DATE AND PLAYBACK CONTROLS */}

              <div className="flex flex-wrap items-center justify-between gap-3">

                <div>
                  <p className="text-[10px] font-semibold uppercase !text-gray-400">
                    Observation date
                  </p>

                  <p className="mt-1 text-sm font-bold !text-white">
                    {selectedDate}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">

                  <button
                    type="button"
                    onClick={() => changeDate(-1)}
                    disabled={selectedDate <= VIIRS_START_DATE}
                    className="rounded-md border border-white/20 px-3 py-2 text-xs !text-white hover:bg-white/10 disabled:opacity-40"
                  >
                    Previous
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setIsPlaying((current) => !current)
                    }
                    className="rounded-md bg-blue-700 px-4 py-2 text-xs font-semibold !text-white hover:bg-blue-600"
                  >
                    {isPlaying ? "Pause" : "Play"}
                  </button>

                  <button
                    type="button"
                    onClick={() => changeDate(1)}
                    disabled={selectedDate >= latestDate}
                    className="rounded-md border border-white/20 px-3 py-2 text-xs !text-white hover:bg-white/10 disabled:opacity-40"
                  >
                    Next
                  </button>

                  <input
                    type="date"
                    value={selectedDate}
                    min={VIIRS_START_DATE}
                    max={latestDate}
                    onChange={handleDateChange}
                    aria-label="Select satellite observation date"
                    className="rounded-md border border-white/20 bg-gray-900 px-2 py-2 text-xs text-white"
                  />

                </div>
              </div>

              {/* NASA SOURCE LABEL — BOTTOM LEFT */}

              <div className="mt-3 border-t border-white/10 pt-2 text-left">
                <span className="text-[9px] font-medium tracking-wide text-gray-300">
                  NASA GIBS | BLUE MARBLE + VIIRS + GPM IMERG | INDIA
                </span>
              </div>

            </div>
          ) : (
            /* RESTORE OBSERVATION PANEL */

            <button
              type="button"
              onClick={() => setShowObservationControls(true)}
              aria-label="Show observation controls"
              className="absolute bottom-3 right-3 z-20 rounded-lg border border-cyan-400/40 bg-black/90 px-4 py-2.5 text-xs font-semibold !text-cyan-300 shadow-xl backdrop-blur-md transition hover:bg-cyan-950/80 sm:bottom-4 sm:right-4"
            >
              Show Observation
            </button>
          )}

        </>
      )}
    </div>
  );
}
