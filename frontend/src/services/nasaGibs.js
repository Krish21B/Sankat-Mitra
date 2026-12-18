const GIBS_BASE =
  "https://gibs.earthdata.nasa.gov/wmts/epsg3857/best";

export function createGibsLayer(
  layerId,
  date,
  {
    matrix = "GoogleMapsCompatible_Level9",
    extension = "jpg",
    maxZoom = 9,
    opacity = 1,
    name = "NASA GIBS",
  } = {}
) {
  if (!window.google?.maps) {
    throw new Error("Google Maps is not available.");
  }

  return new window.google.maps.ImageMapType({
    tileSize: new window.google.maps.Size(256, 256),
    name,
    alt: name,
    minZoom: 1,
    maxZoom,
    opacity,

    getTileUrl: (coord, zoom) => {
      const limit = Math.pow(2, zoom);

      if (
        zoom < 0 ||
        zoom > maxZoom ||
        coord.x < 0 ||
        coord.y < 0 ||
        coord.y >= limit
      ) {
        return null;
      }

      const x = ((coord.x % limit) + limit) % limit;

      return (
        `${GIBS_BASE}/${layerId}/default/${date}/` +
        `${matrix}/${zoom}/${coord.y}/${x}.${extension}`
      );
    },
  });
}