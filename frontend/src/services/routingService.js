import axios from "axios";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "";

export async function getBhuvanRoute({
  origin,
  destination,
  facilityType = "other",
}) {
  try {
    const response = await axios.post(
      `${API_BASE_URL}/api/routing/route`,
      {
        origin: {
          lat: Number(origin.lat),
          lon: Number(origin.lon),
        },
        destination: {
          lat: Number(destination.lat),
          lon: Number(destination.lon),
        },
        facility_type: facilityType,
      },
      {
        headers: {
          "Content-Type": "application/json",
        },
      }
    );

    return response.data;
  } catch (error) {
    console.error("Bhuvan routing request failed:", error);

    throw error;
  }
}