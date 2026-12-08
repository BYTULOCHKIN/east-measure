import type { Settlement } from './types';

/** Населений пункт, який не треба показувати й враховувати, хоча він є в API. */
export interface ExcludedSettlement {
    cityId: number;
    cityName: string;
    reason: string;
}

/** Прибирає з даних API населені пункти зі списку виключень (за cityId). */
export const excludeSettlements = (settlements: readonly Settlement[], excluded: readonly ExcludedSettlement[]) => {
    const excludedById = new Map(
        excluded.map((item): [number, ExcludedSettlement] => {
            return [item.cityId, item];
        })
    );
    const notes: string[] = [];

    const result = settlements.filter((settlement) => {
        const item = excludedById.get(settlement.cityId);
        if (item) {
            notes.push(`${settlement.cityName}: ${item.reason}`);
        }
        return !item;
    });

    return { settlements: result, notes };
};
