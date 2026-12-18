import { useMemo } from "react";
import { GeoJSON } from "react-leaflet";

function extractFeatureCollection(routeResponse) {
  if (!routeResponse) {
    return null;
  }

  const route = routeResponse.route;

  if (!Array.isArray(route)) {
    return null;
  }

  const featureCollection = route.find(
    (item) =>
      item &&
      item.type === "FeatureCollection" &&
      Array.isArray(item.features)
  );

  return featureCollection || null;
}

export default function BhuvanRoute({ route }) {
  const featureCollection = useMemo(
    () => extractFeatureCollection(route),
    [route]
  );

  if (!featureCollection) {
    return null;
  }

  return (
    <GeoJSON
      data={featureCollection}
      style={() => ({
        weight: 6,
        opacity: 0.9,
      })}
    />
  );
}