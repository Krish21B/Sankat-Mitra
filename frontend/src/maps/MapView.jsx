import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  GoogleMap,
  MarkerF,
  PolylineF,
  CircleF,
  useJsApiLoader,
} from "@react-google-maps/api";
import {
  LocateFixed,
  Hospital,
  Waves,
  Search,
  Ruler,
  Clock3,
  Layers3,
  X,
  MapPin,
  Wind,
  Satellite,
  Navigation,
} from "lucide-react";

const containerStyle = {
width: "100%",
height: "100%",
};
const DEFAULT_CENTER = {
lat: 22.5937,
lng: 79.9629,
};
const libraries = ["geometry"];
const DISASTER_NAMES = {
flood: "Flood",
earthquake: "Earthquake",
cyclone: "Cyclone",
landslide: "Landslide",
wildfire: "Wildfire",
heatwave: "Heatwave",
drought: "Drought",
"heavy-rain": "Heavy Rain",
};
const SERVICE_NAMES = {
hospital: "Hospitals",
shelter: "Shelters",
police: "Police",
};
/* MAP FEATURE THUMBNAILS */
function FeatureThumbnail({ type }) {
const common = {
width: 60,
height: 60,
viewBox: "0 0 60 60",
xmlns: "http://www.w3.org/2000/svg",
className: "block h-[60px] w-[60px]",
};
const road = (
<path
d="M-5 50 L18 34 L29 27 L65 7"
stroke="#ffffff"
strokeWidth="13"
fill="none"
/>
);
if (type === "transit") {
return (
<svg {...common}>
<rect width="60" height="60" rx="9" fill="#e8edf5" />
<path d="M0 42 C15 38 28 40 60 45" stroke="#8ea4c2" strokeWidth="5" fill="none" />
<path d="M0 46 C20 42 40 47 60 50" stroke="#4256b8" strokeWidth="3" fill="none" />
<path d="M0 38 C20 34 38 38 60 41" stroke="#e63c54" strokeWidth="2" fill="none" />
<rect x="35" y="5" width="16" height="18" rx="3" fill="#2969d8" />
<path d="M39 9h8v8h-8z" fill="#fff" />
<circle cx="41" cy="21" r="2" fill="#fff" />
<circle cx="47" cy="21" r="2" fill="#fff" />
</svg>
);
}
if (type === "traffic") {
return (
<svg {...common}>
<rect width="60" height="60" rx="9" fill="#d9f1e8" />
{road}
<path d="M-5 50 L18 34 L29 27 L65 7" stroke="#5f7482" strokeWidth="8" fill="none" />
<path d="M-5 50 L18 34 L29 27 L65 7" stroke="#e83333" strokeWidth="5" fill="none" />
<path d="M18 0 L25 17 L28 29" stroke="#ffffff" strokeWidth="11" fill="none" />
<path d="M18 0 L25 17 L28 29" stroke="#5e7c87" strokeWidth="7" fill="none" />
</svg>
);
}
if (type === "biking") {
return (
<svg {...common}>
<rect width="60" height="60" rx="9" fill="#d7efe5" />
<path d="M-5 45 C8 35 12 23 22 18 C34 12 45 19 65 10" stroke="#ffffff" strokeWidth="12" fill="none" />
<path d="M-5 45 C8 35 12 23 22 18 C34 12 45 19 65 10" stroke="#49a276" strokeWidth="7" fill="none" />
<circle cx="18" cy="40" r="9" fill="#fff" stroke="#238f6a" strokeWidth="3" />
<circle cx="43" cy="39" r="9" fill="#fff" stroke="#238f6a" strokeWidth="3" />
<path d="M18 40 L28 27 L36 40 L18 40 M28 27 L36 25 L43 39" stroke="#238f6a" strokeWidth="2" fill="none" />
</svg>
);
}
if (type === "terrain") {
return (
<svg {...common}>
<rect width="60" height="60" rx="9" fill="#dfe6dd" />
<path d="M0 52 L17 25 L28 40 L39 17 L60 48 V60 H0Z" fill="#7d907b" />
<path d="M0 52 L17 25 L28 40 L39 17 L60 48" stroke="#596c58" strokeWidth="3" fill="none" />
<path d="M10 49 C20 42 23 44 31 48 M25 34 C34 29 39 30 48 34" stroke="#d8ddca" strokeWidth="3" fill="none" />
</svg>
);
}
if (type === "streetview") {
return (
<svg {...common} role="img" aria-label="Street View panorama illustration">
<defs>
<linearGradient id="streetSky" x1="0" y1="0" x2="0" y2="1">
<stop offset="0%" stopColor="#bde7f8" />
<stop offset="100%" stopColor="#f5fbff" />
</linearGradient>
</defs>
<rect width="60" height="60" rx="9" fill="url(#streetSky)" />
<circle cx="46" cy="12" r="5" fill="#ffd166" />
<path d="M0 37 L11 24 L18 31 L28 18 L40 34 L49 26 L60 36 V47 H0Z" fill="#9fc5b1" />
<path d="M0 60 L16 39 L44 39 L60 60Z" fill="#64748b" />
<path d="M27 42 L29 60 M35 42 L38 60" stroke="#f8fafc" strokeWidth="2" strokeDasharray="4 3" />
<path d="M0 48 L18 43 M60 48 L43 43" stroke="#dbeafe" strokeWidth="2" />
<circle cx="31" cy="30" r="4.5" fill="#f59e0b" />
<path d="M31 35 L31 47 M26 39 L22 44 M36 39 L40 44 M31 47 L26 55 M31 47 L36 55" stroke="#f59e0b" strokeWidth="3.5" strokeLinecap="round" />
</svg>
);
}
if (type === "air-quality") {
return (
<svg {...common} role="img" aria-label="Air quality and clean wind illustration">
<rect width="60" height="60" rx="9" fill="#e6f4fa" />
<path d="M0 45 C10 38 18 42 28 36 C38 30 47 35 60 27 V60 H0Z" fill="#c8e7f2" />
<path d="M10 23 H34 C40 23 40 15 34 15 C31 15 29 17 29 19" fill="none" stroke="#3984a8" strokeWidth="3.2" strokeLinecap="round" />
<path d="M5 31 H43 C51 31 51 23 45 23" fill="none" stroke="#5aa6c5" strokeWidth="3.2" strokeLinecap="round" />
<path d="M17 39 H34 C40 39 40 46 34 46 C31 46 30 44 30 43" fill="none" stroke="#3984a8" strokeWidth="3.2" strokeLinecap="round" />
<circle cx="48" cy="12" r="4" fill="#f6c85f" />
</svg>
);
}
if (type === "default") {
return (
<svg {...common}>
<rect width="60" height="60" rx="9" fill="#bce7dc" />
<path d="M-5 50 C8 39 16 36 28 27 C40 18 48 18 65 7" stroke="#fff" strokeWidth="11" fill="none" />
<path d="M-5 50 C8 39 16 36 28 27 C40 18 48 18 65 7" stroke="#65a4d5" strokeWidth="7" fill="none" />
<path d="M22 0 L28 15 L31 29" stroke="#fff" strokeWidth="8" fill="none" />
<path d="M22 0 L28 15 L31 29" stroke="#8bb0d2" strokeWidth="5" fill="none" />
</svg>
);
}
if (type === "satellite") {
return (
<svg {...common} role="img" aria-label="Earth observation satellite illustration">
<defs>
<linearGradient id="satelliteSpace" x1="0" y1="0" x2="1" y2="1">
<stop offset="0%" stopColor="#dbeafe" />
<stop offset="100%" stopColor="#a5c5e8" />
</linearGradient>
</defs>
<rect width="60" height="60" rx="9" fill="url(#satelliteSpace)" />
<circle cx="30" cy="31" r="22" fill="#2563a6" />
<path d="M10 26 L20 20 L25 25 L21 32 L14 34Z M31 12 L40 16 L37 22 L31 24 L27 18Z M34 34 L45 30 L48 38 L41 47 L34 43Z" fill="#65a77b" />
<path d="M8 39 C17 34 23 38 31 35 C39 31 45 36 51 33" fill="none" stroke="#b7d8f0" strokeWidth="2" />
<g transform="translate(31 20) rotate(35)">
<rect x="-5" y="-5" width="10" height="10" rx="2" fill="#f8fafc" stroke="#334155" strokeWidth="1.5" />
<rect x="-20" y="-7" width="10" height="14" rx="1" fill="#1d4ed8" stroke="#eff6ff" strokeWidth="1" />
<path d="M-17 -7 V7 M-13 -7 V7 M10 -7 H20 V7 H10Z M13 -7 V7 M17 -7 V7" stroke="#eff6ff" strokeWidth="0.8" fill="#3b82f6" />
<path d="M-10 0 H-5 M5 0 H10" stroke="#334155" strokeWidth="2" />
<path d="M0 -5 L0 -10" stroke="#334155" strokeWidth="1.5" />
<circle cx="0" cy="-11" r="1.5" fill="#f59e0b" />
</g>
</svg>
);
}
if (type === "viirs") {
return (
<svg {...common} role="img" aria-label="NASA VIIRS satellite imagery logo">
  <defs>
    <linearGradient id="viirsEarth" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#0b4f8a" />
      <stop offset="100%" stopColor="#071d3a" />
    </linearGradient>
  </defs>
  <rect width="60" height="60" rx="9" fill="#e8f1fb" />
  <circle cx="30" cy="31" r="21" fill="url(#viirsEarth)" />
  <path d="M12 27 L21 20 L27 23 L24 31 L16 35Z M31 12 L40 17 L38 24 L31 25 L27 18Z M34 34 L45 30 L49 38 L41 48 L34 43Z" fill="#43a879" />
  <path d="M11 39 C20 33 25 39 33 34 C40 30 45 35 50 31" fill="none" stroke="#8bd5e8" strokeWidth="2" />
  <path d="M5 15 Q30 -2 55 15 M5 45 Q30 62 55 45" fill="none" stroke="#e05b45" strokeWidth="2" />
  <g transform="translate(30 7)">
    <rect x="-3.5" y="-2" width="7" height="9" rx="1.5" fill="#f8fafc" stroke="#334155" strokeWidth="1" />
    <path d="M-5 0 H-13 V5 H-5 M5 0 H13 V5 H5" fill="#2563a6" stroke="#334155" strokeWidth="1" />
  </g>
  <rect x="16" y="48" width="28" height="9" rx="4.5" fill="#ffffff" />
  <text x="30" y="54.5" textAnchor="middle" fontSize="6.5" fontWeight="700" fill="#174a7e">VIIRS</text>
</svg>
);
}
return null;
}
function formatDistance(metres) {
if (!Number.isFinite(metres)) return "0 m";
if (metres < 1000) return `${Math.round(metres)} m`;
return `${(metres / 1000).toFixed(2)} km`;
}
function getAirQualityGridColor(aqi) {
  if (aqi == null || !Number.isFinite(Number(aqi))) {
    return "#94a3b8";
  }

  const value = Number(aqi);

  if (value <= 20) return "#10b981";
  if (value <= 40) return "#84cc16";
  if (value <= 60) return "#facc15";
  if (value <= 80) return "#f97316";
  if (value <= 100) return "#ef4444";

  return "#7e22ce";
}
function getRouteGeometry(data) {
  if (data?.route?.geometry) {
    return data.route.geometry;
  }

  if (data?.type === "FeatureCollection") {
    const feature = data.features?.find(
      (item) =>
        item?.geometry &&
        ["LineString", "MultiLineString"].includes(
          item.geometry.type
        )
    );

    if (feature) {
      return feature.geometry;
    }
  }

  if (data?.geometry) {
    return data.geometry;
  }

  throw new Error(
    "The routing response does not contain valid route geometry."
  );
}
function convertRouteGeometryToCoordinates(geometry) {
  if (
    !geometry ||
    !Array.isArray(geometry.coordinates)
  ) {
    throw new Error("Invalid route geometry received from the backend.");
  }

  const convertLine = (coordinates) => {
    if (!Array.isArray(coordinates)) {
      throw new Error("Invalid route coordinates.");
    }

    const points = coordinates.map((point) => {
      if (
        !Array.isArray(point) ||
        point.length < 2 ||
        !Number.isFinite(Number(point[0])) ||
        !Number.isFinite(Number(point[1])) ||
        Number(point[0]) < -180 ||
        Number(point[0]) > 180 ||
        Number(point[1]) < -90 ||
        Number(point[1]) > 90
      ) {
        throw new Error("The route contains invalid coordinates.");
      }

      return {
        lat: Number(point[1]),
        lng: Number(point[0]),
      };
    });

    if (points.length < 2) {
      throw new Error("The route contains fewer than two points.");
    }

    return points;
  };

  if (geometry.type === "LineString") {
    return [convertLine(geometry.coordinates)];
  }

  if (geometry.type === "MultiLineString") {
    return geometry.coordinates.map(convertLine);
  }

  throw new Error(
    `Unsupported route geometry: ${geometry.type}`
  );
}
/* -------------------------------------------------------
   NASA GIBS VIIRS CONFIGURATION
------------------------------------------------------- */
const NASA_GIBS_BASE =
  "https://gibs.earthdata.nasa.gov/wmts/epsg3857/best";
