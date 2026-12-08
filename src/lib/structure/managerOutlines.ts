import type { Pair, Polygon } from 'polygon-clipping';
import type { LatLon } from '@/lib/utils/geo';
import type { StructureModel } from './types';
import polygonClipping from 'polygon-clipping';

/** Мультиполігон: полігони → кільця (перше — зовнішнє, далі — дірки) → точки. */
export type Area = LatLon[][][];

const toRing = (outline: readonly LatLon[]): Pair[] => {
    const ring = outline.map((point): Pair => {
        return [point.lon, point.lat];
    });
    ring.push(ring[0]);
    return ring;
};

/**
 * Об'єднує контури кущів кожного відповідального: контури, що перетинаються, зливаються в одну фігуру
 * без внутрішніх ліній; окремі кущі лишаються окремими частинами мультиполігона.
 */
export const mergeOutlinesByManager = (model: StructureModel): Map<string, Area> => {
    const polygonsByManager = new Map<string, Polygon[]>();
    for (const kust of model.kusts) {
        if (kust.outline.length < 3) {
            continue;
        }
        const polygons = polygonsByManager.get(kust.managerId) ?? [];
        polygons.push([toRing(kust.outline)]);
        polygonsByManager.set(kust.managerId, polygons);
    }

    return new Map(
        [...polygonsByManager].map(([managerId, [first, ...rest]]): [string, Area] => {
            const merged = polygonClipping.union(first, ...rest);
            return [
                managerId,
                merged.map((polygon) => {
                    return polygon.map((ring) => {
                        return ring.map(([lon, lat]) => {
                            return { lat, lon };
                        });
                    });
                }),
            ];
        })
    );
};
