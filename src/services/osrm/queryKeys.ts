import type { LatLon } from '@/lib/utils/geo';

export const osrmKeys = {
    all: ['osrm'] as const,
    routes() {
        return [...osrmKeys.all, 'route'] as const;
    },
    route(from: LatLon, to: LatLon) {
        return [...osrmKeys.routes(), from.lat, from.lon, to.lat, to.lon] as const;
    },
};
