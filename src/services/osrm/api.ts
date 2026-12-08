import type { LatLon } from '@/lib/utils/geo';
import type { OsrmRouteResponse, RoadRoute } from './types';
import ky from 'ky';
import { noop } from '@/lib/utils/noop';
import { sleep } from '@/lib/utils/sleep';

const OSRM_URL = 'https://router.project-osrm.org';
const CACHE_PREFIX = 'osrm:route:v1:';
/** Пауза між запитами, щоб не впертися в ліміт публічного демо-сервера OSRM. */
const REQUEST_INTERVAL_MS = 300;

const osrmHttp = ky.create({
    prefixUrl: OSRM_URL,
    timeout: 20_000,
    retry: {
        limit: 2,
        statusCodes: [429, 500, 502, 503, 504],
    },
});

let queueTail: Promise<unknown> = Promise.resolve();

/** Виконує запити до OSRM по одному, з паузою між ними. */
const enqueue = <T>(task: () => Promise<T>) => {
    const run = queueTail.then(task);
    queueTail = run.catch(noop).then(() => {
        return sleep(REQUEST_INTERVAL_MS);
    });
    return run;
};

const formatPoint = (point: LatLon) => {
    return `${point.lon.toFixed(6)},${point.lat.toFixed(6)}`;
};

const cacheKey = (from: LatLon, to: LatLon) => {
    return `${CACHE_PREFIX}${formatPoint(from)};${formatPoint(to)}`;
};

const readCache = (key: string): RoadRoute | null => {
    try {
        const raw = localStorage.getItem(key);
        return raw ? (JSON.parse(raw) as RoadRoute) : null;
    } catch {
        return null;
    }
};

const writeCache = (key: string, route: RoadRoute) => {
    try {
        localStorage.setItem(key, JSON.stringify(route));
    } catch {
        // localStorage переповнений або недоступний — працюємо без кешу
    }
};

/** Дорожній маршрут між двома точками (профіль driving). Результат кешується в localStorage. */
export const getRoadRoute = async (from: LatLon, to: LatLon): Promise<RoadRoute> => {
    const key = cacheKey(from, to);
    const cached = readCache(key);
    if (cached) {
        return cached;
    }

    const response = await enqueue(() => {
        return osrmHttp
            .get(`route/v1/driving/${formatPoint(from)};${formatPoint(to)}`, {
                searchParams: { overview: 'simplified', geometries: 'geojson' },
            })
            .json<OsrmRouteResponse>();
    });

    const route = response.routes?.[0];
    if (response.code !== 'Ok' || !route) {
        throw new Error(`OSRM: ${response.message ?? response.code}`);
    }

    const result: RoadRoute = {
        distanceKm: route.distance / 1000,
        durationMin: route.duration / 60,
        path: route.geometry.coordinates.map(([lon, lat]) => {
            return [lat, lon];
        }),
    };
    writeCache(key, result);
    return result;
};