const VIIRS_LAYER_ID = "VIIRS_NOAA20_CorrectedReflectance_TrueColor";
const VIIRS_TILE_MATRIX = "GoogleMapsCompatible_Level9";
// NOAA-20 corrected-reflectance imagery begins in 2018.
const VIIRS_START_DATE = "2018-01-05";

function getLatestSatelliteDate() {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() - 1);
  return date.toISOString().slice(0, 10);
}

function addSatelliteDays(dateString, amount) {
  const date = new Date(`${dateString}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + amount);
  return date.toISOString().slice(0, 10);
}

function getGibsTileCoordinates(coord, zoom) {
  const tileCount = 1 << zoom;
  if (coord.y < 0 || coord.y >= tileCount) return null;
  const x = ((coord.x % tileCount) + tileCount) % tileCount;
  return { x, y: coord.y };
}

/* MAIN MAP COMPONENT */
export default function MapView({
selectedDisaster = null,
selectedService = null,
}) {
const [mapType, setMapType] = useState("roadmap");
const [userLocation, setUserLocation] = useState(null);
const [locationAccuracy, setLocationAccuracy] = useState(null);
const [locationLoading, setLocationLoading] = useState(false);
const [locationError, setLocationError] = useState("");
const [mapInstance, setMapInstance] = useState(null);
const [routePaths, setRoutePaths] = useState([]);
const [routeError, setRouteError] = useState("");
const [availableRoutes, setAvailableRoutes] = useState([]);
const [selectedRouteIndex, setSelectedRouteIndex] = useState(0);
const [routeLoading, setRouteLoading] = useState(false);
const routeRequestRef = useRef(false);
const [destination, setDestination] = useState(null);
const [destinationMode, setDestinationMode] = useState(false);
const [searchQuery, setSearchQuery] = useState("");
const [searchResults, setSearchResults] = useState([]);
const [searchLoading, setSearchLoading] = useState(false);
const [searchError, setSearchError] = useState("");
const [showMapDetails, setShowMapDetails] = useState(false);
const [showTraffic, setShowTraffic] = useState(false);
const [showTransit, setShowTransit] = useState(false);
const [showBicycling, setShowBicycling] = useState(false);
const [showLabels, setShowLabels] = useState(true);
const [airQualityEnabled, setAirQualityEnabled] = useState(false);
const [selectedSatelliteDate, setSelectedSatelliteDate] =
  useState(getLatestSatelliteDate);
const latestSatelliteDate = getLatestSatelliteDate();
const [isSatellitePlaying, setIsSatellitePlaying] = useState(false);
const [showSatelliteControls, setShowSatelliteControls] = useState(true);
const viirsLayerRef = useRef(null);
const satellitePlaybackRef = useRef(null);
const [airQualityData, setAirQualityData] = useState(null);
const [airQualityGrid, setAirQualityGrid] = useState([]);
const [airQualityGridLoading, setAirQualityGridLoading] = useState(false);
const [airQualityGridError, setAirQualityGridError] = useState("");
const airQualityGridOverlaysRef = useRef([]);
const airQualityGridRequestRef = useRef(0);
const airQualityGridTimerRef = useRef(null);
const [airQualityLocation, setAirQualityLocation] = useState(null);
const [airQualityLoading, setAirQualityLoading] = useState(false);
const [airQualityError, setAirQualityError] = useState("");
const [measureMode, setMeasureMode] = useState(false);
const [measurePoints, setMeasurePoints] = useState([]);
const [measureDistance, setMeasureDistance] = useState(0);
const [travelTimeOpen, setTravelTimeOpen] = useState(false);
const trafficLayerRef = useRef(null);
const transitLayerRef = useRef(null);
const bicyclingLayerRef = useRef(null);
const zoomTimerRef = useRef(null);
const GOOGLE_MAPS_API_KEY =
import.meta.env.VITE_GOOGLE_MAPS_API_KEY || "";
const { isLoaded, loadError } = useJsApiLoader({
  googleMapsApiKey: GOOGLE_MAPS_API_KEY,
  id: "sankat-mitra-google-map",
  libraries,
});
/* Clean up timers and imagery overlays on unmount. */
useEffect(() => {
return () => {
if (zoomTimerRef.current) {
clearInterval(zoomTimerRef.current);
}
if (satellitePlaybackRef.current) {
clearInterval(satellitePlaybackRef.current);
satellitePlaybackRef.current = null;
}
};
}, []);
/* Create Google Maps overlay layers. */
useEffect(() => {
if (!isLoaded || !window.google?.maps) return;
if (!trafficLayerRef.current) {
trafficLayerRef.current = new window.google.maps.TrafficLayer();
}
if (!transitLayerRef.current) {
transitLayerRef.current = new window.google.maps.TransitLayer();
}
if (!bicyclingLayerRef.current) {
bicyclingLayerRef.current = new window.google.maps.BicyclingLayer();
}
}, [isLoaded]);
/* -------------------------------------------------------
   NASA VIIRS NOAA-20 TRUE-COLOUR IMAGERY
   Uses the same EPSG:3857 GoogleMapsCompatible tile grid as
   Google Maps, so tile rows/columns remain geographically aligned.
------------------------------------------------------- */
useEffect(() => {
  if (!isLoaded || !window.google?.maps || !mapInstance) return;

  const overlays = mapInstance.overlayMapTypes;
  const previousLayer = viirsLayerRef.current;

  if (previousLayer) {
    const previousIndex = overlays.getArray().indexOf(previousLayer);
    if (previousIndex !== -1) overlays.removeAt(previousIndex);
    viirsLayerRef.current = null;
  }

  if (mapType !== "viirs") return;

  const layer = new window.google.maps.ImageMapType({
    tileSize: new window.google.maps.Size(256, 256),
    name: "NASA VIIRS NOAA-20 True Color",
    opacity: 1,
    minZoom: 0,
    maxZoom: 9,
    getTileUrl: (coord, zoom) => {
      const tile = getGibsTileCoordinates(coord, zoom);
      if (!tile) return null;

      return (
        `${NASA_GIBS_BASE}/${VIIRS_LAYER_ID}/default/` +
        `${selectedSatelliteDate}/${VIIRS_TILE_MATRIX}/` +
        `${zoom}/${tile.y}/${tile.x}.jpeg`
      );
    },
  });

  viirsLayerRef.current = layer;
  overlays.push(layer);

  return () => {
    const index = overlays.getArray().indexOf(layer);
    if (index !== -1) overlays.removeAt(index);
    if (viirsLayerRef.current === layer) {
      viirsLayerRef.current = null;
    }
  };
}, [isLoaded, mapInstance, mapType, selectedSatelliteDate]);

/* -------------------------------------------------------
   VIIRS DATE NAVIGATION AND PLAYBACK
------------------------------------------------------- */
const changeSatelliteDate = useCallback(
  (amount) => {
    setSelectedSatelliteDate((currentDate) => {
      const nextDate = addSatelliteDays(currentDate, amount);
      if (nextDate < VIIRS_START_DATE) return VIIRS_START_DATE;
      if (nextDate > latestSatelliteDate) return latestSatelliteDate;
      return nextDate;
    });
  },
  [latestSatelliteDate]
);

const handleSatelliteDateChange = useCallback(
  (event) => {
    const value = event.target.value;
    if (value && value >= VIIRS_START_DATE && value <= latestSatelliteDate) {
      setSelectedSatelliteDate(value);
    }
  },
  [latestSatelliteDate]
);

useEffect(() => {
  if (!isSatellitePlaying || mapType !== "viirs") return;

  satellitePlaybackRef.current = window.setInterval(() => {
    setSelectedSatelliteDate((currentDate) =>
      currentDate >= latestSatelliteDate
        ? currentDate
        : addSatelliteDays(currentDate, 1)
    );
  }, 1200);

  return () => {
    if (satellitePlaybackRef.current) {
      window.clearInterval(satellitePlaybackRef.current);
      satellitePlaybackRef.current = null;
    }
  };
}, [isSatellitePlaying, latestSatelliteDate, mapType]);

useEffect(() => {
  if (mapType !== "viirs" && isSatellitePlaying) {
    setIsSatellitePlaying(false);
  }
  if (selectedSatelliteDate >= latestSatelliteDate && isSatellitePlaying) {
    setIsSatellitePlaying(false);
  }
}, [mapType, isSatellitePlaying, selectedSatelliteDate, latestSatelliteDate]);

/* Turn map layers on or off. */
useEffect(() => {
if (!mapInstance) return;
trafficLayerRef.current?.setMap(showTraffic ? mapInstance : null);
transitLayerRef.current?.setMap(showTransit ? mapInstance : null);
bicyclingLayerRef.current?.setMap(showBicycling ? mapInstance : null);
}, [mapInstance, showTraffic, showTransit, showBicycling]);
/* Show or hide map labels. */
useEffect(() => {
if (!mapInstance) return;
mapInstance.setOptions({
styles: showLabels
? []
: [
{
featureType: "all",
elementType: "labels",
stylers: [{ visibility: "off" }],
},
],
});
}, [mapInstance, showLabels]);
const handleMapLoad = useCallback((map) => {
console.log("SANKAT-MITRA: Google Map loaded");
setMapInstance(map);
}, []);


const calculateRoute = useCallback(
  async (destination, facilityType = "other") => {
    // Prevent duplicate requests while routing is in progress.
    if (routeRequestRef.current) return;
    if (!mapInstance) {
      setRouteError("The map is not ready yet.");
      return;
    }

    if (!userLocation) {
      setRouteError("Please select My Location before requesting a route.");
      return;
    }

    if (
      !Number.isFinite(destination?.lat) ||
      !Number.isFinite(destination?.lng)
    ) {
      setRouteError("The destination coordinates are invalid.");
      return;
    }

    routeRequestRef.current = true;
    setRouteLoading(true);
    setRouteError("");

    try {
      const apiBaseUrl = (
        import.meta.env.VITE_API_BASE_URL ||
        ""
      ).replace(/\/+$/, "");

      const response = await fetch(
        `${apiBaseUrl}/api/routing/route`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            origin: {
              lat: userLocation.lat,
              lon: userLocation.lng,
            },
            destination: {
              lat: destination.lat,
              lon: destination.lng,
            },
            facility_type: facilityType,
          }),
        }
      );

      const data = await response.json();

      console.log("SANKAT-MITRA ROUTING RESPONSE:", data);

      if (!response.ok) {
        throw new Error(
          data.detail ||
          `Routing failed with HTTP ${response.status}.`
        );
      }

      // Prefer the new multiple-route response.
      // Retain compatibility with the previous single-route API.
      let rawRoutes = [];

      if (Array.isArray(data.routes) && data.routes.length > 0) {
        rawRoutes = data.routes;
      } else if (data.route) {
        rawRoutes = [data.route];
      } else {
        // Compatibility with older GeoJSON responses.
        const geometry = getRouteGeometry(data);

        rawRoutes = [{
          type: "Feature",
          geometry,
          properties: {},
        }];
      }

      const validRoutes = [];

      rawRoutes.forEach((route, index) => {
        try {
          const geometry =
            route?.geometry ||
            route?.route?.geometry;

          if (!geometry) {
            console.warn(
              `Skipping route ${index + 1}: missing geometry`
            );
            return;
          }

          const paths =
            convertRouteGeometryToCoordinates(geometry);

          if (
            !paths.length ||
            paths.some((path) => path.length < 2)
          ) {
            return;
          }

          validRoutes.push({
            paths,
            properties: route.properties || {},
            geometry,
          });
        } catch (error) {
          console.warn(
            `Skipping invalid route ${index + 1}:`,
            error
          );
        }
      });

      if (validRoutes.length === 0) {
        throw new Error(
          "The routing service returned no valid road routes."
        );
      }

      // The backend sorts routes by distance.
      // Preserve its order so Route 1 remains the shortest returned route.
      setAvailableRoutes(validRoutes);
      setSelectedRouteIndex(0);
      setRoutePaths(validRoutes[0].paths);

      // Fit the map to all returned alternatives, not just Route 1.
      const bounds = new window.google.maps.LatLngBounds();

      validRoutes.forEach((route) => {
        route.paths.forEach((path) => {
          path.forEach((point) => {
            bounds.extend(point);
          });
        });
      });

      mapInstance.fitBounds(bounds, 60);

      console.log(
        `Sankat-Mitra: ${validRoutes.length} route(s) available.`,
        validRoutes
      );

    } catch (error) {
      console.error("Sankat-Mitra route error:", error);

      setRouteError(
        error.message || "Unable to calculate the route."
      );

      setRoutePaths([]);
      setAvailableRoutes([]);
      setSelectedRouteIndex(0);

    } finally {
      routeRequestRef.current = false;
      setRouteLoading(false);
    }
  },
  [mapInstance, userLocation]
);


/* SELECT A DESTINATION ON THE MAP */
const handleDestinationSelect = useCallback(
  (event) => {
    if (!destinationMode || !event.latLng) {
      return;
    }

    const selectedDestination = {
      lat: event.latLng.lat(),
      lng: event.latLng.lng(),
    };

    setDestination(selectedDestination);
    setDestinationMode(false);
    setRouteError("");
    setRoutePaths([]);

    // A starting location is required before routing.
    if (!userLocation) {
      setRouteError(
        "Destination selected. Click My Location to get your current position, then calculate the route."
      );
      return;
    }

    calculateRoute(selectedDestination, "other");
  },
  [destinationMode, userLocation, calculateRoute]
);

/* CALCULATE ROUTE TO THE SELECTED DESTINATION */
const routeToDestination = useCallback(() => {
  if (!destination) {
    setRouteError(
      "First click Destination and select a point on the map."
    );
    return;
  }

  if (!userLocation) {
    setRouteError(
      "Please click My Location to get your current position first."
    );
    return;
  }

  calculateRoute(destination, "other");
}, [destination, userLocation, calculateRoute]);

/* CLEAR DESTINATION AND ROUTE */
const clearDestination = useCallback(() => {
  setDestination(null);
  setDestinationMode(false);
  setRoutePaths([]);
  setAvailableRoutes([]);
  setSelectedRouteIndex(0);
  setRouteError("");
  setRouteLoading(false);
}, []);
/* Google Maps options. */
const mapOptions = useMemo(() => {
if (!isLoaded || !window.google?.maps) {
return {
mapTypeControl: false,
streetViewControl: true,
fullscreenControl: true,
zoomControl: false,
};
}
return {
mapTypeControl: false,
streetViewControl: true,
streetViewControlOptions: {
position: window.google.maps.ControlPosition.RIGHT_BOTTOM,
},
zoomControl: false,
fullscreenControl: true,
fullscreenControlOptions: {
position: window.google.maps.ControlPosition.LEFT_BOTTOM,
},
clickableIcons: true,
gestureHandling: "greedy",
rotateControl: false,
scaleControl: true,
renderingType: "RASTER",
};
}, [isLoaded]);
/* SEARCH LOCATIONS WITHOUT GOOGLE PLACES (OPENSTREETMAP PHOTON) */
const searchPlaces = useCallback(async () => {
  const query = searchQuery.trim();
  if (!query) {
    setSearchResults([]);
    setSearchError("Enter a location to search.");
    return;
  }

  setSearchLoading(true);
  setSearchError("");
  setSearchResults([]);

  try {
    const params = new URLSearchParams({ q: query, limit: "8", lang: "en" });
    const response = await fetch(`https://photon.komoot.io/api/?${params.toString()}`, {
      headers: { Accept: "application/json" },
    });
    if (!response.ok) {
      throw new Error(`Location search returned HTTP ${response.status}`);
    }

    const data = await response.json();
    const results = (Array.isArray(data.features) ? data.features : [])
      .filter((feature) => {
        const coordinates = feature?.geometry?.coordinates;
        return Array.isArray(coordinates) &&
          Number.isFinite(coordinates[0]) && Number.isFinite(coordinates[1]) &&
          Math.abs(coordinates[0]) <= 180 && Math.abs(coordinates[1]) <= 90;
      })
      .map((feature, index) => {
        const properties = feature.properties || {};
        const [longitude, latitude] = feature.geometry.coordinates;
        const name = properties.name || properties.street || properties.city || properties.county || "Unnamed location";
        const details = [
          properties.street && properties.street !== name ? properties.street : null,
          properties.city,
          properties.state,
          properties.country,
        ].filter(Boolean).filter((value, i, values) => values.indexOf(value) === i).join(", ");
        return { id: `${index}-${longitude}-${latitude}`, name, details, latitude, longitude };
      });

    setSearchResults(results);
    if (results.length === 0) setSearchError("No matching locations found. Try another search.");
  } catch (error) {
    console.error("Sankat-Mitra location search error:", error);
    setSearchError(error.message || "Unable to search locations. Please try again.");
  } finally {
    setSearchLoading(false);
  }
}, [searchQuery]);

