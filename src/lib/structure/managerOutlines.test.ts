import type { LatLon } from '@/lib/utils/geo';
import type { Kust, StructureModel } from './types';
import { describe, expect, it } from 'vitest';
import { STRUCTURES } from './data';
import { mergeOutlinesByManager } from './managerOutlines';

const square = (lat: number, lon: number, size: number): LatLon[] => {
    return [
        { lat, lon },
        { lat, lon: lon + size },
        { lat: lat + size, lon: lon + size },
        { lat: lat + size, lon },
    ];
};

const kust = (number: number, managerId: string, outline: LatLon[]): Kust => {
    return {
        number,
        name: `Кущ ${number}`,
        managerId,
        sectionLabel: null,
        ab: 0,
        settlements: [],
        missingCoordsCount: 0,
        centroid: outline[0] ?? { lat: 0, lon: 0 },
        outline,
    };
};

const model = (kusts: Kust[]): StructureModel => {
    return { managers: [], kusts, warnings: [] };
};

describe('mergeOutlinesByManager', () => {
    it('зливає контури одного відповідального, що перетинаються, в одну фігуру', () => {
        const areas = mergeOutlinesByManager(model([kust(1, 'A', square(0, 0, 2)), kust(2, 'A', square(1, 1, 2))]));
        const area = areas.get('A')!;
        expect(area).toHaveLength(1);
        expect(area[0]).toHaveLength(1);
        // Внутрішніх вершин перетину немає: лише зовнішній контур із 8 кутів (+ замикаюча точка)
        expect(area[0][0]).toHaveLength(9);
    });

    it('лишає окремими контури, що не перетинаються', () => {
        const areas = mergeOutlinesByManager(model([kust(1, 'A', square(0, 0, 1)), kust(2, 'A', square(5, 5, 1))]));
        expect(areas.get('A')).toHaveLength(2);
    });

    it('не зливає контури різних відповідальних', () => {
        const areas = mergeOutlinesByManager(model([kust(1, 'A', square(0, 0, 2)), kust(2, 'B', square(1, 1, 2))]));
        expect(areas.get('A')).toHaveLength(1);
        expect(areas.get('B')).toHaveLength(1);
    });

    it('пропускає кущі без контуру', () => {
        const areas = mergeOutlinesByManager(model([kust(1, 'A', [])]));
        expect(areas.size).toBe(0);
    });

    it('на реальних даних дає зони всім трьом відповідальним в обох структурах', () => {
        for (const structure of [STRUCTURES.old, STRUCTURES.new]) {
            expect([...mergeOutlinesByManager(structure).keys()].sort()).toEqual([
                'Бережецький',
                'Джулинський',
                'Павлик',
            ]);
        }
    });
});
