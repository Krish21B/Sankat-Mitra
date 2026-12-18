import axios from "axios";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  "";

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 60000,
});

function isValidCoordinate(lat, lon) {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lon) &&
    lat >= -90 &&
    lat <= 90 &&
    lon >= -180 &&
    lon <= 180 &&
    lat !== -90 &&
    lat !== 90 &&
    lon !== -180 &&
    lon !== 180
  );
}

export async function getBhuvanRoute({
  origin,
  destination,
  facilityType = "other",
}) {
  if (!origin) {
    throw new Error(
      "Current location is required."
    );
  }

  if (!destination) {
    throw new Error("Destination is required.");
  }

  const originLat = Number(origin.lat);

  const originLon = Number(
    origin.lon ?? origin.lng
  );

  const destinationLat = Number(
    destination.lat
  );

  const destinationLon = Number(
    destination.lon ?? destination.lng
  );

  if (
    !isValidCoordinate(
      originLat,
      originLon
    )
  ) {
    throw new Error(
      "Your current location is unavailable."
    );
  }

  if (
    !isValidCoordinate(
      destinationLat,
      destinationLon
    )
  ) {
    throw new Error(
      "The selected facility has invalid coordinates."
    );
  }

  if (
    originLat === destinationLat &&
    originLon === destinationLon
  ) {
    throw new Error(
      "You are already at the selected destination."
    );
  }

  const payload = {
    origin: {
      lat: originLat,
      lon: originLon,
    },

    destination: {
      lat: destinationLat,
      lon: destinationLon,
    },

    facility_type: facilityType,
  };

  console.log(
    "SANKAT-MITRA → BHUVAN ROUTING REQUEST:",
    payload
  );

  try {
    const response = await api.post(
      "/api/routing/route",
      payload
    );

    console.log(
      "SANKAT-MITRA ← BHUVAN ROUTING RESPONSE:",
      response.data
    );

    return response.data;
  } catch (error) {
    console.error(
      "Bhuvan routing request failed:",
      error
    );

    if (error.response?.data?.detail) {
      throw new Error(
        typeof error.response.data.detail ===
          "string"
          ? error.response.data.detail
          : "Routing request failed."
      );
    }

    if (error.message) {
      throw new Error(error.message);
    }

    throw new Error(
      "Unable to calculate the route."
    );
  }
}

export default api;