/* Locate the user's current position. */
const locateUser = useCallback(() => {
if (!navigator.geolocation) {
setLocationError("Geolocation is not supported by this browser.");
return;
}
if (!mapInstance) {
setLocationError("Map is not ready yet.");
return;
}
setLocationLoading(true);
setLocationError("");
if (zoomTimerRef.current) {
clearInterval(zoomTimerRef.current);
zoomTimerRef.current = null;
}
navigator.geolocation.getCurrentPosition(
(position) => {
const location = {
lat: position.coords.latitude,
lng: position.coords.longitude,
};
setUserLocation(location);
setLocationAccuracy(
Number.isFinite(position.coords.accuracy)
? position.coords.accuracy
: null
);
mapInstance.panTo(location);
const currentZoom = mapInstance.getZoom() || 10;
const targetZoom = 16;
if (currentZoom >= targetZoom) {
mapInstance.setZoom(targetZoom);
setLocationLoading(false);
return;
}
let zoom = currentZoom;
zoomTimerRef.current = setInterval(() => {
zoom += 1;
if (zoom >= targetZoom) {
zoom = targetZoom;
clearInterval(zoomTimerRef.current);
zoomTimerRef.current = null;
setLocationLoading(false);
}
mapInstance.setZoom(zoom);
}, 140);
},
(error) => {
console.error("SANKAT-MITRA LOCATION ERROR:", error);
setLocationLoading(false);
let message = "Unable to get your location.";
if (error.code === error.PERMISSION_DENIED) {
message =
"Location permission was denied. Please allow location access.";
} else if (error.code === error.POSITION_UNAVAILABLE) {
message = "Your location is currently unavailable.";
} else if (error.code === error.TIMEOUT) {
message = "Location request timed out.";
}
setLocationError(message);
},
{
enableHighAccuracy: true,
timeout: 15000,
maximumAge: 30000,
}
);
}, [mapInstance]);

