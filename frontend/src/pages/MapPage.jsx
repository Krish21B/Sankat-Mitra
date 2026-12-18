
import { useState } from "react";

import {
  Waves,
  Mountain,
  Wind,
  Flame,
  Thermometer,
  Droplets,
  CloudLightning,
  Hospital,
  Home,
  Shield,
  AlertTriangle,
  MapPin,
  ChevronRight,
  ShieldCheck,
} from "lucide-react";

import MapView from "../maps/MapView";
import TopNavigation from "../components/TopNavigation";
import { useTheme } from "../context/ThemeContext";

/* =========================================================
   DISASTER TYPES
   ========================================================= */

const disasters = [
  { id: "flood", name: "Flood", icon: Waves },
  { id: "earthquake", name: "Earthquake", icon: Mountain },
  { id: "cyclone", name: "Cyclone", icon: Wind },
  { id: "landslide", name: "Landslide", icon: Mountain },
  { id: "wildfire", name: "Wildfire", icon: Flame },
  { id: "heatwave", name: "Heatwave", icon: Thermometer },
  { id: "drought", name: "Drought", icon: Droplets },
  { id: "heavy-rain", name: "Heavy Rain", icon: CloudLightning },
];

/* =========================================================
   EMERGENCY SERVICES
   ========================================================= */

const services = [
  { id: "hospital", name: "Hospitals", icon: Hospital },
  { id: "shelter", name: "Shelters", icon: Home },
  { id: "police", name: "Police Stations", icon: Shield },
];

/* =========================================================
   SECTION HEADING
   ========================================================= */

function PanelHeading({
  icon: Icon,
  title,
  color = "text-red-400",
  isDark,
}) {
  return (
    <div className="mb-3 flex min-w-0 items-center gap-2">
      <Icon size={15} className={`${color} shrink-0`} />

      <h2
        className={`text-xs font-bold ${
          isDark ? "text-white" : "text-slate-900"
        }`}
      >
        {title}
      </h2>
    </div>
  );
}

/* =========================================================
   MAIN MAP PAGE
   ========================================================= */

