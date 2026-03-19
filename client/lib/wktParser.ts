import wellknown from 'wellknown';

const parseCache = new Map<string, GeoJSON.GeoJsonObject | null>();

/**
 * Parses a WKT string into a GeoJSON geometry object.
 * Results are memoized to avoid redundant parsing on re-renders.
 */
export function parseWKT(wkt: string): GeoJSON.GeoJsonObject | null {
  if (!wkt) return null;

  if (parseCache.has(wkt)) {
    return parseCache.get(wkt) ?? null;
  }

  try {
    const result = wellknown.parse(wkt);
    parseCache.set(wkt, result as GeoJSON.GeoJsonObject);
    return result as GeoJSON.GeoJsonObject;
  } catch (e) {
    console.error('[wktParser] Failed to parse WKT:', wkt, e);
    parseCache.set(wkt, null);
    return null;
  }
}

/**
 * Converts WKT polygon + metadata into a GeoJSON Feature.
 */
export function wktToFeature(
  wkt: string,
  properties: Record<string, unknown> = {}
): GeoJSON.Feature | null {
  const geometry = parseWKT(wkt);
  if (!geometry) return null;
  return {
    type: 'Feature',
    geometry: geometry as GeoJSON.Geometry,
    properties,
  };
}