/* FETCH AIR QUALITY FOR THE CURRENT MAP CENTER */
const refreshAirQuality = useCallback(async (targetLocation = null) => {
  if (!mapInstance) {
    setAirQualityError("The map is not ready yet.");
    return;
  }

  const center = mapInstance.getCenter();

  const location = targetLocation ?? (
    center
        ? {
            lat: center.lat(),
            lng: center.lng(),
        }
        : null
    );

    if (!location) {
    setAirQualityError("Unable to determine the selected location.");
    return;
    }

  setAirQualityLocation(location);
  setAirQualityLoading(true);
  setAirQualityError("");

  try {
    const apiBaseUrl = (
      import.meta.env.VITE_API_BASE_URL ||
      ""
    ).replace(/\/+$/, "");

    const params = new URLSearchParams({
        latitude: String(location.latitude ?? location.lat),
        longitude: String(location.longitude ?? location.lng),
    });

    const response = await fetch(
      `${apiBaseUrl}/api/air-quality/current?${params}`
    );

    if (!response.ok) {
      throw new Error(`Air quality service returned HTTP ${response.status}`);
    }

    const data = await response.json();
    console.log("Sankat-Mitra air-quality response:", data);
    if (!data.current) {
      throw new Error("No current air-quality data was returned.");
    }

    setAirQualityData(data);
  } catch (error) {
    console.error("Sankat-Mitra air quality error:", error);
    setAirQualityData(null);
    setAirQualityError(
      error.message || "Unable to load air-quality data."
    );
  } finally {
    setAirQualityLoading(false);
  }
}, [mapInstance]);

/* SELECT A PHOTON SEARCH RESULT */
const selectSearchResult = useCallback((result) => {
  if (!mapInstance) {
    setSearchError("The map is not ready yet.");
    return;
  }
  const selectedPosition = { lat: result.latitude, lng: result.longitude };
  setSearchQuery(result.name);
  setSearchResults([]);
  setSearchError("");
  setAirQualityLocation({ latitude: result.latitude, longitude: result.longitude });
  mapInstance.panTo(selectedPosition);
  mapInstance.setZoom(15);

  if (selectedService) calculateRoute(selectedPosition, selectedService);
  if (airQualityEnabled) {
    refreshAirQuality({ latitude: result.latitude, longitude: result.longitude });
  }
}, [mapInstance, selectedService, calculateRoute, airQualityEnabled, refreshAirQuality]);


/* LOAD DATA WHEN THE AIR QUALITY LAYER IS ENABLED */
useEffect(() => {
  if (airQualityEnabled && mapInstance) {
    refreshAirQuality();
  }

  if (!airQualityEnabled) {
    setAirQualityData(null);
    setAirQualityLocation(null);
    setAirQualityError("");
  }
}, [airQualityEnabled, mapInstance, refreshAirQuality]);

/* FETCH AIR-QUALITY GRID FOR THE VISIBLE MAP AREA */
useEffect(() => {
  if (!airQualityEnabled || !mapInstance) {
    setAirQualityGrid([]);
    setAirQualityGridError("");
    setAirQualityGridLoading(false);

    if (airQualityGridTimerRef.current) {
      clearTimeout(airQualityGridTimerRef.current);
      airQualityGridTimerRef.current = null;
    }

    airQualityGridRequestRef.current += 1;
    return;
  }

  const apiBaseUrl = (
    import.meta.env.VITE_API_BASE_URL ||
    ""
  ).replace(/\/+$/, "");

  const loadGrid = async () => {
    const bounds = mapInstance.getBounds();

    if (!bounds) return;

    const southWest = bounds.getSouthWest();
    const northEast = bounds.getNorthEast();

    const params = new URLSearchParams({
      west: String(southWest.lng()),
      south: String(southWest.lat()),
      east: String(northEast.lng()),
      north: String(northEast.lat()),
      zoom: String(Math.round(mapInstance.getZoom() || 10)),
    });

    const requestId = ++airQualityGridRequestRef.current;

    setAirQualityGridLoading(true);
    setAirQualityGridError("");

    try {
      const response = await fetch(
        `${apiBaseUrl}/api/air-quality/grid?${params.toString()}`
      );

      if (!response.ok) {
        throw new Error(
          `Air-quality grid returned HTTP ${response.status}`
        );
      }

      const data = await response.json();

      if (!Array.isArray(data.cells)) {
        throw new Error("The air-quality grid response is invalid.");
      }

      // Ignore an older request if the map has moved since it started.
      if (requestId !== airQualityGridRequestRef.current) return;

      setAirQualityGrid(data.cells);
    } catch (error) {
      if (requestId !== airQualityGridRequestRef.current) return;

      console.error("Sankat-Mitra air-quality grid error:", error);
      setAirQualityGrid([]);
      setAirQualityGridError(
        error.message || "Unable to load the air-quality grid."
      );
    } finally {
      if (requestId === airQualityGridRequestRef.current) {
        setAirQualityGridLoading(false);
      }
    }
  };

  // Debounce map movement so we do not call the API for every tiny movement.
  const scheduleGridRefresh = () => {
    if (airQualityGridTimerRef.current) {
      clearTimeout(airQualityGridTimerRef.current);
    }

    airQualityGridTimerRef.current = setTimeout(() => {
      airQualityGridTimerRef.current = null;
      loadGrid();
    }, 350);
  };

  const idleListener = mapInstance.addListener(
    "idle",
    scheduleGridRefresh
  );

  // Load the initial visible area immediately.
  loadGrid();

  return () => {
    window.google?.maps?.event?.removeListener(idleListener);

    if (airQualityGridTimerRef.current) {
      clearTimeout(airQualityGridTimerRef.current);
      airQualityGridTimerRef.current = null;
    }

    airQualityGridRequestRef.current += 1;
  };
}, [airQualityEnabled, mapInstance]);

