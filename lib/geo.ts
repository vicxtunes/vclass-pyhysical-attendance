// Geographic helpers. Pure functions — no `server-only`, so the student
// submission form can also use them for immediate client-side feedback. The
// authoritative radius check still runs server-side (lib/attendance, and the
// RLS policy in migration 0006).

const EARTH_RADIUS_M = 6_371_000

export interface LatLng {
  latitude: number
  longitude: number
}

/**
 * Great-circle distance between two points in metres (haversine formula).
 * Mirrors `public.distance_meters` in migration 0006 so the client, the
 * server action and the DB policy all agree.
 */
export function haversineMeters(a: LatLng, b: LatLng): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180
  const dLat = toRad(b.latitude - a.latitude)
  const dLon = toRad(b.longitude - a.longitude)
  const lat1 = toRad(a.latitude)
  const lat2 = toRad(b.latitude)

  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2

  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)))
}

export function isWithinRadius(a: LatLng, b: LatLng, radiusMeters: number): boolean {
  return haversineMeters(a, b) <= radiusMeters
}

/** Whether a value is a usable WGS84 coordinate pair. */
export function isValidLatLng(value: Partial<LatLng>): value is LatLng {
  return (
    typeof value.latitude === 'number' &&
    typeof value.longitude === 'number' &&
    Number.isFinite(value.latitude) &&
    Number.isFinite(value.longitude) &&
    value.latitude >= -90 &&
    value.latitude <= 90 &&
    value.longitude >= -180 &&
    value.longitude <= 180
  )
}
