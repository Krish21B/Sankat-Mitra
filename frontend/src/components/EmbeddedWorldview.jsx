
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

setWorkerUrl(mapLibreWorkerUrl);

// -------------------------------------------------------
// NASA GIBS CONFIGURATION
// -------------------------------------------------------

const GIBS_BASE =
  "https://gibs.earthdata.nasa.gov/wmts/epsg3857/best";

const GIBS_KVP =
  `${GIBS_BASE}/wmts.cgi`;

const GIBS_WMS =
  "https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi";

const SATELLITE_LAYERS = {
  viirs: "VIIRS_NOAA20_CorrectedReflectance_TrueColor",
  modis: "MODIS_Terra_CorrectedReflectance_TrueColor",
};

const PRECIPITATION_LAYER =
  "IMERG_Precipitation_Rate_30min";

const SATELLITE_MATRIX =
  "GoogleMapsCompatible_Level9";

const PRECIPITATION_MATRIX =
  "GoogleMapsCompatible_Level6";

const VIIRS_START_DATE = "2015-11-24";
const MODIS_START_DATE = "2000-02-24";

// Previously tested and visually verified fallback.
const MODIS_VERIFIED_FALLBACK = "2025-11-10";

// Representative India tile used for checking MODIS availability.
const MODIS_PROBE_TILE = {
  matrix: "4",
  row: "7",
  col: "11",
};

// The tested no-data JPEG was consistently 1,665 bytes.
// This threshold is an empirical heuristic, not a NASA guarantee.
const MODIS_MIN_TILE_BYTES = 3000;

const MODIS_LOOKBACK_DAYS = 60;
const MODIS_SCAN_BATCH_SIZE = 5;

// -------------------------------------------------------
// INDIA CAMERA CONFIGURATION
// -------------------------------------------------------

const INDIA_CENTER = [78.96, 22.59];

const INDIA_INITIAL_ZOOM = 3.5;
const INDIA_FOCUS_ZOOM = 3.8;

const INDIA_MIN_ZOOM = 2.8;
const INDIA_MAX_ZOOM = 8;

// -------------------------------------------------------
// BLUE MARBLE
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
// SATELLITE TILE URLS
// -------------------------------------------------------

