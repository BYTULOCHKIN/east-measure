import type { LatLon } from '@/lib/utils/geo';
import { queryOptions } from '@tanstack/react-query';
import { getRoadRoute } from './api';
import { osrmKeys } from './queryKeys';

export const roadRouteQueryOptions = (from: LatLon, to: LatLon) => {
    return queryOptions({
        queryKey: osrmKeys.route(from, to),
        queryFn() {
            return getRoadRoute(from, to);
        },
        staleTime: Infinity,
        gcTime: Infinity,
        retry: 1,
        // Помилка маршруту не критична: показуємо відстань по прямій
        throwOnError: false,
    });
};