/* DRAW AIR-QUALITY GRID CELLS ON GOOGLE MAPS */
useEffect(() => {
  // Remove rectangles from the previous grid before drawing a new one.
  airQualityGridOverlaysRef.current.forEach((overlay) => {
    overlay.setMap(null);
  });

  airQualityGridOverlaysRef.current = [];

  if (
    !airQualityEnabled ||
    !mapInstance ||
    !window.google?.maps ||
    airQualityGrid.length === 0
  ) {
    return;
  }

  const overlays = airQualityGrid
    .filter(
      (cell) =>
        Number.isFinite(Number(cell.west)) &&
        Number.isFinite(Number(cell.south)) &&
        Number.isFinite(Number(cell.east)) &&
        Number.isFinite(Number(cell.north))
    )
    .map((cell) => {
      const color = getAirQualityGridColor(cell.european_aqi);

      const rectangle = new window.google.maps.Rectangle({
        bounds: {
          west: Number(cell.west),
          south: Number(cell.south),
          east: Number(cell.east),
          north: Number(cell.north),
        },
        fillColor: color,
        fillOpacity: 0.38,
        strokeColor: color,
        strokeOpacity: 0.75,
        strokeWeight: 1,
        clickable: false,
        zIndex: 1,
      });

      rectangle.setMap(mapInstance);
      return rectangle;
    });

  airQualityGridOverlaysRef.current = overlays;

  return () => {
    overlays.forEach((overlay) => overlay.setMap(null));

    airQualityGridOverlaysRef.current =
      airQualityGridOverlaysRef.current.filter(
        (overlay) => !overlays.includes(overlay)
      );
  };
}, [airQualityEnabled, airQualityGrid, mapInstance]);

/* Distance measurement tools. */
const toggleMeasure = () => {
if (!mapInstance) return;
if (measureMode) {
setMeasureMode(false);
setMeasurePoints([]);
setMeasureDistance(0);
return;
}
setTravelTimeOpen(false);
setMeasureMode(true);
setMeasurePoints([]);
setMeasureDistance(0);
};
const handleMapClick = useCallback(
(event) => {
if (!measureMode || !event.latLng || !window.google?.maps) return;
const point = {
lat: event.latLng.lat(),
lng: event.latLng.lng(),
};
setMeasurePoints((current) => {
const next = [...current, point];
if (
next.length >= 2 &&
window.google.maps.geometry?.spherical
) {
let total = 0;
for (let index = 1; index < next.length; index += 1) {
const previous = new window.google.maps.LatLng(
next[index - 1].lat,
next[index - 1].lng
);
const currentPoint = new window.google.maps.LatLng(
next[index].lat,
next[index].lng
);
total +=
window.google.maps.geometry.spherical.computeDistanceBetween(
previous,
currentPoint
);
}
setMeasureDistance(total);
}
return next;
});
},
[measureMode]
);
const handleTravelTime = () => {
setMeasureMode(false);
setMeasurePoints([]);
setMeasureDistance(0);
setTravelTimeOpen((current) => !current);
};
const clearMeasurement = () => {
setMeasureMode(false);
setMeasurePoints([]);
setMeasureDistance(0);
};
/* API key and loading errors. */
if (!GOOGLE_MAPS_API_KEY) {
return (
<div className="flex h-full min-h-[400px] items-center justify-center bg-slate-200 p-4 dark:bg-slate-800 sm:p-6">
<div className="w-full max-w-md rounded-xl bg-white p-5 text-center shadow-lg dark:bg-slate-900 sm:p-6">
<h2 className="text-lg font-bold text-slate-900 dark:text-white">
Google Maps API key missing
</h2>
<p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
Add VITE_GOOGLE_MAPS_API_KEY to the root .env file and restart Vite.
</p>
</div>
</div>
);
}
if (loadError) {
return (
<div className="flex h-full min-h-[400px] items-center justify-center bg-slate-200 p-4 dark:bg-slate-800 sm:p-6">
<div className="w-full max-w-md rounded-xl bg-white p-5 text-center shadow-lg dark:bg-slate-900 sm:p-6">
<h2 className="text-lg font-bold text-red-600">
Google Maps failed to load
</h2>
<p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
Check your Google Maps API key and enabled APIs.
</p>
</div>
</div>
);
}
if (!isLoaded) {
return (
<div className="flex h-full min-h-[400px] items-center justify-center bg-slate-200 dark:bg-slate-800">
<div className="rounded-xl bg-white px-6 py-4 shadow dark:bg-slate-900">
<p className="text-sm font-medium text-slate-700 dark:text-slate-200">
Loading Google Maps...
</p>
</div>
</div>
);
}
const disasterName = DISASTER_NAMES[selectedDisaster] || selectedDisaster;
const serviceName = SERVICE_NAMES[selectedService] || selectedService;
/* MAIN MAP UI */
return (
<div className="relative h-full min-h-[520px] w-full min-w-0 overflow-hidden bg-slate-200 sm:min-h-[600px] lg:min-h-[650px]">
<GoogleMap
mapContainerStyle={containerStyle}
center={userLocation || DEFAULT_CENTER}
zoom={5}
mapTypeId={mapType === "viirs" ? "roadmap" : mapType}
options={mapOptions}
onLoad={handleMapLoad}
onClick={(event) => {
  if (!event.latLng) return;

  // Measurement mode takes priority.
  if (measureMode) {
    handleMapClick(event);
    return;
  }

  // Explicit destination selection mode.
  if (destinationMode) {
    handleDestinationSelect(event);
    return;
  }

  // Normal map click selects a destination.
  const selectedDestination = {
    lat: event.latLng.lat(),
    lng: event.latLng.lng(),
  };

  setDestination(selectedDestination);
  setRouteError("");
  setRoutePaths([]);
  setAvailableRoutes([]);
  setSelectedRouteIndex(0);

  if (userLocation) {
    calculateRoute(selectedDestination, "other");
  } else {
    setRouteError(
      "Destination selected. Click My Location to find your position, then click Show Route."
    );
  }

  // Preserve air-quality functionality.
  const location = {
    latitude: event.latLng.lat(),
    longitude: event.latLng.lng(),
  };

  setAirQualityLocation(location);

  if (airQualityEnabled) {
    refreshAirQuality(location);
  }
}}
>
{userLocation && (
<>
<MarkerF
position={userLocation}
title="Your current location"
icon={{
path: window.google.maps.SymbolPath.CIRCLE,
scale: 8,
fillColor: "#4285F4",
fillOpacity: 1,
strokeColor: "#FFFFFF",
strokeOpacity: 1,
strokeWeight: 3,
}}
zIndex={1000}
/>
{airQualityEnabled && airQualityLocation && (
  <MarkerF
    position={airQualityLocation}
    title="Air quality lookup location"
    icon={{
      path: window.google.maps.SymbolPath.CIRCLE,
      scale: 10,
      fillColor: "#16a34a",
      fillOpacity: 0.95,
      strokeColor: "#ffffff",
      strokeWeight: 2,
    }}
  />
)}
{locationAccuracy > 0 && (
<CircleF
center={userLocation}
radius={locationAccuracy}
options={{
fillColor: "#1c73ff",
fillOpacity: 0.10,
strokeColor: "#156bf5",
strokeOpacity: 0.35,
strokeWeight: 1,
}}
/>
)}
</>
)}
{measurePoints.map((point, index) => (
<MarkerF
key={`${point.lat}-${point.lng}-${index}`}
position={point}
title={`Measurement point ${index + 1}`}
label={`${index + 1}`}
/>
))}
{destination && (
  <MarkerF
    position={destination}
    title="Selected destination"
    label={{
      text: "D",
      color: "#ffffff",
      fontWeight: "bold",
    }}
    icon={{
      path: window.google.maps.SymbolPath.BACKWARD_CLOSED_ARROW,
      scale: 7,
      fillColor: "#dc2626",
      fillOpacity: 1,
      strokeColor: "#ffffff",
      strokeWeight: 2,
    }}
    zIndex={1200}
  />
)}

{availableRoutes.map((route, routeIndex) => {
  const isSelected = routeIndex === selectedRouteIndex;

  const routeColors = [
    "#2563eb",
    "#16a34a",
    "#9333ea",
    "#f97316",
  ];

  return route.paths.map((path, segmentIndex) => (
    <PolylineF
      key={`route-${routeIndex}-segment-${segmentIndex}`}
      path={path}
      options={{
        strokeColor: routeColors[routeIndex % routeColors.length],
        strokeOpacity: isSelected ? 1 : 0.65,
        strokeWeight: isSelected ? 7 : 4,
        zIndex: isSelected ? 110 : 100,
        clickable: true,
      }}
      onClick={() => {
        setSelectedRouteIndex(routeIndex);
        setRoutePaths(route.paths);
      }}
    />
  ));
})}


</GoogleMap>
{/* NASA VIIRS DATE / LAYER CONTROL PANEL */}
{mapType === "viirs" && (
  <div className="absolute bottom-3 left-3 right-3 z-30 rounded-xl border border-white/15 bg-slate-950/90 p-3 text-white shadow-2xl backdrop-blur-md sm:bottom-4 sm:left-4 sm:right-4 sm:p-4">
    <div className="mb-2 flex items-center justify-between gap-3">
      <div className="min-w-0">
        <p className="text-[10px] font-bold uppercase tracking-wider text-cyan-300">
          NASA VIIRS NOAA-20
        </p>
        <p className="mt-0.5 text-xs text-slate-300">
          Observation date: <span className="font-semibold text-white">{selectedSatelliteDate}</span>
        </p>
      </div>
      <button
        type="button"
        onClick={() => setShowSatelliteControls((current) => !current)}
        aria-expanded={showSatelliteControls}
        className="shrink-0 rounded-lg border border-white/20 px-3 py-2 text-[11px] font-semibold text-white hover:bg-white/10"
      >
        {showSatelliteControls ? "Hide controls" : "Show controls"}
      </button>
    </div>

    {showSatelliteControls && (
      <>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => changeSatelliteDate(-1)}
            disabled={selectedSatelliteDate <= VIIRS_START_DATE}
            className="min-h-9 rounded-lg border border-white/20 px-3 py-2 text-[11px] font-semibold text-white hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Previous
          </button>
          <button
            type="button"
            onClick={() => setIsSatellitePlaying((current) => !current)}
            disabled={selectedSatelliteDate >= latestSatelliteDate && !isSatellitePlaying}
            className="min-h-9 rounded-lg bg-blue-700 px-4 py-2 text-[11px] font-bold text-white hover:bg-blue-600 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {isSatellitePlaying ? "Pause" : "Play"}
          </button>
          <button
            type="button"
            onClick={() => changeSatelliteDate(1)}
            disabled={selectedSatelliteDate >= latestSatelliteDate}
            className="min-h-9 rounded-lg border border-white/20 px-3 py-2 text-[11px] font-semibold text-white hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Next
          </button>
          <input
            type="date"
            value={selectedSatelliteDate}
            min={VIIRS_START_DATE}
            max={latestSatelliteDate}
            onChange={handleSatelliteDateChange}
            aria-label="Select VIIRS observation date"
            className="min-h-9 min-w-0 flex-1 rounded-lg border border-white/20 bg-slate-900 px-2 py-2 text-[11px] text-white sm:flex-none"
          />
        </div>
      </>
    )}
    <p className="mt-2 text-[9px] leading-relaxed text-slate-400">
      Source: NASA Global Imagery Browse Services (GIBS). NOAA-20 VIIRS true colour is observational imagery, not a flood-extent product.
    </p>
  </div>
)}
{/* ROUTE STATUS */}
{(routeLoading || routeError) && (
  <div
    role={routeError ? "alert" : "status"}
    className={`absolute bottom-20 left-3 z-30 max-w-sm rounded-lg px-4 py-3 text-sm shadow-lg ${
      routeError
        ? "bg-red-600 text-white"
        : "bg-slate-900 text-white"
    }`}
  >
    {routeLoading ? "Calculating route..." : routeError}
  </div>
)}
{/* OPENSTREETMAP PHOTON SEARCH BAR — NO GOOGLE PLACES */}
<div className="absolute left-3 right-[64px] top-3 z-20 sm:left-3 sm:right-auto sm:w-[min(500px,calc(100vw-180px))]">
  <div className="relative">
    <form
      onSubmit={(event) => {
        event.preventDefault();
        searchPlaces();
      }}
      className="flex min-h-11 items-center rounded-xl border border-slate-700 bg-slate-900/95 px-3 py-2.5 shadow-xl backdrop-blur"
    >
      <MapPin size={18} className="mr-2 shrink-0 text-slate-400" />
      <input
        type="search"
        value={searchQuery}
        onChange={(event) => {
          setSearchQuery(event.target.value);
          setSearchError("");
        }}
        placeholder={selectedService ? `Search ${serviceName}...` : "Search any location..."}
        aria-label="Search locations"
        autoComplete="off"
        className="min-w-0 w-full bg-transparent text-sm text-white outline-none placeholder:text-slate-400"
      />
      <button
        type="submit"
        disabled={searchLoading}
        aria-label="Search locations"
        className="ml-2 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-red-600 text-white transition hover:bg-red-700 disabled:cursor-wait disabled:opacity-50"
      >
        {searchLoading ? (
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
        ) : (
          <Search size={17} />
        )}
      </button>
    </form>

    {(searchResults.length > 0 || searchError) && (
      <div className="absolute left-0 right-0 top-full mt-2 max-h-72 overflow-y-auto rounded-xl border border-slate-700 bg-slate-950 shadow-2xl">
        {searchError && (
          <p role="status" className="px-4 py-3 text-sm text-slate-300">{searchError}</p>
        )}
        {searchResults.map((result) => (
          <button
            key={result.id}
            type="button"
            onClick={() => selectSearchResult(result)}
            className="flex w-full items-start gap-3 border-b border-slate-800 px-4 py-3 text-left transition last:border-b-0 hover:bg-slate-800"
          >
            <MapPin size={17} className="mt-0.5 shrink-0 text-red-400" />
            <span className="min-w-0">
              <span className="block truncate text-sm font-medium text-white">{result.name}</span>
              <span className="block truncate text-xs text-slate-400">{result.details || "OpenStreetMap location"}</span>
            </span>
          </button>
        ))}
      </div>
    )}
  </div>