function getSatelliteTileUrl(date, satellite = "viirs") {
  const layer =
    SATELLITE_LAYERS[satellite] || SATELLITE_LAYERS.viirs;

  return (
    `${GIBS_BASE}/${layer}/default/${date}/` +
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
// MODIS TILE AVAILABILITY CHECK
// -------------------------------------------------------

async function probeModisDate(date, signal) {
  const params = new URLSearchParams({
    SERVICE: "WMTS",
    REQUEST: "GetTile",
    VERSION: "1.0.0",
    LAYER: SATELLITE_LAYERS.modis,
    STYLE: "default",
    FORMAT: "image/jpeg",
    TILEMATRIXSET: SATELLITE_MATRIX,
    TILEMATRIX: MODIS_PROBE_TILE.matrix,
    TILEROW: MODIS_PROBE_TILE.row,
    TILECOL: MODIS_PROBE_TILE.col,
    TIME: date,
  });

  const url = `${GIBS_KVP}?${params.toString()}`;

  try {
    const response = await fetch(url, {
      method: "GET",
      mode: "cors",
      cache: "no-store",
      signal,
    });

    if (!response.ok) {
      return false;
    }

    const contentType =
      response.headers.get("content-type") || "";

    if (!contentType.toLowerCase().includes("image/jpeg")) {
      return false;
    }

    const blob = await response.blob();

    return blob.size > MODIS_MIN_TILE_BYTES;
  } catch (err) {
    if (err.name !== "AbortError") {
      console.warn(
        `MODIS availability check failed for ${date}:`,
        err.message
      );
    }

    return false;
  }
}

// -------------------------------------------------------
// FIND LATEST USABLE MODIS DATE
// -------------------------------------------------------

async function findLatestUsableModisDate(signal) {
  const today = getYesterday();

  const candidates = [];

  for (let i = 0; i <= MODIS_LOOKBACK_DAYS; i += 1) {
    const date = addDays(today, -i);

    if (date < MODIS_START_DATE) {
      break;
    }

    candidates.push(date);
  }

  // Check dates in descending order, in small concurrent batches.
  for (
    let index = 0;
    index < candidates.length;
    index += MODIS_SCAN_BATCH_SIZE
  ) {
    if (signal.aborted) {
      throw new DOMException("Aborted", "AbortError");
    }

    const batch = candidates.slice(
      index,
      index + MODIS_SCAN_BATCH_SIZE
    );

    const results = await Promise.all(
      batch.map(async (date) => ({
        date,
        usable: await probeModisDate(date, signal),
      }))
    );

    // Candidates are already in descending date order.
    const valid = results.find((result) => result.usable);

    if (valid) {
      return valid.date;
    }
  }

  return null;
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
  const navigationControlsRef = useRef(null);

  const onLoadRef = useRef(onLoad);
  const onErrorRef = useRef(onError);

  const modisScanControllerRef = useRef(null);
  const modisDateCheckControllerRef = useRef(null);

  onLoadRef.current = onLoad;
  onErrorRef.current = onError;

  const [mapReady, setMapReady] = useState(false);
  const [error, setError] = useState("");
  const [satelliteTileError, setSatelliteTileError] = useState("");

  // Independent observation dates.
  const [viirsDate, setViirsDate] = useState(getYesterday());

  const [modisDate, setModisDate] = useState(
    MODIS_VERIFIED_FALLBACK
  );

  const [modisDateStatus, setModisDateStatus] =
    useState("Checking recent observations...");

  const [modisDateChecking, setModisDateChecking] =
    useState(true);

  const [selectedSatellite, setSelectedSatellite] =
    useState("viirs");

  const [showSatellite, setShowSatellite] = useState(true);

  const [showPrecipitation, setShowPrecipitation] =
    useState(true);

  const [precipitationOpacity, setPrecipitationOpacity] =
    useState(65);

  const [isPlaying, setIsPlaying] = useState(false);

  const [
    showObservationControls,
    setShowObservationControls,
  ] = useState(true);

  const [showLayerControls, setShowLayerControls] =
    useState(true);

  const activeDate =
    selectedSatellite === "modis"
      ? modisDate
      : viirsDate;

  const latestDate =
    selectedSatellite === "modis"
      ? modisDate
      : getYesterday();

  const minimumDate =
    selectedSatellite === "modis"
      ? MODIS_START_DATE
      : VIIRS_START_DATE;

  // -----------------------------------------------------
  // AUTOMATIC MODIS DATE DISCOVERY
  // -----------------------------------------------------

  useEffect(() => {
    const controller = new AbortController();

    modisScanControllerRef.current = controller;

    let active = true;

    async function discoverModisDate() {
      setModisDateChecking(true);
      setModisDateStatus("Checking recent MODIS observations...");

      try {
        const availableDate =
          await findLatestUsableModisDate(controller.signal);

        if (!active || controller.signal.aborted) {
          return;
        }

        if (availableDate) {
          setModisDate(availableDate);

          setModisDateStatus(
            `Latest verified India tile: ${availableDate}`
          );

          console.info(
            "Sankat-Mitra: latest usable MODIS date:",
            availableDate
          );
        } else {
          setModisDateStatus(
            `Automatic date check unavailable. Using verified fallback: ${MODIS_VERIFIED_FALLBACK}`
          );

          console.warn(
            "Sankat-Mitra: MODIS automatic date discovery found no usable tile. Keeping verified fallback."
          );
        }
      } catch (err) {
        if (err.name !== "AbortError") {
          console.error(
            "MODIS date discovery failed:",
            err
          );

          if (active) {
            setModisDateStatus(
              `Using verified fallback: ${MODIS_VERIFIED_FALLBACK}`
            );
          }
        }
      } finally {
        if (active) {
          setModisDateChecking(false);
        }
      }
    }

    discoverModisDate();

    return () => {
      active = false;
      controller.abort();
    };
  }, []);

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

          sky: {
            "sky-color": "#020617",
            "sky-horizon-blend": 0.25,
            "horizon-color": "#0b1d35",
            "horizon-fog-blend": 0.2,
            "atmosphere-blend": 0.85,
          },

          sources: {
            earthBase: {
              type: "image",
              url: BLUE_MARBLE_URL,
              coordinates: EARTH_IMAGE_COORDINATES,
            },

            nasaSatellite: {
              type: "raster",

              tiles: [
                getSatelliteTileUrl(getYesterday(), "viirs"),
              ],

              tileSize: 256,
              minzoom: 0,
              maxzoom: 9,

              attribution:
                'Satellite imagery: <a href="https://earthdata.nasa.gov/" target="_blank" rel="noopener noreferrer">NASA GIBS</a>',
            },

            nasaModis: {
              type: "raster",

              tiles: [
                getSatelliteTileUrl(
                  MODIS_VERIFIED_FALLBACK,
                  "modis"
                ),
              ],

              tileSize: 256,
              minzoom: 0,
              maxzoom: 9,

              attribution:
                'Satellite imagery: <a href="https://earthdata.nasa.gov/" target="_blank" rel="noopener noreferrer">NASA GIBS</a>',
            },
          },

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
                "raster-resampling": "linear",
                "raster-fade-duration": 0,
              },
            },

            {
              id: "nasa-modis",
              type: "raster",
              source: "nasaModis",

              layout: {
                visibility: "none",
              },

              paint: {
                "raster-opacity": 1,
                "raster-resampling": "linear",
                "raster-fade-duration": 0,
              },
            },
          ],
        },
      });

      mapRef.current = map;

      // Navigation control.
      map.addControl(
        new NavigationControl({
          showCompass: true,
          showZoom: true,
          visualizePitch: true,
        }),
        "top-left"
      );

      // Globe projection.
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

      // Map load.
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
        }

        setMapReady(true);
        setError("");

        console.log(
          "Sankat-Mitra: India-focused 3D Earth initialized."
        );

        onLoadRef.current?.(map);
      });

      // Map errors.
      map.on("error", (event) => {
        const mapError = event.error || event;
        const failedSourceId =
          event.sourceId || mapError.sourceId;

        console.error(
          "MapLibre / NASA GIBS error:",
          mapError
        );

        if (
          failedSourceId === "nasaSatellite" ||
          failedSourceId === "nasaModis"
        ) {
          setSatelliteTileError(
            "NASA satellite imagery tiles could not be loaded. Try another observation date or satellite source."
          );

          onErrorRef.current?.(mapError);
        }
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

    return () => {
      if (playTimerRef.current) {
        window.clearInterval(playTimerRef.current);
        playTimerRef.current = null;
      }

      modisScanControllerRef.current?.abort();
      modisDateCheckControllerRef.current?.abort();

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
  // UPDATE INDEPENDENT SATELLITE DATES
  // -----------------------------------------------------

  useEffect(() => {
    const map = mapRef.current;

    if (!mapReady || !map) return;

    setSatelliteTileError("");

    const viirsSource = map.getSource("nasaSatellite");
    const modisSource = map.getSource("nasaModis");

    if (viirsSource) {
      viirsSource.setTiles([
        getSatelliteTileUrl(viirsDate, "viirs"),
      ]);
    }

    if (modisSource) {
      modisSource.setTiles([
        getSatelliteTileUrl(modisDate, "modis"),
      ]);
    }

    map.triggerRepaint();
  }, [mapReady, viirsDate, modisDate]);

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
          getPrecipitationTileUrl(activeDate),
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
          "raster-opacity": precipitationOpacity / 100,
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
    activeDate,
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
        showSatellite && selectedSatellite === "viirs"
          ? "visible"
          : "none"
      );
    }

    if (map.getLayer("nasa-modis")) {
      map.setLayoutProperty(
        "nasa-modis",
        "visibility",
        showSatellite && selectedSatellite === "modis"
          ? "visible"
          : "none"
      );
    }
  }, [mapReady, showSatellite, selectedSatellite]);

  // -----------------------------------------------------
  // VALIDATE MANUALLY SELECTED MODIS DATE
  // -----------------------------------------------------

  const validateAndSetModisDate = useCallback(
    async (date) => {
      modisDateCheckControllerRef.current?.abort();

      const controller = new AbortController();

      modisDateCheckControllerRef.current = controller;

      setSatelliteTileError("");

      const usable = await probeModisDate(
        date,
        controller.signal
      );

      if (controller.signal.aborted) return false;

      if (!usable) {
        setSatelliteTileError(
          `No usable MODIS imagery was found for ${date} over the tested India tile. The previous MODIS observation has been retained.`
        );

        return false;
      }

      setModisDate(date);

      setModisDateStatus(
        `Verified India tile: ${date}`
      );

      return true;
    },
    []
  );

  // -----------------------------------------------------
  // DATE NAVIGATION
  // -----------------------------------------------------

  const changeDate = useCallback(
    async (amount) => {
      const currentDate =
        selectedSatellite === "modis"
          ? modisDate
          : viirsDate;

      const nextDate = addDays(currentDate, amount);

      if (nextDate < minimumDate) return;
      if (nextDate > latestDate) return;

      if (selectedSatellite === "modis") {
        await validateAndSetModisDate(nextDate);
      } else {
        setViirsDate(nextDate);
        setSatelliteTileError("");
      }
    },
    [
      selectedSatellite,
      viirsDate,
      modisDate,
      minimumDate,
      latestDate,
      validateAndSetModisDate,
    ]
  );

  const handleDateChange = async (event) => {
    const value = event.target.value;

    if (!value) return;
    if (value < minimumDate || value > latestDate) return;

    if (selectedSatellite === "modis") {
      await validateAndSetModisDate(value);
    } else {
      setViirsDate(value);
      setSatelliteTileError("");
    }
  };

  // -----------------------------------------------------
  // DATE PLAYBACK
  // -----------------------------------------------------

  useEffect(() => {
    if (!isPlaying) return;

    let active = true;

    playTimerRef.current = window.setInterval(async () => {
      const currentDate =
        selectedSatellite === "modis"
          ? modisDate
          : viirsDate;

      if (currentDate >= latestDate) {
        setIsPlaying(false);
        return;
      }

      const nextDate = addDays(currentDate, 1);

      if (selectedSatellite === "modis") {
        const usable = await validateAndSetModisDate(nextDate);

        if (!active || !usable) {
          setIsPlaying(false);
        }
      } else {
        setViirsDate(nextDate);
      }
    }, 1800);

    return () => {
      active = false;

      if (playTimerRef.current) {
        window.clearInterval(playTimerRef.current);
        playTimerRef.current = null;
      }
    };
  }, [
    isPlaying,
    selectedSatellite,
    viirsDate,
    modisDate,
    latestDate,
    validateAndSetModisDate,
  ]);

  // Stop playback when changing satellites.
  useEffect(() => {
    setIsPlaying(false);
  }, [selectedSatellite]);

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

      {/* ATTRIBUTION */}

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

      {/* GLOBE */}

      <div
        ref={mapElementRef}
        className="absolute inset-0 h-full w-full"
      />

      {/* NAVIGATION CONTROLS */}

      <div
        ref={navigationControlsRef}
        className="india-navigation-controls absolute left-3 top-[140px] z-30 flex flex-col items-start"
        aria-label="Globe navigation controls"
      />

      {/* LOADING */}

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
          {/* SATELLITE TILE ERROR */}

          {satelliteTileError && (
            <div
              role="status"
              className="absolute left-3 right-3 top-[72px] z-30 rounded-lg border border-amber-400/40 bg-amber-950/90 px-3 py-2 text-xs text-amber-100 shadow-xl sm:left-1/2 sm:right-auto sm:w-[min(520px,calc(100%-24px))] sm:-translate-x-1/2"
            >
              {satelliteTileError}
            </div>
          )}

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

          {/* INDIA FOCUS */}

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

                {/* SATELLITE SELECTOR */}

                <div className="mb-3">
                  <label
                    htmlFor="satellite-source"
                    className="mb-2 block text-[10px] font-semibold text-gray-300"
                  >
                    Satellite imagery source
                  </label>

                  <select
                    id="satellite-source"
                    value={selectedSatellite}
                    onChange={(event) =>
                      setSelectedSatellite(event.target.value)
                    }
                    className="block w-full appearance-none rounded-md border border-cyan-500/40 bg-slate-900 px-3 py-2 text-xs font-medium !text-white shadow-sm outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400 [&>option]:bg-slate-900 [&>option]:text-white"
                    style={{
                      colorScheme: "dark",
                      color: "#ffffff",
                      backgroundColor: "#0f172a",
                    }}
                  >
                    <option value="viirs">
                      VIIRS NOAA-20
                    </option>

                    <option value="modis">
                      MODIS Terra
                    </option>
                  </select>
                </div>

                {/* SATELLITE VISIBILITY */}

                <label className="mb-3 flex cursor-pointer items-center gap-2 text-xs !text-white">
                  <input
                    type="checkbox"
                    checked={showSatellite}
                    onChange={(event) =>
                      setShowSatellite(event.target.checked)
                    }
                    className="accent-cyan-500"
                  />

                  {selectedSatellite === "viirs"
                    ? "VIIRS NOAA-20"
                    : "MODIS Terra"}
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

              <div className="mb-3 flex items-center justify-between gap-2">
                <p className="text-[10px] font-bold uppercase tracking-wider text-cyan-300">
                  Satellite Observation
                </p>

                <button
                  type="button"
                  onClick={() =>
                    setShowObservationControls(false)
                  }
                  aria-label="Hide observation controls"
                  className="rounded-md border border-white/20 bg-white/5 px-3 py-1.5 text-[10px] font-semibold !text-white transition hover:border-red-400/50 hover:bg-red-500/20 hover:!text-red-300"
                >
                  Hide
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-[10px] font-semibold uppercase !text-gray-400">
                    {selectedSatellite === "modis"
                      ? "MODIS observation date"
                      : "VIIRS observation date"}
                  </p>

                  <p className="mt-1 text-sm font-bold !text-white">
                    {activeDate}
                  </p>

                  {selectedSatellite === "modis" && (
                    <p
                      className="mt-1 max-w-[220px] text-[9px] text-cyan-300"
                      role="status"
                    >
                      {modisDateChecking
                        ? "Checking recent imagery..."
                        : modisDateStatus}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => changeDate(-1)}
                    disabled={
                      activeDate <= minimumDate ||
                      (selectedSatellite === "modis" &&
                        modisDateChecking)
                    }
                    className="rounded-md border border-white/20 px-3 py-2 text-xs !text-white hover:bg-white/10 disabled:opacity-40"
                  >
                    Previous
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setIsPlaying((current) => !current)
                    }
                    disabled={
                      selectedSatellite === "modis" &&
                      modisDateChecking
                    }
                    className="rounded-md bg-blue-700 px-4 py-2 text-xs font-semibold !text-white hover:bg-blue-600 disabled:opacity-40"
                  >
                    {isPlaying ? "Pause" : "Play"}
                  </button>

                  <button
                    type="button"
                    onClick={() => changeDate(1)}
                    disabled={
                      activeDate >= latestDate ||
                      (selectedSatellite === "modis" &&
                        modisDateChecking)
                    }
                    className="rounded-md border border-white/20 px-3 py-2 text-xs !text-white hover:bg-white/10 disabled:opacity-40"
                  >
                    Next
                  </button>

                  <input
                    type="date"
                    value={activeDate}
                    min={minimumDate}
                    max={latestDate}
                    onChange={handleDateChange}
                    disabled={
                      selectedSatellite === "modis" &&
                      modisDateChecking
                    }
                    aria-label="Select satellite observation date"
                    className="rounded-md border border-white/20 bg-gray-900 px-2 py-2 text-xs text-white disabled:opacity-40"
                  />
                </div>
              </div>

              <div className="mt-3 border-t border-white/10 pt-2 text-left">
                <span className="text-[9px] font-medium tracking-wide text-gray-300">
                  NASA GIBS | BLUE MARBLE + VIIRS + MODIS + GPM IMERG | INDIA
                </span>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() =>
                setShowObservationControls(true)
              }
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