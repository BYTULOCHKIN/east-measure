import type { Settlement } from './types';
import { describe, expect, it } from 'vitest';
import { haversineKm } from '@/lib/utils/geo';
import { applyCoordinateOverrides } from './coordinateOverrides';
import { STRUCTURES } from './data';

const settlement = (cityId: number, lat: number | null, lon: number | null): Settlement => {
    return {
        cityId,
        cityName: `н.п. ${cityId}`,
        kustId: 1,
        kustName: 'Кущ "Тест"',
        kustNumber: 1,
        subdivisionName: '',
        obl: '',
        lat,
        lon,
    };
};

const override = { cityId: 2, cityName: 'н.п. 2', lat: 49.5, lon: 34.5, reason: 'тест', source: 'тест' };

describe('applyCoordinateOverrides', () => {
    it('замінює координати за cityId і лишає інші пункти без змін', () => {
        const input = [settlement(1, 50, 33), settlement(2, 50.1, 33.6)];
        const { settlements, notes } = applyCoordinateOverrides(input, [override]);
        expect(settlements[0]).toBe(input[0]);
        expect(settlements[1]).toMatchObject({ cityId: 2, lat: 49.5, lon: 34.5 });
        expect(input[1].lat).toBe(50.1);
        expect(notes).toHaveLength(1);
        expect(notes[0]).toContain('н.п. 2');
    });

    it('заповнює координати пункту, у якого в API їх немає', () => {
        const { settlements } = applyCoordinateOverrides([settlement(2, null, null)], [override]);
        expect(settlements[0]).toMatchObject({ lat: 49.5, lon: 34.5 });
    });

    it('ігнорує виправлення для пунктів, яких немає в даних', () => {
        const { settlements, notes } = applyCoordinateOverrides([settlement(1, 50, 33)], [override]);
        expect(settlements).toHaveLength(1);
        expect(notes).toEqual([]);
    });

    it('на реальних даних Попівка лежить поруч з Опішнею', () => {
        const opishnia = STRUCTURES.new.kusts.find((kust) => {
            return kust.name === 'Опішня';
        })!;
        const find = (name: string) => {
            return opishnia.settlements.find((item) => {
                return item.cityName === name;
            })!;
        };
        expect(haversineKm(find('с. Попівка (Опішня)'), find('селище Опішня'))).toBeLessThan(5);
    });
});
