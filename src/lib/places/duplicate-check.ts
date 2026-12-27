/**
 * Geographical distance and duplicate place detection utilities.
 */

export function haversineDistanceMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export function normalizePlaceName(name: string): string {
  return name
    .normalize("NFKC")
    .toLocaleLowerCase("bn-BD")
    .replace(/[^\p{L}\p{M}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function nameSimilarityScore(a: string, b: string): number {
  const tokensA = new Set(normalizePlaceName(a).split(" ").filter(Boolean));
  const tokensB = new Set(normalizePlaceName(b).split(" ").filter(Boolean));
  if (tokensA.size === 0 || tokensB.size === 0) return 0;

  let overlap = 0;
  for (const tok of tokensA) {
    if (tokensB.has(tok)) overlap++;
  }
  return overlap / Math.max(tokensA.size, tokensB.size);
}

export interface DuplicateCandidate {
  id: string;
  name: string;
  slug: string;
  district: string;
  latitude: number;
  longitude: number;
}

export function findPotentialDuplicatePlace(
  candidateName: string,
  latitude: number,
  longitude: number,
  nearbyPlaces: DuplicateCandidate[]
): (DuplicateCandidate & { distanceMeters: number }) | null {
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
    return null;
  }

  let closestMatch: (DuplicateCandidate & { distanceMeters: number }) | null = null;

  for (const place of nearbyPlaces) {
    if (!Number.isFinite(place.latitude) || !Number.isFinite(place.longitude)) {
      continue;
    }
    const distance = haversineDistanceMeters(latitude, longitude, place.latitude, place.longitude);
    const similarity = nameSimilarityScore(candidateName, place.name);

    // Same spot within 60m OR similar name within 250m
    if (distance <= 60 || (distance <= 250 && similarity >= 0.5)) {
      const roundedDistance = Math.round(distance);
      if (!closestMatch || roundedDistance < closestMatch.distanceMeters) {
        closestMatch = { ...place, distanceMeters: roundedDistance };
      }
    }
  }

  return closestMatch;
}
