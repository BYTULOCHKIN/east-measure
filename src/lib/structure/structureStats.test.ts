import type { Kust, StructureModel } from './types';
import { describe, expect, it } from 'vitest';
import { haversineKm } from '@/lib/utils/geo';
import { OFFICE } from './constants';
import { STRUCTURES } from './data';
import {
    buildChangesModel,
    computeGroupStats,
    computeStructureStats,
    diffGroupStats,
    findMovedKusts,
} from './structureStats';

const ORIGIN = { lat: 0, lon: 0 };

const kust = (number: number, managerId: string, lat: number, ab = 100): Kust => {
    return {
        number,
        name: `Кущ ${number}`,
        managerId,
        sectionLabel: null,
        ab,
        settlements: [],
        missingCoordsCount: 0,
        outline: [],
        centroid: { lat, lon: 0 },
    };
};

const model = (kusts: Kust[]): StructureModel => {
    return {
        managers: [
            { id: 'A', name: 'A', subdivisionName: 'A', color: '#000000' },
            { id: 'B', name: 'B', subdivisionName: 'B', color: '#ffffff' },
        ],
        kusts,
        warnings: [],
    };
};

describe('computeGroupStats', () => {
    it('рахує кількість, суму АБ, середні та максимум', () => {
        const kusts = [kust(1, 'A', 1, 100), kust(2, 'A', 3, 50)];
        const roads = new Map([
            [1, 150],
            [2, 400],
        ]);
        const stats = computeGroupStats(kusts, ORIGIN, roads);
        const straight1 = haversineKm(ORIGIN, kusts[0].centroid);
        const straight3 = haversineKm(ORIGIN, kusts[1].centroid);

        expect(stats.kustCount).toBe(2);
        expect(stats.abTotal).toBe(150);
        expect(stats.avgRoadKm).toBe(275);
        expect(stats.maxRoadKm).toBe(400);
        expect(stats.avgStraightKm).toBeCloseTo((straight1 + straight3) / 2, 9);
        expect(stats.isApproximate).toBe(false);
    });

    it('замінює відсутню дорожню відстань прямою і позначає результат як наближений', () => {
        const kusts = [kust(1, 'A', 1), kust(2, 'A', 2)];
        const stats = computeGroupStats(kusts, ORIGIN, new Map([[1, 200]]));
        const straight2 = haversineKm(ORIGIN, kusts[1].centroid);

        expect(stats.avgRoadKm).toBeCloseTo((200 + straight2) / 2, 9);
        expect(stats.isApproximate).toBe(true);
    });

    it('повертає нулі для порожньої групи', () => {
        expect(computeGroupStats([], ORIGIN, new Map())).toEqual({
            kustCount: 0,
            abTotal: 0,
            avgRoadKm: 0,
            avgStraightKm: 0,
            maxRoadKm: 0,
            isApproximate: false,
        });
    });
});

describe('computeStructureStats', () => {
    it('групує по керівниках і рахує підсумок', () => {
        const stats = computeStructureStats(
            model([kust(1, 'A', 1), kust(2, 'B', 2), kust(3, 'B', 3)]),
            ORIGIN,
            new Map()
        );
        expect(
            stats.managers.map((manager) => {
                return [manager.managerId, manager.kustCount];
            })
        ).toEqual([
            ['A', 1],
            ['B', 2],
        ]);
        expect(stats.total.kustCount).toBe(3);
    });
});

describe('diffGroupStats', () => {
    it('рахує «нова − стара»', () => {
        const previous = computeGroupStats([kust(1, 'A', 1)], ORIGIN, new Map([[1, 100]]));
        const next = computeGroupStats(
            [kust(1, 'A', 1), kust(2, 'A', 1)],
            ORIGIN,
            new Map([
                [1, 100],
                [2, 200],
            ])
        );
        expect(diffGroupStats(next, previous)).toMatchObject({
            kustCount: 1,
            abTotal: 100,
            avgRoadKm: 50,
            maxRoadKm: 100,
        });
    });
});

describe('findMovedKusts', () => {
    it('знаходить кущі зі зміною керівника і кущі лише в одній структурі', () => {
        const previous = model([kust(1, 'A', 1), kust(2, 'A', 1), kust(3, 'B', 1)]);
        const next = model([kust(1, 'A', 1), kust(2, 'B', 1), kust(4, 'B', 1)]);
        expect(findMovedKusts(previous, next)).toEqual([
            { number: 2, name: 'Кущ 2', fromManagerId: 'A', toManagerId: 'B' },
            { number: 3, name: 'Кущ 3', fromManagerId: 'B', toManagerId: null },
            { number: 4, name: 'Кущ 4', fromManagerId: null, toManagerId: 'B' },
        ]);
    });

    it('на реальних даних: Кобеляки → Джулинський, Шишаки і Багачка → Бережецький', () => {
        const moved = findMovedKusts(STRUCTURES.old, STRUCTURES.new).map(({ name, fromManagerId, toManagerId }) => {
            return `${name}: ${fromManagerId} → ${toManagerId}`;
        });
        expect(moved.sort()).toEqual(
            [
                'Кобеляки: Бережецький → Джулинський',
                'Шишаки: Павлик → Бережецький',
                'Багачка: Павлик → Бережецький',
            ].sort()
        );
    });

    it('офіс у Полтаві: середня пряма відстань нової структури рахується для всіх кущів', () => {
        const stats = computeStructureStats(STRUCTURES.new, OFFICE, new Map());
        expect(stats.total.kustCount).toBe(28);
        expect(stats.total.avgStraightKm).toBeGreaterThan(0);
    });
});

describe('buildChangesModel', () => {
    it('лишає тільки кущі зі зміною відповідального і пам’ятає попереднього', () => {
        const previous = model([kust(1, 'A', 1), kust(2, 'A', 1), kust(3, 'B', 1)]);
        const next = model([kust(1, 'A', 1), kust(2, 'B', 1), kust(3, 'B', 1), kust(4, 'B', 1)]);
        const changes = buildChangesModel(previous, next);
        expect(
            changes.model.kusts.map((item) => {
                return [item.number, item.managerId];
            })
        ).toEqual([[2, 'B']]);
        expect(changes.previousManagerByKust.get(2)).toBe('A');
        expect(
            changes.model.managers.map((manager) => {
                return manager.id;
            })
        ).toEqual(['A', 'B']);
    });

    it('на реальних даних містить Кобеляки, Багачку і Шишаки', () => {
        const { model: changes } = buildChangesModel(STRUCTURES.old, STRUCTURES.new);
        expect(
            changes.kusts
                .map((item) => {
                    return item.name;
                })
                .sort()
        ).toEqual(['Багачка', 'Кобеляки', 'Шишаки']);
    });
});