</div>
{/* SERVICE / DISASTER NOTIFICATIONS */}
<div className="pointer-events-none absolute left-3 right-[116px] top-[62px] z-20 max-w-[300px] sm:right-auto sm:top-[72px]">
{selectedService && (
<div className="mb-2 overflow-hidden rounded-xl border border-slate-700 bg-slate-950/95 shadow-xl backdrop-blur">
<div className="flex items-center gap-3 px-3 py-2.5">
<div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-600/20 text-blue-400">
<Hospital size={17} />
</div>
<div className="min-w-0 flex-1">
<div className="text-[10px] font-medium text-slate-400">
Emergency Services
</div>
<div className="truncate text-sm font-semibold text-white">
{serviceName}
</div>
</div>
<span className="shrink-0 rounded-md bg-emerald-500/20 px-2 py-1 text-[10px] font-bold text-emerald-400">
  Route available
</span>
</div>
</div>
)}
{selectedDisaster && (
<div className="overflow-hidden rounded-xl border border-orange-900/60 bg-orange-950/95 shadow-xl backdrop-blur">
<div className="flex items-center gap-3 px-3 py-2.5">
<div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-orange-600/20 text-orange-400">
<Waves size={17} />
</div>
<div className="min-w-0">
<div className="text-[10px] font-medium text-orange-300">
Disaster Monitoring
</div>
<div className="truncate text-sm font-semibold text-orange-400">
{disasterName}
</div>
</div>
</div>
</div>
)}
</div>

{/* MAP DETAILS BUTTON */}
<div className="absolute right-3 top-[76px] z-50 sm:top-3">
  <button
    type="button"
    onClick={() => setShowMapDetails((previous) => !previous)}
    className="flex h-11 min-w-11 touch-manipulation items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-800 shadow-lg transition hover:bg-slate-50 active:scale-[0.98] sm:px-4 sm:text-sm"
    aria-expanded={showMapDetails}
    aria-controls="map-details-panel"
    aria-label="Toggle map details"
  >
    <Layers3 size={18} />
    <span className="hidden sm:inline">Map Details</span>
    {showMapDetails && <X size={16} />}
  </button>
