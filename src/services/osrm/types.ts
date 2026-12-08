export interface RoadRoute {
    distanceKm: number;
    durationMin: number;
    /** Геометрія маршруту як [lat, lon] для Leaflet. */
    path: [number, number][];
}

export interface OsrmRouteResponse {
    code: string;
    message?: string;
    routes?: {
        distance: number;
        duration: number;
        geometry: {
            type: 'LineString';
            coordinates: [number, number][];
        };
    }[];
}
