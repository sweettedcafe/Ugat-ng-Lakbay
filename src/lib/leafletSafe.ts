import type L from 'leaflet';

export function isValidLatLng(lat: unknown, lng: unknown): lat is number {
  return (
    typeof lat === 'number' &&
    typeof lng === 'number' &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}

/**
 * Safely moves a Leaflet map camera without triggering Leaflet's
 * "Invalid LatLng object: (NaN, NaN)" crash when containers have 0px layout size,
 * are hidden, or when target coordinates match the current center.
 */
export function safeFlyTo(
  map: L.Map | null | undefined,
  lat: number,
  lng: number,
  zoom: number,
  options: L.ZoomPanOptions = { duration: 0.7 }
): void {
  if (!map || !isValidLatLng(lat, lng) || !Number.isFinite(zoom)) return;

  try {
    const container = map.getContainer?.();
    if (!container || !container.isConnected) return;

    map.stop();
    map.invalidateSize(false);
    const size = map.getSize();

    // Leaflet's flyTo divides by container size inside frame(); avoid animating on 0x0 containers
    if (!size || size.x < 10 || size.y < 10) {
      map.setView([lat, lng], zoom, { animate: false });
      return;
    }

    const currentCenter = map.getCenter();
    const currentZoom = map.getZoom();
    const isSameSpot =
      Math.abs(currentCenter.lat - lat) < 0.00001 &&
      Math.abs(currentCenter.lng - lng) < 0.00001 &&
      Math.abs(currentZoom - zoom) < 0.01;

    if (isSameSpot) return;

    map.flyTo([lat, lng], zoom, options);
  } catch {
    try {
      map.setView([lat, lng], zoom, { animate: false });
    } catch {
      // Ignore if map was torn down mid-frame
    }
  }
}

/**
 * Safely fits a Leaflet map to valid LatLng points without throwing on empty bounds
 * or zero-sized containers.
 */
export function safeFlyToBounds(
  map: L.Map | null | undefined,
  points: Array<[number, number]>,
  options: L.FitBoundsOptions = { padding: [56, 56], maxZoom: 13, duration: 0.7 }
): void {
  if (!map) return;

  const validPoints = points.filter(([lat, lng]) => isValidLatLng(lat, lng));
  if (validPoints.length === 0) return;

  if (validPoints.length === 1) {
    const targetZoom = typeof options.maxZoom === 'number' && Number.isFinite(options.maxZoom)
      ? options.maxZoom
      : 13;
    safeFlyTo(map, validPoints[0][0], validPoints[0][1], targetZoom, {
      duration: options.duration ?? 0.7,
    });
    return;
  }

  try {
    const container = map.getContainer?.();
    if (!container || !container.isConnected) return;

    map.stop();
    map.invalidateSize(false);
    const size = map.getSize();

    if (!size || size.x < 10 || size.y < 10) {
      map.fitBounds(validPoints, { ...options, animate: false });
      return;
    }

    map.flyToBounds(validPoints, options);
  } catch {
    try {
      map.fitBounds(validPoints, { ...options, animate: false });
    } catch {
      // Ignore if map was torn down mid-frame
    }
  }
}
