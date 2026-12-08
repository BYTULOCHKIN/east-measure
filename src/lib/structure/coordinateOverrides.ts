import type { Settlement } from './types';

/** Ручне виправлення координат населеного пункту, якщо в API вони помилкові. */
export interface CoordinateOverride {
    cityId: number;
    cityName: string;
    lat: number;
    lon: number;
    reason: string;
    source: string;
}

/**
 * Застосовує ручні виправлення координат (за cityId) поверх знімка API.
 * Повертає нові населені пункти і примітки для показу користувачу.
 */
export const applyCoordinateOverrides = (
    settlements: readonly Settlement[],
    overrides: readonly CoordinateOverride[]
) => {
    const overridesById = new Map(
        overrides.map((override): [number, CoordinateOverride] => {
            return [override.cityId, override];
        })
    );
    const notes: string[] = [];

    const result = settlements.map((settlement) => {
        const override = overridesById.get(settlement.cityId);
        if (!override) {
            return settlement;
        }
        notes.push(`${settlement.cityName}: координати виправлено вручну (${override.reason}; ${override.source})`);
        return { ...settlement, lat: override.lat, lon: override.lon };
    });

    return { settlements: result, notes };
};