</div>
{/* RESPONSIVE MAP DETAILS PANEL */}
{showMapDetails && (
  <div
    id="map-details-panel"
    role="dialog"
    aria-label="Map Details"
    className="absolute bottom-16 right-3 top-[60px] z-40 flex min-h-0 max-h-[calc(100%-124px)] w-[min(265px,calc(100vw-1.5rem))] flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl sm:bottom-4 sm:right-4 sm:top-[68px] sm:max-h-[calc(100%-84px)] sm:w-[265px]"
    >
{/* Panel header */}
<div className="flex shrink-0 items-center justify-between border-b border-slate-200 px-2.5 py-2.5">
<div className="flex items-center gap-2">
<Layers3 size={18} className="text-slate-700" />
<div>
<h3 className="text-sm font-bold text-slate-900">
Map Details
</h3>
<p className="text-[11px] text-slate-500">
Customize your map
</p>
</div>
</div>
<button
onClick={() => setShowMapDetails(false)}
className="flex h-9 w-9 touch-manipulation items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
aria-label="Close map details"
>
<X size={18} />
</button>
</div>
{/* Scrollable content */}
<div
  id="map-details-scroll"
  role="region"
  aria-label="Scrollable map details"
  tabIndex={0}
  data-map-details-scroll="true"
  className="min-h-0 flex-1 space-y-3 overflow-x-hidden overflow-y-auto overscroll-contain p-2.5 touch-pan-y [scrollbar-gutter:stable] [scrollbar-width:thin] focus:outline-none"
  style={{
    minHeight: 0,
    height: 0,
    flex: "1 1 0%",
    overflowY: "auto",
    overflowX: "hidden",
    WebkitOverflowScrolling: "touch",
    overscrollBehaviorY: "contain",
    touchAction: "pan-y",
  }}
  onWheelCapture={(event) => event.stopPropagation()}
  onWheel={(event) => event.stopPropagation()}
  onTouchStart={(event) => event.stopPropagation()}
  onTouchMove={(event) => event.stopPropagation()}
  onPointerDown={(event) => event.stopPropagation()}
>

{/* MAP FEATURES */}
<section>
<h4 className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">
Map Features
</h4>
<div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-2.5">
{[
{
label: "Traffic",
image: "traffic",
active: showTraffic,
action: () => setShowTraffic((v) => !v),
},
{
label: "Transit",
image: "transit",
active: showTransit,
action: () => setShowTransit((v) => !v),
},
{
label: "Bicycling",
image: "biking",
active: showBicycling,
action: () => setShowBicycling((v) => !v),
},
{
label: "Terrain",
image: "terrain",
active: mapType === "terrain",
action: () =>
setMapType((v) => (v === "terrain" ? "roadmap" : "terrain")),
},
{
label: "Street View",
image: "streetview",
active: false,
action: () => {
if (!mapInstance || !window.google) return;
const panorama = mapInstance.getStreetView();
panorama.setPosition(mapInstance.getCenter());
panorama.setVisible(true);
},
},
{
label: "Air Quality",
image: "air-quality",
active: airQualityEnabled,
action: () => setAirQualityEnabled((v) => !v),
},
].map((item) => (
<button
key={item.label}
onClick={item.action}
className={`flex min-h-[100px] min-w-0 touch-manipulation flex-col items-center justify-center gap-1.5 rounded-xl border p-2 text-center transition active:scale-[0.97] sm:min-h-[110px] ${
item.active
? "border-blue-500 bg-blue-50 text-blue-700"
: "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
}`}
aria-pressed={item.active}
>
<span
  className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg sm:h-[60px] sm:w-[60px]"
  aria-hidden="true"
>
<FeatureThumbnail type={item.image} />
</span>
<span className="text-[11px] font-semibold leading-tight">
  {item.label}
</span>
</button>
))}
</div>

{airQualityEnabled && (
  <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-950">
    <div className="flex items-center justify-between gap-2">
      <div>
        <h5 className="text-sm font-bold text-slate-900 dark:text-white">
          Air Quality
        </h5>
        <p className="text-[11px] text-slate-500">
          European AQI · Model-based data
        </p>
      </div>

      <button
        type="button"
        onClick={refreshAirQuality}
        disabled={airQualityLoading}
        className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
      >
        {airQualityLoading ? "Loading..." : "Refresh"}
      </button>
    </div>
    {/* GRID OVERLAY STATUS AND LEGEND */}
    <div className="mt-3 rounded-lg border border-slate-200 bg-white p-2 dark:border-slate-800 dark:bg-slate-900">
    <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
        Map AQI Grid
        </p>

        <span className="text-[10px] text-slate-500">
        {airQualityGridLoading
            ? "Updating..."
            : `${airQualityGrid.length} cells`}
        </span>
    </div>

    <div className="mt-2 grid grid-cols-3 gap-x-2 gap-y-2">
        {[
        ["Good", "#10b981"],
        ["Fair", "#84cc16"],
        ["Moderate", "#facc15"],
        ["Poor", "#f97316"],
        ["Very poor", "#ef4444"],
        ["Extremely poor", "#7e22ce"],
        ].map(([label, color]) => (
        <div key={label} className="flex items-center gap-1.5">
            <span
            className="h-3 w-3 shrink-0 rounded-sm"
            style={{ backgroundColor: color }}
            />
            <span className="text-[10px] text-slate-600 dark:text-slate-300">
            {label}
            </span>
        </div>
        ))}
    </div>

    {airQualityGridError && (
        <p
        role="alert"
        className="mt-2 break-words text-xs text-red-600 dark:text-red-400"
        >
        {airQualityGridError}
        </p>
    )}

    <p className="mt-2 text-[10px] leading-relaxed text-slate-500">
        Grid colors show model-based European AQI estimates. They are
        not direct monitoring-station measurements or India's CPCB AQI.
    </p>
    </div>

    {airQualityLoading && !airQualityData && (
      <p className="mt-3 text-xs text-slate-500">
        Loading air-quality information...
      </p>
    )}

    {airQualityError && (
      <p role="alert" className="mt-3 text-xs text-red-600 dark:text-red-400">
        {airQualityError}
      </p>
    )}

    {airQualityData?.current && (() => {
      const current = airQualityData.current;
      const aqi = current.european_aqi;

      const category =
        aqi == null ? "Unavailable" :
        aqi <= 20 ? "Good" :
        aqi <= 40 ? "Fair" :
        aqi <= 60 ? "Moderate" :
        aqi <= 80 ? "Poor" :
        aqi <= 100 ? "Very poor" :
        "Extremely poor";

      const color =
        aqi == null ? "bg-slate-400" :
        aqi <= 20 ? "bg-emerald-500" :
        aqi <= 40 ? "bg-lime-500" :
        aqi <= 60 ? "bg-yellow-400" :
        aqi <= 80 ? "bg-orange-500" :
        aqi <= 100 ? "bg-red-500" :
        "bg-purple-700";

      return (
        <div className="mt-3">
          <div className="flex items-center gap-3">
            <div className={`flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-xl text-white ${color}`}>
              <span className="text-xl font-bold">
                {aqi ?? "—"}
              </span>
              <span className="text-[9px]">EU AQI</span>
            </div>

            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                {category}
              </p>
              <p className="mt-1 text-[11px] text-slate-500">
                {current.time
                  ? `Updated: ${current.time.replace("T", " ")}`
                  : "Reading time unavailable"}
              </p>
            </div>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2">
            {[
              ["PM2.5", current.pm2_5, "µg/m³"],
              ["PM10", current.pm10, "µg/m³"],
              ["Ozone", current.ozone, "µg/m³"],
              ["Nitrogen dioxide", current.nitrogen_dioxide, "µg/m³"],
            ].map(([label, value, unit]) => (
              <div
                key={label}
                className="rounded-lg border border-slate-200 bg-white p-2 dark:border-slate-800 dark:bg-slate-900"
              >
                <p className="text-[10px] text-slate-500">{label}</p>
                <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">
                  {value == null ? "—" : value}
                  {value == null ? "" : ` ${unit}`}
                </p>
              </div>
            ))}
          </div>

          {airQualityLocation && (
            <p className="mt-2 break-all text-[10px] text-slate-500">
                Coordinates:{" "}
                {(airQualityLocation.latitude ?? airQualityLocation.lat)?.toFixed(4) ?? "N/A"},{" "}
                {(airQualityLocation.longitude ?? airQualityLocation.lng)?.toFixed(4) ?? "N/A"}
            </p>
        )}


          <p className="mt-2 text-[10px] leading-relaxed text-slate-500">
            This is the European AQI, not India's CPCB AQI. Values are
            model-based and may not represent a nearby monitoring station.
          </p>
        </div>
      );
    })()}
  </div>
)}

</section>
{/* MAP TOOLS */}
<section className="border-t border-slate-200 pt-3">
<h4 className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">
Map Tools
</h4>
<div className="grid grid-cols-2 gap-2">
<button
onClick={handleTravelTime}
className={`flex min-h-11 touch-manipulation items-center justify-center gap-2 rounded-lg border px-2 py-2 text-xs font-semibold transition ${
travelTimeOpen
? "border-blue-500 bg-blue-50 text-blue-700"
: "border-slate-200 text-slate-700 hover:bg-slate-50"
}`}
>
<Clock3 size={16} />
Travel Time
</button>
<button
onClick={toggleMeasure}
className={`flex min-h-11 touch-manipulation items-center justify-center gap-2 rounded-lg border px-2 py-2 text-xs font-semibold transition ${
measureMode
? "border-blue-500 bg-blue-50 text-blue-700"
: "border-slate-200 text-slate-700 hover:bg-slate-50"
}`}
>
<Ruler size={16} />
Measure Distance
</button>
</div>
{measureMode && (
<button
onClick={clearMeasurement}
className="mt-2 min-h-10 w-full rounded-lg bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200"
>
Clear Measurement
</button>
)}
</section>
{/* MAP TYPE */}
<section className="border-t border-slate-200 pt-3">
<h4 className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">
Map Type
</h4>
<div className="grid grid-cols-2 gap-2">
<button
type="button"
onClick={() => setMapType("roadmap")}
aria-pressed={mapType === "roadmap"}
className={`flex min-h-11 touch-manipulation flex-col items-center justify-center gap-1 rounded-lg border px-2 py-2 text-xs font-semibold transition ${
mapType === "roadmap"
? "border-blue-500 bg-blue-50 text-blue-700"
: "border-slate-200 text-slate-700 hover:bg-slate-50"
}`}
>
<FeatureThumbnail type="default" />
Default
</button>
<button
type="button"
onClick={() => setMapType("satellite")}
aria-pressed={mapType === "satellite"}
className={`flex min-h-11 touch-manipulation flex-col items-center justify-center gap-1 rounded-lg border px-2 py-2 text-xs font-semibold transition ${
mapType === "satellite"
? "border-blue-500 bg-blue-50 text-blue-700"
: "border-slate-200 text-slate-700 hover:bg-slate-50"
}`}
>
<FeatureThumbnail type="satellite" />
Satellite
</button>
<button
type="button"
onClick={() => setMapType("viirs")}
aria-pressed={mapType === "viirs"}
className={`flex min-h-11 touch-manipulation flex-col items-center justify-center gap-1 rounded-lg border px-2 py-2 text-xs font-semibold transition ${
mapType === "viirs"
? "border-blue-500 bg-blue-50 text-blue-700"
: "border-slate-200 text-slate-700 hover:bg-slate-50"
}`}
>
<FeatureThumbnail type="viirs" />
NASA VIIRS
</button>
<button
type="button"
onClick={() => setMapType("hybrid")}
aria-pressed={mapType === "hybrid"}
className={`flex min-h-11 touch-manipulation flex-col items-center justify-center gap-1 rounded-lg border px-2 py-2 text-xs font-semibold transition ${
mapType === "hybrid"
? "border-blue-500 bg-blue-50 text-blue-700"
: "border-slate-200 text-slate-700 hover:bg-slate-50"
}`}
>
<FeatureThumbnail type="satellite" />
Hybrid
</button>
</div>
{mapType === "viirs" && (
  <p className="mt-2 rounded-lg border border-blue-100 bg-blue-50 px-2.5 py-2 text-[10px] leading-relaxed text-blue-800">
    NASA GIBS NOAA-20 VIIRS daily true-colour imagery. Select a date in the timeline; clouds and acquisition gaps may obscure the surface.
  </p>
)}
</section>
{/* MAP LABELS */}
<section className="border-t border-slate-200 pt-3">
<button
onClick={() => setShowLabels((v) => !v)}
className="flex min-h-11 w-full touch-manipulation items-center justify-between gap-3 rounded-lg border border-slate-200 px-3 py-2 text-left text-xs font-semibold text-slate-700 hover:bg-slate-50"
aria-pressed={showLabels}
>
<span>Show Map Labels</span>
<span
className={`relative h-5 w-9 rounded-full transition ${
showLabels ? "bg-blue-600" : "bg-slate-300"
}`}
>
<span
className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition ${
showLabels ? "left-[18px]" : "left-0.5"
}`}
/>
</span>
</button>
</section>
</div>
</div>
)}
{/* MY LOCATION BUTTON */}
<div className="absolute right-3 top-[128px] z-20 sm:right-4 sm:top-[68px]">
  <button
    type="button"
    onClick={locateUser}
    disabled={locationLoading}
    title="My Location"
    aria-label="My Location"
    className="flex h-11 w-11 touch-manipulation items-center justify-center rounded-full bg-slate-900 p-0 text-white shadow-lg transition hover:bg-slate-800 active:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-60 sm:h-auto sm:w-auto sm:min-h-11 sm:px-4 sm:py-2 dark:bg-slate-800 dark:hover:bg-slate-700"
  >
    <span className="flex items-center gap-2">
      <LocateFixed
        size={19}
        strokeWidth={2.2}
        className={locationLoading ? "animate-spin" : ""}
      />
      <span className="hidden sm:inline">
        {locationLoading ? "Locating..." : "My Location"}
      </span>
    </span>
  </button>
</div>
{/* DESTINATION CONTROLS */}
<div className="absolute right-3 top-[110px] z-20 flex flex-col items-end gap-2 sm:right-4 sm:top-[120px]">
  {destinationMode && (
    <div className="max-w-[240px] rounded-lg bg-slate-900/95 px-3 py-2 text-xs text-white shadow-lg">
      Click anywhere on the map to select your destination.
    </div>
  )}

  {destination && (
    <div className="w-[230px] rounded-xl border border-slate-200 bg-white p-3 shadow-xl">
      <div className="flex items-start gap-2">
        <MapPin size={18} className="mt-0.5 shrink-0 text-red-600" />

        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold text-slate-900">
            Destination selected
          </p>

          <p className="mt-1 break-all text-[11px] text-slate-500">
            {destination.lat.toFixed(5)}, {destination.lng.toFixed(5)}
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={routeToDestination}
        disabled={routeLoading || !userLocation}
        className="mt-3 flex min-h-10 w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
      >
        <Navigation size={16} />
        {routeLoading ? "Calculating Route..." : "Show Route"}
      </button>
      {availableRoutes.length > 0 && (
        <div className="mt-3 border-t border-slate-200 pt-3">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-xs font-bold text-slate-800">
              Available Routes
            </p>

            <span className="rounded-full bg-blue-100 px-2 py-1 text-[10px] font-bold text-blue-700">
              {availableRoutes.length} found
            </span>
          </div>

          <div className="space-y-2">
            {availableRoutes.map((route, index) => {
              const properties = route.properties || {};
              const selected = index === selectedRouteIndex;

              const colors = [
                "#2563eb",
                "#16a34a",
                "#9333ea",
                "#f97316",
              ];

              return (
                <button
                  key={`route-option-${index}`}
                  type="button"
                  onClick={() => {
                    setSelectedRouteIndex(index);
                    setRoutePaths(route.paths);
                  }}
                  className={`w-full rounded-lg border p-2.5 text-left transition ${
                    selected
                      ? "border-blue-500 bg-blue-50"
                      : "border-slate-200 bg-white hover:bg-slate-50"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className="h-3 w-3 shrink-0 rounded-full"
                        style={{
                          backgroundColor: colors[index % colors.length],
                        }}
                      />

                      <span className="text-xs font-bold text-slate-800">
                        Route {index + 1}
                      </span>
                    </div>

                    {selected && (
                      <span className="text-[10px] font-bold text-blue-700">
                        Selected
                      </span>
                    )}
                  </div>

                  <div className="mt-1 pl-5 text-[11px] text-slate-600">
                    {Number.isFinite(Number(properties.distance_km))
                      ? `${Number(properties.distance_km).toFixed(2)} km`
                      : Number.isFinite(Number(properties.distance_m))
                        ? formatDistance(Number(properties.distance_m))
                        : "Distance unavailable"}

                    {" · "}

                    {Number.isFinite(Number(properties.duration_min))
                      ? `${Number(properties.duration_min).toFixed(1)} min`
                      : Number.isFinite(Number(properties.duration_s))
                        ? `${(Number(properties.duration_s) / 60).toFixed(1)} min`
                        : "Duration unavailable"}
                  </div>

                  {index === 0 && (
                    <p className="mt-1 pl-5 text-[10px] font-semibold text-emerald-700">
                      Shortest returned route
                    </p>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {!userLocation && (
        <p className="mt-2 text-[11px] leading-relaxed text-amber-700">
          Click My Location first to set your starting point.
        </p>
      )}

      <button
        type="button"
        onClick={clearDestination}
        className="mt-2 min-h-9 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
      >
        Clear Destination
      </button>
    </div>
  )}
</div>
{/* LOCATION ERROR */}
{locationError && (
<div className="absolute right-3 top-[108px] z-30 max-w-[calc(100%-24px)] rounded-lg bg-red-600 px-3 py-2 text-xs font-medium text-white shadow-lg sm:right-4 sm:top-[120px] sm:max-w-xs">
{locationError}
</div>
)}
{/* CURRENT LOCATION */}
{userLocation && (
<div className="absolute bottom-3 left-3 z-20 max-w-[calc(100%-24px)] rounded-lg bg-slate-900/95 px-3 py-2 text-xs text-white shadow-lg backdrop-blur sm:bottom-4 sm:left-4 sm:px-4 sm:py-3">
<div className="flex items-center gap-2">
<span className="h-2.5 w-2.5 shrink-0 rounded-full bg-blue-500 shadow-[0_0_0_3px_rgba(66,133,244,0.25)]" />
<div className="font-semibold">Your Location</div>
</div>
<div className="mt-1 break-all text-slate-300">
{userLocation.lat.toFixed(6)}, {userLocation.lng.toFixed(6)}
</div>
</div>
)}
{/* MEASURE RESULT */}
{measureMode && (
<div className="absolute bottom-3 left-3 z-30 max-w-[calc(100%-24px)] rounded-xl border border-blue-200 bg-white px-3 py-3 shadow-xl sm:bottom-4 sm:left-4 sm:px-4">
<div className="flex items-start gap-3">
<Ruler size={18} className="mt-1 shrink-0 text-blue-600" />
<div>
<div className="text-xs font-bold text-slate-800">
Measure distance
</div>
<div className="mt-1 text-[11px] text-slate-500">
Click points on the map.
</div>
<div className="mt-1 text-sm font-bold text-blue-600">
{formatDistance(measureDistance)}
</div>
<button
type="button"
onClick={clearMeasurement}
className="mt-2 min-h-9 touch-manipulation text-left text-[11px] font-semibold text-red-600 hover:underline"
>
Clear measurement
</button>
</div>
</div>
</div>
)}
{/* TRAVEL TIME */}
{travelTimeOpen && (
<div className="absolute bottom-3 left-3 z-30 max-w-[calc(100%-24px)] rounded-xl border border-slate-200 bg-white px-3 py-3 shadow-xl sm:bottom-4 sm:left-4 sm:max-w-sm sm:px-4">
<div className="flex items-start gap-3">
<Clock3 size={18} className="mt-1 shrink-0 text-blue-600" />
<div>
<div className="text-xs font-bold text-slate-800">
Travel time
</div>
<div className="mt-1 text-[11px] leading-relaxed text-slate-500">
Select an emergency facility and use the Sankat-Mitra navigation system to calculate the actual route and travel time.
</div>
</div>
</div>
</div>
)}
</div>
);
}