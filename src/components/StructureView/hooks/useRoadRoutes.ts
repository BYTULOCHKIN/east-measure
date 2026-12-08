import type { UseQueryResult } from '@tanstack/react-query';
import type { RoadRoute } from '@/services/osrm/types';
import { useQueries } from '@tanstack/react-query';
import { OFFICE } from '@/lib/structure/constants';
import { ALL_KUSTS } from '@/lib/structure/data';
import { roadRouteQueryOptions } from '@/services/osrm/queries';

export interface RoadRoutesState {
    /** Маршрути офіс → кущ (ключ — номер куща). */
    routes: ReadonlyMap<number, RoadRoute>;
    /** Дорожні відстані, км (ключ — номер куща). */
    distances: ReadonlyMap<number, number>;
    total: number;
    loadedCount: number;
    failedCount: number;
    isLoading: boolean;
}

const combineRoutes = (results: UseQueryResult<RoadRoute>[]): RoadRoutesState => {
    const routes = new Map<number, RoadRoute>();
    const distances = new Map<number, number>();
    let failedCount = 0;
    let pendingCount = 0;

    results.forEach((result, index) => {
        const kustNumber = ALL_KUSTS[index].number;
        if (result.data) {
            routes.set(kustNumber, result.data);
            distances.set(kustNumber, result.data.distanceKm);
        } else if (result.isError) {
            failedCount++;
        } else {
            pendingCount++;
        }
    });

    return {
        routes,
        distances,
        total: results.length,
        loadedCount: routes.size,
        failedCount,
        isLoading: pendingCount > 0,
    };
};

/** Дорожні маршрути від офісу до всіх кущів обох структур (кешуються, спільні для вкладок). */
export const useRoadRoutes = () => {
    return useQueries({
        queries: ALL_KUSTS.map((kust) => {
            return roadRouteQueryOptions(OFFICE, kust.centroid);
        }),
        combine: combineRoutes,
    });
};