export default function MapPage() {
  const { theme, isDark } = useTheme();

  const [selectedDisaster, setSelectedDisaster] = useState(null);
  const [selectedService, setSelectedService] = useState(null);

  /* DISASTER SELECTION */

  function handleDisasterClick(id) {
    setSelectedDisaster((current) =>
      current === id ? null : id
    );
  }

  /* SERVICE SELECTION */

  function handleServiceClick(id) {
    setSelectedService((current) =>
      current === id ? null : id
    );
  }

  /* SELECTED ITEMS */

  const selectedDisasterData = disasters.find(
    (item) => item.id === selectedDisaster
  );

  const selectedServiceData = services.find(
    (item) => item.id === selectedService
  );

  const SelectedDisasterIcon = selectedDisasterData?.icon;
  const SelectedServiceIcon = selectedServiceData?.icon;

  /* THEME STYLES */

  const pageBackground = "bg-[var(--app-bg)]";
  const surfaceBackground = "bg-[var(--app-surface)]";
  const borderColor = "border-[var(--app-border)]";

  const primaryText = isDark
    ? "text-white"
    : "text-slate-900";

  const secondaryText = isDark
    ? "text-slate-400"
    : "text-slate-600";

  const mutedText = isDark
    ? "text-slate-500"
    : "text-slate-500";

  const inactiveButton = isDark
    ? "border-slate-700 bg-[#111f2e] text-slate-300 hover:border-red-500/50 hover:bg-[#192b3e]"
    : "border-slate-200 bg-white text-slate-700 hover:border-red-300 hover:bg-red-50";

  const inactiveServiceButton = isDark
    ? "border-slate-700 bg-[#111f2e] text-slate-300 hover:border-emerald-500/50 hover:bg-[#192b3e]"
    : "border-slate-200 bg-white text-slate-700 hover:border-emerald-300 hover:bg-emerald-50";

  const secondaryPanel = isDark
    ? "bg-[#111f2e]"
    : "bg-slate-50";

  return (
    <div
      className={`flex min-h-screen w-full flex-col overflow-x-clip ${pageBackground} ${primaryText} transition-colors duration-300`}
      data-map-theme={theme}
    >

      {/* TOP NAVIGATION */}

      <TopNavigation />

      {/* PAGE HEADER */}

      <header
        className={`shrink-0 border-b ${borderColor} ${surfaceBackground} px-3 py-3 transition-colors duration-300 sm:px-6 sm:py-3`}
      >
        <div className="flex min-w-0 flex-col justify-between gap-3 sm:flex-row sm:items-center">

          <div className="min-w-0">

            <div className="flex items-center gap-2">

              <MapPin
                size={17}
                className="shrink-0 text-red-400"
              />

              <h1 className={`min-w-0 text-sm font-bold sm:text-lg ${primaryText}`}>
                Disaster Management Map
              </h1>

            </div>

            <p className={`mt-1 text-[10px] leading-relaxed sm:text-xs ${secondaryText}`}>
              Monitor disaster conditions, emergency services and safe routes.
            </p>

          </div>

          {/* STATUS BADGES */}

          <div className="flex flex-wrap items-center gap-2">

            <span
              className={`rounded-lg border ${borderColor} ${secondaryPanel} px-2.5 py-2 text-[9px] sm:px-3 sm:text-[10px] ${secondaryText}`}
            >
              India Disaster Monitoring
            </span>

            <span className="flex items-center gap-1.5 rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-2 text-[9px] text-emerald-500 sm:px-3 sm:text-[10px]">
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
              Map Active
            </span>

          </div>

        </div>
      </header>

      {/* MAP + SIDEBAR */}

      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">

        {/* MAP */}

        <div
          className={`relative h-[65vh] min-h-[420px] w-full shrink-0 overflow-hidden border-b ${borderColor} sm:h-[68vh] sm:min-h-[500px] lg:h-auto lg:min-h-[calc(100vh-145px)] lg:flex-1 lg:border-b-0`}
        >
          <MapView
            selectedDisaster={selectedDisaster}
            selectedService={selectedService}
          />
        </div>

        {/* RIGHT SIDEBAR */}

        <aside
          className={`w-full min-w-0 shrink-0 border-t ${borderColor} ${surfaceBackground} p-4 transition-colors duration-300 sm:p-5 lg:w-[310px] lg:min-h-[calc(100vh-145px)] lg:overflow-y-auto lg:border-l lg:border-t-0`}
        >

          {/* DISASTER TYPE */}

          <section className="mb-7">

            <PanelHeading
              icon={AlertTriangle}
              title="Disaster Type"
              color="text-red-400"
              isDark={isDark}
            />

            <p className={`mb-3 text-[10px] ${mutedText}`}>
              Select a disaster to view its map layer.
            </p>

            <div className="grid grid-cols-2 gap-2">

              {disasters.map((disaster) => {
                const Icon = disaster.icon;
                const active = selectedDisaster === disaster.id;

                return (
                  <button
                    key={disaster.id}
                    type="button"
                    onClick={() => handleDisasterClick(disaster.id)}
                    className={`
                      flex min-h-11 min-w-0 items-center gap-2
                      rounded-lg border px-2.5 py-2
                      text-left text-xs font-medium
                      transition-all duration-200
                      ${
                        active
                          ? "border-red-500 bg-red-600 text-white shadow-md shadow-red-950/30"
                          : inactiveButton
                      }
                    `}
                  >
                    <Icon
                      size={15}
                      strokeWidth={1.8}
                      className={`shrink-0 ${
                        active
                          ? "text-white"
                          : isDark
                            ? "text-slate-400"
                            : "text-slate-500"
                      }`}
                    />

                    <span className="min-w-0 truncate">
                      {disaster.name}
                    </span>

                  </button>
                );
              })}

            </div>

          </section>

          {/* EMERGENCY SERVICES */}

          <section className="mb-5">

            <PanelHeading
              icon={MapPin}
              title="Emergency Services"
              color="text-blue-400"
              isDark={isDark}
            />

            <p className={`mb-3 text-[10px] ${mutedText}`}>
              Find important services around your location.
            </p>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 lg:grid-cols-1">

              {services.map((service) => {
                const Icon = service.icon;
                const active = selectedService === service.id;

                return (
                  <button
                    key={service.id}
                    type="button"
                    onClick={() => handleServiceClick(service.id)}
                    className={`
                      flex min-h-11 w-full min-w-0 items-center
                      gap-3 rounded-lg border px-3 py-2.5
                      text-left text-xs font-medium
                      transition-all duration-200
                      ${
                        active
                          ? "border-emerald-500 bg-emerald-600 text-white shadow-md shadow-emerald-950/30"
                          : inactiveServiceButton
                      }
                    `}
                  >
                    <Icon
                      size={16}
                      strokeWidth={1.8}
                      className={`shrink-0 ${
                        active
                          ? "text-white"
                          : "text-emerald-500"
                      }`}
                    />

                    <span className="min-w-0 truncate">
                      {service.name}
                    </span>

                    <ChevronRight
                      size={13}
                      className="ml-auto shrink-0 opacity-50"
                    />

                  </button>
                );
              })}

            </div>

          </section>

          {/* CURRENT SELECTION */}

          {(selectedDisaster || selectedService) && (

            <section
              className={`rounded-xl border ${borderColor} ${secondaryPanel} p-3`}
            >

              <div className="mb-3 flex items-center justify-between gap-2">

                <div
                  className={`text-[10px] font-bold uppercase tracking-wider ${secondaryText}`}
                >
                  Current Selection
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setSelectedDisaster(null);
                    setSelectedService(null);
                  }}
                  className="shrink-0 text-[10px] text-red-400 transition-colors hover:text-red-300"
                >
                  Clear all
                </button>

              </div>

              {/* DISASTER */}

              {selectedDisasterData && (
                <div
                  className={`mb-2 flex min-w-0 items-center gap-3 rounded-lg border border-red-500/20 p-2.5 ${
                    isDark ? "bg-red-950/40" : "bg-red-50"
                  }`}
                >

                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-red-500/20 text-red-500">
                    {SelectedDisasterIcon && (
                      <SelectedDisasterIcon size={16} />
                    )}
                  </div>

                  <div className="min-w-0">

                    <div className="text-[9px] uppercase tracking-wide text-red-500">
                      Disaster Layer
                    </div>

                    <div
                      className={`truncate text-xs font-semibold ${
                        isDark ? "text-red-200" : "text-red-800"
                      }`}
                    >
                      {selectedDisasterData.name}
                    </div>

                  </div>

                </div>
              )}

              {/* SERVICE */}

              {selectedServiceData && (
                <div
                  className={`flex min-w-0 items-center gap-3 rounded-lg border border-blue-500/20 p-2.5 ${
                    isDark ? "bg-blue-950/40" : "bg-blue-50"
                  }`}
                >

                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-500/20 text-blue-500">
                    {SelectedServiceIcon && (
                      <SelectedServiceIcon size={16} />
                    )}
                  </div>

                  <div className="min-w-0">

                    <div className="text-[9px] uppercase tracking-wide text-blue-500">
                      Emergency Service
                    </div>

                    <div
                      className={`truncate text-xs font-semibold ${
                        isDark ? "text-blue-200" : "text-blue-800"
                      }`}
                    >
                      {selectedServiceData.name}
                    </div>

                  </div>

                </div>
              )}

            </section>
          )}

          {/* MAP INFORMATION */}

          <div
            className={`mt-6 rounded-xl border ${borderColor} ${secondaryPanel} p-4`}
          >

            <div className="mb-2 flex items-center gap-2">

              <ShieldCheck
                size={15}
                className="shrink-0 text-emerald-500"
              />

              <h3 className={`text-xs font-semibold ${primaryText}`}>
                Map Information
              </h3>

            </div>

            <p className={`text-[10px] leading-relaxed ${secondaryText}`}>
              Select a disaster layer or emergency service to explore the available map information.
            </p>

          </div>

        </aside>

      </div>

    </div>
  );
}
