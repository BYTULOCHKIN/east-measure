export interface LatLon {
    lat: number;
    lon: number;
}

const EARTH_RADIUS_KM = 6371.0088;

const toRadians = (degrees: number) => {
    return (degrees * Math.PI) / 180;
};

/** Відстань по прямій (по великому колу) між двома точками, км. */
export const haversineKm = (a: LatLon, b: LatLon) => {
    const dLat = toRadians(b.lat - a.lat);
    const dLon = toRadians(b.lon - a.lon);
    const h =
        Math.sin(dLat / 2) ** 2 + Math.cos(toRadians(a.lat)) * Math.cos(toRadians(b.lat)) * Math.sin(dLon / 2) ** 2;
    return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
};

/** Середнє арифметичне координат. Для порожнього набору повертає null. */
export const centroid = (points: readonly LatLon[]): LatLon | null => {
    if (points.length === 0) {
        return null;
    }
    const sum = points.reduce(
        (acc, point) => {
            return { lat: acc.lat + point.lat, lon: acc.lon + point.lon };
        },
        { lat: 0, lon: 0 }
    );
    return { lat: sum.lat / points.length, lon: sum.lon / points.length };
};

/** Довжина ламаної по прямих відрізках, км. */
export const polylineLengthKm = (points: readonly LatLon[]) => {
    let total = 0;
    for (let i = 1; i < points.length; i++) {
        total += haversineKm(points[i - 1], points[i]);
    }
    return total;
};

const KM_PER_DEGREE_LAT = 111.32;

const cross = (o: LatLon, a: LatLon, b: LatLon) => {
    return (a.lon - o.lon) * (b.lat - o.lat) - (a.lat - o.lat) * (b.lon - o.lon);
};

/**
 * Опукла оболонка набору точок (алгоритм Ендрю), вершини проти годинникової стрілки.
 * Для 0–2 унікальних точок повертає ці точки як є.
 */
export const convexHull = (points: readonly LatLon[]): LatLon[] => {
    const sorted = [
        ...new Map(
            points.map((point) => {
                return [`${point.lat},${point.lon}`, point];
            })
        ).values(),
    ].sort((a, b) => {
        return a.lon - b.lon || a.lat - b.lat;
    });
    if (sorted.length < 3) {
        return sorted;
    }

    const lower: LatLon[] = [];
    for (const point of sorted) {
        while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], point) <= 0) {
            lower.pop();
        }
        lower.push(point);
    }
    const upper: LatLon[] = [];
    for (const point of [...sorted].reverse()) {
        while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], point) <= 0) {
            upper.pop();
        }
        upper.push(point);
    }
    return [...lower.slice(0, -1), ...upper.slice(0, -1)];
};

/**
 * Контур навколо точок: опукла оболонка, відсунута від центру на `paddingKm`, з округленими кутами.
 * Працює і для 1–2 точок (дає коло або «капсулу»).
 */
export const outlineAround = (points: readonly LatLon[], paddingKm: number, segmentsPerPoint = 12): LatLon[] => {
    const hull = convexHull(points);
    if (hull.length === 0) {
        return [];
    }
    const kmPerDegreeLon = KM_PER_DEGREE_LAT * Math.cos(toRadians(hull[0].lat));
    const dLat = paddingKm / KM_PER_DEGREE_LAT;
    const dLon = paddingKm / kmPerDegreeLon;

    // Кола радіуса paddingKm навколо кожної вершини оболонки → оболонка цих кіл (сума Мінковського)
    const circlePoints = hull.flatMap((vertex) => {
        return Array.from({ length: segmentsPerPoint }, (_, i) => {
            const angle = (2 * Math.PI * i) / segmentsPerPoint;
            return { lat: vertex.lat + dLat * Math.sin(angle), lon: vertex.lon + dLon * Math.cos(angle) };
        });
    });
    return convexHull(circlePoints);
};
