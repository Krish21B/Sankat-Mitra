import {
  AlertCircle,
  Loader2,
  Navigation,
} from "lucide-react";

function isValidCoordinate(lat, lon) {
  const latitude = Number(lat);
  const longitude = Number(lon);

  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude)
  ) {
    return false;
  }

  if (
    latitude < -90 ||
    latitude > 90 ||
    longitude < -180 ||
    longitude > 180
  ) {
    return false;
  }

  if (
    latitude === -90 ||
    latitude === 90 ||
    longitude === -180 ||
    longitude === 180
  ) {
    return false;
  }

  return true;
}

function getFacilityCoordinates(facility) {
  const lat = Number(
    facility?.latitude ?? facility?.lat
  );

  const lon = Number(
    facility?.longitude ??
      facility?.lon ??
      facility?.lng
  );

  return {
    lat,
    lon,
    valid: isValidCoordinate(lat, lon),
  };
}

export default function NavigateButton({
  facility,
  userLocation,
  loading = false,
  onNavigate,
  fullWidth = false,
}) {
  const userLat = Number(userLocation?.lat);

  const userLon = Number(
    userLocation?.lon ?? userLocation?.lng
  );

  const hasUserLocation = isValidCoordinate(
    userLat,
    userLon
  );

  const facilityCoordinates =
    getFacilityCoordinates(facility);

  const hasFacilityLocation =
    facilityCoordinates.valid;

  const sameLocation =
    hasUserLocation &&
    hasFacilityLocation &&
    userLat === facilityCoordinates.lat &&
    userLon === facilityCoordinates.lon;

  const disabled =
    loading ||
    !hasUserLocation ||
    !hasFacilityLocation ||
    sameLocation;

  const handleClick = () => {
    if (disabled) return;

    if (typeof onNavigate !== "function") {
      console.error(
        "NavigateButton: onNavigate was not provided."
      );
      return;
    }

    console.log("NAVIGATE BUTTON:", {
      facility: facility?.name,
      origin: {
        lat: userLat,
        lon: userLon,
      },
      destination: {
        lat: facilityCoordinates.lat,
        lon: facilityCoordinates.lon,
      },
    });

    onNavigate(facility);
  };

  let buttonContent;

  if (loading) {
    buttonContent = (
      <>
        <Loader2
          size={14}
          className="animate-spin"
        />
        <span>Finding route...</span>
      </>
    );
  } else if (!hasUserLocation) {
    buttonContent = (
      <>
        <AlertCircle size={14} />
        <span>Location unavailable</span>
      </>
    );
  } else if (!hasFacilityLocation) {
    buttonContent = (
      <>
        <AlertCircle size={14} />
        <span>Invalid location</span>
      </>
    );
  } else if (sameLocation) {
    buttonContent = (
      <>
        <Navigation size={14} />
        <span>You are here</span>
      </>
    );
  } else {
    buttonContent = (
      <>
        <Navigation size={14} />
        <span>Navigate</span>
      </>
    );
  }

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={handleClick}
      title={
        !hasUserLocation
          ? "Current location is unavailable"
          : !hasFacilityLocation
          ? "Facility coordinates are invalid"
          : sameLocation
          ? "You are already at this location"
          : "Calculate route using Bhuvan"
      }
      className={`inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2 text-xs font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-blue-600 dark:hover:bg-blue-700 ${
        fullWidth ? "mt-3 w-full" : ""
      }`}
    >
      {buttonContent}
    </button>
  );
}