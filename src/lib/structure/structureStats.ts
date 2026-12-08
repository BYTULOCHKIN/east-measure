import type { LatLon } from '@/lib/utils/geo';
import type { Kust, StructureModel } from './types';
import { haversineKm } from '@/lib/utils/geo';

/** Дорожні відстані офіс → кущ, км (ключ — номер куща). Може бути неповною. */
export type RoadDistances = ReadonlyMap<number, number>;

export interface GroupStats {
    kustCount: number;
    abTotal: number;
    /** Середня дорожня відстань; для кущів без дорожньої відстані береться пряма. */
    avgRoadKm: number;
    avgStraightKm: number;
    maxRoadKm: number;
    /** true, якщо хоча б для одного куща дорожня відстань замінена прямою. */
    isApproximate: boolean;
}

export interface ManagerStats extends GroupStats {
    managerId: string;
}

export interface StructureStats {
    managers: ManagerStats[];
    total: GroupStats;
}

export interface KustDistance {
    straightKm: number;
    roadKm: number | null;
}

export interface MovedKust {
    number: number;
    name: string;
    fromManagerId: string | null;
    toManagerId: string | null;
}

export type GroupStatsDelta = Pick<GroupStats, 'kustCount' | 'abTotal' | 'avgRoadKm' | 'avgStraightKm' | 'maxRoadKm'>;

export const getKustDistance = (kust: Kust, office: LatLon, roadDistances: RoadDistances): KustDistance => {
    return {
        straightKm: haversineKm(office, kust.centroid),
        roadKm: roadDistances.get(kust.number) ?? null,
    };
};

export const computeGroupStats = (kusts: readonly Kust[], office: LatLon, roadDistances: RoadDistances): GroupStats => {
    if (kusts.length === 0) {
        return { kustCount: 0, abTotal: 0, avgRoadKm: 0, avgStraightKm: 0, maxRoadKm: 0, isApproximate: false };
    }

    let abTotal = 0;
    let roadSum = 0;
    let straightSum = 0;
    let maxRoadKm = 0;
    let isApproximate = false;

    for (const kust of kusts) {
        const { straightKm, roadKm } = getKustDistance(kust, office, roadDistances);
        const effectiveRoadKm = roadKm ?? straightKm;
        abTotal += kust.ab;
        roadSum += effectiveRoadKm;
        straightSum += straightKm;
        maxRoadKm = Math.max(maxRoadKm, effectiveRoadKm);
        isApproximate ||= roadKm === null;
    }

    return {
        kustCount: kusts.length,
        abTotal,
        avgRoadKm: roadSum / kusts.length,
        avgStraightKm: straightSum / kusts.length,
        maxRoadKm,
        isApproximate,
    };
};

export const computeStructureStats = (
    model: StructureModel,
    office: LatLon,
    roadDistances: RoadDistances
): StructureStats => {
    return {
        managers: model.managers.map((manager) => {
            const kusts = model.kusts.filter((kust) => {
                return kust.managerId === manager.id;
            });
            return { managerId: manager.id, ...computeGroupStats(kusts, office, roadDistances) };
        }),
        total: computeGroupStats(model.kusts, office, roadDistances),
    };
};

/** Різниця «нова − стара» по кожній метриці. */
export const diffGroupStats = (next: GroupStats, previous: GroupStats): GroupStatsDelta => {
    return {
        kustCount: next.kustCount - previous.kustCount,
        abTotal: next.abTotal - previous.abTotal,
        avgRoadKm: next.avgRoadKm - previous.avgRoadKm,
        avgStraightKm: next.avgStraightKm - previous.avgStraightKm,
        maxRoadKm: next.maxRoadKm - previous.maxRoadKm,
    };
};

/** Кущі, у яких змінився відповідальний (або які є лише в одній зі структур). */
export const findMovedKusts = (previous: StructureModel, next: StructureModel): MovedKust[] => {
    const previousByNumber = new Map(
        previous.kusts.map((kust) => {
            return [kust.number, kust];
        })
    );
    const nextByNumber = new Map(
        next.kusts.map((kust) => {
            return [kust.number, kust];
        })
    );
    const numbers = [...new Set([...previousByNumber.keys(), ...nextByNumber.keys()])];

    return numbers.flatMap((number) => {
        const before = previousByNumber.get(number);
        const after = nextByNumber.get(number);
        if (before && after && before.managerId === after.managerId) {
            return [];
        }
        return [
            {
                number,
                name: (after ?? before)!.name,
                fromManagerId: before?.managerId ?? null,
                toManagerId: after?.managerId ?? null,
            },
        ];
    });
};

/**
 * Модель «змін»: лише кущі, у яких змінився відповідальний (з новим відповідальним), відповідальні обох
 * структур і попередній відповідальний кожного такого куща.
 */
export const buildChangesModel = (previous: StructureModel, next: StructureModel) => {
    const previousManagerByKust = new Map(
        previous.kusts.map((kust): [number, string] => {
            return [kust.number, kust.managerId];
        })
    );
    const managers = [
        ...new Map(
            [...previous.managers, ...next.managers].map((manager) => {
                return [manager.id, manager];
            })
        ).values(),
    ];
    const kusts = next.kusts.filter((kust) => {
        const before = previousManagerByKust.get(kust.number);
        return before !== undefined && before !== kust.managerId;
    });
    const model: StructureModel = { managers, kusts, warnings: [] };
    return { model, previousManagerByKust };
};
